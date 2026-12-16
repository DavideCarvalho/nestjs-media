# @dudousxd/nestjs-media-upload-redis

## 1.0.0

### Major Changes

- [#226](https://github.com/DavideCarvalho/nestjs-media/pull/226) [`38b17f6`](https://github.com/DavideCarvalho/nestjs-media/commit/38b17f6b572db474750a839e4c7bbb1970104627) Thanks [@DavideCarvalho](https://github.com/DavideCarvalho)! - Refresh dependencies to their latest versions and promote every package still at 0.x to 1.0.0.

## 0.9.0

### Minor Changes

- [#211](https://github.com/DavideCarvalho/nestjs-media/pull/211) [`8f3315e`](https://github.com/DavideCarvalho/nestjs-media/commit/8f3315e3ba7c4825a51dbf413e1a9615a058312b) Thanks [@DavideCarvalho](https://github.com/DavideCarvalho)! - Require Node.js 24 or newer: `engines.node` is now `>=24` (was `>=20`, or unset). CI tests on Node 24 and 26. Upgrade Node, then the packages.

  **Breaking (`@dudousxd/nestjs-media-core`):** the `MediaDiagnosticEnvelope` type, kept only for code written against the old media-specific envelope, is removed. Type a message from an `aviary:media:<event>` channel as `DiagnosticEvent` from `@dudousxd/nestjs-diagnostics` (same shape). See the docs' Upgrading page.

## 0.8.0

### Minor Changes

- [#209](https://github.com/DavideCarvalho/nestjs-media/pull/209) [`d42f192`](https://github.com/DavideCarvalho/nestjs-media/commit/d42f19226f93952584e162cef614d72a8960e967) Thanks [@DavideCarvalho](https://github.com/DavideCarvalho)! - Media follows the request's tenant from `@dudousxd/nestjs-context` (opt-in, off by default).

  - `MediaModule.forRoot({ tenancy })`: `'inherit'` (default, follows `ContextModule`'s `tenancy.enabled`), `false`, or `{ enabled, kinds, nullRows }`.
  - With tenancy on, `attach` and resumable uploads stamp the tenant (an explicit `tenantId` wins); `library.get/list/locate/url`, conversions, `MediaService.serve/url/delete`, upload sessions and the dashboard's library and uploads views apply the matching rule on top of `authorize`. A record or session of another tenant is not found (404), never 403.
  - Every store gains a nullable `tenant_id` (TypeORM, MikroORM, Drizzle sqlite/pg incl. upload sessions, the Prisma model docs) with an index, and `enableTenancy()`. With tenancy on and the column missing, the boot fails with `MediaTenancyUnavailableError` and the fix. With tenancy off, the column is never read or written.
  - Hidden or missing behaves the same: `library.delete()`, `MediaService.delete()` and upload `abort()` are a silent no-op. With tenancy on, the dashboard's delete record and cancel upload are a 404, whether the id belongs to another tenant or doesn't exist.
  - A store's `save` (and the Drizzle pg session store's `create`/`update`) returns the `tenantId` it persisted: none while tenancy is off. TypeORM writes the row and its tenant in one transaction.
  - New `library.get(id)`. Docs: the Tenancy page, with backfill SQL.

## 0.7.12

### Patch Changes

- [#199](https://github.com/DavideCarvalho/nestjs-media/pull/199) [`fa191a3`](https://github.com/DavideCarvalho/nestjs-media/commit/fa191a3e7a982e71e23b8cdd9fd67deec3848437) Thanks [@DavideCarvalho](https://github.com/DavideCarvalho)! - Fix packages that could be published without files their `exports` point to. The two tsup passes (ESM, CJS) no longer each clean `dist/` while running at the same time; `dist/` is cleaned once before the build. A new `check:exports` step (also `prepack`) fails the release if any `exports`/`main`/`types` path is missing.

## 0.7.11

### Patch Changes

- [#172](https://github.com/DavideCarvalho/nestjs-media/pull/172) [`fa54cc3`](https://github.com/DavideCarvalho/nestjs-media/commit/fa54cc3c477c4e8f0821074b5752f39350340bab) Thanks [@DavideCarvalho](https://github.com/DavideCarvalho)! - Cut memory and round trips on the upload and conversion paths:

  - `ResumableUploadManager.complete()` on a disk without native multipart streams the parts, one at a time, into a single `put` instead of concatenating them in memory.
  - `LocalDriver.put()` writes a stream to disk as it arrives (via a temp file renamed into place) instead of buffering it whole.
  - Eager conversions during `attach()` read the original once (or not at all when it was passed as a Buffer) and save the record once, instead of a store lookup, a disk read and a save per preset.
  - Concurrent `ensureConversion()` calls for the same media and conversion share one generation.
  - The dashboard's folder delete uses the disk's `deleteMany` per listed page.
  - `RedisUploadSessionStore.list()` no longer fails with `WRONGTYPE` when a session has recorded multipart parts, and reads sessions with one `MGET` per scan page (falling back to `GET` when the client has no `mget`).

## 0.7.10

### Patch Changes

- 36dd0b0: Stop the next `core` minor from publishing twelve packages as 1.0.0.

  Twelve packages declared their peer dependency on `@dudousxd/nestjs-media-core` as `workspace:*`. Changesets treats a peer bump as breaking for the dependent, and "breaking" on a `0.x` package means `1.0.0` — so the first minor `core` takes would promote the entire repo at once, with no `major` changeset anywhere in sight.

  This has not fired yet only because `core` has not taken a minor recently. The identical bug did fire in `nestjs-agent`, where six packages were queued to publish as `1.0.0` off a routine SPI change and were caught in the release PR.

  Ranges are now `>=0.8.0 <1.0.0`. `onlyUpdatePeerDependentsWhenOutOfRange` is already set in the changesets config; it just needs a range a `0.9.0` core still satisfies.

  Verified by simulation rather than argument: adding a throwaway `core: minor` changeset and running `changeset version` produces twelve `1.0.0` bumps before this change and zero after — `core` goes to `0.9.0` and every dependent stays on a patch.

  `workspace:*` in `dependencies` is left alone; it is resolved at publish and causes none of this. Only peers matter.

## 1.0.0

### Patch Changes

- 8852c83: Resumable uploads can now carry **opaque application metadata** from `createUpload` through to the
  upload diagnostics events. `CreateUploadInput` and `UploadSession` gain an optional
  `metadata?: Record<string, unknown>`, and it is echoed on the `upload.start` / `upload.complete`
  payloads. The library never reads it.

  This closes the gap that forced every host into a client round-trip after the bytes landed. Before,
  `upload.complete` told you only _that_ an object arrived at `disk`/`key` — not what it was for — so
  acting on it (index it, attach it to a record, start a workflow) meant the client had to call a
  finalize endpoint afterwards, and an abandoned or crashed client left the object orphaned in storage,
  uploaded but never processed. Now the host stamps its own correlation data up front and acts purely
  on the server-side event:

  ```ts
  await uploads.createUpload({ disk, key, size, metadata: { collectionId } });

  subscribe(channelName("media", "upload.complete"), (message) => {
    const { key, disk, metadata } = message.payload;
    // metadata.collectionId is right here — no finalize call, no orphans
  });
  ```

  Omitting `metadata` changes nothing: the key is absent from the session and from both payloads.

  `@dudousxd/nestjs-media-upload-redis` is updated to round-trip the field. Its `create()` already
  serialised the whole session, but `deserialize()` rebuilds sessions field by field, so without this
  the metadata would have been silently dropped on read and never reached `upload.complete`.

- Updated dependencies [8852c83]
  - @dudousxd/nestjs-media-core@0.8.0

## 0.7.8

### Patch Changes

- Updated dependencies [74e9f4d]
  - @dudousxd/nestjs-media-core@0.7.0

## 0.7.7

### Patch Changes

- 9901000: Add `@dudousxd/nestjs-media-dashboard` — a standalone, navigable `/media` console.

  A self-mounting React SPA + JSON API (like `@dudousxd/nestjs-durable-dashboard`) for browsing storage disks and their object tree, watching live resumable uploads, and browsing the media library by collection with variant thumbnails. Mount with `MediaDashboardModule.forRoot({ basePath, apiBasePath, actions })`; depends only on `-core` and resolves the media tokens by value, degrading to empty shapes when a `MediaStore`/upload store is absent (never throws). Destructive actions (delete/copy/move object, delete record, cancel session) are gated behind `actions: true` (default off). No built-in auth — the host guards the mount.

  Note on "Cancel session": it removes the resumable session record from the upload store (so it stops showing as in-progress) but does NOT tear down an underlying native multipart upload — the decoupled console resolves only the `UploadSessionStore`, not the `ResumableUploadManager` that owns `abort()`. An incomplete multipart is reaped by the bucket lifecycle policy.

  Supporting SPI added to enable the console (all optional/additive — non-breaking):

  - **core**: `MediaStore.list?(filter, page)` — paginated global record listing with an opaque `(createdAt, id)` keyset cursor (`MediaListFilter`/`MediaListPage`/`MediaListResult`); `UploadSession.createdAt?` for upload age.
  - **database adapters** (mikro-orm, typeorm, prisma, drizzle): implement `list()` with a `(collection, createdAt, id)` index. For already-deployed tables add a manual `CREATE INDEX` migration.
  - **upload-redis / testing**: set `createdAt` on session create; in-memory `MediaStore.list()`.

- Updated dependencies [9901000]
  - @dudousxd/nestjs-media-core@0.6.7

## 0.7.6

### Patch Changes

- 70cba69: Add a Telescope media dashboard (`mediaTelescopeExtension()`) plus the SPI it needs.

  - **core**: optional `list?()` on `ResumableUploadManager` (`UploadSessionListFilter`); optional `count?()`/`aggregate?()` on `MediaStore` (`MediaCountFilter`, `MediaAggregateQuery`, `MediaAggregateBucket`, `MediaAggregateResult`). All additions are optional — no breaking changes.
  - **nestjs**: export `MEDIA_STORE`, `MEDIA_UPLOAD_SESSIONS`, `MEDIA_STORAGE_SHARED` DI tokens; wire the shared storage alias.
  - **telescope**: new `mediaTelescopeExtension()` declarative extension — a `media.overview` dashboard with 12 data providers (in-progress uploads, active count, success rate, uploads/throughput over time, recent uploads, library totals, by-collection, storage-by-disk, storage writes over time, attachment activity, disks). Every provider degrades to an empty shape when the media module or an optional SPI method is absent (never throws).
  - **database adapters** (mikro-orm, typeorm, prisma, drizzle): implement `count()`/`aggregate()` with supporting indexes. MikroORM uses a raw connection query with quoted aliases to avoid Postgres case-folding zeroing the aggregate sums.
  - **testing / upload-redis**: in-memory + Redis implementations of the new SPI methods.

  > Note: the new adapter indexes are created automatically for fresh tables. For already-deployed media tables, add a manual `CREATE INDEX` migration (see each adapter's index definition).

- Updated dependencies [70cba69]
  - @dudousxd/nestjs-media-core@0.6.6

## 0.7.5

### Patch Changes

- Updated dependencies [1410953]
  - @dudousxd/nestjs-media-core@0.6.5

## 0.7.4

### Patch Changes

- Updated dependencies [7c87433]
  - @dudousxd/nestjs-media-core@0.6.4

## 0.7.3

### Patch Changes

- Updated dependencies [caa8eea]
  - @dudousxd/nestjs-media-core@0.6.3

## 0.7.2

### Patch Changes

- Updated dependencies [03d5b48]
  - @dudousxd/nestjs-media-core@0.6.2

## 0.7.1

### Patch Changes

- 39f8697: `RedisUploadSessionStore` implements `addPart`/`listParts` backed by a per-session
  `…:<id>:parts` hash (atomic `HSET` per part number, out-of-order safe), TTL-bounded, and
  removed with the session on `delete`. Enables the parallel multipart upload path.
- Updated dependencies [28734af]
  - @dudousxd/nestjs-media-core@0.6.1

## 0.7.0

### Minor Changes

- b2d87b7: Add `RedisUploadSessionStore.list(filter?)` to enumerate the currently-stored (in-progress) upload sessions, optionally filtered by `disk` and/or `keyPrefix` — for admin-facing "uploads in progress" views. It scans keys under the store's prefix, so it requires a redis client with a `scan` method (ioredis has one); `MinimalRedis.scan` is optional, so existing minimal adapters keep compiling. No change to the core `UploadSessionStore` interface.

## 0.6.0

### Minor Changes

- b2f3d74: Proxy/tus uploads now stream each chunk into a native S3 multipart upload instead of buffering the whole file at `complete()`.

  - `ResumableUploadManager` uses the target disk's native multipart when `capabilities.multipart` is set: `createMultipartUpload` on start, one `uploadPart` per PATCH chunk (one chunk = one part), `completeMultipartUpload` on finish, `abortMultipartUpload` on abort. No whole-file `Buffer.concat` and no `get`-all read remain on the multipart path. Non-multipart disks (local, in-memory) keep the existing temp-object + concat behavior unchanged.
  - `disk-s3` gains a server-side `uploadPart(path, uploadId, partNumber, body)` for the proxy path (the presigned variant already existed for the direct path).
  - `RedisUploadSessionStore` now round-trips the new `multipartUploadId` / `partETags` session fields through `get()`, so multipart state survives a resume across replicas.

### Patch Changes

- Updated dependencies [b2f3d74]
  - @dudousxd/nestjs-media-core@0.6.0

## 0.5.0

### Minor Changes

- 05af5b4: Add presigned S3 multipart direct uploads (DirectUploadManager + MultipartUploadDriver surface + MediaDirectUploadController + MediaModule.direct option) and a Redis UploadSessionStore adapter (@dudousxd/nestjs-media-upload-redis) for multi-replica resumable proxy uploads. Both modes selectable via uploadMode.

### Patch Changes

- Updated dependencies [05af5b4]
  - @dudousxd/nestjs-media-core@0.5.0
