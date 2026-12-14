#!/usr/bin/env bash
# One-time setup on Mac/Linux for US Comedy Blender 2D Cutout Studio:
# Checks Blender 5.x, FFmpeg, Python 3 (numpy, pillow, opencv-python), and saves ~/.ai33_key securely.
set -e
say() { printf '\n\033[1m%s\033[0m\n' "$1"; }
OS="$(uname -s)"
have() { command -v "$1" >/dev/null 2>&1; }

say "1/4 Blender (>= 5.0)"
if [ "$OS" = "Darwin" ] && [ -x "/Applications/Blender.app/Contents/MacOS/Blender" ]; then
  /Applications/Blender.app/Contents/MacOS/Blender --version | head -1
elif have blender; then
  blender --version | head -1
else
  echo "Install Blender 5.x from https://www.blender.org/download/ and re-run setup.sh"
  exit 1
fi

say "2/4 FFmpeg"
if ! have ffmpeg; then
  if [ "$OS" = "Darwin" ] && have brew; then brew install ffmpeg
  elif have apt-get; then sudo apt-get update -y && sudo apt-get install -y ffmpeg
  else echo "Install ffmpeg manually"; exit 1; fi
fi
ffmpeg -version | head -1

say "3/4 Python 3 + numpy + pillow + opencv-python"
have python3 || { echo "Install Python 3"; exit 1; }
python3 -c "import numpy, PIL, cv2" 2>/dev/null || \
  python3 -m pip install --user numpy pillow opencv-python 2>/dev/null || \
  python3 -m pip install --user --break-system-packages numpy pillow opencv-python
python3 -c "import numpy, PIL, cv2; print('numpy', numpy.__version__, 'pillow', PIL.__version__, 'cv2', cv2.__version__)"

say "4/4 ai33.pro API key"
if [ -s "$HOME/.ai33_key" ]; then
  echo "Key already saved in ~/.ai33_key (not shown)."
else
  echo "Get key from https://ai33.pro (hidden input, saved only to ~/.ai33_key)."
  read -r -s -p "Paste ai33.pro API key: " K; echo
  [ -n "$K" ] || { echo "No key entered; run setup.sh again later."; exit 1; }
  umask 077; printf '%s' "$K" > "$HOME/.ai33_key"; chmod 600 "$HOME/.ai33_key"; unset K
fi
code=$(curl -s -o /dev/null -w '%{http_code}' -H "xi-api-key: $(cat "$HOME/.ai33_key")" "https://api.ai33.pro/v3/voices?provider=elevenlabs&language=English&search=a")
[ "$code" = "200" ] && echo "ai33 key works." || echo "ai33 answered HTTP $code: check ~/.ai33_key."
say "Setup done. New project: bash $(dirname "$0")/new_project.sh <folder>"
