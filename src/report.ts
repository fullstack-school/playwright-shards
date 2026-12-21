// node src/report.ts: the table of medians from results/runs.json (written by src/fetch-runs.ts).
import fs from 'node:fs';
import { type Run, summarize } from './timings.ts';

const runs: Run[] = JSON.parse(fs.readFileSync('results/runs.json', 'utf8'));
const clock = (s: number) => {
  const r = Math.round(s);
  return `${Math.floor(r / 60)}:${String(r % 60).padStart(2, '0')}`;
};

const head = [
  'shards',
  'split',
  'workers',
  'browsers',
  'runs',
  'wall',
  'billed',
  'setup',
  'install',
  'slowest',
  'merge',
];
const rows = summarize(runs).map((r) => [
  String(r.shards),
  r.fullyParallel ? 'per test' : 'per file',
  String(r.workers),
  r.install,
  String(r.runs),
  clock(r.wall),
  `${r.billed} min`,
  `${Math.round(r.setupPerShard)} s`,
  `${Math.round(r.browsersPerShard)} s`,
  `${Math.round(r.slowestShardTests)} s`,
  `${Math.round(r.merge)} s`,
]);
const widths = head.map((h, i) => Math.max(h.length, ...rows.map((r) => r[i].length)));
for (const row of [head, ...rows]) {
  console.log(row.map((c, i) => (i < 4 ? c.padEnd(widths[i]) : c.padStart(widths[i]))).join('  '));
}
