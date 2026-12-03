// Integration: the `/pg` attachment() column against real Postgres (`pnpm test:db`).
import { Attachment } from '@dudousxd/nestjs-media-core';
import { eq, sql } from 'drizzle-orm';
import { pgTable, text } from 'drizzle-orm/pg-core';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import {
  type PgTestDatabase,
  skipPgSpecs,
  startPgTestDatabase,
} from '../test-support/pg-test-database';
import { attachment } from './attachment.column';

const profiles = pgTable('attachment_profiles', {
  id: text('id').primaryKey(),
  avatar: attachment('avatar'),
});

describe.skipIf(skipPgSpecs)('attachment() (postgres)', () => {
  let pgdb: PgTestDatabase;

  beforeAll(async () => {
    pgdb = await startPgTestDatabase();
    await pgdb.db.execute(
      sql`CREATE TABLE attachment_profiles (id text PRIMARY KEY, avatar jsonb)`,
    );
  }, 180_000);

  afterAll(async () => {
    await pgdb?.teardown();
  });

  it('stores the Attachment as jsonb and reads it back as an Attachment', async () => {
    const avatar = new Attachment({
      name: 'a.png',
      disk: 's3',
      path: 'attachments/1/a.png',
      size: 12,
      mimeType: 'image/png',
      variants: {},
      meta: { alt: 'x' },
    });
    await pgdb.db.insert(profiles).values({ id: '1', avatar });

    const [row] = await pgdb.db.select().from(profiles).where(eq(profiles.id, '1'));
    expect(row?.avatar).toBeInstanceOf(Attachment);
    expect(row?.avatar?.toJSON()).toEqual(avatar.toJSON());

    const { rows } = await pgdb.pool.query<{ type: string; path: string }>(
      `SELECT jsonb_typeof(avatar) AS type, avatar->>'path' AS path FROM attachment_profiles WHERE id = '1'`,
    );
    expect(rows[0]).toEqual({ type: 'object', path: 'attachments/1/a.png' });
  });

  it('stores a missing attachment as SQL NULL', async () => {
    await pgdb.db.insert(profiles).values({ id: '2', avatar: null });
    const { rows } = await pgdb.pool.query<{ isNull: boolean }>(
      `SELECT avatar IS NULL AS "isNull" FROM attachment_profiles WHERE id = '2'`,
    );
    expect(rows[0]?.isNull).toBe(true);
    const [row] = await pgdb.db.select().from(profiles).where(eq(profiles.id, '2'));
    expect(row?.avatar).toBeNull();
  });
});
