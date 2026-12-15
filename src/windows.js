import * as T from 'three/webgpu'
import {builder,group,mesh,glow} from './build.js'
import {batch,glazing} from './details.js'
import {stream} from './optics.js'
import {panel} from './district.js'

const metal=0x43525a,rubber=0x0c1418,cement=0x364452,blue=0xaedfff,warm=0xffba73

export function neighborhood(scene,residents=[]){
  const r=stream(2645),glass=glazing(),pi=Math.PI
  function block(x0,y0,z0,angle,span,count,levels,commercial=false){
    const root=group(scene,x0,y0,z0);root.rotation.y=angle
    const {box:b,finish}=builder(root),width=span*count,H=3.21
    const fans=batch(root,new T.CylinderGeometry(.5,.5,1,24),new T.MeshBasicMaterial())
    const occupants=residents.map(g=>batch(root,g,new T.MeshStandardMaterial({roughness:.69,vertexColors:true})))
    for(let j=0;j<levels;j++){
      const y=j*H,offices=commercial&&j%4<2,bank=r()
      b(0,y,-1.45,width,.26,3.68,cement)
      b(0,y+.19,.14,width,.15,.19,metal)
      b(0,y+.01,.411,width,.041,.068,0x8298a1)
      b(0,y+.28,.24,width,.032,.04,rubber)
      if(j%3===0){
        for(let k=0;k<3;k++)b(0,y-.035*k,.47+k*.04,width,.032,.03,k===0?metal:rubber)
        for(let k=-width/2;k<width/2;k+=1.45)b(k,y,.49,.04,.26,.23,metal)
      }
      for(let i=0;i<count;i++){
        const x=(i-(count-1)*.5)*span
        const lit=(j===0&&i%3!==0)||r()<(offices?(bank>.56?.92:.24):.47)
        const tint=offices?(bank>.6?0xffebca:0xacf1fc):[0xffb262,0xffdb9e,0xff9651,0xb1e1ff,0xe7ffff][Math.floor(r()*5)]
        const tone=lit?tint:0x678eaa,L=lit?.58+r()*.94:.044+r()*.095
        const local=(dx,dy,dz,w,h,d,col,l=1,a=0,rot=0)=>b(x+dx,y+dy,dz,w,h,d,col,l,a,rot)
        const edge=span*.5
        local(-edge,1.6,-1.33,.18,3.19,3.14,cement)
        local(0,1.6,-2.97,span,3.12,.093,tone,L*.46)
        local(0,3,-1.47,span-.17,.07,2.95,tone,L*.92)
        local(0,.48,-.07,span,.53,.26,cement)
        for(let k=0;k<4;k++){
          local(-edge+span*k/4,1.79,.035,k?.053:.135,2.82,.16,k?metal:cement)
          local(-edge+span*k/4+.028,1.84,.127,.013,2.29,.021,0x85949d,.62)
        }
        for(const h of [.75,2.5,2.95])local(0,h,.014,span,.061,.14,metal)
        local(0,.69,.206,span,.062,.34,metal)
        for(let k=0;k<2;k++){
          const z=-.73-1.36*k
          local(0,2.92,z,span-.12,.089,.139,tone,L*.24)
          local(0,2.863,z,offices?span*.77:1.26,.05,.106,tone,lit?4.8:.074)
        }
        if(lit&&j<4)glow(root,x,y+2.66,-.25,3.6,2.26,tint,.16)
        if(j<5||lit){
          // Kitchen or workbench, back shelving, wall prints, lit tablets.
          local(.14,.84,-2.43,span*.74,.79,.57,tone,L*.115)
          for(let k=0;k<4;k++){
            const u=(k-1.5)*span*.214
            local(u,2.1,-2.71,span*.21,.73,.25,k===2?rubber:tone,L*(.15+r()*.22))
            local(u,1.831,-2.56,.156,.028,.041,metal)
          }
          local(0,1.7,-2.47,span*.83,.031,.06,tone,L*2.15)
          local(-.36,.786,-.92,span*.58,.085,.57,0x704d35,L)
          const m=r()-.6
          local(m,1.02,-.93,.065,.44,.075,metal)
          local(m,1.22,-.92,.75,.44,.068,rubber)
          local(m,1.22,-.881,.68,.36,.012,0x7ed2ff,lit?r()*.43:.038)
          if(j<4){
            for(let k=0;k<10;k++){
              const h=.08+r()*.32
              local(-1.29+k*.12,1.24+h/2,-2.31,.095,h,.127,k%3?tone:rubber,L*r()*.31)
            }
            if(!offices){
              const u=edge-.52
              local(u,1.01,-.35,.27,.41,.26,0x945235,L)
              for(let k=0;k<9;k++)local(u+r()*.37-.17,1.32+r()*.38,-.36-r()*.17,.04+r()*.09,.27+r()*.5,.055,0x254833,L,0,r()*2-1)
            }
            if(lit&&occupants.length&&r()<.63){
              occupants[Math.floor(r()*occupants.length)](x+r()*.93-.64,y+.14,-1.64,1,1,1,0xd9b899,0,r()*6.28)
            }
          }
        }
        if(r()<.52){
          const h=.2+r()**1.37*1.84,left=r()>.58,wide=left?span-.15:span*.5-.08
          local(left?0:span*.25,2.96-h*.5,-.126,wide,h,.04,tone,L*.34)
          if(j<5)for(let k=0;k<h;k+=.103)local(left?0:span*.25,2.94-k,-.098,wide,.026,.036,rubber,.85)
        }else if(j<6){
          const n=2+Math.floor(r()*11),s=r()<.5?1:-1
          for(let k=0;k<n;k++)local(s*(edge-.14-k*.11),1.84,-.15,.127,2.21,.08,tone,L*(.17+.38*r()),k%2?.6:-.6)
        }
        if(j<6&&r()<.48){
          const a=edge-.65
          local(a,.41,.429,1.01,.58,.46,0x6a7572)
          fans(x+a+.134,y+.42,.67,.465,.048,.465,rubber,pi/2)
          for(let k=0;k<8;k++)local(a,.213+.056*k,.712,.882,.018,.019,metal)
          local(a-.344,.44,.674,.179,.052,.04,rubber)
          for(const s of [-1,1])local(a+s*.31,.104,.446,.068,.088,.63,rubber)
        }
      }
    }
    b(width/2,levels*H/2,-1.43,.25,levels*H,3.26,cement)
    for(const s of [-1,1]){
      b(s*(width/2-.09),levels*H/2,.36,.12,levels*H,.19,metal)
      for(let y=.4;y<levels*H;y+=1.64)b(s*(width/2-.09),y,.36,.2,.084,.27,0x687678)
    }
    b(0,H*levels,-1.43,width+.56,.48,3.72,cement)
    mesh(root,new T.PlaneGeometry(width,H*levels),glass,0,H*levels/2,-.045)
    finish();fans.finish();occupants.forEach(f=>f.finish())
  }
  block(-6.09,5.03,-4,pi/2,4.32,4,9,true)
  block(10.37,4.12,-3,-pi/2,4.46,5,11)
  block(-8.7,4.1,12,pi/2,4.32,3,7)
  block(10.9,4.1,13.9,-pi/2,4.1,3,8,true)
  block(0,4.07,20.1,pi,4.12,7,8)
  block(0,4.64,-27.3,0,4.6,6,4,true)
  arcade(scene,residents)
}

