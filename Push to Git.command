#!/bin/bash
set -e

cd "$(dirname "$0")"

git add -A

if ! git diff --cached --quiet; then
    git commit -m "Update project $(date '+%Y-%m-%d %H:%M')"
fi

git pull --rebase origin main
git push origin main

echo ""
echo "Successfully pushed to GitHub!"
