// Read framebuffer pixels to catch history aliasing, double tone mapping,
// and stale silhouettes on turns, resizes and tab resume.
import assert from 'node:assert/strict'
import { chromium } from 'playwright'
import { createServer } from 'vite'
const server = await createServer({ server: { host: '127.0.0.1', port: 3199, open: false } })
await server.listen()
const browser = await chromium.launch({
  args: ['--no-sandbox', '--enable-unsafe-swiftshader', '--use-angle=swiftshader'],
})
try {
  const page = await browser.newPage()
  const issues = []
  await page.route('**/@vite/client', (r) => r.fulfill({ contentType: 'text/javascript', body: '' }))
  page.on('console', (m) => {
    if (m.type() === 'error') issues.push(m.text())
  })
  page.on('pageerror', (e) => issues.push(e.message))
  await page.route('**/aa.html', async (route) =>
    route.fulfill({
      contentType: 'text/html',
      body: await server.transformIndexHtml(
        '/aa.html',
        `
<script type="module">
import {accumulate} from '/resolve.js'
import {WebGPURenderer,RenderPipeline,PerspectiveCamera} from 'three/webgpu'
import {uniform,vec4} from 'three/tsl'
const r=new WebGPURenderer({forceWebGL:true})
await r.init()
r.setSize(64,64)
const camera=new PerspectiveCamera()
const red=uniform(0)
const pipeline=new RenderPipeline(r,vec4(red,0,red.oneMinus(),1))
pipeline.outputColorTransform=false
const draw=accumulate(r,pipeline,camera)
const gl=r.getContext()
function pixel(redValue,time){
  red.value=redValue
  draw(time)
  const a=new Uint8Array(4)
  gl.readPixels(32,32,1,1,gl.RGBA,gl.UNSIGNED_BYTE,a)
  return Array.from(a)
}
const first=pixel(1,0)
const aa=pixel(0,16)
const third=pixel(1,32)
camera.rotation.y=.1
const turned=pixel(0,48)
r.setSize(127,80)
const resized=pixel(1,64)
const resumed=pixel(0,3000)
window.pixels={first,aa,third,turned,resized,resumed}
</script>`,
      ),
    }),
  )
  await page.goto(server.resolvedUrls.local[0] + 'aa.html')
  await page.waitForFunction(() => window.pixels)
  assert.deepEqual(issues, [])
  const { first, aa, third, turned, resized, resumed } = await page.evaluate(() => window.pixels)
  console.log({ first, aa, third, turned, resized, resumed })
  assert.deepEqual(first, [255, 0, 0, 255])
  assert.ok(Math.abs(aa[0] - 180) <= 2 && Math.abs(aa[2] - 180) <= 2)
  assert.ok(Math.abs(third[0] - 208) <= 2 && Math.abs(third[2] - 147) <= 2)
  assert.deepEqual(turned, [0, 0, 255, 255])
  assert.deepEqual(resized, first)
  assert.deepEqual(resumed, turned)
} finally {
  await browser.close()
  await server.close()
}
