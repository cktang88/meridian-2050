import * as T from 'three/webgpu'
import {uv,normalMap,texture,vec2,vec3} from 'three/tsl'

// Linear material data. RG stores signed tangent normal X/Y remapped to
// [0,1], B perceptual roughness, A relative reflectance. Wrap the height
// derivatives as well as the height field to avoid a line at each tile.
const parameters={
  cast:[.72,.49],oak:[.44,.41],brush:[.31,.22],glaze:[.32,.12],
  rind:[.49,.44],weave:[.64,.39],paint:[.43,.32],glass:[.14,.18]
}
const cache=new Map()
export function finishMap(kind){
  if(cache.has(kind))return cache.get(kind)
  const [roughness,strength]=parameters[kind]
  const n=256,mask=n-1,height=new Float32Array(n*n),packed=new Uint8Array(n*n*4)
  let seed=9517+Object.keys(parameters).indexOf(kind)
  const r=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
  const idx=(x,y)=>(y&mask)*n+(x&mask)
  const lattice=Float32Array.from(height,()=>r()-.5)
  function noise(x,y,f,g=f){
    x*=f/n;y*=g/n
    const i=Math.floor(x),j=Math.floor(y)
    const get=(dx,dy)=>lattice[idx((i+dx)&(f-1),(j+dy)&(g-1))]
    let a=x-i,b=y-j
    a=a*a*(3-2*a);b=b*b*(3-2*b)
    return (1-a)*(get(0,0)*(1-b)+get(0,1)*b)+a*(get(1,0)*(1-b)+get(1,1)*b)
  }
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){
    const k=idx(x,y),s=lattice[k],h=noise(x,y,8),pit=noise(x,y,64),fine=noise(x,y,128)
    let v
    switch(kind){
      case 'oak': {
        const t=y+21*noise(x,y,4,8)+6*noise(x,y,8,16)
        v=.36*Math.sin(t*Math.PI/4)+noise(x,t,8,128)+.72*noise(x,t,16,64)+s*.23
        break
      }
      case 'brush': v=1.25*noise(x,y,4,256)+.43*noise(x,y,16,128)+.31*s;break
      case 'weave': v=.54*Math.cos((Math.floor(x/4)+Math.floor(y/4))%2?x*Math.PI/2:y*Math.PI/2)+s*.28;break
      case 'cast': v=h+.84*pit+fine*.6+s*.57-(pit<-.31?.62:0);break
      case 'rind': v=pit+fine*.42+s*.38-(fine<-.32?.55:0);break
      case 'paint': v=h*.44+fine*.71+s*.37-(s>.47&&pit<-.19?.66:0);break
      case 'glass': v=Math.max(0,pit-.22)*5+noise(x,y,64,4)*.37;break
      case 'glaze': v=.55*h+fine*.71+s*.24;break
    }
    height[k]=v
    packed[k*4+2]=255*T.MathUtils.clamp(roughness+h*.174-v*.127,.09,.96)
    packed[k*4+3]=255*T.MathUtils.clamp(.72+v*(kind==='oak'?.375:.219)+h*.17,.18,.999)
  }
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){
    const u=strength*(height[idx(x-1,y)]-height[idx(x+1,y)])
    const v=strength*(height[idx(x,y-1)]-height[idx(x,y+1)])
    const scale=127/Math.hypot(1,u,v),i=4*idx(x,y)
    packed[i]=Math.round(128+u*scale);packed[i+1]=Math.round(128+v*scale)
  }
  const t=new T.DataTexture(packed,n,n)
  t.name='Surface / '+kind
  t.wrapS=t.wrapT=T.RepeatWrapping
  t.magFilter=T.LinearFilter;t.minFilter=T.LinearMipmapLinearFilter
  t.anisotropy=4;t.generateMipmaps=true;t.needsUpdate=true
  cache.set(kind,t)
  return t
}

export function unpackNormal(p,scale=1,edge=vec2(0)){
  const slope=p.rg.mul(2).sub(1).mul(scale).add(edge)
  const z=slope.dot(slope).oneMinus().max(.09).sqrt()
  return normalMap(vec3(slope,z).mul(.5).add(.5))
}

export function mapped(kind,options={},tiles=[1,1],strength=1){
  const m=new T.MeshStandardNodeMaterial(options)
  const p=texture(finishMap(kind),uv().mul(vec2(...tiles)))
  m.normalNode=unpackNormal(p,strength)
  m.roughnessNode=p.b.add((options.roughness??parameters[kind][0])-parameters[kind][0]).clamp(.1,.94)
  m.aoNode=p.a.mul(.59).add(.51)
  m.userData.finish=kind
  return m
}
