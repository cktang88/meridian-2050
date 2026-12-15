import * as T from 'three'
import { loft, part } from './geometry.js'
import { keys, pitch } from './layout.js'
import art from './legends.png'

function keycap(k) {
  const {width:w, row} = k
  const height = [47,42,40,39,39][row]
  const slope = [.035,.075,.012,-.04,-.04][row]
  const space = k.code==='Space'
  // Mold cross section. The last column is the amount of face curvature.
  // The datum for the switch stem sits under the hollow skirt.
  const profile = [
    // side inset, front/back depth, radius, Y, Z shift, dish
    [2.9,76.2,2.3,0,0,0],
    [1.8,78.5,2.8,.35,0,0],
    [1.29,79.5,3.1,1.3,0,0],
    [1.28,79.55,3.2,2.6,0,0],
    [2.1,78,3.8,7,.2,.06],
    [8.55,66.3,9.2,height-6.4,1.95,.79],
    [9.95,63.9,10.1,height-2.7,2.1,.94],
    [10.2,63.5,10.5,height-1.45,2.2,.99],
    [10.85,62.4,10.9,height-.65,2.25,1],
    [11.55,61.1,11.1,height-.17,2.25,1],
    [12.25,59.8,10.6,height,2.25,1],
    [13.1,58.1,9.9,height,2.25,1],
  ].map(([inset,d,r,y,offset,curve])=>({w:w-inset*2,d,r,y,offset,curve}))
  for(let i=1;i<13;i++) {
    const f=1-i/13
    profile.push({w:(w-26.2)*f,d:58.1*f,r:9.9*f,y:height,offset:2.25,curve:1})
  }
  return loft(profile,{steps:7,run:Math.max(7,Math.ceil(w/13)),
    vertex:({x,z,section:{curve},uv,data})=>{
      const u=x/(w/2-11), v=(z-2.25)/31
      uv.push(k.uv[0]+x/(16*pitch), k.uv[1]-z/(5*pitch))
      data.push(w/2,row,height)
      const dish=space ? -2.9*v*v : 1.15*u*u+1.92*v*v-3
      return curve*(dish+z*slope)
    }
  })
}

