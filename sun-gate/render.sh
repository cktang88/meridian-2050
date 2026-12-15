#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"
BUILD="${BUILD:-$PWD/build}"
export BUILD
mkdir -p "$BUILD"
export WIDTH=${WIDTH:-1600} FPS=${FPS:-24}
export JOBS=${JOBS:-4}
export XDG_CACHE_HOME="${XDG_CACHE_HOME:-$BUILD/cache}"
# Segment boundaries in picture seconds.
function compile_renderer() {
    ${CXX:-g++} -O3 -march=native -std=c++20 -ffast-math -DINDIRECT \
      -I"$BUILD/usr/include" src/film.cpp -l:libembree4.so.4 -o "$BUILD/film"
}
function make_reel(){
    set -euo pipefail
    local a=$1 b=$2 name="$BUILD/r$1"
    # Readers only ever see a complete moov atom. A cancelled render leaves the old reel intact.
    "${RENDERER:-$BUILD/film}" "$WIDTH" "$((a*FPS))" "$((b*FPS))" "$FPS" 2>"$name.log" | \
    ffmpeg -nostdin -loglevel error -y -threads 1 -f rawvideo -pix_fmt rgb24 -s "${WIDTH}x$((WIDTH/2))" -r "$FPS" -i - \
       -filter_threads 1 -vf 'scale=out_color_matrix=bt709:flags=accurate_rnd+full_chroma_int,format=yuv420p' -color_primaries bt709 -color_trc bt709 -colorspace bt709 \
       -c:v libx264 -threads 1 -preset veryfast -crf 15 -maxrate 15400k -bufsize 9200k -g "$((FPS*2))" -movflags +faststart "$name.tmp.mp4"
    mv "$name.tmp.mp4" "$name.mp4"
    echo "Finished $a–$b s"
}
export -f make_reel
if [[ "${1:-}" == "section" ]]; then make_reel "$2" "$3"; exit; fi
function render_reels(){
    python3 finish.py plan | awk -v a="$1" -v b="$2" '$1 >= a && $1 < b' | \
        xargs -r -n2 -P "$JOBS" bash -c 'make_reel "$1" "$2"' reel
}
case "${1:-all}" in
    compile) compile_renderer ;;
    plan) python3 finish.py plan ;;
    reels) render_reels "${2:-0}" "${3:-556}" ;;
    mux) python3 finish.py all ;;
    all) compile_renderer; render_reels 0 556; python3 finish.py all ;;
    *) echo 'Usage: render.sh [all|compile|plan|reels [from-ID to-ID]|section start end|mux]' >&2; exit 1 ;;
esac
