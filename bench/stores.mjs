// SQL behind each `MediaStore` operation: statements sent, rows returned, and pages Postgres touched.
// Usage: PG_URL=postgres://user:pw@host:port/db [BENCH_ROOT=/other/checkout] node bench/stores.mjs
// Use a throwaway server: every adapter gets a new database, and none is removed afterwards.

import { randomBytes } from 'node:crypto';
import { env } from 'node:process';
import { dep, pkg, record, report } from './lib.mjs';

if (!env.PG_URL) throw new Error('PG_URL is required (a throwaway Postgres server)');
const ROWS = 100_000;
const BIG = 2_000; // records in the one large collection

const pg = dep('pg', 'database-typeorm');
const server = new pg.Pool({ connectionString: env.PG_URL, max: 1 });

// Counted at the driver: TypeORM and Drizzle both end in `pg.Client#query`.
let log = [];
let counting = false;
const watched = new WeakSet();
function watch(module) {
  const prototype = module.Client.prototype;
  if (watched.has(prototype)) return;
  watched.add(prototype);
  const query = prototype.query;
  prototype.query = function (...args) {
    const text = typeof args[0] === 'string' ? args[0] : args[0]?.text;
    const out = query.apply(this, args);
    if (counting && text) {
      const values = args[0]?.values ?? (Array.isArray(args[1]) ? args[1] : []);
      log.push({ text, values });
    }
    return out;
  };
}

/** Buffers and rows of the logged SELECTs, from EXPLAIN ANALYZE. */
async function explain(admin, entries) {
  let pages = 0;
  let rows = 0;
  for (const { text, values } of entries) {
    if (!/^\s*select/i.test(text)) continue;
    const result = await admin.query({
      text: `explain (analyze, buffers, format json) ${text}`,
      // MikroORM logs its values inlined.
      values: text.includes('$1') ? values : [],
    });
    const plan = result.rows[0]['QUERY PLAN'][0].Plan;
    pages += plan['Shared Hit Blocks'] + plan['Shared Read Blocks'];
    rows += plan['Actual Rows'];
  }
  return { pages, rows };
}

/** 100k rows: one collection of 2,000, the rest ten per owner, one second apart. */
async function seed(admin, naming, textDates) {
  const c = (snake, camel) => (naming === 'camel' ? `"${camel}"` : snake);
  const at = `timestamptz '2025-01-01 00:00:00Z' + (i || ' seconds')::interval`;
  const stamp = textDates
    ? `to_char((${at}) at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"')`
    : at;
  await admin.query(`insert into media (id, ${c('owner_type', 'ownerType')},
      ${c('owner_id', 'ownerId')}, collection, name, ${c('file_name', 'fileName')},
      ${c('mime_type', 'mimeType')}, size, disk, path, position,
      ${c('custom_properties', 'customProperties')}, conversions,
      ${c('created_at', 'createdAt')}, ${c('updated_at', 'updatedAt')})
    select 'r' || lpad(i::text, 8, '0'), 'Post',
      case when i <= ${BIG} then 'big' else (i / 10)::text end, 'gallery', 'n' || i, i || '.png',
      'image/png', 1000, 's3', 'p/' || i, i % ${BIG}, '{}', '{}', ${stamp}, ${stamp}
    from generate_series(1, ${ROWS}) i`);
  await admin.query('vacuum analyze media');
}

/** The TypeORM table as a release before `idx_media_owner` left it. */
const OLD_TYPEORM_TABLE = `create table media (id varchar primary key, "ownerType" varchar not null,
  "ownerId" varchar not null, collection varchar not null, name varchar not null,
  "fileName" varchar not null, "mimeType" varchar not null, size int not null,
  disk varchar not null, path varchar not null, position int not null,
  "customProperties" text not null, conversions text not null, "createdAt" varchar not null,
  "updatedAt" varchar not null, tenant_id varchar);
  create index idx_media_list on media (collection, "createdAt", id);
  create index idx_media_created_at on media ("createdAt")`;

