# `perf/next-major`: breaking performance changes

On top of `perf/2026-12`. No PR; for a future major of `@dudousxd/nestjs-media-core`.

## `attach()` writes the record once

With eager conversions, `attach()` inserted the record, converted, then saved it again. It now converts
first and writes the complete record once.

| 1 attach, 4 eager conversions (`ONLY=attach node bench/library.mjs`) | `perf/2026-12` | `perf/next-major` |
|---|---|---|
| store `save` calls (one SQL statement each) | 2 | **1** |
| SQL statements of the attach on a SQL store | 3 (`nextOrder`, 2 `save`) | **2** |
| S3 requests | 5 `PUT` | 5 `PUT` |

No time is claimed: conversions and uploads dominate it.

What breaks:

- The record is not visible while its conversions run. Code that polled for it during a long attach, or
  a process that dies in between, finds no record (the file is on the disk either way).
- The `nestjs:media:attach` event comes after the conversions, right before the `conversion` events.
- Unchanged: a failed conversion still leaves the record with the variants that made it, and
  `attach()` still throws.

## Considered, not done

- A read-through cache in the stores, on by default (what the Adonis library did in its next major):
  after `perf/2026-12` a served file costs one read by primary key. A cache would trade it for stale
  records across processes, tenant changes included.
- Dropping `idx_media_collection`, a prefix of the `(collection, created_at, id)` index: it makes each
  insert cheaper, but needs a `DROP INDEX` on existing tables, which auto-schema never does.
