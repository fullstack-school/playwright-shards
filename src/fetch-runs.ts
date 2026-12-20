// node src/fetch-runs.ts [owner/repo]: reads every green run of measure.yml from GitHub's Actions API and
// writes results/runs.json (each run's title and its jobs' timestamps and steps). GITHUB_TOKEN, if set, only
// raises the rate limit: the runs of a public repo are public.
import fs from 'node:fs';
import type { Job, Run } from './timings.ts';

const repo = process.argv[2] ?? 'fullstack-school/playwright-shards';
const headers: Record<string, string> = {
  accept: 'application/vnd.github+json',
  'user-agent': 'playwright-shards',
};
if (process.env.GITHUB_TOKEN) headers.authorization = `Bearer ${process.env.GITHUB_TOKEN}`;

async function get(path: string) {
  const res = await fetch(`https://api.github.com/repos/${repo}/${path}`, { headers });
  if (!res.ok) throw new Error(`${path}: ${res.status}`);
  return res.json();
}

const out: Run[] = [];
for (let page = 1; ; page++) {
  const { workflow_runs } = await get(
    `actions/workflows/measure.yml/runs?status=success&event=push&per_page=100&page=${page}`,
  );
  if (!workflow_runs.length) break;
  for (const r of workflow_runs) {
    const { jobs } = await get(`actions/runs/${r.id}/jobs?per_page=100`);
    out.push({
      id: r.id,
      title: r.display_title,
      run_started_at: r.run_started_at,
      html_url: r.html_url,
      jobs: jobs.map((j: Job & { labels: string[] }) => ({
        name: j.name,
        labels: j.labels,
        created_at: j.created_at,
        started_at: j.started_at,
        completed_at: j.completed_at,
        conclusion: j.conclusion,
        steps: j.steps.map((s) => ({
          name: s.name,
          started_at: s.started_at,
          completed_at: s.completed_at,
        })),
      })),
    });
  }
}
out.sort((a, b) => a.id - b.id);
fs.mkdirSync('results', { recursive: true });
fs.writeFileSync('results/runs.json', `${JSON.stringify(out, null, 1)}\n`);
console.log(`results/runs.json: ${out.length} runs`);
