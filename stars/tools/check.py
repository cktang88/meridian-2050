"""Reproducible WebGL smoke test and photo comparison. Serve stars/ first."""
from io import BytesIO
from pathlib import Path
import os
import sys

import numpy as np
from PIL import Image
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[2]
FRAMES = ROOT/'frames'/'stars'
FRAMES.mkdir(parents=True, exist_ok=True)
URL = sys.argv[1] if len(sys.argv) > 1 else 'http://localhost:3000/'


def check(p):
    browser = p.chromium.launch(executable_path=os.environ.get('CHROMIUM'),
                                args=['--use-angle=swiftshader', '--enable-unsafe-swiftshader'])
    page = browser.new_page(viewport={'width': 960, 'height': 1440},
                            has_touch=True, reduced_motion='reduce')
    errors = []
    page.on('pageerror', lambda exc: errors.append(str(exc)))
    page.on('console', lambda msg: errors.append(msg.text) if msg.type == 'error' else None)

    def ready():
        page.wait_for_selector('body[data-sources]', timeout=60000)
        assert page.locator('#status').is_hidden()
        assert page.evaluate("document.querySelector('canvas').getContext('webgl2').getError()") == 0
        assert not errors, errors

    def capture(name):
        page.evaluate('() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)))')
        data = page.screenshot(path=FRAMES/(name+'.png'))
        return np.asarray(Image.open(BytesIO(data)).convert('RGB'), dtype=float)

    page.goto(URL)
    ready()
    portrait = capture('portrait')
    reference = Image.open(ROOT/'stars.jpg').convert('RGB').resize((960,1440), Image.Resampling.LANCZOS)
    mae = np.abs(portrait-np.asarray(reference)).mean()
    print(f'Portrait mean absolute RGB error {mae:.2f} / 255', flush=True)
    assert mae < 6
    page.set_viewport_size({'width': 1280, 'height': 720})
    wide = capture('wide')
    page.mouse.move(620, 290)
    page.locator('#help').click()
    assert page.locator('dialog').is_visible()
    page.keyboard.press('Escape')
    page.keyboard.press('h')
    page.keyboard.down('Shift')
    page.mouse.move(400, 350)
    page.mouse.down()
    page.mouse.move(730, 350)
    page.mouse.up()
    page.keyboard.up('Shift')
    parallax = np.abs(capture('parallax')-wide)
    assert parallax[-72:].mean() > parallax[526:550].mean()
    page.keyboard.press('r')
    assert np.abs(capture('reset')-wide).mean() < .1
    page.mouse.move(610, 190)
    page.mouse.wheel(0,-420)
    page.wait_for_timeout(200)
    assert np.abs(capture('zoom')-wide).mean() > 10
    page.keyboard.press('Space')
    assert page.locator('#flight span').inner_text() == 'Pause'
    page.keyboard.press('Space')
    assert page.locator('#flight span').inner_text() == 'Resume'
    page.goto(URL+'?frame=18')
    ready()
    cloud = capture('volume')
    assert np.abs(cloud-wide).mean()>20
    page.set_viewport_size({'width': 390, 'height': 844})
    page.keyboard.press('r')
    mobile = capture('phone')
    touch = page.context.new_cdp_session(page)
    for event, gap in [('touchStart',40),('touchMove',100),('touchEnd',0)]:
        points = [{'x':195+sign*gap, 'y':350} for sign in (-1,1)] if gap else []
        touch.send('Input.dispatchTouchEvent', dict(type=event, touchPoints=points))
    assert np.abs(capture('pinch')-mobile).mean()>10
    ready()
    print('WebGL, parallax, reset, wheel, keyboard, flight, resize and touch passed.')
    browser.close()


with sync_playwright() as playwright:
    check(playwright)
