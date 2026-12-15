import * as T from 'three'
import { block, loft, part, pin, slab } from './geometry.js'
import { markings } from './trim.js'
import { center, keys } from './layout.js'

const W=1397, D=522, rear=89, mid=350
const lacquer=(color,roughness=.4,metalness=.16)=>new T.MeshStandardMaterial({color,roughness,metalness})
const pale=lacquer(0xa5b7ac), pewter=lacquer(0x77877d,.24,.36), dark=lacquer(0x323c39)
const inside=lacquer(0x191d1a,.7,0), rubber=lacquer(0x414741,.79,0)
const clear=new T.MeshPhysicalMaterial({
  color:0xb7d4ca,transparent:true,opacity:.37,roughness:.105,
  clearcoat:.58,metalness:.14,depthWrite:false,
})
const frame=lacquer(0x526056,.35,.26)
const clip=lacquer(0x738577,.32,.23)
const spacer=lacquer(0x718076,.44,.27)
const plate=new T.ShaderMaterial({
  vertexShader:`varying vec2 q;
    void main(){q=position.xz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader:`varying vec2 q;
    void main(){
      float openEdge=smoothstep(606.,660.,abs(q.x));
      float spill=smoothstep(530.,610.,q.x)*step(-124.,q.y)*step(q.y,123.);
      float contact=.5+.5*cos(q.y*.07658);
      vec3 c=vec3(.122,.119,.107)+vec3(.066,.046,.059)*spill;
      c+=vec3(.043,.049,.041)*contact+vec3(.178,.202,.181)*openEdge;
      gl_FragColor=vec4(c,1.);
    }`
})
const chrome=lacquer(0xa6b4ac,.155,.84)
const vertexShader = /* glsl */`
attribute vec3 surface;
varying vec3 vN,vWorld,vSurface;
void main(){
  vWorld=(modelMatrix*vec4(position,1.)).xyz;
  vN=mat3(modelMatrix)*normal;
  vSurface=surface;
  gl_Position=projectionMatrix*viewMatrix*vec4(vWorld,1.);
}`
const fragmentShader = /* glsl */`
varying vec3 vN,vWorld,vSurface;
uniform float desk;
uniform float opacity;
float sq(float f){return f*f;}
void main() {
  vec3 n=normalize(vN);
  vec3 view=isOrthographic ? vec3(viewMatrix[0].z,viewMatrix[1].z,viewMatrix[2].z) : normalize(cameraPosition-vWorld);
  vec3 r=reflect(-view,n);
  float fresnel=pow(1.-abs(dot(view,n)),4.);
  // Softboxes reflected in the smoked edge. The three attributes describe
  // the optical density through the rear, lateral and front walls.
  float lead=smoothstep(.18,.82,n.y);
  float value=mix(vSurface.y,vSurface.x,1.-smoothstep(100.,165.,vWorld.z));
  value=mix(value,vSurface.z,smoothstep(535.,599.,vWorld.z));
  float rim=exp(-sq((r.z+.675)/.044))*smoothstep(.02,.56,r.y);
  float line=exp(-sq((r.x-.888)/.068))*smoothstep(.07,.31,r.y);
  float panel=.5+.5*sin(r.x*3.+r.y*7.);
  float gloss=.43*rim+.18*line+.044*panel;
  gloss+=.166*pow(max(0.,dot(r,normalize(vec3(-.7,.2,-.4)))),75.);
  float x=vWorld.x+327.;
  float bounce=smoothstep(.1,.85,abs(view.y));
  value=mix(value*.8+lead*.13,value,bounce);
  vec3 base=vec3(value/255.)+vec3(-.009,.018,-.005)+vec3(-.029,.014,.003)*(1.-bounce);
  base+=gloss+fresnel*.072;
  float front=smoothstep(568.,574.,vWorld.z);
  base+=front*(.29*exp(-sq((vWorld.z-594.)/1.32))+.135*exp(-sq((vWorld.z-600.)/.9))-.151*exp(-sq((vWorld.z-578.)/9.)));
  base+=.14*exp(-sq((vWorld.z-108.1)/2.9))-.06*exp(-sq((vWorld.z-97.8)/1.6));
  base+=.038*exp(-sq((vWorld.z-110.)/4.2));
  base-=.18*exp(-sq((abs(x)-689.)/.92))*smoothstep(151.,170.,vWorld.z)*(1.-smoothstep(529.,556.,vWorld.z));
  base+=.072*exp(-sq((abs(x)-678.)/2.9));
  // The long walls pick up a compressed image of the room at grazing angles.
  float side=smoothstep(.006,.39,1.-view.y);
  float roll=vWorld.y+.035*x+4.*r.x;
  float large=exp(-sq((roll-12.)/23.));
  float reflection=exp(-sq((roll-26.)/2.8))*.21+large*.17;
  reflection+=.21*exp(-sq((roll-78.)/5.))+.23*exp(-sq((vWorld.y-26.)/2.));
  float tier=exp(-sq((vWorld.y-39.)/22.));
  float gap=exp(-sq((vWorld.y-26.)/2.8));
  base+=side*(vec3(reflection-.095)+vec3(-.073,.068,.044)+.12*tier-.19*gap);
  base+=.17*exp(-sq((vWorld.y-31.)/1.5));
  base+=.19*exp(-sq((vWorld.y-47.)/3.))*exp(-sq((x+55.)/215.));
  base+=.072*exp(-sq((vWorld.y-15.)/1.95));
  float shine=exp(-sq((vWorld.y-61.)/1.7));
  base+=shine*.106;
  base+=.016*sin(.006*x+vWorld.z*.027);
  base*=mix(vec3(1.),vec3(.95,.918,.884),desk);
  gl_FragColor=vec4(base,opacity-side*.23);
}`
function edgeMaterial(desk, opacity=1) {
  return new T.ShaderMaterial({vertexShader,fragmentShader,
    name:'Smoke',transparent:opacity<1,depthWrite:opacity===1,
    uniforms:{opacity:{value:opacity},desk}})
}

function casing(group, desk) {
  // Nested extrusions of the clear top, gasket and molded lower housing.
  // Outer chamfer, two narrow air gaps, and a thick rolled inner lip.
  const sections=[
    [12,6,85,62,57], [7,7,80,76,75], [2,11,92,89,91], [0,16,138,91,102],
    [0,23,135,97,88], [1,25,62,40,54], [3,26,39,28,30],
    [1,27,88,71,79], [0,31,109,83,93], [0,43,126,89,98],
    [.35,49,122,63,69],[1.2,54,159,110,105],[2.2,57,153,87,103],
    [3.5,60,142,39,62],[5,64,145,85,116],[6.5,67,135,92,131],
    [8.2,70,111,47,95],[9,71.5,106,26,66],[10.2,73,155,116,133],
    [12.3,75,163,68,128],[14.6,76.6,152,72,89],[16.4,77.5,149,93,132],
    [17.4,78,222,113,145],[18.7,78.5,219,117,151],[20,79,155,124,135],
    [23.5,79.7,165,140,111],[27,80,145,111,86],[29,79.8,127,120,82],
    [34,79,98,121,76],[37,78,91,107,69],[39,76,86,98,62],
    [40,74,69,70,54],[40,29,53,65,60],
  ]
  function rim(name,sections,mat) {
    const g=loft(sections.map(([e,y,a,b,c])=>({w:W-e*2,d:D-e*2,r:76-e,y,transmission:[a,b,c]})),
      {steps:32,closed:true,vertex:({section,data})=>{ data.push(...section.transmission);return 0 }})
    return part(group,name,g,mat,center,0,mid)
  }
  rim('Optical molding',sections,edgeMaterial(desk,.84)).renderOrder=2
  // Internal layers remain visible through the perimeter.
  for(const [name,w,d,y,h,r,mat,z] of [
    ['Base pan',W-19,D-19,14,22,69,pewter,mid],
    ['Damping pad',W-37,D-37,28,8,58,dark,mid],
    ['Circuit board',W-50,D-50,36,7,53,pewter,mid],
    ['Floating plate',W-61,D-60,51,21,47,pale,mid],
    ['Key well',W-72,419,73,28,16,inside,363.7],
    ['Plate rim',W-77,408,85,8,10,plate,363.7],
    ['Rear diffuser',W-106,31,74,15,6,spacer,143.9],
    ['Inner rail',W-136,6,81,4,2,frame,156.1],
  ]) part(group,name,slab(w,d,h,r,Math.min(3,h*.4,r*.9)),mat,center,y,z)

  block(group,'Glint',pale,center,82,129.6,W-120,1.4,1.8,.6)
  for(const s of [-1,1]){
    const x=center+s*(W/2-38)
    for(const z of [149,571]){
      pin(group,'Bushing',dark,x,75,z,15.3,7)
      pin(group,'Receiver',frame,x,81,z,13.9,5)
      pin(group,'Shoulder',z<200?spacer:frame,x,85,z,10.8,4)
      block(group,'Slot',z<200?inside:spacer,x,87.9,z,6,1.8,17,.58).rotation.y=(z>300?.78:-.78)*s
      pin(group,'Polycarbonate cover',clear,x,79,z,14,1)
    }
    for(const z of [241,457]){
      const xx=center+s*680
      block(group,'Snap web',dark,xx,70,z,24,5,8,2)
      block(group,'Snap tongue',frame,xx,76.5,z,21,2,4,.7)
      block(group,'Petite rib',clear,xx,75,z,23,4,9,2)
    }
    for(const u of [102,305,509]) {
      const xx=center+s*u
      for(const z of [122,584]){
        block(group,'Gusset',frame,xx,71,z,6,10,29,2)
        block(group,'Rib',spacer,xx,76,z,8,7,33,3)
        block(group,'Mold line',pale,xx,80,z,2,1,22,.45)
      }
    }
    block(group,'Side rail',frame,center+s*662,78,360,24,6,392,2)
    block(group,'Prismatic inlay',frame,center+s*667,82,360,25,6,393,2)
    for(const z of [154,561]) {
      part(group,'Foot',slab(118,38,8,16,3),rubber,center+s*540,4,z)
    }

    const slider=center+s*577
    part(group,'Slider',slab(98,19,15,5,3),clip,slider,76,121)
    for(let x=-36;x<=36;x+=4)block(group,'Knurl',spacer,slider+x,84,122,.67,1,11)
    latch(group,center+s*405,138.1,0)
    latch(group,center+s*405,588.4,Math.PI)
    latch(group,center+s*676.8,350,s*Math.PI/2)
  }
  // Three small indicator lenses on the left.
  const lensX=center-675
  part(group,'Light pipe',slab(24,78,9,11,3),dark,lensX,83,495)
  for(const [i,c] of [0xff6638,0xcbffab,0xb6d7ff].entries()){
    pin(group,'Lens',chrome,lensX,89,472+23*i,8,5)
    pin(group,'LED',new T.MeshBasicMaterial({color:c}),lensX,92,472+23*i,5.4,3)
  }
  // Recessed USB-C socket on the far wall.
  const usb = new T.Group()
  usb.position.set(center-388,41,rear-1)
  usb.rotation.x=-Math.PI/2
  group.add(usb)
  for(const [w,d,y,mat] of [[56,26,0,dark],[46,20,1,chrome],[42,16,2,inside],[31,4,3,pewter]]) {
    part(usb,'USB-C',slab(w,d,4,d*.48,1.25),mat,0,y,0)
  }
}
function latch(group,x,z,yaw){
  const latch=new T.Group()
  latch.rotation.y=yaw
  latch.position.set(x,79,z)
  group.add(latch)
  for(const [name,w,d,y,h,r,mat] of [
    ['Gasket',110,30,0,6,14,dark],['Clip',106,27,3,8,13,z>480?lacquer(0x434a46,.31,.86):chrome],
    ['Insert',98,21,6,5,10,inside],['Paddle',96,17,9,5,8.25,z<200?clip:z>490?spacer:lacquer(0x7c8074)],
  ])part(latch,name,slab(w,d,h,r,Math.min(h*.48,3.8)),mat,0,y,1.4)
  for(const sx of [-33,33]){
    block(latch,'Detent',pewter,sx,9,-10,2,3,6,.5)
  }
  for(const sz of [-11,12.5]) block(latch,'Hook',dark,0,8,sz,26,3,4,.9)
}

export function shell(group, desk) {
  casing(group,desk)
  markings(group)
  cover(group)
  for(const k of keys){
    block(group,'Switch',dark,k.x,92,k.z,58,12,55,3)
    block(group,'Plunger',pewter,k.x,99,k.z,32,10,30,2)
  }
}

// Thin top skin over the perimeter hardware. The inner radius of each rail
// darkens in the recesses and catches a very narrow strip of overhead light.
function cover(group) {
  const skin=new T.ShaderMaterial({
    transparent:true,depthWrite:false,vertexShader,
    fragmentShader:/* glsl */`
    varying vec3 vWorld,vN;
    float gauss(float x,float w){return exp(-x*x/(w*w));}
    void main(){
      float u=abs(vWorld.x+326.775),v=vWorld.z;
      float side=smoothstep(647.,674.,u);
      float top=1.-smoothstep(127.,164.,v);
      float bottom=smoothstep(555.,579.,v);
      float glow=(gauss(v-130.,3.8)*.373+gauss(v-129.5,1.1)*.32)*smoothstep(46.,53.,abs(u-405.))+gauss(v-145.,6.)*.12;
      glow+=gauss(v-156.,1.1)*.2+gauss(u-678.,3.1)*.28;
      glow+=gauss(u-676.,1.2)*.15+gauss(v-594.,1.65)*.44;
      glow-=gauss(u-659.,6.)*.166+gauss(v-152.,4.)*.145;
      glow-=gauss(abs(v-350.)-109.,5.)*.33*side;
      float clips=gauss(abs(u-405.),46.)*(gauss(v-139.,17.)+gauss(v-588.,16.));
      float latch=gauss(u-676.,15.)*gauss(v-350.,44.);
      float d=.496-.30*bottom+.041*top+glow;
      d-=.24*gauss(u-660.,17.)*gauss(v-573.,17.);
      float ribs=min(abs(u-509.),min(abs(u-305.),abs(u-102.)));
      float bars=abs(abs(v-350.)-108.);
      d+=.51*gauss(ribs,4.)*gauss(v-583.,7.);
      d+=.34*gauss(bars-3.,1.1)*gauss(u-681.,12.);
      d-=.23*gauss(ribs,3.)*gauss(v-122.,8.);
      d+=.43*gauss(ribs,3.)*gauss(v-124.,1.55);
      d+=.32*gauss(u-662.,12.)*gauss(v-568.,9.);
      d+=.19*gauss(v-296.,4.)*gauss(u-680.,11.);
      d-=.14*gauss(u-405.,50.)*gauss(v-148.,4.);
      d+=.16*gauss(u-676.,17.)*gauss(v-305.,3.);
      d-=.12*gauss(u-662.,5.)*gauss(v-351.,58.);
      d-=.36*gauss(v-400.,13.)*side;
      d-=.27*gauss(v-155.,6.)*gauss(u-659.,16.);
      d+=.17*gauss(v-300.,3.)*side;
      float alpha=.45+.194*bottom-.268*clips-.29*latch;
      vec3 n=normalize(vN);
      d+=.15*abs(n.z)+.054*n.x;
      d+=.033*(fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.067,.0058))))-.5);
      gl_FragColor=vec4(vec3(d-.025,d+.009,d-.019),alpha);
    }`,
  })
  skin.name='Tinted cover'
  const track=[
    [23,74],[23,84],[24,88],[27,91],[31,92],[39,92],[42,90],[43,89],[43,75],
  ]
  const profile=track.map(([e,y])=>{
    const dz=(e-23)*1.45
    return {w:W-2*e,d:D-2*e-dz,r:76-e*1.54,offset:dz*.5,y}
  })
  part(group,'Top shell',loft(profile,{steps:26,closed:true}),skin,center,0,mid).renderOrder=4
}
