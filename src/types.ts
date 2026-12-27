// Public types: the API's schemas (generated from the contract) and the
// parameters of the SDK's methods.
import type * as G from "./generated/types.gen.ts"

export type * from "./generated/schemas.gen.ts"

/**
 * A record whose `data` has the shape `D`. Exported as `Nohead.Record` and
 * `NoheadRecord`, so it never shadows TypeScript's own `Record<K, V>`.
 *
 *   interface Post { title: string; author: string }
 *   const post = await nohead.records.get<Post>(id)   // post.data.title
 *
 * `X` types `expanded`, what `expand` embeds, by each field's current key
 * (an old key in `expand` still reads under the current one): a related record
 * (itself a `NoheadRecord`, with its own `X` for a dotted key) or an
 * `Asset`, `| null` where a single one is gone or, for a published-only key,
 * unpublished; a list of those that are there for a list field, and an
 * `Asset[]` for a rich text field's images and videos.
 *
 *   type Author = NoheadRecord<Person, { photo: Asset | null }>
 *   const post = await nohead.records.get<Post, { author: Author | null }>(
 *     id, { expand: ["author.photo"] }
 *   )   // post.expanded.author?.expanded.photo?.image_url
 *
 * `X` should name what `expand` asks for, no more: like `D`, it is a
 * promise, not checked at runtime. Without `X`, `expanded` is optional, and
 * each value any of those.
 */
export type NoheadRecord<D = G.RecordData, X = never> = Omit<
  G.Record,
  "data" | "expanded"
> & { data: D } & Expanded<G.Record, X>

/**
 * A draft whose `data` (the record's values as they read after the merge)
 * has the shape `D`, and whose `expanded` has the shape `X`, as on
 * `NoheadRecord<D, X>`. Also `Nohead.Draft`.
 */
export type NoheadDraft<D = G.RecordData, X = never> = Omit<
  G.Draft,
  "data" | "expanded"
> & { data: D } & Expanded<G.Draft, X>

// `expanded` as `X` types it, or, without `X`, as the contract has it.
type Expanded<T extends { expanded?: unknown }, X> = [X] extends [never]
  ? Pick<T, "expanded">
  : { expanded: X }

/** Field values to write: `null` clears a field. */
export type RecordDataUpdate<D> = { [K in keyof D]?: D[K] | null }

/**
 * How rich text fields read (`richText`): `"document"`, the stored
 * ProseMirror JSON document (the default); `"html"`, an HTML fragment safe
 * to put in a page as it is; `"markdown"` (GitHub Flavored); or `"text"`,
 * plain text without markup, images or videos, for excerpts and
 * descriptions. As HTML, Markdown or text, a rich text field's value is a
 * string.
 */
export type RichText = G.RichText

/**
 * A node of a rich text document (`richText: "document"`), and the document
 * itself, a node of type `"doc"`: for drawing one yourself, where there is no
 * HTML, as in a React Native app.
 *
 *   const post = await nohead.records.get<{ body: RichTextNode | null }>(id)
 *
 * Only as strict as drawing needs: `type` is any string, so a node added
 * later still fits. The contract's `RecordData` lists today's.
 */
export interface RichTextNode {
  type: string
  /** The words of a `text` node. */
  text?: string
  attrs?: {
    /** A heading's, 1 to 3. */
    level?: number
    /** An ordered list's first number. Left out, it is 1. */
    start?: number
    /** A code block's. */
    language?: string | null
    /** The asset an image or a video shows; `expand` embeds it. */
    asset_id?: string
    /** Its alt text. Empty means decorative: the asset's own isn't used. */
    alt?: string | null
    /** A table cell's. */
    colspan?: number
    rowspan?: number
    align?: string | null
  }
  /** How a `text` node is set: `bold`, `italic`, `link` (with `href`)… */
  marks?: { type: string; attrs?: { href?: string } }[]
  content?: RichTextNode[]
}

export type FilterValue = string | number | boolean | Date

