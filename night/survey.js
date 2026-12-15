import { eye, wide as roadLens, tight as teleLens } from './calibration.js'
// Recover scalar material signals from the supplied exposures. Only the
// measured values enter the shaders. No photograph is drawn by the renderer.
import wide from '../C70F395E-4B92-4D35-8DB2-4C39760D8BC9.jpg?inline'
import detail from '../95A7AA77-B852-4217-B7CE-0AF4E7C965E3.jpg?inline'
import * as T from 'three/webgpu'
import { texture, vec2, vec3, positionWorld, smoothstep, mix } from 'three/tsl'

const size = 1280,
  height = 960
const clamp = (x, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, x))
const fade = (x, l, h) => T.MathUtils.smoothstep(x, l, h)
export let timber
let road, weather, highCloud, driveway
async function luma(src) {
  const image = new Image()
  image.src = src
  await image.decode()
  const canvas = document.createElement('canvas')
  canvas.width = size
  canvas.height = height
  const g = canvas.getContext('2d', { willReadFrequently: true })
  g.drawImage(image, 0, 0)
  const pixels = g.getImageData(0, 0, size, height).data
  return Float32Array.from(
    { length: size * height },
    (_, i) => 0.25 * pixels[4 * i] + 0.625 * pixels[4 * i + 1] + 0.125 * pixels[4 * i + 2],
  )
}

function field(data, w, h) {
  const map = new T.DataTexture(data, w, h, T.RedFormat)
  map.minFilter = T.LinearMipMapLinearFilter
  map.generateMipmaps = map.needsUpdate = true
  map.magFilter = T.LinearFilter
  map.anisotropy = 4
  return map
}
function average(values, radius) {
  const stride = size + 1,
    table = new Float64Array(stride * (height + 1))
  const out = new Float32Array(values.length)
  for (let y = 0; y < height; y++) {
    let running = 0
    for (let x = 0; x < size; x++) {
      running += values[y * size + x]
      table[(y + 1) * stride + x + 1] = table[y * stride + x + 1] + running
    }
  }
  for (let y = 0; y < height; y++) {
    const a = Math.max(0, y - radius),
      b = Math.min(height, y + radius + 1)
    for (let x = 0; x < size; x++) {
      const l = Math.max(0, x - radius),
        r = Math.min(size, x + 1 + radius)
      out[y * size + x] =
        (table[b * stride + r] - table[a * stride + r] - table[b * stride + l] + table[a * stride + l]) /
        ((r - l) * (b - a))
    }
  }
  return out
}

