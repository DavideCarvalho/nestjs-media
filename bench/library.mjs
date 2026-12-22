// `MediaLibrary`, attachments, serving and folder copies against a counting fake S3.
// The disk is the real `S3Disk`; only its `fetch` is fake: it stores objects in memory, counts the
// requests, and answers after S3_MS milliseconds (default 20). Images go through the real sharp.
// Usage: [BENCH_ROOT=/other/checkout] node bench/library.mjs
// ONLY=<text> runs the operations whose name contains it.

import { randomBytes } from 'node:crypto';
import { env } from 'node:process';
import { dep, pkg, report } from './lib.mjs';

const S3_MS = Number(env.S3_MS ?? 20);
const ROUNDS = Number(env.ROUNDS ?? 5);
dep('reflect-metadata', 'nestjs');
const { MediaLibrary, AttachmentManager } = await pkg('core');
const { InMemoryMediaStore, storageOf } = await pkg('testing');
const { SharpImageProcessor } = await pkg('image-sharp');
const { MediaService } = await pkg('nestjs');
const { MediaConsoleService } = await pkg('dashboard', 'server/index');
const { S3Disk } = dep('@nestjs/storage', 'nestjs');
const sharp = dep('sharp', 'image-sharp');

const requests = {};
const objects = new Map();
async function s3(input, init = {}) {
  const url = new URL(input);
  const method = init.method ?? 'GET';
  const headers = new Headers(init.headers);
  const source = headers.get('x-amz-copy-source');
  const listing = method === 'GET' && url.searchParams.has('list-type');
  const name = listing ? 'LIST' : source ? 'COPY' : method;
  requests[name] = (requests[name] ?? 0) + 1;
  const body = init.body ? Buffer.from(await new Response(init.body).arrayBuffer()) : undefined;
  await new Promise((done) => setTimeout(done, S3_MS));
  const key = decodeURIComponent(url.pathname);
  const common = { etag: '"e"', 'last-modified': 'Wed, 01 Jan 2025 00:00:00 GMT' };
  if (listing) {
    const prefix = url.searchParams.get('prefix') ?? '';
    const keys = [...objects.keys()].map((k) => k.replace('/bench/', ''));
    const contents = keys
      .filter((k) => k.startsWith(prefix))
      .map(
        (k) =>
          `<Contents><Key>${k}</Key><Size>1</Size><ETag>e</ETag><LastModified>2025-01-01T00:00:00Z</LastModified></Contents>`,
      );
    return new Response(
      `<?xml version="1.0"?><ListBucketResult><IsTruncated>false</IsTruncated>${contents.join('')}</ListBucketResult>`,
    );
  }
  if (source) {
    objects.set(key, objects.get(`/${decodeURIComponent(source).replace(/^\//, '')}`));
    return new Response(
      '<?xml version="1.0"?><CopyObjectResult><ETag>"e"</ETag><LastModified>2025-01-01T00:00:00Z</LastModified></CopyObjectResult>',
    );
  }
  if (method === 'PUT') {
    objects.set(key, body ?? Buffer.alloc(0));
    return new Response(null, { headers: common });
  }
  const stored = objects.get(key);
  if (!stored) return new Response(method === 'HEAD' ? null : '<Error/>', { status: 404 });
  const sized = { ...common, 'content-length': String(stored.length) };
  return new Response(method === 'HEAD' ? null : stored, { headers: sized });
}

const disk = new S3Disk({
  bucket: 'bench',
  region: 'us-east-1',
  endpoint: 'http://127.0.0.1:1',
  forcePathStyle: true,
  credentials: { accessKeyId: 'k', secretAccessKey: 's' },
  fetch: s3,
});
const storage = storageOf({ s3: disk }, 's3');

const store = new InMemoryMediaStore();
const storeCalls = {};
for (const method of ['find', 'save', 'delete', 'nextOrder', 'listByOwner']) {
  const real = store[method].bind(store);
  store[method] = (...args) => {
    storeCalls[method] = (storeCalls[method] ?? 0) + 1;
    return real(...args);
  };
}

