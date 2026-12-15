import '@fontsource-variable/manrope'
import * as T from 'three/webgpu'
import {controls} from './interface.js'
import {crowd} from './crowd.js'
import {station} from './station.js'
import {clock,atmosphere,pipeline,wetPlaza,virtual} from './optics.js'
import {skyline,transit} from './city.js'
import {presence,path,tide,rain,telemetry} from './lens.js'
import {group,disk,ring} from './build.js'

if(window.meridianAssets)T.DefaultLoadingManager.setURLModifier(url=>window.meridianAssets[url]??url)

async function run(){
  const params=new URLSearchParams(location.search),still=params.has('frame')
  const canvas=document.querySelector('#view')
  const adapter=await navigator.gpu?.requestAdapter().catch(()=>null)
  const soft=adapter?.info?.isFallbackAdapter||adapter?.info?.architecture==='swiftshader'
  const forceWebGL=params.has('webgl')||(!params.has('gpu')&&(!adapter||soft))
  const renderer=new T.WebGPURenderer({canvas,forceWebGL})
  renderer.onDeviceLost=()=>{if(renderer.backend.isWebGPUBackend){params.set('webgl','1');location.replace('?'+params)}}
  await renderer.init()
  renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(55,1,.07,470)
  let pixelBudget=soft?850000:2200000
  function resize(){
    camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix()
    renderer.setPixelRatio(still?1:Math.min(1.55,devicePixelRatio,Math.sqrt(pixelBudget/innerWidth/innerHeight)))
    renderer.setSize(innerWidth,innerHeight)
  }
  resize();addEventListener('resize',resize)
  camera.position.set(0,1.57,10);camera.lookAt(0,2.8,0)
  atmosphere(scene)
  const city=group(scene),ar=group(scene),vr=group(scene)
  vr.visible=false
  const ui=controls(camera,mode=>{
    ar.visible=mode===1;city.visible=mode!==2;vr.visible=mode===2;virtual.value=mode===2?1:0
  })
  skyline(city);station(city)
  const people=crowd(city)
  disk(city,3.55,.12,0,2.24,.24,0x111920);disk(city,3.55,.16,0,2.25,.025,0xa0edff,2)
  ring(city,3.55,.245,0,2.18,.066,0x485259)
  const route=path(ar)
  const [head,{profiles,update:commute}]=await Promise.all([presence(ar),people])
  const train=transit(city,profiles),field=tide(vr),scan=telemetry(ar)
  wetPlaza(scene);rain(city)
  const post=pipeline(renderer,scene,camera)
  let last=performance.now(),first=true,slow=0
  async function draw(t,dt,snap){
    clock.value=t;ui.update(t,dt,snap)
    if(city.visible){
      const walkers=commute(t);train(t)
      if(ar.visible){route(walkers,dt,snap);head(t);scan(t)}
    }else field(t)
    post.render()
    if(snap||dt>.14)await renderer.waitForGPU()
  }
  async function frame(){
    const now=performance.now(),elapsed=(now-last)/1000
    if(!first&&elapsed>.078)slow++
    else slow=Math.max(0,slow-1)
    if(slow>8&&pixelBudget>530000){
      pixelBudget=Math.max(530000,pixelBudget*.75);slow=0;resize()
    }
    last=now
    await draw(clock.value+Math.min(.1,elapsed),Math.min(.5,elapsed),first)
    first=false
    requestAnimationFrame(frame)
  }
  if(still){
    window.renderAt=async(t,view=0,mode=1)=>{
      ui.view(view,true);ui.layer(mode)
      await draw(t,0,true)
    }
    await window.renderAt(Number(params.get('frame'))||0)
  }else await frame()
  document.querySelector('#load').hidden=true
  document.body.dataset.ready=renderer.backend.isWebGPUBackend?'WebGPU':'WebGL2'
}
run().catch(e=>{
  console.error(e.stack)
  document.body.classList.add('failed')
  document.querySelector('#load').textContent=/WebGL|WebGPU/i.test(e.message)
    ? 'Enable WebGL 2 or WebGPU to explore the plaza'
    : 'Scene could not load. Reload to retry.'
})
