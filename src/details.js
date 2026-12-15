import {finishMap,unpackNormal} from './finishes.js'
import * as T from 'three/webgpu'
import {cameraViewMatrix,texture,uv,vec2,vec3,fract,floor,smoothstep,positionWorld,cameraPosition,normalWorld} from 'three/tsl'
import {clock,grain} from './optics.js'

// Small batcher for turned and bent parts. One draw per pattern and finish.
export function batch(parent,geometry,material){
  const transforms=[],colors=[],temp=new T.Object3D()
  function add(x,y,z,w,h,d,color=0xffffff,rx=0,ry=0,rz=0){
    temp.position.set(x,y,z);temp.scale.set(w,h,d);temp.rotation.set(rx,ry,rz)
    temp.updateMatrix();transforms.push(temp.matrix.clone());colors.push(new T.Color(color))
  }
  add.finish=()=>{
    if(!transforms.length)return
    const set=new T.InstancedMesh(geometry,material,transforms.length)
    transforms.forEach((m,i)=>{set.setMatrixAt(i,m);set.setColorAt(i,colors[i])})
    set.userData.mobile=true // Exclude curved detail from the box proxy used for baking.
    parent.add(set)
    return set
  }
  return add
}

// A second layer of glass in front of the actual room. Trace against an
// opposing street wall. Displace the reflected ray in streaks of condensate.
export function glazing(){
  const m=new T.MeshBasicNodeMaterial({transparent:true,depthWrite:false})
  const beads=texture(finishMap('glass'),uv().mul(vec2(3,2)))
  const relief=unpackNormal(beads,.19).transformDirection(cameraViewMatrix)
  const v=positionWorld.sub(cameraPosition).normalize(),r=v.reflect(relief)
  const incidence=v.dot(relief).abs()
  const u=positionWorld.x.add(positionWorld.z)
  const runs=grain(vec2(u.mul(.68),positionWorld.y.mul(.028).add(clock.mul(.025))))
  const projected=positionWorld.add(r.mul(15).div(incidence.max(.16)))
  const p=vec2(projected.x.mul(normalWorld.z).sub(projected.z.mul(normalWorld.x)),projected.y)
    .div(vec2(3.7,3.18)).add(runs.a.sub(.5).mul(.21))
  const other=grain(floor(p).add(.5).div(512)).level(0)
  const window=fract(p)
  const lights=smoothstep(.58,.85,other.r).mul(smoothstep(.12,.19,window.x),smoothstep(.38,.75,window.y),smoothstep(.91,.98,window.y).oneMinus())
  const red=projected.y.sub(7).abs().mul(-.31).exp().mul(fract(p.x.mul(.46)).sub(.5).abs().mul(-12).exp())
  m.colorNode=vec3(.025,.061,.087).add(vec3(.36,.64,.9).mul(lights),vec3(1.6,.13,.035).mul(red))
  m.opacityNode=incidence.oneMinus().pow(4).mul(.51).add(.083,beads.b.mul(.19),runs.a.mul(.12),smoothstep(.72,.86,runs.a).mul(.27))
  return m
}
