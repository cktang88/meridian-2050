import * as T from 'three/webgpu'
import {Fn,attribute,vec2,vec3,floor,fract,mix,smoothstep,abs} from 'three/tsl'
import {grain,random as rand,stream} from './optics.js'
import {builder,glow,group,canvasMap,mesh} from './build.js'

function glass(){
  const mat=new T.MeshBasicNodeMaterial({side:T.DoubleSide})
  mat.colorNode=Fn(()=>{
    const pane=attribute('pane','vec3'),p=pane.xy,uv=fract(p)
    const block=grain(floor(p).add(.5).div(512)).level(0)
    const strip=grain(vec2(pane.z,floor(p.y)).add(.5).div(512)).level(0)
    const unit=grain(floor(p.mul(vec2(.24,1))).add(.5).div(512)).level(0)
    const face=grain(vec2(pane.z,.5).div(512)).level(0)
    const mask=uv.x.lessThan(.935).toFloat().mul(smoothstep(.24,.28,uv.y),uv.y.lessThan(.94).toFloat())
    const lit=block.r.mul(.28).add(unit.b.mul(.47),strip.g.mul(.25)).greaterThan(face.g.mul(.23).add(.54)).toFloat()
    const blinds=uv.y.greaterThan(block.b.mul(.86)).toFloat()
    const fixture=smoothstep(.81,.87,uv.y).mul(uv.x.greaterThan(.18).toFloat(),uv.x.lessThan(.81).toFloat())
    const partitions=grain(floor(p.mul(vec2(12,4))).add(.5).div(512)).level(0).g
    const sill=uv.y.lessThan(block.r.mul(.44).add(.14)).toFloat()
    const slats=fract(p.y.mul(19)).lessThan(.23).toFloat().mul(unit.r.greaterThan(.58).toFloat())
    const ceiling=fract(uv.x.mul(3)).lessThan(.134).toFloat()
    const offices=mix(partitions,ceiling,smoothstep(.59,.87,uv.y))
    const interior=offices.mul(.73).add(.56).mul(slats.mul(-.72).add(1),sill.mul(-.75).add(1))
      .mul(blinds.mul(uv.y.pow(2).add(fixture.mul(1.9))).add(.085))
    const tint=mix(vec3(.41,.77,1),vec3(1,.55,.27),smoothstep(.44,.81,unit.g.mul(.62).add(face.r.mul(.4))))
    const baffle=fract(p.x.mul(.25)).lessThan(.035).toFloat()
    const cables=abs(fract(p.x.mul(3)).sub(.5)).lessThan(.039).toFloat()
    const spec=grain(p.mul(vec2(.004,.0004))).a.pow(4)
    const wall=vec3(.01,.022,.033).mul(face.b.add(.31)).mul(mask.add(.29)).add(vec3(.07,.14,.2).mul(spec))
    return wall.add(tint.mul(lit,interior,block.g.mul(1.35).add(.09),mask))
      .mul(baffle.mul(-.82).add(1),cables.mul(-.44).add(1))
  })()
  return mat
}

