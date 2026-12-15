import {inventory,vending} from './stalls.js'
import {kitchen} from './kitchen.js'
import * as T from 'three/webgpu'
import {builder,mesh,group,glow} from './build.js'
import {clock,stream,grain} from './optics.js'
import {vec2,vec3,sin,uv,smoothstep,positionWorld,normalWorld,cameraPosition} from 'three/tsl'
import {irradiance} from './radiance.js'
import {panel} from './district.js'

const iron=0x252932,soot=0x0c151b,chrome=0x89999c,heat=0xff8734
// Several advected noise scales shear in the draft coming off the road.
function plume(parent,x,y,z,w,h,heatColor,power){
  const m=new T.MeshBasicNodeMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending,fog:false})
  const p=uv(),t=clock.mul(.17),lift=p.y.sub(t)
  const low=grain(vec2(p.x.mul(.34),lift.mul(.46))).a
  const curl=grain(vec2(p.x.mul(.71).add(low.mul(.15)),lift.mul(.95).sub(t.mul(.4)))).a
  const q=p.x.sub(.5).add(p.y.mul(sin(t.mul(1.8).sub(p.y.mul(4))).mul(.14)),curl.sub(.49).mul(.36))
  const shape=smoothstep(0,.4,q.abs().div(p.y.add(.32))).oneMinus()
  m.colorNode=vec3(...new T.Color(heatColor).toArray())
  m.opacityNode=shape.mul(smoothstep(.34,.69,low.mul(.51).add(curl.mul(.49))),p.y.oneMinus(),smoothstep(0,.12,p.y),power)
  mesh(parent,new T.PlaneGeometry(w,h),m,x,y+h*.5,z)
}
function stencil(g,W,H,title,sub,ink,bg){
  g.fillStyle=bg;g.fillRect(0,0,W,H)
  g.fillStyle=ink;g.textAlign='center'
  g.font='900 '+H*.58+'px Arial';g.fillText(title,500,H*.62,927)
  g.font='bold '+H*.14+'px monospace';g.fillText(sub,500,H*.88,900)
  for(let i=0;i<12;i++)g.fillRect(i*89,0,4,H*.045)
}

