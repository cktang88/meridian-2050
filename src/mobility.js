import * as T from 'three/webgpu'
import {builder,glow,group,mesh,material,canvasMap} from './build.js'
import {stream} from './optics.js'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'

const dark=0x0c1119,brake=0xff1d05,white=0xb8f3ff
export const cabPosition=(i,t)=>{
  const s=i<5?1:-1
  const advance=(i<5?6.1:4.8)*t+2.7*Math.sin(.73*t)
  return s*(T.MathUtils.euclideanModulo(advance+[2,12,29,46,54,7,16,27,38,55][i],64)-32)
}
export function mobility(city){
  const r=stream(2761),cars=[],freight=[]
  const body=new RoundedBoxGeometry(4.38,.64,1.86,2,.18)
  const cabin=new RoundedBoxGeometry(3.48,.92,1.76,3,.34)
  const wheel=new T.CylinderGeometry(.335,.335,.2,22)
  const rim=new T.CylinderGeometry(.183,.183,.205,18)
  const wheelMat=material(0x07090d),rimMat=material(0x202733)
  const mask=canvasMap(128,128,g=>{
    const radial=g.createRadialGradient(64,64,0,64,64,64)
    radial.addColorStop(0,'#fff');radial.addColorStop(.55,'#ffffff55')
    radial.addColorStop(1,'#ffffff00');g.fillStyle=radial;g.fillRect(0,0,128,128)
  })
  for(let i=0;i<10;i++){
    const s=i<5?1:-1
    const cab=group(city,0,0,s>0?-20.43:-23.37)
    cars.push(cab);cab.rotation.y=s>0?0:Math.PI
    const {box:b,finish}=builder(cab)
    const paint=[0xa6b3ab,0x152733,0xcc441d,0x395064,0x728894,0x151a22][i%6]
    mesh(cab,body,material(paint,.52),0,.57,0)
    mesh(cab,cabin,material(0x071319),-.17,1.05,0)
    b(-.19,1.493,0,2.87,.064,1.42,paint,.72)
    b(-.19,1.531,0,2.79,.017,1.32,0xffc7a1,.59)
    if(i%3!==0)b(-.51,1.587,0,.62,.164,.46,0xffad58,3.5)
    for(const j of [-1,1]){
      const x=1.48*j
      mesh(cab,wheel,wheelMat,x,.343,.88*s).rotation.x=Math.PI*.5
      mesh(cab,rim,rimMat,x,.343,.89*s).rotation.x=Math.PI*.5
      b(-.19,.84,j*.931,3.79,.037,.042,paint,1.6)
      b(-.19,.79,j*.935,3.84,.032,.023,0xffbf8f,.51)
      b(-.19,.34,j*.936,2.1,.058,.027,dark)
      for(let k=0;k<3;k++){
        b(-1.08+k*.9,1.17,j*.886,.81,.285,.015,k===0?0x8c492e:0x4d656e,r()*.51+.12)
        b(-1.08+k*.9,1.311,j*.894,.73,.025,.01,white,r()*.68)
        b(-1.04+k*.9,1.075,j*.898,.23,.29,.012,0x14181a)
      }
      b(2.13,.695,j*.62,.12,.075,.51,white,8)
      b(1.96,.705,j*.909,.41,.067,.062,white,6)
      b(-2.14,.746,j*.62,.15,.108,.54,brake,8)
      b(-1.94,.746,j*.908,.45,.112,.078,brake,8)
    }
    b(2.2,.58,0,.037,.041,1.67,white,5)
    b(-2.2,.58,0,.037,.053,1.74,brake,7)
    finish()
    for(const k of [1,-1]){
      const hue=k>0?white:brake
      glow(cab,2.17*k,.71,s,4.15,2.28,hue,1.85)
      glow(cab,2.15*k,.71,s,5.68,.21,hue,2.9)
      const pool=new T.MeshBasicMaterial({color:hue,map:mask,transparent:true,blending:T.AdditiveBlending,opacity:k>0?.39:.22,depthWrite:false})
      mesh(cab,new T.PlaneGeometry(k>0?5.8:2,2.45),pool,k>0?3.29:-2.45,.015,0).rotation.x=-Math.PI*.5
    }
  }
  const ramp=group(city,0,12.43,-26)
  ramp.rotation.set(0,-.28,.164)
  for(let i=0;i<7;i++){
    const car=group(ramp)
    const {box:b,finish}=builder(car)
    b(0,.11,0,2.14,.3,1.05,dark)
    b(0,.72,0,1.72,1.07,1.26,i%3?0x394953:0xd06727)
    b(0,1.28,0,1.88,.08,1.4,0x142433)
    for(let k=0;k<8;k++)b(k*.22-.77,.73,.64,.052,.98,.032,0x152028)
    b(0,1.19,.66,1.64,.067,.05,0xffbc67,5)
    b(.9,1.04,.5,.084,.17,.44,white,8)
    b(-.9,1.04,.5,.084,.17,.44,brake,8)
    glow(car,.93,1.07,.68,3,1,white,1)
    finish();freight.push(car)
  }
  return t=>{
    cars.forEach((car,i)=>car.position.x=cabPosition(i,t))
    freight.forEach((car,i)=>car.position.x=(i*7.13+t*3.78)%52-26)
  }
}
