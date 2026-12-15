import {BufferGeometry,Float32BufferAttribute,Uint16BufferAttribute} from 'three/webgpu'

// Sample each shared edge once. The midpoint of a cubic Hermite arc uses
// the original tangent planes. Keep open garment edges and UV seams linear.
export function subdivide(source){
  const {position,normal,uv,skinIndex,skinWeight}=source.attributes
  const n=position.count,indices=source.index.array
  const edges=new Map()
  const key=(a,b)=>a<b?a*n+b:b*n+a
  for(let i=0;i<indices.length;i+=3){
    for(let j=0;j<3;j++){
      const k=key(indices[i+j],indices[i+(j+1)%3])
      edges.set(k,edges.has(k)?-2:-1)
    }
  }
  const count=n+edges.size
  function expand(attr,Type=Float32BufferAttribute){
    const out=new Type(count*attr.itemSize,attr.itemSize)
    for(let i=0;i<n;i++)for(let j=0;j<attr.itemSize;j++)out.setComponent(i,j,attr.getComponent(i,j))
    return out
  }
  const p=expand(position),nor=expand(normal),st=expand(uv),joint=expand(skinIndex,Uint16BufferAttribute),weight=expand(skinWeight)
  const shapes=(source.morphAttributes.position??[]).map(a=>expand(a))
  const ids=new Uint16Array(8),weights=new Float32Array(8)
  let next=n
  function midpoint(a,b){
    const k=key(a,b),edge=edges.get(k)
    if(edge>=0)return edge
    const i=next++
    edges.set(k,i)
    const dx=p.getX(b)-p.getX(a),dy=p.getY(b)-p.getY(a),dz=p.getZ(b)-p.getZ(a)
    const ax=nor.getX(a),ay=nor.getY(a),az=nor.getZ(a),bx=nor.getX(b),by=nor.getY(b),bz=nor.getZ(b)
    const dot=ax*bx+ay*by+az*bz
    const curve=edge===-2?.115*Math.min(1,Math.max(0,(dot-.32)*2.4)):0
    const ta=(dx*ax+dy*ay+dz*az)*curve,tb=(dx*bx+dy*by+dz*bz)*curve
    p.setXYZ(i,p.getX(a)+dx*.5+bx*tb-ax*ta,p.getY(a)+dy*.5+by*tb-ay*ta,p.getZ(a)+dz*.5+bz*tb-az*ta)
    const len=Math.hypot(ax+bx,ay+by,az+bz)||1
    nor.setXYZ(i,(ax+bx)/len,(ay+by)/len,(az+bz)/len)
    st.setXY(i,(st.getX(a)+st.getX(b))*.5,(st.getY(a)+st.getY(b))*.5)
    for(const morph of shapes)morph.setXYZ(i,(morph.getX(a)+morph.getX(b))*.5,(morph.getY(a)+morph.getY(b))*.5,(morph.getZ(a)+morph.getZ(b))*.5)
    // Endpoints may list completely different bones. Combine by joint ID
    // before selecting and normalizing the four strongest influences.
    let size=0,total=0
    for(let j=0;j<8;j++){
      const t=j<4?a:b,f=j%4,w=weight.getComponent(t,f)
      if(!w)continue
      const id=joint.getComponent(t,f)
      let slot=0
      while(slot<size&&ids[slot]!==id)slot++
      if(slot===size){ids[size]=id;weights[size++]=0}
      weights[slot]+=w
    }
    for(let j=0;j<Math.min(4,size);j++){
      let best=0
      for(let s=1;s<size;s++)if(weights[s]>weights[best])best=s
      joint.setComponent(i,j,ids[best])
      weight.setComponent(i,j,weights[best])
      total+=weights[best];weights[best]=0
    }
    for(let j=0;j<4;j++)weight.setComponent(i,j,weight.getComponent(i,j)/(total||1))
    return i
  }
  const faces=new Array(indices.length*4)
  for(let j=0;j<indices.length;j+=3){
    const a=indices[j],b=indices[j+1],c=indices[j+2],ab=midpoint(a,b),bc=midpoint(b,c),ca=midpoint(c,a)
    let t=4*j
    for(const v of [a,ab,ca,ab,b,bc,ca,bc,c,ab,bc,ca])faces[t++]=v
  }
  const g=new BufferGeometry()
  for(const [name,attr] of Object.entries({position:p,normal:nor,uv:st,skinIndex:joint,skinWeight:weight}))g.setAttribute(name,attr)
  if(shapes.length){
    g.morphAttributes.position=shapes
    g.morphTargetsRelative=source.morphTargetsRelative
  }
  g.setIndex(faces)
  return g
}
