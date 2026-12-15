"""Compare the live Triumph page, MP4 and stream with the local release."""
import argparse
from concurrent.futures import ThreadPoolExecutor
from hashlib import file_digest
from pathlib import Path
from urllib.parse import quote, urljoin
from urllib.request import urlopen

ROOT = Path(__file__).resolve().parents[2] / "public" / "sun-gate"
HOME = "https://cktang88.github.io/meridian-2050/sun-gate/"


def files(full):
    film = ROOT / "triumph"
    yield ROOT / "index.html"
    yield ROOT / "Cinzel.ttf"
    yield ROOT / "vendor/hls.js-1.7.5/hls.light.min.js"
    yield from sorted(f for f in film.iterdir() if f.is_file())
    yield from sorted((film / "cinema").glob("*.*"))
    if full:
        yield from sorted((film / "boards").glob("*.jpg"))


def compare(path):
    relative = path.relative_to(ROOT).as_posix()
    with path.open("rb") as local:
        expected = file_digest(local, "sha256").hexdigest()
    url = urljoin(HOME, quote(relative.removesuffix("index.html")))
    with urlopen(url, timeout=120) as remote:
        actual = file_digest(remote, "sha256").hexdigest()
    if actual != expected:
        raise ValueError(f"Content differs at {url}\nLocal {expected}\nLive  {actual}")
    return path.stat().st_size


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--boards", action="store_true", help="also verify every storyboard JPEG")
    args = parser.parse_args()
    paths = list(files(args.boards))
    with ThreadPoolExecutor(max_workers=4) as pool:
        size = sum(pool.map(compare, paths))
    print(f"Verified {len(paths)} published files, {size:,} bytes")
