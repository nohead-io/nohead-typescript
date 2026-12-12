import type { APIPromise, PagePromise } from "../api-promise.ts"
import type {
  ConditionalWriteOptions,
  RequestOptions,
  RichTextOptions,
  WriteOptions,
} from "../core.ts"
import type {
  RecordData,
  RecordDiff,
  RecordRevision,
  RecordRevisionDetail,
  RevertPreview,
  RecordBatch,
  RecordCount,
  RecordPublication,
  RecordSchedule,
  ScheduledChange,
} from "../generated/types.gen.ts"
import type {
  DryRunParams,
  NoheadDraft,
  NoheadRecord,
  RecordBulkParams,
  RecordCountParams,
  RecordCreateParams,
  RecordDiffParams,
  RecordGetParams,
  RecordListParams,
  RecordScheduleParams,
  RecordSearchParams,
  RecordUpdateParams,
  ListParams,
  RevisionListParams,
  RichTextParams,
  ScheduledChangeListParams,
  SearchMeta,
} from "../types.ts"
import { Resource } from "./resource.ts"

/**
 * Records: the content of a collection. `collection` is a collection ID or
 * slug; `record` a record ID (`rec_…`).
 */
export class Records extends Resource {
  readonly revisions = new Revisions(this.core)

  /**
   * A collection's records, newest first by default. `X` types what
   * `expand` embeds (see `NoheadRecord`).
   */
  list<D = RecordData, X = never>(
    collection: string,
    params: RecordListParams = {},
    options?: RequestOptions
  ): PagePromise<NoheadRecord<D, X>> {
    return this.core.paginate(
      "records_list",
      { path: { collection_id: collection }, query: params },
      options
      // The caller's types for the data, as in `get`.
    ) as unknown as PagePromise<NoheadRecord<D, X>>
  }

  /** `X` types what `expand` embeds (see `NoheadRecord`). */
  get<D = RecordData, X = never>(
    record: string,
    params: RecordGetParams = {},
    options?: RequestOptions
  ): APIPromise<NoheadRecord<D, X>> {
    return this.core.request(
      "records_get",
      { path: { record_id: record }, query: params },
      options
      // Through unknown: until X is known, TypeScript can't compare the
      // contract's type with the one X gives `expanded`.
    ) as unknown as APIPromise<NoheadRecord<D, X>>
  }

  /**
   * Creates an unpublished record, or with `publish: true` a published one,
   * in one request. With `upsert_on`, updates the record holding that unique
   * value instead, if one exists, so a sync can run again without
   * duplicates; `ifMatch` then applies to that update.
   */
  create<D = RecordData>(
    collection: string,
    params: RecordCreateParams<D>,
    options?: ConditionalWriteOptions & RichTextOptions
  ): APIPromise<NoheadRecord<D>> {
    return this.core.request(
      "records_create",
      { path: { collection_id: collection }, body: params },
      options
    ) as APIPromise<NoheadRecord<D>>
  }

  /** Sets the given fields (`null` clears one); others keep their values. */
  update<D = RecordData>(
    record: string,
    params: RecordUpdateParams<D>,
    options?: ConditionalWriteOptions & RichTextOptions
  ): APIPromise<NoheadRecord<D>> {
    return this.core.request(
      "records_update",
      { path: { record_id: record }, body: params },
      options
    ) as APIPromise<NoheadRecord<D>>
  }

  /**
   * Soft-deletes the record: `restore` brings it back until its
   * `purge_after`. Deleting a deleted record changes nothing.
   */
  delete<D = RecordData>(
    record: string,
    options?: ConditionalWriteOptions & RichTextOptions
  ): APIPromise<NoheadRecord<D>> {
    return this.core.request(
      "records_delete",
      { path: { record_id: record } },
      options
    ) as APIPromise<NoheadRecord<D>>
  }

  restore<D = RecordData>(
    record: string,
    options?: ConditionalWriteOptions & RichTextOptions
  ): APIPromise<NoheadRecord<D>> {
    return this.core.request(
      "records_restore",
      { path: { record_id: record } },
      options
    ) as APIPromise<NoheadRecord<D>>
  }

  /**
   * A live record with a pending draft is a `ConflictError` (detail code
   * `draft_pending`): publishing never merges a draft (`drafts.merge` does).
   */
  publish<D = RecordData>(
    record: string,
    options?: ConditionalWriteOptions & RichTextOptions
  ): APIPromise<NoheadRecord<D>> {
    return this.core.request(
      "records_publish",
      { path: { record_id: record } },
      options
    ) as APIPromise<NoheadRecord<D>>
  }

  unpublish<D = RecordData>(
    record: string,
    options?: ConditionalWriteOptions & RichTextOptions
  ): APIPromise<NoheadRecord<D>> {
    return this.core.request(
      "records_unpublish",
      { path: { record_id: record } },
      options
    ) as APIPromise<NoheadRecord<D>>
  }

  /**
   * What is live: since when, by whom, and the revision. A record that
   * isn't published is a `NotFoundError` (detail code `not_published`).
   */
  publication(
    record: string,
    options?: RequestOptions
  ): APIPromise<RecordPublication> {
    return this.core.request(
      "records_get_publication",
      { path: { record_id: record } },
      options
    )
  }

