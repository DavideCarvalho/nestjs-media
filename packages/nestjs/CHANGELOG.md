# @dudousxd/nestjs-media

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

## 0.13.0

### Minor Changes

- [#212](https://github.com/DavideCarvalho/nestjs-media/pull/212) [`126491c`](https://github.com/DavideCarvalho/nestjs-media/commit/126491c43d607a5f535eb07d32d9a9015c375d6c) Thanks [@DavideCarvalho](https://github.com/DavideCarvalho)! - The full tenancy contract of `@dudousxd/nestjs-context` (2.1+), feature-detected so older contexts keep working. Media's reader is now the context's reference reader, so `tenancy.kinds` scopes by the matching level of a nested tenant chain (`kinds: ['clinic']` stamps and reads the clinic of a unit), and the `tenancy` option gains `family` and `required` (a read or write with no tenant throws the context's `TenantRequiredError`, 403; the boot check never does). New `tenancy.pathPrefix` (default `false`): new library files of a tenant are stored under `t/<tenantId>/`; existing files never move. The console shows each library record's and upload session's organization (`tenant: { id, label }`, labelled by the context's `tenancy.label`, else the id), and with `pathPrefix` a tenant's disk browsing (the object browser, its dev tools and the search) is confined to its own `t/<tenantId>/`: any other key, pre-prefix ones and `..`/encoded/absolute escapes included, is a 404, while a viewer of every tenant still sees every key. The search answers no hits instead of failing when a tenant is required. Core exports `tenantLabels`, `tenantPathPrefix` and the `MediaTenantLevel` type.

## 0.12.0

### Minor Changes

- [#211](https://github.com/DavideCarvalho/nestjs-media/pull/211) [`8f3315e`](https://github.com/DavideCarvalho/nestjs-media/commit/8f3315e3ba7c4825a51dbf413e1a9615a058312b) Thanks [@DavideCarvalho](https://github.com/DavideCarvalho)! - Require Node.js 24 or newer: `engines.node` is now `>=24` (was `>=20`, or unset). CI tests on Node 24 and 26. Upgrade Node, then the packages.

  **Breaking (`@dudousxd/nestjs-media-core`):** the `MediaDiagnosticEnvelope` type, kept only for code written against the old media-specific envelope, is removed. Type a message from an `aviary:media:<event>` channel as `DiagnosticEvent` from `@dudousxd/nestjs-diagnostics` (same shape). See the docs' Upgrading page.

## 0.11.0

### Minor Changes

- [#209](https://github.com/DavideCarvalho/nestjs-media/pull/209) [`d42f192`](https://github.com/DavideCarvalho/nestjs-media/commit/d42f19226f93952584e162cef614d72a8960e967) Thanks [@DavideCarvalho](https://github.com/DavideCarvalho)! - Media follows the request's tenant from `@dudousxd/nestjs-context` (opt-in, off by default).

  - `MediaModule.forRoot({ tenancy })`: `'inherit'` (default, follows `ContextModule`'s `tenancy.enabled`), `false`, or `{ enabled, kinds, nullRows }`.
  - With tenancy on, `attach` and resumable uploads stamp the tenant (an explicit `tenantId` wins); `library.get/list/locate/url`, conversions, `MediaService.serve/url/delete`, upload sessions and the dashboard's library and uploads views apply the matching rule on top of `authorize`. A record or session of another tenant is not found (404), never 403.
  - Every store gains a nullable `tenant_id` (TypeORM, MikroORM, Drizzle sqlite/pg incl. upload sessions, the Prisma model docs) with an index, and `enableTenancy()`. With tenancy on and the column missing, the boot fails with `MediaTenancyUnavailableError` and the fix. With tenancy off, the column is never read or written.
  - Hidden or missing behaves the same: `library.delete()`, `MediaService.delete()` and upload `abort()` are a silent no-op. With tenancy on, the dashboard's delete record and cancel upload are a 404, whether the id belongs to another tenant or doesn't exist.
  - A store's `save` (and the Drizzle pg session store's `create`/`update`) returns the `tenantId` it persisted: none while tenancy is off. TypeORM writes the row and its tenant in one transaction.
  - New `library.get(id)`. Docs: the Tenancy page, with backfill SQL.

## 0.10.0

### Minor Changes

- [#199](https://github.com/DavideCarvalho/nestjs-media/pull/199) [`fa191a3`](https://github.com/DavideCarvalho/nestjs-media/commit/fa191a3e7a982e71e23b8cdd9fd67deec3848437) Thanks [@DavideCarvalho](https://github.com/DavideCarvalho)! - **Breaking:** the upload routes are now protected only with NestJS's first-party tools (`@nestjs/authentication`, `@nestjs/authorization`), and unprotected upload routes refuse to boot in production.

  - New `decorators?: ClassDecorator[]` on `MediaModule.forRoot`/`forRootAsync` (static on the async variant), applied to every upload controller the module mounts, e.g. `[UseGuards(AuthenticationGuard), Can(MediaPolicy, 'upload')]`. Each registration decorates fresh controller subclasses, so decorators never leak between registrations.
  - The upload controllers are marked `@Can.Anyone()`-open (`'authorization:can-anyone'`), so `@nestjs/authorization`'s deny-by-default global guard doesn't refuse them; a `Can(...)` passed through `decorators` is still enforced.
  - Removed the `guards` option (both the array and the per-surface `{ tus, multipart, direct }` form) and the `MediaUploadGuards` type.
  - When `NODE_ENV === 'production'`, `forRoot`/`forRootAsync` throw if they mount any upload controller with no `decorators` (an empty array counts as none); the error names both ways to protect them. A registration that mounts nothing boots as usual, and outside production undecorated routes mount open, as before.

  Migration: `guards: [AuthGuard]` → `decorators: [UseGuards(AuthGuard)]`; per-surface guards → `routes: false` (or `mount`) plus your own subclasses of `MediaUploadController` / `MediaMultipartUploadController` / `MediaDirectUploadController`, each decorated as you need.

- [#199](https://github.com/DavideCarvalho/nestjs-media/pull/199) [`fa191a3`](https://github.com/DavideCarvalho/nestjs-media/commit/fa191a3e7a982e71e23b8cdd9fd67deec3848437) Thanks [@DavideCarvalho](https://github.com/DavideCarvalho)! - Mount the routes yourself. `MediaModule.forRoot`/`forRootAsync` take `routes: false` to mount no upload controller (the per-surface `mount: { tus?, multipart?, direct? }`, formerly `forRootAsync`-only, now works on `forRoot` too), and `MediaDashboardModule.forRoot`/`forRootAsync` take `routes: false` to mount no console controller. Every provider keeps working, so you serve the same routes from controllers of your own, protected with ordinary Nest decorators, by extending the exported controller classes (`@Can(MediaPolicy, 'upload') @Controller('api/uploads') class UploadsController extends MediaUploadController {}`). The dashboard now exports `MediaDashboardUiController`, `MediaConsoleReadController` and `MediaConsoleActionsController`, and its modules export the providers those controllers inject. The docs gain one "Protecting the routes" section: mount them yourself, or `decorators`, and the production rule that requires one of the two.

- [#199](https://github.com/DavideCarvalho/nestjs-media/pull/199) [`fa191a3`](https://github.com/DavideCarvalho/nestjs-media/commit/fa191a3e7a982e71e23b8cdd9fd67deec3848437) Thanks [@DavideCarvalho](https://github.com/DavideCarvalho)! - **Breaking:** `MediaModule` runs on `StorageModule` from `@nestjs/storage` (new peer `>=0.0.5 <0.1.0`; Nest peer floor `^12.1`, which `@nestjs/storage` requires).

  - `default` and `disks` are removed from `MediaModuleOptions`: register `StorageModule.forRoot({ default, disks })`. `MediaModule` injects `Storage` and fails at boot, naming `StorageModule`, when it's missing.
  - New `multipart?: Record<disk, MultipartUploadDriver>` (e.g. `{ s3: s3Multipart(opts) }`); a name that isn't a `StorageModule` disk fails at boot. Direct uploads need one.
  - `store` and `uploadSessions` accept `{ inject, useFactory }` (static on `forRootAsync`), e.g. `typeOrmMediaStore({ connectionName })`. `forRootAsync`'s factory now runs once.
  - New `MediaService.serve(id, conversion, { req, res, ... })` through `serveFile()` (Range, ETag/304, nosniff, safe inline), plus `url()`, `attach()`, `delete()`; the optional `authorize(user, action, record)` hook checks them (`read` / `attach` / `delete`).
  - Removed: `MediaService.disk()` / `diskNames()`, the `MEDIA_STORAGE` and `MEDIA_STORAGE_SHARED` tokens, the `@dudousxd/nestjs-media/storage` entry, the `FileNotFoundError` / `UnknownDiskError` / storage-type re-exports. New `MEDIA_MULTIPART` token (`Symbol.for('nestjs-media:multipart')`).
  - The direct-upload routes answer 400 for a key `@nestjs/storage` would refuse.
  - The `raw-storage` skill is removed (raw storage is `@nestjs/storage`); `media-module-setup` and `resumable-and-direct-uploads` are updated.

### Patch Changes

- [#199](https://github.com/DavideCarvalho/nestjs-media/pull/199) [`fa191a3`](https://github.com/DavideCarvalho/nestjs-media/commit/fa191a3e7a982e71e23b8cdd9fd67deec3848437) Thanks [@DavideCarvalho](https://github.com/DavideCarvalho)! - Fix packages that could be published without files their `exports` point to. The two tsup passes (ESM, CJS) no longer each clean `dist/` while running at the same time; `dist/` is cleaned once before the build. A new `check:exports` step (also `prepack`) fails the release if any `exports`/`main`/`types` path is missing.

- [#199](https://github.com/DavideCarvalho/nestjs-media/pull/199) [`fa191a3`](https://github.com/DavideCarvalho/nestjs-media/commit/fa191a3e7a982e71e23b8cdd9fd67deec3848437) Thanks [@DavideCarvalho](https://github.com/DavideCarvalho)! - `MediaService.delete()` is a no-op only for a missing record: other store failures now propagate instead of reporting success, and without a `store` it throws the same "MediaLibrary is not configured" error as `library`.

## 0.9.3

### Patch Changes

- 7e5eb4b: Verification release for npm trusted publishing over OIDC, plus a comment cleanup in the tus client explaining why `uploadMedia()` skips the resume HEAD probe.

## 0.9.2

### Patch Changes

- 3f6dd66: add NestJS 12 to the supported peer range

## 0.9.1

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

## 0.8.1

### Patch Changes

- 5930b49: Inline Nest's `GUARDS_METADATA` key instead of deep-importing `@nestjs/common/constants`.
  `@nestjs/common` has no `exports` map and ships CJS, so the deep import was emitted
  extensionless in our ESM build and rejected by Node's strict ESM resolver — breaking any
  consumer whose toolchain resolves the package as real ESM (e.g. vitest externalizing it).
  A test pins the inlined literal to the real upstream constant so drift fails loudly.

## 0.8.0

### Minor Changes

- 0c4d07e: `guards` now also accepts a per-surface object — `guards: { tus: [AdminGuard], multipart: [AuthenticatedGuard] }`
  — gating each upload controller with its own list, since upload surfaces often carry different
  sensitivity (session creation admin-only, part PUTs any authenticated user). The plain-array form
  keeps gating all three uniformly. An omitted key leaves that surface unguarded.

## 0.7.0

### Minor Changes

- 74e9f4d: Three fixes for consumer friction on the upload controllers:

  - **`guards` option** on `MediaModule.forRoot`/`forRootAsync` — pass `guards: [YourGuard]` to gate all three upload controllers (tus, multipart, direct) uniformly, instead of reimplementing auth in a `NestMiddleware` because third-party controller classes can't take `@UseGuards`. On `forRootAsync` this is a STATIC field on the config object (not resolved via `useFactory`), since controllers/enhancers are wired at module-build time. **Uploads remain unauthenticated by default when `guards` is omitted — gate this module before exposing it.**
  - **`mount` option** on `forRootAsync` (`{ tus?, multipart?, direct? }`, default all `true`) — `forRootAsync` used to always mount all three controllers unconditionally, 501-ing the ones you never configured. Set the ones you don't use to `false` so they 404 instead of existing as dead, always-501 surface.
  - **Facade re-exports** — `@dudousxd/nestjs-media`'s `index.ts` now re-exports the error classes (`FileNotFoundError`, etc.), `ResumableUploadManager`, `mediaDiagnosticKey`, `MediaDiagnosticEvent`, `publishMedia`, and the storage-consumer/upload-session types (`StatResult`, `TemporaryUrlOptions`, `ListResult`, `ListEntry`, `ListOptions`, `MultipartPart`, `UploadSession`, `UploadSessionStore`, `UploadSessionListFilter`, `CreateUploadInput`) from `@dudousxd/nestjs-media-core`, so consumers no longer need a direct dependency on `-core` for these.

### Patch Changes

- Updated dependencies [74e9f4d]
  - @dudousxd/nestjs-media-core@0.7.0

## 0.6.8

### Patch Changes

- Updated dependencies [9901000]
  - @dudousxd/nestjs-media-core@0.6.7

## 0.6.7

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

- Updated dependencies [caa8eea]
  - @dudousxd/nestjs-media-core@0.6.3

## 0.6.3

### Patch Changes

- c883286: Add `MediaService.diskNames()` (delegates to `StorageManager.diskNames()`), so hosts can enumerate configured disks through the injectable `MediaService` without the `MEDIA_STORAGE` token.

## 0.6.2

### Patch Changes

- Updated dependencies [03d5b48]
  - @dudousxd/nestjs-media-core@0.6.2

## 0.6.1

### Patch Changes

- 7dccf2b: Add `MediaMultipartUploadController` with `PUT /media/uploads/:id/parts/:partNumber` (raw
  body → S3 multipart part), `POST /media/uploads/:id/complete`, and `GET /media/uploads/:id/parts`
  (for resume). Key/disk are resolved from the session id (server-derived, no client→S3 path).
  Mount a raw-body parser with a per-part cap on the parts route.
- Updated dependencies [28734af]
  - @dudousxd/nestjs-media-core@0.6.1

## 0.6.0

### Patch Changes

- Updated dependencies [b2f3d74]
  - @dudousxd/nestjs-media-core@0.6.0

## 0.5.1

### Patch Changes

- 39466b6: Document why `forRootAsync` always mounts both upload controllers and verify the uniform 501 NotImplemented behavior when tus/direct are unconfigured. Unlike `forRoot` (which knows its options at build time and mounts the controllers conditionally), `forRootAsync` resolves options later via `useFactory`, so it cannot mount conditionally; the controllers cleanly respond 501 via their nullable injected manager tokens. No behavior change.
- fcddaf0: Ship TanStack Intent agent skills (SKILL.md) inside the package.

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
