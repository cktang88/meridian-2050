import * as T from 'three/webgpu'
import {Fn,attribute,positionLocal,positionWorld,normalView,normalWorld,vec3,sin,cos,fract,smoothstep,mix,abs,dot,uv,uniform} from 'three/tsl'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {MeshSurfaceSampler} from 'three/addons/math/MeshSurfaceSampler.js'
import {clock,hash,stream} from './optics.js'
import {group,mesh,ring,glow,builder} from './build.js'

const aqua=0x68f7f0,rand=stream(508)
export const attention=uniform(0),shelter=uniform(0)
export async function presence(parent){
  const file=await new GLTFLoader().loadAsync('./scan.glb')
  const scan=file.scene.getObjectByProperty('isMesh',true)
  const portrait=group(parent,3.55,3.59,0)
  portrait.scale.setScalar(.741)
  const mat=new T.MeshBasicNodeMaterial({transparent:true,side:T.FrontSide,depthWrite:true})
  const n=normalWorld,p=positionLocal,scanY=positionWorld.y.add(clock.mul(.042))
  const ripple=sin(scanY.mul(260)).mul(.32).add(.68)
  const pattern=hash(p.xy.mul(136).floor())
  const strength=Fn(()=>{
    const front=normalView.z.max(0)
    const key=dot(n,vec3(-.62,.58,.53)).max(0)
    const edge=front.oneMinus().pow(3)
    const brush=smoothstep(.91,1,fract(scanY.mul(.46).sub(clock.mul(.15))))
    return key.pow(2).mul(.67).add(edge.mul(1.06),.033,brush.mul(.17),attention.mul(.24)).mul(smoothstep(-3.95,-1.34,p.y))
  })()
  mat.colorNode=vec3(.018,.092,.118).add(vec3(.133,1.24,1.68).mul(strength,ripple,pattern.mul(.86).add(.41)))
  mat.opacityNode=smoothstep(-3.9,-1.27,p.y).mul(.952).add(.014)
  mesh(portrait,scan.geometry,mat).renderOrder=1
  const sampler=new MeshSurfaceSampler(scan).setRandomGenerator(rand).build()
  const a=[],j=[],colors=[],pt=new T.Vector3(),nm=new T.Vector3()
  for(let i=0;i<156000;i++){
    sampler.sample(pt,nm)
    const fly=rand()**13
    a.push(...pt.toArray())
    const range=1+Math.max(0,-pt.z)*1.6
    j.push(fly*range,rand()*6.28,rand())
    colors.push((.18+rand()**3*2)*Math.max(.19,nm.y*.5+nm.z*.44+.4))
  }
  const cloud=new T.BufferGeometry()
  cloud.setAttribute('position',new T.Float32BufferAttribute(a,3))
  cloud.setAttribute('drift',new T.Float32BufferAttribute(j,3))
  cloud.setAttribute('light',new T.Float32BufferAttribute(colors,1))
  const dust=new T.PointsNodeMaterial({blending:T.AdditiveBlending,depthWrite:false,transparent:true})
  const drift=attribute('drift','vec3'),wave=drift.y.add(clock.mul(.65))
  dust.positionNode=p.add(vec3(sin(wave),cos(wave.mul(1.7)).mul(.58),drift.z.negate().mul(1.55)).mul(drift.x,attention.add(1)))
  dust.colorNode=vec3(.097,.58,.79).mul(attribute('light','float'),sin(wave.mul(5)).mul(.37).add(.66),smoothstep(-4,-1.8,p.y))
  const particles=new T.Points(cloud,dust)
  particles.renderOrder=2;portrait.add(particles)
  glow(parent,3.75,3.55,-1,10,10,aqua,.24)
  const dial=group(parent,3.55,.34,0)
  for(let i=0;i<20;i++){
    const obj=ring(dial,0,i*.006,0,1.55+rand()*.65,.005+rand()*.021,aqua,1.2+rand()*2,rand()*2.5)
    obj.rotation.z=rand()*6.28
  }
  const {box,finish}=builder(dial)
  for(let i=0;i<240;i++){
    const angle=i*Math.PI/120
    box(2.32*Math.sin(angle),0,2.32*Math.cos(angle),.013,.025,i%10?.06:.23,aqua,2,angle)
  }
  finish()
  for(const x of [2.34,3.55,4.78])glow(parent,x,.41,1.1,3,1,aqua,.8)
  return t=>{
    portrait.rotation.y=-.94+Math.sin(t*.27)*.13+attention.value*.26
    portrait.rotation.x=.08+Math.sin(t*.44)*.022
    portrait.position.y=3.59+.055*Math.sin(t*.68)
    dial.rotation.y=t*.09
  }
}

