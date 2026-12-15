import {aperture,focus,focal,toFov,toMillimetres} from './camera.js'
import {growth} from './growth.js'
import {neighborhood} from './windows.js'
import {patina} from './patina.js'
import {loadRadiance} from './radiance.js'
import {market} from './market.js'
import {mobility} from './mobility.js'
import {district} from './district.js'
import '@fontsource-variable/manrope'
import * as T from 'three/webgpu'
import {controls} from './interface.js'
import {cast} from './cast.js'
import {crowd} from './crowd.js'
import {station} from './station.js'
import {clock,atmosphere,pipeline,wetPlaza,virtual} from './optics.js'
import {skyline,transit} from './city.js'
import {presence,path,tide,rain,telemetry} from './lens.js'
import {group,disk,ring} from './build.js'

if(window.meridianAssets)T.DefaultLoadingManager.setURLModifier(url=>window.meridianAssets[url]??url)

const loader=document.querySelector('#load')
const meter=loader.querySelector('progress')
function progress(value,label){
  if(!meter.isConnected)return
  meter.value=Math.max(meter.value,Math.round(value))
  document.querySelector('#percent').textContent=meter.value+'%'
  if(label)document.querySelector('#stage').textContent=label
}
// Let the compositor show the current stage before synchronous geometry
// generation or the first GPU pipeline compilation blocks the event loop.
const paint=()=>new Promise(resolve=>{
  if(document.hidden){resolve();return}
  requestAnimationFrame(()=>setTimeout(resolve,0))
})
async function run(){
  progress(4,'Starting graphics')
  const params=new URLSearchParams(location.search),still=params.has('frame')
  const canvas=document.querySelector('#view')
  const adapter=await navigator.gpu?.requestAdapter().catch(()=>null)
  const soft=adapter?.info?.isFallbackAdapter||adapter?.info?.architecture==='swiftshader'
  const forceWebGL=params.has('webgl')||(!params.has('gpu')&&(!adapter||soft))
  const renderer=new T.WebGPURenderer({canvas,forceWebGL})
  renderer.onDeviceLost=()=>{if(renderer.backend.isWebGPUBackend){params.set('webgl','1');location.replace('?'+params)}}
  progress(8,'Loading plaza lighting')
  await Promise.all([renderer.init(),loadRadiance()])
  progress(15,'Building the district')
  await paint()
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
  skyline(city);station(city);district(city);market(city);patina(city);growth(city)
  const received=new Float32Array(cast.length)
  progress(24,'Loading people and movement')
  const people=crowd(city,(index,fraction)=>{
    received[index]=fraction
    progress(24+45*received.reduce((sum,v)=>sum+v,0)/received.length)
  }),traffic=mobility(city)
  disk(city,3.55,.12,0,2.24,.24,0x111920);disk(city,3.55,.16,0,2.25,.025,0xa0edff,2)
  ring(city,3.55,.245,0,2.18,.066,0x485259)
  const route=path(ar)
  const [head,{profiles,update:commute,people:standing}]=await Promise.all([presence(ar),people])
  progress(74,'Furnishing rooms and rail cars')
  await paint()
  neighborhood(city,profiles)
  const train=transit(city,profiles),field=tide(vr),scan=telemetry(ar)
  wetPlaza(scene);rain(city)
  progress(86,'Preparing shaders')
  await paint()
  const post=pipeline(renderer,scene,camera)
  let last=performance.now(),first=true,slow=0
  async function draw(t,dt,snap,capture=false,shot){
    clock.value=t;ui.update(t,dt,snap,standing)
    focus.value=0
    if(shot){
      camera.position.fromArray(shot.eye)
      camera.lookAt(...shot.look)
      camera.fov=toFov(shot.mm)
      focus.value=shot.focus??camera.position.distanceTo(new T.Vector3(...shot.look))
      aperture.value=shot.aperture??(shot.mm>=35?2.8:4.5)
      camera.updateProjectionMatrix();camera.updateMatrixWorld()
    }
    focal.value=toMillimetres(camera.fov)
    if(city.visible){
      const walkers=commute(t,camera.position);train(t);traffic(t)
      if(ar.visible){route(walkers,dt,snap);head(t);scan(t)}
    }else field(t)
    post.render()
    // Read while this presentation texture is still current on WebGPU.
    const frame=capture?canvas.toDataURL('image/jpeg',.94):undefined
    if(snap||dt>.14)await renderer.waitForGPU()
    return frame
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
  progress(93,'Rendering the first frame')
  await paint()
  if(still){
    window.renderAt=async(t,view=0,mode=1,capture=false,shot)=>{
      ui.view(view,true);ui.layer(mode)
      return draw(t,0,true,capture,shot)
    }
    const initial=await window.renderAt(Number(params.get('frame'))||0,0,1,params.has('capture'))
    if(initial)window.openingFrame=initial
  }else await frame()
  progress(100,'Ready')
  loader.hidden=true
  document.body.dataset.ready=renderer.backend.isWebGPUBackend?'WebGPU':'WebGL2'
}
run().catch(e=>{
  console.error(e.stack)
  document.body.classList.add('failed')
  loader.setAttribute('role','alert')
  loader.textContent=/WebGL|WebGPU/i.test(e.message)
    ? 'Enable WebGL 2 or WebGPU to explore the plaza'
    : 'Scene could not load. Reload to retry.'
})
