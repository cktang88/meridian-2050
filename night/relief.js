// Periodic height in metres, equally spaced samples along each UV axis.
// The green channel points along increasing V. DataTextures use row 0 at V=0.
import * as T from 'three/webgpu'
import { rng } from './world.js'
export function slopes(field, w, h, metresU, metresV) {
  const pixels = new Uint8Array(w * h * 4)
  const du = w / (2 * metresU),
    dv = h / (2 * metresV)
  for (let y = 0; y < h; y++) {
    const row = y * w,
      prev = (y === 0 ? h - 1 : y - 1) * w,
      next = (y + 1 === h ? 0 : y + 1) * w
    for (let x = 0; x < w; x++) {
      const i = row + x
      const a = (field[x === 0 ? row + w - 1 : i - 1] - field[x === w - 1 ? row : i + 1]) * du
      const b = (field[prev + x] - field[next + x]) * dv
      const s = 127.5 / Math.sqrt(1 + a * a + b * b)
      pixels[4 * i] = Math.round(127.5 + a * s)
      pixels[4 * i + 1] = Math.round(127.5 + b * s)
      pixels[4 * i + 2] = Math.round(127.5 + s)
      pixels[4 * i + 3] = 255
    }
  }
  const map = new T.DataTexture(pixels, w, h)
  map.magFilter = T.LinearFilter
  map.minFilter = T.LinearMipmapLinearFilter
  map.wrapS = map.wrapT = T.RepeatWrapping
  map.anisotropy = 8
  map.generateMipmaps = map.needsUpdate = true
  return map
}

// A cylindrical unwrap of air-dried timber. Tapered fissures cross fine
// latewood ridges. The packed alpha channel stores occlusion in the splits.
export function poleRelief() {
  const w = 512,
    h = 1536
  const profile = new Float32Array(w * h)
  const roll = rng(7513)
  const grain = Float32Array.from({ length: w }, () => roll() - 0.5)
  for (let y = 0; y < h; y++) {
    const t = (y / h) * Math.PI * 2,
      drift = 3.1 * Math.sin(t) + 1.9 * Math.sin(3 * t)
    for (let x = 0; x < w; x++) {
      const u = x + drift + 1.15 * Math.cos(5 * t + (Math.PI * x) / 32)
      const i = Math.floor(u)
      const band = grain[i & 511] + (u - i) * (grain[(i + 1) & 511] - grain[i & 511])
      profile[y * w + x] =
        0.00053 * band +
        0.00032 * Math.sin(2 * Math.PI * ((51 * u) / w + band * 0.11)) +
        0.00016 * (roll() - 0.5)
    }
  }
  for (let i = 0; i < 430; i++) {
    let x = roll() * w
    const y0 = Math.floor(roll() * h),
      deep = i < 29
    const length = Math.floor((deep ? 165 : 15) + roll() * (deep ? 810 : 167))
    const width = deep ? 1.7 + roll() * 2.2 : 0.7 + roll()
    const depth = deep ? 0.002 + roll() * 0.004 : 0.00032 + roll() * 0.001
    for (let j = 0; j < length; j++) {
      x += 0.084 * Math.cos(j * 0.04 + i) + (roll() - 0.5) * 0.38
      const fade = Math.sin((Math.PI * j) / length) ** 0.54
      const r = width * fade
      for (let xx = Math.floor(x - r); xx <= x + r; xx++) {
        const a = Math.max(0, 1 - Math.abs(xx - x) / Math.max(0.01, r))
        profile[((y0 + j) % h) * w + (xx & 511)] -= depth * a * fade
      }
    }
  }
  const m = slopes(profile, w, h, 0.725, 2.96)
  for (let i = 0; i < profile.length; i++)
    m.image.data[4 * i + 3] = Math.max(65, 255 + Math.min(0, profile[i] + 0.00035) * 60000)
  return m
}
