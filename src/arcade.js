import {mapped} from './finishes.js'
import * as T from 'three/webgpu'
import {positionLocal,normalWorld,vec3,uv,sin,fract} from 'three/tsl'
import {builder,mesh,glow,material,canvasMap} from './build.js'
import {batch,glazing} from './details.js'
import {stream,clock} from './optics.js'
import {panel} from './district.js'
import {foundry} from './patina.js'

const night=0x10191f,brass=0xc58b49,oak=0x69402b,enamel=0xd3c4a9,iron=0x354146,pi=Math.PI
function lettering(g,ink,font,s,x,y,w){
  g.fillStyle=ink;g.font=font;g.fillText(s,x,y,w)
}
function fascia(root,b,i){
  const z=[1.16,1.08,.92,1.22][i],h=[.665,.792,.564,.69][i]
  const edge=[0x96371e,brass,0x8adfd8,0x3c5935][i]
  b(0,3.49,z,4.441,h+.105,.193,night)
  for(const s of [-1,1]){
    b(0,3.49+s*(h/2+.017),z+.085,4.39,.031,.064,edge,1.35)
    b(s*2.13,3.35,z-.763,.086,1.04,1.4,iron)
  }
  panel(root,0,3.49,z+.1,4.34,h,(g,w,H)=>{
    const cream='#ffe6bd',gold='#efbd6e',mint='#d8fff6',dark='#1c3927'
    g.fillStyle=['#842714','#102f28','#10373c','#efbf69'][i];g.fillRect(0,0,w,H)
    if(i===0){
      g.save();g.transform(1,0,-.18,1,28,0)
      g.fillStyle=cream;for(let j=0;j<3;j++)g.fillRect(14+j*32,23,21,106)
      lettering(g,cream,'900 99px Arial','LAST MILE 09',128,101,628)
      g.restore()
      lettering(g,cream,'bold 22px monospace','HARBOUR FREIGHT   /   ROBOT HANDOFF',141,131,600)
      for(const [j,v] of ['DROP   24H','COLD   2°C','RETURNS'].entries())lettering(g,cream,'bold 23px monospace',v,808,47+34*j,171)
    }else if(i===1){
      g.strokeStyle=gold;g.lineWidth=2;g.strokeRect(12,11,976,H-22)
      g.strokeRect(19,18,962,H-36)
      lettering(g,gold,'bold 23px serif','EST. 1978',47,81,132)
      lettering(g,gold,'italic 23px serif','Pier Street',44,116,152)
      lettering(g,cream,'124px Georgia,serif','Yiu & Son',220,130,540)
      for(const [j,v] of ['CLOCKS','WATCHES','PARTS CUT'].entries())lettering(g,gold,'bold 20px monospace',v,810,67+j*31,158)
    }else if(i===2){
      g.strokeStyle=mint;g.lineWidth=3
      for(let k=0;k<8;k++){
        g.beginPath();g.moveTo(38,64+k*6)
        g.bezierCurveTo(93,-53+k*17,107,141-k*4,149,48+k*6);g.stroke()
      }
      lettering(g,mint,'80px Arial','Quiet Hours',188,92,483)
      lettering(g,mint,'bold 19px monospace','CUSTOM EARPIECES',733,54,224)
      lettering(g,mint,'18px monospace','Moulded while you wait',733,87,231)
    }else{
      for(let k=0;k<2;k++){
        g.fillStyle=k?'#a54c12':'#ce6b19';g.beginPath();g.arc(71+k*47,88-k*9,39,0,pi*2);g.fill()
        g.fillStyle=dark;g.beginPath();g.ellipse(57+k*65,33,29,11,k?.45:-.4,0,pi*2);g.fill()
      }
      lettering(g,dark,'italic bold 102px Georgia,serif','Auntie Lok’s',176,114,533)
      lettering(g,dark,'bold 22px Arial','ROOFTOP GROWERS',743,63,221)
      lettering(g,dark,'italic 25px serif','Picked above Pier 6',741,101,219)
    }
  },[1.64,1.86,2.06,1.27][i])
}

