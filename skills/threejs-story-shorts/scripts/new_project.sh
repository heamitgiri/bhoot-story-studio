#!/usr/bin/env bash
# Make a new video project from the studio engine: bash new_project.sh ~/Videos/meri_kahani
set -e
[ -n "$1" ] || { echo "usage: new_project.sh <folder>"; exit 1; }
HERE="$(cd "$(dirname "$0")" && pwd)"; ENG="$HERE/../engine/studio"
mkdir -p "$1"; cp -R "$ENG/." "$1/"; cd "$1"
mkdir -p vo sfx out parts cast fonts
npm install --silent
# free caption font (SIL Open Font License) if no own font is supplied
[ -f fonts/Graphik-Black.ttf ] || [ -f fonts/Caption.ttf ] || curl -fsSL -o fonts/Caption.ttf https://github.com/google/fonts/raw/main/ofl/poppins/Poppins-Black.ttf || echo "caption font download failed: put any bold .ttf at fonts/Caption.ttf"
cp "$HERE/../data/plan_template.json" plan.json
echo "Project ready in $1 (plan.json, script.example.json, src/). Next: research -> plan.json -> freshness.py -> character sheet."
