// Runs one bench against two checkouts, alternating which goes first, and prints a Markdown table.
// Usage: node bench/compare.mjs /path/to/baseline library.mjs   (ROUNDS_COMPARE=5)
// Counts must be the same in every round; times are `median [min-max]` over the rounds' medians.
import { execFileSync } from 'node:child_process';
import { dirname, join, resolve } from 'node:path';
import { argv, env, execPath } from 'node:process';
import { fileURLToPath } from 'node:url';
import { spread } from './lib.mjs';

const here = dirname(fileURLToPath(import.meta.url));
const [, , baseline, script] = argv;
if (!baseline || !script) throw new Error('usage: compare.mjs <baseline checkout> <script>');
const roots = { baseline: resolve(baseline), branch: join(here, '..') };
const rounds = Number(env.ROUNDS_COMPARE ?? 5);

const median = (values) => [...values].sort((a, b) => a - b)[Math.floor(values.length / 2)];
const runs = { baseline: [], branch: [] };
for (let round = 0; round < rounds; round += 1) {
  const order = round % 2 === 0 ? ['baseline', 'branch'] : ['branch', 'baseline'];
  for (const side of order) {
    const out = execFileSync(execPath, [join(here, script)], {
      env: { ...env, BENCH_ROOT: roots[side], BENCH_JSON: '1' },
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'inherit'],
    });
    runs[side].push(JSON.parse(out.trim().split('\n').at(-1)));
  }
}

const cell = (side, index, column) => {
  const values = runs[side].map((rows) => rows[index][column]);
  if (Array.isArray(values[0])) return spread(values.map(median), 2);
  const distinct = [...new Set(values.map(String))];
  return distinct.join(' / ');
};
const [first] = runs.branch;
const columns = Object.keys(first[0]);
const labels = columns.filter((c) => c === 'adapter' || c === 'operation');
const measures = columns.filter((c) => !labels.includes(c));
const header = [...labels, ...measures.flatMap((m) => [`${m}, before`, `${m}, after`])];
console.log(`| ${header.join(' | ')} |\n|${header.map(() => '---').join('|')}|`);
for (const [index, row] of first.entries()) {
  const cells = [
    ...labels.map((l) => row[l]),
    ...measures.flatMap((m) =>
      row[m] === undefined ? ['', ''] : [cell('baseline', index, m), cell('branch', index, m)],
    ),
  ];
  console.log(`| ${cells.join(' | ')} |`);
}
