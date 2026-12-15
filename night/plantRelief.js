// All fields are linear. The fourth channel carries thickness or fiber
// contrast, sharing a single filtered lookup with the relief normals.
import * as T from 'three/webgpu'
import { rng } from './world.js'

function field(data, w, h, wrap = false) {
  const map = new T.DataTexture(data, w, h)
  if (wrap) map.wrapS = map.wrapT = T.RepeatWrapping
  map.minFilter = T.LinearMipmapLinearFilter
  map.magFilter = T.LinearFilter
  map.generateMipmaps = true
  map.anisotropy = 4
  map.needsUpdate = true
  return map
}

// Metric central differences in the surface's tangent frame. Wrap both
// axes of the bark tile, but keep the plant atlas islands separate.
function slopes(height, aux, w, h, pitchU, pitchV, wrap = false) {
  const data = new Uint8Array(w * h * 4)
  for (let y = 0; y < h; y++) {
    const lo = (y === 0 ? (wrap ? h - 1 : 0) : y - 1) * w
    const hi = (y === h - 1 ? (wrap ? 0 : h - 1) : y + 1) * w
    for (let x = 0; x < w; x++) {
      const i = y * w + x
      const l = x === 0 ? i + (wrap ? w - 1 : 0) : i - 1
      const r = x === w - 1 ? i - (wrap ? w - 1 : 0) : i + 1
      const a = (height[l] - height[r]) / (2 * pitchU)
      const b = (height[x + lo] - height[x + hi]) / (2 * pitchV)
      const s = 127 / Math.sqrt(1 + a * a + b * b)
      data[4 * i] = Math.round(128 + a * s)
      data[4 * i + 1] = Math.round(128 + b * s)
      data[4 * i + 2] = Math.round(128 + s)
      data[4 * i + 3] = aux[i]
    }
  }
  return field(data, w, h, wrap)
}

export function barkMaps() {
  const n = 512,
    count = n * n,
    rand = rng(114)
  const value = new Float32Array(count)
  const height = new Float32Array(count)
  const grain = new Uint8Array(count * 4)
  const rough = new Uint8Array(count)
  // Long ridges break into old plates. A lateral warp follows their grain
  // down the trunk. All periods are integral at the cylinder seam.
  for (const [w, h, amp] of [
    [9, 4, 0.23],
    [31, 6, 0.61],
    [65, 13, 0.41],
    [137, 34, 0.22],
    [280, 97, 0.17],
    [512, 290, 0.11],
  ]) {
    const lattice = Float32Array.from({ length: w * h }, () => rand() - 0.5)
    for (let y = 0; y < n; y++) {
      const v = (y * h) / n,
        row = Math.floor(v),
        a = w * row,
        b = w * ((row + 1) % h)
      const t = v - row,
        f = t * t * (3 - 2 * t)
      const bend = n + 3.7 * Math.sin((y * 2 * Math.PI) / n) + 2.1 * Math.sin((y * 12 * Math.PI) / n)
      for (let x = 0; x < n; x++) {
        const u = ((x + bend) * w) / n,
          j = Math.floor(u),
          p = j % w,
          q = (j + 1) % w
        const r = u - j,
          g = r * r * (3 - 2 * r)
        value[y * n + x] +=
          amp *
          ((1 - f) * ((1 - g) * lattice[a + p] + g * lattice[a + q]) +
            f * ((1 - g) * lattice[b + p] + g * lattice[b + q]))
      }
    }
  }
  for (let i = 0; i < count; i++) {
    const v = value[i],
      pit = Math.max(0, -0.096 - v),
      fine = rand() - 0.5
    height[i] = 0.0054 * v - 0.0043 * pit + 0.00042 * fine
    const tone = Math.max(43, Math.min(208, 128 + 114 * v - 83 * pit + 42 * fine))
    grain[4 * i] = tone
    grain[4 * i + 1] = tone
    grain[4 * i + 2] = tone
    grain[4 * i + 3] = 255
    rough[i] = Math.min(255, 232 - 39 * v + 29 * pit)
  }
  return { color: field(grain, n, n, true), normal: slopes(height, rough, n, n, 0.88 / n, 1.54 / n, true) }
}

let lamina, litter
export function leafRelief() {
  if (lamina) return lamina
  const w = 128,
    h = 256,
    height = new Float32Array(w * h),
    veins = new Uint8Array(w * h)
  for (let j = 0; j < h; j++) {
    const y = j / (h - 1)
    for (let i = 0; i < w; i++) {
      const x = Math.abs((2 * i) / (w - 1) - 1)
      const main = Math.exp(-((x / (0.067 - 0.04 * y)) ** 2))
      const angle = y * 20.5 - x * 2.14 - 0.41 * x * x
      const branch = Math.exp(-((Math.sin(angle) / (0.138 - 0.049 * y)) ** 2))
      const rib = 0.52 * main + 0.12 * branch
      height[j * w + i] = 0.00061 * rib + 0.000014 * Math.cos(x * 71 + y * 103)
      veins[j * w + i] = Math.round(rib * 255)
    }
  }
  lamina = slopes(height, veins, w, h, 0.036 / w, 0.084 / h)
  return lamina
}

export function turfRelief() {
  if (litter) return litter
  const w = 128,
    h = 256,
    height = new Float32Array(w * h),
    fiber = new Uint8Array(w * h)
  for (let j = 0; j < h; j++) {
    const grass = j < h / 2,
      y = (j % (h / 2)) / (h / 2 - 1)
    const edge = Math.min(1, y * 13, (1 - y) * 13)
    for (let i = 0; i < w; i++) {
      const x = (2 * i) / (w - 1) - 1
      const bundles = Math.cos(x * 23 + y * 1.54) + 0.39 * Math.sin(x * 49 - y * 4.1)
      const rib = Math.exp(-x * x * 116)
      const vein = Math.exp(-((Math.sin(y * 25 - Math.abs(x) * 2.6) / 0.19) ** 2))
      const detail = grass ? 0.12 * bundles + 0.26 * rib : 0.39 * rib + 0.12 * vein
      height[j * w + i] = 0.000105 * detail * edge
      fiber[j * w + i] = 128 + Math.round(146 * edge * detail)
    }
  }
  litter = slopes(height, fiber, w, h, 0.004 / w, 0.02 / h)
  return litter
}
