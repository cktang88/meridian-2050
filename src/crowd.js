import {mapped} from './finishes.js'
import * as T from 'three/webgpu'
import {loadAvatar,loadClipSet,AvatarAnimator,clipInfo,clipSkeletonFor} from 'rocketbox-threejs'
import {wardrobe,dressActor} from './wardrobe.js'
import {stream} from './optics.js'
import {mesh,group,canvasMap,material} from './build.js'
import {cast,personURL} from './cast.js'

function lights(parent){
  parent.add(new T.HemisphereLight(0xacccff,0x374452,.43))
  const rim=new T.DirectionalLight(0x99e6ff,1.86)
  rim.position.set(1,1.44,-3);parent.add(rim)
  for(const [x,y,z,color,power,distance] of [
    [8.24,2.61,-.31,0xffcb8b,6.4,3.47],[8.37,2.612,-5.652,0xa1f8ff,5.45,3.76],
    [8.052,2.5,-9.98,0xffd69b,9.57,4.24],[-4.89,2.52,4.17,0xffbe79,5.6,5.5],[6.53,2.95,2.35,0xff6946,16,6],[2.6,3.6,1.75,0x4ceeff,24,8],
    [-4.6,3.4,-6.1,0xffbc89,18,10],[1.4,4.16,-14,0xffd2a0,41,17]
  ]){
    const light=new T.PointLight(color,power,distance,2)
    light.position.set(x,y,z);parent.add(light)
  }
}
function umbrella(parent,tint){
  const root=group(parent)
  const g=new T.LatheGeometry([[.644,0],[.59,.067],[.485,.139],[.313,.204],[.133,.232],[.039,.248],[0,.248]].map(p=>new T.Vector2(...p)),96)
  const pos=g.attributes.position
  for(let i=0;i<pos.count;i++){
    const arc=Math.sin(Math.floor(i/7)*Math.PI/12)
    pos.setY(i,pos.getY(i)+arc*arc*.028*(1-pos.getY(i)*4))
  }
  g.computeVertexNormals()
  mesh(root,g,mapped('weave',{side:T.DoubleSide,color:tint,roughness:.29},[9,2],.46))
  const metal=mapped('brush',{color:0x485466,roughness:.33,metalness:.51})
  mesh(root,new T.CylinderGeometry(.007,.008,.96,10),metal,0,-.18,0)
  for(let i=0;i<8;i++){
    const joint=group(root)
    joint.rotation.y=i*Math.PI/4
    mesh(joint,new T.CylinderGeometry(.003,.003,.68,6),metal,0,.1,.32).rotation.x=-1.268
    mesh(joint,new T.SphereGeometry(.009,6,4),metal,0,0,.64)
  }
  return root
}

// Bound simultaneous 2K bitmap decodes. A handset keeps the same rig and
// tessellation as a desktop, but uses smaller mip bases for texture memory.
async function castModels(progress){
  const compact=matchMedia('(pointer: coarse)').matches||navigator.deviceMemory<=4
  const models=new Array(cast.length)
  let cursor=0
  async function load(){
    while(cursor<models.length){
      const i=cursor++
      const model=await loadAvatar(personURL(cast[i]+'.glb'),{
        onProgress:event=>{if(event.total)progress(i,.9*event.loaded/event.total)}
      })
      if(typeof createImageBitmap==='function'){
        const sizes=new Map()
        for(const {material:m} of model.skinnedMeshes){
          sizes.set(m.map,compact?1024:2048)
          sizes.set(m.normalMap,compact?1024:2048)
          sizes.set(m.roughnessMap,compact?512:1024)
        }
        for(const [map,size] of sizes){
          if(!map?.image||map.image.width<=size)continue
          const source=map.image
          const scaled=await createImageBitmap(source,{resizeWidth:size,resizeHeight:size,resizeQuality:'high',premultiplyAlpha:'none',colorSpaceConversion:'none'})
          map.image=scaled;map.needsUpdate=true
          source.close?.()
        }
      }
      models[i]=model;progress(i,1)
    }
  }
  await Promise.all(Array.from({length:compact?2:4},load))
  return models
}

