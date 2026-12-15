import {finishMap,unpackNormal} from './finishes.js'
import * as T from 'three/webgpu'
import {positionWorld,normalWorld,vec3,vec2,smoothstep,mix,attribute,texture,uv,normalGeometry,diffuseColor} from 'three/tsl'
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
const unit=new T.BoxGeometry(),shell=new T.MeshStandardNodeMaterial()
// Local box charts keep their metre scale through the instance transform.
// Width, height and depth travel with each piece, even on the moving train.
const extent=attribute('extent','vec4'),axis=normalGeometry.abs()
const size=vec2(mix(extent.x,extent.z,axis.x),mix(extent.y,extent.z,axis.y)).abs()
const chart=uv().mul(size)
const st=chart.add(vec2(extent.w.fract(),extent.w.fract().mul(3.82)))
const kind=extent.w.floor()
const metal=kind.equal(1).toFloat(),wood=kind.equal(2).toFloat(),paint=kind.equal(3).toFloat()
const stone=texture(finishMap('cast'),st.mul(1.35))
const brush=texture(finishMap('brush'),st.mul(2.65))
const oak=texture(finishMap('oak'),st.mul(vec2(.97,1.44)))
const coat=texture(finishMap('paint'),st.mul(2.3))
const pack=mix(mix(mix(stone,brush,metal),oak,wood),coat,paint)
// Taper the edge roll on distant and thin pieces to prevent sparkles.
const footprint=chart.fwidth().max(.00001)
const rim=smoothstep(vec2(0),vec2(.0037),size.sub(chart)).oneMinus()
  .sub(smoothstep(vec2(0),vec2(.0037),chart).oneMinus()).mul(smoothstep(.001,.008,footprint).oneMinus())
const runoff=grain(st.mul(vec2(.19,.021))).a
const patina=grain(st.mul(.095)),speck=grain(st.mul(.37))
const weather=patina.a.mul(.52).add(runoff.mul(.84),patina.b.mul(.17),speck.g.mul(.17),.134)
const level=smoothstep(.04,.62,positionWorld.y).mul(.6).add(.4)
const bounce=irradiance()
const incident=bounce.rgb.mul(2.37).add(vec3(.44,.52,.62)).mul(bounce.a.mul(.71).add(.29))
const wash=mix(vec3(1),vec3(1.32,.97,.71),smoothstep(2,6,positionWorld.x.negate()).mul(smoothstep(2,6,positionWorld.y).oneMinus()))
shell.colorNode=wash.mul(weather,level,pack.a.mul(.91).add(.348),.56)
shell.normalNode=unpackNormal(pack,.85,rim.mul(.34))
shell.roughnessNode=pack.b.add(runoff.mul(.174)).sub(normalWorld.y.max(0).mul(.115)).clamp(.19,.93)
shell.metalnessNode=metal.mul(.52).add(paint.mul(.061))
shell.emissiveNode=diffuseColor.rgb.mul(incident.min(2.18),normalWorld.y.mul(.21).add(normalWorld.x.mul(.17),.86),1.52)
shell.userData.finish='metric box charts'
const metals=new Set([0xc58b49,0x354146,0xa7b3b6,0x8b8777,0x526169,0x89999c,0x657379,0xa08769,0x7d7560,0x485259,0x659087,0x485466])
const woods=new Set([0x69402b,0x452619,0x473223,0x8f603b,0xb9804b,0x996237,0x534632,0x714e38,0x513524,0x702e1e,0x422720,0x352922])
export function builder(parent){
  const matrices=[],colors=[],sizes=[],obj=new T.Object3D()
  function box(x,y,z,w,h,d,col,gain=1,ry=0,rz=0){
    const finish=metals.has(col)?1:woods.has(col)?2:Math.min(w,h,d)<.18?3:0
    sizes.push(w,h,d,finish+((matrices.length*89+13)%997)/998)
    obj.position.set(x,y,z);obj.scale.set(w,h,d);obj.rotation.set(0,ry,rz)
    obj.updateMatrix()
    matrices.push(obj.matrix.clone());colors.push(c(col,gain))
  }
  function finish(){
    const cube=unit.clone()
    cube.setAttribute('extent',new T.InstancedBufferAttribute(new Float32Array(sizes),4))
    const blocks=new T.InstancedMesh(cube,shell,matrices.length)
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
