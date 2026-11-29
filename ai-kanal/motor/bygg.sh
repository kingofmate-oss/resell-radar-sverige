#!/usr/bin/env bash
# Bygger ett avsnitt: röster -> video -> miniatyrbild.
# Användning: ./motor/bygg.sh avsnitt/ep01-french.json [utmapp]
set -euo pipefail
here="$(cd "$(dirname "$0")" && pwd)"
ep="$1"; out="${2:-ut/$(basename "$ep" .json)}"
mkdir -p "$out"
"$here/.venv/bin/python" "$here/tts.py" "$ep" "$out" "$here/kokoro.onnx" "$here/voices.bin"
node "$here/render.mjs" "$out"
node "$here/thumb.mjs" "$ep" "$out/thumbnail.png"
echo "Video: $out/video.mp4  Miniatyr: $out/thumbnail.png"
