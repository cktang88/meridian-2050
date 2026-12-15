// Car-local triplanar slope mapping. A hood vertex and a bumper vertex
// occupying the same point sample the same field despite different UV charts.
import * as T from 'three/webgpu'
import { normalLocal, positionLocal, vec3, texture, transformNormalToView } from 'three/tsl'
import { rng } from './world.js'

// Periodic film height at two length scales. Differentiate before mipmapping
// so grazing highlights converge toward the smooth mean at street distances.
function peelTexture() {
  const n = 256,
    random = rng(29371)
  const height = new Float32Array(n * n)
  const address = (x, y) => (x & (n - 1)) + n * (y & (n - 1))
  for (const [stride, strength] of [
    [2, 0.41],
    [8, 0.94],
  ]) {
    const field = Float32Array.from(height, () => random() - 0.5)
    const s = (t) => t * t * (3 - 2 * t)
    for (let y = 0; y < n; y++)
      for (let x = 0; x < n; x++) {
        const a = x - (x % stride),
          b = y - (y % stride)
        const u = s((x - a) / stride),
          v = s((y - b) / stride)
        const row = (j) => field[address(a, j)] * (1 - u) + field[address(a + stride, j)] * u
        height[address(x, y)] += strength * (row(b) * (1 - v) + row(b + stride) * v)
      }
  }
  const data = new Uint8Array(n * n * 4)
  const pack = (x) => Math.round(127.5 * (1 + Math.max(-1, Math.min(1, x))))
  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++) {
      const i = 4 * address(x, y)
      const dx = height[address(x - 1, y)] - height[address(x + 1, y)]
      const dy = height[address(x, y - 1)] - height[address(x, y + 1)]
      data[i] = pack(dx * 1.65)
      data[i + 1] = pack(dy * 1.65)
      data[i + 3] = 255
    }
  const t = new T.DataTexture(data, n, n)
  t.wrapS = t.wrapT = T.RepeatWrapping
  t.generateMipmaps = true
  t.minFilter = T.LinearMipmapLinearFilter
  t.magFilter = T.LinearFilter
  t.anisotropy = 4
  t.needsUpdate = true
  return t
}
const peel = peelTexture()

export function paintNormals(material) {
  const n = normalLocal.normalize()
  const q = positionLocal.mul(1 / 0.172)
  const squared = n.mul(n)
  const w = squared.mul(squared)
  const weights = w.div(w.x.add(w.y).add(w.z).max(0.0001))
  const sample = (p) => texture(peel, p).rg.mul(2).sub(1)
  const a = sample(q.yz).mul(weights.x)
  const b = sample(q.zx).mul(weights.y)
  const c = sample(q.xy).mul(weights.z)
  const slope = vec3(b.y.add(c.x), c.y.add(a.x), a.y.add(b.x))
  // Reproject the blended gradient onto the tangent plane. This avoids
  // flipping the grain on the far side of the vehicle or at a folded edge.
  const tangent = slope.sub(n.mul(n.dot(slope)))
  const normalAt = (scale) => transformNormalToView(n.add(tangent.mul(scale))).normalize()
  material.normalNode = normalAt(0.0062)
  material.clearcoatNormalNode = normalAt(0.0135)
}
