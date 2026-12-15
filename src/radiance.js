import * as T from 'three/webgpu'
import {texture3D,vec3,positionWorld,normalWorld,smoothstep,mix,vec4} from 'three/tsl'

const volume=new T.Data3DTexture(null,72,32,96)
volume.magFilter=volume.minFilter=T.LinearFilter
volume.format=T.RGBAFormat
export async function loadRadiance(){
  const response=await fetch(window.meridianAssets?.['./light.bin']??'./light.bin')
  if(!response.ok)throw Error('Lighting volume unavailable')
  const unpack=new Response(response.body.pipeThrough(new DecompressionStream('gzip')))
  const data=new Uint8Array(await unpack.arrayBuffer())
  if(data.length!==72*32*96*4)throw Error('Invalid lighting volume')
  volume.image.data=data
  volume.needsUpdate=true
}

// Normal bias keeps samples on the visible side of thin surfaces. Alpha
// stores mean unoccluded distance within 83 cm of the probe.
export function irradiance(p=positionWorld.add(normalWorld.mul(.194))){
  const uvw=p.add(vec3(12,0,20)).div(vec3(24,32/3,32))
  const probe=texture3D(volume,uvw)
  const bounds=smoothstep(.43,.51,uvw.sub(.5).abs()).oneMinus()
  return mix(vec4(.056,.082,.119,1),vec4(probe.rgb.mul(1.7).pow(2),probe.a),bounds.x.mul(bounds.y,bounds.z))
}