function pendant(root,b,x,y,z,r,tone){
  b(x,(3.07+y)*.5,z,.011,3.07-y,.011,night)
  mesh(root,new T.CylinderGeometry(r*.28,r,r*.57,28),mapped('paint',{color:tone,emissive:0x26170d}),x,y,z)
  mesh(root,new T.CylinderGeometry(r*.85,r*.85,.028,28),material(0xffda94,4.2),x,y-r*.31,z)
  glow(root,x,y-r*.37,z+.04,1.9,1.42,0xff9e49,.52)
}

function parcel(root,b,r){
  b(0,1.49,.159,4.26,2.982,.23,night)
  const ring=batch(root,new T.TorusGeometry(.5,.021,5,28),new T.MeshBasicMaterial())
  const steel=batch(root,new T.CylinderGeometry(.5,.5,1,16),mapped('brush',{roughness:.27,metalness:.4,emissive:0x261e18}))
  const doors=[]
  let no=1
  for(let col=0;col<6;col++){
    const x=-1.242+col*.572
    const levels=col===2||col===3?[0,.69,1.97,2.47,2.94]:col%3?[0,.74,1.22,1.65,2.12,2.56,2.94]:[0,.49,1.09,1.9,2.34,2.94]
    for(let j=1;j<levels.length;j++){
      const y=(levels[j]+levels[j-1])*.5,h=levels[j]-levels[j-1]-.014
      if(h>1)continue
      const paint=[0x933921,0xb1a18b,0xb84a2d,0xcdbea0,0x964332,0x566466][Math.floor(r()*6)]
      b(x,y,.337,.561,h,.116,paint,1.18)
      b(x-.203,y-.119,.407,.102,.027,.032,iron)
      b(x+.207,y-.107,.412,.054,.019,.036,no%5?0x91fbc5:0xff5121,1.92)
      for(const s of [-1,1])b(x-.273,y+s*h*.316,.403,.017,.053,.012,0x8b8777)
      doors.push({x,y,h,no:no++,light:paint===0xcdbea0||paint===0xb1a18b})
    }
  }
  // One cutout decal atlas over the metal doors. Rack and position are unique.
  const labels=canvasMap(2048,1440,g=>{
    g.scale(480,480);g.translate(2.125,3)
    for(const {x,y,h,no,light} of doors){
      g.save();g.translate(x,-y)
      lettering(g,light?'#241d17':'#ffdfaf','bold .102px monospace','R'+String(no).padStart(2,'0'),.018,-h*.5+.114,.22)
      if(no%3){
        g.translate(-.172,0);g.rotate(r()*.22-.11)
        g.fillStyle=no%7?'#ebd8b2':'#f7a814';g.fillRect(-.056,-.083,.115,.156)
        g.fillStyle='#242221'
        for(let k=0;k<17;k++)g.fillRect(-.048+k*.0056,-.067,.001+r()*.003,.038)
        lettering(g,'#352119','bold .019px monospace',no%7?'LM / 09':'CHILL',-.045,.006,.093)
        for(let k=0;k<4;k++)g.fillRect(-.043,.021+.009*k,.029+r()*.056,.003)
      }
      g.restore()
    }
  })
  mesh(root,new T.PlaneGeometry(2048/480,3),new T.MeshBasicMaterial({map:labels,alphaTest:.4}),.008,1.5,.398)
  panel(root,-1.831,2.217,.423,.558,1.191,(g,w,h)=>{
    g.fillStyle='#101616';g.fillRect(0,0,w,h)
    lettering(g,'#ffc052','bold 138px monospace','INBOUND',65,223,827)
    for(const [k,v] of ['Ferry 6','Tin Pier','Hill Rd','Kite 12','West Jetty'].entries()){
      lettering(g,'#ffe8a5','bold 117px monospace',v,65,436+k*285,879)
      lettering(g,'#f3a63c','86px monospace',['32 bags  23:51','on belt  02','cold     04','due      00:08','wind hold'][k],65,546+k*285,863)
    }
    lettering(g,'#9cefff','96px monospace','R08   COLLECT',74,h-138,856)
  },1.68)
  for(let k=0;k<17;k++)b(-1.831,.792+k*.044,.421,.477,.021,.127,iron)
  for(let j=0;j<4;j++)ring(-1.83,1.37,.488,.101+j*.096,.101+j*.096,1,0x858581)
  // Return trolley with slotted stackable totes.
  for(const x of [1.264,1.905]){
    b(x,.62,1.021,.036,1.104,.039,iron)
    steel(x,.096,1.29,.171,.068,.171,night,0,0,pi/2)
  }
  b(1.582,1.166,1.021,.672,.036,.039,iron)
  b(1.582,.202,1.296,.821,.061,.628,iron)
  for(let j=0;j<3;j++){
    const y=.35+j*.239,col=j===2?0xe6a020:0x78817a
    b(1.593,y,1.321,.662,.219,.463,col)
    b(1.593,y+.106,1.321,.687,.021,.489,col)
    for(let k=0;k<15;k++)b(1.298+k*.042,y,1.558,.022,.136,.012,iron)
    b(1.49,y,1.572,.139,.083,.008,enamel)
  }
  for(const s of [-1,1]){
    b(.188+.56*s,1.33,.501,.064,1.296,.384,iron)
    b(.188+.509*s,1.338,.531,.022,1.023,.039,0xff963e,3.1)
    b(.188+.428*s,.671,.929,.071,.171,1.37,brass)
    b(.188+.428*s,.345,1.401,.061,.69,.078,iron)
  }
  for(let i=0;i<18;i++)steel(.188,.724,.41+i*.067,.061,.792,.061,0xa7b3b6,0,0,pi/2)
  b(.188,1.866,.493,1.086,.099,.39,iron)
  b(.188,1.802,.584,.913,.032,.117,0xffac61,3)
  for(const [x,y,h,a] of [[.004,1.645,.415,-.97],[.336,1.589,.426,.61],[.437,1.341,.222,-.21]]){
    b(x,y,.558,.127,h,.115,0xd9c2a1,1.7,0,a)
    steel(x,y,.613,.151,.052,.151,0x24353f,pi/2)
    steel(x,y,.648,.084,.036,.084,brass,pi/2)
  }
  const tote=new T.MeshBasicNodeMaterial()
  const phase=sin(clock.mul(1.45)).mul(.5).add(.5)
  tote.positionNode=positionLocal.add(vec3(0,0,phase.mul(.533)))
  tote.colorNode=vec3(.36,.327,.24).mul(normalWorld.y.mul(.31).add(normalWorld.x.mul(.14),.77))
  mesh(root,new T.BoxGeometry(.582,.312,.437),tote,.188,.913,.646)
  ring.finish();steel.finish()
}

