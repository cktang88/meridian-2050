import {mapped} from './finishes.js'
import * as T from 'three/webgpu'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {builder,group,mesh,glow,canvasMap} from './build.js'
import {stream} from './optics.js'

const graphite=0x182026,steel=0x526169,oil=0x090d10
export function foundry(root){
  // Batch thin steelwork, including the different gauges of pipe and spokes.
  const parts=[]
  function add(g,color){
    const geo=g.index?g.toNonIndexed():g
    const rgb=new Float32Array(3*geo.attributes.position.count),c=new T.Color(color)
    for(let i=0;i<rgb.length;i+=3)c.toArray(rgb,i)
    geo.setAttribute('color',new T.BufferAttribute(rgb,3))
    parts.push(geo)
  }
  function pipe(points,r,color){
    const path=new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p)))
    add(new T.TubeGeometry(path,points.length===2?1:points.length*5,r,7,false),color)
  }
  function rim(x,y,z,r,w,color){
    add(new T.TorusGeometry(r,w,7,42).translate(x,y,z),color)
  }
  function build(){
    mesh(root,mergeGeometries(parts),mapped('brush',{vertexColors:true,roughness:.36,metalness:.21}))
  }
  return {pipe,rim,build}
}

function courier(scene,x,z,angle,paint,cargo){
  const bike=group(scene,x,0,z)
  bike.rotation.y=angle;bike.rotation.z=0;bike.rotation.x=-.094
  const {box:b,finish}=builder(bike)
  const {pipe,rim,build}=foundry(bike)
  for(let k of [-1,1]){
    const cx=.59*k
    rim(cx,.325,0,.286,.041,oil)
    rim(cx,.325,0,.244,.013,steel)
    rim(cx,.325,.037,.122,.009,steel)
    for(let i=0;i<24;i++){
      const a=i*Math.PI/12
      pipe([[cx,.325,i%2?.038:-.038],[cx+.24*Math.cos(a),.325+.24*Math.sin(a),0]],.0031,steel)
    }
    for(let s of [-1,1]){
      if(k===1)pipe([[cx,.325,.061*s],[.511,.56,s*.061],[.42,.812,0]],.023,graphite)
      else pipe([[cx,.325,.067*s],[-.19,.697,0]],.019,paint)
    }
    b(cx,.325,0,.132,.136,.126,graphite)
    b(cx,.325,.07,.084,.089,.016,steel)
  }
  pipe([[-.59,.325,0],[-.11,.316,0],[.44,.73,0]],.049,paint)
  pipe([[-.11,.316,0],[-.22,.845,0]],.031,graphite)
  pipe([[-.17,.63,0],[.429,.751,0]],.029,paint)
  pipe([[.476,.66,0],[.364,1.029,0]],.03,steel)
  pipe([[.26,1.07,-.31],[.36,1.036,0],[.26,1.07,.31]],.024,graphite)
  pipe([[.267,1.05,.26],[.56,.89,.12],[.427,.65,.06]],.006,oil)
  pipe([[.01,.38,0],[-.23,.028,.29]],.017,steel)
  b(-.234,.863,0,.257,.056,.172,oil)
  b(-.05,.472,.015,.136,.253,.14,graphite,1,0,.21)
  b(-.11,.343,.12,.19,.037,.137,graphite)
  b(.411,.923,0,.082,.073,.103,0xffe9bd,2.13)
  b(-.6,.69,0,.58,.027,.286,steel)
  if(cargo){
    b(-.61,.886,0,.53,.37,.426,0xb95421)
    b(-.61,.964,0,.542,.047,.438,0xffb955)
    b(-.61,1.088,0,.564,.06,.46,graphite)
    b(-.61,.808,.216,.21,.092,.006,0xa4ad9c)
    for(let k of [-1,1])b(-.61+k*.162,.9,0,.026,.46,.472,graphite)
  }
  b(-.89,.68,0,.029,.069,.13,0xff2003,4.7)
  glow(bike,-.9,.68,.04,.91,.6,0xff1909,.9)
  build();finish()
}