  /**
   * When the record publishes or unpublishes on its own. One with no
   * schedule is a `NotFoundError` (detail code `not_scheduled`).
   */
  getSchedule(
    record: string,
    options?: RequestOptions
  ): APIPromise<RecordSchedule> {
    return this.core.request(
      "records_get_schedule",
      { path: { record_id: record } },
      options
    )
  }

  /** The record's drafts: at most one for now. */
  drafts<D = RecordData>(
    record: string,
    params: ListParams & RichTextParams = {},
    options?: RequestOptions
  ): PagePromise<NoheadDraft<D>> {
    return this.core.paginate(
      "record_drafts_list",
      { path: { record_id: record }, query: params },
      options
      // The caller's types for the data, as in `get`.
    ) as unknown as PagePromise<NoheadDraft<D>>
  }

  /**
   * Sets when the record publishes and unpublishes on its own. This is the
   * whole schedule: a time left out is cleared (`{}` clears both, as
   * `unschedule` does).
   */
  schedule(
    record: string,
    params: RecordScheduleParams,
    options?: RequestOptions
  ): APIPromise<RecordSchedule> {
    return this.core.request(
      "records_schedule",
      { path: { record_id: record }, body: params },
      options
    )
  }

  /** Clears both scheduled times. */
  unschedule(
    record: string,
    options?: RequestOptions
  ): APIPromise<RecordSchedule> {
    return this.core.request(
      "records_unschedule",
      { path: { record_id: record } },
      options
    )
  }

  /**
   * A collection's pending scheduled changes, soonest first: publishes,
   * unpublishes and draft merges, one per change, so a record due to publish
   * and later unpublish appears twice.
   */
  scheduledChanges(
    collection: string,
    params: ScheduledChangeListParams = {},
    options?: RequestOptions
  ): PagePromise<ScheduledChange> {
    return this.core.paginate(
      "scheduled_changes_list",
      { path: { collection_id: collection }, query: params },
      options
    )
  }

  count(
    collection: string,
    params: RecordCountParams = {},
    options?: RequestOptions
  ): APIPromise<RecordCount> {
    return this.core.request(
      "records_count",
      { path: { collection_id: collection }, query: params },
      options
    )
  }

  /**
   * Publishes, unpublishes, deletes, restores or updates up to 100 records.
   * Each record succeeds or fails on its own; see `results`.
   */
  bulk(
    collection: string,
    params: RecordBulkParams,
    options?: WriteOptions & RichTextOptions
  ): APIPromise<RecordBatch> {
    return this.core.request(
      "records_bulk",
      { path: { collection_id: collection }, body: params },
      options
    )
  }

  /**
   * The changes between two revisions; with `rich_text`, rich text fields'
   * `before` and `after` read as HTML or Markdown.
   */
  diff(
    record: string,
    params: RecordDiffParams,
    options?: RequestOptions
  ): APIPromise<RecordDiff> {
    return this.core.request(
      "records_diff",
      { path: { record_id: record }, query: params },
      options
    )
  }

  /**
   * Full-text search in one collection, matching its `searchable` fields.
   * Pages through the first 1,000 hits, most relevant first. `X` types what
   * `expand` embeds (see `NoheadRecord`).
   */
  search<D = RecordData, X = never>(
    collection: string,
    query: string,
    params: RecordSearchParams = {},
    options?: RequestOptions
  ): PagePromise<NoheadRecord<D, X>, SearchMeta> {
    return this.core.paginate(
      "collections_search",
      { path: { collection_id: collection }, query: { q: query, ...params } },
      options
      // The caller's types for the data, as in `get`.
    ) as unknown as PagePromise<NoheadRecord<D, X>, SearchMeta>
  }
}

/** A record's version history. `revision` is a revision number. */
export class Revisions extends Resource {
  /** Newest first. */
  list(
    record: string,
    params: RevisionListParams = {},
    options?: RequestOptions
  ): PagePromise<RecordRevision> {
    return this.core.paginate(
      "record_revisions_list",
      { path: { record_id: record }, query: params },
      options
    )
  }

  get(
    record: string,
    revision: number,
    options?: RequestOptions
  ): APIPromise<RecordRevisionDetail> {
    return this.core.request(
      "record_revisions_get",
      { path: { record_id: record, revision } },
      options
    )
  }

  /** Restores the record's data as of `revision`, as a new revision. */
  revert(
    record: string,
    revision: number,
    params: { dry_run: true },
    options?: ConditionalWriteOptions & RichTextOptions
  ): APIPromise<RevertPreview>
  revert<D = RecordData>(
    record: string,
    revision: number,
    params?: DryRunParams,
    options?: ConditionalWriteOptions & RichTextOptions
  ): APIPromise<NoheadRecord<D>>
  revert(
    record: string,
    revision: number,
    params: DryRunParams = {},
    options?: ConditionalWriteOptions & RichTextOptions
  ): APIPromise<unknown> {
    return this.core.request(
      "record_revisions_revert",
      { path: { record_id: record, revision }, query: params },
      options
    )
  }
}

/**
 * A revision by its own ID (`rev_…`), as webhooks and the activity log name
 * it. Readable while its record is deleted.
 */
export class RevisionsById extends Resource {
  get(
    revision: string,
    options?: RequestOptions
  ): APIPromise<RecordRevisionDetail> {
    return this.core.request(
      "revisions_get",
      { path: { revision_id: revision } },
      options
    )
  }
}
