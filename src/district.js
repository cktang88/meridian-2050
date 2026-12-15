import * as T from 'three/webgpu'
import {vec2,vec3,uv,sin,smoothstep,mix} from 'three/tsl'
import {mesh,glow,group,builder,canvasMap} from './build.js'
import {clock,stream,grain} from './optics.js'

const steel=0x384450,dark=0x11171e,red=0xff291b,ice=0xa1dfff
const themes=[
  ['#e53313','#ffeed3',0xff320c],['#092743','#a4ffff',0x60dcff],
  ['#ffb756','#251312',0xff9f31],['#100f19','#ff4237',0xff2a15],
  ['#1e2565','#e2eeff',0xa1b6ff],['#96e3da','#122631',0x77ffdf]
]

// Letterpress and LED cabinets use the same physical depth and mounting brackets.
export function panel(parent,x,y,z,w,h,paint,gain=2.1,angle=0){
  const res=Math.min(1024,Math.round(2048*w/h))
  const map=canvasMap(res,Math.round(res*h/w),(ctx,W)=>{
    ctx.scale(W/1000,W/1000)
    const H=1000*h/w
    paint(ctx,1000,H)
    const rand=stream(Math.round(x*342+y*750+z*332))
    const fade=ctx.createLinearGradient(0,0,0,H)
    fade.addColorStop(0,'#1b09056b');fade.addColorStop(.18,'#19080c09')
    fade.addColorStop(.76,'#0d0b1e11');fade.addColorStop(1,'#1c100c60')
    ctx.fillStyle=fade;ctx.fillRect(0,0,1000,H)
    for(let j=0;j<2200;j++){
      ctx.fillStyle=rand()>.68?'#ffe7b322':'#17172037'
      ctx.fillRect(rand()*1000,rand()*H,rand()*6,1+rand()**4*H*.091)
    }
    for(let j=0;j<18;j++){
      ctx.fillStyle='#14090737'
      ctx.fillRect(rand()*1000,0,rand()*16+2,rand()**4*H*.48)
    }
  })
  const mat=new T.MeshBasicMaterial({map,color:new T.Color().setScalar(gain)})
  const obj=mesh(parent,new T.PlaneGeometry(w,h),mat,x,y,z)
  obj.rotation.y=angle
  return obj
}
function letter(ctx,label,size,y,width=860,weight=800,family='Arial'){
  ctx.font=weight+' '+size+'px '+family
  ctx.textAlign='center';ctx.fillText(label,500,y,width)
}

