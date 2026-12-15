"""Run from the film directory with Python Playwright and an H.264-enabled Chromium.

Serves the release at a temporary localhost address and checks the real media.
Use --download to verify the byte content of the download as well.
"""
from argparse import ArgumentParser
from functools import partial
from hashlib import file_digest, sha256
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from shutil import which
from threading import Event, Thread

from playwright.sync_api import sync_playwright

SITE = Path(__file__).resolve().parents[1] / "public" / "sun-gate"


class QuietServer(SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass

    hold = Event()
    hold.set()

    def do_GET(self):
        if self.path.endswith("/part005.m4s"):
            self.hold.wait(timeout=30)
        try:
            super().do_GET()
        except (BrokenPipeError, ConnectionResetError):
            # Cancelling a download and seeking both cancel in-flight requests.
            pass


def playback(browser, url, mobile):
    page = browser.new_page(viewport={"width": 390 if mobile else 1280, "height": 844 if mobile else 800},
                            is_mobile=mobile, has_touch=mobile)
    exceptions = []
    page.on("pageerror", lambda exc: exceptions.append(exc))
    page.goto(url + "?at=218")
    page.wait_for_function("Math.abs(film.duration-288)<.03")
    if page.evaluate("film.paused"):
        page.locator("#play").click()
    page.wait_for_function("!film.paused && film.currentTime >= 218 && film.currentTime < 227")
    assert page.evaluate("source === 'hls'")
    page.evaluate("film.textTracks[0].mode='showing'")
    page.wait_for_function("film.textTracks[0].cues?.length===78")
    assert page.evaluate("Array.from(film.textTracks[0].cues).at(-1).endTime>284")
    for chapter in page.locator(".shot").all():
        t = int(chapter.get_attribute("data-seek"))
        chapter.click()
        page.wait_for_function(f"!film.paused && !film.seeking && film.currentTime>={t} && film.currentTime<{t+6}")
    page.evaluate("film.currentTime=287.8")
    page.wait_for_function("!stage.classList.contains('playing')")
    page.locator("#expand").click()
    page.wait_for_function("document.fullscreenElement===film && !film.paused")
    page.evaluate("film.currentTime=287.9")
    page.wait_for_function("!document.fullscreenElement && !stage.classList.contains('playing')")
    page.locator("#play").click()
    page.wait_for_function("!film.paused && film.currentTime<8")
    page.keyboard.press("f")
    page.wait_for_function("document.fullscreenElement===film")
    page.keyboard.press("f")
    page.wait_for_function("!document.fullscreenElement")
    page.locator("summary").click()
    assert page.evaluate("document.body.scrollWidth<=window.innerWidth")
    assert not exceptions, exceptions
    page.close()
    print("Mobile" if mobile else "Desktop", "playback, seeks, captions, fullscreen and replay passed")


def fallback(browser, url):
    for pattern in ("**/*.m4s", "**/index.m3u8*", "**/hls.light.min.js"):
        page = browser.new_page()
        page.route(pattern, lambda route: route.fulfill(status=404, body="missing"))
        page.goto(url)
        page.locator("#play").click()
        page.wait_for_function("source==='mp4' && !film.paused && film.currentTime>0")
        page.close()
        print("Compact playback passed with missing", pattern)


def download(browser, url):
    page = browser.new_page()
    page.goto(url)
    # Pause one HTTP response to make the cancel gesture deterministic.
    QuietServer.hold.clear()
    try:
        with page.expect_request("**/part005.m4s"):
            page.locator("#original").click()
        page.wait_for_function("progress.value===6")
        page.locator("#original").click()
        page.wait_for_function("progress.hidden && !downloading && statusLine.innerText === ''")
    finally:
        QuietServer.hold.set()
    with page.expect_download(timeout=120000) as match:
        page.locator("#original").click()
    digest = sha256()
    folder = SITE / "cinema"
    files = (folder / "index.m3u8").read_text().splitlines()
    for name in ["init.mp4", *(entry for entry in files if entry.endswith(".m4s"))]:
        digest.update((folder / name).read_bytes())
    with match.value.path().open("rb") as movie:
        assert file_digest(movie, "sha256").digest() == digest.digest()
    page.close()
    print("Cancellation, retry and byte verification passed")


if __name__ == "__main__":
    parser = ArgumentParser(description=__doc__)
    parser.add_argument("--download", action="store_true")
    parser.add_argument("--chromium", default=which("chromium"))
    args = parser.parse_args()
    handler = partial(QuietServer, directory=str(SITE))
    with ThreadingHTTPServer(("127.0.0.1", 0), handler) as server, sync_playwright() as playwright:
        Thread(target=server.serve_forever, daemon=True).start()
        address = f"http://127.0.0.1:{server.server_port}/"
        engine = playwright.chromium.launch(executable_path=args.chromium, headless=True,
            args=["--disable-dev-shm-usage", "--autoplay-policy=document-user-activation-required"])
        try:
            for mobile in (False, True):
                playback(engine, address, mobile)
            fallback(engine, address)
            if args.download:
                download(engine, address)
        finally:
            engine.close()
            server.shutdown()
