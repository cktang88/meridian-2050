import {rollingStock} from './rail.js'
import * as T from 'three/webgpu'
import {Fn,uv as facadeUV,cameraPosition,normalWorld,positionWorld,attribute,vec2,vec3,floor,fract,mix,smoothstep,abs} from 'three/tsl'
import {grain,random as rand} from './optics.js'
import {builder,glow,group,mesh} from './build.js'

function glass(){
  const mat=new T.MeshBasicNodeMaterial({side:T.DoubleSide})
  mat.colorNode=Fn(()=>{
    const facadeId=attribute('facadeId','float'),p=facadeUV(),uv=fract(p)
    const block=grain(floor(p).add(.5).div(512)).level(0)
    const strip=grain(vec2(facadeId,floor(p.y)).add(.5).div(512)).level(0)
    const unit=grain(floor(p.mul(vec2(.24,1))).add(.5).div(512)).level(0)
    const face=grain(vec2(facadeId,.5).div(512)).level(0)
    // Ray-box intersection in a repeating local room coordinate system.
    // The closest side, ceiling or rear plane moves with the observer.
    const eye=positionWorld.sub(cameraPosition).normalize(),n=normalWorld
    const dir=vec3(eye.x.mul(n.z).sub(eye.z.mul(n.x)),eye.y,abs(eye.dot(n)))
    const far=dir.xy.sign().mul(.5).add(.5).sub(uv).abs().div(dir.xy.abs().add(.0001))
    const t=far.x.min(far.y).min(dir.z.add(.0001).reciprocal())
    const hit=vec3(uv,0).add(dir.mul(t))
    const mask=smoothstep(.035,.062,uv.x).mul(smoothstep(.94,.97,uv.x).oneMinus(),smoothstep(.23,.27,uv.y),smoothstep(.93,.96,uv.y).oneMinus())
    const lit=block.r.mul(.19).add(unit.b.mul(.45),strip.g.mul(.36)).greaterThan(face.g.mul(.25).add(.412)).toFloat()
    const slats=fract(p.y.mul(18)).lessThan(.33).toFloat().mul(unit.r.greaterThan(.58).toFloat())
    const blinds=smoothstep(block.b.mul(.84).add(.24),block.b.mul(.84).add(.26),uv.y)
    const ceiling=smoothstep(.94,.998,hit.y)
    const lights=fract(hit.z.mul(2)).sub(.5).abs().lessThan(.097).toFloat()
      .mul(hit.x.sub(.5).abs().lessThan(.37).toFloat(),ceiling)
    const shelf=fract(hit.x.add(block.g).mul(6)).lessThan(.18).toFloat()
    const interior=hit.y.mul(.45).add(.078,ceiling.mul(.27),lights.mul(3.5))
      .mul(hit.z.mul(.56).add(.44),shelf.mul(-.37).add(1),blinds.mul(-.65).add(1),slats.mul(-.79).add(1))
    const tint=mix(vec3(.41,.77,1),vec3(1,.55,.27),smoothstep(.44,.81,unit.g.mul(.62).add(face.r.mul(.4))))
    const baffle=fract(p.x.mul(.25)).lessThan(.035).toFloat()
    const cables=abs(fract(p.x.mul(3)).sub(.5)).lessThan(.039).toFloat()
    const spec=grain(p.mul(vec2(.004,.0004))).a.pow(4)
    const wall=vec3(.01,.022,.033).mul(face.b.add(.31)).mul(mask.add(.29)).add(vec3(.07,.14,.2).mul(spec))
    return wall.add(tint.mul(lit,interior,block.g.mul(1.62).add(.15),mask))
      .mul(baffle.mul(-.82).add(1),cables.mul(-.44).add(1))
  })()
  return mat
}

