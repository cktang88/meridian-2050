"""Check The Triumph in H.264-enabled Chromium. Add --download to compare bytes."""

from argparse import ArgumentParser
from functools import partial
from http.server import ThreadingHTTPServer
from pathlib import Path
from shutil import which
from threading import Thread

from playwright.sync_api import sync_playwright
import check_browser as screening


def play(browser, address, mobile):
    page = browser.new_page(viewport={"width": 390 if mobile else 1280, "height": 844 if mobile else 800},
                            is_mobile=mobile, has_touch=mobile)
    errors = []
    page.on("pageerror", lambda exc: errors.append(exc))
    page.goto(address + "?at=218")
    assert page.title() == "The Triumph"
    page.wait_for_function("Math.abs(film.duration-284)<.04")
    if page.evaluate("film.paused"):
        page.locator("#play").click()
    page.wait_for_function("!film.paused && film.currentTime >= 218 && film.currentTime < 227")
    assert page.evaluate("source === 'hls'")
    page.evaluate("film.textTracks[0].mode='showing'")
    page.wait_for_function("film.textTracks[0].cues?.length>0")
    shots = page.locator(".shot").all()
    assert [int(shot.get_attribute("data-seek")) for shot in shots] == [0, 56, 111, 195]
    for shot in shots:
        t = int(shot.get_attribute("data-seek"))
        assert shot.locator("small").inner_text() == f"{t//60:02d}:{t%60:02d}"
        shot.click()
        page.wait_for_function(f"!film.paused && !film.seeking && film.currentTime>={t} && film.currentTime<{t+6}")
    page.evaluate("film.currentTime=283.8")
    page.wait_for_function("!stage.classList.contains('playing')")
    page.locator("#expand").click()
    page.wait_for_function("document.fullscreenElement===film && !film.paused")
    page.evaluate("film.currentTime=283.9")
    page.wait_for_function("!document.fullscreenElement && !stage.classList.contains('playing')")
    page.locator("#play").click()
    page.wait_for_function("!film.paused && film.currentTime<8")
    page.keyboard.press("f")
    page.wait_for_function("document.fullscreenElement===film")
    page.keyboard.press("f")
    page.wait_for_function("!document.fullscreenElement")
    page.locator("summary").click()
    assert page.evaluate("document.body.scrollWidth<=window.innerWidth")
    assert page.evaluate("Array.from(document.images).every(i=>i.naturalWidth>0)")
    assert not errors, errors
    page.close()
    print("Mobile" if mobile else "Desktop", "playback, seeks, captions, fullscreen and replay passed")


if __name__ == "__main__":
    parser = ArgumentParser(description=__doc__)
    parser.add_argument("--site", type=Path, default=screening.SITE / "triumph")
    parser.add_argument("--download", action="store_true")
    parser.add_argument("--chromium", default=which("chromium"))
    args = parser.parse_args()
    # Serve both neighbouring pages so the shared font and HLS library resolve.
    screening.SITE = args.site.resolve()
    handler = partial(screening.QuietServer, directory=str(screening.SITE.parent))
    with ThreadingHTTPServer(("127.0.0.1", 0), handler) as server, sync_playwright() as playwright:
        Thread(target=server.serve_forever, daemon=True).start()
        address = f"http://127.0.0.1:{server.server_port}/{screening.SITE.name}/"
        engine = playwright.chromium.launch(executable_path=args.chromium, headless=True,
            args=["--disable-dev-shm-usage", "--autoplay-policy=document-user-activation-required"])
        try:
            for mobile in (False, True):
                play(engine, address, mobile)
            screening.fallback(engine, address)
            if args.download:
                screening.download(engine, address)
        finally:
            engine.close()
            server.shutdown()