export function district(scene){
  const r=stream(2286),{box:b,finish}=builder(scene)
  function blade(x,y,z,w,h,label,tone,cap,angle=0){
    const [bg,ink,lamp]=themes[tone]
    const d=Math.sin(angle),f=Math.cos(angle)
    b(x,y,z,w+.16,h+.19,.36,dark,1,angle)
    for(const s of [-1,1]){
      b(x+s*w*f/2,y,z-s*w*d/2,.049,h,.43,steel,1,angle)
      b(x,y+s*(h/2+.04),z,w+.12,.043,.41,lamp,2.8,angle)
      b(x-d*.56,y+s*h*.39,z-f*.56,w*.82,.12,1.18,steel,1,angle)
    }
    panel(scene,x+d*.19,y,z+f*.19,w,h,(g,W,H)=>{
      g.fillStyle=bg;g.fillRect(0,0,W,H)
      g.fillStyle=ink
      g.strokeStyle=ink;g.lineWidth=9;g.strokeRect(32,32,936,H-64)
      letter(g,cap,173,247,830,700,'monospace')
      g.fillRect(72,337,856,16)
      const pitch=(H-607)/label.length
      for(let i=0;i<label.length;i++)letter(g,label[i],pitch*1.09,362+pitch*(i+.87),790)
      for(let j=0;j<48;j++)g.fillRect(90+17*j,H-161,3+r()*11,87)
    },tone===3?4.2:2.36,angle)
    glow(scene,x+d*.4,y,z+f*.4,w*4,h*1.74,lamp,.38)
  }
  blade(-5.48,8.57,-7.3,.98,5.42,'NEST',0,'PODS 2–8 H',.28)
  blade(-5.42,6.92,-2.75,.83,3.24,'YUZU',1,'STEAM 12F',.14)
  blade(-8.29,18.03,-17.51,1.43,8.93,'BITROT',2,'GAMES 17F',.4)
  blade(-6.54,25,-22.9,.84,9.7,'BAY',3,'O₂ BAR',.43)
  blade(7.53,14.2,-23,1.93,12,'ORIEL',3,'HOTEL ↑ 39',-.26)
  blade(9.34,10.9,-9.87,1.12,7.74,'REEL',4,'16 MM CLUB',-.45)
  blade(9.24,12.4,1,2.06,13.81,'IRIS',0,'OPTICS 24H',-.69)
  blade(10.1,12.7,10,2.5,11.5,'ONSEN',1,'SOAK 17F',-1.35)
  blade(-5.65,15.7,-36,2.8,18,'PORT',1,'A • 12')
  blade(5.87,18,-48.7,2.04,18,'03',4,'LOOP')

  // A skin of thousands of fine filaments opens and closes on the air tower.
  function bloomTower(x,y,z,w,h,angle){
    const root=group(scene,x,y,z);root.rotation.y=angle
    const rack=builder(root)
    rack.box(0,0,-1,w+.4,h+.4,1.9,dark)
    for(let i=-1;i<=1;i+=2){
      rack.box(i*w*.53,0,-.54,.34,h*1.32,1.9,steel)
      rack.box(i*w*.51,0,0,.066,h,.13,red,6)
    }
    for(let i=0;i<10;i++){
      rack.box(0,h*(i/10-.5),-.67,w+1.5,.13,1.1,steel)
      rack.box(-w*.59,h*(i/10-.5),.04,.22,.09,.15,red,5)
    }
    rack.finish()
    const m=new T.MeshBasicNodeMaterial()
    const p=uv().sub(.5).mul(vec2(1,h/w)),q=p.y.sub(.22),a=clock.mul(.26).add(q.mul(3.6))
    const vx=p.x.add(sin(a).mul(.12)),radius=vx.mul(vx).add(q.mul(q)).sqrt()
    const fibres=sin(radius.mul(39).sub(a).add(sin(vx.mul(9).add(a)).mul(4)))
    const weave=sin(fibres.mul(6).add(radius.mul(17),a)).mul(.5).add(.5)
    const plasma=mix(vec3(.43,.004,.016),vec3(1.9,.037,.006),weave)
      .add(vec3(2.75,.84,.26).mul(weave.pow(4)))
    const falloff=smoothstep(.04,.84,radius).oneMinus()
    m.colorNode=mix(vec3(.61,.012,.012),plasma,falloff).mul(grain(uv().mul(.82)).r.mul(.27).add(.82))
    mesh(root,new T.PlaneGeometry(w,h),m)
    const lettering=canvasMap(512,384,g=>{
      g.fillStyle='#ffe3b7';g.textAlign='center'
      g.font='bold 96px Arial';g.fillText('S   O   L',256,188,451)
      g.fillRect(45,217,420,2)
      g.font='bold 27px monospace';g.fillText('SUNLIGHT   /   BY THE HOUR',256,267)
    })
    mesh(root,new T.PlaneGeometry(w,w*.75),new T.MeshBasicMaterial({map:lettering,color:new T.Color(3,3,3),alphaTest:.3}),0,-h*.5+w*.38,.04)
    glow(root,0,0,.6,w*3,h*2.3,0xff2f0b,.56)
  }
  bloomTower(-.65,17.42,-31.8,7.32,16.94,-.055)
  bloomTower(15.7,14.5,5.4,7,15,-1.5)
  // The station grew into a service deck. Leave the lift machinery exposed.
  for(const side of [-1,1]){
    const x=side*14.4
    for(let floor=0;floor<6;floor++){
      const y=4.36+floor*3.53
      b(x+side*2.3,y,-3,4.92,.43,36,0x172634)
      for(let j=0;j<48;j++){
        const z=14.2-j*.75
        b(x-side*.21,y+.58,z,.053,1.11,.035,steel)
        if(j%6===0){
          b(x+side*.68,y+1.37,z,.24,3.38,.23,steel)
          b(x+side*.72,y+3.21,z,.13,.095,2.76,r()<.46?ice:0xff9661,r()*3.5)
        }
        if(r()<.17){
          b(x,y+.54,z,.97,.94,1.1,0x485054)
          for(let k=0;k<7;k++)b(x-side*.499,y+.21+.1*k,z,.023,.064,.95,dark)
        }
      }
      for(const dy of [.21,.69,1.11])b(x-side*.21,y+dy,-3,.06,.044,36,steel)
      b(x-side*.27,y,-3,.065,.055,36,floor%3?0xff5b33:ice,1.74)
    }
  }
  for(let j=0;j<33;j++){
    const z=-12.34+.53*j
    b(-5.83,9.93,z,.077,1.04,.05,steel)
    if(j%4===0)b(-5.48,5.03,z,.32,.044,.094,0x9af3ff,3)
  }
  for(const y of [9.51,9.95,10.43])b(-5.81,y,-3.9,.078,.06,17.4,steel)
  for(let i=0;i<26;i++){
    const x=-17.7+i*1.44
    b(x,3.95,-26.73,1.41,.63,1.4,dark)
    b(x,3.91,-26,1.26,.37,.04,i%6<3?red:ice,1+r()*2)
  }
  // Arterial service line climbing across the canyon.
  const tube=group(scene,0,12.43,-26)
  tube.rotation.set(0,-.28,.164)
  const deck=builder(tube)
  for(const y of [-.38,.12,.94])deck.box(0,y,0,42,.12,1.59,dark)
  for(let i=-23;i<=23;i++){
    const x=i*.93
    deck.box(x,.47,.8,.058,1.09,.093,steel)
    deck.box(x,.44,.8,.08,1.28,.08,dark,1,0,i%2?.77:-.77)
    deck.box(x,-.19,.8,.84,.029,.08,0xff7644,2.84)
    if(i%4===0)deck.box(x,-.41,0,1.48,.052,1,ice,4.8)
  }
  deck.finish();finish()
}
