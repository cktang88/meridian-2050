// A review is a fixed-camera experiment. The optional image edit runs in
// Node only. Neither credentials nor generated targets enter the app bundle.
import {compare} from './compare.mjs'
import {chromium} from 'playwright'
import {createServer} from 'vite'
import {readFile,writeFile,mkdir,copyFile} from 'node:fs/promises'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'

const args=process.argv.slice(2)
const option=k=>args.includes(k)?args[args.indexOf(k)+1]:undefined
const id=args[0],gpu=args.includes('--gpu'),generate=args.includes('--generate'),target=option('--target')
assert(/^[a-z0-9_][a-z0-9_-]*$/i.test(id||''),'Give the review a unique name')
assert(!(generate&&target),'Use either --target PATH or --generate')
if(generate)assert(process.env.OPENAI_API_KEY,'Set OPENAI_API_KEY for the optional image edit')
const shots=JSON.parse(await readFile(option('--angles')||'tools/angles.json','utf8'))
assert.equal(shots.length,4,'Supply a 2 by 2 set of angles')
for(const s of shots){
  assert(s.aperture===undefined||Number.isFinite(s.aperture)&&s.aperture>=1)
  assert(s.focus===undefined||Number.isFinite(s.focus)&&s.focus>.11)
  assert(/^[a-z0-9-]+$/i.test(s.id)&&s.mm>0&&s.t>=0&&s.eye.length===3&&s.look.length===3)
}
assert.equal(new Set(shots.map(s=>s.id)).size,4)
const width=Number(option('--width')||900),height=Math.round(width*.6),folder='frames/review/'+id
assert(width>=400&&width<=3840)
await mkdir('frames/review',{recursive:true})
await mkdir(folder)
const save=(name,data)=>writeFile(folder+'/'+name,data)
const specific={'tools/portraits.json':'tools/people.txt','tools/shops.json':'tools/shops.txt'}
const prompt=await readFile(option('--prompt')||specific[option('--angles')]||'tools/photography.txt','utf8')
await save('brief.txt',prompt)
const server=await createServer({server:{host:'127.0.0.1',port:5868,strictPort:false,watch:null,hmr:false}})
await server.listen()
const browser=await chromium.launch({executablePath:process.env.CHROME_BIN||undefined,args:[
  '--enable-unsafe-swiftshader','--use-angle=swiftshader','--ignore-gpu-blocklist','--disable-gpu-watchdog',
  ...(gpu?['--enable-unsafe-webgpu','--enable-features=Vulkan','--disable-vulkan-surface','--use-vulkan=swiftshader','--use-webgpu-adapter=swiftshader']:[])
]})
try{
  const page=await browser.newPage({viewport:{width,height}})
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,600))})
  await page.goto(server.resolvedUrls.local[0]+'?frame=0&'+(gpu?'gpu':'webgl'))
  await page.waitForSelector('body[data-ready],body.failed',{state:'attached',timeout:360000})
  const backend=await page.getAttribute('body','data-ready')
  assert.equal(backend,gpu?'WebGPU':'WebGL2',errors.join(' '))
  const set=[]
  for(const s of shots){
    const frame=await page.evaluate(shot=>window.renderAt(shot.t,0,shot.mode,true,shot),s)
    const bytes=Buffer.from(frame.split(',')[1],'base64')
    assert(bytes.length>4000,[s.id, ...errors].join(' '))
    await save(s.id+'.jpg',bytes)
    console.log(s.id,bytes.length)
    s.sha256=createHash('sha256').update(bytes).digest('hex')
    set.push(frame)
  }
  assert.deepEqual(errors,[])
  const board=await page.evaluate(async images=>{
    const c=document.createElement('canvas')
    c.width=1440;c.height=864
    for(const [i,src] of images.entries()){
      const im=new Image();im.src=src;await im.decode()
      c.getContext('2d').drawImage(im,720*(i%2),432*Math.floor(i/2),720,432)
    }
    return c.toDataURL('image/jpeg',.96)
  },set)
  const bytes=Buffer.from(board.split(',')[1],'base64')
  await save('render.jpg',bytes)
  const report={backend,width,height,gateHeight:23.9,shots}
  await save('capture.json',JSON.stringify(report,null,2))
  if(generate){
    const body=new FormData()
    body.set('model',process.env.IMAGE_MODEL||'gpt-image-1.5')
    body.set('size','1536x1024');body.set('quality','high');body.set('prompt',prompt)
    body.set('image',new Blob([bytes],{type:'image/jpeg'}),'render.jpg')
    const response=await fetch('https://api.openai.com/v1/images/edits',{method:'POST',headers:{Authorization:'Bearer '+process.env.OPENAI_API_KEY},body})
    if(!response.ok)throw Error('Image edit failed with HTTP '+response.status)
    const image=(await response.json()).data[0].b64_json
    await save('target.png',Buffer.from(image,'base64'))
  }
  if(target||generate){
    const ref=await readFile(target||folder+'/target.png')
    const type=ref[0]===137?'png':'jpeg'
    if(target)await copyFile(target,folder+'/target.'+(type==='png'?'png':'jpg'))
    const pair=await page.evaluate(async sources=>{
      const c=document.createElement('canvas'),stats=[]
      c.width=1440;c.height=1728
      const g=c.getContext('2d',{willReadFrequently:true})
      for(const src of sources){
        const im=new Image();im.src=src;await im.decode()
        const items=[]
        for(let i=0;i<4;i++){
          const x=720*stats.length,y=432*i
          g.drawImage(im,im.width/2*(i%2),im.height/2*Math.floor(i/2),im.width/2,im.height/2,x,y,720,432)
          const {data}=g.getImageData(x,y,720,432)
          let dark=0,hot=0,mean=0,detail=0
          const l=k=>(.2126*data[k]+.7152*data[k+1]+.0722*data[k+2])/255
          for(let k=0;k<data.length;k+=4){
            const a=l(k);mean+=a;dark+=a<.06;hot+=a>.965
            if(k>=2880&&k%2880)detail+=(Math.abs(l(k-4)-a)+Math.abs(l(k-2880)-a))*.5
          }
          const avg=n=>Number((n/(720*432)).toFixed(4))
          items.push({dark:avg(dark),hot:avg(hot),mean:avg(mean),localContrast:avg(detail)})
        }
        stats.push(items)
      }
      return {stats,board:c.toDataURL('image/jpeg',.95)}
    },[board,'data:image/'+type+';base64,'+ref.toString('base64')])
    await save('comparison.jpg',Buffer.from(pair.board.split(',')[1],'base64'))
    const stats=shots.map((s,i)=>({shot:s.id,render:pair.stats[0][i],target:pair.stats[1][i]}))
    await save('comparison.json',JSON.stringify(stats,null,2))
    await compare(folder)
    console.log(stats)
  }
  console.log(folder)
}finally{await browser.close();await server.close()}
