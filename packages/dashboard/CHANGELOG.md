# @dudousxd/nestjs-media-dashboard

## 1.0.2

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

## 0.27.1

### Patch Changes

- [#225](https://github.com/DavideCarvalho/nestjs-media/pull/225) [`7789ecb`](https://github.com/DavideCarvalho/nestjs-media/commit/7789ecbd644279c5f0179d0eb411b0d0c9b07d15) Thanks [@DavideCarvalho](https://github.com/DavideCarvalho)! - Accept `@nestjs/authorization` 1.0: the optional peer range is now `^0.1.3 || ^1.0.0`.

## 0.27.0

### Minor Changes

- [#223](https://github.com/DavideCarvalho/nestjs-media/pull/223) [`9f9cf4e`](https://github.com/DavideCarvalho/nestjs-media/commit/9f9cf4e5062a796279da272e19affed11766c9a0) Thanks [@DavideCarvalho](https://github.com/DavideCarvalho)! - Federated console: one media console on a central app shows the media of several apps, each read in place from that app's own stores. `MediaDashboardModule.forRoot({ federation: { apps: { [name]: { store?, uploads?, storage?, label? } } } })` adds an app switcher, with the selected app in the URL (`?app=<name>`, sent to the API as the `x-media-app` header); every read and action of a request is served from that app's stores. Deleting a library record and cancelling an upload session write to the selected app's store, as on the console's own app; disk writes answer 501 for a federated app, since they belong to the app's own process. An `authorize` allow may carry an `apps` grant (`'*'` or a list of app names): a list confines the viewer to those federated apps and hides the console's own. `topology` reports the switcher as `federation`.

## 0.26.0

### Minor Changes

- [#222](https://github.com/DavideCarvalho/nestjs-media/pull/222) [`8b7bc94`](https://github.com/DavideCarvalho/nestjs-media/commit/8b7bc94bb123eea5f0c0b462cd2b1932143f892a) Thanks [@DavideCarvalho](https://github.com/DavideCarvalho)! - A preview's view state now lives in the URL next to `?preview=`, so it can be shared, bookmarked and reloaded, and Back/Forward step through it: a table preview's filter and sort (`q`, `sort=2.desc`), a spreadsheet's sheet (`sheet`) and a Markdown file's Source view (`view=source`). They are read and written with nuqs through the console kit's hash adapter; a value at its default is left out, so existing links open as before. The hash router now splits the route on the first `?` only, so a preview key containing `?` opens.

## 0.25.0

### Minor Changes

- [#221](https://github.com/DavideCarvalho/nestjs-media/pull/221) [`9c61e55`](https://github.com/DavideCarvalho/nestjs-media/commit/9c61e55f393e7b7f8f4a8170af8f3685238afd83) Thanks [@DavideCarvalho](https://github.com/DavideCarvalho)! - Console kit r3. ⌘K now navigates: it lists every page of the sidebar (Library, Collections, Uploads, Disks; also found by "files", "storage", "s3") and every other Aviary console you can open ("Go to Workflows", found by "durable" too), matched case- and accent-insensitively and forgiving plural endings, before the cross-console search hits. ⌘K keeps working for pages and consoles when the app doesn't serve `/consoles/search`; the trigger is then labelled "Search". The sidebar spacing matches the authkit admin console (32px nav rows, 69px brand header, left-aligned theme toggle). The kit also gains charts on TanStack Charts (`aviary-kit/charts`: TimeSeriesChart, BarChart, Sparkline, DonutChart) with a themed tooltip on hover and keyboard focus; this console draws no chart, so its JS bundle stays the same.

## 0.24.2

### Patch Changes

- [#220](https://github.com/DavideCarvalho/nestjs-media/pull/220) [`8fdb610`](https://github.com/DavideCarvalho/nestjs-media/commit/8fdb610783e5a7438f1305cef8cf7420fec8aace) Thanks [@DavideCarvalho](https://github.com/DavideCarvalho)! - ⌘K console search now degrades gracefully when the app doesn't serve the search endpoint (a console mounted with `routes: false` and the host's own controllers). A 404/405/501 from `/consoles/search` marks search as not enabled for the page's life: the dialog says "Search isn't enabled in this app." once (never "Nothing found" or a retry loop), the endpoint is not asked again, and the ⌘K trigger and shortcut are hidden (kept for console-local commands). A 404 from `/consoles` keeps the plain brand and is no longer re-requested on every search. Other failures (5xx, network) keep the quiet error line with Retry.

## 0.24.1

### Patch Changes

- [#219](https://github.com/DavideCarvalho/nestjs-media/pull/219) [`3db93b2`](https://github.com/DavideCarvalho/nestjs-media/commit/3db93b2fbd9431d84e880d5673724fbdb7f040ef) Thanks [@DavideCarvalho](https://github.com/DavideCarvalho)! - `disks/:disk/objects`: a forged or garbage `after` is now a 400 (`Malformed cursor in "after".`), never a 500 from the store (S3 `InvalidArgument`, a disk's cursor `TypeError`). The cursor is now an opaque console cursor wrapping the driver token and bound to its disk and folder, so a raw token or one from another folder is rejected before the store sees it. `last` is a 400 with a hint on the forward-only lists (`disks/:disk/objects`, `library`) instead of acting like `first`.

## 0.24.0

### Minor Changes

- [#218](https://github.com/DavideCarvalho/nestjs-media/pull/218) [`61ddb58`](https://github.com/DavideCarvalho/nestjs-media/commit/61ddb5854f618b4525e37d2c117d0b4b2455f890) Thanks [@DavideCarvalho](https://github.com/DavideCarvalho)! - The console's HTTP lists now speak the Aviary list API. **Breaking for direct API callers** (the bundled SPA and `mediaConsoleClient` are updated):

  - `GET disks/:disk/objects` answers `{ data, folders, meta }`: the level's files under `data`, its folders beside them, and the cursor envelope `meta: { nextCursor, prevCursor, hasNext, hasPrev }`. Page with `after` (a previous `meta.nextCursor`) and `first` (default 50, at most 1000); `cursor` and `limit` are gone. `prefix` stays: it names the folder being listed, not a filter. A forged cursor, a bad `first`, or `before` (it pages forward only) answers 400.
  - `GET library` answers `{ data, meta }` with the same cursor envelope. Filters are `filter[collection]` and `filter[disk]`; page with `after` and `first` (default 50, at most 200). `collection`, `disk`, `cursor` and `limit` are gone; an unknown filter field or operator is a 400. A forged `after` is a 400 too when the store implements the new optional `MediaStore.isListCursor` (every bundled store does); with a third-party store that lacks it, the listing restarts from the first page as before.
  - `GET uploads` answers `{ data }` (was `{ uploads }`), filtered by `filter[disk]` and `filter[key][startsWith]` (were `disk` and `prefix`).
  - Every list answers 400, naming the replacement, for a query param it does not read: the old `cursor` / `limit`, a bare `collection` / `disk` / `prefix` on `library` or `uploads`, paging params on the unpaged `uploads`.
  - `GET library/collections` answers `{ data }` (was `{ collections }`); `GET disks` answers `{ data }` (was `{ disks }`).
  - `MediaConsoleService.listObjects/listLibrary/listUploads/listCollections/listDisks` return the same shapes. The `media_*` dev tools keep `{ items, next }`.

## 0.23.0

### Minor Changes

- [#217](https://github.com/DavideCarvalho/nestjs-media/pull/217) [`4ca064c`](https://github.com/DavideCarvalho/nestjs-media/commit/4ca064cc016d60dc5ff6ebf35e1e314f99593184) Thanks [@DavideCarvalho](https://github.com/DavideCarvalho)! - The console moves onto the shared Aviary console kit: a sidebar shell (console switcher, LIBRARY · Library / Collections, TRANSFERS · Uploads / Disks, signed-in user, light/dark toggle, sign-out), a topbar with the disk and subsystem status, the live indicator and ⌘K, bundled Sora + JetBrains Mono (no Google Fonts), Tailwind 4 + React 19, shaped skeletons, error boundaries and empty states, light mode, and a phone-width drawer. A new Collections page (`#/collections`) lists every collection with its record count and size. Every other page, hash route, deep link, preview and the access-denied page are kept.

  ⌘K lists the console's pages first and searches each console on its own, streaming the groups in as they answer (`GET <api>/consoles/search?q=&console=<id>` answers for one console). New `MediaDashboardModule.forRoot` / `forRootAsync` options feed the sidebar footer: `viewer: (request) => ({ label, email?, role? })` (default: `request.user` read structurally) and `signOut: '/path' | { href } | { action, csrfToken? } | false` (default: the `account.signOut` an account console announces on the Aviary consoles registry). `MediaDashboardUiController.index()` is now async and takes the request: a host subclass that overrides `index()` must make its override async too (`async index(req): Promise<string>`).

## 0.22.1

### Patch Changes

- [#215](https://github.com/DavideCarvalho/nestjs-media/pull/215) [`26dfc1b`](https://github.com/DavideCarvalho/nestjs-media/commit/26dfc1bf97fd68c63798f1a6a031ed1149338f6b) Thanks [@DavideCarvalho](https://github.com/DavideCarvalho)! - `anyAuthorize` keeps a `redirectTo` from any form. Before, when an earlier form answered `unauthenticated` without one (a guest with no token, in `anyAuthorize(authorizeByToken(...), SessionAuthorizer)`), the console answered a bare 401 and ignored a later form's redirect to the sign-in page.

## 0.22.0

### Minor Changes

- [#212](https://github.com/DavideCarvalho/nestjs-media/pull/212) [`126491c`](https://github.com/DavideCarvalho/nestjs-media/commit/126491c43d607a5f535eb07d32d9a9015c375d6c) Thanks [@DavideCarvalho](https://github.com/DavideCarvalho)! - Global search across the Aviary consoles. A console entry may expose `search(context, q, limit)`; `GET <api>/consoles/search?q=` fans out to this console and every other console the viewer may open (300 ms and 5 hits each, `partial: true` when one did not answer). The media console searches files: a library record by exact id, library records whose name or file name contains the text (by the request's tenant), and disk objects whose key starts with it (only when no tenant scope applies). The console gets a Ctrl/Cmd-K search palette, a Search button and a "Search all consoles" item in the switcher menu; hits open the record (`#/library/<id>`) or the file preview. While the switcher runs another console's `authorize`, the request carries `aviaryProbe = true`, so an auditing authorizer can skip it.

  `MediaListFilter` gains `nameContains` (name or file name contains the text, ignoring case), implemented by every bundled store and checked by `runMediaStoreConformance`; core exports `matchesNameContains` and `nameContainsPattern` for custom stores.

- [#212](https://github.com/DavideCarvalho/nestjs-media/pull/212) [`126491c`](https://github.com/DavideCarvalho/nestjs-media/commit/126491c43d607a5f535eb07d32d9a9015c375d6c) Thanks [@DavideCarvalho](https://github.com/DavideCarvalho)! - The full tenancy contract of `@dudousxd/nestjs-context` (2.1+), feature-detected so older contexts keep working. Media's reader is now the context's reference reader, so `tenancy.kinds` scopes by the matching level of a nested tenant chain (`kinds: ['clinic']` stamps and reads the clinic of a unit), and the `tenancy` option gains `family` and `required` (a read or write with no tenant throws the context's `TenantRequiredError`, 403; the boot check never does). New `tenancy.pathPrefix` (default `false`): new library files of a tenant are stored under `t/<tenantId>/`; existing files never move. The console shows each library record's and upload session's organization (`tenant: { id, label }`, labelled by the context's `tenancy.label`, else the id), and with `pathPrefix` a tenant's disk browsing (the object browser, its dev tools and the search) is confined to its own `t/<tenantId>/`: any other key, pre-prefix ones and `..`/encoded/absolute escapes included, is a 404, while a viewer of every tenant still sees every key. The search answers no hits instead of failing when a tenant is required. Core exports `tenantLabels`, `tenantPathPrefix` and the `MediaTenantLevel` type.

## 0.21.0

### Minor Changes

- [#211](https://github.com/DavideCarvalho/nestjs-media/pull/211) [`8f3315e`](https://github.com/DavideCarvalho/nestjs-media/commit/8f3315e3ba7c4825a51dbf413e1a9615a058312b) Thanks [@DavideCarvalho](https://github.com/DavideCarvalho)! - Require Node.js 24 or newer: `engines.node` is now `>=24` (was `>=20`, or unset). CI tests on Node 24 and 26. Upgrade Node, then the packages.

  **Breaking (`@dudousxd/nestjs-media-core`):** the `MediaDiagnosticEnvelope` type, kept only for code written against the old media-specific envelope, is removed. Type a message from an `aviary:media:<event>` channel as `DiagnosticEvent` from `@dudousxd/nestjs-diagnostics` (same shape). See the docs' Upgrading page.

## 0.20.0

### Minor Changes

- [#210](https://github.com/DavideCarvalho/nestjs-media/pull/210) [`c18a944`](https://github.com/DavideCarvalho/nestjs-media/commit/c18a944d385d47d0f38d20e27f67ac14c67b1fbb) Thanks [@DavideCarvalho](https://github.com/DavideCarvalho)! - Developer tools and the console switcher. With the agent's MCP server in the app, the console is served as `media_*` tools on `/mcp/aviary` (`media_list_disks`, `media_list_objects`, `media_get_object`, `media_list_uploads`, `media_get_upload`, `media_list_collections`, `media_get_media`, and with `actions: true` `media_abort_upload` and `media_delete_objects`), gated by the console's `authorize`. New `devTools` option (default: on when the routes are mounted). When other Aviary consoles are mounted, the console's brand becomes a menu linking to the ones the viewer may open; new `GET <apiBasePath>/consoles`, behind the console's `authorize`, and the page carries a JSON config block (`media-dashboard-config`). New `anyAuthorize(...forms)`; an allowing decision may name its `caller` (`authorizeByToken` answers `token:<hash>`).

## 0.19.0

### Minor Changes

- [#209](https://github.com/DavideCarvalho/nestjs-media/pull/209) [`d42f192`](https://github.com/DavideCarvalho/nestjs-media/commit/d42f19226f93952584e162cef614d72a8960e967) Thanks [@DavideCarvalho](https://github.com/DavideCarvalho)! - Media follows the request's tenant from `@dudousxd/nestjs-context` (opt-in, off by default).

  - `MediaModule.forRoot({ tenancy })`: `'inherit'` (default, follows `ContextModule`'s `tenancy.enabled`), `false`, or `{ enabled, kinds, nullRows }`.
  - With tenancy on, `attach` and resumable uploads stamp the tenant (an explicit `tenantId` wins); `library.get/list/locate/url`, conversions, `MediaService.serve/url/delete`, upload sessions and the dashboard's library and uploads views apply the matching rule on top of `authorize`. A record or session of another tenant is not found (404), never 403.
  - Every store gains a nullable `tenant_id` (TypeORM, MikroORM, Drizzle sqlite/pg incl. upload sessions, the Prisma model docs) with an index, and `enableTenancy()`. With tenancy on and the column missing, the boot fails with `MediaTenancyUnavailableError` and the fix. With tenancy off, the column is never read or written.
  - Hidden or missing behaves the same: `library.delete()`, `MediaService.delete()` and upload `abort()` are a silent no-op. With tenancy on, the dashboard's delete record and cancel upload are a 404, whether the id belongs to another tenant or doesn't exist.
  - A store's `save` (and the Drizzle pg session store's `create`/`update`) returns the `tenantId` it persisted: none while tenancy is off. TypeORM writes the row and its tenant in one transaction.
  - New `library.get(id)`. Docs: the Tenancy page, with backfill SQL.

## 0.18.0

### Minor Changes

- [#207](https://github.com/DavideCarvalho/nestjs-media/pull/207) [`98e94b7`](https://github.com/DavideCarvalho/nestjs-media/commit/98e94b7ea640cd3ef5839ccd6ba58bd114ef092a) Thanks [@DavideCarvalho](https://github.com/DavideCarvalho)! - The `/media` console takes one `authorize` option, shared by every Aviary console.

  - `MediaDashboardModule.forRoot/forRootAsync({ authorize })` (and `MediaConsoleApiModule.register`) decides who may use the console: the page, its assets and the JSON API. It accepts an inline function `(ctx) => …`, an `@Injectable()` class implementing `ConsoleAuthorizer`, a lazy `() => import(...)`, an `@nestjs/authorization` policy `{ policy, ability }`, or a gate name resolved by `@dudousxd/nestjs-authz`. It runs after your `decorators`, so your authentication guards set `request.user` first.
  - Denials: 403 `{ error: 'forbidden' }`, 401 `{ error: 'unauthenticated' }`; a page navigation gets an "Access denied" (403) or "Sign in required" (401) page instead; `{ redirectTo }` is a 302 for a page navigation and 401 `{ error: 'unauthenticated', redirectTo }` for an API call; a throw is a 403. The SPA shows an access-denied state on 403 and follows `redirectTo` on 401.
  - New exports: the contract types (`ConsoleAuthorize`, `ConsoleAuthorizer`, `ConsoleAuthorizeResult`, …), `authorizeByToken({ token })` (Bearer header, constant-time compare), `resolveConsoleAuthorize`, `normalizeConsoleResult`, `ConsoleAuthorizeGuard`, `ConsoleAuthorizeFilter`, `ConsoleAccessDenied`, and `UseConsoleAuthorize()` (guard + filter in one decorator) for consoles mounted with `routes: false`. The `/client` entry adds `ConsoleAccessError` and `onConsoleAccessDenied`.
  - **Breaking:** the production boot refusal for the console is removed, and `decorators` no longer count as protection. Without `authorize` the console is open outside production; in production it boots, answers 403 to every request and logs one warning (also with `routes: false`). Set `authorize`. Before: `forRoot({ decorators: [UseGuards(AuthenticationGuard), Can(MediaPolicy, 'console')] })`. After: `forRoot({ decorators: [UseGuards(AuthenticationGuard)], authorize: { policy: MediaPolicy, ability: 'console' } })`.
  - `@nestjs/authorization` is an optional peer, needed only for the `{ policy, ability }` form.

  The upload routes on `MediaModule` and its `authorize(user, action, subject)` hook are unchanged.

## 0.17.0

### Minor Changes

- [#199](https://github.com/DavideCarvalho/nestjs-media/pull/199) [`fa191a3`](https://github.com/DavideCarvalho/nestjs-media/commit/fa191a3e7a982e71e23b8cdd9fd67deec3848437) Thanks [@DavideCarvalho](https://github.com/DavideCarvalho)! - **Breaking:** the console is now protected only with NestJS's first-party tools (`@nestjs/authentication`, `@nestjs/authorization`); its built-in auth is gone, and an unprotected console refuses to boot in production.

  - New `decorators?: ClassDecorator[]` on `MediaDashboardModule.forRoot`/`forRootAsync` (static on the async variant), applied to every console controller (page, read, actions), e.g. `[UseGuards(AuthenticationGuard), Can(MediaPolicy, 'console')]`. Each registration decorates fresh controller subclasses, so decorators never leak between registrations.
  - The console controllers are marked `@Can.Anyone()`-open (`'authorization:can-anyone'`), so `@nestjs/authorization`'s deny-by-default global guard doesn't refuse them; a `Can(...)` passed through `decorators` is still enforced.
  - Removed: the `guards` option; the built-in login (`auth` on `forRoot`, `useAuth` on `forRootAsync`, `ConsoleAuthOptions`, `LoginHook`, `SessionHook`, `ConsoleSessionUser`, `revalidate`, `unauthenticatedPage`); the session cookie; `MediaConsoleAuthController` and its `/me`, `/login`, `/session`, `/logout` routes; `MediaConsoleGuard`; the SPA's login screen and sign-out button; the `./react` entry (`OpenMediaConsoleButton`, `useOpenMediaConsole`) and the session launcher in `./client` (`openMediaConsole`, `mintMediaConsoleSession`, `mediaConsoleSessionUrl`, `mediaConsoleUrl`, `ConsoleSessionError`), plus `mediaConsoleClient.me/login/logout`. React and React DOM are no longer peer dependencies. `forRootAsync`'s `injectObjectInsights` is replaced by `inject`, which now feeds only `useObjectInsights`.
  - When `NODE_ENV === 'production'`, `MediaDashboardModule.forRoot`/`forRootAsync` (and `MediaConsoleApiModule.register`) throw if they mount routes with no `decorators` (an empty array counts as none); the error names both ways to protect them. Outside production undecorated routes mount open, as before.

  Migration: `guards: [ConsoleGuard]` → `decorators: [UseGuards(ConsoleGuard)]`; `auth: { login | session }` → authenticate with your app's own strategy (`@nestjs/authentication`, reading a cookie, since a page navigation sends no `Authorization` header) and authorize with `decorators: [UseGuards(AuthenticationGuard), Can(MediaPolicy, 'console')]`, or `routes: false` plus your own subclasses of the exported controllers; `openMediaConsole(...)` → link to the console page; `injectObjectInsights` → `inject`.

- [#199](https://github.com/DavideCarvalho/nestjs-media/pull/199) [`fa191a3`](https://github.com/DavideCarvalho/nestjs-media/commit/fa191a3e7a982e71e23b8cdd9fd67deec3848437) Thanks [@DavideCarvalho](https://github.com/DavideCarvalho)! - Mount the routes yourself. `MediaModule.forRoot`/`forRootAsync` take `routes: false` to mount no upload controller (the per-surface `mount: { tus?, multipart?, direct? }`, formerly `forRootAsync`-only, now works on `forRoot` too), and `MediaDashboardModule.forRoot`/`forRootAsync` take `routes: false` to mount no console controller. Every provider keeps working, so you serve the same routes from controllers of your own, protected with ordinary Nest decorators, by extending the exported controller classes (`@Can(MediaPolicy, 'upload') @Controller('api/uploads') class UploadsController extends MediaUploadController {}`). The dashboard now exports `MediaDashboardUiController`, `MediaConsoleReadController` and `MediaConsoleActionsController`, and its modules export the providers those controllers inject. The docs gain one "Protecting the routes" section: mount them yourself, or `decorators`, and the production rule that requires one of the two.

- [#199](https://github.com/DavideCarvalho/nestjs-media/pull/199) [`fa191a3`](https://github.com/DavideCarvalho/nestjs-media/commit/fa191a3e7a982e71e23b8cdd9fd67deec3848437) Thanks [@DavideCarvalho](https://github.com/DavideCarvalho)! - **Breaking:** the console reads the disks from `@nestjs/storage`'s `Storage` (new peer; Nest `^12.1`) and the multipart side-cars from `MEDIA_MULTIPART`; `MEDIA_STORAGE_SHARED` is removed.

  - Capabilities are computed from the disk (`presign` when it signs, `publicUrls` with a `publicUrl`, `multipart` with a side-car; `ranged` is always true).
  - Folders come from the side-car's delimiter listing, else are folded from the flat listing. A new folder is a hidden `<folder>/.keep` (`prefix/` markers are invalid keys); legacy markers show as folders but are skipped by deletes.
  - `/raw` and `/download` go through `serveFile()`: `/raw` is `inline` only for script-safe types (images, PDF, audio, video, plain text), `If-None-Match` answers 304. `MediaConsoleService.objectStream`, `RangeNotSatisfiableException` and `parseRangeHeader` are replaced by `serveObject()`.
  - Console uploads and cross-disk copies/moves stream, with no 100 MB caps; storage errors map to their HTTP status.
  - `auto` object URLs: public URL, else signed, else the console's own `/raw` route.

### Patch Changes

- [#199](https://github.com/DavideCarvalho/nestjs-media/pull/199) [`fa191a3`](https://github.com/DavideCarvalho/nestjs-media/commit/fa191a3e7a982e71e23b8cdd9fd67deec3848437) Thanks [@DavideCarvalho](https://github.com/DavideCarvalho)! - Fix packages that could be published without files their `exports` point to. The two tsup passes (ESM, CJS) no longer each clean `dist/` while running at the same time; `dist/` is cleaned once before the build. A new `check:exports` step (also `prepack`) fails the release if any `exports`/`main`/`types` path is missing.

- [#199](https://github.com/DavideCarvalho/nestjs-media/pull/199) [`fa191a3`](https://github.com/DavideCarvalho/nestjs-media/commit/fa191a3e7a982e71e23b8cdd9fd67deec3848437) Thanks [@DavideCarvalho](https://github.com/DavideCarvalho)! - A forged folder-listing `cursor` throws `InvalidListingCursorError` (a `TypeError` with `status` 400), which the media console answers as 400 instead of 500.

## 0.16.2

### Patch Changes

- [#172](https://github.com/DavideCarvalho/nestjs-media/pull/172) [`fa54cc3`](https://github.com/DavideCarvalho/nestjs-media/commit/fa54cc3c477c4e8f0821074b5752f39350340bab) Thanks [@DavideCarvalho](https://github.com/DavideCarvalho)! - Cut memory and round trips on the upload and conversion paths:

  - `ResumableUploadManager.complete()` on a disk without native multipart streams the parts, one at a time, into a single `put` instead of concatenating them in memory.
  - `LocalDriver.put()` writes a stream to disk as it arrives (via a temp file renamed into place) instead of buffering it whole.
  - Eager conversions during `attach()` read the original once (or not at all when it was passed as a Buffer) and save the record once, instead of a store lookup, a disk read and a save per preset.
  - Concurrent `ensureConversion()` calls for the same media and conversion share one generation.
  - The dashboard's folder delete uses the disk's `deleteMany` per listed page.
  - `RedisUploadSessionStore.list()` no longer fails with `WRONGTYPE` when a session has recorded multipart parts, and reads sessions with one `MGET` per scan page (falling back to `GET` when the client has no `mget`).

## 0.16.1

### Patch Changes

- 3f6dd66: add NestJS 12 to the supported peer range

## 0.16.0

### Minor Changes

- e620aad: Let the console download a file, and let the host choose how object URLs are reached.

  The /media console could preview a file and copy its key, but never save it. The only way out was
  the preview's `Open ↗`, a presigned URL straight to the object store — which is no use at all on a
  host whose browser cannot reach that store.

  - **`GET disks/:disk/object/download`** — the same bytes as `object/raw`, but as
    `Content-Disposition: attachment` named after the key's last segment, in both RFC 6266 forms so a
    non-ASCII name survives. Honours `Range`, so an interrupted download of a large object resumes.
    Same-origin and unconditional: saving a file is the console's own action, so it works wherever the
    console does. It is a read, so it needs no `actions: true`. `object/raw` stays `inline` — every
    preview depends on that.
  - **`Download` in the UI** — on each file row in Disks, in the preview header beside `Open ↗`, and
    on a library record and each of its variants.
  - **`objectUrls?: 'auto' | 'proxy'`** — a new option governing the `url` reported by
    `disks/:disk/object` and `library/:id` (what `Open ↗` and an image variant's `src` point at).
    `'auto'` (the default) is the existing behaviour: presigned straight to the store. `'proxy'`
    routes it same-origin through the console instead, for a host with no client-to-store path.
    Downloading is unaffected either way.
  - `LibraryVariant` now carries `disk` and `path` alongside `url`, so the UI can reach the object
    routes for a variant.

  `mediaConsoleClient` gains `objectDownloadUrl(disk, key)`, the download twin of `objectRawUrl`.

## 0.15.0

### Minor Changes

- c03d5c7: Previews for the formats data actually arrives in — SQLite, Parquet, archives, NDJSON, Markdown, certificates — and hex for everything else.

  The console could preview a file only if a browser already knew how: images, video, audio, PDF, text, and spreadsheets through SheetJS. Everything else got a grey hexagon and "No inline preview for application/octet-stream". That covers the files people look at and misses the files people _store_. A 302 MB SQLite database, a Parquet export, a zip of scans, a certificate bundle — an admin had to download the object and open it in another program to answer questions as small as "how many rows is this" or "when does this expire".

  Renderers now live one per file under `src/app/preview/`, chosen by content type first, filename second, and the broad `image/*`-style families last — the name usually beats the label, because an object uploaded to S3 without an explicit type arrives as `application/octet-stream`, which describes nothing.

  **SQLite** (`.sqlite`, `.sqlite3`, `.db`) opens _in place_. A worker-hosted SQLite reads the file through HTTP range requests, so listing the tables and paging rows costs the pages those queries touch and nothing else — measured on a 933 KB database, one 64 KB request answers both the table list and a 200-row `SELECT`. The sidebar lists tables and views; the box below runs read-only SQL. Read-only is structural, not a policy check: the VFS has no write path, so `UPDATE` and `DROP` come back as readonly errors from SQLite itself. The engine is dynamically imported after a 16-byte magic-string check, which doubles as proof the disk really serves ranges before ~1.4 MB of wasm is fetched.

  **Parquet** reads the footer and then only the column chunks the visible rows need. Schema, row groups, codecs and the first 500 rows, without transferring the file.

  **Archives** (`.zip`, `.jar`, `.whl`, `.tar`, `.tgz`) exploit the fact that a ZIP's central directory sits at the _end_: read the tail, list every entry with sizes and offsets, done — a multi-gigabyte archive lists for tens of kilobytes. ZIP64 is parsed properly rather than approximated, and refuses to guess when its locator is missing. Clicking a text entry reads that entry's local header plus its compressed bytes and inflates just those. `tar` and `tar.gz` cannot be indexed from the tail — no index, and gzip must decompress from byte zero — so they are listed from a head sample and _labelled_ as one rather than pretending to be complete.

  **NDJSON** renders as the table it is, with columns unioned across rows in first-seen order (ragged NDJSON is normal, and alphabetizing the keys would scramble the order the producer wrote). Unparseable lines are counted and skipped: one bad line at the end of a log must not blank the preview.

  **Markdown** renders, sanitized unconditionally through DOMPurify, with a source toggle. This is untrusted content out of a bucket — anyone who can upload a file could otherwise script the console — so there is no "trusted disk" escape hatch.

  **Certificates** (`.pem`, `.crt`, `.cer`, `.der`) show subject, issuer, validity with an expiry state, SANs, algorithms and a SHA-256 fingerprint, handling a multi-block chain as a chain. A private key block is named and refused: its view model has no field that can hold bytes, so there is no path by which key material reaches the screen. A preview pane that renders secret material onto an admin's monitor — and into their screenshots — is a security bug, not a feature.

  **Hex is the new fallback.** There is no "no preview available" state left. Whatever the console cannot identify is still bytes, and bytes render as a windowed hex + ASCII dump you can seek through, 4 KB at a time, on an object of any size.

  Everything past the plain media types is code-split — opening the console loads the console, and each parser arrives on the first preview that needs it. The range-backed renderers need a disk whose driver reports `capabilities.ranged`; both bundled drivers do.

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

## 0.14.0

### Minor Changes

- 6a04499: `objectInsights` — let the host annotate an object in the console preview.

  The console can describe a file only as storage sees it: key, size, content type, last modified.
  Everything that makes the file _mean_ something lives in the host — which knowledge base indexed
  this PDF, which work order this scan belongs to, whether processing has run. An admin looking at
  `rag/019af.../handbook.pdf` in the object browser had no way to learn any of it without leaving for
  another screen and searching by key.

  Register providers on `MediaDashboardModule.forRoot({ objectInsights })`, or
  `forRootAsync({ useObjectInsights, injectObjectInsights })` when they need injected services. Each
  returns an `ObjectInsight` (title + facts + links + note) for an object, or `null` for one it has
  nothing to say about. The console fetches them when an object is previewed and renders them above
  the preview.

  Data, not components, and not by preference: the console ships as a prebuilt SPA bundle, so a host
  has no way to inject React into it. The cost is a fixed vocabulary; the benefit is that this works
  at all for a published bundle, and that the console stays ignorant of every domain plugged into it.

  Contained failure. A provider that throws is logged and skipped and the rest still render —
  annotation must never be able to stop an admin opening a file. `resolve` runs on every preview, so
  providers are expected to be one indexed lookup, and they run concurrently. Non-http(s) and
  protocol-relative link hrefs are dropped rather than rendered, which is what stops a provider that
  interpolated user-supplied text into a URL from handing the console something that executes when
  clicked.

  Purely additive: with no providers registered the new endpoint returns `{ insights: [] }` and the
  preview renders exactly as before.

## 0.13.1

### Patch Changes

- 36dd0b0: Stop the next `core` minor from publishing twelve packages as 1.0.0.

  Twelve packages declared their peer dependency on `@dudousxd/nestjs-media-core` as `workspace:*`. Changesets treats a peer bump as breaking for the dependent, and "breaking" on a `0.x` package means `1.0.0` — so the first minor `core` takes would promote the entire repo at once, with no `major` changeset anywhere in sight.

  This has not fired yet only because `core` has not taken a minor recently. The identical bug did fire in `nestjs-agent`, where six packages were queued to publish as `1.0.0` off a routine SPI change and were caught in the release PR.

  Ranges are now `>=0.8.0 <1.0.0`. `onlyUpdatePeerDependentsWhenOutOfRange` is already set in the changesets config; it just needs a range a `0.9.0` core still satisfies.

  Verified by simulation rather than argument: adding a throwaway `core: minor` changeset and running `changeset version` produces twelve `1.0.0` bumps before this change and zero after — `core` goes to `0.9.0` and every dependent stays on a patch.

  `workspace:*` in `dependencies` is left alone; it is resolved at publish and causes none of this. Only peers matter.

## 0.13.0

### Minor Changes

- 4ffa528: Adopt the canonical Aviary console tokens and rebuild the console's UI kit on shadcn/Base UI.

  - `src/app/styles.css` gains the shared `--panel-2`, `--good`, `--warn` and `--bad` tokens, with a
    pointer to `AVIARY-UI.md` as the source of truth. The status classes (`.s-ok`, `.s-warn`,
    `.s-error`) and the backdrop glow now read those tokens instead of repeating the hexes.
  - Tailwind maps the shadcn vocabulary (`bg-background`, `border-border`, `bg-primary`, …) onto those
    tokens, so vendored primitives look like this console rather than like default shadcn. Every
    hard-coded `emerald-*` / `rose-*` / `[var(--line)]` class in the app now goes through a token,
    which means changing `--accent` changes the whole console.
  - The hand-rolled `Button` / `GhostButton` / `Notice` are folded into vendored shadcn primitives
    under `src/app/ui/` (`button.tsx` with `cva` + Base UI `useRender`, `alert.tsx`, `dialog.tsx`),
    plus a `cn()` helper. `Button`'s `tone` values are semantic (`accent` / `destructive` / `ghost` /
    `quiet` / `selected`) rather than hue names.
  - `Modal` and the object-preview `Lightbox` are now the shadcn/Base UI Dialog: a real focus trap,
    focus restored to whatever opened them, scroll lock, `aria-modal` with the title wired by id, and
    `initialFocus` (which selects the text in a rename/copy field) instead of a `useEffect` race.

  New dependencies for the bundled SPA: `@base-ui-components/react`, `class-variance-authority`,
  `clsx`, `tailwind-merge`. They are build-time only — the published `.`, `./client` and `./react`
  entries do not import them, and the SPA ships pre-bundled — but they are declared explicitly rather
  than relied on transitively.

### Patch Changes

- 6e0bde6: Media console accent moves from emerald `#34d399` to cyan `#22d3ee`.

  Emerald _is_ `--good`. Using it as the accent gave one hue two jobs — "this is healthy" and "this is interactive" — and left the reader using position to tell them apart. The uploads list is the worst case: a green status pip, a green progress bar and a green hover link, all in one row.

  Cyan clears every status hue (`--good` 160°, `--warn` 45°, `--bad` 0°, `--live` 217°) and every other console's accent. One line, because everything in this console now reads the token.

## 0.12.2

### Patch Changes

- 8f72bff: Fix: `useOpenMediaConsole` no longer leaves a stuck spinner after a Back from the console.

  `useOpenMediaConsole` deliberately keeps `isPending` true after a successful mint, because the
  navigation to the console is already underway and going back to idle flashes "ready to click again"
  on a page that is leaving. That reasoning assumed the page is destroyed — but the browser's
  back/forward cache does not destroy it. Pressing Back restores the launcher page from memory with
  React state intact, so the user returned to a spinner that never stopped, on a button that
  `disabled={disabled || isPending}` had locked. The only way out was a manual reload.

  The hook now listens for `pageshow` and clears `isPending` when `event.persisted` is true, which is
  the only observable signal of a bfcache restore — there is no unmount, no re-render and no fresh
  mount to hang the reset off. Everything else is unchanged: `isPending` still stays true right after
  a successful mint (the anti-flicker guarantee), and an ordinary `pageshow` from a fresh load is
  ignored. The listener is registered in an effect (so SSR never touches `window`) and removed on
  unmount.

  Covered by four new specs, including one that pins the anti-flicker behaviour so the fix cannot be
  "simplified" into clearing the flag on the success path.

## 0.12.1

### Patch Changes

- 60ece0d: Fix: scope the console session cookie to `/` so it reaches the SPA shell.

  The cookie was scoped to `apiBasePath`. When a host mounts the API outside `basePath` — e.g. a
  `/media` UI with a `/api/media/console` API — the browser withheld the cookie on the full-page
  navigation to `basePath`, so a freshly minted session could not open the console it had just been
  minted for. The launcher landed on the unauthenticated page, which reads as "you lack access".

  This surfaced once the SPA shell itself became gated (0.10.0). Before that only the JSON API was
  guarded, and a cookie scoped to the API base was enough.

  `Path=/` now matches `@dudousxd/nestjs-durable-dashboard` and `@dudousxd/nestjs-agent-dashboard`,
  which reached the same conclusion for the same reason. (`@dudousxd/nestjs-telescope-ui` correctly
  keeps its narrower mount-scoped cookie: it has a single `path` option, so its UI and API always
  share one root and a tighter scope is both correct and safer.)

  Guarded by a new spec that reads the `Path` attribute and applies the RFC 6265 path-match rule.
  Every existing test replayed the cookie as `setCookie.split(';')[0]`, discarding the attribute that
  was wrong — `fetch` and supertest send whatever header they are handed, so no amount of round-trip
  testing through them could have caught this.

## 0.12.0

### Minor Changes

- b80563a: **React tier for the console launcher: `useOpenMediaConsole`, `openMediaConsoleMutationOptions` and `<OpenMediaConsoleButton>`, exported from the new `@dudousxd/nestjs-media-dashboard/react` subpath.**

  `openMediaConsole` (the headless function shipped last release) left every host re-deriving the same
  three things: a `useState` for in-flight, a `useState` for the refusal, and a button that renders
  both. That is the same code in every host, and the interesting parts of it — not clearing the
  pending state on success, not swallowing the refusal — are exactly the parts a host gets wrong.

  Three levels, pick the one that fits:

  ```tsx
  import {
    OpenMediaConsoleButton, // drop-in, unstyled
    useOpenMediaConsole, // state for a launcher UI, your markup
    openMediaConsole, // no React at all — also on ./client
  } from "@dudousxd/nestjs-media-dashboard/react";

  <OpenMediaConsoleButton
    className="btn btn-primary"
    apiBasePath="/api/media"
  />;
  ```

  `<OpenMediaConsoleButton>` ships **no CSS**: it emits a bare `<button>` and forwards
  `className`/`style`/every other button prop, so it inherits the host's design system instead of
  importing styles that fight it. It disables itself and sets `aria-busy` while the mint is in flight
  (a double-click otherwise fires a second mint that can land after the navigation), and it renders
  the refusal by default as `<p role="alert">` — a launcher that silently does nothing reads as broken
  rather than forbidden. `renderError` substitutes your own node; `renderError={null}` opts out for a
  host that surfaces errors its own way.

  `useOpenMediaConsole` gives the same behaviour with your markup. Its `open()` never rejects — read
  `error`. It deliberately does **not** clear `isPending` on success: the navigation is already
  underway, and flipping back to idle flickers "ready to click again" on a page that is leaving.

  `openMediaConsoleMutationOptions` returns the shape `useMutation` takes, so a host already on
  TanStack Query wires the launcher into its own cache, devtools and error handling with no adapter —
  **and this package never imports `@tanstack/react-query`**, so a host that doesn't use Query pays
  nothing. Its key includes both `basePath` and `apiBasePath`, since `apiBasePath` decides which
  endpoint mints the session: two mounts differing only in it must not share cache state.

  `react` and `react-dom` are **optional** peer dependencies, and the tier lives on its own subpath, so
  a host that only mounts `MediaDashboardModule` still never pulls React in.

  Additive only: nothing existing changes.

## 0.11.0

### Minor Changes

- 621cbfa: **Headless console launcher: `openMediaConsole` / `mintMediaConsoleSession` / `mediaConsoleSessionUrl`, exported from `@dudousxd/nestjs-media-dashboard/client`.**

  The console is entered from the HOST's app: a browser navigation to it carries no identity, so
  something inside the host has to mint the Mode A session cookie first (an XHR that _does_ carry the
  host's auth), then navigate. Every host was writing that by hand, which meant hardcoding two things
  this package owns:

  - **the session endpoint's path** — `<apiBasePath>/session`. Nothing tells a host when that moves; the break
    only shows up as a runtime 404 after a version bump.
  - **`redirect: 'manual'`** — and this one is a real trap. `fetch` follows redirects by default, so a
    host whose auth layer rewrites a 401 into a sign-in redirect gets a resolved 200 against the
    sign-in HTML. `response.ok` reads true, the caller navigates, and the user lands in a console with
    no session — indistinguishable from a permissions bug. The helper detects the redirect (browser
    opaque response _and_ Node/undici 3xx) and throws a message naming the likely cause.

  ```ts
  import { openMediaConsole } from "@dudousxd/nestjs-media-dashboard/client";

  await openMediaConsole({
    headers: () => ({ Authorization: `Bearer ${token()}` }),
  });
  ```

  No UI: the host owns the button, the page and the copy. `headers` accepts a sync or async function
  so a refreshing token is read at call time rather than captured at wiring time. `fetch` and
  `navigate` are injectable (tests, routers, non-browser callers). A refused mint throws
  `ConsoleSessionError` (carrying `status` and `url`) and **does not navigate** — a denied user gets a
  real error instead of the console's "no session" page.

  Note this package's session endpoint hangs off **`apiBasePath`**, not `basePath` — the auth
  controller ships with the console's JSON API, which mounts separately from the SPA. The helper
  mirrors the module's own `apiBasePath ?? `${basePath}/api`` defaulting, so a host that only moved
  the SPA still reaches the right endpoint instead of a 404.

  Additive only: nothing existing changes.

## 0.10.0

### Minor Changes

- 93214cf: **`auth.unauthenticatedPage` — hosts can now render the console's unauthenticated page themselves.**

  Under Mode A, a visitor navigating straight to `/media` with no cookie got the SPA shell, which then
  rendered the built-in auth screen: _"open this console from your application."_ Deliberately
  generic, because the library cannot know who hosts it — it can't name the host's launcher, link to
  it, or look like the rest of the host's product.

  ```ts
  auth: {
    secret: process.env.CONSOLE_SECRET,
    session: (request) => resolveAdmin(request),
    unauthenticatedPage: ({ request, response, basePath }) => {
      (response as Response).status(401).render('console-locked', { returnTo: basePath });
    },
  }
  ```

  Unlike `@dudousxd/nestjs-durable-dashboard` and `@dudousxd/nestjs-agent-dashboard`, this console's
  auth screen is a React component inside the published bundle — there is no server-rendered page to
  replace. So the hook gates the **SPA shell route** instead: the session is checked before the shell
  is served, which also means the bundle no longer loads at all for a visitor with no session.

  `MediaConsoleApiModule` now **exports** `MEDIA_CONSOLE_AUTH`. `MediaDashboardUiController` is hosted
  in `MediaDashboardModule` while the auth provider lives in the API module, so without the export the
  controller resolved `null` and the hook would silently never fire. Exporting (rather than
  re-providing) keeps a single provider instance — re-providing the same factory would run a
  `forRootAsync` host's `useAuth` twice.

  **Mode-A-only by design.** With `login` configured the hook is ignored: under Mode B the login form
  the visitor needs is _inside_ the bundle this page would replace, so gating the shell would lock a
  Mode B host out of its own console.

  Fail-closed by construction: it only runs when the request has no valid session, and every data
  route stays behind `MediaConsoleGuard` regardless — a test asserts the API stays `401` even when the
  hook answers `200`. A hook that throws, or returns without writing, logs one warning and serves the
  SPA rather than hanging the request or turning a navigation into a `500`.

  The index route became non-passthrough `@Res()` so the host can own the response; its
  `Content-Type`/`Cache-Control` moved from decorators into the new `sendHtml` helper, unchanged.

  Fully backward compatible — omit the option and the shell is served exactly as before, with no
  session check on that route at all.

## 0.9.0

### Minor Changes

- 85fc820: Console session sliding renewal now re-checks the user: add an optional `auth.revalidate` hook, called at most once per `ttl/2` per session on the renewal path.

  Previously, sliding renewal re-issued the session cookie without ever consulting the host, so a deactivated or demoted operator kept console access for as long as the tab stayed open. `auth.revalidate(session)` receives the already-minted session (not a raw request — the console's own XHRs carry no host credential) and returning `false` (or throwing) clears the cookie and denies the request with the same 401 an absent cookie gets. `revalidate` is not an auth mode on its own — it cannot mint a session — and behavior is unchanged when it's omitted.

  Because it only runs on the renewal path, revocation isn't immediate: a revoked operator can keep console access for up to `ttl / 2` after the change lands host-side.

## 0.8.0

### Minor Changes

- b36b6dc: Deep-linkable file preview: the Disks-tab preview panel now reads/writes a `preview=<key>` hash param, so a file preview can be opened directly via URL.

  `parseHash` picks up `preview=<objectKey>` (only when a disk segment is present) and exposes it as `route.preview`. Opening a file's preview now writes that param (alongside the existing `prefix`), closing it clears the param, and a deep link like `#/disks/<disk>?prefix=<folder>/&preview=<fullObjectKey>` opens the console with that file's preview already open. Keys containing slashes round-trip through `URLSearchParams`.

## 1.0.0

### Patch Changes

- Updated dependencies [8852c83]
  - @dudousxd/nestjs-media-core@0.8.0

## 0.7.1

### Patch Changes

- b527326: Docs + regression tests confirming the console's built-in `auth.login` hook already receives the
  submitted password verbatim end-to-end — including an empty string, since `AuthScreen`'s password
  input never marks the field `required` and `MediaConsoleAuthController` only checks the body value
  is a string, not a non-empty one. No code path was blocking empty passwords; this closes the gap
  for hosts whose `login` hook gates on username alone (e.g. email must be an active admin) and
  deliberately ignores the password. Documented the pass-through in the dashboard config reference
  and added tests asserting: the hook is called with `''`, a hook rejecting an empty password still
  uniform-fails with `401`, and a hook accepting one mints the session.

## 0.7.0

### Minor Changes

- 334d09f: Add first-class `guards` (`Array<Type<CanActivate> | CanActivate>`) and `imports` options to
  `MediaDashboardModule.forRoot`/`forRootAsync`, mirroring `@dudousxd/nestjs-agent`'s dashboard
  module and `@dudousxd/nestjs-telescope`'s console guards. Hosts with header-only auth can't gate a
  full-page navigation to the console (browsers send only cookies, never an `Authorization` header),
  so there was previously no seam to hang a cookie/session guard on the page controller.

  `guards` fronts BOTH surfaces: the page/asset controller (`MediaDashboardUiController` — a plain
  REPLACE, it ships with no guard of its own) and the read + action JSON API controllers (APPENDED to
  their own built-in `MediaConsoleGuard` session-cookie gate via a `stampGuards` helper, so a request
  must pass both). It is deliberately NOT applied to the auth controller that mints that session
  cookie — it can't require the very auth it grants. `guards` and the built-in `auth` cookie login
  compose (set one, the other, or both).

  Adds a "Securing the console with your own guards" docs section
  (`website/content/docs/packages/dashboard.mdx`, a new package doc page).

## 0.6.1

### Patch Changes

- 991c55d: Disk browser: fix a frozen page when a bucket has a stray leading-slash key

  A key with a leading slash makes S3 emit an empty-named `/` "folder" (CommonPrefix). Because the driver normalizes an all-slash prefix back to the root, listing _into_ that folder returned the root again — the phantom included — a self-reference that infinite-looped the folder tree and froze the page.

  - The listing now drops folders whose name is empty (all-slash CommonPrefixes). Those leading-slash keys are unreachable from the console anyway (the driver strips the leading slash).
  - The folder tree gained a cycle guard: a child that repeats an ancestor node is skipped, so no self-referential listing can recurse forever.

## 0.6.0

### Minor Changes

- 5767e88: Disk browser: cross-bucket copy/move, folder move/copy/rename, and toast notifications

  - **Cross-bucket copy/move** — copy or move a file or folder to a different disk, not just within the same one. Same-disk transfers still use the driver's native server-side copy/move; cross-disk transfers stream the bytes through the server (buffered, content type preserved, bounded at 100 MB per object). Dragging a row onto another bucket's tree node now works too.
  - **Folder actions** — folders gain Copy to…, Move to…, and Rename alongside Delete. The copy/move picker spans every disk so you can relocate a whole folder across buckets.
  - **Rename in place** — a dedicated rename dialog for files and folders (a single name input, no tree).
  - **Toasts replace `window.alert`** — actions report success and failure through non-blocking corner notifications instead of native browser dialogs.

## 0.5.0

### Minor Changes

- f45f7c8: Console disk browser: drag-and-drop move onto the tree, and a folder-tree picker in the copy/move dialog.

  - **Drag-and-drop move.** File and folder rows are now draggable; drop one onto any node in the left file-tree (a folder or a bucket root) to move it there. Folders move recursively, preserving their internal structure. Same-disk only — dropping onto a different bucket is rejected (cross-bucket move needs server-side cross-disk copy).
  - **Folder-tree destination picker.** The "Copy to…" / "Move to…" dialog now shows the disk's folder tree; pick the destination folder and edit the filename instead of typing a raw key. A live "To …" line previews the resulting key.
  - **New `moveFolder` endpoint.** `POST /disks/:disk/move-folder` relocates every object under a prefix (nested included), preserving relative paths and the folder marker, and rejects moving a folder into itself or a descendant.

## 0.4.1

### Patch Changes

- cd818fc: Auto-expand the selected disk's root in the file tree. The tree mounted before the disk list resolved, so its initial-expand never captured the selected disk and every bucket loaded collapsed. It now mounts only once disks are available, so the current disk's root opens by default.

## 0.4.0

### Minor Changes

- 57aee37: Console disk browser: a collapsible file-structure tree and a themed copy/move dialog.

  - **File-structure tree.** The left rail is now a lazy, collapsible explorer: each disk (bucket) is an expandable root, and expanding a node fetches only that level's sub-folders (sharing the main pane's `objects` query cache). Clicking any node navigates the contents pane; the current location is highlighted. This doubles as the bucket switcher — every configured disk is a root you can expand and browse without leaving the tree.
  - **Themed copy/move dialog.** "Copy to…" / "Move to…" now open a styled modal with a destination-key input pre-filled with the source key (the filename is preselected for a one-keystroke rename), replacing the old `window.prompt`.

## 0.3.1

### Patch Changes

- 4775e1e: Fix folder uploads and recursive folder delete.

  - **Upload/create inside a folder no longer double-slashes the key.** The browsed prefix arrives from S3 folder navigation with a trailing slash (CommonPrefixes end in the delimiter), so joining it to a filename produced `folder//file`, which surfaced as a phantom nested folder. The key builder now strips the trailing slash before joining.
  - **Folder delete is now genuinely recursive.** The sweep listed with the driver's default `/` delimiter, which groups nested keys into CommonPrefixes — so only direct children were deleted and anything nested survived. It now lists flat (empty delimiter) and deletes the zero-byte marker explicitly (its key equals the sweep prefix, which listing filters out).

## 0.3.0

### Minor Changes

- 0807477: Console disk browser: recursive folder delete, buffered uploads, and themed action dialogs.

  - **Delete folders.** New `DELETE /disks/:disk/folder` endpoint (and `deleteFolder` client method) recursively removes every object under a prefix plus its marker, paginating the sweep. Folder rows now carry a Delete action.
  - **Fix upload 500s.** `putObject` now buffers the request stream before writing, so S3's `PutObject` gets the Content-Length it requires instead of failing on an unbounded stream. Bounded at 100 MB (413 past that) to keep a runaway upload off the pod heap — larger files belong on the resumable path.
  - **Themed dialogs.** Upload (file picker + drop zone + per-file progress), New folder (named input), and delete confirmation now render as styled modals instead of `window.prompt`/`confirm`/`alert`.

## 0.2.1

### Patch Changes

- 74e9f4d: Call `driver.stat()` directly in the console service now that `StorageDriver.stat` is required — the
  `driver.size()` fallback ternaries were dead code.
- Updated dependencies [74e9f4d]
  - @dudousxd/nestjs-media-core@0.7.0

## 0.2.0

### Minor Changes

- 5d84138: Add a built-in login gate to the console, telescope-style. Pass `auth: { secret, login?, session? }` to `MediaDashboardModule.forRoot(...)` and the console (SPA + API) sits behind a signed, stateless HMAC session cookie: the SPA renders a login screen until a valid cookie exists, `login`/`session` hooks validate the credentials/request, and the read + action controllers are gated (401 → the SPA shows the login screen). Omit `auth` to leave the console open as before. No new runtime dependency — `node:crypto` only.

## 0.1.3

### Patch Changes

- ed4fd93: Preview very large text/CSV files by sampling their head: the client streams only the first few MB and aborts the transfer, so a multi-hundred-MB CSV previews (its start) instead of hitting a "too large" wall. A banner marks the sample, and the grid's sort/filters operate on the loaded portion. Spreadsheets can't be head-sampled (a workbook is a zip), so their inline-preview size cap is raised instead.

## 0.1.2

### Patch Changes

- 628606d: Preview lightbox: render into a `document.body` portal so the modal is always centered against the viewport (a transformed/blurred ancestor no longer offsets it and forces the page to scroll), and give the panel a stable large height with each preview filling it — short text/JSON no longer collapse the modal to a sliver.

  Data grid (CSV/TSV + spreadsheet previews): sortable columns (click a header to cycle asc → desc → off, numeric-aware), a per-column filter box plus the global filter, and row windowing that renders only the visible rows — the 500-row cap is gone, so large files scroll smoothly.

## 0.1.1

### Patch Changes

- 8d1c700: Media console: a durable-style dark theme (Space Grotesk + JetBrains Mono, blueprint backdrop, emerald accent), an object-preview lightbox, and disk file management.

  - **Preview lightbox** — images, video, audio and PDF render inline; CSV/TSV/JSON stream through a new same-origin inline object proxy and render as a filterable table / pretty-printed text; XLSX/XLS/ODS workbooks are parsed with SheetJS into a per-sheet filterable table. Large files fall back to an "open original" card.
  - **File management** (actions-gated) — upload files (button + drag-drop) and create folders, via new `POST disks/:disk/upload` (raw stream) and `POST disks/:disk/folder` routes.
  - Adds `xlsx` (bundled into the SPA) and a `GET disks/:disk/object/raw` inline-streaming proxy.

## 0.1.0

### Minor Changes

- 9901000: Add `@dudousxd/nestjs-media-dashboard` — a standalone, navigable `/media` console.

  A self-mounting React SPA + JSON API (like `@dudousxd/nestjs-durable-dashboard`) for browsing storage disks and their object tree, watching live resumable uploads, and browsing the media library by collection with variant thumbnails. Mount with `MediaDashboardModule.forRoot({ basePath, apiBasePath, actions })`; depends only on `-core` and resolves the media tokens by value, degrading to empty shapes when a `MediaStore`/upload store is absent (never throws). Destructive actions (delete/copy/move object, delete record, cancel session) are gated behind `actions: true` (default off). No built-in auth — the host guards the mount.

  Note on "Cancel session": it removes the resumable session record from the upload store (so it stops showing as in-progress) but does NOT tear down an underlying native multipart upload — the decoupled console resolves only the `UploadSessionStore`, not the `ResumableUploadManager` that owns `abort()`. An incomplete multipart is reaped by the bucket lifecycle policy.

  Supporting SPI added to enable the console (all optional/additive — non-breaking):

  - **core**: `MediaStore.list?(filter, page)` — paginated global record listing with an opaque `(createdAt, id)` keyset cursor (`MediaListFilter`/`MediaListPage`/`MediaListResult`); `UploadSession.createdAt?` for upload age.
  - **database adapters** (mikro-orm, typeorm, prisma, drizzle): implement `list()` with a `(collection, createdAt, id)` index. For already-deployed tables add a manual `CREATE INDEX` migration.
  - **upload-redis / testing**: set `createdAt` on session create; in-memory `MediaStore.list()`.

### Patch Changes

- Updated dependencies [9901000]
  - @dudousxd/nestjs-media-core@0.6.7
