import {existsSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
import {chromium} from 'playwright'
import {preview} from 'vite'
import {mkdir,writeFile} from 'node:fs/promises'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'

const size=process.argv.includes('--4k')?[3840,2160]:[960,580]
const server=await preview({base:'./',preview:{host:'127.0.0.1',port:4173,strictPort:true}})
const browser=await chromium.launch({args:['--enable-unsafe-swiftshader','--use-angle=swiftshader','--ignore-gpu-blocklist']})
try{
  await mkdir('frames',{recursive:true})
  const page=await browser.newPage({viewport:{width:size[0],height:size[1]}})
  page.setDefaultTimeout(240000)
  const errors=[]
  page.on('pageerror',e=>{errors.push(e.message);console.error(e)})
  page.on('console',m=>{console.log(m.type(),m.text().slice(0,900));if(m.type()==='error')errors.push(m.text().slice(0,300))})
  await page.goto('http://127.0.0.1:4173/?webgl&frame=0')
  await page.waitForSelector('body[data-ready], body.failed',{state:'attached'})
  assert.ok(await page.getAttribute('body','data-ready'),errors.join(' '))
  await page.keyboard.press('h')
  await page.waitForTimeout(400)
  const checks=new Set()
  for(const [name,t,v,m] of [['plaza',0,0,1],['crossing',3.236,0,1],['north',8.18,1,1],['street',12,0,0],['signal',19.15,2,1],['virtual',22,0,2]]){
    await page.evaluate(async args=>{await window.renderAt(...args)},[t,v,m])
    await page.waitForTimeout(300)
    const image=await page.screenshot({path:'frames/'+name+'.jpg',quality:92,type:'jpeg'})
    console.log(name,t,image.length,await page.getAttribute("body","data-ready"))
    assert(image.length>11000,'Unexpectedly small canvas capture')
    checks.add(createHash('sha256').update(image).digest('hex'))
  }
  assert.equal(checks.size,6)
  if(existsSync('dist/Meridian-2050.html')){
    const file=pathToFileURL('dist/Meridian-2050.html')
    await page.context().setOffline(true)
    await page.goto(file.href+'?webgl&frame=0')
    await page.waitForSelector('body[data-ready], body.failed',{state:'attached'})
    assert.equal(await page.getAttribute('body','data-ready'),'WebGL2',errors.join(' '))
    console.log('Offline file loaded without network access')
  }
  assert.deepEqual(errors,[])
  await writeFile('frames/results.json',JSON.stringify({size,uniqueFrames:checks.size}))
}finally{
  await browser.close()
  server.httpServer.close()
}
