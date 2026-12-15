import * as T from 'three/webgpu'
import {diffuseColor,uv,normalMap,texture,float,vec2,vec3,mix,smoothstep,normalWorld,positionWorld} from 'three/tsl'
import {irradiance} from './radiance.js'
import {grain,stream} from './optics.js'
import {subdivide} from './tessellate.js'

// Tileable thread relief. Alternating raised warp and weft with a
// two-over-one twill. Mip filtering removes the weave in distant views.
function twill(){
  const n=256,h=new Float32Array(n*n),data=new Uint8Array(n*n*4),r=stream(412)
  for(let j=0;j<n;j++)for(let i=0;i<n;i++){
    const x=i/8,y=j/8
    const raised=((Math.floor(x)-Math.floor(y))&3)<2
    const thread=Math.sin(Math.PI*((raised?x:y)%1))
    h[j*n+i]=thread**.53+.145*r()
  }
  const get=(x,y)=>h[(x&255)+(y&255)*n]
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){
    const i=4*(x+y*n)
    data[i]=128+94*(get(x-1,y)-get(x+1,y))
    data[i+1]=128+94*(get(x,y-1)-get(x,y+1))
    data[i+2]=255*get(x,y)*.84;data[i+3]=255
  }
  const map=new T.DataTexture(data,n,n)
  map.wrapS=map.wrapT=T.RepeatWrapping
  map.minFilter=T.LinearMipMapLinearFilter;map.magFilter=T.LinearFilter
  map.generateMipmaps=map.needsUpdate=true
  return map
}
const cloth=twill(),detail=new WeakMap(),variants=new WeakMap()
function surface(original,face,fabric){
  const m=face?new T.MeshSSSNodeMaterial():fabric?new T.MeshPhysicalNodeMaterial():new T.MeshStandardNodeMaterial()
  m.map=original.map;m.color.copy(original.color);m.side=original.side
  if(m.map)m.map.anisotropy=4
  if(original.transparent){
    m.side=T.DoubleSide;m.alphaTest=.085;m.transparent=true;m.depthWrite=false
  }
  const rough=original.roughnessMap?texture(original.roughnessMap).g:float(.62)
  const fine=grain(uv().mul(face?2.6:4.1))
  const relief=texture(cloth,uv().mul(vec2(61,75)))
  if(original.normalMap){
    const base=texture(original.normalMap).rgb
    const micro=face?fine.rg.sub(.5).mul(.082):relief.rg.sub(.5).mul(.31)
    const scale=original.normalScale
    m.normalNode=normalMap(vec3(base.xy.add(micro),base.z),vec2(scale.x,scale.y))
  }
  if(face){
    // Warm forward scattering on skin, suppressed over the pupils, brows
    // and dark hair. The authored gloss map still defines the T-zone.
    const albedo=texture(original.map).rgb
    const skin=smoothstep(.013,.107,albedo.r).mul(smoothstep(-.018,.056,albedo.r.sub(albedo.b)))
    m.colorNode=albedo.mul(fine.a.mul(.211).add(.915))
    m.thicknessColorNode=albedo.mul(vec3(.81,.285,.142),skin)
    m.thicknessScaleNode=float(1.45)
    m.thicknessDistortionNode=float(.34)
    m.thicknessPowerNode=float(3.6)
    m.thicknessAttenuationNode=float(.13)
    m.specularIntensityNode=skin.mul(.38).add(.31)
    m.roughnessNode=rough.mul(.31).add(.298,fine.b.mul(.074)).clamp(.32,.72)
  }else if(fabric){
    const cotton=/m112|f110/.test(original.name)
    const rain=smoothstep(.17,.93,normalWorld.y).mul(grain(uv().mul(2.6)).a)
    const drops=smoothstep(.704,.954,fine.r).mul(smoothstep(.41,.74,fine.a))
    const wet=rain.mul(cotton?.14:.54).add(drops.mul(cotton?.13:.44))
    m.colorNode=texture(m.map).rgb.mul(relief.b.mul(.16).add(.88),wet.mul(-.44).add(1),cotton?.79:.91)
    m.roughnessNode=rough.mul(.29).add(cotton?.57:.394).sub(wet.mul(.39)).clamp(.32,.91)
    m.specularIntensityNode=wet.mul(.55).add(cotton?.21:.48)
    m.sheenNode=mix(vec3(.018,.018,.022),diffuseColor.rgb.mul(.24),float(.58))
    m.sheenRoughnessNode=float(.81)
  }else m.roughnessNode=rough.mul(.38).add(.38)
  const underAwning=smoothstep(4.28,5.49,positionWorld.x.negate())
  m.emissiveNode=irradiance().rgb.mul(diffuseColor.rgb,underAwning.mul(-.41).add(.79))
  return m
}

export function wardrobe(avatar){
  for(const part of avatar.skinnedMeshes){
    const original=part.material,base=part.geometry
    const face=original.name.includes('head'),fabric=original.name.includes('body')
    part.material=surface(original,face,fabric)
    const blink=Object.entries(part.morphTargetDictionary??{}).filter(([name])=>name.includes('EyeBlink'))
      .map(([,idx])=>base.morphAttributes.position?.[idx]).filter(Boolean)
    base.morphAttributes=blink.length?{position:blink}:{}
    part.morphTargetInfluences=undefined;part.morphTargetDictionary=undefined
    if(blink.length)part.updateMorphTargets()
    if(face||fabric)detail.set(base,{levels:[base],face})
    part.frustumCulled=false
  }
}

export function dressActor(actor,t,camera){
  const {avatar,obj,phase}=actor
  const distance=camera?Math.hypot(obj.position.x-camera.x,obj.position.z-camera.z):Infinity
  const interval=3.27+phase%1.83
  const blink=1-T.MathUtils.smoothstep(Math.abs((t+phase*5)%interval-.44),.015,.107)
  for(const mesh of avatar.skinnedMeshes){
    const data=detail.get(mesh.geometry)
    if(!data)continue
    const {levels,face}=data
    const lod=distance<(face?2.24:1.38)?2:distance<5.7?1:0
    while(levels.length<=lod){
      const next=subdivide(levels.at(-1))
      levels.push(next)
    }
    // Keep each render object's vertex layout and morph texture fixed.
    // The GLBs and subdivided levels use different attribute formats.
    let parts=variants.get(mesh)
    if(!parts){parts=[mesh];variants.set(mesh,parts)}
    if(!parts[lod]){
      const part=mesh.clone(false)
      part.geometry=levels[lod]
      part.name=mesh.name+'_detail_'+lod
      mesh.parent.add(part)
      parts[lod]=part
    }
    for(const part of parts)if(part)part.visible=part===parts[lod]
    parts[lod].morphTargetInfluences?.fill(blink)
  }
}
