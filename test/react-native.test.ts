// What phones lack or do differently, under React Native and Expo: no
// `crypto`, a fetch without body streams (React Native's own), no
// ReadableStream (without Expo), files that aren't Blobs (Expo's), and a fetch
// that rejects an abort with its own error (Expo's).
import { afterEach, describe, expect, it, vi } from "vitest"

import {
  AbortError,
  NotFoundError,
  TimeoutError,
  UploadError,
  type Uploadable,
} from "../src/index.ts"
import { searchPublic } from "../src/search.ts"
import {
  apiError,
  exampleOf,
  json,
  mockClient,
  page,
  raw,
  record,
} from "./helpers.ts"

afterEach(() => vi.unstubAllGlobals())

const asset = (status: string) =>
  exampleOf("assets_get", { id: "ast_1", filename: "a.png", status })
const created = json(201, {
  ...exampleOf("assets_upload", asset("pending")),
  upload: {
    method: "PUT",
    url: "https://storage.test/uploads/prj_1/ast_1?signature=x",
    headers: { "Content-Type": "image/png" },
    expires_at: new Date(Date.now() + 900_000).toISOString(),
  },
})
const upload = () => [created, new Response(null), json(200, asset("ready"))]

/** Expo's `File`, as it reads: Blob's members, but no Blob. */
const expoFile = (content: string, name = "photo.png", type = "image/png") => ({
  name,
  type,
  size: content.length,
  arrayBuffer: () => Promise.resolve(new TextEncoder().encode(content).buffer),
  slice: () => {
    throw new Error("Creating blobs from 'ArrayBuffer' is not supported")
  },
})

/** A response as React Native's own fetch gives it: its text, no stream. */
const bodiless = (response: Response) => {
  const strip = (from: Response): Response => {
    const text = from.clone()
    Object.defineProperties(from, {
      body: { value: undefined },
      text: { value: () => text.text() },
      clone: { value: () => strip(text.clone()) },
    })
    return from
  }
  return raw(strip(response))
}

describe("without crypto", () => {
  it("gives each write an idempotency key of its own, a UUID", async () => {
    vi.stubGlobal("crypto", undefined)
    const { nohead, calls } = mockClient([json(201, record("rec_1"))])
    await nohead.records.create("posts", { data: { title: "Hello" } })
    await nohead.records.create("posts", { data: { title: "Hello" } })
    const keys = calls.map((c) => c.headers.get("idempotency-key"))
    for (const key of keys) {
      expect(key).toMatch(
        /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/
      )
    }
    expect(keys[0]).not.toBe(keys[1])
  })
})

describe("with a fetch whose responses have no body stream", () => {
  it("reads records, lists and errors", async () => {
    const { nohead } = mockClient([
      bodiless(json(200, record("rec_1", { title: "Åse" }))),
      bodiless(page([record("rec_1")], null)),
      bodiless(apiError(404, "not_found")),
    ])
    const got = await nohead.records.get("rec_1")
    expect(got.data).toEqual({ title: "Åse" })
    expect((await nohead.records.list("posts")).data).toHaveLength(1)
    await expect(nohead.records.get("rec_2")).rejects.toBeInstanceOf(
      NotFoundError
    )
  })

  it("stops when the signal aborts while the text is read", async () => {
    const controller = new AbortController()
    const response = json(200, record("rec_1"))
    const { nohead } = mockClient([
      () => {
        const late = bodiless(response.clone())
        const text = late.text.bind(late)
        const reply = {
          ...{ ok: true, status: 200, headers: late.headers },
          text: () => {
            controller.abort()
            return text()
          },
          clone: () => reply,
        } as unknown as Response
        return raw(reply)
      },
    ])
    await expect(
      nohead.records.get("rec_1", {}, { signal: controller.signal })
    ).rejects.toBeInstanceOf(AbortError)
  })

  it.each([
    ["the signal aborts", 5_000, AbortError],
    ["the timeout passes", 20, TimeoutError],
  ])(
    "stops waiting for a text that never comes when %s",
    async (_, timeout, error) => {
      const controller = new AbortController()
      const { nohead } = mockClient([
        () => {
          const reply = {
            ...{ ok: true, status: 200, headers: new Headers() },
            text: () => {
              if (error === AbortError) setTimeout(() => controller.abort())
              return new Promise<string>(() => {})
            },
            clone: () => reply,
          } as unknown as Response
          return raw(reply)
        },
      ])
      await expect(
        nohead.records.get(
          "rec_1",
          {},
          { signal: controller.signal, timeout, maxRetries: 0 }
        )
      ).rejects.toBeInstanceOf(error)
    }
  )
})

