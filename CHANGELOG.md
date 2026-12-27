# Changelog

Changes to `@nohead/sdk` that you can notice. Versions follow
[Semantic Versioning](https://semver.org): additive API changes are minor
releases; a change that could break your code is a major one. Each release's
section is its GitHub release's notes.

## 0.34.0

- Videos have a length. An asset's `duration_ms` is its video's, in
  milliseconds, and `has_audio` says whether it has an audio track. Both are
  read after the upload, so they are `null` for a few seconds, and stay `null`
  for a video whose length can't be read.
- Public search hits can return a video's length: an asset field's `returned`
  parts can name `duration_ms`, and `ExpandedAsset` has it.

## 0.33.0

- **Breaking:** an `apiKey` you pass is the only key the client uses. Empty or
  `undefined`, as from an unset variable, it throws; it used to fall back to
  `NOHEAD_API_KEY`, which may be another project's key. Left out, it still
  defaults to `NOHEAD_API_KEY`.
- `RichTextNode` types a rich text document, for drawing one yourself where
  there is no HTML, as in a React Native app.
- `records.getSchedule` answers an empty schedule, both times `null`, for a
  record with none. It used to reject with a `NotFoundError`.
- `assets.list` lists uploaded files only, no longer uploads that are
  unfinished or failed. `assets.get` still finds those.

## 0.32.0

- Videos have a poster. An asset's `poster_url` is a frame of its video, for a
  `<video>`'s `poster`, and takes the options an `image_url` does:
  `imageUrl(asset.poster_url, { width: 800 })`. It is made after the upload,
  so it is `null` for a few seconds, and stays `null` for a video over 10
  minutes or one that can't be read. With it come the video's `preview_url`,
  `width` and `height`.
- Rich text shows videos, as `video` nodes beside `image` ones; `expand`
  embeds their assets too.

## 0.31.0

- The SDK works in React Native apps, tested with Expo SDK 58 on iOS and
  Android:
  - Writes and `assets.upload` no longer need `crypto`, which React Native
    doesn't have.
  - `assets.upload` takes the `File` of `expo-file-system`, by its name and
    type.
  - Responses are read with React Native's own `fetch`, whose responses have
    no `body` stream. A single record used to come back as `undefined`.
- `searchPublic` rejects with its signal's reason when aborted, as documented,
  also where `fetch` rejects with another error, as Expo's does, or gives the
  answer all the same.
- `assets.upload` throws `TypeError` for anything else than what it takes. It
  used to ask for a `byte_size`, and to send no bytes when given one.

## 0.30.0

- `imageUrl` given a URL that already has options, such as one it made,
  puts the new options in place of all of them. It used to add them beside
  the old ones, so `imageUrl(made, { width: 400 })` kept `made`'s other
  options (its quality or `dpr`, say) and made a different image. A format
  the URL names still stays unless `format` is given. The Next.js loader
  and the Nuxt provider go through it too: a `src` with options of its own,
  such as a `preview_url`, loses them.
- Audit events' `resource` carries `title`: for a record's events and its
  drafts', the record's title as it is now; null for other resources, and
  without `records:read`.

## 0.29.0

- `apiKey` takes a function that returns the key, called before each
  request: a connection's client keeps working as its OAuth library refreshes
  the access token. What the function throws, the call throws.

- Records carry `editor_url`, their page in the web editor, as drafts do.

## 0.28.0

- `projects.list()` and `organizations.list()` list the projects a
  connection covers and their organizations, each with what the person's
  role allows. They take a connection's access token, passed as `apiKey`: an
  API key has one project, and the API refuses them.

- A client given a `projectId` names it in each request (`Nohead-Project`), so
  a connection's client works in that project and finds its collections by
  slug. An API key's requests carry it too, and the API ignores it there.

- `Via` includes `"raycast"`, for changes made from Raycast.

## 0.27.0

- `rich_text` and `richText` take `"text"`: rich text as plain text, without
  markup or images, for excerpts, descriptions and previews. Each block, list
  item and table cell is on a line of its own.

- `unwrapWebhook` matches each `webhook-signature` entry exactly, as the
  Standard Webhooks libraries do since 1.3.0. It used to accept an entry with
  more after the signature (`v1,<signature>,more`), a tab in it or its base64
  padding left off.

## 0.26.0

- **Types:** `records.list`, `records.get`, `records.search` and
  `drafts.get` take a second type parameter for what `expand` embeds, so
  `record.expanded.author` reads as the record or asset it is, with no
  casts: `records.get<Post, { author: NoheadRecord<Person> | null }>(id, { expand: ["author"] })`.
  `NoheadRecord<D, X>` and `NoheadDraft<D, X>` take it too. Without it,
  `expanded` reads as before.
- `expand` takes a dotted key, which reaches one relation further:
  `author.photo` embeds the author, and the author's photo under the
  author's own `expanded`. It counts the author toward the five fields.

- **Types:** a draft has `editor_url`, the record's page in the web app,
  where your team reviews the draft and merges it.

## 0.25.0

- **Breaking, types:** a field's search options are its configuration's
  `search` group, as the API now has them:
  `searchable`, `filterable`, `sortable` and `returned`, where a relation's
  `searchable` and an asset's or relation's `returned` take a list (related
  field IDs, or an asset's parts) in place of `true`. The old `searchable`,
  `filterable`, `sortable`, `included`, `expanded` and `searched` options
  are gone. Search-only related fields filter and facet under
  `expanded.<key>.unreturned.<field>` (was `searched`).

## 0.24.0

- Iterating a list stops when a page's `meta` has `has_more` but no
  `next_cursor` at all, as it does when `next_cursor` is `null`, rather than
  fetching the first page again.
- `unwrapWebhook` accepts a `webhook-timestamp` of digits only, as the other
  SDKs do; it also read signs, spaces, decimals and hexadecimal. It says one
  that isn't digits is not a number, rather than too far from the current
  time.
- `assets.upload` sends at most `byte_size` bytes of a file, and throws
  `UploadError` when the file has fewer, rather than fetch's error; it sent
  every byte the file had. A `Blob` or bytes with fewer fail before the
  upload starts.

## 0.23.0

- `@nohead/sdk/webhooks` exports `WebhookVerificationError` too, so a
  receiver imports the error it catches from the same place as
  `unwrapWebhook`.
- The `Webhook` type has its health: `last_attempt_at`,
  `last_status_code`, `last_error`, `last_succeeded_at` and `failing_since`,
  and `disabled_reason` (`"failing"` when Nohead disabled it after 3 days
  of failed attempts).
- Rich text field configuration types take `min_length` and `max_length`,
  counted on the document's text.

## 0.22.0

- `ValidationError.fieldErrors`: the first message for each field, by its
  key (`{ email: "is required" }`), to show beside a form's fields.
  Details without a field are left out; `details` keeps every code.
- Field configuration types follow the API's search options: `included`
  on every field, `expanded` on asset and relation fields, and `searched`
  on relation fields, for what public search hits return and match.
  **Types:** `searchable` on boolean, date and asset fields is `false` only,
  since the API refuses `true` there (they hold no words to match).

## 0.21.0

- **Update for `searchPublic` highlights:** it asks the search engine to
  highlight each field in `highlight` by its path (`data.title`), as the
  public search guide shows, instead of the whole of `data`. Once hits return
  only the fields their collection includes, asking for `data` as a whole
  marks nothing, so earlier versions' highlights come back unmarked.
- `searchPublic` hits have `expanded`: what the collection's asset and relation
  fields expand in public search, by field key, as each field's `expanded`
  setting lists (an image's URL, dimensions or alt text, a file's URL, name
  or type; fields of the related published records). Type it with the second
  type parameter and the new `ExpandedAsset` and `ExpandedRecord` types. Indexes built before have none
  (`{}`).
- `searchPublic`'s `highlight` takes related records' text fields by
  relation and field key (`authors.name`, typed by `RelatedTextField`):
  each related record under `expanded` then has its own `highlights`.
- A timeout names the host it was sent to:
  `The request to api.nohead.io timed out after 60000 ms`. On Node, a
  response that isn't HTTP says
  `The response from api.nohead.io could not be read`, not that the host
  couldn't be reached.

## 0.20.0

- **Breaking:** reads take `rich_text` with their params, as Python and Ruby
  do, not `richText` in their options: `records.get(id, { rich_text: "html" })`
  instead of `records.get(id, {}, { richText: "html" })`. That's
  `records.list`, `get`, `drafts`, `diff` and `search`, `drafts.list` and
  `get`, and `search`; it overrides the client's `richText` as before. Writes
  that return records or drafts keep `richText` in their options, beside
  `ifMatch` and `changeNote`.

## 0.19.0

- **Breaking:** `imageUrl` refuses a processing option image URLs don't take,
  naming it (`sa isn't an option Nohead image URLs take…`), instead of
  building a URL that answers 404: imgproxy Pro's options, such as `sa`, `mc`
  or `co`, and presets other than `pr:preview`. The ones image URLs take are
  listed in the images guide.
- `fields.update` and `migrations.create` take `configuration` as a change
  the API merges onto the field's options (`FieldConfigurationChange`): an
  option sent replaces its value, `null` removes it, and the rest stay.
- Uploads send a content type only when one is given (or, for a Blob, its own
  type); without it, the API types the file by its filename, the same for
  every client and from a far wider list than the SDKs knew (a `.mov` is
  `video/quicktime` and gets a `media_url`). The SDKs' own extension table is
  gone.

## 0.18.0

- **Breaking:** the Astro content loader and image service moved to a
  package of their own, [`@nohead/astro`](https://github.com/nohead-io/nohead-astro),
  released apart from the SDKs. `@nohead/sdk/astro` and
  `@nohead/sdk/astro/image-service` are gone: install `@nohead/astro`, import
  `noheadLoader` from `@nohead/astro`, and use `@nohead/astro/image-service`
  as the image service's entrypoint. Nothing else about them changes.

## 0.17.0

- `@nohead/sdk/astro`: `references` names the Astro collection a related
  Nohead collection is loaded as, when the names differ:
  `noheadLoader({ collection: "posts", references: { people: "authors" } })`.
  A relation then is a `reference("authors")`. By default it is still the
  collection named like the Nohead one.

## 0.16.0

- `@nohead/sdk/astro`: an entry's `data` carries its record's own times,
  `published_at`, `created_at` and `updated_at`, under keys Nohead reserves
  for them, and the loader's schema types them as `Date`s. A site can date
  and sort posts by when they were published, and give a sitemap when each
  page last changed, without a field of its own. `published_at` is there
  for every entry of published records (the default); with
  `filter: { published_at: undefined }` it is optional. An expanded related
  record's `data` carries its times too. A schema of your own given to
  `defineCollection` that refuses unknown keys (`.strict()`) needs these
  three keys, or to let unknown keys through.

## 0.15.1

- `@nohead/sdk/astro/image-service`: with `widths`, an image is never made
  larger than the largest of them. Its `src` (the fallback for browsers
  without `srcset`) was made at the image's own `width`, which with an
  asset's own size is the original's, and can be huge; it is now the largest
  `srcset` entry. The `width` and `height` attributes stay the image's own.

## 0.15.0

- `@nohead/sdk/search`: `searchPublic`, public search with a search token,
  for sites' browser code (no dependencies). It returns typed hits, with the
  matches in the fields `highlight` names as segments to render as text
  (`{ text, match }`) rather than HTML, and takes an `AbortSignal`. An empty
  query lists every record in a `sort`. `snippet` cuts a long highlighted
  field down to the part around its first match.
- The client reads `NOHEAD_API_URL` as its default `baseUrl`, as the CLI
  does, so one environment points both at the same API (before, a script
  sent its key to `https://api.nohead.io` whatever the CLI used). An explicit
  `baseUrl` still wins; `noheadLoader` follows it too.
- `records.create` takes `publish: true`: the record is created published in
  one request (with `upsert_on`, a record already published stays so).
- `assets.upload` and `assets.createUpload` take `alt`, the asset's alt text
  from the start, so no `assets.update` follows each upload.
- `me.get()`'s `api_key` has `collections`: for a key with `schema:write`,
  its organization's active collections across all its projects and the
  plan's limit (`null` when unlimited), so a script can check new
  collections fit before creating any; `null` for other keys.

## 0.14.0

- `noheadLoader` gives each collection its schema and TypeScript type, from
  the collection's fields in Nohead (Astro 6 or later, through its
  `createSchema`), so `defineCollection({ loader: noheadLoader(…) })` is
  typed without a hand-written Zod schema. Relations are `reference()`s to
  the collection named like their target's slug, dates are `Date`s, and
  expanded assets and relations are `EmbeddedAsset`s and `EmbeddedRecord`s.
  It takes the key's `schema:read` scope. A `schema` given to
  `defineCollection` still takes its place.
- The Astro image service takes defaults for every image from its `config`
  in astro.config: `quality` and `format`. An image's own options win.

## 0.13.0

- `@nohead/sdk/astro`: `noheadLoader`, a loader for Astro's content
  collections (Astro 5.9 or later). It loads a collection's published records
  as entries, by record ID, with rich text as HTML, expanded assets in place
  of their IDs and relations kept as IDs for `reference()`; `body` renders a
  rich text field for `render(entry)`.
- **Breaking:** Astro's image service has its own entry point, which
  astro.config names directly:
  `image: { service: { entrypoint: "@nohead/sdk/astro/image-service" } }`.
  `astroImageService` is gone from `@nohead/sdk/images`. The service now
  builds on Astro's base service, so `<Image>` and `<Picture>` render `alt`,
  `width`, `height`, `loading` and the `srcset` for `widths` and `densities`
  (before, a bare `<img src>`). It serves WebP unless a `format` says
  otherwise, and takes Astro's quality presets (`"high"`).
- Nuxt Image's `format: "jpg"` gives a JPEG, as `"jpeg"` does, instead of
  the image's own format.
- `nextImageLoader` serves WebP, as Next.js's own optimizer would, where it
  served each image in its own format (a JPEG at twice the size). A format
  the URL names stays: `@svg` keeps an SVG a vector.
- **Breaking:** Nuxt Image (and the Astro image service) crop to a box of
  both sizes when no `fit` is given, as their own services do. They used to
  fit the image inside it, so an image of another shape came back smaller
  and the browser stretched it to the `<img>`'s width and height.

## 0.12.0

- `webhooks.create` and `webhooks.update` take `published_only`, and every
  webhook has it: a published-only webhook sends only the events that change
  what a published-only API key reads (a record published, unpublished or
  edited while live, schema changes, changes to assets that published records
  use), and skips drafts, schedules and edits to unpublished records.
- Audit events have `note`: the change note (`Nohead-Change-Note`) a record
  or schema change was made with, or `null`.

## 0.11.0

- `records.diff` takes `richText`, and the client's `richText` now applies to
  it: a rich text field's `before` and `after` read as HTML or Markdown
  instead of documents. A revert preview's `changes` follow `richText` too.

## 0.10.0

- Rich text reads as HTML or Markdown: `richText: "html"` (or `"markdown"`)
  on the client, or in a request's options, sends the API's `rich_text`
  query parameter on the methods that return records or drafts, so a rich
  text field's value in `data` is a string instead of the document. A
  request's `richText` overrides the client's, and `withOptions` can change
  it. Writing Markdown already worked: `data` is sent as it is.

## 0.9.0

- **Breaking:** the client no longer reads `NOHEAD_API_URL`: a stray value
  sent requests, with the API key, to another host. The base URL is
  `baseUrl`, else `https://api.nohead.io`; pass `baseUrl` to use another
  API, as in `new Nohead({ baseUrl: process.env.NOHEAD_API_URL })`.

- An `APIError`'s `message` names the status, the error type and the
  request ID along with the API's message, as in the Python and Ruby SDKs:
  `422 validation_error: Title is required (request req_…)`, where it was
  only `Title is required`. The API's own text is `apiMessage`.

- `unwrapWebhook` and `webhooks.unwrap` throw a `WebhookVerificationError`
  for an empty secret (`""` or `"whsec_"`, as from an unset environment
  variable), not the platform's `DOMException`.

- `DEFAULT_BASE_URL` is exported: the API's address (`https://api.nohead.io`)
  that a client uses when `baseUrl` isn't set.

- `timeout` is now the longest an attempt may go without progress: to get
  the response, then between chunks of its body. A large response that keeps
  arriving no longer times out; one that stalls still does. An upload's bytes
  get as long as sending them at 64 KiB/s takes, if that is longer.

- `withOptions({ timeout, maxRetries, headers, onRetry })` copies a client
  with other settings; the copy shares the key's project lookup. `headers`
  are added to the client's.

- Redirects are no longer followed, which could send the API key to another
  host or a write as a GET: a `3xx` throws an `APIError` with `type`
  `redirect` and the message
  `301 redirect: The API answered with a redirect to <Location>; check the base URL`.
  A redirect from storage fails an upload with `UploadError`.

- Headers are matched by name in any case, and each is sent once. A call's
  `headers` replace the client's, which replace the SDK's own; the headers
  the request options set (`Idempotency-Key`, `If-Match`,
  `Nohead-Change-Note`, `Content-Type`) always win. A client header
  `authorization` was sent along with the SDK's `Authorization`.

- Empty options count as unset: `apiKey`, `baseUrl` and `projectId` of `""`
  fall back to `NOHEAD_API_KEY` and the defaults, an `idempotencyKey` of
  `""` gets a generated key, an upload's `filename` and `content_type` of
  `""` their defaults, and `imageUrl`'s empty options are left out.

- A `baseUrl` that isn't an `http` or `https` URL throws a `NoheadError`
  when the client is made, not on its first request.

- A path value of `.` or `..` (`records.get("..")`) throws a `NoheadError`,
  `Invalid record_id: ".."`, before anything is sent: URLs resolve them.

- `ifMatch` that isn't a revision number, or an object with one, throws a
  `TypeError` before anything is sent, where an object without one sent
  `If-Match: "undefined"`.

- `NaN` and `Infinity` in a body throw a `TypeError`, where they were sent as
  `null`.

- A list whose response isn't the API's list (a proxy's page, say) throws a
  `NoheadError`, `The API's response could not be read (HTTP 200)`, not a
  `TypeError` or a page without items.

- `Retry-After` is read as a number of seconds (`120`, `1.5`) or an HTTP
  date, in all three of its forms, in GMT. Anything else (`1e3`, `0x10`,
  `-1`, an ISO 8601 time) is ignored and the usual backoff applies.

- An error's details that aren't objects are kept, as
  `{ code: "unknown", message: <the value as text> }`, rather than dropped.

- `assets.upload` sends a stream with `Content-Length: byte_size`, which the
  upload URL is signed for; storage could refuse it without one. Given a string,
  it throws a `TypeError`: pass `await fs.openAsBlob(path)` for a file. Its
  `UploadError` messages name the filename you passed (or `upload`).

- `unwrapWebhook` and `webhooks.unwrap` take an unset `secret` (`undefined`,
  as from a missing environment variable) and throw `WebhookVerificationError`
  `The webhook secret is empty`, not a `TypeError`.

- `imageUrl` throws a `TypeError` for an unknown `fit`
  (`fit must be one of contain, cover, fill`), where it wrote `rs:undefined`
  into the URL.

## 0.8.0

- `Asset` has `file_url`, the file as uploaded, which downloads under its
  filename, and for video and audio `media_url`, which plays it inline (in
  `<video>` and `<audio>`, with range requests). Both are open, never expire
  and are cached on a CDN, like `image_url`.

- `assets.downloadUrl` is removed, with the API's
  `GET /v1/assets/{asset_id}/download-url` and its 2-minute links: use the
  asset's `file_url`.

- An upload larger than the plan allows (10 MB a file on Free, 100 MB on paid
  plans) is refused with a `PlanLimitExceededError` when it starts.

## 0.7.0

- `assets.list({ q, kind })`: `q` finds assets whose filename or alt text
  has every word, ignoring case; `kind` lists only `image`, `video`,
  `audio`, `document` or `other` assets, or several kinds as a list.

- `assets.upload` types a file by its filename's extension when the Blob has
  no type, as Node's `openAsBlob` makes them: `cover.jpg` is now an
  `image/jpeg` asset, not `application/octet-stream`.

## 0.6.0

- API keys now start `nohead_sk_`, or `nohead_pk_` for published-only keys;
  keys in the old `sk_live_` format no longer work. The SDK sends whatever key
  it's given, so only the docs and examples change.

- `assets.update(asset, { filename?, alt? })` renames an asset and sets its
  alt text (`PATCH /v1/assets/{asset_id}`). `Asset` has `alt` (a string or
  `null`), and webhooks can subscribe to `asset.updated`.

- Image URLs are open. `Asset` has `image_url`, the whole image, and
  `imageUrl` from the new `@nohead/sdk/images` (no dependencies) writes any of
  imgproxy's processing options into it, without a request. It also has
  loaders for Next.js (`nextImageLoader`), Astro (`astroImageService`) and
  Nuxt Image (`nuxtImageProvider`, or `getImage` on Nuxt Image 1), which leave
  other images as they are.

- **Breaking:** `assets.imageUrl` is gone, with the API's
  `GET /v1/assets/{asset_id}/image-url`: use `imageUrl` from
  `@nohead/sdk/images`, which needs no request.

- **Breaking:** `Collection` has no `search_enabled`, and `SearchIndex` no
  `enabled`: API keys search every collection they can read.

- `revisions.get(revision)` reads a revision by its own `rev_` ID, as
  webhooks and the activity log name it (`GET /v1/revisions/{revision_id}`).

- `records.create` takes `upsert_on`, a unique field's key: the record
  holding that value is updated instead, if one exists, and `ifMatch`
  applies to that update.

- Collections have `public_search`: whether the project's search tokens find
  their published records. Off by default; `collections.create` and
  `collections.update` take it. A collection's search index has `index`, the
  name a token searches it by.

## 0.5.0

- **Breaking:** field migrations are created under their collection:
  `migrations.create(collection, { field_id, ...changes, dry_run? })`
  (`POST /v1/collections/{collection_id}/migrations`) replaces
  `fields.migrate(field, ...)`. It returns a preview for a dry run and the
  `FieldMigration` otherwise, as before. `FieldMigrateParams` is
  `MigrationCreateParams`, with `field_id`.
- **Breaking:** `drafts.list` no longer takes `record_id`; a record's drafts
  are `records.drafts(record)`.
- **Breaking:** `assets.list`'s `content_type` is one MIME type or `type/*`
  wildcard as a string, or several as a list (sent as
  `filter[content_type][in]`). A comma-separated string no longer lists
  several types: pass a list.
- **Breaking:** `auditEvents.list` sorts by `created_at` or `-created_at`
  (the default), not `id`, and records no longer sort by `id`.
- Webhook events always carry `actor` and `via` (now required in
  `WebhookEventPayload`), and `Via` no longer has `import` or `migration`,
  which were never sent.

## 0.4.0

- **Breaking:** a field's `api_key` is its `key` (in fields, their aliases,
  `fields.create` and `fields.update`), as the editor's "Field key" says.
  API keys keep their name.
- **Breaking:** `collections.schemaChanges.get(schemaChange)` takes the
  schema change's ID alone (`GET /v1/schema-changes/{id}`).
- **Breaking:** `fields.update` no longer takes `type` or `multiple`; they
  rewrite record values, so they are `fields.migrate`. The API refuses a
  body key an operation doesn't take with `400` (`unknown_parameter`, naming
  it), so a misspelt key no longer passes unnoticed.
- `Field` and `FieldCreate` are typed per field type: narrowing on
  `field.type` types its `configuration` (`if (field.type === "enum")
field.configuration.options`), and `EnumFieldConfiguration`,
  `RelationFieldConfiguration`... are exported.

## 0.3.0

- **Breaking:** 0.1.0 and 0.2.0 no longer work with the API: its paths and
  shapes changed (below), so upgrading is required.
- `changeNote` is sent percent-encoded (UTF-8), so change notes work in any
  language: a note outside ASCII used to fail the request.
- Drafts: changes to a record that wait until they are merged into it, now
  or at a set time. `drafts.create`, `list`, `get` (with `expand`, for
  previews), `update`, `discard`, `merge`, `schedule` and `unschedule`, and
  `records.drafts`. Drafts take the type of their data as records do
  (`drafts.get<Post>(id)` is a `NoheadDraft<Post>`, also `Nohead.Draft`),
  and `drafts.create(record)` needs no params to start from the record's
  values. `records.publish` on a live record with a pending draft is a
  `ConflictError` (`draft_pending`). Webhook events gain `DraftEvent`
  (`draft.*`), and a merge's `record.updated` carries its `draft_id`.
- **Breaking:** request options follow what each operation takes, by type:
  `changeNote` only on writes that change records or the schema
  (`WriteOptions`: record writes, `drafts.merge`, collection and field
  writes), not on assets, webhooks, schedules, search index rebuilds or
  other draft writes, which never kept a note. `ifMatch` on
  `records.update`, `delete`, `restore` (new), `publish`, `unpublish` and
  `revisions.revert` (`ConditionalWriteOptions`) and on `drafts.update`,
  `discard` and `merge`. `ConditionalRequestOptions` no longer includes
  `changeNote`.
- **Breaking:** `records.schedule` sets the whole schedule: a time left out
  is cleared (it used to keep its value), and `{}` clears both, as
  `unschedule` does.
- `fields.get()`: one field by ID.
- **Breaking:** the types for what only the web app can do (organizations,
  projects, members and invitations, billing, API keys, usage, account
  changes and redaction, such as `Organization`, `Project`, `ApiKey`, `Billing`) are gone. Those
  operations need a signed-in person, so an API key could never call them,
  and the API reference no longer lists them.
- **Breaking:** the API is resource-oriented. Method names stay; what they
  return and take follows it:
  - Records have no `status`, `schedule` or `deleted`: a record is published
    when `published_at` is set, and has `deleted_at` and `purge_after`.
    Filter with `{ published_at: { exists: true } }`. `records.get` returns
    deleted records too (no `include_deleted`).
  - `records.schedule` and `unschedule` return the schedule, and
    `records.getSchedule`, `records.publication` and
    `records.scheduledChanges` are new. `records.bulk` returns a
    `record_batch`: `BulkRecordsResult` and `BulkRecordsRequest` are now
    `RecordBatch` and `RecordBatchRequest`.
  - Project search takes `filter: { published_at: { exists: true } }`
    instead of `filter: { status }`.
  - Collections, fields, assets and webhooks have `deleted_at` and
    `purge_after` instead of `deleted`, and migrations
    `cancel_requested_at`.
  - `assets.createUpload` returns the asset with its `upload`
    (`AssetWithUpload`, was `AssetUpload`).
  - `fields.reorder` returns the `field_order`; `fields.order` reads it.
  - Webhook event types are those of the activity log (`record.restored`,
    `field.updated`, …, and wildcards such as `record.*`), and event
    payloads carry `actor` and `via`. `SchemaChangedEvent`
    (`schema.changed`) is now `SchemaEvent` (`collection.*` and `field.*`,
    with the `collection`, its `object`, the `schema_change` and, for a
    field, its `field_id`), and `FieldAliasRemovedEvent` is new
    (`field.alias_removed`). There is no `record.imported`. The event data
    types are exported too (`RecordEventData`, `DraftEventData`,
    `AssetEventData`, `SchemaEventData`, `FieldAliasEventData`,
    `WebhookTestEventData`).
  - `webhooks.rotateSecret` returns a `webhook_secret`
    (`WebhookSecretWithValue`, was `WebhookWithSecret`); the old secret
    signs for 24 hours more. `webhooks.secrets.list`,
    `webhooks.secrets.retire`, `webhooks.restore` and
    `webhooks.list({ deleted })` are new. `webhooks.deliveries.retry`
    calls the API's new path.
  - Audit events are `object: "event"`, and name what happened in `type`
    (was `action`). `auditEvents.list` filters by `type`, `resource_type`
    (one, or a list of them), `resource_id`, `actor_type`, `actor_id` and
    `created_at: { gte, gt, lte, lt }` (was `action`, `since` and
    `until`); an unknown filter is an `InvalidRequestError`. Field events
    have the resource type `field`.
  - `records.revisions.list` filters `created_at` by range (was `since`
    and `until`), and revisions' `operation` can be `merge` (not `import`).
  - `ScheduledChange` has no `last_error`, and `SchemaChange` no `status`.
    `ChangeVia` is gone: `Via` names the client a change came through.
  - Exported types for the params that were inline:
    `ScheduledChangeListParams`, `DraftScheduleParams`,
    `FieldReorderParams`, and the filters `AuditEventFilter`,
    `RevisionFilter` and `TimeRange`.
- **Breaking:** the `datetime` field type is now `date`. A plain date field holds
  `YYYY-MM-DD`; with `include_time` it holds a moment, written in the field's
  `time_zone` when it has one. Field migrations take `time_zone`, the zone
  whose day each moment falls on when the time is removed.
- Boolean fields can't be `required`: a boolean is true or false, and no
  value reads as false.
- Text fields take a `format` (`email`, `url`, `slug`; slugs are always
  unique) and text and integer fields `unique`; a taken value's error detail
  has the `record_id` that has it (`code: "taken"`).
- Filters take operators: `{ price: { lt: 50 } }`, with `eq`, `ne`, `gt`,
  `gte`, `lt`, `lte`, `in` (a list) and `exists`, and record lists sort by a
  field's value. Commas and backslashes in list values are escaped, so a
  value can hold a comma.
- Date filters take `today`, and dates with a time `now`.
- `assets.usage()`: where an asset is used, as counts of the records that use
  it (and of those, the published ones) and the 10 most recently updated with
  the fields that use it. Needs the `records:read` scope too.
- `assets.purge()`: permanently deletes a deleted asset now, instead of at
  its `purge_after`, and frees its storage.
- An error reads only the fields of the API's error envelope that have the
  right type, so JSON from a proxy or gateway that merely looks like one no
  longer gives it a non-string `message`, `type` or `requestId`.
- `APIError.type` is typed as the known error types or any string: the API
  can add types, and one newer than the SDK is kept as is. Code that checks
  it exhaustively needs a default branch.
- An error whose type names a built-in property (`constructor`,
  `toString`) is an `APIError`; it used to throw a value that wasn't one.
- An error's `details` keep only entries that are objects, so
  `currentRevision` no longer throws on a `null` one.

## 0.2.0

- `onRetry` client option: called before each retry with the attempt, the
  delay, and the status or error that failed, for example to report retries.
- `assets.upload()` with an `idempotencyKey` no longer fails when it
  completes the upload: the key only starts it. Running the same upload again
  resumes it, and returns an asset that is already `ready` without sending the
  bytes again; once the upload's URL has expired it throws `UploadError`
  (start over with a new key).
- Types follow the API's current contract. They add types only for
  operations an API key can't call, so no method changed.

## 0.1.0

The first release.

- `new Nohead()`, with methods for every operation an API key can call:
  records (with revisions, scheduling, bulk changes and search), collections,
  fields and migrations, assets, webhooks and their deliveries, the audit
  log, feature flags.
- Lists you can `await` for one page or `for await` across every page.
- Typed errors per API error type, retries with idempotency keys, `ifMatch`
  and change notes, `withResponse()`.
- `assets.upload()` in one call, and webhook verification
  (`webhooks.unwrap()`, or `@nohead/sdk/webhooks` without a client).
