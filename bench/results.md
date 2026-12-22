# Performance sweep, 2026-12

Baseline: `6eec2ba` (`main`). Branch: `perf/2026-12`. Node 24.22.2, 8 shared cores, Postgres 16.

Times are `median [min-max]` of 5 interleaved rounds (baseline and branch alternating first), each
round being the median of its own samples. The machine was busy: trust the counts first, and a time
only where the ranges don't overlap. Counts are exact and were the same in every round.

## Stores (`bench/stores.mjs`)

100,000 rows on Postgres. "Pages read" is the 8 KiB buffers `EXPLAIN (ANALYZE, BUFFERS)` reports for
the operation's `SELECT`s. "Table older than the index" is a TypeORM table created before
`idx_media_owner` existed, after one boot of the version under test.

| adapter | operation | statements | rows read | pages read | ms before | ms after |
|---|---|---|---|---|---|---|
| typeorm | save, new record | 4 → **1** | 1 → **0** | 4 → **0** | 4.61 [2.44-5.64] | 1.92 [1.53-2.46] |
| typeorm | save, existing record | 4 → **1** | 1 → **0** | 4 → **0** | 5.36 [2.58-8.57] | 1.65 [1.38-2.59] |
| typeorm | nextOrder, 10 in collection | 1 | 1 | 3 | 0.63 [0.53-0.93] | 0.63 [0.52-0.97] |
| typeorm | nextOrder, 2,000 in collection | 1 | 1 | 44 | 0.74 [0.59-3.00] | 0.76 [0.66-1.00] |
| typeorm | listByOwner, 10 records | 1 | 10 | 3 | 0.79 [0.52-3.01] | 0.79 [0.64-1.22] |
| typeorm | list, page after 90,000 rows | 1 | 51 | 2456 → **5** | 17.95 [17.65-34.78] | 1.12 [0.96-1.70] |
| typeorm, table older than the index | save, new record | 4 → **1** | 1 → **0** | 4 → **0** | 3.29 [2.60-5.60] | 2.05 [1.44-2.47] |
| typeorm, table older than the index | save, existing record | 4 → **1** | 1 → **0** | 4 → **0** | 3.73 [2.19-4.33] | 1.86 [1.41-2.67] |
| typeorm, table older than the index | nextOrder, 10 in collection | 1 | 1 | 2120 → **3** | 12.12 [11.40-14.84] | 0.54 [0.37-0.68] |
| typeorm, table older than the index | nextOrder, 2,000 in collection | 1 | 1 | 2120 → **44** | 13.07 [9.04-16.85] | 0.80 [0.54-1.04] |
| typeorm, table older than the index | listByOwner, 10 records | 1 | 10 | 2120 → **3** | 13.26 [12.02-16.90] | 0.71 [0.69-0.75] |
| typeorm, table older than the index | list, page after 90,000 rows | 1 | 51 | 2455 → **5** | 18.95 [18.08-28.46] | 1.36 [1.09-2.36] |
| mikro-orm | save, new record | 1 | 0 | 0 | 3.31 [2.51-6.08] | 2.86 [2.19-4.37] |
| mikro-orm | save, existing record | 1 | 0 | 0 | 2.45 [1.71-10.95] | 2.58 [1.83-2.88] |
| mikro-orm | nextOrder, 10 in collection | 1 | 10 → **1** | 263 → **4** | 2.64 [1.78-4.00] | 1.02 [0.69-1.76] |
| mikro-orm | nextOrder, 2,000 in collection | 1 | 2000 → **1** | 1726 → **38** | 31.87 [22.67-50.04] | 1.52 [1.07-2.37] |
| mikro-orm | listByOwner, 10 records | 1 | 10 | 263 → **4** | 2.01 [1.22-9.88] | 1.17 [0.97-1.67] |
| mikro-orm | list, page after 90,000 rows | 1 | 51 | 1803 → **5** | 16.11 [11.66-22.63] | 2.61 [1.31-3.55] |
| drizzle-pg | save, new record | 1 | 0 | 0 | 1.68 [1.63-4.78] | 2.92 [2.62-9.48] |
| drizzle-pg | save, existing record | 1 | 0 | 0 | 1.68 [1.41-4.15] | 2.02 [1.55-3.27] |
| drizzle-pg | nextOrder, 10 in collection | 1 | 1 | 4 | 0.60 [0.43-2.18] | 0.56 [0.51-1.58] |
| drizzle-pg | nextOrder, 2,000 in collection | 1 | 1 | 40 | 0.67 [0.57-1.37] | 0.78 [0.72-1.16] |
| drizzle-pg | listByOwner, 10 records | 1 | 10 | 4 | 0.75 [0.62-2.12] | 0.68 [0.51-1.24] |
| drizzle-pg | list, page after 90,000 rows | 1 | 51 | 1887 → **5** | 13.67 [11.59-22.31] | 1.19 [0.99-1.64] |