describe("uploads", () => {
  it.each<[string, () => Uploadable]>([
    ["a Blob", () => new Blob(["hello"], { type: "image/png" })],
    ["a Uint8Array", () => new TextEncoder().encode("hello")],
  ])("sends %s where there is no ReadableStream", async (_, file) => {
    const { nohead, calls } = mockClient(upload())
    const source = file()
    vi.stubGlobal("ReadableStream", undefined)
    const ready = await nohead.assets.upload(source)
    expect(ready.status).toBe("ready")
    expect(calls.map((c) => c.method)).toEqual(["POST", "PUT", "POST"])
  })

  it("sends a file that only reads as a Blob, named and typed as it is", async () => {
    const { nohead, calls } = mockClient(upload())
    await nohead.assets.upload(expoFile("hello") as unknown as Uploadable)
    expect(calls[0]!.body).toEqual({
      filename: "photo.png",
      content_type: "image/png",
      byte_size: 5,
    })
    expect(new TextDecoder().decode(calls[1]!.body as Uint8Array)).toBe("hello")
  })

  it("starts no upload for a file it can't read", async () => {
    const { nohead, calls } = mockClient(upload())
    const file = expoFile("hello")
    const cause = new Error("No such file")
    file.arrayBuffer = () => Promise.reject(cause)
    const error = await nohead.assets
      .upload(file as unknown as Uploadable)
      .catch((e: unknown) => e)
    expect(error).toBeInstanceOf(UploadError)
    expect(error).toMatchObject({
      message: "Could not upload photo.png: No such file",
      cause,
    })
    expect(calls).toHaveLength(0)
  })

  it.each([
    ["an object", { uri: "file:///photo.png" }],
    ["a response", new Response("hello")],
    ["nothing", undefined],
  ])("refuses %s, whatever its byte_size", async (_, file) => {
    const { nohead, calls } = mockClient(upload())
    await expect(
      nohead.assets.upload(file as unknown as Uploadable, { byte_size: 5 })
    ).rejects.toThrow(TypeError)
    expect(calls).toHaveLength(0)
  })
})

describe("searchPublic", () => {
  // Expo's fetch: https://github.com/expo/expo, packages/expo/src/winter/fetch.
  const expoFetch = (_: unknown, { signal }: RequestInit = {}) =>
    new Promise<Response>((_, reject) => {
      const canceled = () =>
        reject(new Error("fetch failed: Fetch request has been canceled"))
      if (signal?.aborted) canceled()
      else signal?.addEventListener("abort", canceled)
    })
  const search = (signal: AbortSignal) =>
    searchPublic({ token: "t", index: "i", q: "lentil", signal })

  it("takes a signal without throwIfAborted, as older React Natives have", async () => {
    vi.stubGlobal("fetch", () =>
      Promise.resolve(raw(json(200, { results: [{ hits: [] }] })))
    )
    const { signal } = new AbortController()
    Object.defineProperty(signal, "throwIfAborted", { value: undefined })
    await expect(search(signal)).resolves.toMatchObject({ hits: [] })
  })

  it("rejects with the signal's reason, whatever fetch rejects with", async () => {
    vi.stubGlobal("fetch", expoFetch)
    const controller = new AbortController()
    const searching = search(controller.signal)
    controller.abort()
    await expect(searching).rejects.toBe(controller.signal.reason)
    await expect(search(controller.signal)).rejects.toMatchObject({
      name: "AbortError",
    })
  })

  it.each<[string, () => Promise<string>]>([
    ["is cut off", () => Promise.reject(new Error("canceled"))],
    ["comes anyway", () => Promise.resolve('{"results":[{"hits":[]}]}')],
    ["never comes", () => new Promise(() => {})],
  ])("rejects with it when the answer %s", async (_, text) => {
    const controller = new AbortController()
    vi.stubGlobal("fetch", () =>
      Promise.resolve({
        ok: true,
        status: 200,
        text: () => {
          queueMicrotask(() => controller.abort())
          return text()
        },
      })
    )
    await expect(search(controller.signal)).rejects.toMatchObject({
      name: "AbortError",
    })
  })
})
