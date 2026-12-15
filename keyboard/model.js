// Export the same meshes as the live viewer, with portable physical materials
// in place of the viewer's studio shaders. No lighting is baked into the GLB.
import * as T from 'three'
import { GLTFExporter } from 'three/addons/exporters/GLTFExporter.js'
import { createCaps, colors } from './caps.js'
import { keys, center, pitch } from './layout.js'
import { shell } from './shell.js'

export async function model() {
  const group = new T.Group()
  group.name='MOJO68'
  const desk={value:0}
  const caps=await createCaps(group,desk)
  shell(group,desk)
  const marks=caps[0].material.uniforms.printMap.value.image
  const atlas=document.createElement('canvas')
  atlas.width=marks.width
  atlas.height=marks.height
  const ctx=atlas.getContext('2d')
  const tile=atlas.width/16
  for(const k of keys){
    ctx.fillStyle='#'+colors[k.color].toString(16).padStart(6,'0')
    ctx.fillRect(Math.round(k.uv[0]*atlas.width-tile*k.units/2),k.row*tile,tile*k.units,tile)
  }
  ctx.drawImage(marks,0,0)
  const map=new T.CanvasTexture(atlas)
  map.colorSpace=T.SRGBColorSpace
  const plastic=new T.MeshStandardMaterial({name:'Printed ABS',map,roughness:.46})
  const molding=new T.MeshPhysicalMaterial({
    name:'Smoke',color:0xafc5ba,roughness:.13,ior:1.52,transmission:.77,
    thickness:.005,clearcoat:.41,attenuationColor:0x94b7ab,attenuationDistance:.024,
  })
  const cover=molding.clone()
  cover.name='Top shell'
  cover.transmission=.89
  const plate=new T.MeshStandardMaterial({color:0x242622,roughness:.68})
  const scale=.01905/pitch
  group.traverse(m=>{
    if(!m.isMesh)return
    m.geometry.deleteAttribute('surface')
    if(m.userData.role==='key')m.material=plastic
    else if(m.material.name==='Smoke')m.material=molding
    else if(m.material.name==='Tinted cover')m.material=cover
    else if(m.material.isShaderMaterial)m.material=plate
    if(!m.material.map)m.geometry.deleteAttribute('uv')
    // Keep each cap's origin beneath its center for independent key travel.
    m.geometry.scale(scale,scale,scale)
    m.position.multiplyScalar(scale)
  })
  for(const obj of group.children) {
    if(obj.isGroup)obj.position.multiplyScalar(scale)
    obj.position.x-=center*scale
    obj.position.z-=350*scale
  }
  return new GLTFExporter().parseAsync(group,{binary:true})
}
