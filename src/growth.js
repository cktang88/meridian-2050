import {mapped} from './finishes.js'
import * as T from 'three/webgpu'
import {uv,positionLocal,normalWorld,vec3,sin,smoothstep} from 'three/tsl'
import {builder,mesh} from './build.js'
import {foundry} from './patina.js'
import {batch} from './details.js'
import {clock,stream,grain} from './optics.js'
import {irradiance} from './radiance.js'

// Planted street trees and volunteer growth in the gutters share one
// asymmetric folded leaf. Instance coordinates describe the petiole.
export function growth(scene){
  const r=stream(8601),{box:b,finish}=builder(scene),{pipe,build}=foundry(scene)
  const leaf=new T.PlaneGeometry(1,1,2,6),v=leaf.attributes.position
  for(let i=0;i<v.count;i++){
    const t=v.getY(i)+.5,x=v.getX(i)
    v.setXYZ(i,x*(.005+.99*Math.sin(t*Math.PI)**.78)+.11*t*t,t,.48*t*t-.18*Math.abs(x))
  }
  leaf.computeVertexNormals()
  const m=new T.MeshBasicNodeMaterial({side:T.DoubleSide})
  const q=uv(),u=q.x.sub(.5).abs()
  const mid=smoothstep(0,.036,u).oneMinus()
  const veins=sin(u.mul(31).sub(q.y.mul(76))).mul(.095)
  const light=irradiance()
  m.colorNode=vec3(.73,.83,.87).mul(normalWorld.y.mul(.47).add(.78),mid.mul(.42).add(veins,grain(q.mul(.073)).a.mul(.71),.64))
    .mul(light.rgb.mul(1.9).add(.48))
  m.positionNode=positionLocal.add(vec3(sin(clock.mul(1.63).add(positionLocal.y.mul(4.3))).mul(q.y,.043),0,0))
  const leaves=batch(scene,leaf,m)
  const palette=[0x29401d,0x435724,0x596427,0x77913b,0x263b26,0x896430]
  function tuft(x,y,z,size,n){
    for(let k=0;k<n;k++){
      const l=size*(.43+r()*.69)
      leaves(x,y,z,l*(.33+.34*r()),l,l,palette[Math.floor(r()*palette.length)],r()*2.46-1.23,r()*6.28,r()*4.8-2.4)
    }
  }
  function tree(x,z,h,spread){
    b(x,.38,z,.93,.759,1.08,0x4e4741)
    b(x,.721,z,.993,.136,1.15,0x736457)
    b(x,.792,z,.858,.038,.976,0x1a1913)
    for(let k=0;k<12;k++)tuft(x+r()*.72-.36,.785,z+r()*.82-.41,.312,10)
    const center=[x+.17,h*.7,z-.104]
    pipe([[x,.63,z],[x-.11,h*.41,z+.024],center],.092,0x392c20)
    for(let k=0;k<11;k++){
      const a=k*2.399,rad=spread*(.41+.55*r())
      const ex=x+Math.sin(a)*rad,ey=h*(.634+r()*.46),ez=z+Math.cos(a)*rad
      pipe([center,[(ex+x)*.5,ey-.29,(ez+z)*.5],[ex,ey,ez]],.029,0x413322)
      for(let j=0;j<9;j++){
        const t=[ex+r()*.91-.46,ey+r()*.68-.26,ez+r()*.97-.38]
        pipe([[ex,ey,ez],t],.007,0x392d21)
        tuft(...t,.24,15)
      }
    }
  }
  tree(-4.573,8.72,4.37,2.32)
  tree(5.77,15.38,5.62,2.61)
  tree(-5.235,13.47,3.9,1.58)
  tree(6.81,-8.26,3.91,1.06)
  for(let i=0;i<74;i++){
    const side=i%2?1:-1,back=i%4===2
    const x=back?r()*16-8:side<0?-5.67:9.96
    const z=back?19.632:4.18-r()*15.58
    const y=(side<0&&!back?5.21:4.28)+3.21*Math.floor(r()**1.64*5)
    b(x,y,z,back?1.08:.29,.283,back?.28:1.08,i%3?0x4e4239:0x76442f)
    for(let j=0;j<6;j++)tuft(x+(back?r()-.5:0),y+.146,z+(back?0:r()-.5),.344,13)
    const length=.36+r()**2*1.32
    for(let t=0;t<length;t+=.081){
      tuft(x+(back?.1:-side*.237)+.053*Math.sin(6*t+i),y+.13-t,z+(back?-.17:0),.174,4)
    }
  }
  for(let i=0;i<6;i++){
    const y=5.54+i*.143,z=-3.91-i*1.36
    pipe([[-5.91,y+1.45,z],[.323,y+.15,z-.86],[10.16,y+2.27,z-1.89]],i%2?.014:.027,0x10171c)
  }
  for(let k=0;k<8;k++){
    const x=k%2?9.7:-5.365,y=(k%2?5.616:6.412)+3.21*Math.floor(k/2),z=-10.28+r()*12
    pipe([[x,y,z],[x,y-.097,z+1.55],[x,y,z+3.18]],.014,0x101318)
    for(let i=0;i<5;i++){
      const h=.48+r()*.438
      const cloth=new T.PlaneGeometry(.473,h,14,8),p=cloth.attributes.position
      for(let j=0;j<p.count;j++){
        const a=p.getX(j),b=p.getY(j)
        p.setZ(j,.037*Math.sin(51*a+b)+.07*b*b)
      }
      cloth.computeVertexNormals()
      const drape=mesh(scene,cloth,mapped('weave',{color:[0x473739,0xb2aca0,0x38464e,0x8d5b50,0x294657][(i+2*k)%5],side:T.DoubleSide}),x,y-h*.5-.069,z+.371+.556*i)
      drape.rotation.y=Math.PI*.5
    }
  }
  leaves.finish();build();finish()
}
