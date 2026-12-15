// Isolate layout and recovery from the full GPU test in compat.check.js.
import { chromium } from 'playwright'
import { mkdir, readFile } from 'node:fs/promises'
import assert from 'node:assert/strict'

const shell = await readFile('dist/index.html', 'utf8')
const html = shell.replace(/<script type="module"[^>]*><\/script>/, '')
assert.notEqual(shell, html, 'Expected one Vite module in dist/index.html')
const loader = await readFile('arrival.js', 'utf8')
await mkdir('frames', { recursive: true })
const browser = await chromium.launch({ executablePath: process.env.CHROME })
try {
  for (const backend of ['gpu', 'gl']) {
    const page = await browser.newPage({ reducedMotion: 'reduce' })
    await page.route('http://localhost:3189/**', (route) =>
      route.fulfill({ contentType: 'text/html', body: html }),
    )
    await page.goto('http://localhost:3189/?view=3&' + backend)
    await page.evaluate(async (source) => {
      const url = URL.createObjectURL(new Blob([source], { type: 'text/javascript' }))
      window.loader = await import(url)
      URL.revokeObjectURL(url)
    }, loader)
    for (const width of [320, 375, 430, 844]) {
      await page.setViewportSize({ width, height: width === 844 ? 390 : 568 })
      const fits = await page.evaluate(async () => {
        await window.loader.stage(83, 'Compiling shaders', 'Glass, refraction and lenses', 15, 16)
        await window.loader.stage(91, 'Compiling shaders', 'Occlusion, bloom and reflections', 16, 16)
        return [...document.querySelectorAll('#arrival section *')].every((el) => {
          const r = el.getBoundingClientRect()
          return r.left >= 0 && r.right <= innerWidth && r.top >= 0 && r.bottom <= innerHeight
        })
      })
      assert.ok(fits, 'Loading UI clipped at width ' + width)
      if (width === 320 && backend === 'gpu') await page.screenshot({ path: 'frames/loader-small.png' })
    }
    // Inject faults at the boundary where Three reports them, with an
    // async pause so an early restoration of the GL hook fails this test.
    const result = await page.evaluate(async (backend) => {
      const renderer = {
        debug: { onShaderError: null },
        backend: {
          isWebGPUBackend: backend === 'gpu',
          device: {
            pushErrorScope() {},
            async popErrorScope() {
              return { message: 'validation failed' }
            },
          },
        },
      }
      try {
        await window.loader.checkFirstRender(renderer, async () => {
          await Promise.resolve()
          if (backend === 'gl')
            renderer.debug.onShaderError({
              getProgramInfoLog: () => 'link failed',
              getShaderInfoLog: () => '',
            })
        })
      } catch (error) {
        window.loader.showFailure(error)
        return {
          message: error.message,
          restored: renderer.debug.onShaderError === null,
          gpu: !!navigator.gpu,
        }
      }
    }, backend)
    assert.ok(result?.restored)
    assert.match(result.message, backend === 'gpu' ? /validation failed/ : /link failed/)
    const retry = new URL(await page.locator('#arrival a').getAttribute('href'))
    assert.equal(retry.searchParams.get('view'), '3')
    if (backend === 'gpu' || result.gpu) {
      assert.ok(retry.searchParams.has(backend === 'gpu' ? 'gl' : 'gpu'))
      assert.ok(!retry.searchParams.has(backend))
    }
    assert.equal(await page.locator('#shader-name').textContent(), '')
    assert.equal(await page.locator('#loading').count(), 0)
    await page.close()
  }
  console.log('Four viewport widths and both first-frame failure paths passed.')
} finally {
  await browser.close()
}
