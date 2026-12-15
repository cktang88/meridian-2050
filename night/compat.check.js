// Exercise the shipped WebKit path, including the actual first-frame fence.
// A successful render call alone does not guarantee all materials were drawn.
import { webkit } from 'playwright'
import { mkdir } from 'node:fs/promises'
import { pathToFileURL } from 'node:url'
import assert from 'node:assert/strict'

const browser = await webkit.launch({ executablePath: process.env.WEBKIT_EXECUTABLE })
try {
  await mkdir('frames', { recursive: true })
  const p = await browser.newPage({ viewport: { width: 832, height: 624 } })
  p.setDefaultTimeout(480000)
  const errors = []
  p.on('pageerror', (error) => errors.push(error.message))
  p.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text())
    console.log(message.type(), message.text().slice(0, 350))
  })
  await p.addInitScript(() => {
    window.stages = []
    window.shaders = []
    new MutationObserver(() => {
      const bar = document.querySelector('[role=progressbar]')
      if (!bar) return
      const value = Number(bar.getAttribute('aria-valuenow'))
      if (window.stages.at(-1) === value) return
      window.stages.push(value)
      const name = document.querySelector('#shader-name')?.textContent
      if (name)
        window.shaders.push({
          name,
          number: document.querySelector('#shader-number').textContent,
          previous: document.querySelector('#shader-previous').textContent,
          value,
        })
      console.log(Math.round(performance.now()), value, name || document.querySelector('#stage')?.textContent)
    }).observe(document, { attributes: true, childList: true, subtree: true })
  })
  const url = process.env.URL ? new URL(process.env.URL) : pathToFileURL('dist/Night-Walk.html')
  url.searchParams.set('still', '')
  await p.goto(url.href, { waitUntil: 'commit' })
  await p.waitForFunction(() => window.shaders.length >= 6 || document.querySelector('#arrival a'))
  await p.screenshot({ path: 'frames/loading.png' })
  await p.waitForFunction(() => window.ready || document.querySelector('#arrival a'))
  assert.deepEqual(errors, [])
  const { stages, shaders } = await p.evaluate(() => ({ stages: window.stages, shaders: window.shaders }))
  assert.ok(shaders.length >= 12)
  assert.ok(shaders.at(-1).value - shaders[0].value >= 45)
  assert.equal(new Set(shaders.map((s) => s.name)).size, shaders.length)
  shaders.forEach(({ number, previous }, i) => {
    assert.equal(number, `${i + 1} / ${shaders.length}`)
    assert.equal(previous, shaders[i - 1]?.name ?? '')
  })
  for (const label of [
    'Leaf scattering',
    'Brushed concrete',
    'Vehicle paint and clearcoat',
    'Glass, refraction and lenses',
  ]) {
    assert.ok(
      shaders.some((s) => s.name === label),
      label,
    )
  }
  console.log('Loading progress', stages)
  assert.equal(stages.at(-1), 100)
  assert.ok(stages.length >= 6 && stages.every((n, i) => i === 0 || n > stages[i - 1]))
  assert.equal(await p.locator('#arrival').count(), 0)
  const frame = await p.screenshot({ path: 'frames/webkit.png' })
  const samples = await p.evaluate(
    async (src) => {
      const img = new Image()
      img.src = src
      await img.decode()
      const canvas = document.createElement('canvas')
      canvas.width = 1280
      canvas.height = 960
      const ctx = canvas.getContext('2d')
      ctx.drawImage(img, 0, 0, 1280, 960)
      function sample(x, y, w, h) {
        const { data } = ctx.getImageData(x, y, w, h)
        let sum = 0,
          edges = 0
        for (let i = 1; i < data.length; i += 4) {
          sum += data[i]
          if (Math.floor(i / 4) % w) edges += Math.abs(data[i] - data[i - 4])
        }
        return { level: sum / (w * h), contrast: edges / ((w - 1) * h) }
      }
      return {
        suv: sample(900, 560, 94, 28),
        trunk: sample(603, 612, 96, 7),
        roof: sample(594, 567, 91, 6),
        glass: sample(607, 582, 77, 14),
        road: sample(112, 814, 390, 115),
        hedge: sample(655, 537, 54, 20),
      }
    },
    'data:image/png;base64,' + frame.toString('base64'),
  )
  console.table(samples)
  assert.ok(samples.hedge.level > 14 && samples.hedge.level < 90, 'Hedge lost its lighting')
  assert.ok(samples.suv.level > 135, 'SUV doors missing')
  assert.ok(samples.roof.level > 80 && samples.trunk.level > 90, 'Sedan paint missing')
  assert.ok(samples.glass.level > 12 && samples.glass.level < 80, 'Rear glass missing')
  assert.ok(samples.road.level > 80 && samples.road.contrast > 4, 'Missing asphalt detail')
} finally {
  await browser.close()
}
