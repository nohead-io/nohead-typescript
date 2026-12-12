import { describe, expect, it } from "vitest"

import {
  getImage,
  imageUrl,
  nextImageLoader,
  nuxtImageProvider,
  type ImageOptions,
} from "../src/images.ts"

const base =
  "https://images.nohead.io/plain/0199f5c2-7b1e-7c3a-9d4f-2a6b8c0e1f3d/0199f5c2-8a2d-7e4b-b1c3-5d7e9f1a2b4c"
const at = (options: string) => base.replace("/plain/", `/${options}/plain/`)

describe("imageUrl", () => {
  it("writes the options before the source, and the format after it", () => {
    expect(
      imageUrl(base, {
        width: 800,
        height: 600,
        fit: "cover",
        gravity: "sm",
        dpr: 2,
        quality: 80,
        format: "webp",
        options: ["bl:2"],
      })
    ).toBe(`${at("rs:fill:800:600/g:sm/dpr:2/q:80/bl:2")}@webp`)
    expect(imageUrl({ image_url: base }, { width: 320 })).toBe(
      at("rs:fit:320:0")
    )
    expect(imageUrl(base)).toBe(base)
  })

  it("replaces a format the URL already names", () => {
    expect(imageUrl(`${base}@png`, { format: "avif" })).toBe(`${base}@avif`)
  })

  it("replaces the options of a URL it made, rather than adding to them", () => {
    const made = imageUrl(base, { width: 800, height: 600, quality: 80 })
    expect(imageUrl(made, { width: 400 })).toBe(at("rs:fit:400:0"))
    expect(imageUrl(made)).toBe(base)
    expect(imageUrl(`${made}@webp`, { width: 400 })).toBe(
      `${at("rs:fit:400:0")}@webp`
    )
    expect(imageUrl("/rs:fit:800:0/plain/0000/0000", { width: 400 })).toBe(
      "/rs:fit:400:0/plain/0000/0000"
    )
    // A port in the host isn't an option.
    expect(
      imageUrl("http://localhost:3002/rs:fit:800:0/plain/0000/0000", {
        width: 400,
      })
    ).toBe("http://localhost:3002/rs:fit:400:0/plain/0000/0000")
  })

  it("refuses options that would break the path", () => {
    expect(() => imageUrl(base, { gravity: "fp:0.5/0.3" })).toThrow(
      /Not an imgproxy option/
    )
    expect(() => imageUrl(base, { options: ["bl:2@x"] })).toThrow(
      /Not an imgproxy option/
    )
  })

  it("refuses an unknown fit, and takes a missing one as contain", () => {
    for (const fit of ["crop", "toString"])
      expect(() =>
        imageUrl(base, { width: 1, fit: fit as ImageOptions["fit"] })
      ).toThrow(new TypeError("fit must be one of contain, cover, fill"))
    for (const fit of [undefined, null, ""])
      expect(
        imageUrl(base, { width: 1, fit: fit as ImageOptions["fit"] })
      ).toBe(at("rs:fit:1:0"))
  })

  it("refuses options image URLs don't take, by name", () => {
    for (const option of [
      "sa:0",
      "mc:1",
      "co:10",
      "min_width:50",
      "pr:other",
      "pr",
      "pr:preview:other",
    ])
      expect(() => imageUrl(base, { options: [option] })).toThrow(
        /isn't an option Nohead image URLs take/
      )
    expect(() => imageUrl(base, { options: ["sa:0"] })).toThrow(/^sa isn't/)
    expect(() => imageUrl(base, { options: ["pr:other"] })).toThrow(
      /^pr:other isn't/
    )
    // Short and long names alike.
    expect(
      imageUrl(base, { options: ["blur:2", "min-width:50", "pr:preview"] })
    ).toBe(at("blur:2/min-width:50/pr:preview"))
  })

  it("leaves empty options out", () => {
    expect(
      imageUrl(base, {
        width: 1,
        gravity: "",
        format: "" as ImageOptions["format"],
        options: ["", "bl:2"],
      })
    ).toBe(at("rs:fit:1:0/bl:2"))
  })

  it("refuses what is not a ready image's URL", () => {
    expect(() => imageUrl({ image_url: null })).toThrow(/no image_url/)
    expect(() => imageUrl("https://example.com/cat.png")).toThrow(
      /Not a Nohead image URL/
    )
  })
})

describe("framework loaders", () => {
  it("serve Next.js and Nuxt Image", () => {
    expect(nextImageLoader({ src: base, width: 640, quality: 75 })).toBe(
      `${at("rs:fit:640:0/q:75")}@webp`
    )
    // A format the URL names stays: `@svg` keeps an SVG a vector.
    expect(nextImageLoader({ src: `${base}@svg`, width: 640 })).toBe(
      `${at("rs:fit:640:0")}@svg`
    )
    expect(
      getImage(base, {
        modifiers: { width: "200", fit: "cover", format: "webp" },
      })
    ).toEqual({ url: `${at("rs:fill:200:0")}@webp` })
    expect(nuxtImageProvider().getImage(base, { modifiers: {} })).toEqual({
      url: base,
    })
    expect(
      getImage(base, { modifiers: { width: 300, format: "jpg" } })
    ).toEqual({ url: `${at("rs:fit:300:0")}@jpeg` })
    // A box of both sizes is cropped to, as Nuxt Image's own provider does.
    expect(
      getImage(base, { modifiers: { width: 300, height: "300" } })
    ).toEqual({ url: at("rs:fill:300:300") })
    expect(
      getImage(base, { modifiers: { width: 300, height: 300, fit: "inside" } })
    ).toEqual({ url: at("rs:fit:300:300") })
  })

  it("take a local image service's URLs, with their signature segment", () => {
    const local = base.replace(
      "https://images.nohead.io/",
      "http://localhost:8081/_/"
    )
    expect(nextImageLoader({ src: local, width: 64 })).toBe(
      `${local.replace("/_/plain/", "/_/rs:fit:64:0/plain/")}@webp`
    )
  })

  it("leave the site's own images alone", () => {
    expect(nextImageLoader({ src: "/logo.png", width: 640 })).toBe("/logo.png")
    expect(getImage("https://example.com/cat.png")).toEqual({
      url: "https://example.com/cat.png",
    })
  })
})
