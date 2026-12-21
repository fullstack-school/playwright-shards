# playwright-shards

[![ci](https://github.com/fullstack-school/playwright-shards/actions/workflows/ci.yml/badge.svg)](https://github.com/fullstack-school/playwright-shards/actions/workflows/ci.yml) [![Node 24.7+](https://img.shields.io/badge/node-24.7%2B-2f6f4f)](https://nodejs.org) [![Article](https://img.shields.io/badge/article-fullstack.school-2f6f4f)](https://fullstack.school/playwright-sharding/) [![Open in Codespaces](https://img.shields.io/badge/open_in-Codespaces-24292f?logo=github&logoColor=white)](https://codespaces.new/fullstack-school/playwright-shards)

One Playwright suite of 148 Chromium tests run on GitHub Actions at 1, 2, 4 and 8 shards, split per test and per file, three times each, with the wall time, the billed minutes and where each job's time went.

<!-- run compare -->
```console
$ node src/report.ts
shards  split     workers  browsers  runs  wall  billed  setup  install  slowest  merge
1       per test  1        all          3  4:03   5 min    5 s     51 s    165 s   13 s
1       per test  1        chromium     3  3:42   5 min    9 s     31 s    165 s   11 s
2       per test  1        chromium     3  2:33   6 min   10 s     26 s    102 s   11 s
4       per test  1        chromium     3  1:54   9 min    7 s     25 s     53 s   11 s
8       per test  1        chromium     3  1:41  14 min    9 s     32 s     34 s   11 s
1       per test  4        chromium     3  1:29   3 min    5 s     22 s     44 s   11 s
4       per test  4        chromium     3  1:15   5 min    6 s     21 s     17 s   10 s
1       per file  1        chromium     3  3:50   5 min   10 s     32 s    163 s   14 s
2       per file  1        chromium     3  2:41   6 min    7 s     23 s    112 s   17 s
4       per file  1        chromium     3  2:33   9 min   10 s     27 s     88 s   13 s
8       per file  1        chromium     3  1:39  12 min    7 s     24 s     50 s   11 s
```

Each row is the median of 3 runs: wall time from the run starting to the merged report, billed minutes by GitHub's rule (every job rounded up to a whole minute, the merge job included), and per shard the setup to `npm ci` done, the browser install, the slowest shard's test step and the merge job.

## What it shows

Measured on 20 December 2026 on GitHub-hosted `ubuntu-24.04` runners (4 vCPU in a public repo, image 20261129.29.1), Playwright 1.66.1, Node 24.22.3. The article is [Playwright sharding on GitHub Actions: how many shards pay off?](https://fullstack.school/playwright-sharding/).

- Four shards took the run from 3:42 to 1:54, 1.9 times faster. Playwright's sharding guide says four shards finish "four times faster"; each shard repeats about 40 seconds of checkout, `npm ci` and the browser install, and the merge job adds about 14.
- Billed minutes went 5, 6, 9, 14 from 1 to 8 shards. The step from 4 to 8 saved 13 seconds of wall time and added 5 minutes.
- Split per file (no `fullyParallel`), 4 shards got 66, 14, 42 and 26 tests, and the run waited on the 66: 2:33 instead of 1:54. At 8 shards one shard got no tests at all and still billed a minute.
- One job with `--workers=4` instead of the CI default of 1 finished in 1:29 for 3 billed minutes, faster than 8 shards.

## Run it

Needs Node 24. `npm test` checks the timing math, the shard split and the recorded runs in `results/runs.json`; it needs no browser.

<!-- run -->
```console
$ npm install
…
$ npm test
…
ℹ pass 13
ℹ fail 0
…
```

To run the suite itself: `npx playwright install chromium` and `npx playwright test`. To see how Playwright splits it: `node src/split.ts`.

To measure again on your own fork, push a commit to one branch per setting (`scripts/measure.sh 1` pushes all eight), wait for the `measure` runs, then `node src/fetch-runs.ts <owner/repo>` and `node src/report.ts`. The branch name sets the run: `measure/s4-fp1-chromium-r1` is 4 shards, split per test, Chromium only, rep 1; `-fp0` splits per file, `-w4` runs 4 workers, `-all` installs every browser.

## Use it in your project

The shard jobs, from [`.github/workflows/playwright.yml`](.github/workflows/playwright.yml). Each shard installs only the browser the suite uses and uploads its blob report:

<!-- include: .github/workflows/playwright.yml#shards -->
```yaml
test:
  runs-on: ubuntu-24.04
  timeout-minutes: 20
  strategy:
    fail-fast: false
    matrix:
      shardIndex: [1, 2, 3, 4]
      shardTotal: [4]
  steps:
    - uses: actions/checkout@v7
    - uses: actions/setup-node@v7
      with:
        node-version-file: .nvmrc
    - name: Install dependencies
      run: npm ci
    - name: Install Playwright browsers
      run: npx playwright install --with-deps chromium
    - name: Run Playwright tests
      run: npx playwright test --shard=${{ matrix.shardIndex }}/${{ matrix.shardTotal }}
    - name: Upload blob report
      if: ${{ !cancelled() }}
      uses: actions/upload-artifact@v7
      with:
        name: blob-report-${{ matrix.shardIndex }}
        path: blob-report
        retention-days: 1
```

The `merge-reports` job in the same file downloads every `blob-report-*` artifact and runs `npx playwright merge-reports --reporter html`. The config is the one create-playwright writes, with `fullyParallel` behind a variable for the comparison: [`playwright.config.ts`](playwright.config.ts).

## How it works

| File | What it does |
|---|---|
| [`src/server.ts`](src/server.ts) | A small store: HTML pages that load from a JSON API, each answer delayed 600 ms (`APP_DELAY_MS`) |
| [`e2e/`](e2e) | 148 tests in 12 files of uneven size, from 2 tests to 40 |
| [`.github/workflows/playwright.yml`](.github/workflows/playwright.yml) | The sharded workflow to copy: 4 shards and a merge job |
| [`.github/workflows/measure.yml`](.github/workflows/measure.yml) | The same jobs, set by the branch name: shard count, split, workers, browsers |
| [`src/fetch-runs.ts`](src/fetch-runs.ts) | Reads every green `measure` run's jobs and steps from the Actions API into `results/runs.json` |
| [`src/timings.ts`](src/timings.ts) | Wall time, billed minutes and each job's phases; the medians per setting |
| [`src/split.ts`](src/split.ts) | Tests per shard, from `playwright test --list --shard` |

## What the tests prove

- Billed minutes round each job up on its own: two 61-second jobs bill 4 minutes.
- With `fullyParallel`, 8 shards get 18 or 19 of the 148 tests each; split per file they get 0 to 40.
- In the recorded runs, 4 shards are between 1.7 and 2.3 times faster than 1, each doubling saves less than the one before, and the step from 4 to 8 saves less than one shard's setup.
- One shard with 4 workers is faster than 8 shards with 1, at under a third of the billed minutes.

## Limits

The timings are from a public repo's 4-vCPU runners, where the minutes are free; a private repo's standard runner has 2 vCPUs and wasn't measured, so its times, and how well 4 workers do on it, may differ. `npm ci` here installs 9 packages in about 2 seconds: a real app's install is longer, which makes every extra shard cost more. The suite waits on a server delay rather than real work, so its tests are I/O-bound like most end-to-end suites, but a CPU-heavy suite will gain less from extra workers.

MIT licence. Questions and corrections: [open an issue](https://github.com/fullstack-school/playwright-shards/issues).