export function skyline(scene){
  const {box,finish}=builder(scene)
  const xyz=[],uvs=[],ids=[],indices=[]
  function facade(x,z,dx,dz,h,id,span,story){
    const index=xyz.length/3
    const nx=Math.round(Math.hypot(dx,dz)/span),ny=Math.round(h/story)
    xyz.push(x,0,z,x+dx,0,z+dz,x+dx,h,z+dz,x,h,z)
    const u=Math.floor(rand()*420),v=Math.floor(rand()*300)
    uvs.push(u,v,u+nx,v,u+nx,v+ny,u,v+ny)
    ids.push(id,id,id,id)
    indices.push(index,index+1,index+2,index,index+2,index+3)
  }
  function tower(x,z,w,d,h){
    const a=x-w/2,b=z+d/2
    const id=Math.floor(rand()*500),span=2.38+rand()*1.61,story=2.89+rand()*.62
    facade(a,b,w,0,h,id,span,story)
    facade(a+w,b,0,-d,h,id+1,span,story)
    facade(a,b-d,0,d,h,id+2,span,story)
    facade(a+w,b-d,-w,0,h,id+3,span,story)
    box(x,h+.4,z,w+.23,.8,d+.24,0x142230)
    box(x,h+1,z,w*.74,2,d*.67,0x14212a)
    const pick=rand(),neon=pick<.34?0xff532a:pick<.6?0xffc792:0x9edfff
    if(rand()<.67){
      for(let y=h-1;y>5;y-=story*(pick<.4?6:10)){
        box(x,y,z,w+.18,.53,d+.19,0x13202a)
        if(pick>.67||y===h-1)box(x,y+.32,z,w+.23,.08,d+.25,neon,1.65)
      }
    }
    const q=rand()
    for(let i=0;i<=w;i+=q<.3?1.4:w*.5){
      box(a+i,h/2,b,.21,h,.37,0x172a38)
      if(q>.6&&i!==w*.5)box(a+i,h*.73,b+.2,.097,h*.54,.12,neon,2.5)
    }
    if(rand()<.6){
      for(let i=0;i<3;i++){
        const h2=rand()*7+1
        box(x+i,h+h2/2+1,z,.13,h2,.14,0x21313b)
        box(x+i,h+h2+1,z,.19,.22,.19,0xff300c,7)
      }
      glow(scene,x,h+6,z,4,4,0xff3105,.7)
    }
  }
  for(let j=0;j<6;j++)for(let i=-7;i<=7;i++){
    const x=i*21+rand()*6
    if(Math.abs(x)<14&&j<3)continue
    const h=12+rand()**1.6*95
    tower(x,-46-j*22+rand()*6,12+rand()*9,11+rand()*7,h)
  }
  for(let side of [-1,1])for(let j=0;j<4;j++)tower((24+rand()*6)*side,17-j*17,16,16,21+rand()*60)
  tower(-13,-24,10,12,54);tower(14,-32,12,11,29);tower(-6,-78,8,8,33)
  for(let i=-3;i<=3;i++)for(let j=0;j<2;j++)tower(i*20,36+j*21,14+rand()*5,14,31+rand()*58)
  tower(-4,-58,5,7,65);tower(3,-68,7,10,89)
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
  geo.setAttribute('uv',new T.Float32BufferAttribute(uvs,2))
  geo.setAttribute('facadeId',new T.Float32BufferAttribute(ids,1))
  geo.setIndex(indices);geo.computeVertexNormals()
  mesh(scene,geo,glass());finish()
}

// A single track coordinate drives both the train and its moving sound source.
export const trainPosition=t=>(t*6+56)%138-69
export function transit(scene,profiles){
  const guide=group(scene,0,0,-17)
  guide.rotation.y=-.24
  const {box,finish}=builder(guide)
  const dark=0x131e29,metal=0x374854
  box(0,5.17,0,119,.73,4.2,dark)
  for(const z of [2.1,-2.1]){
    box(0,5.52,z,119,.08,.12,metal)
    box(0,5.22,z,119,.027,.21,0xff985c,1.13)
    box(0,4.78,z,119,.12,.12,metal)
    for(let x=-40;x<=40;x+=1.4)box(x,5,z,.05,.35,.08,metal)
  }
  for(let x=-46;x<50;x+=13){
    box(x,2.4,0,1.23,5,2.2,dark)
    for(let i of [-1,1])box(x+i,3.7,0,.67,3,1.83,metal,1,0,i*-.73)
    box(x,2.49,1.13,1.05,.084,.08,0xff985c,2)
    box(x,4.5,0,6,.051,3,0xffd1aa,4)
    glow(guide,x,4.38,1,8,2.4,0xffad70,.36)
  }
  for(let i=-28;i<=28;i++){
    const x=i*1.61
    for(let k=0;k<4;k++)box(x,4.97+k*.061,2.17,1.59,.017,.04,0x4a5056)
    box(x,4.92,2.21,.032,.31,.05,0x707177)
    box(x,4.72,0,.103,.11,4.45,0x313d45)
    if(i%4===0){
      box(x,5.33,2.2,.43,.21,.13,dark);box(x,5.33,2.29,.25,.048,.041,0xff481b,4)
    }
    if(i%8===0){
      for(const s of [-1,1])box(x+.36*s,2.81,1.11,.07,3.79,.14,0x292e36)
      box(x,3.31,1.19,.24,.49,.19,metal)
    }
  }
  for(const z of [-1.79,-1.57,-.73,.73,1.57,1.79]){
    box(0,4.62,z,99,.24,.14,metal);box(0,4.47,z,99,.071,.25,dark)
    box(0,5.61,z,99,.114,.15,0x676464)
  }
  for(let i=-27;i<28;i++){
    const x=i*1.5
    box(x,4.56,0,.08,.1,4.3,metal)
    for(let k=0;k<3;k++)box(x,4.46-.071*k,1.16,1.53,.059,.062,k?metal:0x875c41)
    if(i%3===0){box(x,4.41,-1,.71,.19,.52,dark);box(x,4.307,-1,.61,.044,.46,0xb1ffff,2.4)}
  }
  finish()
  const train=group(guide,0,5.64,0)
  train.userData.mobile=true
  const sway=rollingStock(train,profiles)
  return t=>{train.position.x=trainPosition(t);sway(t)}
}
