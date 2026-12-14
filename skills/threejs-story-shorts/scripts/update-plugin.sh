#!/usr/bin/env bash
# One-command updater for Mac/Linux: pulls latest plugin from GitHub and refreshes ~/.gemini/config/plugins/bhoot-story-studio.
set -e
SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
ROOT="$(cd "$SCRIPT_DIR/../../.." && pwd)"
[ -d "$ROOT/.git" ] || ROOT="$(cd "$ROOT/.." && pwd)"
cd "$ROOT"
git pull --ff-only origin main
if [ -f "$ROOT/plugin.json" ]; then
  DST="${HOME}/.gemini/config/plugins/bhoot-story-studio"
  mkdir -p "$DST"
  rsync -a --delete --exclude '.git' --exclude '__pycache__' --exclude '*.blend1' --exclude 'videos' --exclude 'out' --exclude 'vo' --exclude 'sfx' --exclude 'music' "$ROOT/" "$DST/"
  echo "Synced updated plugin -> $DST"
fi
echo "UPDATE COMPLETE. Reload Antigravity if open."
