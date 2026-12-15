// Dormant warm-season turf. The sod edge, footprints and cut blades are
// evaluated from the same curb station rather than a rectangular lawn mask.
import * as T from 'three/webgpu'
import {
  faceDirection,
  normalMap,
  texture,
  smoothstep as filterStep,
  uv,
  fwidth,
  positionLocal,
  vec2,
  vec3,
} from 'three/tsl'
import { turfRelief } from './plantRelief.js'
import { GrassMaterial } from './scattering.js'
import { seconds } from './lighting.js'
import { rng, mesh } from './world.js'
import { vergeOffset, westOffset, turfDrop } from './terrain.js'
const { smoothstep } = T.MathUtils
const sin = Math.sin,
  cos = Math.cos

export function sodLip(x) {
  return -7.5 - 0.41 * smoothstep(4.42 - x, 0, 0.42) - 0.105 * smoothstep(x, 5.76, 6.12)
}
export function sodHeight(x, z) {
  const a = x + vergeOffset(z)
  const toCurb = smoothstep(a, 4.54, 4.95)
  const fall = smoothstep(-z, 7.5, 8.94)
  const fillet = smoothstep(sodLip(x) - z, 0, 0.14)
  const crown = 0.007 * sin(x * 13 + z * 2) * cos(z * 11) + 0.003 * sin(36 * x - z * 18)
  return 0.044 + 0.059 * toCurb + (0.062 * (1 - toCurb) * fall + 0.023 + crown) * fillet
}

export function sod(g, lawn, cement) {
  // Broom-finished driveway slopes to the rolled curb. Its two corners
  // turn up under the rounded ends of the turf.
  for (const grass of [true, false]) {
    const p = [],
      tex = [],
      indices = [],
      n = 65,
      h = 94
    for (let j = 0; j <= h; j++) {
      const v = j / h
      for (let i = 0; i <= n; i++) {
        const u = i / n,
          x = 4.584 + u * 1.526
        const lip = sodLip(x - 0.25 * (1 - u))
        const z = grass ? -13 + (lip + 13) * v : lip + v * (-1 - lip)
        const worldX = x - vergeOffset(z) * (1 - smoothstep(x, 4.55, 6.12))
        let y = grass ? sodHeight(worldX, z) : 0.038 + 0.075 * u + 0.004 * sin(5 * z + x)
        if (grass) y -= 0.02 * (1 - smoothstep(i, 0, 4)) + 0.021 * smoothstep(i, n - 3, n)
        const k = p.length / 3
        p.push(x, y, z)
        tex.push(worldX / 3, z / 3)
        if (i && j) indices.push(k - n - 2, k - 1, k, k - n - 2, k, k - n - 1)
      }
    }
    const geom = new T.BufferGeometry()
    geom.setAttribute('position', new T.Float32BufferAttribute(p, 3))
    geom.setAttribute('uv', new T.Float32BufferAttribute(tex, 2))
    geom.setIndex(indices)
    geom.computeVertexNormals()
    mesh(geom, grass ? lawn : cement, 0, 0, 0, g)
  }
}

