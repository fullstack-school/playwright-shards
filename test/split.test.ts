import assert from 'node:assert/strict';
import { test } from 'node:test';
import { shardSizes } from '../src/split.ts';

const sum = (xs: number[]) => xs.reduce((a, b) => a + b, 0);

test('with fullyParallel, 8 shards get 18 or 19 of the 148 tests each', () => {
  const sizes = shardSizes(8, true);
  assert.equal(sum(sizes), 148);
  assert.ok(Math.max(...sizes) - Math.min(...sizes) <= 1, sizes.join(' '));
});

test('split per file, 8 shards range from 0 to 40 tests: one shard runs nothing', () => {
  const sizes = shardSizes(8, false);
  assert.equal(sum(sizes), 148);
  assert.equal(Math.max(...sizes), 40);
  assert.equal(Math.min(...sizes), 0);
});

test('split per file, 4 shards are uneven too: 66 tests on the biggest, 14 on the smallest', () => {
  assert.deepEqual(shardSizes(4, false), [66, 14, 42, 26]);
});
