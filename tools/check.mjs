import {existsSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
import {chromium} from 'playwright'
import {preview} from 'vite'
import {mkdir,writeFile} from 'node:fs/promises'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'

const gpu=process.argv.includes('--gpu'),guided=process.argv.includes('--walk')
const port=gpu?4174:4173
const output=(gpu?'frames/gpu':'frames')+(guided?'/walk':'')
const size=process.argv.includes('--4k')?[3840,2160]:[960,580]
const server=await preview({base:'./',preview:{host:'127.0.0.1',port,strictPort:true}})
const browser=await chromium.launch({
  executablePath:process.env.CHROME_BIN||undefined,
  args:['--enable-unsafe-swiftshader','--use-angle=swiftshader','--ignore-gpu-blocklist','--disable-gpu-watchdog',
    ...(gpu?['--enable-unsafe-webgpu','--enable-features=Vulkan','--disable-vulkan-surface','--use-vulkan=swiftshader','--use-webgpu-adapter=swiftshader']:[])]
})
try{
  await mkdir(output,{recursive:true})
  const page=await browser.newPage({viewport:{width:size[0],height:size[1]}})
  page.setDefaultTimeout(size[0]===3840?720000:360000)
  await page.addInitScript(()=>{
    window.loadingSteps=[]
    new MutationObserver(()=>{
      const progress=document.querySelector('#load progress')
      if(progress&&window.loadingSteps.at(-1)!==progress.value)window.loadingSteps.push(progress.value)
    }).observe(document,{subtree:true,attributes:true,attributeFilter:['value']})
  })
  const errors=[]
  page.on('pageerror',e=>{errors.push(e.message);console.error(e)})
  page.on('console',m=>{console.log(m.type(),m.text().slice(0,900));if(m.type()==='error')errors.push(m.text().slice(0,300))})
  await page.goto('http://127.0.0.1:'+port+'/?'+(gpu?'gpu':'webgl')+(guided?'&walk':'')+'&frame=0&capture')
  await page.waitForSelector('body[data-ready], body.failed',{state:'attached'})
  assert.equal(await page.getAttribute('body','data-ready'),gpu?'WebGPU':'WebGL2',errors.join(' '))
  const steps=await page.evaluate(()=>window.loadingSteps)
  assert.equal(steps.at(-1),100)
  assert(steps.length>6&&steps.every((v,i)=>i===0||v>steps[i-1]))
  assert(await page.locator('#load').isHidden())
  await page.keyboard.press('h')
  await page.waitForTimeout(400)
  const checks=new Set()
  const sequence=guided?
    [0,6,11,16,21,22,26,30,33].map(t=>['walk-'+t,t,0,1]):
    [['plaza',0,0,1],['crossing',3.236,0,1],['north',8.18,1,1],['street',12,0,0],['signal',19.15,2,1],['kitchen',1,3,0],['virtual',22,0,2]]
  const frames=process.argv.includes('--single')?sequence.slice(0,1):sequence
  for(const [name,t,v,m] of frames){
    const result=await page.evaluate(args=>{
      if(args[0]===0&&window.openingFrame){
        const jpeg=window.openingFrame
        delete window.openingFrame
        return jpeg
      }
      return window.renderAt(...args,true)
    },[t,v,m])
    const image=Buffer.from(result.split(',')[1],'base64')
    await writeFile(output+'/'+name+'.jpg',image)
    console.log(name,t,image.length,await page.getAttribute("body","data-ready"))
    assert(image.length>11000,'Unexpectedly small canvas capture')
    checks.add(createHash('sha256').update(image).digest('hex'))
  }
  assert.equal(checks.size,frames.length)
  if(!gpu&&!process.argv.includes('--single')&&existsSync('dist/Meridian-2050.html')){
    const file=pathToFileURL('dist/Meridian-2050.html')
    await page.context().setOffline(true)
    await page.goto(file.href+'?webgl&frame=0')
    await page.waitForSelector('body[data-ready], body.failed',{state:'attached'})
    assert.equal(await page.getAttribute('body','data-ready'),'WebGL2',errors.join(' '))
    console.log('Offline file loaded without network access')
  }
  assert.deepEqual(errors,[])
  await writeFile(output+'/results.json',JSON.stringify({size,uniqueFrames:checks.size}))
}finally{
  await browser.close()
  server.httpServer.close()
}