export async function crowd(parent,progress=()=>{}){
  const r=stream(726)
  const [models,male,female]=await Promise.all([
    castModels(progress),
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
    const cover=canopy?umbrella(obj,canopy===true?0x111923:canopy):null
    const arm=avatar.getBone('Bip01 R UpperArm'),forearm=avatar.getBone('Bip01 R Forearm')
    const actor={obj,x,speed,sign:Math.sign(heading),animator,hand,cover,rate,phase,arm,forearm,avatar}
    if(speed)walkers.push(actor)
    actors.push(actor)
    if(motion==='phone_text'){
      const phone=mesh(obj,new T.BoxGeometry(.08,.012,.15),material(0x1f1e20))
      mesh(phone,new T.BoxGeometry(.074,.002,.134),material(0xc1eeff,2.23),0,.006,0)
      actor.device=phone
    }
    mesh(obj,new T.PlaneGeometry(.93,1.18),shadow,0,.01,0).rotation.x=-Math.PI/2
    return actor
  }
  place(0,-1.54,3.1,2.31,'idle_look_around',true,1.04)
  place(1,-4.56,2.21,-1.63,'phone_text')
  place(2,-3.89,-4.82,1.72,'phone_text')
  place(3,3.74,-3.79,-1.12,'idle_breathe')
  place(6,6.54,-1.33,1.24,'phone_text')
  place(5,-3.92,-8.23,1.24,'talk')
  place(4,-3.13,-7.88,-1.89,'listen')
  place(1,3.14,-9,.77,'idle_breathe',true)
  place(8,4.27,-8.43,-1.79,'listen')
  // Service staff, regulars and the queue outside the pickup lockers.
  const cook=place(9,-5.646,4.455,1.45,'idle_breathe',false,1.023)
  const head=cook.avatar.getBone('Bip01 Head')
  const neutral=head.quaternion.clone()
  const dipper=group(parent)
  const stainless=mapped('brush',{color:0xa7a799,roughness:.23,metalness:.38})
  mesh(dipper,new T.CylinderGeometry(.009,.011,1,10),stainless,0,.5,0)
  mesh(dipper,new T.CylinderGeometry(.016,.017,.35,12),material(0x4f2113),0,.938,0)
  mesh(dipper,new T.SphereGeometry(.073,22,14,0,Math.PI*2,Math.PI/2,Math.PI/2),stainless)
  place(10,-3.89,3.82,-1.37,'listen',false,1.02)
  place(3,-3.73,5.77,-2,'phone_text',false,.96)
  place(11,6.41,3.48,1.54,'knock_door')
  place(4,6.12,4.64,2.32,'idle_look_around',0x5e1a11)
  place(7,5.43,5.67,2.7,'phone_text')
  place(1,5.97,-5.48,1.92,'talk')
  place(5,6.39,-6.23,-.64,'listen')
  place(3,5.04,-11.82,-1.29,'phone_talk')
  place(8,-4.65,-11.17,-1.16,'idle')
  for(let i=0;i<22;i++){
    const walk=i%3!==0
    const x=(r()-.5)*25,z=i%4===0?-25.07+(i%3)*.25:-11.36-i*.326
    const heading=walk?(i%2?-1:1)*Math.PI/2:r()*6.28
    const clip=walk?(i%4===1?'stroll':'walk'):(i%2?'idle':'idle_breathe')
    place(1+i%7,x,z,heading,clip,clip==='idle',.94+r()*.11)
  }
  // Continuous paths keep the speed of the feet in sync with the clip.
  // The turnaround at the far end diverts around the two viaduct piers.
  const circuit=new T.CatmullRomCurve3([
    [-2.64,15],[-2.49,7.78],[-2.59,4.55],[-2.19,.67],[-1.73,-3.36],[-1.64,-7.25],
    [-.94,-11.45],[-.09,-14.08],[2.15,-13.92],[2.28,-10.2],[1.42,-6.27],
    [.69,-3.47],[.62,.18],[1.4,3.17],[2.25,5.39],[2.59,9.44],[2.16,15.1],[.13,16.93]
  ].map(([x,z])=>new T.Vector3(x,0,z)),true)
  const length=circuit.getLength(),flow=1.145
  for(const [i,d] of [1,5.51,11.64,16.89,19.34,24,26.35,30.6,33.63,38.35,42.01,45.2,49.69,53.01,58.34,60.78].entries()){
    const a=place([4,1,7,11,3,6,1,2,4,7,3,5,6,1,2,8][i],0,0,0,'walk',
      [false,0x2e343b,false,false,0x613938,false,0x13232e,false][i%8],.926+r()*.12)
    a.offset=d
    a.rate*=flow/a.speed
    a.speed=flow
  }
  const profiles=actors.slice(0,9).map(profile)
  for(const [i,x,z,a,m] of [
    [7,4.12,11.93,-.61,'phone_text'],[11,-3.96,12.08,1.47,'idle_breathe'],
    [1,3.21,13.32,-.86,'phone_text'],[2,-3.91,14.48,2.3,'listen'],
    [6,-3.15,13.76,-.9,'talk'],[3,-.82,16.04,2.49,'phone_text'],
    [4,1.91,8.12,2.3,'phone_talk'],[7,3.25,6.94,1.06,'idle_breathe'],
    [6,-3.51,8.29,-1.54,'phone_text'],[2,-3.82,6.39,2.24,'idle_breathe'],
    [8,5.02,9.1,-.57,'phone_text'],[5,5.68,8.81,-1.44,'talk']
  ])place(i,x,z,a,m,x===5.68||x===-3.96)
  // Workers stand behind the counters in each shop's local coordinates.
  for(const [i,model,u,motion] of [[1,7,.91,'phone_text'],[2,6,1.136,'talk'],[3,1,.057,'idle_look_around']]){
    const staff=place(model,9.005+.16*u,3.59-4.58*i+.987*u,-1.53,motion)
    staff.obj.position.y=.124
  }
  const grip=new T.Vector3(-.218,1.24,.235)
  function update(t,camera){
    head.quaternion.copy(neutral)
    for(const actor of actors){
      const {obj,x,speed,sign,animator,rate,phase,cover}=actor
      animator.mixer.setTime(phase+t*rate)
      if(actor===cook)neutral.copy(head.quaternion)
      if(actor.offset!==undefined){
        const u=((actor.offset+t*flow)%length)/length
        const p=circuit.getPointAt(u),v=circuit.getTangentAt(u)
        obj.position.set(p.x,.005,p.z)
        obj.rotation.y=Math.atan2(v.x,v.z)
        actor.sign=v.x;actor.vz=flow*v.z
      }else if(speed)obj.position.x=T.MathUtils.euclideanModulo(x+16+t*speed*sign,32)-16
      if(speed&&camera){
        // Sidestep a stationary observer, returning to the mocap path after passing.
        const dx=camera.x-obj.position.x,dz=camera.z-obj.position.z
        const a=obj.rotation.y,side=dx*Math.cos(a)-dz*Math.sin(a),ahead=dx*Math.sin(a)+dz*Math.cos(a)
        const weight=(1-T.MathUtils.smoothstep(Math.abs(ahead),.08,1.53))
        const amount=Math.max(0,(cover?.784:.584)-Math.abs(side))*weight*(side>0?-1:1)
        obj.position.x+=Math.cos(a)*amount;obj.position.z-=Math.sin(a)*amount
      }
      dressActor(actor,t,camera)
      if(actor.device){
        const wrist=obj.worldToLocal(actor.hand.getWorldPosition(new T.Vector3()))
        actor.device.position.copy(wrist).add(new T.Vector3(.04,.025,.054))
        actor.device.rotation.x=-.74
      }
      if(cover)carry(actor,grip)
    }
    const phase=t*2.97,serve=Math.sin(t*.927)**12
    // Downward glances follow the ladle. The rotation axis is expressed in
    // parent space so this gesture layers over the recorded neck motion.
    const axisLocal=new T.Vector3(1,0,0).applyQuaternion(cook.obj.quaternion)
      .applyQuaternion(head.parent.getWorldQuaternion(new T.Quaternion()).invert())
    const glance=.32+.088*Math.sin(phase*.45)-.28*serve
    head.quaternion.premultiply(new T.Quaternion().setFromAxisAngle(axisLocal,glance))
    const goal=new T.Vector3(-.192+.071*Math.cos(phase),1.347+.162*serve,.295+.072*Math.sin(phase))
    const wrist=reach(cook,goal)
    const tip=new T.Vector3(-5.033+.115*Math.sin(phase),1.223+.192*serve,4.71+.123*Math.cos(phase))
    dipper.position.copy(tip)
    const axis=wrist.sub(tip)
    dipper.scale.y=axis.length()
    dipper.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),axis.normalize())
    return walkers
  }
  return {profiles,update,people:actors.filter(a=>!a.speed).map(a=>a.obj.position)}
}

