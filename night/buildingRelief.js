// All relief distances and surface repeat lengths are in metres. Heights are
// stored in scanline order, with the top row at the top of the colour atlas.
import * as T from 'three/webgpu'
import { rng } from './world.js'

const clamp = (x) => Math.max(0, Math.min(1, x))
function ease(x) {
  const t = clamp(x)
  return t * t * (3 - 2 * t)
}

// Separate X and Y periods allow wood fibre and rolled steel to have a grain.
// Interpolate across tile boundaries, including the bottom right corner.
function octave(field, w, h, nx, ny, amplitude, random) {
  const grid = Float32Array.from({ length: nx * ny }, () => (random() - 0.5) * amplitude)
  for (let j = 0; j < h; j++) {
    const y = (j * ny) / h,
      iy = Math.floor(y),
      a = iy * nx,
      b = ((iy + 1) % ny) * nx,
      v = ease(y - iy)
    for (let i = 0; i < w; i++) {
      const x = (i * nx) / w,
        ix = Math.floor(x),
        k = (ix + 1) % nx,
        u = ease(x - ix)
      field[j * w + i] +=
        (grid[a + ix] * (1 - u) + grid[a + k] * u) * (1 - v) + (grid[b + ix] * (1 - u) + grid[b + k] * u) * v
    }
  }
}

// The two pitches are measured independently. A central difference smoothed
// orthogonally to the derivative reduces aliasing from sand and clay granules.
function normals(field, w, h, metresU, metresV, kind) {
  const data = new Uint8Array(w * h * 4)
  const sx = w / (8 * metresU),
    sy = h / (8 * metresV)
  for (let j = 0; j < h; j++) {
    const a = ((j + h - 1) % h) * w,
      b = j * w,
      c = ((j + 1) % h) * w
    for (let i = 0; i < w; i++) {
      const l = (i + w - 1) % w,
        r = (i + 1) % w
      const x =
        sx * (field[a + l] + 2 * field[b + l] + field[c + l] - field[a + r] - 2 * field[b + r] - field[c + r])
      // V points upwards. Reverse the storage rows for DataTexture, whose
      // default orientation is the opposite of CanvasTexture.
      const y =
        sy * (field[c + l] + 2 * field[c + i] + field[c + r] - field[a + l] - 2 * field[a + i] - field[a + r])
      const n = 127.5 / Math.sqrt(x * x + y * y + 1),
        k = ((h - 1 - j) * w + i) * 4
      data[k] = Math.round(127.5 + x * n)
      data[k + 1] = Math.round(127.5 + y * n)
      data[k + 2] = Math.round(127.5 + n)
      data[k + 3] = 255
    }
  }
  const t = new T.DataTexture(data, w, h, T.RGBAFormat)
  t.name = kind + ' tangent normals'
  t.colorSpace = T.NoColorSpace
  t.wrapS = t.wrapT = T.RepeatWrapping
  t.magFilter = T.LinearFilter
  t.minFilter = T.LinearMipmapLinearFilter
  t.anisotropy = 8
  t.generateMipmaps = true
  t.needsUpdate = true
  return t
}

export function wallRelief(kind, tabs) {
  const w = 1024,
    h = 1024
  const field = new Float32Array(w * h)
  const rand = rng(314123)
  if (kind === 'brick') {
    // Nine stretchers per course. Even row count preserves the running bond
    // through the vertical wrap. Recess the 8 mm bed and head joints.
    const pitch = w / 9,
      course = h / 28
    const faces = Float32Array.from({ length: 28 * 9 }, () => 0.0042 + 0.0023 * rand())
    octave(field, w, h, 47, 35, 0.0017, rand)
    octave(field, w, h, 144, 232, 0.0012, rand)
    for (let j = 0; j < h; j++) {
      const row = Math.floor((j + 0.5) / course)
      const y = j + 0.5 - row * course,
        dy = Math.min(y, course - 4 - y)
      for (let i = 0; i < w; i++) {
        const k = j * w + i
        const t = i + 0.5 + ((row % 2) * pitch) / 2,
          col = Math.floor(t / pitch),
          x = t - col * pitch
        const edge = Math.min(dy, x, pitch - 4 - x)
        const chip = (rand() - 0.5) * 0.82 + field[k] * 900
        const body = ease((edge + chip + 2.15) / 5.1)
        const pit = rand() < 0.012 ? 0.0019 * rand() : 0
        field[k] += faces[9 * row + (col % 9)] * body + (rand() - 0.5) * 0.0011 - pit * body
      }
    }
  } else if (kind === 'lap') {
    // Moulded cedar grain follows the board. Each course tips outward until
    // the return under its lower lip, with a narrow rolled edge.
    octave(field, w, h, 8, 114, 0.00074, rand)
    octave(field, w, h, 38, 384, 0.00039, rand)
    for (let j = 0; j < h; j++) {
      const y = (j % 64) + 0.5
      const lip = ((0.0108 * y) / 64 + 0.0018 * ease((y - 54) / 7)) * ease((64 - y) / 3.5)
      for (let i = 0; i < w; i++) field[j * w + i] += lip + (rand() - 0.5) * 0.00029
    }
  } else {
    // The same individual lower edges drive the colour and the relief. The
    // exposed tab thickens towards its butt, with a slot at each cut.
    octave(field, w, h, 23, 40, 0.0026, rand)
    octave(field, w, h, 201, 244, 0.0018, rand)
    for (let j = 0; j < h; j++) {
      const row = j >> 6,
        y = (j & 63) + 0.5
      for (let i = 0; i < w; i++) {
        const t = (row * w + i) * 2
        const edge = tabs[t] - y
        const slot = ease(tabs[t + 1] / 3.5)
        const tab = (0.0018 + y * 0.000065) * ease((edge + 1) / 3.5)
        field[j * w + i] += tab * (1 - (1 - slot) * ease((y - 32) / 15)) + (rand() - 0.5) * 0.002
      }
    }
  }
  const span = kind === 'asphalt' ? 2.4 : 2.1
  return normals(field, w, h, span, span, kind)
}

export function enamelRelief() {
  const w = 1024,
    h = 512,
    rand = rng(941)
  const field = new Float32Array(w * h)
  // The pressed reveals are actual geometry. The coating carries a shallower
  // embossed horizontal grain, small dents and a rounded rolled lower hem.
  octave(field, w, h, 26, 18, 0.0012, rand)
  octave(field, w, h, 80, 209, 0.00068, rand)
  octave(field, w, h, 11, 145, 0.00047, rand)
  for (let j = 0; j < h; j++) {
    const edge = Math.min((j % 128) + 0.5, 127.5 - (j % 128))
    const hem = 0.0022 * ease(edge / 2.1) * ease((6.5 - edge) / 3.5)
    for (let i = 0; i < w; i++) field[j * w + i] += hem + (rand() - 0.5) * 0.00036
  }
  return normals(field, w, h, 5.27, 2.28, 'Enamel')
}