function horology(root,b,r){
  const metal=batch(root,new T.CylinderGeometry(.5,.5,1,32),mapped('brush',{roughness:.35,metalness:.38,emissive:0x40210c}))
  const dial=batch(root,new T.CircleGeometry(.5,40),new T.MeshBasicMaterial())
  const rim=batch(root,new T.TorusGeometry(.5,.023,7,36),new T.MeshBasicMaterial())
  b(0,1.473,-1.184,4.26,2.96,.174,oak)
  for(let k=0;k<17;k++)b(k*.25-2,1.421,-1.075,.231,2.82,.029,k%4?oak:0x573325,.66+r()*.57)
  function clockFace(x,y,d,frame,hour,minute){
    metal(x,y,-.884,d,.177,d,frame,pi/2)
    dial(x,y,-.787,d*.89,d*.89,1,0xf3d59e)
    rim(x,y,-.77,d*.862,d*.862,d,brass)
    for(let j=0;j<60;j++){
      const a=j*pi/30
      b(x-Math.sin(a)*d*.364,y+Math.cos(a)*d*.364,-.762,d*(j%5?.006:.024),d*(j%5?.029:.081),.012,night,1,0,a)
    }
    for(const [a,len] of [[-hour*pi/6,d*.216],[-minute*pi/30,d*.341]]){
      b(x-Math.sin(a)*len*.5,y+Math.cos(a)*len*.5,-.744,.017,len,.018,night,1,0,a)
    }
    metal(x,y,-.731,d*.06,.052,d*.06,brass,pi/2)
  }
  b(-1.598,1.584,-.944,.711,2.55,.219,0x382115)
  for(const s of [-1,1])b(-1.598+s*.296,1.636,-.799,.036,2.37,.054,brass)
  clockFace(-1.598,2.382,.635,brass,11.78,47)
  b(-1.598,1.542,-.778,.019,1.063,.019,brass)
  metal(-1.598,1.263,-.729,.249,.044,.249,brass,pi/2)
  clockFace(.188,2.083,.616,night,2.78,47)
  clockFace(.687,2.46,.39,brass,8.78,47)
  clockFace(1.526,2.296,.668,oak,11.78,47)
  for(let k=0;k<9;k++){
    const x=-1.071+k*.095
    b(x,2.019,-.794,.067,.61+r()*.351,.058,[0xb7622b,0x192322,0x883827][k%3])
    for(let j=0;j<5;j++)b(x,1.784+j*.048,-.755,.009,.016,.028,night)
    b(x,2.283,-.752,.069,.044,.027,brass)
  }
  b(-.68,2.587,-.794,.942,.07,.107,brass)
  for(let j=0;j<4;j++)for(let k=0;k<11;k++){
    const x=k*.281-1.041,y=.762+.152*j
    b(x,y,-.886,.268,.146,.399,oak,.68+.7*r())
    b(x,y,-.682,.098,.052,.029,brass)
  }
  b(0,.457,.467,4.17,.901,.823,oak)
  for(let i=0;i<8;i++){
    b(-1.81+i*.518,.44,.897,.48,.762,.058,0x452619)
    b(-1.81+i*.518,.44,.936,.42,.696,.039,oak,.71+r()*.42)
  }
  b(0,.921,.478,4.219,.066,.873,brass)
  for(const s of [-1,1]){
    b(-.869+s*1.171,1.167,.931,.034,.527,.032,brass)
    b(-.869,1.17+s*.233,.932,2.38,.026,.044,brass)
  }
  mesh(root,new T.PlaneGeometry(2.32,.46),glazing(),-.87,1.17,.933)
  for(let row=0;row<2;row++)for(let k=0;k<9;k++){
    if(r()<.149)continue
    const x=-1.94+.259*k,y=1.081+row*.162,z=.702-.412*row,d=.058+r()*.035
    b(x,y-.073,z,.175,.129,.143,0x392119)
    b(x,y,z,.05,.15,.037,k%2?oak:night)
    metal(x,y,z+.027,d,.038,d,k%3?brass:0xb2ad91,pi/2)
    dial(x,y,z+.05,d*.804,d*.804,1,k%3?night:enamel)
    b(x,y+.011,z+.054,.004,.033,.006,k%3?enamel:night,1,0,r()*5)
  }
  for(let col=0;col<2;col++){
    const u=col?1.628:-1.739
    for(let j=0;j<13;j++){
      const x=u-.259+j*.044
      b(x,1.186,-.213,.039,.497,.317,j%4?0x513524:0x702e1e)
      b(x,1.363,-.047,.032,.023,.022,brass)
    }
    b(u,1.464,-.238,.638,.045,.461,brass)
    for(let j=0;j<7;j++){
      const x=u-.261+j*.087
      metal(x,1.571,-.199,.073,.157,.073,j%2?0xbd912d:iron)
      metal(x,1.66,-.199,.068,.048,.068,brass)
    }
  }
  const arm=foundry(root)
  arm.pipe([[1.67,.978,.289],[1.87,1.686,.3],[1.59,1.95,.352],[.835,1.741,.366]],.022,brass)
  arm.rim(.754,1.631,.36,.144,.016,brass)
  arm.build()
  metal(.751,1.492,.375,.329,.043,.329,0xffdda1)
  glow(root,.751,1.391,.389,.867,.612,0xffca77,.77)
  for(let k=0;k<12;k++)metal(.72+r()*.47,.974,.388+r()*.343,.049,.02,.049,k%2?brass:iron)
  panel(root,1.65,1.344,.908,.602,.62,(g,w,h)=>{
    g.fillStyle='#101e20';g.fillRect(0,0,w,h)
    lettering(g,'#f9c67a','bold 84px serif','No. 714  /  Yiu',74,123,856)
    g.strokeStyle='#81ebdf';g.lineWidth=6;g.beginPath()
    for(let i=0;i<854;i++)g.lineTo(72+i,409+79*Math.sin(i*.037)+40*Math.sin(i*.073))
    g.stroke()
    for(const [k,t] of ['RATE       +1.6 s/d','BEAT ERROR   0.2 ms','AMPLITUDE      302°'].entries())lettering(g,'#ffecbc','64px monospace',t,64,699+113*k,866)
  },1.84)
  pendant(root,b,-1.43,2.59,.396,.212,brass)
  pendant(root,b,-.252,2.371,.432,.161,brass)
  metal.finish();rim.finish();dial.finish()
}

