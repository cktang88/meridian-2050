// Verify real pointer capture and keyboard motion independently of GPU startup.
import assert from 'node:assert/strict'
import { chromium } from 'playwright'
import { createServer } from 'vite'
const server = await createServer({ server: { host: '127.0.0.1', port: 3197, open: false } })
await server.listen()
const browser = await chromium.launch({ args: ['--no-sandbox'] })
try {
  const page = await browser.newPage()
  page.setDefaultTimeout(9000)
  page.on('pageerror', (e) => console.error(e))
  await page.route('**/input.html', async (route) =>
    route.fulfill({
      contentType: 'text/html',
      body: await server.transformIndexHtml(
        '/input.html',
        `
    <canvas width="960" height="540"></canvas>
    <script type="module">
      import {walk} from '/walk.js'
      import {wide,referenceCamera} from '/calibration.js'
      import {PerspectiveCamera} from 'three/webgpu'
      const camera = new PerspectiveCamera(50)
      referenceCamera(camera,wide)
      const update = walk(camera,document.querySelector('canvas'),()=>referenceCamera(camera,wide))
      window.pose=(n=0)=>{
        for(let i=0;i<n;i++)update(1/60)
        return [...camera.position.toArray(),camera.rotation.y,camera.rotation.x]
      }
    </script>
  `,
      ),
    }),
  )
  await page.goto(server.resolvedUrls.local[0] + 'input.html')
  await page.waitForFunction(() => typeof window.pose === 'function')
  const pose = (frames = 0) => page.evaluate((n) => window.pose(n), frames)
  const start = await pose()
  await page.mouse.click(210, 230)
  await page.waitForFunction(() => document.pointerLockElement === document.querySelector('canvas'))
  await page.mouse.move(325, 280, { steps: 4 })
  await page.waitForFunction((yaw) => window.pose()[3] < yaw - 0.04, start[3])
  const look = await pose()
  assert.ok(look[4] < start[4])
  await page.keyboard.down('w')
  await page.keyboard.press('Space')
  const jump = await pose(20)
  assert.ok(jump[1] > start[1] + 0.4 && jump[2] < start[2])
  const landed = await pose(50)
  assert.ok(Math.abs(landed[1] - start[1]) < 0.03)
  await page.keyboard.press('Escape')
  await page.waitForFunction(() => !document.pointerLockElement)
  await page.keyboard.up('w')
  await page.mouse.move(130, 180)
  const stop = await pose(30)
  assert.equal(stop[3], landed[3])
  assert.equal(stop[2], landed[2])
  console.log('Pointer lock, button-free look, walking, jump, landing and release passed.')
} finally {
  await browser.close()
  await server.close()
}