// Deliberately irregular clumps and gaps, with multiple bent blades emerging
// at different angles from a single crown. Local stations have denser blades.
export function undergrowth() {
  const p = [],
    rgb = [],
    norm = [],
    tex = []
  const rand = rng(39107),
    range = (a, b) => a + rand() * (b - a)
  const palette = [0x725731, 0x544625, 0x927640, 0x645632, 0x806840, 0x83724a, 0x5a472e, 0x777043].map(
    (x) => new T.Color(x),
  )
  // One normalized 16-bit pair occupies the old float height slot. The
  // lower half of the atlas follows grass, the upper half follows oak leaves.
  function vertex(x, y, z, c, f, nx, ny, nz, lateral, along, oak = false) {
    tex.push(Math.round(32767.5 * (1 + lateral)), (oak ? 32768 : 0) + 1024 + Math.round(30720 * along))
    p.push(x, y, z)
    rgb.push(c.r * f, c.g * f, c.b * f)
    norm.push(nx, ny, nz)
  }
  const bins = [
    [34000, 4.18, 6.1, -13, -7.46],
    [32000, 7.49, 13.35, -14, -7.62],
    [14000, -9.5, -3.3, -25, -11],
    [25000, -13.75, 13.75, -44, 12],
  ]
  for (const [count, x0, x1, z0, z1] of bins) {
    for (let i = 0; i < count; i++) {
      let x = range(x0, x1)
      const z = range(z0, z1),
        d = Math.abs(x)
      const right = x > 0
      const verge = d < 6.1
      const special = right && verge && z >= -13 && z <= -1
      const western = x < 0 && z >= -25 && z <= -11
      if (d < 4.59 - (right ? vergeOffset(z) : westOffset(z)) || (!western && d > 6.085 && d < 7.49)) continue
      const off = Math.abs(((z + 115 - (right ? 0 : 8)) % 18) - 9)
      if (
        (!western && off < 3) ||
        (right && z > -7.76 && z < -1 && (verge ? z > sodLip(x) : true)) ||
        (x < 0 && Math.abs(z + 27.1) < 2.1)
      )
        continue
      if (x < -9.1 && x > -12.5 && z < -31) continue
      if (special && z > sodLip(x)) continue
      if (special) x -= 0.24 * smoothstep(x, 4.6, 6.09) * smoothstep(z, -13, -9)
      const height = special ? sodHeight(x, z) : western ? 0.115 : verge ? 0.098 - turfDrop(x, z) : 0.103
      const variation =
        sin(x * 17 + cos(12 * z)) * sin(21 * z + x) + 0.48 * cos(39 * x - 12 * z) + 0.33 * sin(x * 2 + z)
      if (variation < -0.88 && rand() < 0.72) continue
      const c = palette[Math.floor(rand() * palette.length)]
      const tone = (0.87 + 0.19 * variation) * range(0.7, 1.28) * (western ? 0.57 : special ? 0.78 : 1.26)
      const angle = range(0, 6.28) + sin(x * 1.25 + z * 0.85) * 0.35,
        length = range(0.008, 0.031) * (1 + 0.18 * variation)
      const num = verge && special ? 4 : 3
      for (let j = 0; j < num; j++) {
        const t = angle + j * 2.4 + rand() * 0.69
        const tx = cos(t),
          tz = sin(t)
        const w = range(0.0009, 0.0029),
          h = length * range(0.65, 1.46),
          a = range(0.25, 0.94)
        const dx = tx * h * a,
          dz = tz * h * a,
          wx = -tz * w,
          wz = tx * w
        const n = range(0.23, 1.2)
        const root = height - 0.003
        const f = tone * range(0.72, 1.1)
        // A quadratic Bézier with the control point raised towards a
        // vertical root. The tangent inclines each normal as the blade
        // rolls over. The shorter culms collapse to a single triangle.
        const rise = 0.73 + 0.14 * sin(angle + j)
        const stalk = (u, side, value) => {
          const tangentY = rise + u * (1 - 2 * rise)
          const lean = (u * a) / Math.max(0.08, tangentY)
          const lift = 2 * u * (1 - u) * rise + u * u
          const normY = 1 / Math.hypot(1, lean)
          const slope = lean * normY * 0.56
          vertex(
            x + dx * u * u + wx * side,
            root + h * lift,
            z + dz * u * u + wz * side,
            c,
            value * f,
            -tx * slope - tz * side * n * 0.31,
            0.44 + 0.56 * normY,
            -tz * slope + tx * side * n * 0.31,
            side,
            u,
          )
        }
        if ((special && j < 2) || (right && !verge && j === 0)) {
          stalk(0, -1, 0.43)
          stalk(0, 1, 0.43)
          stalk(0.55, 0.78, 0.92)
          stalk(0, -1, 0.43)
          stalk(0.55, 0.78, 0.92)
          stalk(0.55, -0.78, 0.92)
          stalk(0.55, -0.78, 0.92)
          stalk(0.55, 0.78, 0.92)
          stalk(1, 0, 1.33)
        } else {
          stalk(0, -1, 0.48)
          stalk(0, 1, 0.53)
          stalk(1, 0, 1.26)
        }
      }
    }
  }
  // Curled oak leaves. A folded rib and lobes catch separate highlights
  // and keep their own silhouettes at pedestrian height.
  const leaves = [0x683615, 0x4a2911, 0x87521e, 0x755029, 0x48250c, 0x9c662d].map((x) => new T.Color(x))
  for (let i = 0; i < 1840; i++) {
    const z = range(-35, 9),
      s = rand() > 0.5 ? 1 : -1
    const road = rand() < 0.14,
      x = s * (road ? range(0.05, 3.43) : range(4.67, 6.04))
    if (
      !road &&
      (Math.abs(((z + 115 - (s > 0 ? 0 : 8)) % 18) - 9) < 3.13 ||
        (s < 0 && Math.abs(z + 26) < 4.84) ||
        (s > 0 && z > -7.88 && z < -1))
    )
      continue
    const y = road
      ? 0.003
      : s > 0 && z >= -13 && z < -7.88
        ? sodHeight(x, z) + 0.012
        : s < 0 && z >= -25 && z <= -11
          ? 0.121
          : 0.104 - turfDrop(x, z)
    const c = leaves[i % leaves.length],
      t = range(0, 6.28),
      l = range(0.024, 0.059)
    const curl = range(0.13, 0.54)
    const profile = [0, 0.29, 0.25, 0.54, 0.43, 0.59, 0.37, 0.46, 0.23, 0]
    const leaf = (k, d) => {
      const v = (2 * k) / 9 - 1,
        u = profile[k] * d
      const rise = curl * (v * v * 0.58 + Math.abs(u)) + 0.06 * sin(k * 2)
      vertex(
        x + l * (v * cos(t) + u * sin(t)),
        y + l * rise,
        z + l * (v * sin(t) - u * cos(t)),
        c,
        d === 0 ? 0.6 : 0.95 + 0.22 * d,
        cos(t) * v + d * sin(t),
        1,
        sin(t) * v - d * cos(t),
        u / 0.59,
        k / 9,
        true,
      )
    }
    for (let k = 1; k < profile.length; k++)
      for (const d of [-1, 1]) {
        if (k > 1) {
          leaf(k - 1, 0)
          leaf(k - 1, d)
          leaf(k, d)
        }
        if (k < 9) {
          leaf(k - 1, 0)
          leaf(k, d)
          leaf(k, 0)
        }
      }
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(p, 3))
  geo.setAttribute('color', new T.Float32BufferAttribute(rgb, 3))
  geo.setAttribute('normal', new T.Float32BufferAttribute(norm, 3))
  geo.setAttribute('uv', new T.Uint16BufferAttribute(tex, 2, true))
  geo.normalizeNormals()
  const litter = new GrassMaterial({ roughness: 0.93, vertexColors: true, side: T.DoubleSide })
  const atlas = texture(turfRelief(), uv())
  const footprint = fwidth(uv())
  const resolved = filterStep(0.08, 0.5, footprint.x.max(footprint.y.mul(2))).oneMinus()
  // The paired surfaces share their upward clump normal. Undo the
  // double-sided face flip after applying the tangent-space perturbation.
  litter.normalNode = normalMap(atlas, vec2(resolved.mul(0.71))).mul(faceDirection)
  litter.colorNode = vec3(atlas.a.sub(0.502).mul(resolved).mul(0.46).add(1))
  litter.roughnessNode = resolved.mul(-0.12).add(0.93)
  const tip = uv()
    .y.mul(65535)
    .sub(1024)
    .div(30720)
    .saturate()
    .mul(filterStep(0.49, 0.51, uv().y).oneMinus())
  litter.tip = tip
  // Correlated breeze, with the base stationary. The fallen leaves carry a
  // zero height and stay fixed on the pavement.
  const phase = positionLocal.x.mul(1.8).add(positionLocal.z.mul(0.95)).add(seconds.mul(1.66))
  const gust = phase.sin().mul(0.0018).add(phase.mul(2.38).sin().mul(0.00065)).mul(tip.pow2())
  litter.positionNode = positionLocal.add(vec3(gust, 0, gust.mul(0.48)))
  mesh(geo, litter, 0, 0, 0).castShadow = false
}
