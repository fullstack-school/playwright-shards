// node src/report.ts: the table of medians from results/runs.json (written by src/fetch-runs.ts).
import fs from 'node:fs';
import { type Run, summarize } from './timings.ts';

const runs: Run[] = JSON.parse(fs.readFileSync('results/runs.json', 'utf8'));
const pad = (s: string | number, n: number) => String(s).padStart(n);
const min = (s: number) => `${Math.floor(s / 60)}:${String(Math.round(s % 60)).padStart(2, '0')}`;

console.log(
  'shards  split      install   runs  wall   billed  setup  browsers  tests (slowest)  merge',
);
for (const r of summarize(runs)) {
  console.log(
    [
      pad(r.shards, 6),
      `  ${(r.fullyParallel ? 'per test' : 'per file').padEnd(9)}`,
      pad(r.workers, 7),
      `  ${r.install.padEnd(8)}`,
      pad(r.runs, 4),
      pad(min(r.wall), 6),
      pad(`${r.billed} min`, 7),
      pad(`${Math.round(r.setupPerShard)} s`, 6),
      pad(`${Math.round(r.browsersPerShard)} s`, 9),
      pad(`${Math.round(r.slowestShardTests)} s`, 16),
      pad(r.merge ? `${Math.round(r.merge)} s` : '-', 6),
    ].join(' '),
  );
}
