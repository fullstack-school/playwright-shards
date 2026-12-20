#!/usr/bin/env bash
# scripts/measure.sh <rep> [configs…]: pushes HEAD to one measure/ branch per configuration, which starts
# measure.yml once for each. Default: 1, 2, 4 and 8 shards, split per test (fp1) and per file (fp0).
# Wait for the runs to finish before the next rep, so the shards of two reps don't queue for runners together.
set -euo pipefail
rep="${1:?usage: scripts/measure.sh <rep> [s4-fp1-chromium …]}"
shift
configs=("$@")
if [ ${#configs[@]} -eq 0 ]; then
  for fp in 1 0; do for s in 1 2 4 8; do configs+=("s$s-fp$fp-chromium"); done; done
fi
for c in "${configs[@]}"; do
  git push --force origin "HEAD:refs/heads/measure/$c-r$rep"
done