// Calibrated lighting for the sculpted ABS. A broad strip lights the rear
// walls, the cap array occludes the skirts and the orange caps spill light
// into neighbouring walls. The specular lobes follow the eye independently.
const vertexShader = /* glsl */`
attribute vec3 surface;
varying vec3 vP, vN, vSurface, vWorld;
varying vec2 vUV;
void main(){
  vP=position;
  vN=normal;
  vWorld=(modelMatrix*vec4(position,1.)).xyz;
  vSurface=surface;
  vUV=uv;
  gl_Position=projectionMatrix*viewMatrix*vec4(vWorld,1.);
}`
const fragmentShader = /* glsl */`
uniform sampler2D printMap;
uniform vec3 resin;
uniform float desk;
varying vec3 vP, vN, vSurface, vWorld;
varying vec2 vUV;
float sat(float f) { return clamp(f,0.,1.); }
float sq(float f){return f*f;}
float grain(vec2 p){return fract(52.982*fract(dot(p,vec2(.06711056,.00583715))))-.5;}
void main(){
  float w=vSurface.x, row=vSurface.y, height=vSurface.z;
  vec3 n=normalize(vN);
  vec3 eye=isOrthographic ? vec3(viewMatrix[0].z,viewMatrix[1].z,viewMatrix[2].z) : normalize(cameraPosition-vWorld);
  float y=vP.y/height;
  // Projected distance from the rounded edge of the finger dish.
  vec2 q=abs(vP.xz-vec2(0.,2.25))-vec2(w-21.7,20.1);
  float rim=length(max(q,vec2(0)))+min(max(q.x,q.y),0.)-10.6;
  float aa=clamp(.57*fwidth(rim),.39,2.65);
  float face=1.-smoothstep(-.15-aa,-.15+aa,rim);
  float high=smoothstep(0.,1.,y);
  float t=(vP.z+29.)/62.;
  float side=abs(n.x);
  float along=clamp(n.z,-1.,1.);
  float north=smoothstep(.39,.84,-along);
  float south=smoothstep(.39,.84,along);
  float edge=smoothstep(.96,1.,abs(vP.x)/(w-1.5));
  float openRight=smoothstep(319.,327.,vWorld.x);
  float openLeft=1.-smoothstep(-984.,-977.,vWorld.x);
  float openSide=max(openLeft,openRight);

  // Diffuse irradiance measured on each of the four cap profiles.
  float rowLight = row<.5 ? .857 : row<1.5 ? .873 : row<2.5 ? .912 : row<3.5 ? .95 : .937;
  float f = rowLight + (t-.52)*(.12-.043*step(2.,row)) - .013*vP.x/min(w,95.);
  f -= .027*exp(-sq((t-.035)/.102))*(1.-.57*step(1.,row));
  f += .005*exp(-sq((t-.94)/.10));
  float topWall = row<.5?1.016:mix(.38,.975,smoothstep(.05,1.11,y));
  topWall += .077*exp(-sq((row-3.)/.9))*(1.-high);
  float bottomWall = .565+.086*high;
  float lateral = .714+.026*high+.084*openSide;
  lateral -= .063*edge*(1.-openSide);
  float wall=mix(mix(lateral,bottomWall,south),topWall,north);
  wall += .040*exp(-sq((vP.y-9.)/6.))*side;
  wall -= .12*(1.-smoothstep(.0,.1,y)) + .03*(1.-high)*south;
  wall *= 1.-.155*(1.-smoothstep(-.05,.46,y))*(1.-abs(n.y))*(1.-north);
  float orange=1.-step(.5,resin.g);
  vec3 shade=vec3(mix(wall,f,face)) - vec3(.010,0.,.032)*(1.-face)*(1.-orange);
  vec3 rgb=resin*shade;
  rgb-=orange*(1.-face)*vec3(.012,.089,.07)*(1.-openRight);
  rgb+=orange*(1.-face)*vec3(.052,.111,.163)*smoothstep(315.,326.,vWorld.x);
  rgb+=orange*vec3(.0,.046,.018)*face*(.5-row*.15);
  rgb*=1.-.16*(1.-smoothstep(0.,.12,y))*(1.-face);
  // A neighbouring cap masks most of the sky near the bottom of a skirt.
  float grazing=1.-smoothstep(.38,1.,eye.y);
  float exposed=max(openSide,step(560.,vWorld.z));
  float occlusion=(.40+.33*(1.-exposed))*pow(1.-sat(y),1.07);
  rgb*=1.-sqrt(grazing)*occlusion;
  rgb-=smoothstep(.1,.42,grazing)*.083*max(n.z,0.)*(1.-exposed);
  rgb+=.035*smoothstep(-.8,.15,n.x)*smoothstep(.4,.91,y)*grazing*(1.-face);
  rgb+=grazing*(1.-face)*vec3(-.028,-.018,.002);
  float fresnel=pow(1.-sat(dot(n,eye)),4.);
  rgb+=fresnel*vec3(.046,.053,.059)*high;

  // Simulate the warm bounce from the three orange key skirts.
  float bleed=exp(-abs(vWorld.x-247.)*.105)*smoothstep(211.,248.,vWorld.z)*(1.-smoothstep(478.,509.,vWorld.z));
  bleed+=exp(-min(abs(vWorld.z-241.),abs(vWorld.z-486.))*.145)*smoothstep(231.,269.,vWorld.x);
  rgb+=bleed*(1.-face)*(1.-orange)*vec3(.151,-.21,-.23);
  rgb+=vec3(.033,-.014,-.015)*smoothstep(0.,.75,bleed)*(1.-orange)*face;
  vec4 print=texture2D(printMap,vUV);
  rgb=mix(rgb,print.rgb*(.81+.19*f),print.a*face);

  vec3 h=normalize(eye+normalize(vec3(-.48,.92,-.79)));
  vec3 h2=normalize(eye+normalize(vec3(.69,.8,.38)));
  float film=pow(sat(dot(n,h)),35.)*.107+pow(sat(dot(n,h2)),69.)*.085;
  film+=.012*pow(1.-sat(dot(eye,n)),4.);
  film+=.064*exp(-sq((rim+.48)/(.33+aa*.39)))/(1.+.5*aa);
  rgb+=film*(.72-.30*orange)*(1.-print.a*.77);
  float pressed=sat((100.-(vWorld.y-vP.y))/13.);
  rgb*=1.-.16*pressed;
  // Analog grain is attenuated when resolving the whole board.
  float g=grain(gl_FragCoord.xy);
  rgb+=g*.026*min(1.,1.3/length(fwidth(vP)));
  float daylight=smoothstep(-800.,400.,vWorld.x-.37*vWorld.z);
  rgb*=mix(vec3(1.),vec3(1.045,.996,.932)-vec3(.171,.14,.091)*daylight,desk);
  gl_FragColor=vec4(rgb,1.);
}`

export const colors={ivory:0xf3f2ee,mint:0xdfeae0,orange:0xff7025}
export async function createCaps(group, desk) {
  const printMap = await new T.TextureLoader().loadAsync(art)
  printMap.anisotropy = 8
  const materials={}
  for(const [name,hex] of Object.entries(colors)) {
    const resin=new T.Color(hex).convertLinearToSRGB()
    materials[name]=new T.ShaderMaterial({
      name,vertexShader,fragmentShader,
      uniforms:{printMap:{value:printMap},resin:{value:resin},desk},
    })
  }
  return keys.map(k=>{
    const mesh=part(group,k.code,keycap(k),materials[k.color],k.x,100,k.z)
    mesh.userData={role:'key',code:k.code}
    return mesh
  })
}
