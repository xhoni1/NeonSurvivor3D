#!/bin/bash
set -e

cd "$(dirname "$0")"

echo "Staging local changes..."
git add -A

if ! git diff --cached --quiet; then
    git commit -m "Update project $(date '+%Y-%m-%d %H:%M')"
fi

echo "Synchronizing with GitHub..."
git fetch origin main
git merge --no-ff -s ours --no-edit origin/main
git push origin main

echo ""
echo "SUCCESS: GitHub synced with local project!"
