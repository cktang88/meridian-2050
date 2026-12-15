import {chromium} from 'playwright'
import assert from 'node:assert/strict'
import {createServer} from 'vite'
const server=await createServer({server:{host:'127.0.0.1',port:5586,strictPort:true,watch:null,hmr:false}})
await server.listen()
const browser=await chromium.launch({executablePath:process.env.CHROME_BIN||undefined})
try{
  const page=await browser.newPage({viewport:{width:1200,height:730}})
  page.on('pageerror',console.error)
  await page.route('**/src/main.js*',async r=>r.fulfill({contentType:'application/javascript',body:`
    import '/src/style.css'
    import {controls} from '/src/interface.js'
    import * as T from '/node_modules/three/build/three.webgpu.js'
    const camera=new T.PerspectiveCamera(66,1.6,.07,470)
    const ui=controls(camera,()=>{})
    ui.update(0,0,true,[])
    document.querySelector('#load').hidden=true
    document.body.dataset.ready='WebGL2'
    const canvas=document.querySelector("#view");canvas.width=innerWidth;canvas.height=innerHeight
    window.step=()=>{ui.update(1,.2,false,[]);return camera.position.toArray()}
  `}))
  await page.goto('http://127.0.0.1:5586/')
  await page.waitForFunction(()=>!!window.step,null,{timeout:12000})
  const step=()=>page.evaluate(()=>window.step())
  const a=await step()
  await page.keyboard.press('g')
  assert.equal(await page.getAttribute('#walk','aria-pressed'),'true')
  await page.keyboard.down('w')
  const b=await step()
  assert.equal(await page.getAttribute('#walk','aria-pressed'),'false')
  assert(b[2]<a[2]-.25)
  await page.keyboard.up('w')
  await page.keyboard.down('d')
  const c=await step()
  assert(c[0]>b[0]+.33)
  await page.keyboard.up('d')
  await page.mouse.click(180,410)
  await page.waitForFunction(()=>document.pointerLockElement===document.querySelector('#view'),null,{timeout:4000})
  // Relative motion with no buttons pressed.
  await page.mouse.move(878,410,{steps:6})
  await page.keyboard.down('w')
  const d=await step()
  assert(d[0]>c[0]+.33)
  await page.keyboard.up('w')
  await page.keyboard.press('Escape')
  await page.waitForFunction(()=>!document.pointerLockElement)
  const e=await step()
  assert.equal(d[0],e[0]);assert.equal(d[2],e[2])
  for(const mm of [24,28,35,50,80,100]){
    await page.keyboard.press('c')
    await step()
    assert.match(await page.textContent('#exposure'),new RegExp('^'+mm+' mm'))
  }
  await page.keyboard.press('[')
  assert.match(await page.textContent('#exposure'),/ƒ\/3.5/)
  await page.keyboard.press(']')
  assert.match(await page.textContent('#exposure'),/ƒ\/4.5/)
  await page.keyboard.press('ArrowLeft')
  assert.equal(await page.textContent('h1'),'Third Shift')
  await page.emulateMedia({reducedMotion:'reduce'})
  await page.setViewportSize({width:390,height:844})
  await page.addStyleTag({content:'#stick{display:block!important}'})
  const pad=await page.locator('#stick').boundingBox()
  const x=pad.x+pad.width/2,y=pad.y+pad.height/2
  await page.mouse.move(x,y)
  await page.mouse.down()
  await page.mouse.move(x,y-33)
  const f=await step(),g=await step()
  assert(Math.hypot(g[0]-f[0],g[2]-f[2])>.22)
  await page.mouse.up()
  await page.mouse.move(x,y)
  const h=await step()
  assert.equal(h[0],g[0]);assert.equal(h[2],g[2])
  console.log('Touch pad steering and stop passed')
  console.log('Tour takeover, forward, strafe, pointer lock, release and viewpoint keys passed')
} finally{await browser.close();await server.close()}
