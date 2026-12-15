import * as T from 'three'
import { center } from './layout.js'

export function bindControls({canvas,nav,pivot,pose,render,caps,camera,mode}) {
  const clamp=T.MathUtils.clamp
  const down=new Map(), pressed=new Map(), held=new Set()
  const switches=new Map(caps.map(cap=>[cap.name,cap]))
  const pointer=new T.Vector2()
  const ray=new T.Raycaster()
  const plane=new T.Plane(new T.Vector3(0,1,0),-103)
  const aim=(x,y)=>{
    pointer.set(2*x/innerWidth-1,1-2*y/innerHeight)
    ray.setFromCamera(pointer,camera())
    return ray.ray.intersectPlane(plane,new T.Vector3())
  }
  let frame=0, previous=0
  function draw(){
    if(!frame)frame=requestAnimationFrame(step)
  }
  function step(time) {
    frame=0
    const dt=Math.min(.053,(time-previous)*.001)
    previous=time
    for(const [cap,until] of pressed) {
      const goal=held.has(cap)||time<until?86:100
      cap.position.y=T.MathUtils.lerp(cap.position.y,goal,1-Math.exp(-dt*54))
      if(Math.abs(cap.position.y-goal)<.045) {
        cap.position.y=goal
        if(goal===100) pressed.delete(cap)
      } else draw()
      if(time<until)draw()
    }
    render()
  }
  function press(cap,hold=false) {
    if(!cap)return
    if(hold) held.add(cap)
    pressed.set(cap,performance.now()+115)
    draw()
  }
  function bounds() {
    pivot.x=clamp(pivot.x,center-648,center+648)
    pivot.z=clamp(pivot.z,100,594)
  }
  function zoom(ratio,x,y) {
    const prev=pose.zoom
    pose.zoom=clamp(prev*ratio,mode()==='desk'?.77:.53,mode()==='detail'?5.5:3.8)
    const at=aim(x,y)
    if(at && pose.zoom>1) {
      pivot.lerp(at,1-prev/pose.zoom)
      pivot.y=82
      bounds()
    }
    draw()
  }
  canvas.onwheel=e=>{
    e.preventDefault()
    zoom(Math.exp(-clamp(e.deltaY*(e.deltaMode===1?.035:.0013),-.45,.45)),e.clientX,e.clientY)
  }
  canvas.oncontextmenu=e=>e.preventDefault()
  canvas.onpointerdown=e=>{
    canvas.setPointerCapture(e.pointerId)
    down.set(e.pointerId,{x:e.clientX,y:e.clientY,drag:false,pan:e.button!==0||e.shiftKey})
    if(down.size>1) for(const target of down.values())target.drag=true
  }
  canvas.onpointermove=e=>{
    const t=down.get(e.pointerId)
    if(!t)return
    const x=e.clientX,y=e.clientY,dx=x-t.x,dy=y-t.y
    if(!t.drag && Math.hypot(dx,dy)<3)return
    t.drag=true
    if(down.size>1 || t.pan) {
      const a=aim(t.x,t.y), b=aim(x,y)
      if(a && b)pivot.add(a.sub(b))
      bounds()
      if(down.size===2) {
        const other=[...down.values()].find(p=>p!==t)
        const span=Math.hypot(t.x-other.x,t.y-other.y)
        if(span>20) zoom(Math.hypot(x-other.x,y-other.y)/span,(x+other.x)/2,(y+other.y)/2)
      }
    } else {
      pose.yaw-=dx*.006
      if(mode()==='desk')pose.yaw=clamp(pose.yaw,-1.18,1.18)
      pose.tilt=clamp(pose.tilt+dy*.005,mode()==='desk'?.18:-1.38,mode()==='desk'?1.016:1.38)
    }
    t.x=x
    t.y=y
    draw()
  }
  canvas.onpointerup=e=>{
    const t=down.get(e.pointerId)
    down.delete(e.pointerId)
    if(!t||t.drag||t.pan)return
    aim(t.x,t.y)
    press(ray.intersectObjects(caps,false)[0]?.object)
  }
  canvas.onpointercancel=e=>down.delete(e.pointerId)
  window.addEventListener('keydown',e=>{
    if(e.altKey||e.metaKey||e.ctrlKey||e.repeat)return
    if(e.code==='KeyH' && e.shiftKey) {nav.hidden=!nav.hidden;return}
    if(e.code==='Tab'||e.target.tagName==='BUTTON'&&['Space','Enter'].includes(e.code))return
    if(switches.has(e.code)) {
      e.preventDefault()
      press(switches.get(e.code),true)
    }
  })
  window.addEventListener('keyup',e=>{held.delete(switches.get(e.code));draw()})
  window.addEventListener('blur',()=>{held.clear();down.clear();draw()})
}
