#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"
BUILD="${BUILD:-$PWD/build}"
export BUILD
mkdir -p "$BUILD"
export WIDTH=${WIDTH:-1600} FPS=${FPS:-24}
export JOBS=${JOBS:-4}
export WAVE="${WAVE:-$BUILD/extended.wav}"
export TARGET="${TARGET:-$PWD/../public/sun-gate/the-sun-gate.mp4}"
# The five-second prelude precedes score mark 0. All cut marks below are
# picture timeline seconds, including the prelude.
function compile_renderer() {
    ${CXX:-g++} -O3 -march=native -std=c++20 -ffast-math -DINDIRECT \
      -I"$BUILD/usr/include" src/film.cpp -l:libembree4.so.4 -o "$BUILD/film"
}
function make_reel(){
    set -euo pipefail
    local a=$1 b=$2 name="$BUILD/r$1"
    "$BUILD/film" "$WIDTH" "$(((a-5)*FPS))" "$(((b-5)*FPS))" "$FPS" 2>"$name.log" | \
    ffmpeg -nostdin -loglevel error -y -threads 1 -f rawvideo -pix_fmt rgb24 -s "${WIDTH}x$((WIDTH/2))" -r "$FPS" -i - \
       -filter_threads 1 -vf 'scale=out_color_matrix=bt709:flags=accurate_rnd+full_chroma_int,format=yuv420p' -color_primaries bt709 -color_trc bt709 -colorspace bt709 \
       -c:v libx264 -threads 1 -preset veryfast -crf 15 -maxrate 8550k -bufsize 3900k -g "$((FPS*2))" -movflags +faststart "$name.mp4"
    echo "Finished $a–$b s"
}
export -f make_reel
function mux(){
    local playlist="$BUILD/concat.txt"
    mkdir -p "$(dirname "$TARGET")"
    > "$playlist"
    for a in "${cuts[@]:0:${#cuts[@]}-1}"; do printf "file '%s/r%s.mp4'\n" "$BUILD" "$a" >>"$playlist"; done
    ffmpeg -nostdin -loglevel error -y -f concat -safe 0 -i "$playlist" -i "$WAVE" -map 0:v -map 1:a -c:v copy -c:a aac -b:a 192k -movflags +faststart "$TARGET"
}
cuts=(0 5 9 12 17 22 28 32 37 41 45 49 52 55 59 64 68 72 76 78 83)
function render_reels(){
    for ((i=0;i<${#cuts[@]}-1;i++));do
      a=${cuts[i]}; b=${cuts[i+1]}
      if (( a >= $1 && a < $2 )); then echo "$a $b"; fi
    done | xargs -r -n2 -P "$JOBS" bash -c 'make_reel "$1" "$2"' reel
}
case "${1:-all}" in
    compile) compile_renderer ;;
    reels) render_reels "${2:-0}" "${3:-83}" ;;
    mux) mux ;;
    all) compile_renderer; render_reels 0 83; mux ;;
    *) echo 'Usage: render.sh [all|compile|reels [start end]|mux]' >&2; exit 1 ;;
esac
