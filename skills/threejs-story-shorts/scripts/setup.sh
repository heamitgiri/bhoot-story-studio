#!/usr/bin/env bash
# One-time setup on any Mac / Linux machine (Windows: run inside WSL).
# Installs node, ffmpeg, python libs and a Chrome for rendering, then asks for the ai33.pro API key
# (typed here in the terminal, hidden; saved to ~/.ai33_key with chmod 600; never shown, never sent to Claude).
set -e
say() { printf '\n\033[1m%s\033[0m\n' "$1"; }
OS="$(uname -s)"
have() { command -v "$1" >/dev/null 2>&1; }
install_pkg() { # $1 = brew name, $2 = apt name
  if [ "$OS" = "Darwin" ]; then
    have brew || { say "Installing Homebrew"; /bin/bash -c "$(curl -fsSL https://raw.githubusercontent.com/Homebrew/install/HEAD/install.sh)"; eval "$(/opt/homebrew/bin/brew shellenv 2>/dev/null || /usr/local/bin/brew shellenv)"; }
    brew install "$1"
  elif have apt-get; then sudo apt-get update -y && sudo apt-get install -y "$2"
  elif have dnf; then sudo dnf install -y "$2"
  else echo "Please install $1 yourself"; exit 1; fi
}
say "1/5 Node.js (>= 18)"
if ! have node || [ "$(node -p 'process.versions.node.split(".")[0]')" -lt 18 ]; then install_pkg node nodejs; fi; node -v
say "2/5 ffmpeg"; have ffmpeg || install_pkg ffmpeg ffmpeg; ffmpeg -version | head -1
say "3/5 Python 3 + numpy + pillow"
have python3 || install_pkg python python3
python3 -c "import numpy, PIL" 2>/dev/null || python3 -m pip install --user numpy pillow 2>/dev/null || python3 -m pip install --user --break-system-packages numpy pillow
python3 -c "import numpy, PIL; print('numpy', numpy.__version__, 'pillow', PIL.__version__)"
say "4/5 Chrome for rendering"
if [ -d "/Applications/Google Chrome.app" ] || have google-chrome || have google-chrome-stable || have chromium || have chromium-browser; then echo "Chrome found"
else npx -y @puppeteer/browsers install chrome@stable --path "$HOME/.cache/story-studio"; fi
say "5/5 ai33.pro API key"
if [ -s "$HOME/.ai33_key" ]; then echo "Key already saved in ~/.ai33_key (not shown)."
else
  echo "Get it from https://ai33.pro (dashboard -> API key). It is typed hidden and saved only on this computer."
  read -r -s -p "Paste ai33.pro API key: " K; echo
  [ -n "$K" ] || { echo "No key entered; run this script again later."; exit 1; }
  umask 077; printf '%s' "$K" > "$HOME/.ai33_key"; chmod 600 "$HOME/.ai33_key"; unset K
fi
code=$(curl -s -o /dev/null -w '%{http_code}' -H "xi-api-key: $(cat "$HOME/.ai33_key")" "https://api.ai33.pro/v3/voices?provider=elevenlabs&language=Hindi&search=a")
[ "$code" = "200" ] && echo "ai33 key works." || echo "ai33 answered HTTP $code: check the key (delete ~/.ai33_key and run again)."
say "Setup done. New project:  bash $(dirname "$0")/new_project.sh <folder>"
