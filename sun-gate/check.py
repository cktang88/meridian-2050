"""Check the compact film, full stream, story captions and screening pages after storyboard.py."""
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
SECONDS = 288
TITLE_AT = SECONDS - 4
FPS = 24
FRAME_COUNT = SECONDS * FPS


def check_captions():
    # Compare only the lettering layer. The first two layers are a wash and a shadow.
    script = (Path(__file__).resolve().parent / "type/story.ass").read_text()
    transcript = (site / "story.html").read_text()
    lines = re.findall(r"^Dialogue: 2,([^,]+),([^,]+),Memory,.*?\}(.+)$", script, re.M)
    links = re.findall(r'<a href="\./\?at=([\d.]+)"[^>]*>[^<]+</a>([^<]+)</p>', transcript)
    assert len(lines) == len(links) == 13

    def seconds(stamp):
        h, m, s = stamp.split(":")
        return int(h)*3600 + int(m)*60 + float(s)

    lower = [(6, 11)]
    for (a, b, words), (link, text) in zip(lines, links):
        start, end = seconds(a), seconds(b)
        assert lower[-1][1] <= start < end <= TITLE_AT
        assert float(link) == start and html.unescape(text) == words, words
        lower.append((start, end))

    # Keep sound captions clear of the titles and the story lettering.
    captions = (site / "sound.vtt").read_text()
    cues = re.findall(r"^([\d:.]+) --> ([\d:.]+)([^\n]*)$", captions, re.M)
    assert len(cues) == captions.count("-->")
    last = 0
    for a, b, position in cues:
        start, end = seconds(a), seconds(b)
        assert last <= start < end <= SECONDS
        if any(start < off and end > on for on, off in lower):
            assert "line:12%" in position, f"Sound caption covers lettering at {a}"
        if start < 57.27 and end > 52.27:
            assert "line:12%" not in position, f"Sound caption covers fleet at {a}"
        last = end
    assert last > TITLE_AT
    print(f"Verified {len(lines)} story captions and {len(cues)} sound cues")


class LocalMedia(html.parser.HTMLParser):
    def handle_starttag(self, tag, attrs):
        for key, link in attrs:
            if key in ("src", "href", "poster") and link and not urlsplit(link).scheme:
                url = urlsplit(link)
                path = site / url.path
                if path.suffix in (".vtt", ".mp4"):
                    assert url.query == f"v={SECONDS}", f"Outdated media link {link}"
                assert path.exists() and path.stat().st_size > 0, path


def check_assets():
    for name in ("index.html", "boards.html", "story.html"):
        LocalMedia().feed((site / name).read_text())
    boards = (site / "boards.html").read_text()
    assert len(re.findall(r"<article\b", boards)) == len(shots) >= 60
    player = (site / "index.html").read_text()
    assert f"{SECONDS // 60} min {SECONDS % 60} sec" in player
    assert f"cinema/index.m3u8?v={SECONDS}" in (site / "player.js").read_text()
    chapters = re.findall(r'data-seek="(\d+)"[^>]*>.*?<small>(\d+:\d+)</small>',
                          player, re.S)
    assert [int(t) for t, _ in chapters] == [0, 52, 88, 146], chapters
    for t, label in chapters:
        assert label == f"{int(t)//60:02}:{int(t)%60:02}", label
    for path in site.glob("*.glb"):
        with path.open("rb") as handle:
            assert handle.read(4) == b"glTF"
            assert int.from_bytes(handle.read(4), "little") == 2
            assert int.from_bytes(handle.read(4), "little") == path.stat().st_size
    check_captions()


def check_stream(folder):
    """The player and the high-quality download share one fMP4 rendition."""
    playlist = folder / "index.m3u8"
    text = playlist.read_text()
    assert text.startswith("#EXTM3U") and "#EXT-X-ENDLIST" in text
    assert '#EXT-X-MAP:URI="init.mp4"' in text and "#EXT-X-KEY:" not in text
    durations = [float(s) for s in re.findall(r"^#EXTINF:([\d.]+)", text, re.M)]
    parts = [s.strip() for s in text.splitlines() if s.strip() and not s.startswith("#")]
    assert len(parts) == len(set(parts)) == len(durations)
    assert abs(sum(durations) - SECONDS) < .1, sum(durations)
    assert all(re.fullmatch(r"part\d+\.m4s", part) for part in parts)
    total = 0
    for name in ["init.mp4", *parts]:
        path = folder / name
        assert 0 < path.stat().st_size < 100 * 1024 * 1024, name
        total += path.stat().st_size
    # Scan all segments. The init header alone doesn't describe the final length.
    streams = json.loads(subprocess.check_output([
        "ffprobe", "-v", "error", "-protocol_whitelist", "file",
        "-count_packets", "-show_entries", "stream=codec_name,nb_read_packets",
        "-of", "json", str(playlist)
    ]))["streams"]
    packets = {s["codec_name"]: int(s["nb_read_packets"]) for s in streams}
    assert packets["h264"] == FRAME_COUNT, packets
    assert abs(packets["aac"] * 1024 / 48000 - SECONDS) < .1, packets
    print(f"Verified {len(parts)} HLS segments, {total:,} bytes assembled")


def check_master():
    info = json.loads(subprocess.check_output([
        "ffprobe", "-v", "error", "-of", "json", "-show_streams", str(clip)
    ]))
    video, audio = info["streams"]
    assert (video["codec_name"], video["pix_fmt"]) == ("h264", "yuv420p")
    assert [video["width"], video["height"]] == [1600,800]
    assert video["avg_frame_rate"] == f"{FPS}/1"
    assert int(video["nb_frames"]) == FRAME_COUNT
    assert (audio["codec_name"], audio["channels"], audio["sample_rate"]) == ("aac", 2, "48000")
    assert all(abs(float(stream["duration"]) - SECONDS) < 0.025 for stream in (video,audio))
    assert clip.stat().st_size < 100 * 1024 * 1024
    # Decode the complete timeline and look for blank frames and stalling.
    frames = subprocess.check_output([
        "ffmpeg", "-nostdin", "-v", "error", "-xerror", "-threads", "2", "-i", str(clip),
        "-filter_threads", "1", "-vf", "scale=192:96", "-c:v", "rawvideo", "-pix_fmt", "gray",
        "-f", "rawvideo", "-threads", "1", "-"
    ])
    pixels = np.frombuffer(frames, dtype=np.uint8).reshape((FRAME_COUNT,96,192))
    starts = [int(np.ceil(FPS*shot[0])) for shot in shots] + [FRAME_COUNT]
    assert starts[0] == 0 and starts[-2] == TITLE_AT * FPS, starts
    for shot, start, stop in zip(shots,starts,starts[1:]):
        assert 0 <= start < stop <= FRAME_COUNT, shot
        body = pixels[start:stop]
        # Allow the opening fade and the reveal on the last title plate.
        if start > 0 and stop < FRAME_COUNT:
            assert body.std(axis=(1,2)).min() > 2.5, shot[2]
            assert np.mean(abs(body[0].astype(float)-body[-1])) > 1, shot[2]
        print(f"{start:4}–{stop-1:4}  {shot[2]}")
    # Confirm that the cream lettering remains visible through the final frame.
    assert (pixels[-1, 51:62] > 160).mean() > 0.04, "Missing last title hold"
    print(f"Checked {len(pixels)} frames and {len(shots)} shots, {clip.stat().st_size:,} bytes")
    return pixels


if __name__ == "__main__":
    check_assets()
    check_stream(site / "cinema")
    check_master()