function clinic(root,b){
  const mint=0x97e5df
  const cans=batch(root,new T.CylinderGeometry(.5,.5,1,24),mapped('paint',{roughness:.38,emissive:0x14242a}))
  const bows=batch(root,new T.TorusGeometry(.151,.017,7,22,pi),mapped('paint',{emissive:0x212028}))
  b(0,1.47,-1.28,4.25,2.94,.294,0x153638)
  for(let k=0;k<67;k++)b(-2.05+k*.062,1.46,-1.112,.031,2.911,.096,k%5?0x3b5452:0x7d7560)
  b(-1.34,1.893,-.77,1.39,1.974,.308,0x714e38)
  for(let j=0;j<3;j++){
    const y=1.266+j*.542
    b(-1.35,y-.201,-.421,1.36,.051,.431,0xa08769)
    b(-1.35,y-.236,-.307,1.32,.021,.041,0xffd299,3.1)
    for(let i=0;i<3;i++){
      if(i===2&&j!==1)continue
      const x=-1.774+i*.439,col=[0x76cdde,0xf29147,0xb6ac86][(i+j)%3]
      b(x,y,-.383,.034,.397,.033,0x779399)
      bows(x,y+.01,-.38,1,1,1,col)
      for(let s of [-1,1]){
        cans(x+s*.143,y-.041,-.38,.168,.081,.159,night,0,0,s*1.42)
        cans(x+s*.19,y-.046,-.38,.114,.025,.119,col,0,0,s*1.42)
      }
    }
  }
  // Loft a pinna from the helix outline and sample nested contours. The
  // scan sweeps through the relief in world space, independent of the glass.
  const helix=new T.CatmullRomCurve3([[-.3,.21],[-.248,.577],[.08,.708],[.412,.515],[.375,.124],[.216,-.191],[.058,-.546],[-.16,-.514],[-.202,-.209],[-.127,-.037],[-.241,.077]].map(([x,y])=>new T.Vector3(x,y,0)),true)
  const vertices=[]
  for(let k=0;k<46;k++){
    const d=1-k/49
    for(let j=0;j<157;j++){
      const pt=helix.getPoint(j/157)
      vertices.push(pt.x*d,pt.y*d,.105*Math.sin(d*9)+.19*d+.19*Math.sin(pt.y*5)*Math.sin(pt.x*7)*d)
    }
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
  const m=new T.PointsNodeMaterial({size:.013,transparent:true,blending:T.AdditiveBlending,depthWrite:false})
  const band=positionLocal.y.sub(sin(clock.mul(1.58)).mul(.61)).abs().mul(-18).exp()
  m.colorNode=vec3(.047,.64,.91).mul(positionLocal.z.mul(1.55).add(band.mul(4.5),.61))
  m.positionNode=positionLocal.add(vec3(sin(clock.mul(.78)).mul(positionLocal.z,.29),0,0))
  const scan=new T.Points(geo,m);scan.position.set(.064,2.013,-.492);root.add(scan)
  glow(root,.089,2.06,-.719,2.67,2.21,0x29dcfb,.54)
  // Mould printer and acoustic coupler.
  b(1.635,1.769,-.798,.767,2.347,.574,0xc6cabe)
  b(1.635,1.839,-.444,.683,.927,.451,0x25404a)
  for(let k of [-1,1])b(1.635+k*.312,1.846,-.204,.025,.897,.052,mint,2.7)
  b(1.635,2.104,-.081,.164,.29,.262,enamel)
  cans(1.635,1.919,-.073,.069,.159,.071,brass)
  cans(1.635,1.54,-.026,.388,.087,.388,iron)
  b(-.122,.471,.559,3.962,.936,.614,0x345557)
  b(-.122,.948,.557,3.986,.044,.663,0x426465,.87)
  for(let k=0;k<34;k++)b(-2.033+k*.116,.451,.889,.038,.9,.04,0x659087)
  for(let i=0;i<4;i++){
    const x=-1.797+i*.407
    cans(x,1.014,.529,.322,.082,.322,brass)
    cans(x,1.06,.529,.299,.027,.299,0xffdfae)
    cans(x,1.169,.529,.009,.214,.009,mint)
    bows(x,1.266,.53,.36,.415,.47,0xe8dab8)
    cans(x+.054,1.25,.531,.054,.072,.062,night)
    const dome=new T.LatheGeometry([[.159,0],[.159,.339],[.138,.389],[.079,.429],[0,.439]].map(v=>new T.Vector2(...v)),26)
    mesh(root,dome,glazing(),x,1.051,.53)
  }
  panel(root,.864,2.218,-.186,.636,.906,(g,w,h)=>{
    g.fillStyle='#09252b';g.fillRect(0,0,w,h)
    lettering(g,'#c0ffef','bold 127px Arial','Left ear',68,192,884)
    for(const [j,s] of ['Helix   mapped','Concha  mapped','Canal   8.2 mm','Seal    26 dB'].entries()){
      g.fillStyle='#3e777c';g.fillRect(64,272+j*206,859,4)
      lettering(g,'#a4eae2','88px monospace',s,65,404+j*206,873)
    }
    lettering(g,'#ffcd77','82px monospace','Mould in 9 min',61,1260,875)
  },1.62)
  b(.146,1.192,.334,.886,.474,.09,night)
  const spectrum=new T.MeshBasicNodeMaterial()
  const f=uv().x.mul(94).floor()
  const level=sin(f.mul(.167).add(clock.mul(4))).mul(sin(f.mul(2.66).sub(clock)),.35).abs().add(.063)
  const line=uv().y.sub(.5).abs().lessThan(level).toFloat().mul(fract(uv().x.mul(94)).lessThan(.68).toFloat())
  spectrum.colorNode=vec3(.011,.032,.04).add(vec3(.18,1,.84).mul(line))
  mesh(root,new T.PlaneGeometry(.804,.412),spectrum,.146,1.193,.382)
  cans.finish();bows.finish()
}

function grocer(root,b,r){
  const fruit=batch(root,new T.SphereGeometry(.5,14,9),mapped('rind',{roughness:.43,emissive:0x241505}))
  const leaf=batch(root,new T.SphereGeometry(.5,8,5),mapped('rind',{roughness:.57,emissive:0x0a1704}))
  const goods=[
    [-1.59,.47,.975,.846,0xc32f50,'Dragon fruit','$42 / kg',.152],
    [-.691,.38,1.09,.852,0x558530,'Choy sum','$16 / bunch',.092],
    [.561,.42,.929,1.278,0xfc8218,'Pier oranges','$28 / kg',.137],
    [1.623,.65,.693,.749,0x9eaf44,'Green pears','$9 each',.141],
    [-1.48,1.049,.485,1.153,0xdc4430,'Lychees','$48 / kg',.084],
    [-.441,.859,.519,.857,0xdbbf47,'Pomelo','$25 each',.213],
    [.465,.931,.314,.893,0x6e3f83,'Plums','$34 / kg',.087]
  ]
  const {pipe,build}=foundry(root)
  b(0,1.443,-1.349,4.261,2.971,.147,0x473223)
  // Stacked returnable produce crates and preserves in the deep bay.
  const jars=batch(root,new T.CylinderGeometry(.5,.5,1,16),mapped('glaze',{roughness:.21,metalness:.28,emissive:0x200d04}))
  for(let row=0;row<4;row++){
    const y=1.004+row*.408
    b(-.507,y,-.952,2.992,.065,.543,oak)
    if(row===2||row===3)b(-.56,y-.045,-.744,2.82,.018,.041,0xffb249,1.92)
    for(let j=0;j<4;j++){
      const x=-1.588+j*.717
      if(row===3||j===0){
        for(let k=0;k<5;k++){
          if(r()<.14)continue
          const u=x-.272+k*.133,h=.153+r()*.131
          jars(u,y+.035+h/2,-.836,.104,h,.104,[0xb44016,0x819132,0x623916][(k+j)%3])
          jars(u,y+.041+h,-.836,.11,.024,.11,brass)
          jars(u,y+.034+h*.48,-.836,.106,h*.36,.106,k%2?enamel:0xeaa445)
        }
      }else{
        const tone=(row+j)%2?0x36634a:0xa25b2c
        b(x,y+.138,-.907,.686,.197,.391,tone)
        for(let k=0;k<13;k++)b(x-.313+k*.052,y+.143,-.702,.021,.164,.025,night)
        b(x,y+.246,-.906,.697,.025,.436,tone)
        for(let k=0;k<8;k++)fruit(x-.296+r()*.592,y+.279,-.894+r()*.134,.118,.126,.123,k%3?0xd08015:0x93b746)
      }
    }
  }
  jars.finish()
  for(let j=0;j<18;j++){
    const x=-2.1+j*.251
    b(x,2.944,1.149,.252,.059,1.465,j%2?0x275044:0xe0a951)
    const canvas=new T.PlaneGeometry(.253,.242,8,4),p=canvas.attributes.position
    for(let i=0;i<p.count;i++){
      const u=p.getX(i),v=p.getY(i)
      p.setY(i,v-.081*(1-(u/.127)**2)*(.5-v/.242))
      p.setZ(i,.019*Math.sin(u*35))
    }
    canvas.computeVertexNormals()
    mesh(root,canvas,mapped('weave',{color:j%2?0x32634a:0xe2ad51,side:T.DoubleSide,emissive:j%2?0x13271a:0x56320a}),x,2.811,1.879)
  }
  for(const [i,item] of goods.entries()){
    const [x,y,z,w,tint,name,price,d]=item
    b(x,y/2,z,w-.058,y-.045,.54,i%2?0x534632:0x8f603b)
    for(let k=0;k<4;k++)b(x,y-.225+k*.076,z+.29,w,.061,.053,k%2?0xb9804b:0x996237)
    for(const s of [-1,1])b(x+s*(w*.5-.028),y-.113,z+.319,.039,.344,.041,oak)
    const n=Math.floor((w-.01)/d),rows=Math.max(2,Math.floor(.534/d))
    for(let j=0;j<n;j++)for(let k=0;k<rows;k++){
      const u=x+(j-(n-1)*.5)*d,v=z-(k-(rows-1)*.5)*d
      const layers=1+Math.floor((.42+r())*(1.4-Math.abs(u-x)/w)*1.94)
      for(let a=0;a<layers;a++){
        const h=y+a*d*.774+.044+r()*.036
        if(i===1){
          for(let e=0;e<4;e++)leaf(u+r()*.086,h+.157,v,.098,.23+r()*.217,.063,e%2?0x649437:0x375724,r()-.42,r(),r()-.5)
        }else{
          const col=new T.Color(tint).multiplyScalar(.652+.67*r())
          fruit(u+r()*.026,h,v,d,d*(i===0||i===3?1.25:.94),d,col,r()*.41,r(),r()*.57)
          if(r()<.29||i===0)leaf(u,h+d*.498,v,.029,.033,d*.577,i===0?0x8fac31:0x547429,r(),r()*4)
        }
      }
    }
    const sign=panel(root,x+.072,y+.073,z+.347,.381,.214,(g,w,h)=>{
      g.fillStyle=i%2?'#f3d694':'#f7e7ba';g.fillRect(0,0,w,h)
      lettering(g,'#36220e','italic bold 145px Georgia,serif',name,43,211,914)
      lettering(g,'#88290f','bold 183px Arial',price,52,464,886)
    },1.15)
    sign.rotation.z=r()*.19-.079
  }
  for(const [x,w,title,price] of [[-1.831,.484,'Lady fingers','$18 / kg'],[1.594,.638,'Pea shoots','$20 / tray']]){
    for(const d of [-.174,.174])b(x+d,2.609,1.133,.006,.672,.006,brass)
    panel(root,x,2.28,1.142,w,.336,(g,W,H)=>{
      g.fillStyle='#e6be8d';g.fillRect(0,0,W,H)
      lettering(g,'#58301b','italic bold 167px serif',title,61,H*.418,882)
      lettering(g,'#822d0e','bold 169px serif',price,67,H*.817,861)
    },1.19).rotation.z=x*.053
  }
  for(let k=0;k<11;k++){
    const x=-1.748+.16*k
    pipe([[x,2.84,.533],[x+.013,2.534,.539],[x+.086,2.219,.537]],.009,0x7d7132)
    for(let i=0;i<5;i++){
      const dx=x+r()*.063,y=2.189+r()*.192
      if(k<5)pipe([[dx,y,.61],[dx+.044,y-.123,.651],[dx+.121,y-.199,.734]],.029,0xe9a915)
      else fruit(dx,y,.48+r()*.18,.076,.092,.082,enamel)
    }
  }
  for(let j=0;j<3;j++){
    const y=1.288+j*.405
    b(1.543,y,-.48,.868,.132,.68,iron)
    b(1.543,y+.329,-.339,.825,.021,.23,0xe2a7ff,2.4)
    for(let k=0;k<78;k++)leaf(1.164+r()*.761,y+.137,-.51+r()*.32,.053,.097+r()*.151,.038,k%2?0x93b63f:0x457336,.1,r()*5,r()-.5)
    glow(root,1.55,y+.232,.075,1.62,.89,0xc46cff,.38)
  }
  for(const s of [-1,1])b(1.543+s*.433,1.68,-.139,.037,1.72,.052,iron)
  b(1.288,.966,.475,.514,.178,.372,0xafaa91)
  b(1.288,1.098,.468,.566,.039,.393,iron)
  for(const dx of [-.146,0,.146])for(const dz of [-.079,.079])fruit(1.288+dx,1.184,.468+dz,.137,.134,.139,0xf97f11)
  b(1.291,1.211,.358,.039,.375,.041,iron)
  panel(root,1.291,1.419,.389,.455,.242,(g,w,h)=>{
    g.fillStyle='#242e25';g.fillRect(0,0,w,h)
    lettering(g,'#a1f992','bold 139px monospace','0.824 kg',58,192,886)
    lettering(g,'#fbebb8','183px monospace','$23.07',120,427,817)
  },1.3)
  for(const [x,y] of [[-1.514,2.58],[.41,2.348],[1.679,2.61]])pendant(root,b,x,y,1.05,.217,0x366155)
  fruit.finish();leaf.finish();build()
}

export function shopfront(root,i){
  const {box:b,finish}=builder(root),r=stream(2743+i)
  const lamp=[0xff9851,0xffae64,0x7ae4f7,0xffbe73][i]
  b(0,1.991,-1.915,4.41,3.982,.928,iron)
  b(0,.062,-.591,4.362,.118,2.653,0x352922)
  b(0,3.014,-.24,4.47,.153,3.16,night)
  for(const s of [-1,1]){
    b(s*2.16,1.503,-.453,.123,3.002,2.574,i===1?oak:iron)
    b(s*2.09,1.49,1.14,.113,2.96,.113,iron)
    b(s*2.09,1.27,1.144,.122,.09,.12,i===1?brass:0x98653a)
  }
  for(let j=0;j<3;j++){
    const x=(j-1)*1.387
    b(x,2.907,i===2?-.479:.83,1.27,.055,.154,iron)
    b(x,2.863,i===2?-.479:.83,1.178,.027,.09,lamp,i===1?1.73:3.36)
  }
  fascia(root,b,i)
  ;[parcel,horology,clinic,grocer][i](root,b,r)
  glow(root,0,2.351,1.213,5.484,3.803,lamp,i===2?.124:.211)
  finish()
}
