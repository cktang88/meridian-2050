"""Screening checks for the delivered film. Run after storyboard.py."""
import html.parser
import json
from pathlib import Path
import re
import subprocess
from urllib.parse import urlsplit

import numpy as np

from storyboard import shots

site = Path(__file__).resolve().parent.parent / "public/sun-gate"
clip = site / "the-sun-gate.mp4"


class LocalMedia(html.parser.HTMLParser):
    def handle_starttag(self, tag, attrs):
        for key, link in attrs:
            if key in ("src", "href") and not urlsplit(link).scheme:
                path = site / urlsplit(link).path
                assert path.exists() and path.stat().st_size > 0, path


def check_assets():
    for name in ("index.html", "boards.html"):
        LocalMedia().feed((site / name).read_text())
    assert (site / "boards.html").read_text().count("<article>") == len(shots)
    for path in site.glob("*.glb"):
        with path.open("rb") as handle:
            assert handle.read(4) == b"glTF"
            assert int.from_bytes(handle.read(4), "little") == 2
            assert int.from_bytes(handle.read(4), "little") == path.stat().st_size
    times = re.findall(r"(\d\d):(\d\d):(\d\d\.\d{3})", (site / "sound.vtt").read_text())
    seconds = [int(h)*3600 + int(m)*60 + float(s) for h,m,s in times]
    assert seconds == sorted(seconds) and 0 < seconds[-1] <= 83
    assert len(seconds) % 2 == 0


def check_master():
    info = json.loads(subprocess.check_output([
        "ffprobe", "-v", "error", "-of", "json", "-show_streams", str(clip)
    ]))
    video, audio = info["streams"]
    assert (video["codec_name"], video["pix_fmt"]) == ("h264", "yuv420p")
    assert [video["width"], video["height"]] == [1600,800]
    assert video["avg_frame_rate"] == "24/1"
    assert int(video["nb_frames"]) == 1992
    assert (audio["codec_name"], audio["channels"], audio["sample_rate"]) == ("aac", 2, "48000")
    assert all(abs(float(stream["duration"]) - 83.0) < 0.025 for stream in (video,audio))
    assert clip.stat().st_size < 100 * 1024 * 1024
    # Decode the complete timeline and look for blank frames and stalling.
    frames = subprocess.check_output([
        "ffmpeg", "-nostdin", "-v", "error", "-xerror", "-threads", "2", "-i", str(clip),
        "-filter_threads", "1", "-vf", "scale=192:96", "-c:v", "rawvideo", "-pix_fmt", "gray",
        "-f", "rawvideo", "-threads", "1", "-"
    ])
    pixels = np.frombuffer(frames, dtype=np.uint8).reshape((1992,96,192))
    starts = [int(np.ceil(24*shot[0])) for shot in shots] + [1992]
    for shot, start, stop in zip(shots,starts,starts[1:]):
        body = pixels[start:stop]
        # Allow the opening fade and the reveal on the last title plate.
        if start > 0 and stop < 1992:
            assert body.std(axis=(1,2)).min() > 2.5, shot[2]
            assert np.mean(abs(body[0].astype(float)-body[-1])) > 1, shot[2]
        print(f"{start:4}–{stop-1:4}  {shot[2]}")
    print(f"Checked {len(pixels)} frames and {len(shots)} shots, {clip.stat().st_size:,} bytes")


if __name__ == "__main__":
    check_assets()
    check_master()
