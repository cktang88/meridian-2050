import * as T from 'three'
import { part, block, loft, pin, slab } from './geometry.js'
import { center } from './layout.js'
import walnut from './walnut.jpg'

// World-space soft contact and penumbra from a large window on the left.
// Signed distances let the small keyboard feet stay grounded at any zoom.
const vertexShader=/* glsl */`
varying vec3 p;
void main() {
  p=(modelMatrix*vec4(position,1.)).xyz;
  gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
}`
const fragmentShader=/* glsl */`
varying vec3 p;
uniform sampler2D wood;
uniform float mid;
uniform bool felt;
float box(vec2 q,vec2 r,float b) {
  vec2 d=abs(q)-r+b;
  return length(max(d,0.))+min(max(d.x,d.y),0.)-b;
}
float shade(float d,float penumbra){return smoothstep(-penumbra,penumbra,d);}
float hash(vec2 v){return fract(52.982*fract(dot(v,vec2(.06711056,.00583715))));}
void main(){
  vec2 q=p.xz-vec2(mid,350.);
  vec2 mouse=q-vec2(984.,45.);
  vec2 cup=q-vec2(-1025.,-327.);
  float grain=hash(gl_FragCoord.xy)-.5;
  vec3 color;
  float ao=1.;
  float mat=box(q-vec2(244.,50.),vec2(1107.,471.),67.);
  if(felt){
    vec2 uv=q*.64;
    float warp=sin(uv.x*3.+uv.y*1.7)*cos(uv.y*4.-uv.x*.8);
    float fuzz=hash(floor(uv*.76))+hash(floor(uv*.31))-1.;
    float seam=abs(mat+10.);
    float thread=(1.-smoothstep(.35,1.3,seam))*smoothstep(.16,.32,fract((q.x+q.y)*.135));
    color=vec3(.195,.211,.204)+grain*.059+warp*.026+fuzz*.044+thread*.207;
    color+=.065*exp(-abs(mat+3.)*.77);
    color*=1.-.23*exp(-seam*.39)-.34*(1.-smoothstep(-17.,-3.,p.y));
  } else {
    vec3 grainColor=texture2D(wood,p.zx/4600.).rgb;
    color=pow(grainColor,vec3(.86,.785,.744))*vec3(1.04,1.06,.98)+vec3(.108,.106,.098);
    color=mix(color,vec3(.58,.429,.327),.205)+grain*.022;
    ao*=mix(.46,1.,shade(mat-2.,17.));
    ao*=mix(.70,1.,shade(mat-9.,50.));
  }
  // Key well, rim, switch deck, mouse, mug and monitor foot.
  ao*=mix(.36,1.,shade(box(q,vec2(696.,258.),74.),31.));
  ao*=mix(.78,1.,shade(box(q,vec2(708.,270.),84.),109.));
  ao*=mix(.55,1.,shade(box(q-vec2(69.,41.),vec2(669.,247.),72.),71.));
  ao*=mix(.56,1.,shade(length(cup)-142.,29.));
  ao*=mix(.53,1.,shade(length((cup-vec2(117.,75.))*vec2(.74,.95))-162.,79.));
  ao*=mix(.45,1.,shade(length(mouse*vec2(1.,.591))-122.,38.));
  ao*=mix(.55,1.,shade(length((mouse-vec2(48.,30.))*vec2(1.,.651))-125.,73.));
  ao*=mix(.50,1.,shade(box(q-vec2(0.,-680.),vec2(477.,207.),43.),45.));
  float beam=q.x*.46+q.y;
  vec3 daylight=mix(vec3(1.17,1.125,1.048),vec3(.72,.787,.90),smoothstep(-608.,1020.,q.x*.77-q.y*.35));
  daylight*=1.-.27*smoothstep(533.,860.,beam)-.21*(1.-smoothstep(-820.,-477.,beam));
  daylight*=.88+.14*smoothstep(-445.,87.,beam);
  float shadeEdge=1.-smoothstep(-254.,-64.,beam);
  daylight*=1.-.088*shadeEdge-.16*smoothstep(930.,1700.,length(q));
  color*=ao*daylight;
  gl_FragColor=vec4(color,1.);
}`
function porcelain(color,roughness=.27,metalness=0){
  return new T.MeshStandardMaterial({color,roughness,metalness})
}
function coffee(parent) {
  const cup=new T.Group()
  parent.add(cup)
  cup.position.set(center-1025,-18,23)
  cup.rotation.y=.6
  const clay=porcelain(0xd7c9ac,.27)
  clay.onBeforeCompile = shader=>{
    shader.vertexShader='varying vec3 vPot;\n'+shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vPot=position;')
    shader.fragmentShader='varying vec3 vPot;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
      float fleck=fract(sin(dot(floor(vPot.xy*.85)+floor(vPot.zy*.85),vec2(127.1,311.7)))*43758.5453);
      outgoingLight *= (.44+.56*smoothstep(-45.,191.,vPot.y))*(.99-.41*step(.989,fleck)+.062*fleck);
      outgoingLight += .061*pow(max(0.,dot(normal,normalize(vec3(-.54,.48,.71)))),24.);
      #include <opaque_fragment>`)
  }
  const points=[[0,1],[105,1],[111,3],[116,11],[133,15],[140,22],[146,48],
    [164,212],[165,232],[164,236],[161,239],[156,239],[152,235],[150,227],[141,120],[120,30],[0,27]]
  part(cup,'Stoneware',new T.LatheGeometry(points.map(p=>new T.Vector2(...p)),112),clay,0,0,0)
  const shape=new T.CatmullRomCurve3([[-143,183],[-201,184],[-238,149],[-227,89],
    [-184,56],[-135,52]].map(([x,y])=>new T.Vector3(x,y,0)))
  part(cup,'Handle',new T.TubeGeometry(shape,56,17,18),clay,0,0,0)
  const espresso=new T.ShaderMaterial({
    vertexShader,
    uniforms:{cx:{value:cup.position.x},cz:{value:cup.position.z}},
    fragmentShader:`varying vec3 p;
    uniform float cx,cz;
    void main(){
      vec2 uv=(p.xz-vec2(cx,cz))/148.;
      float r=length(uv);
      vec3 view=normalize(cameraPosition-p);
      vec3 reflectDir=reflect(-view,vec3(0.,1.,0.));
      float windowLight=1.-smoothstep(.05,.071,abs(reflectDir.x-.355));
      windowLight*=smoothstep(.72,.748,reflectDir.y);
      float coffee=.7+.26*smoothstep(-.75,.86,uv.y+.2*uv.x);
      vec3 c=vec3(.234,.119,.056)*coffee*(1.-.37*smoothstep(.72,.98,r));
      c+=windowLight*vec3(.42,.43,.44)*smoothstep(.4,1.,r);
      c+=vec3(.43,.31,.14)*smoothstep(.96,1.,r);
      gl_FragColor=vec4(c,1.);
    }`
  })
  pin(cup,'Coffee',espresso,0,201,0,149,3)
  part(cup,'Meniscus',new T.TorusGeometry(146,3,10,108),porcelain(0x9b5a2c,.18),0,203,0)
    .rotation.x=Math.PI/2
  const foam=porcelain(0xbf8045,.4)
  const foamGeo=new T.SphereGeometry(1,8,5)
  const bubbles=new T.InstancedMesh(foamGeo,foam,560)
  const bubble=new T.Object3D()
  for(let i=0;i<bubbles.count;i++) {
    const a=i*2.39996
    const r=144-(2+7*(1+Math.cos(a*2.)))*Math.pow((i*57%113)/113,3)
    bubble.position.set(r*Math.sin(a),202.4,r*Math.cos(a))
    bubble.scale.setScalar(.4+1.8*((i*43)%79)/79)
    bubble.updateMatrix()
    bubbles.setMatrixAt(i,bubble.matrix)
  }
  cup.add(bubbles)
}

