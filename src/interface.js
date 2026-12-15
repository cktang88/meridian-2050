import {aperture,stops,focalLengths,toFov} from './camera.js'
import {advance,routeTo,follow} from './navigation.js'
import {walk,duration} from './walk.js'
import * as T from 'three/webgpu'
import {attention,shelter} from './lens.js'
import {cabPosition} from './mobility.js'
import {trainPosition} from './city.js'
import {stream} from './optics.js'
const $=s=>document.querySelector(s)
const scenes=[
  {name:'Relay Plaza',pos:[0,1.57,11.28],look:[0,3.13,0],mobile:[1.94,3.27,0]},
  {name:'North Loop',pos:[-.43,1.72,-2.13],look:[2.5,3.74,-15],mobile:[.36,3.64,-15]},
  {name:'Signal Court',pos:[-3.01,1.81,1.76],look:[3.55,3.35,0],mobile:[3.55,3.86,0]},
  {name:'Third Shift',pos:[-1.71,1.56,7.42],look:[-5.56,1.88,3.71],mobile:[-5.54,1.94,4.28]}
]
const notes=[
  ['A room by the minute','The booths along the west wall rent out privacy. Step inside one and the other end of a spatial call can see your whole body, down to the movement of your fingers.','The booth lights turn amber as soon as a call starts. The city keeps the time and price of each call. The recording stays on your device.','View the AR layer'],
  ['A private guide','The station lends you a route for the length of your walk. It estimates where people will cross your path, then adjusts the arrows in your lenses.','The figure is a private rendering in your lenses. A neighbour might see only the arrows. Select Civic AI in Relay Plaza to change your route.','Go to North Loop'],
  ['A tide you can hear','After midnight the concourse doubles as a shared virtual instrument. The suspended rings are the conductor.','Visitors in the call booths can join from other cities. People walking through keep their real footing while the station disappears around them.','Return to the street']
]
function soundscape(){
  const ctx=new AudioContext(),master=ctx.createGain(),random=stream(389)
  master.gain.value=0;master.connect(ctx.destination)
  const buffer=ctx.createBuffer(1,ctx.sampleRate*6,ctx.sampleRate)
  const samples=buffer.getChannelData(0)
  for(let i=0;i<samples.length;i++)samples[i]=random()*2-1
  const pan=ctx.createStereoPanner();pan.connect(master)
  function voice(freq,amplitude,cutoff,out=master){
    const source=freq?ctx.createOscillator():ctx.createBufferSource()
    if(freq)source.frequency.value=freq
    else{source.buffer=buffer;source.loop=true}
    const gain=ctx.createGain(),filter=ctx.createBiquadFilter()
    filter.type='lowpass';filter.frequency.value=cutoff
    gain.gain.value=amplitude
    source.connect(filter).connect(gain).connect(out);source.start()
    return {level:gain.gain,source}
  }
  const rain=voice(0,.13,4800),train=voice(0,.19,410,pan),motor=voice(81.6,.025,139,pan)
  voice(54,.035,108)
  const curb=ctx.createStereoPanner(),hatch=ctx.createStereoPanner()
  curb.connect(master);hatch.connect(master)
  const tyres=voice(0,0,1500,curb),simmer=voice(0,0,5300,hatch),extractor=voice(123,0,225,hatch)
  tyres.source.playbackRate.value=.78
  simmer.source.playbackRate.value=1.41
  const chords=[162,243,324.8,408,486].map(f=>voice(f,.001,950))
  const delta=new T.Vector3(),axis=new T.Vector3(Math.cos(.24),0,Math.sin(.24))
  return {
    set(on){ctx.resume();master.gain.setTargetAtTime(on?.75:0,ctx.currentTime,.17)},
    update(mode,t,camera){
      const x=trainPosition(t),now=ctx.currentTime
      const local=new T.Matrix4().extractRotation(camera.matrixWorldInverse)
      let energy=0,side=0
      for(let i=0;i<10;i++){
        delta.set(cabPosition(i,t),.42,i<5?-20.43:-23.37).sub(camera.position)
        const gain=1/(1+delta.lengthSq()*.008)
        energy+=gain;side+=gain*delta.normalize().applyMatrix4(local).x
      }
      curb.pan.setTargetAtTime(side/energy,now,.084)
      tyres.level.setTargetAtTime(mode===2?0:.098*energy,now,.14)
      delta.set(-5.1,1.41,4.84).sub(camera.position)
      const kitchen=mode===2?0:1/(1+.12*delta.lengthSq())
      hatch.pan.setTargetAtTime(delta.normalize().applyMatrix4(local).x,now,.094)
      simmer.level.setTargetAtTime(kitchen*(.086+.023*Math.sin(t*3.617)),now,.14)
      extractor.level.setTargetAtTime(kitchen*.047,now,.14)
      delta.copy(axis).multiplyScalar(x);delta.z-=17;delta.y=6.46
      delta.sub(camera.position)
      const distance=delta.length(),radial=6*delta.normalize().dot(axis)
      const pitch=343/(343+radial)
      const envelope=mode===2?0:Math.exp(-((distance/42)**2))*(1-T.MathUtils.smoothstep(Math.abs(x),53,69))
      pan.pan.setTargetAtTime(delta.applyMatrix4(local).x,now,.08)
      train.level.setTargetAtTime(.79*envelope,now,.18)
      train.source.playbackRate.setTargetAtTime(pitch,now,.08)
      motor.source.frequency.setTargetAtTime(81.6*pitch,now,.08)
      motor.level.setTargetAtTime(.068*envelope,now,.14)
      rain.level.setTargetAtTime(mode===2?.016:.105,now,.5)
      chords.forEach(({level},i)=>level.setTargetAtTime(mode===2?.023*(1+Math.sin(t*.47+i*1.5)):.001,now,.2))
    }
  }
}

