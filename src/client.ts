import type { PagePromise } from "./api-promise.ts"
import {
  Core,
  type ClientOptions,
  type CopyOptions,
  type RequestOptions,
} from "./core.ts"
import type * as G from "./generated/types.gen.ts"
import { Assets } from "./resources/assets.ts"
import { Drafts } from "./resources/drafts.ts"
import {
  AuditEvents,
  FeatureFlags,
  Health,
  Me,
  Organizations,
  Projects,
} from "./resources/other.ts"
import { Records, RevisionsById } from "./resources/records.ts"
import { Collections, Fields, Migrations } from "./resources/schema.ts"
import { Webhooks } from "./resources/webhooks.ts"
import type {
  NoheadDraft,
  NoheadRecord,
  ProjectSearchParams,
  RecordData,
  SearchMeta,
} from "./types.ts"

/**
 * A client for the Nohead API, authenticated with a project API key.
 *
 *   import { Nohead } from "@nohead/sdk"
 *
 *   const nohead = new Nohead()   // NOHEAD_API_KEY
 *   for await (const post of nohead.records.list("posts")) console.log(post.data.title)
 */
export class Nohead {
  readonly records: Records
  readonly revisions: RevisionsById
  readonly drafts: Drafts
  readonly collections: Collections
  readonly fields: Fields
  readonly migrations: Migrations
  readonly assets: Assets
  readonly webhooks: Webhooks
  readonly auditEvents: AuditEvents
  readonly featureFlags: FeatureFlags
  readonly me: Me
  readonly health: Health
  readonly projects: Projects
  readonly organizations: Organizations
  readonly #core: Core

  constructor(options: ClientOptions = {}) {
    const core = (options as CopyOf)[COPY_OF] ?? new Core(options)
    this.#core = core
    this.records = new Records(core)
    this.revisions = new RevisionsById(core)
    this.drafts = new Drafts(core)
    this.collections = new Collections(core)
    this.fields = new Fields(core)
    this.migrations = new Migrations(core)
    this.assets = new Assets(core)
    this.webhooks = new Webhooks(core)
    this.auditEvents = new AuditEvents(core)
    this.featureFlags = new FeatureFlags(core)
    this.me = new Me(core)
    this.health = new Health(core)
    this.projects = new Projects(core)
    this.organizations = new Organizations(core)
  }

  /**
   * A copy of the client with another `timeout`, `maxRetries`, `onRetry` or
   * `richText`, or more `headers` (added to this client's). It shares the key's project,
   * so it doesn't look it up again.
   *
   *   await nohead.withOptions({ timeout: 5_000 }).records.get(id)
   */
  withOptions(options: CopyOptions): Nohead {
    return new Nohead({ [COPY_OF]: this.#core.withOptions(options) } as CopyOf)
  }

  /**
   * Full-text search across the key's project (or some of its
   * collections), most relevant first, through the first 1,000 hits.
   */
  search<D = RecordData>(
    query: string,
    params: ProjectSearchParams = {},
    options?: RequestOptions
  ): PagePromise<NoheadRecord<D>, SearchMeta> {
    const { collections, filter, ...rest } = params
    return this.#core.paginate(
      "projects_search",
      {
        query: {
          q: query,
          ...rest,
          filter: {
            ...filter,
            ...(collections ? { collection: { in: collections } } : {}),
          },
        },
      },
      options
      // The caller's types for the data, as in `records.get`.
    ) as unknown as PagePromise<NoheadRecord<D>, SearchMeta>
  }
}

// The core a copy is made with (`withOptions`), out of ClientOptions' sight.
const COPY_OF = Symbol("copyOf")
type CopyOf = ClientOptions & { [COPY_OF]?: Core }

/** The main types, also reachable as `Nohead.Record`, `Nohead.Collection`… */
// A type-only namespace merged with the class: `Nohead.Record` cannot be a
// module export without shadowing TypeScript's `Record<K, V>`.
// eslint-disable-next-line @typescript-eslint/no-namespace
export declare namespace Nohead {
  export type Record<D = RecordData> = NoheadRecord<D>
  export type Draft<D = RecordData> = NoheadDraft<D>
  export type Collection = G.Collection
  export type Field = G.Field
  export type Asset = G.Asset
  export type Webhook = G.Webhook
  export type Schema = G.Schema
  export type FieldMigration = G.FieldMigration
  export type RecordRevision = G.RecordRevision
}