export function rain(scene){
  const a=[],speed=[]
  for(let i=0;i<8200;i++){
    const x=rand()*48-24,y=rand()*21,z=15-rand()*44,r=rand()
    a.push(x,y,z,x,y,z);speed.push(r,0,r,1)
  }
  const geometry=new T.BufferGeometry()
  geometry.setAttribute('position',new T.Float32BufferAttribute(a,3))
  geometry.setAttribute('seed',new T.Float32BufferAttribute(speed,2))
  const mat=new T.LineBasicNodeMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,fog:false})
  const s=attribute('seed','vec2')
  const h=fract(positionLocal.y.sub(clock.mul(s.x.mul(4).add(9))).div(21)).mul(21)
  mat.positionNode=vec3(positionLocal.x.add(h.mul(.106),s.y.mul(.014)),h.add(s.y.mul(.138)),positionLocal.z)
  const canopy=smoothstep(-4.78,-4.32,positionLocal.x).mul(smoothstep(6.88,7.21,positionLocal.x).oneMinus())
  const lower=smoothstep(3.79,4.24,h)
  const warm=smoothstep(.4,5.4,positionLocal.x.negate())
  mat.colorNode=mix(vec3(.37,.68,.87),vec3(1,.42,.13),warm)
  mat.opacityNode=s.x.pow(3).mul(.193,mix(canopy,1,lower))
  scene.add(new T.LineSegments(geometry,mat))
  // The bent gutter spills at the panel joints. Free fall accelerates.
  const runoff=[],timing=[]
  for(let i=0;i<1310;i++){
    const z=[6.27,2.54,-.93,-4.4,-11.56][i%5]+(rand()-.5)**3*1.4
    const x=-4.37+(rand()-.5)*.11
    const f=rand(),length=.022+rand()*.16
    runoff.push(x,4,z,x,4,z);timing.push(f,0,f,length)
  }
  const geom=new T.BufferGeometry()
  geom.setAttribute('position',new T.Float32BufferAttribute(runoff,3))
  geom.setAttribute('timeLength',new T.Float32BufferAttribute(timing,2))
  const m=new T.LineBasicNodeMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,fog:false})
  const a0=attribute('timeLength','vec2'),age=fract(clock.mul(1.093).add(a0.x))
  const fall=age.mul(age).mul(4)
  m.positionNode=positionLocal.add(vec3(fall.mul(.036),fall.negate().add(age.mul(a0.y)),0))
  m.colorNode=vec3(1,.51,.18)
  m.opacityNode=sin(a0.x.mul(383)).abs().pow(2).mul(.24)
  const gutter=new T.LineSegments(geom,m)
  gutter.frustumCulled=false
  scene.add(gutter)
}

export function path(parent){
  const m=new T.MeshBasicNodeMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending})
  const x=uv().x.sub(.5),y=uv().y.mul(17)
  const pulse=fract(y.sub(clock.mul(.95)))
  const v=abs(pulse.add(x.abs().mul(.52)).sub(.55))
  const dash=smoothstep(.03,.065,v).oneMinus().mul(smoothstep(.21,.25,abs(x)).oneMinus())
  m.colorNode=mix(vec3(.27,1.31,1.02),vec3(1.54,.71,.13),shelter)
  m.opacityNode=dash.mul(.93).add(smoothstep(0,.018,abs(x.abs().sub(.46))).oneMinus().mul(.58),.042)
  const obj=mesh(parent,new T.PlaneGeometry(1.19,21,1,100),m,-.5,.023,-4.5)
  const pos=obj.geometry.attributes.position
  obj.rotation.x=-Math.PI/2
  const row=new Float32Array(101),goal=new Float32Array(101)
  const ease=T.MathUtils.smoothstep
  // Predict pedestrian crossings, then limit curvature along the route.
  return (walkers,dt,snap)=>{
    for(let i=0;i<101;i++){
      const z=-15+i*.21
      const cover=ease(z,-15,-8)*(1-ease(z,-3.5,4))
      const x=Math.sin((z+4.5)*-.265)*.72*(1-shelter.value)-shelter.value*cover*2.86
      let bend=0
      for(const {obj,speed,sign,vz=0} of walkers){
        const dz=obj.position.z+vz*1.6-z
        if(Math.abs(dz)>3)continue
        const dx=x-.5-obj.position.x-speed*sign*1.6
        bend+=1.19*Math.tanh(dx*3)*Math.exp(-dx*dx*.76-dz*dz*.51)
      }
      goal[i]=Math.max(-3.1,x+Math.tanh(bend))
    }
    for(let i=0;i<=100;i++){
      let q=0
      for(let j=-6;j<=6;j++)q+=goal[Math.max(0,Math.min(100,i+j))]/13
      row[i]+=(q-row[i])*(snap?1:1-Math.exp(-dt*4))
      pos.setX(i*2,row[i]-.595);pos.setX(i*2+1,row[i]+.595)
    }
    pos.needsUpdate=true
  }
}

