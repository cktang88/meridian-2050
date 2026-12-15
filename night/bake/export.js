// Export the exact browser meshes for the offline Embree light transport pass.
import { createServer } from 'vite'
import { chromium } from 'playwright'
import { mkdir } from 'node:fs/promises'

await mkdir('frames', { recursive: true })
const server = await createServer({ server: { host: '127.0.0.1', port: 3194, open: false } })
await server.listen()
const browser = await chromium.launch({ args: ['--no-sandbox'] })
try {
  const page = await browser.newPage()
  page.on('pageerror', console.error)
  page.on('console', (m) => console.log(m.text()))
  await page.route('**/extract.html', (route) =>
    route.fulfill({
      contentType: 'text/html',
      body: '<script type="module" src="/bake/extract.js"></script>',
    }),
  )
  const pending = page.waitForEvent('download', { timeout: 160000 })
  await page.goto(server.resolvedUrls.local[0] + 'extract.html')
  await (await pending).saveAs('frames/street.bin')
} finally {
  await browser.close()
  await server.close()
}
