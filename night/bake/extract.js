import * as T from 'three/webgpu'
import { scene, bulbs } from '../world.js'
import { measure } from '../survey.js'
import { houses } from '../houses.js'
import { sky, utilities, lights } from '../lighting.js'
import { plants } from '../plants.js'
import { cars, fleet } from '../cars.js'
import { ground } from '../ground.js'

await measure()
sky()
houses()
utilities()
plants()
const old = scene.children.length
cars()
const vehicles = scene.children.slice(old)
ground()
scene.updateMatrixWorld(true)
const objects = [],
  raw = []
const g = document.createElement('canvas').getContext('2d', { willReadFrequently: true })
g.canvas.width = g.canvas.height = 16
scene.traverse((o) => {
  if (!o.isMesh || o.renderOrder === 1) return
  const m = o.material
  const c = m.color.clone()
  if (m.map?.image instanceof HTMLCanvasElement) {
    g.drawImage(m.map.image, 0, 0, 16, 16)
    const pix = g.getImageData(0, 0, 16, 16).data
    const channels = [0, 1, 2].map((i) => {
      let v = 0
      for (; i < pix.length; i += 4) v += (pix[i] / 255) ** 2.2
      return v / 256
    })
    c.multiply(new T.Color(...channels))
  }
  if (m.userData.scale === 6.8) c.setRGB(0.107, 0.102, 0.096)
  if (m.userData.scale === 4) c.setRGB(0.134, 0.093, 0.04)
  if (m.userData.scale === 3) c.setRGB(0.197, 0.18, 0.139)
  if (m.bumpMap && m.isNodeMaterial && !m.userData.scale) c.setRGB(0.107, 0.065, 0.033)
  const emit = m.isMeshBasicMaterial
    ? c.clone()
    : m.emissive?.clone().multiplyScalar(m.emissiveIntensity) || new T.Color(0)
  const p = o.geometry.attributes.position
  const index = o.geometry.index
  const rgb = o.geometry.attributes.color
  let parent = o
  while (parent.parent !== scene) parent = parent.parent
  const vehicle = vehicles.indexOf(parent)
  objects.push({
    n: p.count,
    indices: index?.count || 0,
    colors: !!rgb,
    c: c.toArray(),
    e: emit.toArray(),
    vehicle,
  })
  raw.push(p.clone().applyMatrix4(o.matrixWorld).array)
  if (index) raw.push(new Uint32Array(index.array))
  if (rgb) raw.push(new Float32Array(rgb.array))
})
const lamps = []
for (const [x, y, z] of lights)
  lamps.push([x, y - 0.16, z, Math.abs(z + 11.45) < 1 ? 598 : 245, 1, 0.796, 0.56, 28])
for (const [x, y, z] of bulbs) lamps.push([x - Math.sign(x) * 0.23, y, z, 5.5, 1, 0.33, 0.075, 6.5])
for (const o of scene.children)
  if (o.isPointLight && o.intensity !== 5.5)
    lamps.push([...o.position.toArray(), o.intensity, ...o.color.toArray(), o.distance])
const head = JSON.stringify({
  objects,
  lamps,
  centers: fleet.slice(0, 2).map(([x, y, z]) => [x, y + 1.12, z]),
})
const data = new Blob([head, '\n', ...raw])
console.log(objects.length, 'meshes', data.size, 'bytes')
const a = document.createElement('a')
a.href = URL.createObjectURL(data)
a.download = 'street.bin'
a.click()
