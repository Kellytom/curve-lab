#!/bin/sh
# Push the data exports to GitHub. The database itself stays local; these files
# rebuild it, so GitHub is the off-site copy.
set -eu
cd "$(dirname "$0")/.."
LOCK="state/.sync.lock"
mkdir "$LOCK" 2>/dev/null || exit 0
trap 'rmdir "$LOCK" 2>/dev/null || true' EXIT
PATH="$HOME/node24/bin:$PATH" node scripts/export-data.mjs >/dev/null 2>&1 || \
  echo "data export failed: the JSON copy is behind" >&2
PATHS="data workbench/curve-notes.json workbench/figure-notes.json workbench/finder-stars.json workbench/starred.json workbench/operator-list.json workbench/chosen.json"
git add $PATHS
# --only: commit these paths and nothing else. A plain `git commit` takes the
# whole index, so on 2026-11-30 it swept an agent's staged rename into a data
# commit and pushed it with the message "data: sync".
if git diff --cached --quiet -- $PATHS; then exit 0; fi
git commit -q --only -m "data: sync $(date -u +%Y-%m-%dT%H:%MZ)" -- $PATHS
git push -q origin main
echo "$(date -u +%Y-%m-%dT%H:%M:%SZ) synced" >> state/sync.log
