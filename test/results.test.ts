// The recorded runs (results/runs.json, from src/fetch-runs.ts) say what the README and the article say.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { test } from 'node:test';
import { type Run, summarize } from '../src/timings.ts';

const rows = summarize(JSON.parse(fs.readFileSync('results/runs.json', 'utf8')) as Run[]);
const row = (shards: number, fullyParallel = true, workers = 1, install = 'chromium') => {
  const r = rows.find(
    (x) =>
      x.shards === shards &&
      x.fullyParallel === fullyParallel &&
      x.workers === workers &&
      x.install === install,
  );
  assert.ok(r, `no runs for ${shards} shards`);
  assert.equal(r.runs, 3);
  return r;
};

test('4 shards are about twice as fast as 1, not four times', () => {
  const speedup = row(1).wall / row(4).wall;
  assert.ok(speedup > 1.7 && speedup < 2.3, speedup.toFixed(2));
});

test('each doubling saves less and bills more: 5, 6, 9, then 14 minutes', () => {
  assert.deepEqual(
    [1, 2, 4, 8].map((s) => row(s).billed),
    [5, 6, 9, 14],
  );
  const saved = (a: number, b: number) => row(a).wall - row(b).wall;
  assert.ok(saved(1, 2) > saved(2, 4) && saved(2, 4) > saved(4, 8));
  assert.ok(saved(4, 8) < row(8).setupPerShard + row(8).browsersPerShard);
});

test('split per file, 4 shards wait on the biggest shard', () => {
  assert.ok(row(4, false).wall > row(4).wall + 20);
  assert.ok(row(4, false).slowestShardTests > row(4).slowestShardTests * 1.5);
});

test('one job with 4 workers beats 8 shards of 1 worker, on time and on minutes', () => {
  assert.ok(row(1, true, 4).wall < row(8).wall);
  assert.ok(row(1, true, 4).billed < row(8).billed / 3);
});

test('installing every browser adds time to every shard', () => {
  assert.ok(row(1, true, 1, 'all').browsersPerShard > row(1).browsersPerShard + 10);
});
