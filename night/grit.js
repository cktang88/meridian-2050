import { BufferGeometry, Float32BufferAttribute, MeshStandardMaterial } from 'three/webgpu'
import { mesh, rng } from './world.js'
import { vergeOffset, westOffset } from './terrain.js'

// Irregular chips accumulate at the edge of the road and on the shoulders of
// the repaired joints. The bases are slightly buried, with darker lower faces.
export function grit(fractures) {
  const rand = rng(59116)
  const p = [],
    uv = [],
    rgb = []
  function chip(x, z, r) {
    const theta = rand() * Math.PI * 2
    const width = r * (0.36 + rand() * 0.57),
      height = r * (0.26 + rand() * 0.62)
    const dry = rand(),
      value = 0.023 + dry ** 2 * 0.31
    const u = Math.cos(theta),
      v = Math.sin(theta)
    const top = [x + 0.25 * u * r, height, z + 0.25 * v * r]
    const rim = Array.from({ length: 5 }, (_, i) => {
      const a = i * Math.PI * 0.4 + rand() * 0.23
      const s = r * Math.cos(a) * (0.77 + 0.4 * rand()),
        t = width * Math.sin(a)
      return [x + s * u - t * v, -0.00035, z + s * v + t * u]
    })
    for (let i = 0; i < 5; i++) {
      const tint = value * (0.8 + rand() * 0.33)
      for (const point of [top, rim[(i + 1) % 5], rim[i]]) {
        p.push(...point)
        uv.push(point[0] / 0.064, point[2] / 0.064)
        const albedo = point === top ? tint : tint * 0.43
        rgb.push(albedo, albedo * (0.66 + dry * 0.23), albedo * (0.44 + dry * 0.31))
      }
    }
  }
  for (let k = 0; k < 610; k++) {
    const z = rand() * 67 - 46
    const sign = rand() < 0.58 ? 1 : -1
    if (sign < 0 && Math.abs(z + 27) < 5) continue
    const inset = sign > 0 ? vergeOffset(z) : westOffset(z)
    const x = sign * (4.098 - inset - 0.018 - 0.43 * rand() ** 3)
    const count = 2 + Math.round(rand() * 10)
    for (let i = 0; i < count; i++)
      chip(x + (0.5 - rand()) * 0.086, z + (0.5 - rand()) * 0.34, 0.003 + 0.013 * rand() ** 3)
  }
  for (let k = 0; k < fractures.length; k += 18) {
    const x = fractures[k],
      z = fractures[k + 2]
    if (z < -45 || z > 21 || Math.abs(x) > 3.6 || rand() > 0.38) continue
    chip(x + (0.5 - rand()) * 0.075, z + (0.5 - rand()) * 0.052, 0.003 + 0.008 * rand())
  }
  const g = new BufferGeometry()
  g.setAttribute('position', new Float32BufferAttribute(p, 3))
  g.setAttribute('uv', new Float32BufferAttribute(uv, 2))
  g.setAttribute('color', new Float32BufferAttribute(rgb, 3))
  g.computeVertexNormals()
  const m = new MeshStandardMaterial({ vertexColors: true, roughness: 0.91 })
  const gravel = mesh(g, m, 0, 0, 0)
  gravel.name = 'Loose aggregate'
  gravel.castShadow = false
}