export function market(scene){
  const r=stream(1932)
  const shop=group(scene,-4.71,0,4.34);shop.rotation.y=Math.PI/2
  const {box:b,finish}=builder(shop)
  // The old call booth became a kitchen. Its wiring chase is still exposed.
  b(0,1.92,-2.28,3.87,3.85,.18,iron)
  for(let i=0;i<23;i++)for(let j=0;j<9;j++)b(-1.76+i*.16,1.02+j*.164,-2.16,.157,.16,.074,0xb7865d,r()*.42+.36)
  for(const s of [-1,1]){
    b(s*1.86,1.9,-1.37,.12,3.8,1.96,0x413229)
    b(s*1.84,1.84,-.33,.11,3.68,.13,iron)
    b(s*1.78,2.72,-.24,.024,1.53,.053,0xff9c51,4)
    b(s*1.86,3.6,-.21,.19,.12,1.47,iron)
  }
  for(let i=0;i<4;i++)b(0,3.33+i*.129,-.68,3.54,.08,.113,i===2?0x99542b:iron)
  b(0,3.53,-.31,3.74,.13,1.13,iron)
  b(0,3.1,.19,3.76,.79,.11,soot)
  panel(shop,0,3.1,.25,3.61,.7,(g,W,H)=>stencil(g,W,H,'T H I R D   S H I F T','NOODLES      /      RICE      /      HOT TEA','#ffdf93','#5a1209'),2.82)
  for(let j=0;j<2;j++){
    const x=j?1.19:-1.19
    b(x,2.64,.13,1.13,.045,.064,0xffd172,4.3)
    glow(shop,x,2.54,.05,3.2,1.47,heat,.56)
  }
  b(0,2.373,-1.086,3.58,.094,.121,iron)
  b(0,2.65,-1.61,3.62,.46,1.03,0x603923)
  for(let i=0;i<55;i++)b(-1.75+i*.065,2.62,-1.082,.025,.36,.036,iron)
  b(0,2.412,-1.56,3.47,.061,.68,0xffaa47,1.55)
  for(let k=0;k<2;k++){
    const y=1.46+k*.48
    b(0,y,-1.95,3.58,.058,.39,0x956843)
  }
  b(0,.48,-.33,3.65,.94,.76,0x422518)
  for(let i=0;i<48;i++)b(-1.79+i*.076,.46,.06,.068,.85,.038,0x87412a,.42+r()*.31)
  b(0,.18,.092,3.68,.19,.05,iron)
  b(0,.91,.052,3.64,.025,.07,heat,1.77)
  b(0,.982,-.28,3.79,.083,.96,chrome)
  for(let j=0;j<11;j++){
    const x=-1.55+r()*.43,z=.076+r()*.073
    b(x,1.037+.002*j,z,.082,.001,.13,0xcfb88d,.85,r()*.72)
  }
  for(let j=0;j<7;j++){
    const x=.53+j*.125
    b(x,2.142,-.124,.083,.147+r()*.079,.004,0xdfc9a2,.81,0,r()*.1)
    b(x,2.208,-.107,.046,.037,.014,iron)
    for(let k=0;k<9;k++)b(x,2.161-k*.009,-.118,.04+r()*.032,.003,.003,0x493228)
  }
  // Rolled rims, stacked bowls, steam pans, ticket printer and chopstick caddies.
  // Rough steel picks up the counter lamps and the passing cool street light.
  const steel=new T.MeshStandardNodeMaterial({color:0x8c8e89,roughness:.24,metalness:.78})
  const ray=positionWorld.sub(cameraPosition).normalize().reflect(normalWorld)
  const scuff=grain(positionWorld.xz.mul(.69).add(positionWorld.y.mul(1.294))).r
  const reflected=irradiance(positionWorld.add(ray.mul(1.26)))
  const strip=ray.z.sub(.61).abs().mul(-21).exp().add(ray.z.add(.43).abs().mul(-15).exp())
  const metalUV=vec2(positionWorld.x.add(positionWorld.z),positionWorld.y)
  const tarnish=grain(metalUV.mul(vec2(.67,.22))).a
  const oil=smoothstep(.43,.7,tarnish.add(scuff.mul(.13)))
  const abrasion=grain(metalUV.mul(vec2(.24,2.74))).b
  const drop=grain(metalUV.mul(vec2(1.23,.077))).a
  steel.roughnessNode=scuff.mul(.19).add(.22,oil.mul(.24))
  steel.colorNode=vec3(.34,.32,.28).mul(oil.mul(-.53).add(1))
  steel.emissiveNode=reflected.rgb.mul(.49).add(vec3(1.22,.87,.58).mul(strip))
    .mul(abrasion.mul(.27).add(.18,drop.mul(.88)),oil.mul(-.63).add(1),scuff.mul(.24).add(.88))
  mesh(shop,new T.BoxGeometry(3.8,.012,.976),steel,0,1.028,-.28)
  function pot(x,y,z,radius,h,base,tint){
    const shape=[ [0,0],[base,.01],[radius,h*.87],[radius+.004,h],[radius-.008,h],[base-.015,.018],[0,.018] ]
    mesh(shop,new T.LatheGeometry(shape.map(v=>new T.Vector2(...v)),32),tint===0x918476?steel:new T.MeshStandardMaterial({color:tint,roughness:.36}),x,y,z)
  }
  for(const x of [-.97,-.37]){
    pot(x,1.034,-.32,.234,.24,.227,0x918476)
    mesh(shop,new T.TorusGeometry(.234,.009,8,52),steel,x,1.273,-.32).rotation.x=Math.PI/2
    plume(shop,x,1.23,-.33,1.45,1.58,0xffdfb1,1.03)
    for(let s of [-1,1])b(x+s*.25,1.23,-.32,.076,.038,.15,iron)
  }
  for(let i=0;i<5;i++)pot(.39,1.035+.033*i,-.31,.124,.088,.057,0xffc690)
  for(const x of [-1.53,.78]){
    pot(x,1.035,-.064,.063,.152,.059,0x502111)
    for(let j=0;j<16;j++)b(x+r()*.084-.042,1.218,-.114+r()*.085,.009,.24+r()*.043,.009,0xf7b570,.9,0,r()*.38-.19)
  }
  b(1.43,1.14,-.24,.36,.218,.36,iron)
  b(1.43,1.26,-.12,.15,.023,.19,0xc9cdba)
  b(1.43,1.165,-.048,.077,.021,.014,0x73fff3,2)
  kitchen(shop,b,steel)
  for(let k=0;k<2;k++){
    const x=k?1.666:-1.664
    b(x,1.779,.091,.297,.735,.042,iron)
    panel(shop,x,1.779,.114,.278,.72,(g,W,H)=>{
      g.fillStyle=k?'#942a13':'#f3d49a';g.fillRect(0,0,W,H)
      g.fillStyle=k?'#fff0c8':'#33180b'
      g.font='bold 213px Arial';g.fillText(k?'EXTRA':'BOWLS',84,302,833)
      for(let i=0;i<5;i++){
        const y=406+414*i
        g.fillRect(84,y,809,13)
        g.font='bold 140px Arial';g.fillText((k?['EGG','RICE','TEA','CHILI','KELP']:['MISO','SHOYU','BEEF','PORK','PICKLE'])[i],86,y+168)
        g.font='bold 186px monospace';g.fillText((k?['1.20','2.00','1.50','0.50','0.80']:['6.50','6.20','8.50','7.50','5.50'])[i],402,y+363)
      }
    },1.14)
  }
  finish()
  vending(scene,5.82,14.09,-2.47)
  // Refitted depots along the opposite arcade.
  for(let i=0;i<4;i++){
    const base=group(scene,8.53,0,3.67-i*4.58)
    base.rotation.y=-1.41
    const {box,finish:build}=builder(base)
    const lamp=[0xff3914,0xffad52,0x7ae4f7,0xff8155][i]
    box(0,2,-1.61,4.41,4,2.17,iron)
    box(0,1.67,-.502,4.22,2.99,.088,lamp,i===0?.18:.26)
    // Numbered locker fronts and a broken strip light at the end of the row.
    if(i===0)for(let column=0;column<6;column++)for(let row=0;row<5;row++){
      const x=-1.81+column*.72,y=.35+row*.551
      box(x,y,.356,.682,.535,.087,0x2a3039,r()*.53+.57)
      box(x-.18,y+.12,.403,.12,.047,.018,0xb5a078,.71)
      box(x+.206,y,.41,.049,.014,.022,r()<.48?0xff4724:0x83ebff,2.74)
      box(x+.22,y-.094,.41,.043,.127,.025,soot)
    }
    box(0,3.09,.15,4.53,.31,2.35,iron)
    box(0,2.919,.16,4.33,.054,1.91,lamp,2.6)
    inventory(base,i,box)
    for(const s of [-1,1])box(s*2.09,1.49,1.14,.113,2.96,.113,iron)
    box(0,3.51,1.23,4.5,.82,.19,iron)
    panel(base,0,3.51,1.339,4.37,.77,(g,W,H)=>stencil(g,W,H,['P A R C E L   9','W A T C H   R E P A I R','A U R A L','D A Y   M A R K E T'][i],['DROP OFF   /   COLLECTION','CIRCUITS  +  GLASS','HEARING   /   3D FIT','GROWERS   02 – 16'][i],'#ffe4b7',['#911309','#391b12','#0b384e','#6d2009'][i]),2.2)
    glow(base,0,2.26,1.35,6,5,lamp,.57)
    if(i===1)plume(base,1.4,.04,1.11,2.44,3.09,0xffbd8f,.68)
    build()
  }
  for(const x of [-3.14,1.9,8.13])plume(scene,x,.04,-18.4,6.05,4.96,x>0?0x9edfff:0xffaf81,.79)
}