- `save` (TypeORM): `BEGIN`, `SELECT`, write, `COMMIT` became one upsert. Drizzle and MikroORM already
  sent one statement.
- `list` after a cursor: the added `created_at >= cursor` lets the index start at the cursor. Prisma
  gets the same condition; it is checked by its mocked unit tests only (see below).
- MikroORM never declared the owner index, and its `nextOrder` loaded the whole collection.
- No better: `nextOrder` and `listByOwner` on TypeORM and Drizzle tables that already had the index.
  Adding `position` to the index would cut the 2,000-record `nextOrder` from ~44 pages to 4, for an
  index 3.6 times larger; not worth it at well under a millisecond.

## Library, attachments and console (`bench/library.mjs`)

The real `S3Disk` and the real sharp over an in-memory S3 that counts requests and answers after
20 ms. A 2400×1800 JPEG with 4 presets.

| operation | S3 requests | store calls | ms before | ms after | CPU ms before | CPU ms after |
|---|---|---|---|---|---|---|
| attach, 4 eager conversions | 5 PUT | 1 nextOrder, 1 listByOwner, 2 save | 524.43 [449.15-603.82] | 302.45 [260.35-355.73] | 287.45 [278.13-306.85] | 298.75 [272.05-302.04] |
| 8 attaches at once, 4 eager conversions each | 40 PUT | 8 nextOrder, 8 listByOwner, 16 save | 2026.61 [1105.39-3384.12] | 1728.79 [1504.93-2615.67] | 2150.72 [2092.95-2229.38] | 2141.32 [2102.26-2176.02] |
| createFromFile, Buffer, 4 variants | 5 PUT, 1 GET → **5 PUT** | 0 | 625.53 [492.65-719.89] | 382.33 [262.74-447.81] | 290.59 [284.72-298.96] | 289.64 [275.40-301.32] |
| attach replacing a single-file collection | 1 DELETE, 1 PUT | 2 listByOwner, 1 find, 1 delete, 1 nextOrder, 1 save → **2 listByOwner, 1 delete, 1 nextOrder, 1 save** | 50.33 [46.38-64.34] | 56.03 [43.90-68.95] | 37.22 [31.24-38.94] | 38.06 [32.39-44.59] |
| MediaService.url | 0 | 2 find → **1 find** | 0.27 [0.14-1.80] | 0.17 [0.14-0.33] | 1.52 [0.15-3.32] | 0.27 [0.16-0.39] |
| MediaService.url, existing conversion | 0 | 2 find → **1 find** | 0.13 [0.13-0.30] | 0.11 [0.07-0.12] | 0.46 [0.14-2.70] | 0.14 [0.08-0.77] |
| console: copy a folder of 40 files | 1 LIST, 40 COPY, 40 HEAD | 0 | 1760.68 [1717.24-1776.99] | 238.51 [236.19-268.99] | 64.39 [63.80-64.98] | 23.55 [19.87-27.19] |
| multipart: one 16 MiB part | 1 PUT, 16 MiB copied → **1 PUT, 0 MiB copied** | 0 |  |  |  |  |

- Conversions run at most 4 at once in the process. One attach is faster; 8 at once already filled
  sharp's threads, and their ranges overlap: no claim there. CPU is unchanged, as expected.
- The S3 requests of an attach are the same: one per file written.
- The `listByOwner` in every attach is the in-memory store's own `nextOrder`, not an extra query.
- `MediaService.url`: one SQL read less per call. With an in-memory store the time says nothing.
- Replacing a single-file collection: one read less per replaced record, no measurable time.

## Reproduce

```sh
git worktree add ../base 6eec2ba && (cd ../base && pnpm install && pnpm build)
pnpm build
ROUNDS=1 node bench/compare.mjs ../base library.mjs
PG_URL=postgres://postgres:pw@127.0.0.1:5432/postgres node bench/compare.mjs ../base stores.mjs
```

`stores.mjs` creates databases and leaves them: point it at a throwaway server.
