import { runMediaStoreConformance } from '@dudousxd/nestjs-media-testing';
import { DataSource, EntityManager, type ObjectLiteral } from 'typeorm';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { MediaEntity } from './media.entity';
import { ensureMediaSchema, TypeOrmMediaStore } from './typeorm-media-store';

const sources: DataSource[] = [];

async function makeDataSource(): Promise<DataSource> {
  const ds = new DataSource({
    type: 'better-sqlite3',
    database: ':memory:',
    entities: [MediaEntity],
    synchronize: false,
  });
  await ds.initialize();
  sources.push(ds);
  return ds;
}

afterEach(async () => {
  while (sources.length) await sources.pop()?.destroy();
});

// The reference contract, run against a real TypeORM + SQLite store with the
// auto-created schema (no synchronize, no migrations).
runMediaStoreConformance('TypeOrmMediaStore (sqlite)', async () => {
  return new TypeOrmMediaStore(await makeDataSource());
});

describe('ensureMediaSchema', () => {
  it('creates the media table and is idempotent', async () => {
    const ds = await makeDataSource();
    const qr = ds.createQueryRunner();
    expect(await qr.hasTable('media')).toBe(false);
    await ensureMediaSchema(ds);
    expect(await qr.hasTable('media')).toBe(true);
    await ensureMediaSchema(ds); // second run must not throw
    expect(await qr.hasColumn('media', 'position')).toBe(true);
    await qr.release();
  });
});

const record = {
  id: 'a',
  ownerType: 'Post',
  ownerId: '1',
  collection: 'gallery',
  name: 'a',
  fileName: 'a.txt',
  mimeType: 'text/plain',
  size: 1,
  disk: 'local',
  path: 'p',
  order: 0,
  customProperties: {},
  conversions: {},
  createdAt: new Date(0),
  updatedAt: new Date(0),
};

/** The table of a release without `tenant_id` and without indexes. */
async function legacyTable(ds: DataSource): Promise<void> {
  await ds.query(`CREATE TABLE media (
      id varchar PRIMARY KEY NOT NULL, ownerType varchar NOT NULL, ownerId varchar NOT NULL,
      collection varchar NOT NULL, name varchar NOT NULL, fileName varchar NOT NULL,
      mimeType varchar NOT NULL, size integer NOT NULL, disk varchar NOT NULL, path varchar NOT NULL,
      position integer NOT NULL, customProperties text NOT NULL, conversions text NOT NULL,
      createdAt varchar NOT NULL, updatedAt varchar NOT NULL
    )`);
}

/** The statements `run` sends. */
async function statements(ds: DataSource, run: () => Promise<unknown>): Promise<string[]> {
  const sent: string[] = [];
  const logger = ds.logger;
  const spy = vi.spyOn(logger, 'logQuery').mockImplementation((query) => {
    sent.push(query);
  });
  try {
    await run();
  } finally {
    spy.mockRestore();
  }
  return sent;
}

describe('TypeOrmMediaStore owner index', () => {
  const indexNames = async (ds: DataSource) => {
    const qr = ds.createQueryRunner();
    try {
      return (await qr.getTable('media'))?.indices.map((index) => index.name) ?? [];
    } finally {
      await qr.release();
    }
  };

  it('is added to an existing table, once', async () => {
    const ds = await makeDataSource();
    await legacyTable(ds);
    await new TypeOrmMediaStore(ds).save(record);
    await new TypeOrmMediaStore(ds).find('a');
    expect(await indexNames(ds)).toEqual(['idx_media_owner']);
  });

  it('is skipped when another index already starts with its columns', async () => {
    const ds = await makeDataSource();
    await legacyTable(ds);
    await ds.query('CREATE INDEX mine ON media (ownerType, ownerId, collection, position)');
    await new TypeOrmMediaStore(ds).save(record);
    expect(await indexNames(ds)).toEqual(['mine']);
  });

  it('never fails the boot when it cannot be created', async () => {
    const ds = await makeDataSource();
    await legacyTable(ds);
    // The name is taken by another table's index.
    await ds.query('CREATE TABLE other (x integer)');
    await ds.query('CREATE INDEX idx_media_owner ON other (x)');
    const log = vi.spyOn(ds.logger, 'log').mockImplementation(() => {});
    const store = new TypeOrmMediaStore(ds);
    await store.save(record);
    expect(await store.listByOwner('Post', '1')).toHaveLength(1);
    expect(log).toHaveBeenCalledWith(
      'warn',
      expect.stringContaining('idx_media_owner'),
      expect.anything(),
    );
  });
});