function mouse(parent) {
  const m=new T.Group()
  parent.add(m)
  m.position.set(center+984,0,395)
  m.rotation.y=-.13
  const white=porcelain(0xd3d0c8,.4), ink=porcelain(0x333735,.74), silver=porcelain(0x777c77,.29,.63)
  part(m,'Base',slab(242,423,33,117,15),ink,0,19,0)
  const body=[[237,421,24,0],[255,439,34,0],[261,444,54,0],[257,438,74,3],
    [243,407,94,14],[222,369,110,26],[189,320,126,42],[141,245,139,53],
    [91,160,147,58],[45,74,151,62],[9,14,152,62]]
  part(m,'Mouse',loft(body.map(([w,d,y,offset])=>({w,d,y,r:w*.48,offset})),
    {steps:23,run:10,vertex:({x,z})=>-Math.max(0,-z-75)*.083}),white,0,0,0)
  // A flush parting line cast onto the curved mouse shell.
  white.onBeforeCompile=shader=>{
    shader.vertexShader='varying vec3 vMouse;\n'+shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vMouse=position;')
    shader.fragmentShader='varying vec3 vMouse;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
      float seam=(1.-smoothstep(1.,2.,abs(vMouse.x)))*(1.-smoothstep(-42.,-8.,vMouse.z));
      outgoingLight*=1.-.78*seam;
      #include <opaque_fragment>`)
  }
  const wheel=new T.Group()
  m.add(wheel)
  wheel.position.set(0,123,-94)
  wheel.rotation.x=-.3
  part(wheel,'Wheel recess',slab(35,93,21,17,8),ink,0,1,0)
  pin(wheel,'Scroll',silver,0,-8,0,34,23).rotation.z=Math.PI/2
  for(let i=0;i<24;i++){
    const a=i*.087-1
    block(wheel,'Tread',ink,0,Math.cos(a)*34-8,Math.sin(a)*34,21,1.5,1).rotation.x=a
  }
}
export async function createDesk() {
  const office=new T.Group()
  office.name='Work surface'
  const wood=await new T.TextureLoader().loadAsync(walnut)
  wood.wrapS=wood.wrapT=T.RepeatWrapping
  wood.anisotropy=4
  function surface(felt) {
    return new T.ShaderMaterial({vertexShader,fragmentShader,
      uniforms:{wood:{value:wood},mid:{value:center},felt:{value:felt}}})
  }
  block(office,'Walnut',surface(false),center,-69,0,18000,100,18000)
  part(office,'Wool felt',slab(2214,942,19,67,7),surface(true),center+244,-9.5,400)
  const aluminum=porcelain(0x999b9a,.355,.64)
  aluminum.onBeforeCompile=shader=>{
    shader.vertexShader='varying vec3 vMetal;\n'+shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vMetal=position;')
    shader.fragmentShader='varying vec3 vMetal;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
      vec2 q=max(abs(vMetal.xz+vec2(0.,124.))-vec2(121.,36.),0.);
      float ao=1.-.56*exp(-length(q)/57.);
      float grain=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.067,.0058))))-.5;
      outgoingLight*=ao*(.46+.36*smoothstep(-156.,200.,vMetal.z));
      outgoingLight+=.025*grain;
      #include <opaque_fragment>`)
  }
  part(office,'Stand',slab(954,414,30,41,13),aluminum,center,-3,-330)
  block(office,'Upright',porcelain(0x808281,.33,.52),center,389,-454,240,808,71,25)
  block(office,'Display',porcelain(0x171b1c,.37),center,1040,-450,2520,1420,90,34)
  block(office,'Panel',porcelain(0x243638,.22,.44),center,1047,-404,2465,1350,6,2)
  coffee(office)
  mouse(office)
  return office
}
