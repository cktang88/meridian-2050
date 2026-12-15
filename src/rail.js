import {finishMap,unpackNormal} from './finishes.js'
import * as T from 'three/webgpu'
import {cameraViewMatrix,texture,uv,normalWorld,positionWorld,positionLocal,cameraPosition,vec2,vec3,smoothstep} from 'three/tsl'
import {batch,glazing} from './details.js'
import {group,builder,mesh,glow,canvasMap} from './build.js'
import {grain,stream} from './optics.js'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'

function alloy(){
  const mat=new T.MeshBasicNodeMaterial()
  const steel=texture(finishMap('brush'),uv().mul(vec2(4,1.2)))
  const relief=unpackNormal(steel,.34).transformDirection(cameraViewMatrix)
  const v=positionWorld.sub(cameraPosition).normalize().reflect(relief)
  const p=positionWorld.add(v.mul(7))
  const grime=grain(positionLocal.xy.mul(vec2(.29,.017))).a
  const brush=grain(positionLocal.xy.mul(vec2(.019,1.4))).g
  const salt=grain(positionLocal.xy.mul(vec2(.61,.061))).a
  const patina=grain(positionLocal.xy.mul(vec2(.074,.167))).b
  const lamps=p.x.add(p.z.mul(.68)).mul(1.494).sin().abs().pow(28)
  const warm=p.x.add(p.z).mul(.97).sin().abs().pow(12)
  const line=p.y.sub(3.8).abs().mul(-2.4).exp()
  mat.colorNode=vec3(.061,.095,.125).add(vec3(.37,.105,.033).mul(warm),vec3(.84,.56,.27).mul(line))
    .add(vec3(1,.69,.39).mul(lamps,.72,salt.add(.4)))
    .mul(steel.b.mul(-.71).add(1.21),grime.mul(.81).add(brush.mul(.38),.24),patina.mul(.28).add(salt.mul(1.5),.052),smoothstep(-.85,.2,normalWorld.y).add(.13))
  return mat
}

