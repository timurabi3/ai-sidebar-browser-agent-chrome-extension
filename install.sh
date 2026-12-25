#!/usr/bin/env bash
set -euo pipefail

EXT_NAME="AI Sidebar"
REPO="timurabi3/ai-sidebar-browser-agent-chrome-extension"
DEST="${INSTALL_DIR:-$HOME/Downloads/ai-sidebar}"
FALLBACK_URL="https://github.com/${REPO}/releases/latest/download/ai-sidebar-chrome-extension.zip"

TMP="$(mktemp -d)"
trap 'rm -rf "$TMP"' EXIT

URL="$FALLBACK_URL"
echo "Downloading ${EXT_NAME}..."
curl -fsSL "$URL" -o "$TMP/ext.zip"

mkdir -p "$TMP/extract"
unzip -oq "$TMP/ext.zip" -d "$TMP/extract"

MANIFEST="$(find "$TMP/extract" -maxdepth 3 -name 'manifest.json' -print -quit)"
if [[ -z "$MANIFEST" ]]; then
  echo "Error: manifest.json not found in extension archive." >&2
  exit 1
fi
SRC_DIR="$(dirname "$MANIFEST")"

rm -rf "$DEST"
mkdir -p "$DEST"
cp -R "$SRC_DIR/." "$DEST/"

echo "Unpacked ${EXT_NAME} -> ${DEST}"
echo "Next: open chrome://extensions -> enable Developer mode -> Load unpacked -> select ${DEST}"
if [[ "${NO_OPEN:-0}" != "1" && "$(uname -s)" == "Darwin" ]]; then
  open "$DEST" || true
fi
