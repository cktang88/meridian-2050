import {test} from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three/webgpu'
import {readFileSync} from 'node:fs'
import {cast} from '../src/cast.js'
import {subdivide} from '../src/tessellate.js'
import {finishMap} from '../src/finishes.js'

test('Normal maps contain two varying axes, roughness and albedo in linear space',()=>{
  for(const name of ['brush','cast','paint','oak','glass','glaze','rind','weave']){
    const tex=finishMap(name),data=tex.image.data
    assert.equal(tex.colorSpace,T.NoColorSpace)
    assert(tex.generateMipmaps&&tex.anisotropy>=4)
    for(let c=0;c<4;c++){
      let min=255,max=0
      for(let i=c;i<data.length;i+=4){min=Math.min(min,data[i]);max=Math.max(max,data[i])}
      assert(max-min>=12,name+' channel '+c)
    }
  }
})
test('Every cast member has authored head and garment UVs, normal and base maps',()=>{
  for(const name of cast){
    const file=readFileSync('public/people/'+name+'.glb')
    const gltf=JSON.parse(file.subarray(20,20+file.readUInt32LE(12)))
    const parts=new Set()
    for(const mesh of gltf.meshes)for(const p of mesh.primitives){
      const mat=gltf.materials[p.material],part=mat.name.split('_').at(-1)
      if(!['body','head'].includes(part))continue
      parts.add(part)
      for(const a of ['TEXCOORD_0','NORMAL','JOINTS_0','WEIGHTS_0']){
        assert.equal(gltf.accessors[p.attributes[a]].count,gltf.accessors[p.attributes.POSITION].count)
      }
      assert(mat.normalTexture&&mat.pbrMetallicRoughness.baseColorTexture,name+' '+part)
    }
    assert.equal(parts.size,2,name)
  }
})
test('Subdividing a shared edge keeps a continuous UV chart, blink displacement and joint IDs',()=>{
  const source=new T.PlaneGeometry(1,1)
  source.setAttribute('skinIndex',new T.Uint16BufferAttribute([1,0,0,0,2,5,0,0,5,2,0,0,4,0,0,0],4))
  source.setAttribute('skinWeight',new T.Float32BufferAttribute([1,0,0,0,.75,.25,0,0,.5,.5,0,0,1,0,0,0],4))
  source.morphTargetsRelative=true
  source.morphAttributes.position=[new T.Float32BufferAttribute([0,0,0,0,1,0,0,.5,0,0,0,0],3)]
  const mid=subdivide(source),high=subdivide(mid)
  assert.equal(high.index.count,16*source.index.count)
  assert.equal(mid.attributes.position.count,9)
  const {uv,skinIndex,skinWeight}=mid.attributes
  const i=Array.from({length:9},(_,k)=>k).find(k=>uv.getX(k)===.5&&uv.getY(k)===.5)
  assert.equal(skinIndex.getX(i),2)
  assert.equal(skinWeight.getX(i),.625)
  assert.equal(mid.morphAttributes.position[0].getY(i),.75)
  assert(high.morphTargetsRelative)
  const weights=high.attributes.skinWeight
  for(let k=0;k<weights.count;k++)assert(Math.abs(new T.Vector4().fromBufferAttribute(weights,k).dot(new T.Vector4(1,1,1,1))-1)<.00001)
})

test('The photographic lens presets preserve the full-frame vertical gate',async()=>{
  const {toFov,toMillimetres,focalLengths}=await import('../src/camera.js')
  for(const mm of [18.4,...focalLengths])assert(Math.abs(mm-toMillimetres(toFov(mm)))<1e-6)
  assert(Math.abs(toFov(18.4)-66)<.1)
})
