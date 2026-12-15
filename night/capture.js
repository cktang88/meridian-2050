import { chromium } from 'playwright'
import { mkdir } from 'node:fs/promises'
import { pathToFileURL } from 'node:url'
await mkdir('frames', { recursive: true })
const browser = await chromium.launch({
  executablePath: process.env.CHROME,
  args: [
    '--no-sandbox',
    '--disable-gpu-watchdog',
    '--enable-unsafe-webgpu',
    '--enable-unsafe-swiftshader',
    '--use-angle=swiftshader',
    '--disable-dev-shm-usage',
  ],
})
try {
  const width = Number(process.env.W || 960)
  const page = await browser.newPage({ viewport: { width, height: Math.round(width * 0.75) } })
  page.setDefaultTimeout(600000)
  const errors = []
  page.on('pageerror', (e) => errors.push(e))
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text())
    console.log(m.type(), m.text().slice(0, 1200))
  })
  const views = process.argv.slice(2).map(Number)
  if (!views.length) views.push(1)
  const url = process.env.FILE
    ? pathToFileURL('dist/Night-Walk.html')
    : new URL('http://localhost:' + (process.env.PORT || 3000))
  url.searchParams.set('still', '')
  url.searchParams.set('view', views[0])
  if (process.env.GL) url.searchParams.set('gl', '')
  await page.goto(url.href)
  await page.waitForFunction(() => window.ready)
  for (const [index, i] of views.entries()) {
    if (index > 0) await page.evaluate((i) => window.shot(i), i)
    await page.evaluate(() => window.resolveFrame?.())
    await page.waitForTimeout(300)
    const data = await page.screenshot({
      path: 'frames/' + (process.env.PREFIX || '') + i + '.png',
      timeout: 600000,
    })
    if (errors.length) throw new AggregateError(errors, 'Rendering failed')
    if (data.length < width * 20) throw new Error('Empty frame')
    console.log('saved', i)
  }
} finally {
  await browser.close()
}
