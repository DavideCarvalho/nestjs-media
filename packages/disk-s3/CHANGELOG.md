# @dudousxd/nestjs-media-disk-s3

## 1.0.3

### Patch Changes

- [#227](https://github.com/DavideCarvalho/nestjs-media/pull/227) [`91f379a`](https://github.com/DavideCarvalho/nestjs-media/commit/91f379acaa374827ccef90038018b1ebf140e5cb) Thanks [@DavideCarvalho](https://github.com/DavideCarvalho)! - Fewer SQL statements and round trips, and faster image conversions. No API or behaviour change.
  
  - **core:** eager conversions and attachment variants run in parallel, at most 4 at once in the process (each `attach` always has one). They are still recorded in preset order. If one fails, no other starts, and those already written are recorded before the error is thrown. `createFromFile` no longer reads a `Buffer` back from the disk. Replacing a single-file collection no longer reads each old record a second time.
  - **nestjs:** `serve()` and `url()` read the record once, not twice.
  - **typeorm:** `save()` is one upsert instead of `BEGIN`, `SELECT`, write, `COMMIT` (a data source with a subscriber that sees the media entity keeps the old path). Auto-schema adds `idx_media_owner` to a table created before that index existed. On a very large Postgres table, create it yourself first with `CREATE INDEX CONCURRENTLY idx_media_owner ON media ("ownerType", "ownerId", collection)`, so the boot doesn't hold writes while it builds.
  - **mikro-orm:** the entity declares `idx_media_owner`; `ensureMediaSchema()` or your next migration adds it. `nextOrder()` reads one row, not the whole collection.
  - **drizzle:** `createMediaTable()` (SQLite) creates the `idx_media_owner` index `mediaTable` already declared.
  - **all SQL stores:** `list()` with a cursor starts at the cursor instead of scanning every earlier row.
  - **dashboard:** copying or moving a folder transfers 8 files at once within a disk, 4 between disks.
  - **disk-s3:** a multipart part is sent without copying it in memory first.

## 1.0.0

### Major Changes

- [#226](https://github.com/DavideCarvalho/nestjs-media/pull/226) [`38b17f6`](https://github.com/DavideCarvalho/nestjs-media/commit/38b17f6b572db474750a839e4c7bbb1970104627) Thanks [@DavideCarvalho](https://github.com/DavideCarvalho)! - Refresh dependencies to their latest versions and promote every package still at 0.x to 1.0.0.

## 0.10.0

### Minor Changes

- [#211](https://github.com/DavideCarvalho/nestjs-media/pull/211) [`8f3315e`](https://github.com/DavideCarvalho/nestjs-media/commit/8f3315e3ba7c4825a51dbf413e1a9615a058312b) Thanks [@DavideCarvalho](https://github.com/DavideCarvalho)! - Require Node.js 24 or newer: `engines.node` is now `>=24` (was `>=20`, or unset). CI tests on Node 24 and 26. Upgrade Node, then the packages.

  **Breaking (`@dudousxd/nestjs-media-core`):** the `MediaDiagnosticEnvelope` type, kept only for code written against the old media-specific envelope, is removed. Type a message from an `aviary:media:<event>` channel as `DiagnosticEvent` from `@dudousxd/nestjs-diagnostics` (same shape). See the docs' Upgrading page.

## 0.9.0

### Minor Changes

- [#199](https://github.com/DavideCarvalho/nestjs-media/pull/199) [`fa191a3`](https://github.com/DavideCarvalho/nestjs-media/commit/fa191a3e7a982e71e23b8cdd9fd67deec3848437) Thanks [@DavideCarvalho](https://github.com/DavideCarvalho)! - **Breaking:** `S3Driver` is removed — store files on `@nestjs/storage`'s `S3Disk`. This package is now the side-car for what `S3Disk` keeps private: `s3Multipart(options)` takes the same `S3DiskOptions` object (so prefix, endpoint and addressing style line up) and implements `MultipartUploadDriver` (`createMultipartUpload`, `uploadPart`, `presignUploadPart`, `completeMultipartUpload`, `abortMultipartUpload`) plus `listFolders(prefix)` (`ListObjectsV2` with a delimiter). Over `fetch` + SigV4, like `S3Disk`: the `@aws-sdk/*` peers and the `@smithy/*` dependencies are gone. `hardenBodyStream` and the XML-entity fallback are removed with the driver.

  `@dudousxd/nestjs-media-disk-local` is discontinued: use `LocalDisk` from `@nestjs/storage`.

### Patch Changes

- [#199](https://github.com/DavideCarvalho/nestjs-media/pull/199) [`fa191a3`](https://github.com/DavideCarvalho/nestjs-media/commit/fa191a3e7a982e71e23b8cdd9fd67deec3848437) Thanks [@DavideCarvalho](https://github.com/DavideCarvalho)! - Fix packages that could be published without files their `exports` point to. The two tsup passes (ESM, CJS) no longer each clean `dist/` while running at the same time; `dist/` is cleaned once before the build. A new `check:exports` step (also `prepack`) fails the release if any `exports`/`main`/`types` path is missing.

- [#199](https://github.com/DavideCarvalho/nestjs-media/pull/199) [`fa191a3`](https://github.com/DavideCarvalho/nestjs-media/commit/fa191a3e7a982e71e23b8cdd9fd67deec3848437) Thanks [@DavideCarvalho](https://github.com/DavideCarvalho)! - One page size for folder listings. `listFolderLevel()` returned 50 entries per page when it folded a flat listing but 1000 through the S3 side-car's `listFolders`. Both paths now use `limit`, or the new `DEFAULT_FOLDER_LISTING_LIMIT` (50) when absent, capped at `MAX_FOLDER_LISTING_LIMIT` (1000, S3's per-request maximum). `listFolderLevel()` passes the resolved `limit` to the side-car, `s3Multipart().listFolders()` defaults to 50 on its own, and a `limit` that is not a positive integer is a `RangeError` on every path. New export: `folderListingLimit()`.

## 0.8.4

### Patch Changes

- fix(deps): update dependency @smithy/signature-v4 to v5.7.5 ([#192](https://github.com/DavideCarvalho/nestjs-media/issues/192))

## 0.8.3

### Patch Changes

- [#185](https://github.com/DavideCarvalho/nestjs-media/pull/185) [`f5cce8e`](https://github.com/DavideCarvalho/nestjs-media/commit/f5cce8e47ce16e2b3c13d2ac9f6b4c15fb1a296f) Thanks [@DavideCarvalho](https://github.com/DavideCarvalho)! - `deleteMany` now works on MinIO versions that reject `DeleteObjects` with `MissingContentMD5`: it falls back to single deletes and remembers.

## 0.8.2

### Patch Changes

- fix(deps): update dependency @smithy/signature-v4 to v5.7.4 ([#153](https://github.com/DavideCarvalho/nestjs-media/issues/153))

## 0.8.1

### Patch Changes

- fix(deps): update dependency @smithy/protocol-http to v5.6.2 ([#152](https://github.com/DavideCarvalho/nestjs-media/issues/152))

## 0.8.0

### Minor Changes

- c03d5c7: Byte-range reads: `stream(path, { start, end })`, and a range-honouring `object/raw`.

  Every read in this library was all-or-nothing. `stream()` gave you the object from byte zero, so
  anything that wanted a slice — a file header, a footer, one page in the middle — had to transfer the
  whole object to reach it. For a thumbnail that is fine. For the 302 MB SQLite database or the 2 GB
  Parquet file someone dropped in a bucket, it means the console can either download it or show
  nothing, and it showed nothing.

  `StorageDriver.stream(path, range?)` now takes a `ReadRangeOptions { start, end? }` — both bounds
  inclusive, `end` omitted meaning "to EOF", the same convention as HTTP `Range`, because that is what
  it becomes at both ends of the wire. The S3 driver passes it through as `Range:` on `GetObject`; the
  local driver hands it to `createReadStream` (whose `end` is inclusive too, so no ±1); the in-memory
  test driver slices its buffer. The shared conformance suite gained cases for a mid-file range, a
  range running past EOF (clamps, never throws), and an open-ended one, so every driver has to agree.

  `DriverCapabilities.ranged` is **required**, not optional, and that is the breaking edge of this
  change: a third-party driver will stop compiling until it answers the question. That is the point. A
  driver that accepts the argument and quietly ignores it returns the whole object to a caller who
  asked for 64 KB, and the caller cannot tell — it just reads a few hundred megabytes believing it
  holds one page. A compile error is a much better way to find out than a memory spike in production.

  On the console side, `GET disks/:disk/object/raw` now speaks the protocol properly: `Accept-Ranges:
bytes` on every response, `206` with `Content-Range` and a sliced `Content-Length` for a satisfiable
  range, `416` with `Content-Range: bytes */<size>` for one that isn't, and a plain `200` — byte for
  byte what it served before — when there is no `Range` header or the header is malformed, per RFC 9110. `bytes=a-b`, `bytes=a-`, and the suffix form `bytes=-n` are all understood; a multi-range
  request is ignored rather than half-answered. A range against a disk whose driver reports
  `ranged: false` fails loudly instead of silently returning everything.

  The browser client gained `objectRange(disk, key, start, end)`. It throws when the server answers
  `200`, which is the entire reason it exists as a function rather than a `fetch` call at each call
  site: a reverse proxy that strips `Range` turns a 64 KB page read into a 302 MB one, and the failure
  would otherwise surface as a hang rather than an error.

## 0.7.2

### Patch Changes

- 36dd0b0: Stop the next `core` minor from publishing twelve packages as 1.0.0.

  Twelve packages declared their peer dependency on `@dudousxd/nestjs-media-core` as `workspace:*`. Changesets treats a peer bump as breaking for the dependent, and "breaking" on a `0.x` package means `1.0.0` — so the first minor `core` takes would promote the entire repo at once, with no `major` changeset anywhere in sight.

  This has not fired yet only because `core` has not taken a minor recently. The identical bug did fire in `nestjs-agent`, where six packages were queued to publish as `1.0.0` off a routine SPI change and were caught in the release PR.

  Ranges are now `>=0.8.0 <1.0.0`. `onlyUpdatePeerDependentsWhenOutOfRange` is already set in the changesets config; it just needs a range a `0.9.0` core still satisfies.

  Verified by simulation rather than argument: adding a throwaway `core: minor` changeset and running `changeset version` produces twelve `1.0.0` bumps before this change and zero after — `core` goes to `0.9.0` and every dependent stays on a patch.

  `workspace:*` in `dependencies` is left alone; it is resolved at publish and causes none of this. Only peers matter.

## 1.0.0

### Patch Changes

- Updated dependencies [8852c83]
  - @dudousxd/nestjs-media-core@0.8.0

## 0.7.0

### Minor Changes

- 556cae9: `stream()` now returns a hardened Body: connection death surfaces as a stream error instead of a silent permanent hang.

  Since response-checksum validation became the AWS SDK default, GetObject bodies are smithy `ChecksumStream`s wired to the socket with a bare legacy `pipe()`, which drops source errors. If S3/MinIO kills the connection mid-stream (e.g. idle timeout while the consumer applies backpressure), the Body never emits anything — pending reads hang forever and GC can collect the consumer's suspended await chain. `hardenBodyStream` (also exported) walks the `.source` wrapper chain and bridges error/premature-close from every layer into the Body, and tears the chain down (releasing the socket) when the Body is destroyed early.

## 0.6.9

### Patch Changes

- Updated dependencies [74e9f4d]
  - @dudousxd/nestjs-media-core@0.7.0

## 0.6.8

### Patch Changes

- Updated dependencies [9901000]
  - @dudousxd/nestjs-media-core@0.6.7

## 0.6.7

### Patch Changes

- Updated dependencies [70cba69]
  - @dudousxd/nestjs-media-core@0.6.6

## 0.6.6

### Patch Changes

- Updated dependencies [1410953]
  - @dudousxd/nestjs-media-core@0.6.5

## 0.6.5

### Patch Changes

- Updated dependencies [7c87433]
  - @dudousxd/nestjs-media-core@0.6.4

## 0.6.4

### Patch Changes

- caa8eea: `temporaryUrl()` gains an optional `TemporaryUrlOptions` argument (`responseContentType` / `responseContentDisposition`). The S3 driver maps these to the presigned GET's `response-content-type` / `response-content-disposition` overrides so a signed download can force a filename and content type. Backwards-compatible: the third argument is optional and existing 2-argument calls are unchanged.
- Updated dependencies [caa8eea]
  - @dudousxd/nestjs-media-core@0.6.3

## 0.6.3

### Patch Changes

- 76e953c: `S3Driver.list()` now falls back to a SigV4-signed raw GET + manual XML parse when fast-xml-parser rejects valid entity references in the `ListObjectsV2` response (a failure mode for consumers pinning fast-xml-parser >= 5.7). Happy path unchanged.

## 0.6.2

### Patch Changes

- 1d93957: Implement `S3Driver.stat()` (HeadObject) and `S3Driver.deleteMany()` (DeleteObjects, chunked at 1000 keys).
- Updated dependencies [03d5b48]
  - @dudousxd/nestjs-media-core@0.6.2

## 0.6.1

### Patch Changes

- Updated dependencies [28734af]
  - @dudousxd/nestjs-media-core@0.6.1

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

## 0.4.0

### Minor Changes

- be47230: Media diagnostics now publish through `@dudousxd/nestjs-diagnostics` (`aviary:media:*`), so any app using `@dudousxd/nestjs-diagnostics-telescope`'s generic watcher auto-captures media events (upload/attach/conversion/delete) with zero per-lib wiring. The standalone `MediaWatcher` is superseded by that bridge but kept for standalone use.

### Patch Changes

- Updated dependencies [be47230]
  - @dudousxd/nestjs-media-core@0.4.0

## 0.3.0

### Minor Changes

- 99777bb: Add a driver-agnostic `list(prefix, options?)` to the `StorageDriver` contract (returns `{ folders, files, cursor? }`), implemented for the S3 (ListObjectsV2 with optional bucket override), local (readdir), and in-memory drivers, plus a `list` capability flag. The S3 `list` honours `options.bucket` for admin cross-bucket browsing. The MikroORM database adapter now supports MikroORM 7 (peer `^6 || ^7`).

### Patch Changes

- Updated dependencies [99777bb]
  - @dudousxd/nestjs-media-core@0.3.0