// The south side faces the night bus concourse. Keep a service lane open
// behind the gates and run the return leg of the pedestrian loop in front.
function arcade(scene,residents){
  const root=group(scene,0,0,19.92);root.rotation.y=Math.PI
  const {box:b,finish}=builder(root),r=stream(2442)
  b(0,3.64,0,28.8,.8,5.63,cement)
  b(0,.11,0,29,.21,4.15,metal)
  b(0,1.59,-10.87,29,3.3,.2,0x111922)
  b(0,3.19,-4.74,28,.13,11.79,0xb5ae99,.78)
  b(0,2.94,1.87,23,.069,.34,0xffe9bd,5.4)
  b(0,3.32,2.816,26,.079,.132,0xffdbab,1.4)
  const passengers=residents.map(g=>batch(root,g,new T.MeshStandardMaterial({vertexColors:true,roughness:.78,emissive:0x261f18})))
  const queue=stream(4327)
  for(let i=0;i<46&&passengers.length;i++){
    const a=queue(),x=(i%11-5)*.86+.34*a
    const z=i<11?2.61+a*.51:1.04-Math.floor(i/11)*2.37+queue()
    passengers[Math.floor(queue()*passengers.length)](x,i<11?.018:.15,z,1,.956+queue()*.113,1,0xffebdf,0,i%3?Math.PI+a-.5:a*6)
  }
  passengers.forEach(f=>f.finish())
  for(let j=0;j<5;j++){
    const z=-.81-2.14*j
    b(0,3.005,z,22,.112,.47,0x56565a)
    for(let i=-4;i<=4;i++){
      b(i*2.32,2.923,z,1.917,.071,.265,0xfff1d3,5.1)
      b(i*2.32,2.922,z+.142,1.919,.027,.038,rubber)
      if(i%2===1||i%2===-1){
        b(i*2.32,1.59,z-.6,.22,3.18,.35,0xb7ab93)
        b(i*2.32,1.23,z-.6,.25,.193,.36,0xe06c31,1.35)
      }
    }
  }
  for(let i=-3;i<=3;i++){
    const x=i*1.39
    b(x,.648,1.16,.26,1.04,1.27,0xb2ae9a)
    b(x,1.137,1.16,.28,.088,1.272,rubber)
    b(x,1.105,1.811,.135,.04,.03,0xff7f33,3.9)
  }
  for(const s of [-1,1]){
    const x=s*5.52
    b(x,1.47,1.81,.57,2.94,.54,0x907b5b)
    b(x,2.818,1.86,.58,.08,.67,0xffce89,5)
    b(x,1.24,1.81,.59,.062,.56,rubber)
    glow(root,x,2.57,2.43,6.67,5.36,0xffce87,.76)
    for(let i=0;i<5;i++)b(s*4.81,4.74+i*.151,2.16,.114,.094,1.29,metal)
  }
  for(let k=-8;k<=8;k++){
    b(k*.572,4.369,1.64,.044,.981,.039,metal)
    b(k*.572,4.841,1.64,.566,.05,.073,0x75838b)
  }
  for(let i=-6;i<=6;i++){
    const x=i*2.15
    b(x,3.13,0,.18,.29,5.7,rubber)
    b(x,2.92,.15,.094,.06,2.97,i%4?blue:warm,4)
    b(x,1.68,-10.68,1.99,2.63,.063,i%3?blue:warm,r()*1.13+.52)
    for(let j=0;j<6;j++)b(x-.78+j*.31,.72,-9.71,.24,1.18+r()*.91,.39,cement)
    b(x,1.6,1.83,.23,3.34,.44,metal)
    b(x,1.3,1.83,.24,.14,.45,0xff7b39,2)
    if(Math.abs(i)<3)continue
    if(Math.abs(i)===3){
      b(x+.44,.61,1.47,.36,.81,1.24,metal)
      b(x+.44,1.03,1.47,.37,.075,1.25,rubber)
      b(x+.44,1.069,1.95,.18,.02,.22,blue,3)
      b(x+.44,.71,2.095,.21,.075,.022,0x65f9ab,4)
    }else for(let k=0;k<26;k++)b(x-1,1.77-k*.06,2.12,1.96,.053,.074,metal)
    if(i%3===0)glow(root,x,2.84,1.97,6,5,blue,.48)
  }
  for(const s of [-1,1]){
    const x=s<0?-10.35:8.59
    b(x,2,6.23,2,4,10.83,cement)
    b(x-s*.55,3.7,6.07,3.92,.4,10.51,rubber)
    for(let i=0;i<4;i++){
      const z=3.04+2.51*i
      b(x-s*1.13,1.63,z,.43,3.26,2.09,metal)
      b(x-s*1.36,1.66,z,.04,2.94,1.96,rubber)
      for(let k=0;k<2;k++)b(x-s*1.4,1.63,z-.49+k*.98,.05,2.65,.91,warm,r()*.3)
      b(x-s*1.7,3.24,z,.16,.133,2.27,warm,3)
      b(x-s*1.6,1.48,z+1.2,.39,3.22,.23,cement)
      for(let j=0;j<4;j++)b(x-s*1.43,1.13+j*.49,z,.05,.08,2.12,metal)
    }
    for(let i=0;i<5;i++){
      b(4*s,3.98-i*.083,2.95,19,.061,.08,metal)
      b(4*s,3.98-i*.083,2.99,19,.017,.023,rubber)
    }
    for(let k=0;k<4;k++){
      const x=s*(3.26+k*.73)
      b(x,.52,4.64,.14,1.04,.15,metal)
      b(x,.91,4.64,.145,.08,.157,warm,2)
    }
  }
  b(0,2.82,2.03,10.57,.92,.21,rubber)
  panel(root,0,2.82,2.16,10.42,.81,(g,W,H)=>{
    g.fillStyle='#102736';g.fillRect(0,0,W,H)
    g.fillStyle='#ffe18a';g.fillRect(0,0,146,H);g.fillStyle='#161d2b'
    g.font='bold 52px Arial';g.fillText('B  06',13,57)
    g.fillStyle='#f1f8ff';g.font='bold 39px Arial';g.fillText('Night buses',179,53)
    g.strokeStyle='#f1f8ff';g.lineWidth=6;g.beginPath();g.moveTo(450,54);g.lineTo(480,24)
    g.moveTo(453,24);g.lineTo(480,24);g.lineTo(480,51);g.stroke()
    g.font='23px monospace';g.fillText('HARBOR    02:16    02:38    03:00',532,47)
  },2)
  finish()
}
