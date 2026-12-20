// How Playwright splits the suite: the number of tests in each shard, from `playwright test --list`.
import { execFileSync } from 'node:child_process';

// #region split
/** Tests per shard for `--shard=i/total`, with fullyParallel on (per test) or off (per file). */
export function shardSizes(total: number, fullyParallel: boolean): number[] {
  const sizes: number[] = [];
  for (let i = 1; i <= total; i++) {
    const out = execFileSync('npx', ['playwright', 'test', '--list', `--shard=${i}/${total}`], {
      env: { ...process.env, FULLY_PARALLEL: fullyParallel ? '1' : '0' },
      encoding: 'utf8',
    });
    sizes.push(Number(out.match(/Total: (\d+) tests?/)?.[1] ?? 0));
  }
  return sizes;
}
// #endregion split

if (import.meta.main) {
  for (const total of [2, 4, 8]) {
    for (const fp of [true, false]) {
      console.log(
        `${total} shards, ${fp ? 'per test' : 'per file'}: ${shardSizes(total, fp).join(' ')}`,
      );
    }
  }
}
