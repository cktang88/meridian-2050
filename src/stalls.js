import {mapped} from './finishes.js'
import * as T from 'three/webgpu'
import {builder,mesh,glow,group} from './build.js'
import {panel} from './district.js'
import {batch,glazing} from './details.js'
import {stream} from './optics.js'

const frame=0x272d33,dark=0x10191f,paper=0xe5d5b1
export function vending(scene,x,z,angle){
  const root=group(scene,x,0,z);root.rotation.y=angle
  const {box:b,finish}=builder(root),r=stream(231)
  const can=batch(root,new T.CylinderGeometry(.5,.5,1,16),mapped('paint',{emissive:0x382f29}))
  b(0,1.12,0,1.44,2.24,.774,0x77251c)
  b(0,1.414,.394,1.287,1.184,.06,0xcbe6fd,.63)
  for(let k=0;k<3;k++){
    const y=1.662-k*.349
    b(0,y,.505,1.284,.098,.2,frame)
    const menu=[['Pear soda','Sea salt lime','Yuzu peel'],['Oat tea','Cold brew','Red bean'],['Still water','Ginger','Plum fizz']][k]
    panel(root,0,y,.611,1.27,.083,(g,w,h)=>{
      g.fillStyle='#171a19';g.fillRect(0,0,w,h)
      for(const [j,name] of menu.entries()){
        const left=[7,309,708][j]
        g.font='bold 32px Arial';g.fillStyle='#ffeece';g.fillText(name,left,42,177)
        g.fillStyle=j===1&&k===2?'#ff6936':'#7bfadd'
        g.font='bold 26px monospace';g.fillText(j===1&&k===2?'SOLD OUT':'$'+[12,16,9][k],left+193,42,j===1?177:74)
      }
    },1.44)
    for(let i=0;i<10;i++){
      const x=(i-4.5)*.125,j=i<3?0:i<7?1:2
      if(j===1&&k===2)continue
      const bottle=k===2||k===1&&j===0,d=bottle?.079:.092,h=bottle?.166:.17+.015*j
      const tint=[[0x99a136,0x428778,0xf19c19],[0xcda883,0x412617,0xb83424],[0x7dddf1,0xad7922,0x8e3d60]][k][j]
      can(x,y+.05+h/2,.51,d,h,d,tint)
      can(x,y+.121+r()*.01,.51,d+.003,.033+j*.017,d+.003,j===0?paper:0x342623)
      can(x,y+.071,.51,d+.002,.008,d+.002,0xe7a443)
      if(bottle){
        can(x,y+.238,.51,.043,.053,.043,tint)
        can(x,y+.27,.51,.046,.021,.046,paper)
      }else can(x,y+.05+h,.51,d+.002,.009,d+.002,0xb1bcbb)
    }
  }
  can.finish()
  b(.469,.578,.408,.262,.334,.12,dark)
  b(.461,.612,.48,.13,.08,.031,0x92ecfc,2)
  b(-.13,.41,.451,.78,.246,.161,frame)
  b(-.13,.41,.548,.739,.19,.051,dark)
  b(0,2.044,.523,1.406,.107,.29,0x852820)
  b(0,1.982,.55,1.262,.024,.114,0xd1efff,4.3)
  glow(root,0,1.84,.69,2.4,2.3,0x9cdbff,.62)
  mesh(root,new T.PlaneGeometry(1.312,1.15),glazing(),0,1.415,.627)
  for(let i=0;i<2;i++){
    const u=.979+i*.55
    b(u,.478,0,.476,.95,.58,i?0x206453:0x424d59)
    b(u,.97,0,.511,.104,.623,dark)
    b(u,.731,.301,.368,.125,.023,dark)
    panel(root,u,.57,.318,.34,.112,(g,w,h)=>{
      g.fillStyle=i?'#c4e4bc':'#dddad0';g.fillRect(0,0,w,h)
      g.fillStyle='#1d3938';g.font='bold 154px Arial';g.fillText(i?'Bottles':'Cans',74,211,857)
    },1.28)
  }
  finish()
}
