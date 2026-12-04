#!/usr/bin/env bash
# Keeps the VoiceStudio backend up and resumes the render until every sentence is done.
# usage: run_supervised.sh <voicestudio-src-dir> <script.txt> <out-dir> [voice]
SRC=${1:?}; SCRIPT=${2:?}; OUT=${3:?}; VOICE=${4:-Quentin1}
HERE=$(cd "$(dirname "$0")" && pwd); PY="$SRC/.venv/bin/python"; mkdir -p "$OUT"
until "$PY" "$HERE/expressive_narrator.py" render "$SCRIPT" --out "$OUT" --voice "$VOICE" --steps 16 >> "$OUT/render.log" 2>&1; do
  echo "[supervisor] render stopped, restarting backend" >> "$OUT/render.log"
  curl -s -m 5 http://127.0.0.1:3900/health | grep -q '"ok"' || \
    (cd "$SRC" && OMNIVOICE_DATA_DIR=${OMNIVOICE_DATA_DIR:-$HOME/voicestudio-data} OMNIVOICE_DEVICE=cpu \
      nohup "$PY" -m uvicorn main:app --app-dir backend --host 127.0.0.1 --port 3900 >> "$OUT/backend.log" 2>&1 &)
  sleep 20
done
echo "[supervisor] DONE" >> "$OUT/render.log"
