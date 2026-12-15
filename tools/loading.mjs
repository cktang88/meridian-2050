import {chromium} from 'playwright'
import {preview} from 'vite'
import assert from 'node:assert/strict'
const server=await preview({base:'./',preview:{host:'127.0.0.1',port:5487,strictPort:true}})
const browser=await chromium.launch({executablePath:process.env.CHROME_BIN||undefined,args:['--enable-unsafe-swiftshader','--use-angle=swiftshader','--ignore-gpu-blocklist']})
try{
  const page=await browser.newPage({viewport:{width:1170,height:700}})
  let reject
  const blocked=new Promise(resolve=>{reject=resolve})
  await page.route('**/light.bin',async r=>{await blocked;await r.abort()})
  await page.goto('http://127.0.0.1:5487/?webgl')
  await page.waitForSelector('#load progress[value="8"]')
  assert.equal(await page.textContent('#stage'),'Loading plaza lighting')
  await page.waitForTimeout(300)
  await page.setViewportSize({width:380,height:765})
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),380)
  reject()
  await page.waitForSelector('body.failed')
  assert.equal(await page.locator('progress').count(),0)
  console.log('Progress and startup failure passed')
}finally{await browser.close();server.httpServer.close()}