export function tide(parent){
  const geo=new T.BufferGeometry(),a=[],idx=[]
  for(let j=0;j<340;j++)for(let i=0;i<=280;i++){
    a.push(i/280*82-41,0,5-j*.18)
    if(i)idx.push(a.length/3-2,a.length/3-1)
  }
  geo.setAttribute('position',new T.Float32BufferAttribute(a,3))
  geo.setIndex(idx)
  const mat=new T.LineBasicNodeMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,fog:false})
  const p=positionLocal,t=clock.mul(.46)
  const y=sin(p.x.mul(.26).add(p.z.mul(.33),t)).mul(1.62).add(cos(p.z.mul(.48).sub(t)).mul(.8),sin(p.x.mul(.6).sub(t.mul(2))).mul(.5))
  const elevation=y.add(3.3).mul(smoothstep(1,16,p.z.negate().add(p.x.abs().mul(.89))))
  mat.positionNode=vec3(p.x,elevation,p.z)
  mat.colorNode=mix(vec3(.04,.38,.64),vec3(1,.33,.08),smoothstep(3.2,5.6,positionWorld.y))
  mat.opacityNode=sin(positionWorld.z.mul(11)).mul(.16).add(.31)
  const obj=new T.LineSegments(geo,mat)
  obj.frustumCulled=false;parent.add(obj)
  const core=group(parent,2.2,7.7,-16)
  for(let i=0;i<80;i++){
    const radius=3.48+Math.sin(i*.18)*.58
    ring(core,0,0,0,radius,.006,i%5===0?0xffaf64:0x7be6ff,2.7,5.04).rotation.set(i*.034,i*.08,i*.21)
  }
  glow(core,0,0,0,14,14,0x21aeff,.68)
  const stars=new T.BufferGeometry(),points=[]
  for(let i=0;i<10500;i++)points.push(rand()*150-75,rand()**2*48+2,rand()*85-70)
  stars.setAttribute('position',new T.Float32BufferAttribute(points,3))
  const frost=new T.PointsNodeMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending})
  frost.colorNode=vec3(.49,.84,1.16).mul(sin(clock.add(positionLocal.x.mul(334))).mul(.5).add(.5).pow(8))
  const sky=new T.Points(stars,frost)
  parent.add(sky)
  return t=>{sky.rotation.y=t*.017;core.rotation.set(t*.12,t*.19,t*.15)}
}

export function telemetry(parent){
  const g=group(parent,3.55,4.47,-.31),a=[],signal=[]
  for(let i=0;i<670;i++){
    const u=i/670*Math.PI*2
    if(Math.sin(3*u)>.5||Math.cos(u)<-.7)continue
    const sz=i%23===0?.134:i%4===0?.071:.026
    const r=2.35+.074*Math.cos(u*3)
    for(let k of [0,1]){
      a.push(Math.cos(u)*(r+sz*k),Math.sin(u)*(r+sz*k),Math.sin(2*u)*.69)
      signal.push(.51+k*.49)
    }
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(a,3))
  geo.setAttribute('signal',new T.Float32BufferAttribute(signal,1))
  const mat=new T.LineBasicNodeMaterial({transparent:true,blending:T.AdditiveBlending,depthWrite:false})
  const u=positionLocal.y.mul(12).add(clock.mul(2.4))
  mat.colorNode=vec3(.32,.94,1.0).mul(attribute('signal','float'),sin(u).mul(.29).add(.71))
  g.add(new T.LineSegments(geo,mat))
  const threads=[],seeds=[]
  for(let i=0;i<1600;i++){
    const angle=rand()*Math.PI*2,radius=1.17+rand()*1.23
    const x=radius*Math.sin(angle),z=radius*Math.cos(angle)
    const y=rand(),l=rand()**4
    threads.push(x,y,z,x,y,z);seeds.push(l,0,l,1)
  }
  const strands=new T.BufferGeometry()
  strands.setAttribute('position',new T.Float32BufferAttribute(threads,3))
  strands.setAttribute('seed',new T.Float32BufferAttribute(seeds,2))
  const s=attribute('seed','vec2')
  const f=new T.LineBasicNodeMaterial({transparent:true,blending:T.AdditiveBlending,depthWrite:false})
  const h=fract(positionLocal.y.sub(clock.mul(s.x.add(.2)).mul(.17)))
  f.positionNode=vec3(positionLocal.x,h.mul(2.1).add(s.y.mul(s.x.mul(.48).add(.03))),positionLocal.z)
  f.colorNode=vec3(.09,1.5,1.63).mul(h.oneMinus(),s.y.oneMinus().pow(3),s.x.mul(.36).add(.35))
  const lines=new T.LineSegments(strands,f)
  lines.position.set(3.55,.35,0);parent.add(lines)
  return t=>{g.rotation.set(.14,.39+Math.sin(t*.3)*.18,t*.091);lines.rotation.y=t*.037}
}