const typeorm = (old) => async (url, admin) => {
  watch(pg);
  const { TypeOrmMediaStore, MediaEntity } = await pkg('database-typeorm');
  const { DataSource } = dep('typeorm', 'database-typeorm');
  if (old) await admin.query(OLD_TYPEORM_TABLE);
  const source = new DataSource({ type: 'postgres', url, entities: [MediaEntity] });
  await source.initialize();
  const store = new TypeOrmMediaStore(source);
  await store.find('boot'); // runs auto-schema
  await seed(admin, 'camel', true);
  return { store, close: () => source.destroy() };
};

const adapters = {
  typeorm: typeorm(false),
  'typeorm, table older than the index': typeorm(true),
  async 'mikro-orm'(url, admin) {
    const { MikroOrmMediaStore, MediaEntity, ensureMediaSchema } = await pkg('database-mikro-orm');
    const { MikroORM } = dep('@mikro-orm/postgresql', 'database-mikro-orm');
    const orm = await MikroORM.init({
      clientUrl: url,
      entities: [MediaEntity],
      allowGlobalContext: true,
      // Not on `pg.Client#query`: counted through MikroORM's query logger.
      debug: ['query'],
      loggerFactory: () => ({
        log() {},
        warn() {},
        error() {},
        setDebugMode() {},
        isEnabled: () => true,
        logQuery({ query, params, took }) {
          // Logged once before it runs and once after.
          if (took === undefined) return;
          let n = 0;
          const text = query.replace(/\?/g, () => `$${++n}`);
          if (counting) log.push({ text, values: params ?? [] });
        },
      }),
    });
    await ensureMediaSchema(orm);
    await seed(admin, 'snake', false);
    return { store: new MikroOrmMediaStore(orm.em), close: () => orm.close(true) };
  },
  async 'drizzle-pg'(url, admin) {
    const { DrizzlePgMediaStore, createMediaPgTables } = await pkg('database-drizzle', 'pg/index');
    const driver = dep('pg', 'database-drizzle');
    watch(driver);
    const { drizzle } = dep('drizzle-orm/node-postgres', 'database-drizzle');
    const pool = new driver.Pool({ connectionString: url, max: 1 });
    const db = drizzle(pool);
    await createMediaPgTables(db);
    await seed(admin, 'snake', false);
    return { store: new DrizzlePgMediaStore(db), close: () => pool.end() };
  },
};

const after90k = new Date(Date.UTC(2025, 0, 1) + 90_000_000).toISOString();
const cursor = Buffer.from(`${after90k}|r00090000`).toString('base64');
let n = 0;
const operations = {
  'save, new record': (s) => s.save(record(`new-${++n}`, { ownerId: 'fresh' })),
  'save, existing record': (s) => s.save(record('new-1', { ownerId: 'fresh', size: ++n })),
  'nextOrder, 10 in collection': (s) => s.nextOrder('Post', '5000', 'gallery'),
  'nextOrder, 2,000 in collection': (s) => s.nextOrder('Post', 'big', 'gallery'),
  'listByOwner, 10 records': (s) => s.listByOwner('Post', '5000', 'gallery'),
  'list, page after 90,000 rows': (s) => s.list({}, { cursor }),
};

const table = [];
for (const [adapter, open] of Object.entries(adapters)) {
  const name = `bench_${randomBytes(5).toString('hex')}`;
  await server.query(`create database ${name}`);
  const url = new URL(env.PG_URL);
  url.pathname = `/${name}`;
  const admin = new pg.Pool({ connectionString: url.href, max: 1 });
  const { store, close } = await open(url.href, admin);
  for (const [operation, run] of Object.entries(operations)) {
    await run(store);
    log = [];
    counting = true;
    await run(store);
    counting = false;
    const statements = log.length;
    const { pages, rows } = await explain(admin, log);
    const times = [];
    for (let i = 0; i < 30; i += 1) {
      const start = performance.now();
      await run(store);
      times.push(performance.now() - start);
    }
    table.push({ adapter, operation, statements, rows, pages, ms: times });
  }
  await close();
  await admin.end();
}
await server.end();
report(table);
