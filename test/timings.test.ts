import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  billedMinutes,
  type Job,
  parseTitle,
  phases,
  type Run,
  summarize,
  wallSeconds,
} from '../src/timings.ts';

const t = (s: number) => new Date(Date.UTC(2026, 11, 21, 0, 0, s)).toISOString();
const step = (name: string, a: number, b: number) => ({
  name,
  started_at: t(a),
  completed_at: t(b),
});
const testJob = (name: string, start: number, tests: number): Job => ({
  name,
  created_at: t(0),
  started_at: t(start),
  completed_at: t(start + 60 + tests + 5),
  conclusion: 'success',
  steps: [
    step('Set up job', start, start + 2),
    step('Install dependencies', start + 5, start + 15),
    step('Install Playwright browsers', start + 15, start + 60),
    step('Run Playwright tests', start + 60, start + 60 + tests),
    step('Upload blob report', start + 60 + tests, start + 62 + tests),
  ],
});

test('billed minutes round each job up on its own', () => {
  // Two 61-second jobs are 2 minutes of work and 4 billed minutes.
  const job = (s: number): Job => ({
    ...testJob('test (1)', 0, 0),
    started_at: t(s),
    completed_at: t(s + 61),
  });
  assert.equal(billedMinutes([job(0), job(0)]), 4);
  assert.equal(billedMinutes([job(0)]), 2);
});

test('wall time runs from the run start to the last job end, queueing included', () => {
  const run: Run = {
    id: 1,
    title: '',
    run_started_at: t(0),
    html_url: '',
    jobs: [testJob('test (1)', 10, 100)],
  };
  assert.equal(wallSeconds(run), 10 + 60 + 100 + 5);
});

test('a test job splits into queue, setup, browsers, tests and the rest', () => {
  assert.deepEqual(phases(testJob('test (1)', 4, 90)), {
    queue: 4,
    setup: 15,
    browsers: 45,
    tests: 90,
    after: 5,
  });
});

test('the run title carries the configuration', () => {
  assert.deepEqual(parseTitle('measure measure/s8-fp0-chromium-r3'), {
    shards: 8,
    fullyParallel: false,
    workers: 1,
    install: 'chromium',
    rep: 3,
  });
  assert.equal(parseTitle('measure measure/s1-fp1-w4-chromium-r2')?.workers, 4);
  assert.equal(parseTitle('playwright'), null);
});

test('summaries take the median of the runs of each configuration', () => {
  const run = (id: number, tests: number): Run => ({
    id,
    title: 'measure measure/s2-fp1-chromium-r1',
    run_started_at: t(0),
    html_url: '',
    jobs: [testJob('test (1)', 5, tests), testJob('test (2)', 5, tests / 2)],
  });
  const [row] = summarize([run(1, 100), run(2, 200), run(3, 300)]);
  assert.equal(row.runs, 3);
  assert.equal(row.slowestShardTests, 200);
  assert.equal(row.fastestShardTests, 100);
  assert.equal(row.setupPerShard, 15);
});
