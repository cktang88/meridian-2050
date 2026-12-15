import {photograph} from './camera.js'
import {finishMap} from './finishes.js'
import * as T from 'three/webgpu'
import {positionWorld,positionView,cameraPosition,screenSize,screenUV,uniform,float,vec2,vec3,vec4,fract,smoothstep,mix,texture,reflector,exp,sin,floor,fog,pass,dot,max,abs,Fn,Loop,getViewPosition} from 'three/tsl'
import {irradiance} from './radiance.js'
import {ao} from 'three/addons/tsl/display/GTAONode.js'
import {bloom} from 'three/addons/tsl/display/BloomNode.js'

export const clock=uniform(0),virtual=uniform(0)
export function stream(seed){
  return ()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
}
export const random=stream(5301)

// Precompute tileable long-wave noise once. RGB contains independent fine samples.
function grainTexture(){
  const size=512,buf=new Uint8Array(size*size*4)
  for(let i=0;i<buf.length;i++)buf[i]=random()*256
  function sample(x,y,n){
    const u=x|0,v=y|0,a=x-u,b=y-v
    const get=(i,j)=>buf[((i%n)+(j%n)*size)*4]/255
    return (get(u,v)*(1-a)+get(u+1,v)*a)*(1-b)+(get(u,v+1)*(1-a)+get(u+1,v+1)*a)*b
  }
  for(let y=0;y<size;y++)for(let x=0;x<size;x++){
    let val=0
    for(let n=4,w=.32;n<=512;n*=2,w*=.7)val+=w*sample(x*n/size,y*n/size,n)
    buf[(x+y*size)*4+3]=Math.min(255,val*245)
  }
  const t=new T.DataTexture(buf,size,size)
  t.wrapS=t.wrapT=T.RepeatWrapping
  t.magFilter=T.LinearFilter
  t.minFilter=T.LinearMipMapLinearFilter
  t.generateMipmaps=t.needsUpdate=true
  return t
}
const noise=grainTexture()
export const grain=p=>texture(noise,p)
export const hash=p=>fract(sin(dot(p,vec2(41.71,289.53))).mul(43157.33))
export function atmosphere(scene){
  const dir=positionWorld.sub(cameraPosition).normalize()
  const air=Fn(()=>{
    const horizon=exp(max(0,dir.y).mul(-4.2))
    const backlight=exp(dir.x.add(.08).abs().mul(-4.8))
    return mix(vec3(.007,.015,.036),vec3(.026,.073,.124).add(vec3(.09,.182,.24).mul(backlight)),horizon).mul(virtual.mul(-.92).add(1))
  })()
  const dist=positionView.length()
  const groundMist=exp(abs(positionWorld.y.sub(1.55)).mul(-.26)).mul(smoothstep(8,39,dist),.49,virtual.oneMinus())
  scene.fogNode=fog(air,exp(dist.mul(.0098).pow(1.64).add(groundMist).negate()).oneMinus())
  const m=new T.MeshBasicNodeMaterial({side:T.BackSide,fog:false,depthWrite:false})
  const st=dir.xz.div(dir.y.max(.035)).mul(.14)
  m.colorNode=air.mul(grain(st).a.mul(.67).add(.69))
  scene.add(new T.Mesh(new T.SphereGeometry(370,36,20),m))
}

