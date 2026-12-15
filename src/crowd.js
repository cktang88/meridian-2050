import * as T from 'three/webgpu'
import {loadAvatar,loadClipSet,AvatarAnimator,clipInfo,clipSkeletonFor} from 'rocketbox-threejs'
import {positionWorld} from 'three/tsl'
import {grain,stream} from './optics.js'
import {mesh,group,canvasMap} from './build.js'
import {cast,personURL} from './cast.js'

function wardrobe(avatar){
  for(const part of avatar.skinnedMeshes){
    const original=part.material
    const m=new T.MeshStandardNodeMaterial()
    const face=original.name.includes('head')
    m.map=original.map;m.normalMap=original.normalMap
    m.normalScale.copy(original.normalScale)
    m.roughnessNode=grain(positionWorld.xy.mul(1.27)).r.mul(.19).add(face?.43:.29)
    m.color.copy(original.color);m.side=original.side
    if(original.transparent){m.side=T.DoubleSide;m.alphaTest=.42}
    part.material=m
    // Skeletal facial tracks remain live. Omit unused visemes and ARKit targets.
    part.geometry.morphAttributes={}
    part.morphTargetInfluences=undefined
    part.morphTargetDictionary=undefined
    part.frustumCulled=false
  }
}
function lights(parent){
  parent.add(new T.HemisphereLight(0xacccff,0x374452,.43))
  const rim=new T.DirectionalLight(0x99e6ff,1.86)
  rim.position.set(1,1.44,-3);parent.add(rim)
  for(const [x,y,z,color,power,distance] of [
    [-5,3.1,2.35,0xffae63,13,7],[2.6,3.6,1.75,0x4ceeff,24,8],
    [-4.6,3.4,-6.1,0xffbc89,18,10],[1.4,4.16,-14,0xffd2a0,41,17]
  ]){
    const light=new T.PointLight(color,power,distance,2)
    light.position.set(x,y,z);parent.add(light)
  }
}
function umbrella(parent){
  const root=group(parent)
  const g=new T.LatheGeometry([[.644,0],[.59,.067],[.485,.139],[.313,.204],[.133,.232],[.039,.248],[0,.248]].map(p=>new T.Vector2(...p)),96)
  const pos=g.attributes.position
  for(let i=0;i<pos.count;i++){
    const arc=Math.sin(Math.floor(i/7)*Math.PI/12)
    pos.setY(i,pos.getY(i)+arc*arc*.028*(1-pos.getY(i)*4))
  }
  g.computeVertexNormals()
  mesh(root,g,new T.MeshStandardMaterial({side:T.DoubleSide,color:0x111923,roughness:.29}))
  const metal=new T.MeshStandardMaterial({color:0x485466,roughness:.33,metalness:.51})
  mesh(root,new T.CylinderGeometry(.007,.008,.96,10),metal,0,-.18,0)
  for(let i=0;i<8;i++){
    const joint=group(root)
    joint.rotation.y=i*Math.PI/4
    mesh(joint,new T.CylinderGeometry(.003,.003,.68,6),metal,0,.1,.32).rotation.x=-1.268
    mesh(joint,new T.SphereGeometry(.009,6,4),metal,0,0,.64)
  }
  return root
}

export async function crowd(parent){
  const r=stream(726)
  const [models,male,female]=await Promise.all([
    Promise.all(cast.map(f=>loadAvatar(personURL(f+'.glb')))),
    loadClipSet(personURL('rocketbox-anims-male.glb')),
    loadClipSet(personURL('rocketbox-anims-female.glb'))
  ])
  models.forEach(wardrobe);lights(parent)
  const actors=[],walkers=[]
  const shadowMap=canvasMap(96,96,ctx=>{
    const falloff=ctx.createRadialGradient(48,48,1,48,48,48)
    falloff.addColorStop(0,'rgba(0,0,0,.94)');falloff.addColorStop(.4,'rgba(0,0,0,.56)')
    falloff.addColorStop(1,'rgba(0,0,0,0)')
    ctx.fillStyle=falloff;ctx.fillRect(0,0,96,96)
  })
  const shadow=new T.MeshBasicMaterial({transparent:true,map:shadowMap,depthWrite:false})
  function place(model,x,z,heading,motion,canopy=false,scale=1){
    const avatar=models[model].clone()
    const obj=group(parent,x,.005,z)
    obj.add(avatar.scene);obj.rotation.y=heading;obj.scale.setScalar(scale)
    const clips=clipSkeletonFor(avatar)==='female'?female:male
    const clip=clips.clipFor(motion,avatar)
    const animator=new AvatarAnimator(avatar,{inPlace:true})
    const rate=.89+r()*.2,phase=clip.duration*r()
    animator.play(clip,{loop:true});animator.update(phase)
    const speed=(clipInfo(clip)?.speed??0)*rate*scale
    const hand=avatar.getBone('Bip01 R Hand')
    const cover=canopy?umbrella(obj):null
    const arm=avatar.getBone('Bip01 R UpperArm'),forearm=avatar.getBone('Bip01 R Forearm')
    const actor={obj,x,speed,sign:Math.sign(heading),animator,hand,cover,rate,phase,arm,forearm,avatar}
    if(speed)walkers.push(actor)
    actors.push(actor)
    mesh(obj,new T.PlaneGeometry(.93,1.18),shadow,0,.01,0).rotation.x=-Math.PI/2
  }
  place(0,-1.54,3.1,2.31,'idle_look_around',true,1.04)
  place(1,-4.56,2.21,-1.63,'phone_text')
  place(2,-1.29,-4.82,2.77,'idle_breathe')
  place(3,1.49,-3.79,-1.83,'idle_breathe')
  place(6,6.61,-1.67,-1.24,'idle')
  place(5,-3.05,-8.1,1.38,'talk')
  place(4,-1.94,-8.5,-1.13,'listen')
  place(1,3.14,-9,.77,'idle_breathe',true)
  place(8,4.27,-8.43,-1.79,'listen')
  for(let i=0;i<20;i++){
    const walk=i%3!==0
    const x=(r()-.5)*25,z=-10.4-i*.69
    const heading=walk?(i%2?-1:1)*Math.PI/2:r()*6.28
    const clip=walk?(i%4===1?'stroll':'walk'):(i%2?'idle':'idle_breathe')
    place(1+i%7,x,z,heading,clip,clip==='idle',.94+r()*.11)
  }
  const profiles=actors.slice(0,9).map(a=>profile(a.avatar))
  const grip=new T.Vector3(-.218,1.24,.235)
  function update(t){
    for(const actor of actors){
      const {obj,x,speed,sign,animator,rate,phase,cover}=actor
      animator.mixer.setTime(phase+t*rate)
      if(speed)obj.position.x=T.MathUtils.euclideanModulo(x+16+t*speed*sign,32)-16
      if(cover)carry(actor,grip)
    }
    return walkers
  }
  return {profiles,update}
}

