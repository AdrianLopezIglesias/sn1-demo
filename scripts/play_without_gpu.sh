#!/usr/bin/env bash
# Opens the sim in its own Chrome window that never touches the graphics card.
# Chrome's normal window still hands every frame to the NVIDIA card to put on screen, even when the
# canvas itself is drawn by the processor. With --disable-gpu Chrome does all of it on the processor.
# The window uses its own profile folder, so the flags apply even while your everyday Chrome is open.
set -euo pipefail
cd "$(dirname "$0")/.."

profile_dir="${HOME}/.cache/sn1-chrome-no-gpu"
log_file="$(mktemp)"

ulimit -n 65536 2>/dev/null || true
npx vite >"$log_file" 2>&1 &
vite_pid=$!
trap 'kill "$vite_pid" 2>/dev/null || true; rm -f "$log_file"' EXIT

url=""
for _ in $(seq 1 100); do
    url="$(grep -oE 'http://localhost:[0-9]+/' "$log_file" | head -n1 || true)"
    [ -n "$url" ] && break
    sleep 0.1
done
if [ -z "$url" ]; then
    cat "$log_file"
    echo "The dev server did not start." >&2
    exit 1
fi
echo "sn1 at ${url} (graphics card off). Close the window or press Ctrl+C to stop."

google-chrome \
    --user-data-dir="$profile_dir" \
    --no-first-run \
    --no-default-browser-check \
    --disable-gpu \
    --disable-gpu-compositing \
    --disable-gpu-rasterization \
    --disable-accelerated-2d-canvas \
    --disable-features=Vulkan,CanvasOopRasterization \
    --new-window "$url"