export function wetPlaza(scene){
  const m=new T.MeshBasicNodeMaterial()
  const mirror=reflector({resolutionScale:.65,bounces:false})
  m.colorNode=Fn(()=>{
    const p=positionWorld.xz,d=positionView.length()
    const rain=grain(p.mul(.163)),fine=grain(p.mul(.43))
    const cracks=abs(fract(p.mul(vec2(.55,.82))).sub(.5))
    const joint=max(cracks.x,cracks.y)
    const edge=smoothstep(.492,.5,joint)
    const shoulder=smoothstep(.462,.499,joint.add(fine.a.sub(.5).mul(.041)))
    const silt=shoulder.mul(smoothstep(.21,.74,rain.a.add(fine.g.mul(.24))))
    const chips=smoothstep(.73,.91,rain.r.mul(.32).add(fine.b.mul(.68))).mul(shoulder)
    const worn=grain(p.mul(vec2(.074,.024))).a
    const repair=abs(p.x.add(1.29).add(p.y.mul(.09))).add(worn.mul(.21))
    const trench=smoothstep(.36,.392,repair).oneMinus()
    const trail=exp(abs(p.x.add(2.44)).mul(-1.62)).add(exp(abs(p.x.sub(1.39)).mul(-1.24)))
    const dry=smoothstep(.36,.64,grain(p.mul(.068)).a.mul(.72).add(rain.a.mul(.28),trench.mul(.104)).sub(trail.mul(.052)))
    const concrete=texture(finishMap('cast'),p.mul(vec2(1.65,1.64)))
    const aggregate=rain.rg.add(fine.rg.mul(.6)).sub(.8).mul(.76).add(concrete.rg.sub(.5).mul(1.56))
    // Each wet cell gets its own impact position and capillary ring phase.
    const cells=p.mul(2.8),rand=grain(floor(cells).add(.5).div(512))
    const local=fract(cells).sub(rand.rg.mul(.52).add(.24))
    const age=fract(clock.mul(1.33).add(rand.b))
    const r=local.length().sub(age.mul(.25))
    const ripple=sin(r.mul(108)).mul(exp(abs(r).mul(-32)),age.oneMinus(),.65)
    const distortion=aggregate.mul(dry.mul(.81).add(.22)).add(local.normalize().mul(ripple))
      .add(grain(p.mul(.032)).rg.sub(.5).mul(.055))
    mirror.uvNode=screenUV.flipX().add(distortion.mul(vec2(.041,.166)).mul(d.mul(-.033).exp()))
    const grazing=positionView.normalize().y.abs().oneMinus().pow(4)
    const spec=mix(.33,.86,grazing).mul(dry.mul(concrete.b,-.85).add(.88))
    const grit=grain(p.mul(.82)).b
    const spots=smoothstep(.76,.89,rain.g.mul(.67).add(grit.mul(.33)))
    const sidewalk=smoothstep(2.8,5,p.x.negate())
    // The utility patch cuts across the defunct freight boundary. Aggregate
    // and salt eat holes in the surviving paint on the old stone.
    const seam=smoothstep(.004,.039,abs(repair.sub(.377))).oneMinus()
    const border=abs(p.x.add(3.08).sub(p.y.mul(.018)))
    const lane=smoothstep(.037,.049,abs(border.sub(.102))).oneMinus()
    const marks=lane.mul(smoothstep(.21,.227,fract(p.y.mul(.54))),smoothstep(.51,.84,grit.mul(.53).add(worn.mul(.47))),trench.oneMinus(),virtual.oneMinus())
    const ground=mix(vec3(.008,.013,.017),vec3(.044,.019,.007),sidewalk)
      .mul(dry.add(.19)).mul(fine.b.add(.45),concrete.a.add(.28)).add(spots.mul(.048),marks.mul(vec3(.35,.206,.068)),trench.mul(fine.g,.019))
    const gauge=abs(fract(p.x.mul(11)).sub(.5))
    const inlay=smoothstep(.18,.2,p.x.add(4.47).abs()).oneMinus().mul(smoothstep(.09,.17,gauge).oneMinus(),smoothstep(.2,.52,fine.b))
    const gi=irradiance()
    const indirect=gi.rgb.mul(dry.mul(.104).add(.029),grit.mul(.63).add(.62),virtual.oneMinus())
    const wet=mirror.rgb.mul(spec).add(ground,indirect).mul(edge.mul(-.82).mul(trench.oneMinus()).add(1),seam.mul(-.84).add(1),gi.a.mul(.61).add(.39))
    const pool=exp(p.sub(vec2(3.55,0)).length().sub(2.1).abs().mul(-1.74))
    const spill=vec3(.009,.059,.067).mul(pool,virtual.oneMinus(),grit.add(.32))
    const dirt=vec3(.063,.039,.019).mul(silt,grit).add(vec3(.18,.119,.057).mul(chips))
    return wet.mul(silt.mul(-.68).add(1)).add(dirt,spill,vec3(.28,.135,.027).mul(inlay,virtual.oneMinus()))
  })()
  const mesh=new T.Mesh(new T.PlaneGeometry(120,105),m)
  mesh.rotation.x=-Math.PI/2
  mesh.position.z=-20
  mesh.add(mirror.target)
  scene.add(mesh)
}
export function pipeline(renderer,scene,camera){
  const post=new T.PostProcessing(renderer)
  const view=pass(scene,camera)
  const occlusion=ao(view.getTextureNode('depth'),null,camera)
  occlusion.radius.value=.62
  occlusion.thickness.value=.37
  occlusion.resolutionScale=.64
  occlusion.samples.value=12
  occlusion.scale.value=1.55
  const halo=bloom(view.getTextureNode('output'),.294,.63,.89)
  const xy=screenUV.sub(.5),r2=dot(xy,xy)
  // Mild action-camera barrel distortion, with the three colour planes
  // registering slightly differently near the edges of the lens.
  const sample=xy.mul(r2.mul(.27).add(.865)).add(.5)
  const fringe=xy.mul(r2,.0048)
  const lens=photograph(view,camera,sample,fringe)
  // Integrate local radiance up to the nearest depth surface. Jitter within
  // each segment so narrow hot spots do not form contour bands.
  const invProjection=uniform(camera.projectionMatrixInverse),pose=uniform(camera.matrixWorld)
  const fogLight=Fn(()=>{
    const depth=view.getTextureNode('depth').sample(sample).r
    const ray=getViewPosition(sample,depth,invProjection)
    const length=ray.length().min(27)
    const stride=pose.mul(vec4(ray.normalize(),0)).xyz.mul(length.div(10))
    const jitter=grain(screenUV.mul(vec2(2.7,1.71))).b
    const p=pose.element(3).xyz.add(stride.mul(jitter)).toVar()
    const L=vec3(0).toVar()
    Loop(10,()=>{
      const light=irradiance(p)
      const haze=grain(p.xz.add(p.y.mul(.32)).mul(.031).add(clock.mul(.0043))).a
      const density=smoothstep(.25,.74,haze).mul(.82).add(.18)
      const warm=light.rgb.mul(light.rgb).mul(.39)
      L.addAssign(warm.mul(density,light.a))
      p.addAssign(stride)
    })
    return L.mul(length,.00192,virtual.oneMinus())
  })()
  const contact=occlusion.getTextureNode().sample(sample).r.mul(.78).add(.22)
  const glare=halo.getTextureNode().sample(sample).rgb
  // Desaturate the deepest shadows. Two independent contributions model
  // signal-dependent grain and a weaker read floor before the ACES curve.
  const sensor=grain(screenUV.mul(screenSize).div(512).add(fract(floor(clock.mul(24)).mul(.3921)))).rgb.sub(.5)
  // Condensation on the cover glass scatters bright sources. This field
  // stays on the lens while the paving and the scene move behind it.
  const grease=grain(screenUV.mul(vec2(1.41,.94)).add(.13))
  const dust=texture(finishMap('glass'),screenUV.mul(vec2(1.47,.86)).add(.291))
  const scatter=grease.a.mul(.46).add(.64,smoothstep(.79,.98,dust.a).mul(.43))
  const bloomTint=glare.mul(vec3(1.08,.991,.947),scatter)
  const hdr=lens.mul(contact).add(bloomTint,fogLight).mul(float(1.079).sub(r2.mul(.89)))
  const luminance=dot(hdr,vec3(.2126,.7152,.0722))
  const shadow=mix(vec3(.81,.95,1.08).mul(luminance),hdr,smoothstep(.001,.057,luminance).mul(.43).add(.57))
  const signal=shadow.mul(vec3(.97,1,1.025))
  const noise=signal.max(0).sqrt().mul(sensor.g,.047).add(sensor.mul(.0022))
  post.outputNode=vec4(signal.add(noise).max(0),1)
  return post
}
