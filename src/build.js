import * as T from 'three/webgpu'
import {positionWorld,normalWorld,vec3,vec2,smoothstep,mix} from 'three/tsl'
import {irradiance} from './radiance.js'
import {grain} from './optics.js'
export const c=(col,gain=1)=>new T.Color(col).multiplyScalar(gain)
export function group(parent,x=0,y=0,z=0){
  const g=new T.Group()
  g.position.set(x,y,z);parent.add(g)
  return g
}
export function mesh(parent,geo,mat,x=0,y=0,z=0){
  const obj=new T.Mesh(geo,mat)
  obj.position.set(x,y,z);parent.add(obj)
  return obj
}
export const material=(color,gain=1)=>new T.MeshBasicMaterial({color:c(color,gain)})
const unit=new T.BoxGeometry(),shell=new T.MeshBasicNodeMaterial()
// Vertical runoff, aggregate and warm bounce at the booth entrance.
const surface=vec2(positionWorld.x.add(positionWorld.z),positionWorld.y.add(positionWorld.z.mul(normalWorld.y)))
const runoff=grain(surface.mul(vec2(.19,.021))).a
const patina=grain(surface.mul(.095)),speck=grain(surface.mul(.37))
const weather=patina.a.mul(.52).add(runoff.mul(.84),patina.b.mul(.17),speck.g.mul(.17),.134)
const level=smoothstep(.04,.62,positionWorld.y).mul(.6).add(.4)
const bounce=irradiance()
const incident=bounce.rgb.mul(2.37).add(vec3(.44,.52,.62)).mul(bounce.a.mul(.71).add(.29))
shell.colorNode=vec3(1).mul(normalWorld.y.mul(.28).add(normalWorld.x.mul(.18)).add(.82))
  .mul(weather,level,incident.min(2.18))
  .mul(mix(vec3(1),vec3(1.32,.97,.71),smoothstep(2,6,positionWorld.x.negate()).mul(smoothstep(2,6,positionWorld.y).oneMinus())))
export function builder(parent){
  const matrices=[],colors=[],obj=new T.Object3D()
  function box(x,y,z,w,h,d,col,gain=1,ry=0,rz=0){
    obj.position.set(x,y,z);obj.scale.set(w,h,d);obj.rotation.set(0,ry,rz)
    obj.updateMatrix()
    matrices.push(obj.matrix.clone());colors.push(c(col,gain))
  }
  function finish(){
    const blocks=new T.InstancedMesh(unit,shell,matrices.length)
    matrices.forEach((m,i)=>{blocks.setMatrixAt(i,m);blocks.setColorAt(i,colors[i])})
    parent.add(blocks)
    return blocks
  }
  return {box,finish}
}
export function canvasMap(w,h,paint){
  const canvas=document.createElement('canvas')
  canvas.width=w;canvas.height=h
  paint(canvas.getContext('2d'),w,h)
  const map=new T.CanvasTexture(canvas)
  map.colorSpace=T.SRGBColorSpace;map.anisotropy=4
  return map
}
export function sign(parent,x,y,z,w,h,paint,gain=2,ry=0){
  const mat=new T.MeshBasicMaterial({map:canvasMap(1024,Math.round(1024*h/w),paint),color:c(0xffffff,gain),transparent:true,depthWrite:false,side:T.DoubleSide})
  const obj=mesh(parent,new T.PlaneGeometry(w,h),mat,x,y,z)
  obj.rotation.y=ry
  return obj
}
const gradient=canvasMap(128,128,ctx=>{
  const f=ctx.createRadialGradient(64,64,0,64,64,64)
  ;[1,.48,.24,.125,.066,.038,.023,.012,.006,.002,0].forEach((a,i)=>f.addColorStop(i/10,'rgba(255,255,255,'+a+')'))
  ctx.fillStyle=f;ctx.fillRect(0,0,128,128)
})
export function glow(parent,x,y,z,w,h,color,power=1){
  const obj=new T.Sprite(new T.SpriteMaterial({map:gradient,color:c(color,power),blending:T.AdditiveBlending,transparent:true,depthWrite:false,fog:false}))
  obj.position.set(x,y,z);obj.scale.set(w,h,1);parent.add(obj)
  return obj
}
export function disk(parent,x,y,z,r,h,col,gain=1){
  return mesh(parent,new T.CylinderGeometry(r,r,h,96),material(col,gain),x,y,z)
}
export function ring(parent,x,y,z,r,w,col,gain=1,len=Math.PI*2){
  const obj=mesh(parent,new T.RingGeometry(r-w,r,180,1,0,len),material(col,gain),x,y,z)
  obj.material.side=T.DoubleSide
  obj.rotation.x=-Math.PI/2
  return obj
}
