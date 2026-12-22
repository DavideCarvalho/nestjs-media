---
"@dudousxd/nestjs-media-core": patch
"@dudousxd/nestjs-media": patch
"@dudousxd/nestjs-media-dashboard": patch
"@dudousxd/nestjs-media-disk-s3": patch
"@dudousxd/nestjs-media-database-typeorm": patch
"@dudousxd/nestjs-media-database-mikro-orm": patch
"@dudousxd/nestjs-media-database-drizzle": patch
"@dudousxd/nestjs-media-database-prisma": patch
---

Fewer SQL statements and round trips, and faster image conversions. No API or behaviour change.

- **core:** eager conversions and attachment variants run in parallel, at most 4 at once in the process (each `attach` always has one). They are still recorded in preset order. If one fails, no other starts, and those already written are recorded before the error is thrown. `createFromFile` no longer reads a `Buffer` back from the disk. Replacing a single-file collection no longer reads each old record a second time.
- **nestjs:** `serve()` and `url()` read the record once, not twice.
- **typeorm:** `save()` is one upsert instead of `BEGIN`, `SELECT`, write, `COMMIT` (a data source with a subscriber that sees the media entity keeps the old path). Auto-schema adds `idx_media_owner` to a table created before that index existed. On a very large Postgres table, create it yourself first with `CREATE INDEX CONCURRENTLY idx_media_owner ON media ("ownerType", "ownerId", collection)`, so the boot doesn't hold writes while it builds.
- **mikro-orm:** the entity declares `idx_media_owner`; `ensureMediaSchema()` or your next migration adds it. `nextOrder()` reads one row, not the whole collection.
- **drizzle:** `createMediaTable()` (SQLite) creates the `idx_media_owner` index `mediaTable` already declared.
- **all SQL stores:** `list()` with a cursor starts at the cursor instead of scanning every earlier row.
- **dashboard:** copying or moving a folder transfers 8 files at once within a disk, 4 between disks.
- **disk-s3:** a multipart part is sent without copying it in memory first.
