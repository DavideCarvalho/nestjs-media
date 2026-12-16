#!/usr/bin/env node
/**
 * Emit ESM + CJS declaration files without the TypeScript compiler API.
 *
 * tsup's `dts` (and `experimentalDts`) needs `typescript.createProgram`, which TypeScript 7 no
 * longer ships unless the separate `@typescript/typescript6` compatibility package is installed.
 * Instead we run the `tsc` CLI with `--emitDeclarationOnly`, then write each declaration twice:
 *
 * - `*.d.ts` for the ESM build, with relative specifiers rewritten to `.js`
 * - `*.d.cts` for the CJS build, with relative specifiers rewritten to `.cjs`
 *
 * Rewriting matters because the package is `"type": "module"`: an extensionless relative import in
 * a declaration is invalid under `node16` module resolution, and a CJS declaration importing a
 * `.js` specifier would resolve to the ESM declaration of the same name.
 *
 * Usage (from a package directory):
 *   node ../../scripts/emit-types.mjs [tsconfig=tsconfig.json] [outDir=dist]
 */
import { execFileSync } from 'node:child_process';
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const repoRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const [tsconfig = 'tsconfig.json', outDirArg = 'dist'] = process.argv.slice(2);
const cwd = process.cwd();
const outDir = resolve(cwd, outDirArg);
const tmpDir = mkdtempSync(join(tmpdir(), 'nestjs-media-dts-'));

function walk(dir) {
  const files = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) files.push(...walk(full));
    else if (entry.name.endsWith('.d.ts')) files.push(full);
  }
  return files;
}

function withExtension(specifier, ext, sourceFile) {
  if (!specifier.startsWith('./') && !specifier.startsWith('../')) return specifier;
  const dir = dirname(sourceFile);
  const stem = specifier.replace(/\.(?:m|c)?(?:tsx?|jsx?)$/, '');
  const base = resolve(dir, stem);
  // Relative imports in declarations point at sibling declarations in the same emitted tree. Check
  // that first, because a module name like `./media.service` contains a dot that looks like an
  // extension.
  if (existsSync(`${base}.d.ts`) || existsSync(join(base, 'index.d.ts'))) return `${stem}${ext}`;
  if (/\.(?:m|c)?(?:tsx?|jsx?)$/.test(specifier)) return `${stem}${ext}`;
  if (existsSync(resolve(dir, specifier))) return specifier;
  if (/\.[a-z0-9]+$/i.test(specifier)) return specifier;
  return `${specifier}${ext}`;
}

function rewriteSpecifiers(text, ext, sourceFile) {
  const fromOrImport = /(\b(?:from|import)\s+)(['"])(\.\.?\/[^'"]+)\2/g;
  const dynamicImport = /(\bimport\s*\(\s*)(['"])(\.\.?\/[^'"]+)\2(\s*\))/g;
  return text
    .replace(
      fromOrImport,
      (_, prefix, quote, spec) =>
        `${prefix}${quote}${withExtension(spec, ext, sourceFile)}${quote}`,
    )
    .replace(
      dynamicImport,
      (_, prefix, quote, spec, suffix) =>
        `${prefix}${quote}${withExtension(spec, ext, sourceFile)}${quote}${suffix}`,
    );
}

try {
  execFileSync(
    join(repoRoot, 'node_modules', '.bin', 'tsc'),
    [
      '-p',
      tsconfig,
      '--declaration',
      '--emitDeclarationOnly',
      '--declarationMap',
      'false',
      '--outDir',
      tmpDir,
    ],
    { cwd, stdio: 'inherit' },
  );

  for (const file of walk(tmpDir)) {
    const text = readFileSync(file, 'utf8');
    const rel = relative(tmpDir, file);
    const esmPath = join(outDir, rel);
    const cjsPath = join(outDir, rel.replace(/\.d\.ts$/, '.d.cts'));
    mkdirSync(dirname(esmPath), { recursive: true });
    writeFileSync(esmPath, rewriteSpecifiers(text, '.js', file));
    writeFileSync(cjsPath, rewriteSpecifiers(text, '.cjs', file));
  }
} finally {
  rmSync(tmpDir, { recursive: true, force: true });
}
