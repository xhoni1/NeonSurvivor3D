#!/bin/bash
set -euo pipefail
cd -- "$(dirname -- "$0")"
root="$PWD"
play="$root/Play/PLAY ASCENDANT.html"
case "${1:-}" in
  --help|-h)
    printf '%s\n' 'Usage: ./Play\ Ascendant.command [--serve [port] | --rebuild]' 'Default: open the existing game in the default browser.' '--serve: serve the existing game on localhost for browser automation (Python 3 required).' '--rebuild: verify and refresh the HTML, then open it (Node.js required).'
    exit 0 ;;
  --rebuild)
    node tools/check.mjs
    mkdir -p Play
    cp Exports/NeonSurvivor3D.html "$play" ;;
  --serve|'') ;;
  *) printf 'Unknown option: %s\n' "$1" >&2; exit 2 ;;
esac
if [[ ! -f "$play" ]]; then
  printf 'Game file missing: %s\nRun this launcher from the repository root, or use --rebuild.\n' "$play" >&2
  exit 1
fi
if [[ "${1:-}" == --serve ]]; then
  port="${2:-8765}"
  command -v python3 >/dev/null || { echo 'Python 3 is required for --serve.' >&2; exit 1; }
  printf 'Game URL: http://127.0.0.1:%s/PLAY%%20ASCENDANT.html\n' "$port"
  exec python3 -m http.server "$port" --bind 127.0.0.1 --directory "$root/Play"
fi
exec open "$play"