export async function measure() {
  const [ref, tight] = await Promise.all([luma(wide), luma(detail)])
  const near = average(ref, 3),
    local = average(ref, 23)
  const pavement = new Uint8Array(size * height).fill(128)
  const concrete = new Uint8Array(size * height).fill(128)
  const broad = average(ref, 52)
  const vapour = new Uint8Array(size * height)
  const fibres = new Uint8Array(32 * 768)
  for (let i = 0; i < fibres.length; i++) {
    const y = i >> 5,
      x = (i & 31) * 0.67 + 839 + y * 0.013
    const v = tight[(y + 26) * size + Math.floor(x)]
    let base = 0
    for (let k = -7; k <= 7; k++) base += tight[(y + 26 + k) * size + Math.floor(x)] / 15
    // Attenuate the measured residual near the top and bottom of the
    // strip to avoid a discontinuity where the longitudinal grain wraps.
    const fadeEnds = fade(Math.min(y, 767 - y), 0, 18)
    fibres[i] = clamp(128 + fadeEnds * 3.5 * (v - base), 0, 255)
  }
  timber = field(fibres, 32, 768)
  timber.wrapS = T.MirroredRepeatWrapping
  timber.wrapT = T.RepeatWrapping
  for (let y = 0; y < height; y++)
    for (let x = 0; x < size; x++) {
      const i = y * size + x
      if (y > 540) {
        // Inverse-perspective road survey. Mask both verges, the cars and their
        // cast shadows. Subtract local irradiance before recovering aggregate.
        const margin = Math.min(
          y - 548,
          960 - y,
          x,
          530 + Math.max(0, y - 751) * 1.04 - x,
          x + 3.02 * (y - 675),
        )
        const confidence = fade(margin, 1, 25) * fade(local[i], 58, 99)
        const amplitude = 0.94 * (ref[i] - near[i]) + 0.84 * (near[i] - local[i])
        pavement[i] = clamp(128 + confidence * (amplitude * 2.94 + (local[i] - broad[i]) * 0.27), 0, 255)
        // Sample only the unobstructed apron and remove the falloff across
        // the pool of light. Keep the iron stains under the tire paths.
        if (y > 742 && x > 780) {
          const weight =
            fade(x - 805 - (y - 740) * 1.079, 0, 27) *
            fade(y, 742, 762) *
            fade(1279 - x, 0, 22) *
            fade(959 - y, 0, 13)
          const residue = (ref[i] - near[i]) * 0.68 + (near[i] - local[i]) * 1.1 + (local[i] - broad[i]) * 1.7
          concrete[i] = clamp(128 + weight * residue * 1.75, 0, 255)
        }
      }
      if (y < 430) {
        const sample = (k) => near[y * size + clamp(k, 0, size - 1)]
        // Interpolate across the power pole, rejecting wires and lamp cores.
        const axis = 791 + y * 0.034
        let v = near[i] * 0.47 + ref[i] * 0.53
        const distance = Math.abs(x - axis)
        if (distance < 39) {
          const interp =
            (sample(Math.floor(axis) - 39) * (axis + 39 - x)) / 78 +
            (sample(Math.floor(axis) + 39) * (x - axis + 39)) / 78
          v = interp + (v - interp) * fade(distance, 24, 39)
        }
        const haze = 67 * Math.exp(-((x - 591) ** 2 + y * y) / 76600)
        // Remove the fine suspended line where it crosses a bright cloud.
        // Its 3D catenary is already present in the scene.
        const wireY = 246 + 0.63 * x - 0.00054 * x * x
        if (x < 333 && Math.abs(wireY - y) < 13 && y > 20) {
          const under = near[(y + 12) * size + x],
            over = near[(y - 12) * size + x]
          v += (0.5 * (over + under) - v) * (1 - fade(Math.abs(y - wireY), 5, 13))
        }
        const skyConfidence = Math.min(
          fade(Math.abs(x - 600), 7, 35) + 1 - fade(y, 311, 351),
          fade(Math.hypot(x - 556, y - 385), 18, 57),
        )
        const clean = v * skyConfidence + (28 + 16 * (1 - fade(y, 308, 349))) * (1 - skyConfidence)
        const cloud = (clean - 28 - haze) / 77
        vapour[i] = clamp(cloud) * 255
      }
    }
  // Fuse the higher angular resolution of the longer exposure into the
  // shared density field, excluding branches, lamp halos and pole silhouettes.
  const density = new Uint8Array(size * height * 2)
  const sky = average(tight, 1)
  for (let y = 0; y < 345; y++)
    for (let x = 0; x < size; x++) {
      const i = y * size + x
      const along = Math.hypot(x - 292, y - 247)
      const veil = 119 * Math.exp(-along / 39)
      const bottom = 278 - 34 * fade(x, 135, 203) + 82 * fade(x, 403, 485) - 135 * fade(x, 701, 779)
      const weight =
        fade(along, 75, 143) *
        fade(Math.abs(x - 394), 16, 40) *
        fade(Math.abs(x - 855), 42, 76) *
        fade(1120 - x, 0, 158) *
        fade(bottom - y, 0, 43) *
        fade(x, 0, 88) *
        fade(y, 0, 75)
      density[2 * i] = 255 * clamp((sky[i] - 25 - veil) / 108)
      density[2 * i + 1] = weight * 255
    }
  highCloud = new T.DataTexture(density, size, height, T.RGFormat)
  highCloud.minFilter = highCloud.magFilter = T.LinearFilter
  highCloud.needsUpdate = true
  weather = field(vapour, size, height)
  road = field(pavement, size, height)
  driveway = field(concrete, size, height)
}

function bearing(v, { yaw: yawAngle, pitch: pitchAngle, focal } = roadLens) {
  const X = v.x.mul(Math.cos(yawAngle)).add(v.z.mul(Math.sin(yawAngle)))
  const Z = v.x.mul(Math.sin(yawAngle)).sub(v.z.mul(Math.cos(yawAngle)))
  const Y = v.y.mul(Math.cos(pitchAngle)).sub(Z.mul(Math.sin(pitchAngle)))
  const depth = v.y
    .mul(Math.sin(pitchAngle))
    .add(Z.mul(Math.cos(pitchAngle)))
    .max(0.001)
  return vec2(X, Y.negate())
    .mul(vec2(focal / 1280, focal / 960))
    .div(depth)
    .add(0.5)
}
export function pavementSignal(tar) {
  const sample = texture(tar ? road : driveway, bearing(positionWorld.sub(vec3(...eye)))).r
  return sample.sub(0.502).mul(1.91).add(1).max(0.32)
}
export function cloudCover(ray, t, procedural) {
  const wind = ray.add(vec3(t.mul(0.00019).sin(), 0, 0))
  const q = bearing(wind)
  const top = smoothstep(0, 0.043, q.y),
    side = smoothstep(0, 0.12, q.x.min(q.x.oneMinus()))
  const valid = top.mul(side).mul(smoothstep(0.365, 0.425, q.y).oneMinus())
  const tele = texture(highCloud, bearing(wind, teleLens))
  const density = mix(texture(weather, q).r, tele.r, tele.g.mul(0.88))
  return mix(procedural.mul(0.63), density.mul(0.96).add(procedural.mul(0.09)), valid)
}