// Two-bone IK. Constrain the elbow to a pole plane and keep both limb lengths.
function carry(actor,grip){
  const {obj,arm,forearm,hand,cover}=actor
  const shoulder=arm.getWorldPosition(new T.Vector3())
  const a=forearm.getWorldPosition(new T.Vector3()).distanceTo(shoulder)
  const b=hand.getWorldPosition(new T.Vector3()).distanceTo(forearm.getWorldPosition(new T.Vector3()))
  const target=obj.localToWorld(grip.clone())
  const ray=target.clone().sub(shoulder)
  const d=Math.min(ray.length(),a+b-.002)
  ray.normalize()
  const along=(d*d+a*a-b*b)/(2*d)
  const pole=new T.Vector3(-.9,-1,-.72).applyQuaternion(obj.quaternion)
  pole.addScaledVector(ray,-pole.dot(ray)).normalize()
  const elbow=shoulder.clone().addScaledVector(ray,along).addScaledVector(pole,Math.sqrt(Math.max(0,a*a-along*along)))
  function aim(bone,child,dest){
    const center=bone.getWorldPosition(new T.Vector3())
    const before=child.getWorldPosition(new T.Vector3()).sub(center).normalize()
    const after=dest.clone().sub(center).normalize()
    const delta=new T.Quaternion().setFromUnitVectors(before,after)
    const world=bone.getWorldQuaternion(new T.Quaternion()).premultiply(delta)
    bone.quaternion.copy(bone.parent.getWorldQuaternion(new T.Quaternion()).invert().multiply(world))
    bone.updateWorldMatrix(true,true)
  }
  aim(arm,forearm,elbow);aim(forearm,hand,target)
  const wrist=obj.worldToLocal(hand.getWorldPosition(new T.Vector3()))
  cover.position.copy(wrist).add(new T.Vector3(.033,.654,.061))
  cover.rotation.set(-.132,.02,.079)
}

// Bake scanline spans from the dressed meshes once for the backlit train.
function profile(avatar){
  const point=new T.Vector3(),size=192
  const rows=Array.from({length:size},()=>[size,0])
  avatar.scene.updateWorldMatrix(true,true);avatar.scene.updateMatrixWorld(true)
  const origin=avatar.scene.getWorldPosition(new T.Vector3())
  for(const obj of avatar.skinnedMeshes){
    obj.skeleton.update()
    const pos=obj.geometry.attributes.position
    for(let i=0;i<pos.count;i++){
      obj.getVertexPosition(i,point).applyMatrix4(obj.matrixWorld).sub(origin)
      const y=Math.floor((1.99-point.y)*size)
      if(y<0||y>=size)continue
      const x=(point.x+.5)*size
      rows[y][0]=Math.min(rows[y][0],x);rows[y][1]=Math.max(rows[y][1],x)
    }
  }
  const sprite=document.createElement('canvas')
  sprite.width=sprite.height=size
  const ctx=sprite.getContext('2d')
  ctx.fillStyle='#241919'
  const points=[]
  for(let i=0;i<rows.length;i++){
    if(rows[i][0]>=rows[i][1])continue
    const left=[],right=[]
    for(let j=Math.max(0,i-4);j<=Math.min(i+4,size-1);j++){
      if(rows[j][0]<rows[j][1]){left.push(rows[j][0]);right.push(rows[j][1])}
    }
    points.push([Math.min(...left),i,Math.max(...right)])
  }
  ctx.beginPath()
  points.forEach(([x,y])=>ctx.lineTo(x,y))
  points.reverse().forEach(([,y,x])=>ctx.lineTo(x,y))
  ctx.closePath();ctx.fill()
  return sprite
}
