import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'

export function part(parent, name, shape, material, x, y, z) {
  const m = new T.Mesh(shape, material)
  m.name = name
  m.position.set(x,y,z)
  parent.add(m)
  return m
}
export function block(parent, name, material, x,y,z, w,h,d, fillet=0) {
  return part(parent, name, fillet ? new RoundedBoxGeometry(w,h,d,3,fillet) :
    new T.BoxGeometry(w,h,d), material, x,y,z)
}
export function pin(parent,name,material,x,y,z,r,h) {
  return part(parent,name,new T.CylinderGeometry(r,r,h,48),material,x,y,z)
}

// Loft a sequence of horizontal rounded rectangles. Profile order goes up
// the outside, across the shoulder and then down the inside for hollow parts.
// Add samples to the straight runs to capture curvature on the long caps.
export function loft(profile, {closed=false, steps=12, run=1, vertex}={}) {
  const positions=[], indices=[], uv=[], data=[]
  for (const {w,d,r,y,offset=0,...section} of profile) {
    function add(x,z,nx,nz) {
      let h = y
      if (vertex) h += vertex({x,z:z+offset,nx,nz,section,uv,data})
      positions.push(x,h,z+offset)
    }
    for(let j=0;j<4;j++) {
      const cx = (j===0||j===3?1:-1)*(w*.5-r)
      const cz = (j<2?1:-1)*(d*.5-r)
      for(let k=0;k<=steps;k++) {
        const angle=(j+k/steps)*Math.PI*.5
        const nx=Math.cos(angle), nz=Math.sin(angle)
        add(cx+r*nx,cz+r*nz,nx,nz)
      }
      for(let k=1;k<run;k++) {
        const t=1-2*k/run
        if(j%2) add(Math.sign(cx)*w/2,cz*t,Math.sign(cx),0)
        else add(cx*t,Math.sign(cz)*d/2,0,Math.sign(cz))
      }
    }
  }
  const n=4*(steps+run), count=profile.length
  for(let i=0;i<(closed?count:count-1);i++) {
    for(let j=0;j<n;j++) {
      const a=i*n+j, b=i*n+(j+1)%n, c=(i+1)%count*n+j, e=(i+1)%count*n+(j+1)%n
      indices.push(a,c,b,b,c,e)
    }
  }
  if(!closed) {
    const end=(count-1)*n
    for(let j=1;j<n-1;j++) indices.push(0,j,j+1,end,end+j+1,end+j)
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(positions,3))
  if(uv.length) g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  if(data.length) g.setAttribute('surface',new T.Float32BufferAttribute(data,3))
  g.setIndex(indices)
  g.computeVertexNormals()
  return g
}

export function slab(w,d,h,r,b) {
  const profile = []
  for(const s of [-1,1]) for(let i=0;i<=6;i++) {
    const a = (s<0?6-i:i)*Math.PI/12
    const e = b*(1-Math.cos(a))
    profile.push({w:w-2*e,d:d-2*e,r:r-e, y:s*(h/2-b+b*Math.sin(a))})
  }
  return loft(profile,{steps:20})
}