const presets = [
  { name: 'thumb', width: 200 },
  { name: 'card', width: 640 },
  { name: 'og', width: 1200, height: 630 },
  { name: 'hero', width: 1600, format: 'jpeg' },
];
const imageProcessor = new SharpImageProcessor();
const library = new MediaLibrary({
  storage,
  store,
  imageProcessor,
  collections: [
    { name: 'gallery', conversions: presets.map((p) => ({ ...p, eager: true })) },
    { name: 'avatar', single: true },
  ],
});
const attachments = new AttachmentManager({ storage, imageProcessor });
const service = new MediaService(storage, library, null, attachments, null, null);
const consoleService = new MediaConsoleService(storage, store, null, true);

const noise = randomBytes(400 * 300 * 3);
const image = await sharp(noise, { raw: { width: 400, height: 300, channels: 3 } })
  .resize(2400, 1800)
  .jpeg()
  .toBuffer();
const input = (over) => ({
  ownerType: 'Post',
  ownerId: '1',
  collection: 'gallery',
  fileName: 'photo.jpg',
  mimeType: 'image/jpeg',
  contents: image,
  ...over,
});

const served = await library.attach(input({ ownerId: 'served' }));
await library.attach(input({ ownerId: 'user', collection: 'avatar' }));
for (let i = 0; i < 40; i += 1) await disk.put(`src/${i}.txt`, 'x');

let folder = 0;
const operations = {
  'attach, 4 eager conversions': () => library.attach(input()),
  '8 attaches at once, 4 eager conversions each': () =>
    Promise.all(Array.from({ length: 8 }, () => library.attach(input()))),
  'createFromFile, Buffer, 4 variants': () =>
    attachments.createFromFile(
      { fileName: 'a.jpg', mimeType: 'image/jpeg', contents: image },
      { variants: presets },
    ),
  'attach replacing a single-file collection': () =>
    library.attach(input({ ownerId: 'user', collection: 'avatar' })),
  'MediaService.url': () => service.url(served.id),
  'MediaService.url, existing conversion': () => service.url(served.id, 'thumb'),
  'console: copy a folder of 40 files': () => {
    folder += 1;
    return consoleService.copyFolder('s3', 'src', 's3', `copy-${folder}`);
  },
};

const list = (counts) =>
  Object.entries(counts)
    .map(([name, count]) => `${count} ${name}`)
    .join(', ') || '0';
const clear = (counts) => {
  for (const key of Object.keys(counts)) delete counts[key];
};

const table = [];
for (const [operation, run] of Object.entries(operations)) {
  if (env.ONLY && !operation.includes(env.ONLY)) continue;
  await run();
  clear(requests);
  clear(storeCalls);
  await run();
  const row = { operation, 's3 requests': list(requests), 'store calls': list(storeCalls) };
  const times = [];
  const cpu = [];
  for (let i = 0; i < ROUNDS; i += 1) {
    const used = process.cpuUsage();
    const start = performance.now();
    await run();
    times.push(performance.now() - start);
    const { user, system } = process.cpuUsage(used);
    cpu.push((user + system) / 1000);
  }
  table.push({
    ...row,
    ms: times,
    'cpu ms': cpu,
  });
}

if (!env.ONLY) {
  // Bytes a part upload holds besides the caller's own chunk when its request goes out.
  const { s3Multipart } = await pkg('disk-s3');
  const chunk = Buffer.alloc(16 * 1024 * 1024);
  let extra = 0;
  const before = process.memoryUsage().arrayBuffers;
  const driver = s3Multipart({
    bucket: 'bench',
    credentials: { accessKeyId: 'k', secretAccessKey: 's' },
    fetch: async () => {
      extra = process.memoryUsage().arrayBuffers - before;
      return new Response(null, { headers: { etag: '"e"' } });
    },
  });
  await driver.uploadPart('big.bin', 'u', 1, chunk);
  table.push({
    operation: 'multipart: one 16 MiB part',
    's3 requests': `1 PUT, ${Math.round(extra / 1024 / 1024)} MiB copied`,
    'store calls': '0',
  });
}
report(table);
