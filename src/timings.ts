// Wall time, billed minutes and where each job's time goes, from GitHub's Actions API (runs and jobs).
export type Step = { name: string; started_at: string | null; completed_at: string | null };
export type Job = {
  name: string;
  created_at: string;
  started_at: string;
  completed_at: string;
  conclusion: string | null;
  steps: Step[];
};
export type Run = {
  id: number;
  title: string;
  run_started_at: string;
  html_url: string;
  jobs: Job[];
};

const ms = (t: string) => Date.parse(t);
const secs = (from: string, to: string) => (ms(to) - ms(from)) / 1000;

// #region billed
/** GitHub rounds the minutes each job uses up to the next whole minute, job by job. */
export function billedMinutes(jobs: Job[]): number {
  return jobs.reduce((sum, j) => sum + Math.ceil(secs(j.started_at, j.completed_at) / 60), 0);
}
// #endregion billed

/** From the run starting to the last job finishing: what you wait for, queueing included. */
export function wallSeconds(run: Run): number {
  const end = Math.max(...run.jobs.map((j) => ms(j.completed_at)));
  return (end - ms(run.run_started_at)) / 1000;
}

export type Phases = {
  queue: number;
  setup: number;
  browsers: number;
  tests: number;
  after: number;
};

/** A test job's time in five parts: waiting for a runner, setup (to npm ci done), the browser install, the tests, the rest. */
export function phases(job: Job): Phases {
  const step = (name: string) => {
    const s = job.steps.find((x) => x.name === name);
    if (!s?.started_at || !s.completed_at) throw new Error(`${job.name}: no step "${name}"`);
    return s;
  };
  const deps = step('Install dependencies');
  const browsers = step('Install Playwright browsers');
  const tests = step('Run Playwright tests');
  return {
    queue: secs(job.created_at, job.started_at),
    setup: secs(job.started_at, deps.completed_at as string),
    browsers: secs(browsers.started_at as string, browsers.completed_at as string),
    tests: secs(tests.started_at as string, tests.completed_at as string),
    after: secs(tests.completed_at as string, job.completed_at),
  };
}

export function median(xs: number[]): number {
  const s = [...xs].sort((a, b) => a - b);
  const m = Math.floor(s.length / 2);
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
}

export type Config = {
  shards: number;
  fullyParallel: boolean;
  workers: number;
  install: string;
  rep: number;
};

export function parseTitle(title: string): Config | null {
  const m = title.match(/measure\/s(\d+)-fp([01])(?:-w(\d+))?-(\w+)-r(\d+)$/);
  if (!m) return null;
  return {
    shards: Number(m[1]),
    fullyParallel: m[2] === '1',
    workers: Number(m[3] ?? 1),
    install: m[4],
    rep: Number(m[5]),
  };
}

export type Summary = {
  shards: number;
  fullyParallel: boolean;
  workers: number;
  install: string;
  runs: number;
  wall: number;
  billed: number;
  setupPerShard: number;
  browsersPerShard: number;
  slowestShardTests: number;
  fastestShardTests: number;
  merge: number;
};

// #region summarize
/** One row per configuration: the median over its runs of each number. */
export function summarize(runs: Run[]): Summary[] {
  const groups = new Map<string, { config: Config; runs: Run[] }>();
  for (const run of runs) {
    const config = parseTitle(run.title);
    if (!config || config.rep === 0) continue; // rep 0 is a trial run
    const key = `${config.shards}/${config.fullyParallel}/${config.workers}/${config.install}`;
    const group = groups.get(key) ?? { config, runs: [] };
    group.runs.push(run);
    groups.set(key, group);
  }
  return [...groups.values()]
    .map(({ config, runs }) => {
      const per = runs.map((run) => {
        const tests = run.jobs.filter((j) => j.name.startsWith('test')).map(phases);
        const merge = run.jobs.find((j) => j.name === 'merge-reports');
        return {
          wall: wallSeconds(run),
          billed: billedMinutes(run.jobs),
          setup: median(tests.map((p) => p.setup)),
          browsers: median(tests.map((p) => p.browsers)),
          slowest: Math.max(...tests.map((p) => p.tests)),
          fastest: Math.min(...tests.map((p) => p.tests)),
          merge: merge ? secs(merge.started_at, merge.completed_at) : 0,
        };
      });
      const med = (k: keyof (typeof per)[number]) => median(per.map((p) => p[k]));
      return {
        shards: config.shards,
        fullyParallel: config.fullyParallel,
        workers: config.workers,
        install: config.install,
        runs: runs.length,
        wall: med('wall'),
        billed: med('billed'),
        setupPerShard: med('setup'),
        browsersPerShard: med('browsers'),
        slowestShardTests: med('slowest'),
        fastestShardTests: med('fastest'),
        merge: med('merge'),
      };
    })
    .sort(
      (a, b) =>
        a.install.localeCompare(b.install) ||
        Number(b.fullyParallel) - Number(a.fullyParallel) ||
        a.workers - b.workers ||
        a.shards - b.shards,
    );
}
// #endregion summarize
