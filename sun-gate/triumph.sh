#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"
export BUILD=${BUILD:-"$PWD/build/triumph"}
mkdir -p "$BUILD"
export RENDERER=${RENDERER:-"$BUILD/triumph"}
function compile_triumph() {
    ${CXX:-g++} -O3 -march=native -std=c++20 -ffast-math -DINDIRECT \
        -I"$BUILD/usr/include" -I"$BUILD/../usr/include" src/triumph.cpp -l:libembree4.so.4 -o "$RENDERER"
}
function render_scenes() {
    python3 triumph.py plan | awk -v a="$1" -v b="$2" '$1 >= a && $1 < b' | xargs -r -n2 -P "${JOBS:-4}" ./render.sh section
}
case "${1:-all}" in
    compile) compile_triumph ;;
    plan) python3 triumph.py plan ;;
    reels) render_scenes "${2:-0}" "${3:-999}" ;;
    mux) python3 triumph.py all ;;
    all) compile_triumph; render_scenes 0 999; python3 triumph.py all ;;
    *) echo 'Use triumph.sh [all|compile|plan|reels [start end]|mux]' >&2; exit 1 ;;
esac
