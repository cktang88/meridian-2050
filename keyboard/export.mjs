import { chromium } from 'playwright'
import { createServer } from 'vite'
import { mkdir } from 'node:fs/promises'

const vite=await createServer({root:'keyboard',optimizeDeps:{include:['three','three/addons/exporters/GLTFExporter.js','three/addons/geometries/RoundedBoxGeometry.js']},server:{host:'127.0.0.1',port:5272}})
await vite.listen()
const browser=await chromium.launch({executablePath:process.env.CHROMIUM})
try {
  const page=await browser.newPage()
  // Use a blank same-origin page to resolve the model's ES modules and textures.
  const url=vite.resolvedUrls.local[0]
  await page.route(url,route=>route.fulfill({contentType:'text/html',body:'<!doctype html>'}))
  await page.goto(url)
  const download=page.waitForEvent('download')
  await page.evaluate(async()=>{
    const {model}=await import('./model.js')
    const bytes=await model()
    const a=document.createElement('a')
    a.href=URL.createObjectURL(new Blob([bytes],{type:'model/gltf-binary'}))
    a.download='MOJO68.glb'
    a.click()
  })
  await mkdir('dist/keyboard',{recursive:true})
  await (await download).saveAs('dist/keyboard/MOJO68.glb')
} finally {
  await browser.close()
  await vite.close()
}
