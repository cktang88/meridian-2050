import * as T from 'three/webgpu'
import {builder,mesh,material,glow,sign,group} from './build.js'
import {random as r} from './optics.js'

const dark=0x111820,steel=0x3b454b,lit=0xffbe7a
function timetable(ctx,w,h){
  ctx.fillStyle='#11191d';ctx.fillRect(0,0,w,h)
  ctx.fillStyle='#ff6326';ctx.fillRect(0,0,w,510)
  ctx.fillStyle='#18120e';ctx.font='bold 390px Arial';ctx.fillText('04',68,376)
  ctx.strokeStyle='#18120e';ctx.lineWidth=39;ctx.beginPath();ctx.moveTo(676,355);ctx.lineTo(907,124)
  ctx.moveTo(688,124);ctx.lineTo(907,124);ctx.lineTo(907,343);ctx.stroke()
  ctx.fillStyle='#ffeacf';ctx.font='bold 91px Arial';ctx.fillText('North Loop',58,664)
  ctx.font='46px monospace';ctx.fillText('LOWER LEVEL   /   84 M',64,762)
  for(let i=0;i<4;i++){
    let y=890+i*141
    ctx.fillStyle='#76888a';ctx.fillRect(60,y,904,3)
    ctx.fillStyle=i?'#d1dbde':'#ff9b53';ctx.font='54px monospace'
    ctx.fillText(['Port Arc','Central','West Gate','Port Arc'][i],64,y+96);ctx.fillText([2,5,8,11][i]+' MIN',745,y+96)
  }
  ctx.fillStyle='#687175'
  for(let i=0;i<42;i++)ctx.fillRect(66+22*i,h-133,6+r()*12,53)
}
export function station(scene){
  const {box:b,finish}=builder(scene)
  b(-10,4.6,-3,11,.63,19,dark)
  b(-10,4.22,-3,11,.12,19,0x703715)
  b(-10,4.13,-3,11,.08,19,lit,2)
  for(let i=0;i<144;i++)b(-9.87,4.046,6.48-i*.132,10.6,.17,.097,0x5a2911,.84+r()*.39)
  b(-4.52,4.55,-3,.22,.95,19,0x171c21)
  b(-4.39,4.16,-3,.022,.028,19,0xb28161)
  b(-4.39,4.85,-3,.023,.045,19,steel)
  b(-4.54,4.076,-3,.12,.033,19,0xffb35e,5)
  b(-5.23,4.01,-3,.061,.043,19,0xffcd9c,4)
  for(let i=0;i<6;i++){
    b(-4.46,4.53,5.9-i*3.5,.18,.86,.029,0x5c5856)
    b(-5.18,4.99,5-i*3.5,1.3,.11,3.25,steel)
  }
  b(-10,7.18,-4,8,4.4,17.2,0x11161d)
  for(let i=0;i<92;i++){
    const z=4.56-i*.185
    b(-5.92,7.18,z,.27,4.4,.061,i%6?0x28323c:0x49515b)
    if(i%5===0)b(-5.985,6.64,z,.049,2.85,.12,lit,r()*.7)
  }
  for(let y of [5.15,8.35,9.31])b(-5.86,y,-4,.37,.15,17.38,steel)
  for(let i=1;i<5;i++){
    const z=4-i*3.6
    b(-8.63,2,z,3.9,4,3.52,0x462919)
    b(-6.59,2,z,.16,3.91,3.43,lit,.82)
    b(-6.24,2,z,.46,3.33,3.39,0x904822)
    for(let j=0;j<27;j++)b(-5.99,2,z-1.63+j*.127,.032,3.32,.053,0x38241b)
    for(let s of [-1,1]){
      b(-5.91,2,z+s*1.62,.12,3.8,.055,lit,3.7)
      b(-5.65,2,z+s*1.76,.51,4,.14,dark)
      b(-5.39,2,z+s*1.76,.02,4,.035,0x694635)
      b(-5.405,1.525,z+s*.87,.081,2.21,.042,0x11171a)
      b(-5.389,2.792,z+s*.76,.05,.054,.051,0x69898a)
      b(-5.363,2.792,z+s*.76,.03,.035,.031,0x030a10)
    }
    b(-5.82,1.5,z,.46,3,2.14,dark)
    b(-5.54,1.62,z,.11,2.51,1.87,steel)
    b(-5.448,1.62,z,.09,2.42,1.82,0x152530)
    b(-5.38,2.68,z,.09,.042,1.54,i%2?0xff873d:0x89f3ed,3)
    b(-5.36,1.43,z+.76,.12,.41,.15,steel)
    b(-5.266,1.45,z+.76,.085,.19,.109,lit,2)
    b(-5.343,.21,z,.29,.36,2.12,0x303236)
    b(-5.13,.065,z,.32,.084,2.23,lit,1.6)
    glow(scene,-5.34,3.82,z,5,2.3,0xff771c,.51)
    sign(scene,-5.34,1.78,z,1.19,.87,ctx=>{
      ctx.fillStyle='#e6dbc0';ctx.font='bold 371px Arial';ctx.fillText('0'+(i+1),240,430)
      ctx.font='58px monospace';ctx.fillText(i%2?'SESSION IN USE':'BOOTH AVAILABLE',250,575)
    },.68,Math.PI/2)
    for(let j=0;j<=14;j++){
      b(-5.315,.348+.015*j,z,.012,.005,1.81,0x4e463e)
      b(-5.238,1.33+.017*j,z+.86,.021,.007,.035,0x121417)
      b(-5.437,2.08+.026*j,z,.013,.003,1.73,0x4e463e)
    }
    b(-5.395,1.59,z,.073,2.21,.013,0x080d0f)
    b(-5.393,1.292,z,.073,.023,1.76,0x445861)
    b(-5.171,.019,z,.41,.028,2.27,0x302f2b)
    for(let j=0;j<64;j++)b(-4.89,.016,z+j*.056-1.8,.22,.02,.026,0x1d1c19)
    for(let j=0;j<8;j++)b(-4.96,4.006,z+j*.45-1.78,.11,.029,.09,0x653a1b)
    for(let j=0;j<3;j++)b(-5.1,4.974+j*.115,z,.049,.047,3.59,0x262a2d)
  }
  sign(scene,-4.366,4.52,-.72,5.1,.68,ctx=>{
    ctx.fillStyle='#ffe5c3';ctx.font='bold 114px Arial';ctx.fillText('R E L A Y',23,112)
    ctx.font='36px monospace';ctx.fillText('SPATIAL',710,59);ctx.fillText('CALLS   24H',710,108)
  },3.3,Math.PI/2)
  const map=group(scene,-3.79,0,.95)
  map.rotation.y=.31
  const pole=builder(map)
  pole.box(0,1.52,0,1.42,3.04,.26,dark)
  pole.box(0,.2,0,1.47,.4,.37,0x242a30)
  pole.box(0,3.051,0,1.46,.044,.3,steel)
  for(let s of [-1,1]){
    pole.box(.7*s,1.68,.13,.029,2.64,.047,steel)
    pole.box(.717*s,2.55,0,.03,.81,.19,0xff7035,2)
  }
  pole.finish()
  sign(map,0,1.825,.14,1.291,2.29,timetable,1.3)
  glow(map,0,2.69,.23,3,2,0xff480d,.45)
  for(let i=-7;i<=7;i++){
    const x=4.5*i
    b(x,1.7,-29,4.43,3.45,4,dark)
    b(x,1.9,-26.91,4.26,2.41,.1,i%4?0xf9af78:0x95ecff,r()*.78+.21)
    for(let j=0;j<6;j++){
      b(x-2.01+j*.8,1.78,-26.76,.094,2.74,.22,dark)
      b(x-1.72+j*.75,.88,-26.66,.56,.44+r()*1.2,.22,0x343535)
    }
    b(x,3.13,-26.38,4.43,.085,1.34,lit,2)
    b(x,3.54,-26.58,4.49,.48,1.34,steel)
    b(x,1.795,-25.77,.21,3.59,.21,dark)
    glow(scene,x,2.69,-25.04,7,4,0xffae7a,.35)
  }
  for(const side of [-1,1]){
    for(let i=0;i<10;i++){
      const x=side*(i%2?7.68:9.66),z=6-i*2.68
      b(x,.48,z,.23,.96,.23,dark);b(x,.85,z,.237,.035,.237,lit,2.3);b(x,.95,z,.241,.076,.241,steel)
    }
    for(let i=0;i<4;i++){
      const x=side*(5.7+i*.93),z=-6-i*6
      b(x,2.13,z,.084,4.26,.084,dark);b(x,4.27,z,.18,.089,1.46,steel)
      b(x,4.2,z,.16,.065,1.38,0xb9deff,6)
      glow(scene,x,4.17,z,4.2,4.2,0x83dfff,.9);glow(scene,x,4.17,z,8,.41,0x96dcff,.89)
      glow(scene,x,2,z,5,7,0x7bdfff,.15)
    }
  }
  for(let i=0;i<34;i++){
    const x=i/2-8
    b(x,3.273,-25.68,.38,.024,.25,lit,3);b(x,3.62,-25.79,.34,.163,.13,0x1d2b39)
    if(i%5===0)b(x,1.48,-24.9,.13,2.96,.13,0x162128)
  }
  for(let j=0;j<5;j++){
    const pts=[]
    for(let i=0;i<=44;i++){
      const u=i/44
      pts.push(new T.Vector3(-15+u*33,16-j*.47+u*3.15-Math.sin(u*Math.PI)*(4.3+j*.21),-27+j*1.7+5*u))
    }
    const curve=new T.CatmullRomCurve3(pts)
    mesh(scene,new T.TubeGeometry(curve,50,j===1?.033:.012,6,false),material(dark))
    for(let k=0;k<6;k++){
      const pos=curve.getPoint(.16+.11*k)
      b(pos.x,pos.y,pos.z,.074,.101,.071,dark)
      if(j===4){
        b(pos.x,pos.y-.1,pos.z,.071,.051,.084,0xff4825,4.7)
        glow(scene,pos.x,pos.y-.1,pos.z,1.6,1.6,0xff3311,.38)
      }
    }
  }
  finish()
}
