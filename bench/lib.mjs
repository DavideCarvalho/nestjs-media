// Shared by the benches: loads the built packages of one checkout, and small statistics.

import { existsSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join, resolve } from 'node:path';
import { env } from 'node:process';
import { fileURLToPath, pathToFileURL } from 'node:url';

/** The checkout under test: `BENCH_ROOT`, else this one. Build it first (`pnpm build`). */
export const root = resolve(env.BENCH_ROOT ?? join(dirname(fileURLToPath(import.meta.url)), '..'));

/** A package of the checkout, by directory (`core`, `database-typeorm`), at a dist entry. */
export function pkg(name, entry = 'index') {
  const file = join(root, 'packages', name, 'dist', `${entry}.js`);
  if (!existsSync(file)) throw new Error(`${file} is missing: run \`pnpm build\` in ${root}`);
  return import(pathToFileURL(file).href);
}

/** A dependency as one of the checkout's packages resolves it. */
export function dep(name, from) {
  return createRequire(join(root, 'packages', from, 'package.json'))(name);
}

/** The file {@link dep} loads. */
dep.path = (name, from) =>
  createRequire(join(root, 'packages', from, 'package.json')).resolve(name);

/** `median [min-max]` of `values`. */
export function spread(values, digits = 1) {
  const sorted = [...values].sort((a, b) => a - b);
  const at = (i) => sorted[i].toFixed(digits);
  return `${at(Math.floor(sorted.length / 2))} [${at(0)}-${at(sorted.length - 1)}]`;
}

/** Prints `rows`; `ms` and `cpu ms` are arrays of samples. As JSON for `compare.mjs`. */
export function report(rows) {
  if (env.BENCH_JSON) {
    console.log(JSON.stringify(rows));
    return;
  }
  console.log(root);
  console.table(
    rows.map((row) =>
      Object.fromEntries(
        Object.entries(row).map(([k, v]) => [k, Array.isArray(v) ? spread(v, 2) : v]),
      ),
    ),
  );
}

export function record(id, over = {}) {
  return {
    id,
    ownerType: 'Post',
    ownerId: '1',
    collection: 'gallery',
    name: id,
    fileName: `${id}.png`,
    mimeType: 'image/png',
    size: 1000,
    disk: 's3',
    path: `Post/1/gallery/${id}/${id}.png`,
    order: 0,
    customProperties: {},
    conversions: {},
    createdAt: new Date(1_700_000_000_000),
    updatedAt: new Date(1_700_000_000_000),
    ...over,
  };
}
