"""Fetch a small CC0 orchestra with Git object verification. Cache outside the repository."""

import json
from concurrent.futures import ThreadPoolExecutor
from hashlib import sha1
from pathlib import Path
from urllib.parse import quote
from urllib.request import urlopen
from time import sleep
import os

commit = "440300901dfe9275fd84e0b7763af1f8443ae62e"
cache = Path(os.getenv("VSCO_CACHE", Path.home() / ".cache" / "sun-gate-orchestra"))
manifest = json.loads(Path(__file__).with_suffix(".json").read_text())


def load(k):
    relative, expected = manifest[k]
    obj = cache / (k + ".wav")

    def valid(data):
        header = f"blob {len(data)}\x00".encode()
        return sha1(header + data).hexdigest() == expected

    if obj.is_file() and valid(obj.read_bytes()):
        return
    url = f"https://raw.githubusercontent.com/sgossner/VSCO-2-CE/{commit}/" + quote(relative)
    for i in range(4):
        try:
            with urlopen(url, timeout=45) as src:
                data = src.read()
            if not valid(data):
                raise ValueError("Git checksum failed for " + relative)
            obj.write_bytes(data)
            return
        except Exception as exc:
            print(k, exc, flush=True)
            if i == 3:
                raise
            sleep(1 + 2 * i)


def fetch():
    cache.mkdir(parents=True, exist_ok=True)
    with ThreadPoolExecutor(4) as pool:
        list(pool.map(load, manifest))


if __name__ == "__main__":
    fetch()
