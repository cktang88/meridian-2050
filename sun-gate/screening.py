"""Reel and review helpers for The Triumph. See briefs/README.md for examples."""
import argparse
from pathlib import Path
import subprocess
import tempfile

from triumph import run, site, tag_for, timeline, verify, work

FPS = 24
REELS = tuple(timeline())
END = sum(length for _, _, length in REELS)
CHAPTERS = (0, 108, 195, END)


def reel_at(second):
    if not 0 <= second < END:
        raise ValueError(f"Expected screen time in [0, {END})")
    return next(row for row in REELS if row[0] <= second < row[0] + row[2])


def describe(second):
    start, reel, length = reel_at(second)
    return (f"{second:8.3f}s  r{reel}.mp4  source {reel + second - start:.3f}s"
            f"  range {reel} {reel + length}")


def status():
    script = Path("type/triumph.ass").read_text()
    states = {"rendering": [], "missing": [], "encode": [], "ready": []}
    for start, reel, length in REELS:
        raw = work / f"r{reel}.mp4"
        label = work / f"label{reel}"
        if (work / f"r{reel}.tmp.mp4").exists():
            state = "rendering"
        elif not raw.is_file():
            state = "missing"
        elif (not label.is_file() or label.read_text() != tag_for(raw, start, length, script)
              or not all((work / f"{kind}{reel}.mp4").is_file() for kind in ("hq", "web"))):
            state = "encode"
        else:
            state = "ready"
        states[state].append(reel)
    for name, reels in states.items():
        print(f"{name:10} {len(reels):2}", "" if name == "ready" else " ".join(map(str, reels)))
    return len(states["ready"]) == len(REELS)


def chapters():
    """Copy encoded picture and reuse the stereo mix at the correct screen offset."""
    if not status() or not (work / "score.wav").is_file():
        raise SystemExit("Complete the picture encodes and score in BUILD before screening.")
    folder = work / "screening"
    folder.mkdir(exist_ok=True)
    with tempfile.TemporaryDirectory(dir=work) as temp:
        for start, stop in zip(CHAPTERS, CHAPTERS[1:]):
            clips = [(n, d) for a, n, d in REELS if start <= a < stop]
            if sum(d for n, d in clips) != stop - start:
                raise ValueError("Chapter boundaries must fall between reels")
            listing = Path(temp) / "reels.txt"
            listing.write_text("".join(f"file '../hq{n}.mp4'\nduration {d}\n" for n, d in clips))
            movie = Path(temp) / f"chapter{start}.mp4"
            run(["-f", "concat", "-safe", "0", "-i", listing,
                 "-ss", start, "-i", work / "score.wav", "-t", stop - start,
                 "-map", "0:v", "-map", "1:a", "-c:v", "copy", "-c:a", "aac",
                 "-b:a", "192k", "-movflags", "+faststart", movie])
            verify(movie, stop - start)
            print(movie.replace(folder / movie.name))


def inspect(start, stop):
    """Rank changes in adjacent frames to help a reviewer locate fast edits."""
    import numpy as np

    if not 0 <= start < stop <= END:
        raise ValueError(f"Expected a positive interval within 0 to {END} seconds")
    pixels = subprocess.check_output([
        "ffmpeg", "-nostdin", "-v", "error", "-xerror", "-ss", str(start),
        "-i", str(site / "the-triumph.mp4"), "-t", str(stop - start),
        "-vf", "scale=160:80", "-pix_fmt", "gray", "-f", "rawvideo", "-"
    ])
    frames = np.frombuffer(pixels, np.uint8).reshape(-1, 80, 160)
    if len(frames) != FPS * (stop - start):
        raise ValueError(f"Incomplete screening interval, decoded {len(frames)} frames")
    # Cast one pair at a time to keep the working set small for a full screening.
    delta = [np.abs(b.astype(np.int16) - a).mean() for a, b in zip(frames, frames[1:])]
    for index in np.argsort(delta)[-12:][::-1]:
        print(f"{delta[index]:6.2f}  {describe(start + (index + 1) / FPS)}")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    commands = parser.add_subparsers(dest="command", required=True)
    lookup = commands.add_parser("map", help="translate edited seconds to raw reels")
    lookup.add_argument("seconds", type=float, nargs="+")
    motion = commands.add_parser("inspect", help="rank frame changes in the released MP4")
    motion.add_argument("start", type=int)
    motion.add_argument("stop", type=int)
    commands.add_parser("status", help="check the reel and caption cache under BUILD")
    commands.add_parser("chapters", help="assemble the three jury copies under BUILD/screening")
    args = parser.parse_args()
    try:
        if args.command == "map":
            for second in args.seconds:
                print(describe(second))
        elif args.command == "inspect":
            inspect(args.start, args.stop)
        elif args.command == "status":
            status()
        else:
            chapters()
    except ValueError as exc:
        parser.error(str(exc))


if __name__ == "__main__":
    main()