/**
 * Operators for one key. `ne` matches records without a value; on fields
 * with several values `eq`, `ne` and `in` mean contains, does not contain and
 * contains any of. Ranges take numbers and dates (`"today"`, `"now"`, or a
 * day, which covers that day in the field's time zone).
 */
export interface FilterOperators<V = FilterValue> {
  eq?: V
  ne?: V
  gt?: V
  gte?: V
  lt?: V
  lte?: V
  /** Any of these (up to 100). */
  in?: V[]
  /** Has a value (`true`) or has none (`false`). */
  exists?: boolean
}

/**
 * Filters, combined with AND: a value to equal, or operators, e.g.
 * `{ published_at: { exists: true }, price: { lt: 50 }, category: { in: ["shoes", "bags"] } }`.
 * `published_at: { exists }` says whether records are published; record
 * lists and counts also filter `created_at`, `updated_at` and `published_at`
 * by range. `deleted: true` lists deleted records instead.
 */
export interface RecordFilter {
  published_at?: FilterOperators<string | Date>
  deleted?: boolean
  [apiKey: string]: FilterValue | FilterOperators | undefined
}

/** An operation's query parameters, as the contract has them. */
type QueryParams<Data extends { query?: unknown }> = NonNullable<Data["query"]>
/** An operation's `filter[...]` parameters. */
type FilterOf<Data extends { query?: { filter?: unknown } }> = NonNullable<
  QueryParams<Data>["filter"]
>

export type RecordSort = NonNullable<QueryParams<G.RecordsListData>["sort"]>

/** Params of reads that return records or drafts. */
export interface RichTextParams {
  /**
   * How rich text fields read in what is returned (and in records embedded
   * with `expand`), overriding the client's `richText`: `"html"`,
   * `"markdown"` or `"text"` strings, or the stored `"document"`.
   */
  rich_text?: RichText
}

export interface ListParams {
  /** Page size, 1 to 100 (default 20). */
  limit?: number
  /** Start from a page's `meta.next_cursor`. */
  cursor?: string
}

/** Params of reads that embed related records and assets. */
export interface ExpandParams {
  /**
   * Relation, asset or rich text fields to embed under `expanded` (at most
   * 5); for a rich text field, the images and videos it shows. A dotted key
   * reaches one relation further: `"author.photo"` embeds the author, and
   * the author's photo under the author's own `expanded`, and counts the
   * author toward the 5. Type what comes back with the second type
   * parameter (`NoheadRecord`).
   */
  expand?: string[]
}

export interface RecordListParams
  extends ListParams, RichTextParams, ExpandParams {
  filter?: RecordFilter
  sort?: RecordSort
}

/** A deleted record is returned too, with `deleted_at` and `purge_after`. */
export interface RecordGetParams extends RichTextParams, ExpandParams {}

export interface RecordCreateParams<D = G.RecordData> {
  data: D
  /**
   * The key of a `unique` field whose value `data` includes: the active
   * record holding that value is updated instead, if there is one.
   */
  upsert_on?: string
  /**
   * Publish the record too, in the same request and transaction. With
   * `upsert_on`, a record already published stays published.
   */
  publish?: boolean
}

export interface RecordUpdateParams<D = G.RecordData> {
  data: RecordDataUpdate<D>
}

/** `data` over the record's values, or with `from_revision`, an earlier revision's. */
export interface DraftCreateParams<D = G.RecordData> {
  data?: RecordDataUpdate<D>
  from_revision?: number
}

export interface DraftUpdateParams<D = G.RecordData> {
  data: RecordDataUpdate<D>
}

export interface DraftGetParams extends RichTextParams, ExpandParams {}

export interface DraftListParams extends ListParams, RichTextParams {
  sort?: QueryParams<G.DraftsListData>["sort"]
}

export interface DraftScheduleParams {
  /** When to merge the draft: a future time. */
  merge_at: string | Date
}

export interface RecordCountParams {
  filter?: RecordFilter
}

