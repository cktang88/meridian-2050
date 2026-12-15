import * as T from 'three/webgpu'
import {builder,mesh,glow,group} from './build.js'
import {batch,glazing} from './details.js'
import {stream} from './optics.js'
import {panel} from './district.js'

const frame=0x272d33,wood=0x955639,dark=0x10191f,paper=0xe5d5b1,gold=0xc88943

function clocks(root,b){
  const brass=new T.MeshStandardMaterial({roughness:.42,metalness:.24,emissive:0x241305})
  const mounts=batch(root,new T.CylinderGeometry(.5,.5,1,32),brass)
  const dial=batch(root,new T.CircleGeometry(.5,36),new T.MeshBasicMaterial())
  for(let i=0;i<7;i++){
    const x=(i-3)*.55,y=2.2+(i%2?.15:0),d=i===3?.65:.448
    mounts(x,y,-.13,d,.19,d,i%2?wood:gold,Math.PI/2)
    dial(x,y,-.031,d*.91,d*.91,1,paper)
    for(let j=0;j<12;j++){
      const a=j*Math.PI/6
      b(x-Math.sin(a)*d*.361,y+Math.cos(a)*d*.361,-.02,.017,d*.086,.008,dark,1,0,a)
    }
    for(let j=0;j<2;j++){
      const a=j?1.362:(i-3)*.524-.15,l=d*(j?.32:.232)
      b(x-Math.sin(a)*l*.5,y+Math.cos(a)*l*.5,.003+j*.01,.016,l,.009,dark,1,0,a)
    }
    b(x,1.42,-.18,.38,.45,.12,wood)
    for(let k=0;k<8;k++)b(x,1.28+k*.041,-.105,.36,.036,.036,k%2?frame:gold)
  }
  for(const y of [.84,1.16]){
    b(0,y,.44,3.84,.029,.51,wood)
    for(let k=-11;k<=11;k++){
      const x=k*.159
      b(x,y+.108,.45,.059,.203,.053,k%2?wood:dark)
      mounts(x,y+.121,.486,.088,.027,.088,gold,Math.PI/2)
      dial(x,y+.121,.501,.072,.072,1,k%2?paper:dark)
    }
  }
  mounts.finish();dial.finish()
}

function audio(root,b){
  const cans=batch(root,new T.CylinderGeometry(.5,.5,1,24),new T.MeshStandardMaterial({roughness:.38,emissive:0x0a1720}))
  const bows=batch(root,new T.TorusGeometry(.151,.017,7,22,Math.PI),new T.MeshStandardMaterial({emissive:0x0b1419}))
  for(let i=0;i<5;i++){
    const x=(i-2)*.736
    b(x,1.8,-.27,.686,1.9,.16,frame)
    for(let j=0;j<23;j++)b(x-.31+j*.028,1.77,-.14,.011,1.81,.08,0x376979)
    for(let j=0;j<3;j++){
      const y=1.285+j*.542,col=[0x76cdde,0xf29147,0xb6ac86][(i+j)%3]
      b(x,y-.21,.09,.55,.047,.47,dark)
      b(x,y-.226,.33,.39,.014,.014,0x95e8ff,2)
      b(x,y,.096,.034,.397,.033,0x779399)
      bows(x,y+.01,.095,1,1,1,col)
      for(let s of [-1,1]){
        cans(x+s*.143,y-.041,.095,.168,.081,.159,dark,0,0,s*1.42)
        cans(x+s*.19,y-.046,.095,.114,.025,.119,col,0,0,s*1.42)
      }
    }
  }
  cans.finish();bows.finish()
}
function produce(root,b){
  const fruit=batch(root,new T.SphereGeometry(.5,10,7),new T.MeshStandardMaterial({roughness:.41,emissive:0x210d02}))
  const r=stream(616),hues=[0xacab2b,0xe64c25,0x51813d,0xdf9223,0x9d502b,0x755543]
  for(let i=0;i<5;i++)for(let j=0;j<5;j++){
    const x=(i-2)*.752,y=.46+j*.403,z=.91-.25*j
    const k=(i+2*j+j%2)%6
    b(x,y,z,.73,.056,.46,wood)
    for(const s of [-1,1]){
      b(x+s*.351,y+.107,z,.037,.221,.46,wood)
      for(let l=0;l<2;l++)b(x,y+.043+.071*l,z+s*.208,.722,.051,.031,wood)
    }
    for(let f=0;f<27;f++){
      const d=.095+r()*.041
      const u=x-.274+(f%6)*.103+r()*.04,v=z-.137+Math.floor(f/6)%3*.12+r()*.039
      const h=y+.126+(f>17?.083:0)+r()*.026
      fruit(u,h,v,d,d*(k===2?2:.97),d,hues[k],r(),r(),r()-.5)
      if(f>17)b(u,h+d*.51,v,.009,.031,.011,0x51442a,1,0,.21)
    }
    b(x-.134,y+.089,z+.238,.168,.082,.013,paper)
    for(let a=-3;a<4;a++)b(x-.134+a*.015,y+.089,z+.247,.006,.044*r(),.005,frame)
  }
  fruit.finish()
}
export function inventory(base,i,b){
  if(i===0){
    b(0,1.39,.27,4.33,2.82,.14,dark)
    b(0,1.372,.472,.396,.773,.161,frame)
    panel(base,0,1.435,.562,.33,.504,(g,w,h)=>{
      g.fillStyle='#052733';g.fillRect(0,0,w,h)
      g.lineWidth=32;g.strokeStyle='#86fff0'
      for(let j=0;j<3;j++){g.beginPath();g.arc(500,511,87+j*109,-1,4.13);g.stroke()}
      g.fillStyle='#b8faff';g.font='bold 144px Arial';g.fillText('TAP PASS',77,1129,842)
      g.fillRect(77,1239,843,12)
    },1.8)
  }else{
    b(0,.391,.19,4.064,.789,.99,frame)
    if(i===1)clocks(base,b)
    if(i===2)audio(base,b)
    if(i===3)produce(base,b)
    if(i<3){
      for(let k=-2;k<=2;k++)b(k,1.411,.814,.04,2.85,.047,frame)
      mesh(base,new T.PlaneGeometry(4.01,2.819),glazing(),0,1.443,.791)
      b(0,.759,.812,4.138,.084,.083,gold)
    }
  }
}

export function vending(scene,x,z,angle){
  const root=group(scene,x,0,z);root.rotation.y=angle
  const {box:b,finish}=builder(root),r=stream(231)
  const can=batch(root,new T.CylinderGeometry(.5,.5,1,16),new T.MeshStandardMaterial({emissive:0x382f29}))
  b(0,1.12,0,1.44,2.24,.774,0x77251c)
  b(0,1.414,.394,1.287,1.184,.06,0xcbe6fd,.63)
  for(let k=0;k<3;k++){
    const y=1.662-k*.349
    b(0,y,.505,1.284,.098,.2,frame)
    for(let i=0;i<10;i++){
      const x=(i-4.5)*.125
      if(i===4&&k===2)continue
      const d=.073+r()*.023
      can(x,y+.154,.51,d,.201,d,[0xdc4624,0x457176,0xe59836,0x456683,0x3f855c][(i+k)%5])
      can(x,y+.139,.51,d+.003,.058,d+.003,paper)
      can(x,y+.255,.51,d+.002,.009,d+.002,0xb1bcbb)
      b(x,y,.619,.062,.024,.026,0xbdffff,2)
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
    b(u,.57,.314,.205,.112,.028,paper)
  }
  finish()
}
