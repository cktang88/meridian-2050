// Each local HDR probe contains the other cars and excludes its own body.
import * as T from 'three/webgpu'
import { texture, positionWorld, vec2, vec3, smoothstep, mix } from 'three/tsl'
import grade from './bake/grade.png?inline'
import trunk from './bake/probe0.png?inline'
import driveway from './bake/probe1.png?inline'

async function decode(src) {
  const image = new Image()
  image.src = src
  await image.decode()
  const canvas = document.createElement('canvas')
  const w = (canvas.width = image.width),
    h = (canvas.height = image.height)
  const g = canvas.getContext('2d')
  g.drawImage(image, 0, 0)
  const pixels = g.getImageData(0, 0, w, h).data
  const values = Float32Array.from(pixels, (x, i) => (i % 4 === 3 ? 1 : (2 ** (x * (13 / 255)) - 1) / 64))
  // The analytical lamps already provide direct specular light. Limit the
  // peak at the bulb to avoid integrating that contribution a second time.
  for (let j = 0; j < values.length; j += 4) {
    const scale = Math.max(1, values[j] / 4)
    for (let c = 0; c < 3; c++) values[j + c] /= scale
  }
  const map = new T.DataTexture(values, w, h, T.RGBAFormat, T.FloatType)
  map.mapping = T.EquirectangularReflectionMapping
  map.needsUpdate = true
  return map
}
export const readProbes = () => Promise.all([trunk, driveway].map(decode))
export function reflectionsAtCars(vehicles, maps) {
  for (const [i, probe] of maps.entries()) {
    const scoped = new Map()
    vehicles[i].traverse((o) => {
      const m = o.material
      if (!o.isMesh || !(m.isMeshPhysicalNodeMaterial || m.metalness > 0.5)) return
      // Trim is shared across the fleet. A scoped copy keeps its surroundings local.
      if (!scoped.has(m)) {
        const material = m.isNodeMaterial ? m : m.clone()
        material.envMap = probe
        material.envMapIntensity = m.transparent ? 0.86 : m.metalness > 0.75 ? 0.46 : 0.31
        scoped.set(m, material)
      }
      o.material = scoped.get(m)
    })
  }
}

// The field is sampled in metres. R stores cosine-weighted visibility,
// G and B store the square roots of bounced green and red-blue energy.
export async function groundLight() {
  const chart = await new T.TextureLoader().loadAsync(grade)
  chart.flipY = false
  chart.colorSpace = T.NoColorSpace
  const q = positionWorld.xz.add(vec2(16, 85)).div(vec2(32, 115.2))
  const w = smoothstep(0, 0.035, q.x.min(q.x.oneMinus()).min(q.y).min(q.y.oneMinus()))
  const sample = texture(chart, q)
  const contact = mix(1, sample.r.mul(0.79).add(0.21), w)
  const green = sample.g.mul(sample.g)
  const heat = sample.b.mul(sample.b)
  const spill = vec3(green.add(heat.mul(0.74)), green, green.sub(heat.mul(0.26)).max(0))
  return { contact, diffuse: spill.mul(w).mul(contact) }
}
