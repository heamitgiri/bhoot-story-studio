#!/usr/bin/env bash
# Make a new US Comedy Blender 2D Cutout project: bash new_project.sh videos/my_comedy
set -e
[ -n "$1" ] || { echo "usage: new_project.sh <folder>"; exit 1; }
HERE="$(cd "$(dirname "$0")" && pwd)"
ENG="$HERE/../engine/blender2d"
mkdir -p "$1"
cp -R "$ENG/." "$1/"
cd "$1"
mkdir -p vo sfx music out frames
echo "Blender 2D Cutout project ready in $1 (cutout_core.py, bx_gp.py, pixel_qc.py, tts_us.py, ai33sfx.py, music.py, mix_audio.py, assets/)."