export function skyline(scene){
  const {box,finish}=builder(scene)
  const xyz=[],uvs=[],indices=[]
  function facade(x,z,dx,dz,h,id,span,story){
    const index=xyz.length/3
    const nx=Math.round(Math.hypot(dx,dz)/span),ny=Math.round(h/story)
    xyz.push(x,0,z,x+dx,0,z+dz,x+dx,h,z+dz,x,h,z)
    const u=Math.floor(rand()*420),v=Math.floor(rand()*300)
    uvs.push(u,v,id,u+nx,v,id,u+nx,v+ny,id,u,v+ny,id)
    indices.push(index,index+1,index+2,index,index+2,index+3)
  }
  function tower(x,z,w,d,h){
    const a=x-w/2,b=z+d/2
    const id=Math.floor(rand()*500),span=.62+rand()*.77,story=1.36+rand()*1.14
    facade(a,b,w,0,h,id,span,story)
    facade(a+w,b,0,-d,h,id+1,span,story)
    facade(a,b-d,0,d,h,id+2,span,story)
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
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
  geo.setAttribute('pane',new T.Float32BufferAttribute(uvs,3))
  geo.setIndex(indices);geo.computeVertexNormals()
  mesh(scene,geo,glass());finish()
}

// A single track coordinate drives both the train and its moving sound source.
export const trainPosition=t=>(t*6+56)%138-69
export function transit(scene,profiles){
  const rand=stream(118)
  const guide=group(scene,0,0,-17)
  guide.rotation.y=-.24
  const {box,finish}=builder(guide)
  const dark=0x131e29,metal=0x374854
  box(0,5.17,0,119,.73,4.2,dark)
  for(const z of [2.1,-2.1]){
    box(0,5.52,z,119,.08,.12,metal)
    box(0,5.22,z,119,.027,.21,0xff985c,3)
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
  finish()
  const train=group(guide,0,5.64,0)
  train.userData.mobile=true
  const carriage=builder(train),b=carriage.box
  for(let i=-3;i<=3;i++){
    const x=i*10.34
    b(x,.82,0,10.17,1.7,2.82,0x34424c)
    b(x,1.7,0,9.93,.14,2.55,0x14212c)
    b(x,.32,1.42,10.17,.36,.06,0x667783)
    for(let j=0;j<5;j++)b(x,.15+j*.041,1.46,10.17,.016,.026,0x273340)
    b(x,1.624,1.435,10.17,.025,.02,0xd7f2ff,.9)
    b(x,.47,1.47,10.17,.032,.04,0xff6b24,5)
    b(x,1.11,1.415,10.12,.94,.055,0x0d161b)
    const windows=canvasMap(2048,154,(ctx,w,h)=>{
      ctx.fillStyle='#091114';ctx.fillRect(0,0,w,h)
      const pitch=w/10
      for(let k=0;k<10;k++){
        ctx.save();ctx.translate(k*pitch+6,0);ctx.beginPath()
        ctx.roundRect(0,1,pitch-12,h-2,12);ctx.clip()
        const tint=ctx.createLinearGradient(0,0,0,h)
        tint.addColorStop(0,'#a6846c');tint.addColorStop(.3,'#ffcf99');tint.addColorStop(1,'#ac7756')
        ctx.fillStyle=tint;ctx.fillRect(0,0,pitch,h)
        ctx.fillStyle='#714532';ctx.fillRect(0,43,pitch,3)
        for(let j=0;j<2;j++){
          ctx.fillStyle='#b88666';ctx.fillRect(6+99*j,51,85,124)
          ctx.fillStyle='#bb997c';ctx.fillRect(8+99*j,54,81,118)
        }
        for(let j=0;j<4;j++){
          if(rand()<.29)continue
          const sz=119+rand()*55
          ctx.globalAlpha=.49+rand()*.48
          ctx.drawImage(profiles[Math.floor(rand()*profiles.length)],j*64-sz*.5,7+rand()*54,sz,sz)
        }
        ctx.globalAlpha=.74
        ctx.fillStyle='#47382d';ctx.fillRect(72,9,5,h)
        ctx.fillStyle='#ffefd0';ctx.fillRect(76,14,2,h);ctx.fillRect(0,18,pitch,6)
        ctx.restore()
      }
    })
    mesh(train,new T.PlaneGeometry(10,.76),new T.MeshBasicMaterial({map:windows}),x,1.1,1.475)
    for(let k=0;k<10;k++)b(x-4.5+k,1.414,1.48,.85,.018,.04,0xffffed,3)
    for(const s of [-1,1]){
      for(let k=-1;k<=1;k++)b(x+s*3.75+.37*k,.94,1.565,.023,1.57,.044,dark)
      b(x+s*3.75,.94,1.5,.76,1.62,.05,metal)
      b(x+s*3.75,1.14,1.54,.53,.47,.04,0xffe2ce,.43)
    }
  }
  carriage.finish()
  glow(train,36,.64,1.6,6,3,0xbbebff,3);glow(train,-36,.64,1.6,5,3,0xff2e05,2)
  return t=>{train.position.x=trainPosition(t)}
}