export function patina(scene){
  const r=stream(20921)
  const {box:b,finish}=builder(scene)
  const {pipe,build}=foundry(scene)
  courier(scene,4.52,6.53,-.98,0xc6711d,true)
  courier(scene,5.33,6.66,-1.26,0x6c96aa,false)
  courier(scene,-4.07,7.12,1.12,0x93312a,true)
  courier(scene,3.82,-12.2,.36,0x9dada1,false)
  // Pipework reincorporated into the kitchen and its patched weather skirt.
  for(let i=0;i<4;i++){
    const x=-5.29-i*.136
    pipe([[x,.08,6.31],[x,1.42,6.31],[x+.02,2.6,6.27],[x,3.53,6.24],[x-.16,3.78,6.13],[x-.61,3.8,6.03]],i===0?.058:.029,[steel,0x8a4432,oil,graphite][i])
  }
  for(let i=0;i<9;i++)b(-5.52,.32+i*.38,6.31,.62,.036,.16,graphite)
  for(let i=0;i<6;i++){
    const z=6.21-i*.147
    pipe([[-7,3.91,z],[-5.5,3.72,z],[-4.8,3.87,z],[-4.48,4,z]],.013,oil)
  }
  b(-4.74,1.7,6.112,.286,3.4,.208,0x3a3026)
  b(-5.19,2.08,6.37,1.23,.87,.084,graphite)
  b(-5.1,1.23,6.31,.39,.96,.21,graphite)
  b(-5.08,1.24,6.434,.32,.9,.036,steel)
  for(let i=0;i<21;i++)b(-5.08,.87+i*.013,6.46,.265,.008,.02,oil)
  // Crates are open stacks. Scuffed rails project beyond the corners.
  function crate(x,y,z,width,color){
    for(let i=0;i<5;i++)b(x,y+.047+.071*i,z,width,.043,.46,color)
    for(const k of [-1,1]){
      b(x+.47*k*width,y+.18,z,.031,.355,.478,color)
      b(x,y+.35,z+.229*k,width+.03,.038,.043,steel)
    }
    b(x,y+.173,z+.237,.17,.079,.009,0xcdb989)
    b(x,y+.32,z,width-.09,.034,.37,oil)
  }
  for(let i=0;i<3;i++)crate(-4.91+i*.021,.369*i,6.74,.63,i===1?0x394b4e:0x753627)
  crate(-5.67,0,6.98,.71,0x4d5a52)
  for(let i=0;i<6;i++)crate(6.76+.027*i,.366*(i%3),2.06-Math.floor(i/3)*.56,.58,i<2?0x86572e:0x294449)
  for(let i=0;i<2;i++)crate(-4.73,.368*i,-1.12,.49,0x264043)
  // Open slot drains. Accumulations form on the upstream lip.
  for(const x of [-3.41,3.93]){
    const z=7.84+(x<0?.47:0)
    b(x,.008,z,1.25,.015,.39,oil)
    for(let j=0;j<31;j++)b(x-.589+j*.039,.018,z,.014,.015,.37,steel)
    for(let k of [-1,1])b(x,.022,z+k*.179,1.24,.021,.026,steel)
    for(let i=0;i<39;i++)b(x+r()*1.21-.61,.026,z-.26+r()*.107,.012+r()*.1,.007,.024+r()*.034,
      [0x633c1e,0x4d3117,0x1a1a14,0x8a6b32][i%4],.76,r()*6.28,.15*r())
  }
  for(let i=0;i<69;i++){
    const side=i%2?1:-1,x=side*(2.9+r()**.34*(side>0?3.6:1.56)),z=8-r()*18
    const w=.018+r()**4*.106
    b(x,.013,z,w,.012,w*1.47,i%5===2?0xacaba6:0x594332,.34+r()*.3,r()*6.28,r()*.16)
  }
  for(let i=0;i<4;i++){
    const x=-3.24-i*.08
    b(x,.019,6.02+i*.26,.102,.004,.16,0xe1ddd1,.51,i*1.9)
  }
  // A work enclosure under the viaduct keeps the two taxi lanes separate.
  for(let side of [-1,1]){
    for(let i=0;i<6;i++){
      let x=(3.36+i*1.63)*side,z=-18.07
      b(x,.57,z,.072,1.14,.072,steel)
      b(x,1.09,z,.075,.058,.082,0xff7c2d,2.34)
      if(i>0){
        for(let y of [.24,.91,1.01])b(x-.814*side,y,z,1.62,.044,.045,steel)
        for(let j=0;j<11;j++)b(x-(j+.55)*.145*side,.54,z,.018,.91,.018,graphite)
      }
    }
  }
  build();finish()
  // Sun-bleached bills, half-removed tape and small repair labels.
  function handbill(x,y,z,w,h,angle,n){
    const map=canvasMap(256,360,g=>{
      const bg=['#efe5b9','#b65126','#647782','#dcc7a4'][n%4]
      g.fillStyle=bg;g.fillRect(0,0,256,360)
      g.fillStyle='#1d2026';g.fillRect(12,14,232,38)
      g.fillStyle=bg;g.font='bold 23px monospace'
      g.fillText(['MISSING','NOTICE','EXCHANGE','POWER'][n%4],19,41)
      g.fillStyle='#242321';g.font='bold 81px Arial';g.fillText(['MIO','6.21','24 H','06'][n%4],14,134)
      for(let i=0;i<17;i++)g.fillRect(15,148+i*8,89+r()*149,r()*4+1)
      for(let i=0;i<43;i++)g.fillRect(16+i*5,304,r()*4,31)
      for(let j=0;j<2000;j++){
        g.fillStyle=r()>.7?'#ffffff34':'#352b1b44'
        g.fillRect(r()*256,r()*360,r()*4,r()*7)
      }
      for(let j=0;j<256;j++)g.clearRect(j,360-r()*13,1,18)
    })
    const o=mesh(scene,new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map,alphaTest:.45,color:0xb4b0a9}),x,y,z)
    o.rotation.y=angle;o.rotateZ((r()-.5)*.33)
  }
  for(let i=0;i<5;i++)handbill(-4.595,1.45+.28*i,6.112,.148,.22,Math.PI*.5,i)
  for(let i=0;i<4;i++)handbill(-5.62+.283*i,1.96+r()*.37,6.416,.262,.36,0,i)
  handbill(-4.24,.41,1.273,.169,.21,.31,1)
  handbill(-3.98,.34,1.193,.182,.21,.31,2)
}
