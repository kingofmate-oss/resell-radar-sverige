#!/usr/bin/env bash
# Installerar AI-rösten Kokoro (Apache 2.0) i motor/.venv och laddar ner modellen.
set -euo pipefail
cd "$(dirname "$0")"
python3 -m venv .venv
./.venv/bin/pip install -q kokoro-onnx soundfile
base=https://github.com/thewh1teagle/kokoro-onnx/releases/download/model-files-v1.0
[ -f kokoro.onnx ] || curl -L -o kokoro.onnx "$base/kokoro-v1.0.onnx"
[ -f voices.bin ]  || curl -L -o voices.bin  "$base/voices-v1.0.bin"
echo "Klart."
