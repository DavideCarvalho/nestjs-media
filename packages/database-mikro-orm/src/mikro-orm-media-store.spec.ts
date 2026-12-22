import { runMediaStoreConformance } from '@dudousxd/nestjs-media-testing';
import { MikroORM } from '@mikro-orm/sqlite';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { MediaEntity } from './media.entity';
import { ensureMediaSchema, MikroOrmMediaStore } from './mikro-orm-media-store';

const orms: MikroORM[] = [];

async function makeOrm(): Promise<MikroORM> {
  const orm = await MikroORM.init({
    dbName: ':memory:',
    entities: [MediaEntity],
    allowGlobalContext: true,
  });
  await ensureMediaSchema(orm);
  orms.push(orm);
  return orm;
}

afterEach(async () => {
  while (orms.length) await orms.pop()?.close(true);
});

runMediaStoreConformance('MikroOrmMediaStore (sqlite)', async () => {
  const orm = await makeOrm();
  return new MikroOrmMediaStore(orm.em);
});

describe('ensureMediaSchema (mikro-orm)', () => {
  it('creates the media table and is idempotent', async () => {
    const orm = await makeOrm();
    expect(await orm.schema.getUpdateSchemaSQL({ safe: true })).toBe('');
    await ensureMediaSchema(orm); // second run is a no-op
  });
});

describe('MikroOrmMediaStore owner reads', () => {
  it('ensureMediaSchema adds the owner index to an existing table', async () => {
    const orm = await makeOrm();
    const connection = orm.em.getConnection();
    await connection.execute('drop index idx_media_owner');
    await ensureMediaSchema(orm);
    const plan = await connection.execute<Array<{ detail: string }>>(
      "explain query plan select * from media where owner_type = 'Post' and owner_id = '1'",
    );
    expect(plan[0]?.detail).toContain('idx_media_owner');
  });

  it('nextOrder reads one row, whatever the size of the collection', async () => {
    const orm = await makeOrm();
    const store = new MikroOrmMediaStore(orm.em);
    for (const order of [4, 9, 2]) {
      await store.save({
        id: `r${order}`,
        ownerType: 'Post',
        ownerId: '1',
        collection: 'gallery',
        name: 'a',
        fileName: 'a.txt',
        mimeType: 'text/plain',
        size: 1,
        disk: 'local',
        path: 'p',
        order,
        customProperties: {},
        conversions: {},
        createdAt: new Date(0),
        updatedAt: new Date(0),
      });
    }
    const execute = vi.spyOn(orm.em.getConnection(), 'execute');
    expect(await store.nextOrder('Post', '1', 'gallery')).toBe(10);
    expect(execute).toHaveBeenCalledTimes(1);
    expect(await execute.mock.results[0]?.value).toHaveLength(1);
  });
});

describe('MikroOrmMediaStore on a table without tenant_id', () => {
  it('works with tenancy off, and enableTenancy fails with the fix until the column exists', async () => {
    const orm = await makeOrm();
    await orm.em.getConnection().execute('drop index idx_media_tenant');
    await orm.em.getConnection().execute('alter table media drop column tenant_id');
    const store = new MikroOrmMediaStore(orm.em);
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
    await store.save({ ...record, tenantId: 'ignored-while-off' });
    expect(await store.find('a')).toMatchObject({ id: 'a' });
    expect(await store.listByOwner('Post', '1')).toHaveLength(1);
    expect(await store.count()).toBe(1);
    expect(await store.aggregate({ groupBy: 'disk' })).toHaveLength(1);
    expect((await store.list()).records).toHaveLength(1);

    await expect(store.enableTenancy()).rejects.toMatchObject({
      name: 'MediaTenancyUnavailableError',
      message: expect.stringContaining('ensureMediaSchema(orm)'),
    });

    await ensureMediaSchema(orm);
    await store.enableTenancy();
    expect((await store.find('a'))?.tenantId).toBeNull();
  });
});