export function controls(camera,change){
  let mode=1,index=0,yaw=0,pitch=0,zoom=0,drag=null,sound,on=false
  const canvas=$('#view'),dialog=$('#journal'),tag=$('#tag'),trip=$('#trip')
  const target=new T.Vector3(),look=new T.Vector3(),eye=new T.Vector3(),project=new T.Vector3()
  const walking=$('#walk'),reduced=matchMedia('(prefers-reduced-motion: reduce)')
  let lens=-1,stop=0,tipTimer
  function announceLens(){
    const tip=$('#exposure')
    tip.textContent=(lens<0?'Wide':focalLengths[lens]+' mm')+'  ·  ƒ/'+stops[stop].toFixed(1)+'  ·  Centre AF'
    tip.hidden=false;clearTimeout(tipTimer)
    tipTimer=setTimeout(()=>{tip.hidden=true},1850)
  }
  let latest=0,start=null,free=false,pace=0,step=0
  const keys=new Set()
  const movement=['w','a','s','d','shift']
  function takeControl(){
    greeted=true;enter.hidden=true
    if(free)return
    setWalk(null)
    const angles=new T.Euler().setFromQuaternion(camera.quaternion,'YXZ')
    yaw=angles.y;pitch=angles.x;target.copy(camera.position);target.y=1.61
    free=true
  }
  // A mouse gesture captures the pointer once. Keep the camera where the
  // player left it when the browser releases the capture (including Esc).
  const enter=$('#enter'),pad=$('#stick'),stick={x:0,y:0}
  const ray=new T.Raycaster(),ground=new T.Plane(new T.Vector3(0,1,0),0)
  let padId=null,hover=false,route=[],standing=[],greeted=false
  function stopStick(){
    padId=null;stick.x=stick.y=0
    pad.firstElementChild.style.transform=''
  }
  function clear(){
    keys.clear();drag=null;route=[];stopStick()
  }
  function release(){
    hover=false;clear()
    if(document.pointerLockElement===canvas)document.exitPointerLock()
  }
  function aim(dx,dy,scale){
    yaw-=dx*scale
    pitch=T.MathUtils.clamp(pitch-dy*scale,-1.425,1.493)
  }
  function walkHere(x,y){
    takeControl()
    // Apply the same radial warp used by the post-processing lens.
    const u=x/innerWidth-.5,v=y/innerHeight-.5,f=2*(.865+.27*(u*u+v*v))
    ray.setFromCamera({x:u*f,y:-v*f},camera)
    const point=ray.ray.intersectPlane(ground,new T.Vector3())
    if(point)route=routeTo(target,point,standing)
  }
  document.addEventListener('pointerlockchange',()=>{
    hover=false;clear()
    if(document.pointerLockElement===canvas)takeControl()
  })
  document.addEventListener('pointerlockerror',()=>{hover=free&&!dialog.open&&!trip.open})
  document.addEventListener('mousemove',e=>{
    if(!free||dialog.open||trip.open)return
    if(document.pointerLockElement===canvas||(hover&&e.target===canvas)){
      aim(e.movementX,e.movementY,.00225*camera.fov/66)
    }
  })
  canvas.oncontextmenu=e=>e.preventDefault()
  canvas.onpointerdown=e=>{
    if(!document.body.dataset.ready)return
    takeControl()
    if(e.pointerType==='touch'||e.pointerType==='pen'){
      if(drag)return
      canvas.setPointerCapture(e.pointerId)
      drag={id:e.pointerId,x:e.clientX,y:e.clientY,travel:0}
    }else if(e.button===2){
      const locked=document.pointerLockElement===canvas
      walkHere(locked?innerWidth/2:e.clientX,locked?innerHeight/2:e.clientY)
    }else if(e.button===0){
      route=[]
      if(document.pointerLockElement!==canvas){
        // Embedded browsers can deny pointer lock. In that case motion
        // over the canvas still turns the camera without holding a button.
        try{
          if(canvas.requestPointerLock)canvas.requestPointerLock()?.catch(()=>{hover=free})
          else hover=true
        }catch{hover=true}
      }
    }
  }
  canvas.onpointermove=e=>{
    if(e.pointerId!==drag?.id)return
    const dx=e.clientX-drag.x,dy=e.clientY-drag.y
    drag.travel+=Math.hypot(dx,dy);drag.x=e.clientX;drag.y=e.clientY
    aim(dx,dy,2.93/Math.min(innerWidth,innerHeight))
  }
  canvas.onpointerup=e=>{
    if(e.pointerId!==drag?.id)return
    if(drag.travel<7&&padId===null)walkHere(e.clientX,e.clientY)
    drag=null
  }
  canvas.onlostpointercapture=e=>{if(e.pointerId===drag?.id)drag=null}
  function steer(e){
    if(padId!==e.pointerId)return
    const rect=pad.getBoundingClientRect(),radius=rect.width*.37
    const x=e.clientX-rect.left-rect.width/2,y=e.clientY-rect.top-rect.height/2
    const size=Math.max(radius,Math.hypot(x,y))
    stick.x=x/size;stick.y=y/size
    pad.firstElementChild.style.transform='translate('+stick.x*radius+'px,'+stick.y*radius+'px)'
  }
  pad.onpointerdown=e=>{
    if(padId!==null)return
    takeControl();route=[];padId=e.pointerId
    pad.setPointerCapture(padId);steer(e)
  }
  pad.onpointermove=steer
  pad.onlostpointercapture=e=>{if(e.pointerId===padId)stopStick()}
  pad.hidden=false
  addEventListener('blur',release)
  document.addEventListener('visibilitychange',release)
  addEventListener('keyup',e=>keys.delete(e.key.toLowerCase()))
  function setWalk(when){
    start=when
    enter.hidden=greeted||start!==null
    const label=start===null?'Start guided tour':'Stop guided tour'
    walking.setAttribute('aria-pressed',start!==null)
    walking.setAttribute('aria-label',label)
    walking.title=label+' (G)'
  }
  walking.onclick=()=>{
    if(start!==null){takeControl();return}
    view(0);setWalk(latest)
  }
  function view(i,instant=false){
    release();free=false;pace=0;step=0
    if(start!==null)setWalk(null)
    index=(i+scenes.length)%scenes.length
    const active=scenes[index]
    $('.index').textContent='0'+(index+1);$('h1').textContent=active.name
    target.fromArray(active.pos);look.fromArray(camera.aspect<.9?active.mobile:active.look)
    if(camera.aspect<.9){
      if(!index)target.z=12.8
      if(index===2)target.x-=2.82
    }
    if(instant){camera.position.copy(target);eye.copy(look)}
    yaw=pitch=zoom=0;lens=-1;stop=0
  }
  function layer(i){
    mode=i
    document.querySelectorAll('nav button').forEach((b,j)=>b.setAttribute('aria-pressed',j===mode))
    change(mode)
  }
  function show(){
    const words=[...notes[mode]]
    if(index===3&&mode!==2){
      words[0]='After the last call'
      words[1]='Booth 01 became a soup counter when spatial calls moved into glasses. The kitchen still uses the old condenser to heat its stock.'
      words[2]='Couriers stop here between depot runs. Look across the plaza for the parcel counter under the red awning.'
      words[3]=mode===1?'Go to North Loop':'View the AR layer'
    }
    if(index===1&&mode===1){
      words[0]='Beneath the line'
      words[1]='The route in your lenses bends around a temporary queue at the entrance. Everyone sees a slightly different path, so a crowd can move without being fenced into lanes.'
      words[2]='A person without lenses follows the orange light along the beam. Station staff can open another platform when walking speeds begin to fall.'
      words[3]='Visit Signal Court'
    }
    ;['h2','#story','#detail','#act'].forEach((s,i)=>$(s).textContent=words[i])
    dialog.showModal()
  }
  $('#act').onclick=()=>{dialog.close();if(mode===1)view(index===1?2:1);else layer(mode===0?1:0)}
  $('#notes').onclick=()=>{release();show()};tag.onclick=()=>{release();trip.showModal()}
  $('#dismiss').onclick=()=>trip.close()
  for(const d of [trip,dialog])d.onclick=e=>{if(e.target===d&&e.clientX<d.getBoundingClientRect().left)d.close()}
  trip.querySelectorAll('.option').forEach((btn,i)=>btn.onclick=()=>{
    shelter.value=i
    trip.querySelectorAll('.option').forEach((b,j)=>b.setAttribute('aria-pressed',j===i))
    $('#tag small').textContent=i?'SHELTERED':'DIRECT'
    trip.close()
  })
  $('#close').onclick=()=>dialog.close()
  $('#prev').onclick=()=>view(index-1);$('#next').onclick=()=>view(index+1)
  document.querySelectorAll('nav button').forEach((b,i)=>b.onclick=()=>layer(i))
  $('#audio').onclick=()=>{
    sound??=soundscape();sound.set(on=!on)
    $('#audio').setAttribute('aria-pressed',on)
    $('#audio').title=on?'Mute sound':'Enable sound'
    $('#audio').setAttribute('aria-label',$('#audio').title)
  }
  if(!document.fullscreenEnabled)$('#full').hidden=true
  $('#full').onclick=()=>document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen()
  document.onfullscreenchange=()=>{
    $('#full').title=document.fullscreenElement?'Exit fullscreen':'Fullscreen'
    $('#full').setAttribute('aria-label',$('#full').title)
  }
  addEventListener('keydown',e=>{
    if(dialog.open||trip.open||e.metaKey||e.ctrlKey||e.altKey)return
    const key=e.key.toLowerCase()
    if(movement.includes(key)){
      if(key!=='shift'){takeControl();route=[];e.preventDefault()}
      keys.add(key)
    }
    if(!e.repeat&&key==='g')walking.click()
    if(e.key==='ArrowLeft')view(index-1)
    if(e.key==='ArrowRight')view(index+1)
    if(['1','2','3'].includes(e.key))layer(+e.key-1)
    if(e.key.toLowerCase()==='h')document.body.classList.toggle('clean')
    if(e.key==='Escape'){document.body.classList.remove('clean');release()}
    if(key==='r')view(index)
    if(!e.repeat&&key==='c'){
      lens=lens===focalLengths.length-1?-1:lens+1
      zoom=0;announceLens()
    }
    if(!e.repeat&&(key==='['||key===']')){
      stop=(stop+(key==='['?1:-1)+stops.length)%stops.length
      announceLens()
    }
  })
  canvas.onwheel=e=>zoom=T.MathUtils.clamp(zoom+e.deltaY*.026,-24,12)
  addEventListener('resize',()=>{if(start===null&&!free)view(index,true)})
  view(0,true)
  const guided=new URLSearchParams(location.search).has('walk')
  if(guided)setWalk(0)
  return {view,layer,update(t,dt,snap,people){
    const ease=snap?1:1-Math.exp(-dt*5)
    latest=t;standing=people??[]
    const motion=reduced.matches||drag?0:1
    if(guided&&snap&&!free)setWalk(0)
    if(start!==null){
      const elapsed=t-start
      if(elapsed>=duration)view(1)
      else {
        walk(elapsed,target,look,motion,camera.aspect<.9)
        const place=elapsed<5?0:elapsed<11?3:elapsed<15?0:elapsed<25?2:1
        if(place!==index){
          index=place
          $('.index').textContent='0'+(place+1);$('h1').textContent=scenes[place].name
        }
      }
    }
    const sway=.032*Math.sin(t*1.24)+.004*Math.sin(t*6.84)
    const lift=.018*Math.sin(t*1.92)+.0036*Math.cos(t*8.91)
    if(free){
      if(dialog.open||trip.open)clear()
      const d=route.length?follow(target,route,dt,standing):advance(target,keys,yaw,dt,standing,stick)
      step+=d*4.22
      pace=T.MathUtils.lerp(pace,d>.0001?1:0,1-Math.exp(-dt*13))
      camera.position.copy(target)
      camera.position.y+=motion*(lift*.4+.022*pace*Math.sin(2*step))
      camera.rotation.set(pitch,yaw,motion*pace*.009*Math.sin(step),'YXZ')
    }else{
      const pose=target.clone().addScaledVector(new T.Vector3(sway,lift,.019*Math.cos(1.67*t)),motion)
      camera.position.lerp(pose,ease);eye.lerp(look,ease)
      camera.lookAt(eye);camera.rotateY(yaw);camera.rotateX(pitch)
      camera.rotateZ(motion*(.007*Math.sin(t*.94)+.002*Math.sin(t*4.37)+.00062*Math.cos(t*10.3)))
    }
    const base=lens<0?(mode===2?71:66):toFov(focalLengths[lens])
    camera.fov=T.MathUtils.lerp(camera.fov,T.MathUtils.clamp(base+zoom,toFov(100),83),ease)
    aperture.value=stops[stop]
    camera.updateProjectionMatrix();camera.updateMatrixWorld()
    project.set(2.07,4.66,1.15).project(camera)
    const x=(1+project.x)*innerWidth*.5,y=(1-project.y)*innerHeight*.5
    tag.hidden=project.z>1||project.z<0||start!==null||mode!==1||(!free&&index!==0)||x<(innerWidth>840?239:165)||x>innerWidth-20||y<134||y>innerHeight-140
    tag.style.left=x+'px';tag.style.top=y+'px'
    $('time').textContent=new Date(1000*(23*3600+47*60+t)).toISOString().slice(11,19)
    attention.value=T.MathUtils.lerp(attention.value,!snap&&(tag.matches(':hover')||trip.open)?1:0,ease)
    sound?.update(mode,t,camera)
  }}
}
