---
"@dudousxd/nestjs-media-database-drizzle": minor
---

Add `attachment()` to the `/pg` entry: a PostgreSQL `jsonb` column for an `Attachment` value, the PostgreSQL counterpart of the SQLite column on the package root. It writes the same JSON every adapter writes, and a missing attachment is SQL `NULL`.