// Two-bone IK. Constrain the elbow to a pole plane and keep both limb lengths.
function reach(actor,grip){
  const {obj,arm,forearm,hand}=actor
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
  return hand.getWorldPosition(new T.Vector3())
}

function carry(actor,grip){
  const {obj,cover}=actor
  const wrist=obj.worldToLocal(reach(actor,grip))
  cover.position.copy(wrist).add(new T.Vector3(.033,.654,.061))
  cover.rotation.set(-.132,.02,.079)
}

// Freeze dressed poses in actor space. Reuse their actual geometry in
// backlit rooms and rail cars, without a separate mixer for each rider.
function profile({avatar,obj:root}){
  const point=new T.Vector3(),vertices=[],indices=[],colors=[],tint=new T.Color()
  // updateMatrixWorld also refreshes SkinnedMesh.bindMatrixInverse.
  root.updateMatrixWorld(true)
  const inverse=root.matrixWorld.clone().invert()
  for(const obj of avatar.skinnedMeshes){
    obj.skeleton.update()
    const offset=vertices.length/3
    const transform=inverse.clone().multiply(obj.matrixWorld)
    const {index,attributes:{position}}=obj.geometry
    const map=obj.material.map,uv=obj.geometry.attributes.uv
    const canvas=document.createElement('canvas')
    canvas.width=canvas.height=256
    const ctx=canvas.getContext('2d')
    if(map)ctx.drawImage(map.image,0,0,256,256)
    const pixels=ctx.getImageData(0,0,256,256).data
    for(let i=0;i<position.count;i++){
      if(map&&uv){
        const u=Math.floor(uv.getX(i)*256)&255
        const v=Math.floor((map.flipY?1-uv.getY(i):uv.getY(i))*256)&255
        const j=4*(u+v*256)
        tint.setRGB(pixels[j]/255,pixels[j+1]/255,pixels[j+2]/255,T.SRGBColorSpace)
      }else tint.copy(obj.material.color)
      colors.push(tint.r,tint.g,tint.b)
      obj.getVertexPosition(i,point).applyMatrix4(transform)
      vertices.push(point.x,point.y,point.z)
    }
    for(let j=0;j<(index?.count??position.count);j++)indices.push(offset+(index?index.getX(j):j))
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
  geo.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  geo.setIndex(indices);geo.computeVertexNormals()
  geo.computeBoundingBox()
  const {min,max}=geo.boundingBox
  if(Math.max(-min.x,-min.z,max.x,max.z)>.96||max.y>2.4)throw Error('Passenger pose outside actor space')
  return geo
}