/** The whole schedule: a time left out is cleared, as `null` is. */
export interface RecordScheduleParams {
  /** A future time, or `null` for none. */
  publish_at?: string | Date | null
  unpublish_at?: string | Date | null
}

export interface ScheduledChangeListParams extends ListParams {
  /** Soonest first by default (`at`). */
  sort?: QueryParams<G.ScheduledChangesListData>["sort"]
}

export type RecordBulkParams = G.RecordBatchRequest

export type RecordDiffParams = QueryParams<G.RecordsDiffData>

export interface RecordSearchParams
  extends ListParams, RichTextParams, ExpandParams {
  /** Needs `filterable` fields (`published_at: { exists }` always works). */
  filter?: RecordFilter
  /** Needs a `sortable` field, e.g. `-published_at`; relevance otherwise. */
  sort?: string
}

export interface ProjectSearchParams extends ListParams, RichTextParams {
  /** Collection slugs or IDs to search in; every searchable one otherwise. */
  collections?: string[]
  /** `{ published_at: { exists: true } }`: published records only (or unpublished, `false`). */
  filter?: { published_at?: { exists: boolean } }
}

/** A time range, e.g. `{ gte: "2026-10-01T00:00:00Z", lt: new Date() }`. */
export interface TimeRange {
  gte?: string | Date
  gt?: string | Date
  lte?: string | Date
  lt?: string | Date
}

/** Filters of a record's revisions, combined with AND. */
export interface RevisionFilter {
  operation?: G.RecordRevisionOperation
  /** A user (`usr_…`) or API key (`key_…`). */
  actor_id?: string
  created_at?: TimeRange
}

export interface RevisionListParams extends ListParams {
  filter?: RevisionFilter
}

export interface DryRunParams {
  /** Preview the change without making it. */
  dry_run?: boolean
}

export interface DeletedListParams extends ListParams {
  /** List deleted items instead (they can be restored until `purge_after`). */
  deleted?: boolean
}

export interface ProjectListParams extends DeletedListParams {
  /** Only the projects of one organization. */
  organization_id?: string
}

export interface AssetListParams extends DeletedListParams {
  /**
   * Words that must each appear in the filename or the alt text, ignoring
   * case: `"hero jpg"` finds `Hero-banner.jpg`.
   */
  q?: string
  /**
   * Only assets of a kind, or of any of several: `"image"`, `"video"` and
   * `"audio"` by their types, `"document"` for PDFs, text and office files,
   * `"other"` for every other file.
   */
  kind?: G.AssetKind | G.AssetKind[]
  /**
   * Only assets of a MIME type or `type/*` wildcard (`"image/*"`), or of any
   * of several: `["image/*", "application/pdf"]`, such as an asset
   * field's `accepted_types`.
   */
  content_type?: string | string[]
}

export interface SchemaParams {
  /** A past schema version; the current one otherwise. */
  version?: number
}

/** `field_id`, one of the collection's fields, and the parts of its definition to change. */
export type MigrationCreateParams = G.FieldMigrationRequest

export interface FieldReorderParams {
  /** Every active field of the collection, once each, in the new order. */
  field_ids: string[]
}

export interface DeliveryListParams extends ListParams {
  status?: FilterOf<G.WebhookDeliveriesListData>["status"]
}

/** Filters of the activity log, combined with AND. */
export interface AuditEventFilter {
  /** An event type, or a prefix with a trailing `.*` (`record.*`). */
  type?: string
  /** What events are about (`record`, `field`…): one type, or any of several. */
  resource_type?: string | string[]
  resource_id?: string
  actor_type?: FilterOf<G.AuditEventsListData>["actor_type"]
  /** A user (`usr_…`) or API key (`key_…`). */
  actor_id?: string
  created_at?: TimeRange
}

export interface AuditEventListParams extends ListParams {
  filter?: AuditEventFilter
  /** Newest first by default (`-created_at`). */
  sort?: QueryParams<G.AuditEventsListData>["sort"]
}

/** The metadata of a search page: also an estimate of the total hits. */
export type SearchMeta = G.SearchResults["meta"]
