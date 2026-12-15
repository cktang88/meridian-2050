import * as T from 'three/webgpu'
import {positionWorld,positionView,cameraPosition,screenUV,uniform,float,vec2,vec3,vec4,fract,smoothstep,mix,texture,reflector,exp,sin,floor,fog,pass,dot,max,abs,Fn} from 'three/tsl'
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
    const edge=smoothstep(.492,.5,max(cracks.x,cracks.y))
    const dry=smoothstep(.38,.64,grain(p.mul(.068)).a.mul(.72).add(rain.a.mul(.28)))
    const aggregate=rain.rg.add(fine.rg.mul(.6)).sub(.8)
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
    const spec=mix(.33,.86,grazing).mul(dry.mul(-.59).add(.88))
    const grit=grain(p.mul(.82)).b
    const spots=smoothstep(.76,.89,rain.g.mul(.67).add(grit.mul(.33)))
    const sidewalk=smoothstep(2.8,5,p.x.negate())
    const ground=mix(vec3(.008,.013,.017),vec3(.044,.019,.007),sidewalk)
      .mul(dry.add(.19)).mul(fine.b.add(.45)).add(spots.mul(.048))
    const gauge=abs(fract(p.x.mul(11)).sub(.5))
    const inlay=smoothstep(.18,.2,p.x.add(4.47).abs()).oneMinus().mul(smoothstep(.09,.17,gauge).oneMinus(),smoothstep(.2,.52,fine.b))
    const wet=mirror.rgb.mul(spec).add(ground).mul(edge.mul(-.81).add(1))
    const pool=exp(p.sub(vec2(3.55,0)).length().sub(2.1).abs().mul(-1.74))
    const spill=vec3(.009,.059,.067).mul(pool,virtual.oneMinus(),grit.add(.32))
    return wet.add(spill,vec3(.28,.135,.027).mul(inlay,virtual.oneMinus()))
  })()
  const mesh=new T.Mesh(new T.PlaneGeometry(120,105),m)
  mesh.rotation.x=-Math.PI/2
  mesh.position.z=-20
  mesh.add(mirror.target)
  scene.add(mesh)
}
export function pipeline(renderer,scene,camera){
  const post=new T.PostProcessing(renderer)
  const color=pass(scene,camera).getTextureNode()
  const halo=bloom(color,.42,.56,.69)
  const xy=screenUV.sub(.5)
  const film=grain(screenUV.mul(vec2(2.4,1.6)).add(fract(clock.mul(3.71)))).r.sub(.5)
  const hdr=color.rgb.add(halo.rgb).mul(float(1.12).sub(dot(xy,xy).mul(1.17)))
  post.outputNode=vec4(hdr.mul(film.mul(.17).add(1)).add(film.mul(.003)).max(0),1)
  return post
}