describe('TypeOrmMediaStore.save', () => {
  it('writes a new or an existing record in one statement', async () => {
    const ds = await makeDataSource();
    const store = new TypeOrmMediaStore(ds);
    await store.find('boot');
    expect(await statements(ds, () => store.save(record))).toHaveLength(1);
    const renamed = { ...record, name: 'renamed', conversions: { t: { disk: 'd', path: 'p' } } };
    expect(await statements(ds, () => store.save(renamed))).toHaveLength(1);
    expect(await store.find('a')).toMatchObject({
      name: 'renamed',
      conversions: { t: { disk: 'd', path: 'p' } },
      createdAt: record.createdAt,
    });
  });

  it('keeps insert and update events apart for a subscriber that sees the entity', async () => {
    const ds = await makeDataSource();
    const events: string[] = [];
    ds.subscribers.push({
      afterInsert: () => void events.push('insert'),
      afterUpdate: () => void events.push('update'),
    });
    const store = new TypeOrmMediaStore(ds);
    await store.save(record);
    await store.save({ ...record, name: 'renamed' });
    expect(events).toEqual(['insert', 'update']);
  });
});

describe('TypeOrmMediaStore tenancy schema', () => {
  it('with tenancy off, never adds or touches tenant_id on an existing table', async () => {
    const ds = await makeDataSource();
    await legacyTable(ds);
    const store = new TypeOrmMediaStore(ds);
    await store.save({ ...record, tenantId: 'ignored-while-off' });
    expect(await store.find('a')).toMatchObject({ id: 'a' });
    expect(await store.listByOwner('Post', '1')).toHaveLength(1);
    expect(await store.count()).toBe(1);
    expect((await store.list()).records).toHaveLength(1);
    const qr = ds.createQueryRunner();
    expect(await qr.hasColumn('media', 'tenant_id')).toBe(false);
    await qr.release();
  });

  it('enableTenancy adds the column and index under autoCreateSchema', async () => {
    const ds = await makeDataSource();
    await legacyTable(ds);
    const store = new TypeOrmMediaStore(ds);
    await store.save(record);
    await store.enableTenancy();
    const qr = ds.createQueryRunner();
    expect(await qr.hasColumn('media', 'tenant_id')).toBe(true);
    expect((await qr.getTable('media'))?.indices.map((i) => i.name)).toContain('idx_media_tenant');
    await qr.release();
    expect((await store.find('a'))?.tenantId).toBeNull();
    await store.save({ ...record, tenantId: 'org_1' });
    expect((await store.find('a'))?.tenantId).toBe('org_1');
  });

  it('writes the row and its tenant atomically: a failed tenant write leaves nothing behind', async () => {
    const ds = await makeDataSource();
    const store = new TypeOrmMediaStore(ds);
    await store.enableTenancy();
    await store.save({ ...record, tenantId: 'org_1' });

    const query = EntityManager.prototype.query;
    const failTenantWrite = vi.spyOn(EntityManager.prototype, 'query').mockImplementation(function (
      this: EntityManager,
      sql: string,
      parameters?: unknown[] | ObjectLiteral,
    ) {
      if (/SET\s+"?tenant_id"?/i.test(sql)) return Promise.reject(new Error('tenant write failed'));
      return query.call(this, sql, parameters);
    });
    try {
      // A new row: its insert is rolled back with the failed tenant write.
      await expect(store.save({ ...record, id: 'b', tenantId: 'org_1' })).rejects.toThrow(
        'tenant write failed',
      );
      // A move to another tenant: neither the row's fields nor its tenant change.
      await expect(store.save({ ...record, name: 'renamed', tenantId: 'org_2' })).rejects.toThrow(
        'tenant write failed',
      );
    } finally {
      failTenantWrite.mockRestore();
    }
    expect(await store.find('b')).toBeNull();
    expect(await store.find('a')).toMatchObject({ name: 'a', tenantId: 'org_1' });
  });

  it('enableTenancy fails with the fix when autoCreateSchema is off and the column is missing', async () => {
    const ds = await makeDataSource();
    await legacyTable(ds);
    const store = new TypeOrmMediaStore(ds, { autoCreateSchema: false });
    await expect(store.enableTenancy()).rejects.toMatchObject({
      name: 'MediaTenancyUnavailableError',
      message: expect.stringContaining('ALTER TABLE media ADD COLUMN tenant_id'),
    });
  });
});