export function rollingStock(train,profiles){
  const r=stream(1081),dark=0x10171a,alloyGray=0x657379,cream=0xffeac2,orange=0xff6d22
  const body=group(train),{box:b,finish}=builder(body)
  const skin=batch(body,new RoundedBoxGeometry(1,1,1,1,.046),alloy())
  const rubber=batch(body,new RoundedBoxGeometry(1,1,1,1,.104),new T.MeshBasicMaterial())
  const wheels=batch(body,new T.CylinderGeometry(.5,.5,1,16),new T.MeshBasicMaterial())
  const riders=group(body)
  const rider=profiles.map(g=>batch(riders,g,new T.MeshStandardMaterial({roughness:.78,vertexColors:true,emissive:0x191512})))
  const route=canvasMap(768,152,(ctx,w,h)=>{
    ctx.fillStyle='#11171b';ctx.fillRect(0,0,w,h)
    ctx.fillStyle='#ff7d28';ctx.fillRect(6,5,168,142)
    ctx.fillStyle='#151a1c';ctx.font='bold 110px Arial';ctx.fillText('04',27,116)
    ctx.fillStyle='#ffe6b9';ctx.font='bold 76px Arial';ctx.fillText('Port Arc',210,84)
    ctx.font='bold 30px monospace';ctx.fillText('VIA   CENTRAL      •      LOCAL',210,130)
  })
  const display=new T.MeshBasicMaterial({map:route,color:new T.Color(2.7,2.7,2.7)})
  const glass=glazing()
  for(let car=-2;car<=2;car++){
    const x=car*14.49
    b(x,.29,0,14.09,.32,2.68,dark)
    b(x,.478,0,14.1,.07,2.69,0x806756)
    b(x,2.93,0,14.12,.24,2.65,alloyGray)
    b(x,2.786,0,14.06,.08,2.62,cream,.58)
    for(let i=-1;i<2;i++){
      skin(x+3.85*i,3.12,0,3.36,.23,1.9)
      for(let k=0;k<14;k++)b(x+3.85*i-1.48+k*.228,3.19,0,.055,.13,1.92,dark)
    }
    if(car<2)for(let k=0;k<6;k++)b(x+7.066+.068*k,1.63,0,.063,2.49,2.37,k%2?dark:alloyGray)
    for(const s of [-1,1]){
      const q=x+s*6.99
      b(q,1.63,0,.125,2.41,2.73,0x413f3b)
      b(q-s*.075,1.73,0,.061,2,.92,cream,.39)
      b(q-s*.116,1.91,0,.031,.83,.684,dark)
      b(x+s*4.61,.323,0,2.37,.39,2.09,dark)
      for(const offset of [-.71,.71]){
        wheels(x+s*4.61+offset,.285,1.08,.68,.22,.68,0x1a2128,Math.PI/2)
        wheels(x+s*4.61+offset,.285,1.21,.29,.23,.29,alloyGray,Math.PI/2)
      }
      skin(x,.699,s*1.377,14.084,.72,.11)
      skin(x,2.688,s*1.345,14.06,.593,.224)
      b(x,2.453,s*1.461,14.06,.115,.025,dark)
      b(x,1.102,s*1.434,14.072,.12,.03,dark)
      b(x,.938,s*1.44,14.08,.178,.038,0xe25419,1.51)
      b(x,.801,s*1.45,14.08,.034,.044,cream,.76)
      for(let k=0;k<5;k++)b(x,.49+k*.069,s*1.433,14.02,.021,.036,k===0?alloyGray:dark)
      b(x,2.603,s*.85,13.82,.131,.29,0xd8bc89,.9)
      b(x,2.525,s*.91,13.68,.029,.096,0xfff7dd,3.8)
      b(x,2.34,s*.68,13.76,.041,.045,alloyGray)
      b(x,2.333,s*.655,13.76,.012,.013,cream,2)
      b(x,.872,s*1.09,13.98,.19,.35,0x427b7e)
      b(x,1.066,s*1.21,13.98,.33,.129,0x426261)
      mesh(body,new T.PlaneGeometry(14.064,1.322),glass,x,1.78,s*1.41).rotation.y=s<0?Math.PI:0
      for(let i=0;i<=8;i++){
        const u=x-6.91+i*1.73
        b(u,1.793,s*1.365,.219,1.404,.203,dark)
        if(i%2)b(u,1.79,s*1.475,.103,1.38,.018,alloyGray)
        if(i===8)continue
        const mid=u+.865
        if(i===1||i===6){
          skin(mid,.785,s*1.481,1.54,.756,.058)
          for(const a of [-1,0,1]){
            b(mid+a*.782,1.501,s*1.505,.044,2.156,.063,dark)
            b(mid+a*.707,1.74,s*1.471,.136,1.41,.16,alloyGray)
          }
          b(mid,2.435,s*1.499,1.59,.1,.08,alloyGray)
          b(mid,.938,s*1.516,1.49,.146,.027,orange)
          b(mid,2.642,s*1.467,.144,.071,.03,0x68ffce,2)
        }else{
          for(const a of [-1,1])for(const k of [-1,1]){
            b(mid+a*.72,1.777+k*.612,s*1.425,.044,.171,.07,dark,1,0,-k*a*.81)
          }
          if(s<0){
            b(mid,2.286,-1.198,1.4,.29,.12,0xd9c396,1.05)
            for(let k=0;k<9;k++)b(mid-.62+k*.149,2.28,-1.123,.11,.19,.032,k%3?0x72544a:orange)
          }
        }
        b(u,1.53,s*.692,.036,2,.044,alloyGray)
        b(u+.017,1.53,s*.72,.01,2,.01,cream,2)
      }
      for(let k=0;k<27;k++){
        const u=x-6.5+.5*k
        b(u,2.249,s*.68,.035,.197,.042,0xad8940)
        for(const a of [-1,1])b(u+a*.042,2.126,s*.68,.022,.141,.029,0xffc741,2.8,0,a*.66)
        b(u,2.071,s*.68,.172,.025,.03,0xffbc44,2.8)
      }
    }
    if(rider.length)for(let k=0;k<22;k++){
      if(r()<.102)continue
      const height=1+r()*.085
      rider[Math.floor(r()*rider.length)](x-6.46+.614*k,.51,k%2===0?.993:r()*.52+.028,1,height,1,[0xf9d6af,0x91abb9,0xc9d6db,0xe4a785][k%4],0,r()*6.28)
    }
    for(let i=0;i<28;i++){
      const u=x-6.74+i*.492
      b(u,2.938,1.456,.013,.051,.022,alloyGray)
      b(u,.366,1.435,.048,.031,.027,alloyGray)
    }
    b(x+2.34,.62,1.467,.811,.258,.078,dark)
    for(let i=0;i<5;i++)b(x+2.34,.524+i*.049,1.508,.751,.019,.017,alloyGray)
    mesh(body,new T.PlaneGeometry(1.92,.38),display,x,2.744,1.474)
  }
  for(const s of [-1,1]){
    const x=s*36.03
    skin(x,1.51,0,.52,2.56,2.84)
    rubber(x+s*.202,2.001,0,.25,1.245,2.72,0x10222c)
    for(const k of [-1,1]){
      b(x+s*.286,1.04,k*.98,.04,.125,.61,s>0?0xd3faff:0xff2408,7)
      glow(body,x+s*.36,1.04,k,3.97,2,s>0?0xbbebff:0xff2e05,2)
    }
  }
  finish();skin.finish();rubber.finish();wheels.finish();rider.forEach(f=>f.finish())
  return t=>{
    body.position.y=.012*Math.sin(18*t)+.006*Math.sin(26*t)
    riders.rotation.x=.021*Math.sin(t*2.4)+.006*Math.sin(t*8)
  }
}
