import assert from 'node:assert/strict'
import { chromium } from 'playwright'
import { readFile } from 'node:fs/promises'
import { preview } from 'vite'
import { keys } from './layout.js'

assert.equal(keys.length,68)
assert.equal(new Set(keys.map(k=>k.code)).size,68)
const server=await preview({preview:{port:4271,host:'127.0.0.1'}})
const url=server.resolvedUrls.local[0]+'keyboard/'
const offline='http://localhost/standalone/'
const standaloneHtml=await readFile('dist/keyboard/MOJO68.html','utf8')
const browser=await chromium.launch({executablePath:process.env.CHROMIUM,args:['--enable-unsafe-swiftshader']})
const errors=[]
const open=async (width,height,src)=>{
  const page=await browser.newPage({viewport:{width,height}})
  page.setDefaultTimeout(90000)
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
  page.on('pageerror',e=>errors.push(e.message))
  page.on('requestfailed',req=>errors.push(req.url()))
  if(src.startsWith(offline)) {
    // Supply only the HTML document, with networking disabled. A leaked
    // texture, font or script request makes the test fail.
    await page.context().setOffline(true)
    await page.route('**/*',route=>route.request().url()===src
      ? route.fulfill({body:standaloneHtml,contentType:'text/html'})
      : route.abort())
  }
  await page.goto(src)
  await page.waitForFunction(()=>window.ready)
  return page
}
async function settle(page){
  await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve()))))
}
async function capture(page,name) {
  await settle(page)
  const pixels=await page.screenshot({path:'frames/keyboard/'+name+'.png'})
  console.log('Captured',name)
  return pixels
}
try {
  const phone=await open(436,707,url+'?view=detail&clean')
  const detail=await capture(phone,'detail')
  assert.ok(detail.length>35000)
  await phone.keyboard.down('ArrowUp')
  await settle(phone)
  assert.ok(!(await phone.screenshot()).equals(detail),'The up arrow should depress')
  await phone.keyboard.up('ArrowUp')
  await phone.mouse.move(220,340)
  await phone.mouse.down()
  await phone.mouse.move(240,453)
  await phone.mouse.up()
  await settle(phone)
  assert.ok(!(await phone.screenshot()).equals(detail),'Orbit should change the view')
  await phone.mouse.wheel(0,-160)
  await capture(phone,'orbit')
  await phone.close()
  const studio=await open(1440,812,url)
  const full=await capture(studio,'full')
  await studio.getByRole('button',{name:'Desk'}).click()
  await studio.waitForFunction(()=>document.body.dataset.view==='desk')
  const desk=await capture(studio,'desk')
  assert.ok(desk.length>200000&&!desk.equals(full))
  await studio.getByRole('button',{name:'Full board'}).click()
  await settle(studio)
  assert.equal(await studio.locator('[aria-pressed="true"]').innerText(),'Full board')
  await studio.close()
  const standalone=await open(436,707,offline+'?view=detail&clean')
  assert.ok(detail.equals(await standalone.screenshot()),'Reference view should be identical offline')
  await standalone.close()
  const small=await open(390,844,offline+'?view=desk')
  await capture(small,'portrait')
  await small.close()
  assert.deepEqual(errors,[])
  console.log('All checks passed')
} finally {
  await browser.close()
  await server.close()
}
