#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")"

# Use the project containing this launcher, regardless of the current directory.
cd "$(git rev-parse --show-toplevel)"
branch=$(git symbolic-ref --quiet --short HEAD) || { echo 'Not on a branch. Push cancelled.'; exit 1; }
message=${1:-"Update project $(date '+%Y-%m-%d %H:%M')"}

git add -A
if ! git diff --cached --quiet; then
  git commit -m "$message"
else
  echo 'No new changes to commit.'
fi
git push origin "$branch"
echo 'Push completed successfully.'
