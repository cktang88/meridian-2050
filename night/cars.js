// Meter-scale body shells, drawn in longitudinal sections. Forward is -Z.
import * as T from 'three/webgpu'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { mesh, mat, scene, batch, block, rod } from './world.js'
const PI = Math.PI,
  { sin, cos, sqrt, abs, min, max, pow } = Math
const smooth = (t) => t * t * (3 - 2 * t),
  mix = (x, y, a) => x + (y - x) * a
const rubber = mat(0x141417, 0.81),
  trim = mat(0x111216, 0.42, 0.22),
  liner = mat(0x08080b),
  steel = mat(0xa4a3a4, 0.31, 0.8)
const chrome = mat(0xd3d6dc, 0.16, 0.91),
  rim = mat(0xc5c3bf, 0.28, 0.51),
  cloth = mat(0x34343a, 0.91)
const ruby = mat(0x670005, 0.18, 0.33, { emissive: 0x130002 }),
  reflector = mat(0x540505, 0.28, 0.29, { emissive: 0x1b0002 }),
  white = mat(0xadb5ba, 0.17, 0.54)
function plate(number) {
  const c = document.createElement('canvas')
  c.width = 512
  c.height = 256
  const g = c.getContext('2d')
  g.fillStyle = '#e4e0d8'
  g.fillRect(0, 0, 512, 256)
  g.fillStyle = '#263244'
  g.textAlign = 'center'
  g.font = 'bold 39px serif'
  g.fillText('ARKANSAS', 256, 46)
  g.font = 'bold 154px monospace'
  g.fillText(number, 256, 195, 457)
  g.font = 'bold 26px serif'
  g.fillText('The Natural State', 256, 237)
  for (let x of [70, 442])
    for (let y of [29, 225]) {
      g.beginPath()
      g.arc(x, y, 9, 0, 2 * PI)
      g.fill()
    }
  const map = new T.CanvasTexture(c)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 8
  return mat(0xf3f0e6, 0.38, 0.16, { map })
}
function build(suv, paint, number, detail) {
  const g = new T.Group()
  const body = new T.MeshPhysicalMaterial({
    color: paint,
    roughness: 0.303,
    metalness: suv ? 0.21 : 0.62,
    clearcoat: 0.48,
    clearcoatRoughness: 0.247,
  })
  const glass = new T.MeshPhysicalMaterial({
    color: suv ? 0x0b121b : 0x1d2d29,
    roughness: 0.36,
    metalness: 0,
    ior: 1.08,
    specularIntensity: 0.01,
    side: T.DoubleSide,
    opacity: suv ? 0.91 : 0.63,
  })
  const W = suv ? 0.96 : 0.863,
    L = suv ? 2.43 : 2.35,
    H = suv ? 1.17 : 0.931,
    top = suv ? 1.711 : 1.274
  const wheelZ = suv ? 1.44 : 1.367,
    tire = suv ? 0.373 : 0.318,
    base = suv ? 0.262 : 0.174,
    arch = tire + 0.041
  const ends = suv ? [-1.24, 2.23, -0.525, 1.965] : [-1.131, 1.661, -0.414, 1.011]
  const [aft, tail, fro, end] = ends
  const round = (x, y, z, w, h, d, m, a = 0.018) => mesh(new RoundedBoxGeometry(w, h, d, 1, a), m, x, y, z, g)
  const line = (p, q, size, m) => rod(p, q, size, m, size, detail ? 7 : 5, g)
  const path = (f, size, m, n = 14) => {
    const pts = Array.from({ length: n + 1 }, (_, i) => new T.Vector3(...f(i / n)))
    mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts), n, size, detail ? 5 : 3, false), m, 0, 0, 0, g)
  }
  function sheet(func, n, d, m, reverse = false) {
    const p = [],
      uv = [],
      ids = []
    for (let i = 0; i <= n; i++)
      for (let j = 0; j <= d; j++) {
        const k = i * (d + 1) + j
        p.push(...func(i / n, j / d))
        uv.push(i / n, j / d)
        if (i < n && j < d) ids.push(k, k + d + 1, k + 1, k + 1, k + d + 1, k + d + 2)
      }
    const geo = new T.BufferGeometry()
    geo.setAttribute('position', new T.Float32BufferAttribute(p, 3))
    geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
    geo.setIndex(reverse ? ids.reverse() : ids)
    geo.computeVertexNormals()
    mesh(geo, m, 0, 0, 0, g)
  }
  function tireAssembly(s, z) {
    const hub = W - 0.115,
      diam = suv ? 0.226 : 0.207,
      cy = tire - 0.003
    const ring = (x, r, b, m) => {
      let obj = mesh(new T.TorusGeometry(r, b, detail ? 10 : 6, detail ? 48 : 26), s * (hub + x), cy, z, g)
      obj.rotation.y = PI / 2
    }
    function drum(x, rad, depth, m) {
      rod([s * (hub + x), cy, z], [s * (hub + x + depth), cy, z], rad, m, rad, detail ? 44 : 22, g)
    }
    drum(-0.1, tire - 0.038, 0.2, rubber)
    drum(-0.09, tire, 0.18, rubber)
    ring(0.072, tire - 0.036, 0.036, rubber)
    ring(-0.072, tire - 0.036, 0.036, rubber)
    drum(0.098, diam, 0.011, liner)
    drum(0.11, diam * 0.796, 0.002, steel)
    ring(0.118, diam, 0.009, rim)
    ring(0.121, diam - 0.015, 0.006, steel)
    drum(0.109, 0.063, 0.027, rim)
    drum(0.136, 0.037, 0.005, chrome)
    if (detail) {
      ring(0.105, tire - 0.045, 0.003, trim)
      ring(0.109, tire - 0.052, 0.002, trim)
      ring(0.111, diam + 0.014, 0.003, rubber)
      ring(0.115, diam - 0.028, 0.004, trim)
      ring(0.113, diam * 0.66, 0.006, liner)
      for (let k = -2; k <= 2; k++) ring(0.035 * k, tire - 0.002, 0.004, trim)
      round(s * (hub + 0.114), cy, z + diam * 0.604, 0.021, 0.127, 0.064, trim)
    }
    const count = suv ? 10 : 5
    for (let i = 0; i < count; i++) {
      let a = (i * 2 * PI) / count
      const p = (r, ang = a, x = 0.132) => [s * (hub + x), cy + cos(ang) * r, z + sin(ang) * r]
      const [x, y, v] = p(diam * 0.55)
      round(x, y, v, 0.028, diam * 0.79, 0.046, rim, 0.007).rotation.x = a
      for (let k of [-1, 1]) line(p(diam * 0.47), p(diam - 0.009, a + k * 0.174, 0.119), 0.012, rim)
      if (detail) {
        rod(p(0.045, a, 0.136), p(0.045, a, 0.148), 0.012, liner, 0.012, 8, g)
        rod(p(0.045, a, 0.148), p(0.045, a, 0.151), 0.008, chrome, 0.008, 6, g)
      }
    }
  }
  const bevel = (z) => 0.22 * (1 - sqrt(max(0, 1 - pow(max(0, (abs(z) - L + 0.31) / 0.31), 2))))
  const roll = (z) =>
    pow(max(0, (-z - 1.08) / (L - 1.08)), 2) * (suv ? 0.16 : 0.127) +
    pow(max(0, (z - tail) / (L - tail)), 2) * 0.038
  const cap = (z) =>
    H - roll(z) - 0.042 * (1 - sqrt(max(0, 1 - pow(max(0, (abs(z) - L + 0.048) / 0.048), 2))))
  const flank = (z, y) => {
    const lower = max(0, min(1, (H - y) / (0.52 * H)))
    return (
      W -
      bevel(z) -
      0.056 * pow(1 - lower, 6) -
      0.023 * pow(lower, 5) -
      0.036 * pow(max(0, 1 - y / (base + 0.18)), 2) -
      0.008 * cos(z * 3) -
      0.022 * max(0, 0.39 - y)
    )
  }
  const bed = (z) => {
    let dz = abs(abs(z) - wheelZ)
    return dz < arch ? tire + sqrt(max(0, arch * arch - dz * dz)) : base
  }
  round(0, base + 0.099, 0, W * 1.82, 0.235, 2 * L - 0.03, liner)
  for (const s of [-1, 1]) {
    // Separate continuous belts above and below the shoulder crease.
    const zs = Array.from({ length: 67 }, (_, i) => L * ((2 * i) / 66 - 1))
    for (let a of [-1, 1]) for (let j = 1; j <= 8; j++) zs.push(a * (L - 0.002 * j * j))
    for (let k of [-1, 1]) for (let j = 0; j <= 30; j++) zs.push(k * wheelZ + arch * cos((j * PI) / 30))
    zs.sort((a, b) => a - b)
    const side = (z, y) => [s * flank(z, y), y, z]
    const belt = (z) => max(cap(z) - 0.154, bed(z) + 0.011)
    sheet(
      (u, t) => {
        const z = zs[Math.round(u * (zs.length - 1))],
          y = mix(bed(z), belt(z), t)
        return side(z, y)
      },
      zs.length - 1,
      6,
      body,
      s > 0,
    )
    sheet(
      (u, t) => {
        let z = zs[Math.round(u * (zs.length - 1))],
          y = mix(belt(z), cap(z), t)
        return side(z, y)
      },
      zs.length - 1,
      7,
      body,
      s > 0,
    )
    for (let k of [-1, 1]) {
      const wz = k * wheelZ
      tireAssembly(s, wz)
      const edge = (t) => [s * (W - 0.004), tire + sin(t * PI) * arch, wz + cos(t * PI) * arch]
      path(edge, suv ? 0.021 : 0.011, suv ? trim : body, 36)
      sheet(
        (u, t) => {
          let [x, y, z] = edge(u)
          return [x - s * t * 0.27, y, z]
        },
        28,
        1,
        liner,
        s > 0,
      )
      for (let a of [-1, 1])
        round(
          s * (W - 0.036),
          (tire + base) / 2,
          wz + a * arch,
          0.07,
          tire - base + 0.016,
          0.036,
          suv ? trim : body,
        )
    }
    round(s * (W - 0.048), base + 0.02, 0, 0.105, 0.082, 2 * (wheelZ - arch), suv ? trim : body)
    if (suv) round(s * (W - 0.002), base - 0.036, 0, 0.122, 0.04, 1.98, steel)
  }
  const nose = (a, x, y) =>
    L + (0.026 + 0.038 * sin((PI * (y - base)) / (cap(a * L) - base))) * (1 - (x / flank(a * L, y)) ** 2)
  // Walk laterally across the face, around the quarter panel and into the fender.
  function corner(a, s, q, y, extra = 0) {
    let n = flank(a * L, y)
    if (q < 0) return [s * (n + q), y, a * (nose(a, n + q, y) + extra)]
    let t = min(PI / 2, q / 0.218),
      z = L - 0.31 + 0.31 * cos(t) - max(0, q - (0.218 * PI) / 2)
    return [s * (flank(a * z, y) + extra * sin(t)), y, a * (z + extra * cos(t))]
  }
  for (let a of [-1, 1]) {
    const m = a * L
    sheet(
      (u, t) => {
        const y = mix(base, cap(m), t),
          x = (u * 2 - 1) * flank(m, y)
        return [x, y, a * nose(a, x, y)]
      },
      22,
      12,
      body,
      a < 0,
    )
    const bumperH = suv ? 0.612 : 0.531
    for (let s of [-1, 1]) {
      const wrap = (u, t) => {
        const y = mix(base + 0.005, bumperH, t)
        const q = mix(-flank(m, y), 0.553, u)
        let push = 0.009 + 0.048 * pow(sin(PI * t), 0.36)
        push *= 1 - smooth(max(0, (u - 0.88) / 0.12)) * 0.98
        return corner(a, s, q, y, push)
      }
      sheet(wrap, 48, 10, body, s !== a)
      sheet(
        (u, t) => {
          let [x, y, z] = wrap(u, 0.16 * t)
          return [x + s * 0.001, y, z + a * 0.001]
        },
        48,
        2,
        trim,
        s !== a,
      )
      path((u) => wrap(u, 0.945), 0.009, suv ? chrome : trim, 48)
    }
  }
  const roofZs = Array.from({ length: 67 }, (_, i) => L * ((2 * i) / 66 - 1))
  for (let a of [-1, 1]) for (let j = 1; j <= 8; j++) roofZs.push(a * (L - 0.002 * j * j))
  roofZs.sort((a, b) => a - b)
  const deck = (b, z) => {
    const x = b * flank(z, cap(z)),
      f = max(0, 1 - (L - abs(z)) / 0.39)
    return [x, cap(z) + 0.047 * (1 - b * b) * (1 - f * f), z + Math.sign(z) * 0.026 * f * f * (1 - b * b)]
  }
  sheet(
    (u, t) => deck(2 * u - 1, roofZs[Math.round(t * (roofZs.length - 1))]),
    24,
    roofZs.length - 1,
    body,
    true,
  )
  for (let s of [-1, 1])
    for (let a of [-1, 1])
      path((t) => deck(s * (0.85 + 0.073 * t), mix(a < 0 ? aft : tail, a * L, t)), 0.003, trim, 25)
  // Window frames use the same ruled surfaces as the glass.
  const sideX = (t) => W - (suv ? 0.082 : 0.133) - 0.128 * t + 0.014 * sin(t * PI)
  const level = (t) => mix(H + 0.014, top - 0.035, t)
  const sideZ = (a, t) => mix(a > 0 ? tail : aft, a > 0 ? end : fro, t)
  for (const s of [-1, 1]) {
    const pane = (u, t, offset = 0) => [s * (sideX(t) + offset), level(t), mix(sideZ(-1, t), sideZ(1, t), u)]
    sheet((u, t) => pane(u, t), 16, 8, glass, s > 0)
    for (let t of [0, 1]) {
      path((u) => pane(u, t), 0.025, trim)
      path((u) => pane(u, t, 0.023), 0.006, chrome)
    }
    for (let a of [-1, 1]) {
      const r = a > 0 ? 0.049 : 0.038
      path((t) => pane(a > 0 ? 1 : 0, t), r, body)
      if (!suv) {
        sheet(
          (u, t) => {
            const pt = pane(a > 0 ? 1 : 0, t)
            pt[0] += s * u * (0.075 - 0.055 * t)
            pt[2] += a * u * (0.108 - 0.08 * t)
            pt[1] -= (1 - t) * u * 0.048
            return pt
          },
          4,
          12,
          body,
          s !== a,
        )
      }
      for (let t of [0, 1]) {
        let [x, y, z] = pane(a > 0 ? 1 : 0, t)
        round(x, y, z, r * 1.93, r * 1.45, r * 1.63, body, r * 0.68)
      }
      path((t) => pane(a > 0 ? 0.988 : 0.014, t, r * 0.6), 0.019, trim)
    }
    for (let z of suv ? [0.29, 1.45] : [0.267]) {
      path((t) => [s * sideX(t), level(t), z - 0.06 * t], 0.047, trim)
      path((t) => [s * (sideX(t) + 0.046), level(t), z - 0.06 * t], 0.005, chrome)
    }
    for (let z of [aft + 0.121, 0.278, 1.33]) {
      const upper = H - 0.023
      path(
        (t) => {
          const y = mix(z > 1 ? tire + 0.028 : base + 0.062, upper, t)
          const zz =
            z -
            (z > 1
              ? (z - wheelZ + arch + 0.064) * (1 - smooth(t)) + 0.068 * sin(t * PI)
              : 0.063 * sin(PI * t))
          return [s * (flank(zz, y) + 0.002), y, zz]
        },
        0.0037,
        trim,
      )
      if (z > 0) {
        round(s * (W - 0.004), H - 0.133, z - 0.19, 0.024, 0.045, 0.182, trim)
        round(s * (W + 0.016), H - 0.129, z - 0.19, 0.033, 0.035, 0.165, suv ? body : chrome)
      }
    }
    const mz = aft + 0.22
    line([s * (W - 0.09), H + 0.063, mz], [s * (W + 0.096), H + 0.113, mz], 0.032, trim)
    round(s * (W + 0.087), H + 0.126, mz, 0.227, 0.134, 0.146, body, 0.061)
    round(s * (W + 0.087), H + 0.126, mz + 0.061, 0.203, 0.111, 0.041, trim, 0.035)
    round(s * (W + 0.087), H + 0.126, mz + 0.082, 0.176, 0.084, 0.009, steel, 0.021)
    if (suv) {
      round(s * 0.626, top + 0.08, 0.725, 0.054, 0.062, 2.21, steel)
      for (let z of [-0.24, 1.59]) round(s * 0.626, top + 0.044, z, 0.08, 0.106, 0.34, trim)
    }
  }
  for (let a of [-1, 1]) {
    const pane = (u, t) => {
      let f = u * 2 - 1
      return [f * sideX(t), level(t) + 0.042 * (1 - f * f), sideZ(a, t) + a * 0.081 * (1 - f * f)]
    }
    sheet(pane, 20, 10, glass, a < 0)
    for (let t of [0, 1]) path((u) => pane(u, t), 0.031, trim)
    for (let s of [0, 1]) path((t) => pane(s, t), 0.03, body)
    if (detail && a === -1)
      for (let k of [0, 1]) {
        const wiper = (t) => {
          let [x, y, z] = pane(0.062 + k * 0.36 + t * 0.396, 0.12 - 0.064 * t)
          return [x, y + 0.011, z - 0.008]
        }
        path(wiper, 0.008, trim)
        line(pane(0.42 + k * 0.36, 0.02), wiper(0.42), 0.006, trim)
      }
  }
  sheet(
    (u, t) => {
      let f = u * 2 - 1
      return [
        f * sideX(1),
        top - 0.023 + 0.064 * (1 - f * f) + 0.037 * sin(t * PI),
        mix(fro - 0.08 * (1 - f * f), end + 0.08 * (1 - f * f), t),
      ]
    },
    22,
    14,
    body,
    true,
  )
  for (let s of [-1, 1]) line([s * sideX(1), top - 0.029, fro], [s * sideX(1), top - 0.029, end], 0.047, body)
  if (suv) round(0, top - 0.012, 2, 0.768 * W * 2, 0.065, 0.28, body)
  // Interior and rear parcel shelf.
  round(0, H + 0.018, (aft + tail) / 2, sideX(0) * 1.977, 0.049, tail - aft + 0.016, liner)
  for (let z of [0.041, 1.024])
    for (let s of [-1, 1]) {
      round(s * 0.39, H - 0.105, z, 0.526, 0.483, 0.18, cloth, 0.069).rotation.x = 0.17
      round(s * 0.39, H + 0.133, z + 0.037, 0.278, 0.177, 0.147, cloth, 0.053)
    }
  round(0, H + 0.035, aft + 0.167, 1.47, 0.072, 0.51, trim)
  round(0, H + 0.047, tail - 0.17, 1.52, 0.057, 0.54, cloth)
  mesh(new T.TorusGeometry(0.172, 0.016, 6, 24), trim, -0.403, H + 0.078, -0.474, g).rotation.x = -0.42
  round(0, H + 0.052, tail - 0.041, 0.316, 0.048, 0.061, ruby)
  // Faceted lamp clusters. Lens edges wrap into the rear quarters.
  if (!suv) {
    // Recessed dark trunk finish under the lip, with a narrow bright bumper bead.
    sheet(
      (u, t) => {
        const x = (u * 2 - 1) * (0.469 + 0.089 * t),
          y = 0.567 + 0.28 * t
        return [x, y, nose(1, x, y) + 0.0015]
      },
      32,
      12,
      mat(0x17202a, 0.26, 0.66),
    )
    path(
      (u) => {
        const x = (u * 2 - 1) * 0.737
        return [x, 0.527, nose(1, x, 0.527) + 0.045]
      },
      0.009,
      chrome,
      30,
    )
  }
  const lampY = H - 0.201
  for (let s of [-1, 1]) {
    const lamp = (t, v, push) => {
      const y = lampY + (v - 0.47) * 0.212 + 0.037 * t
      return corner(1, s, mix(-0.226 + 0.113 * v, 0.347 - (suv ? 0.109 * (1 - v) : 0), t), y, 0.011 + push)
    }
    sheet((t, v) => lamp(t, v, 0), 16, 5, ruby, s < 0)
    for (let j of [0, 1]) {
      path((u) => lamp(u, j, 0.001), 0.008, trim)
      path((u) => lamp(j, u, 0.001), 0.008, trim)
    }
    for (let j = 0; j < 5; j++)
      path((u) => lamp(0.083 + u * 0.82, 0.19 + j * 0.117, 0.004), 0.005, j === 0 && suv ? white : reflector)
    const front = (t, v) => {
      const y = H - 0.363 + v * 0.149 + 0.133 * t
      return corner(-1, s, mix(-0.245, 0.332, t), y, 0.013)
    }
    sheet(front, 16, 4, white, s > 0)
    if (detail) for (let k = 1; k < 22; k++) path((t) => front(k / 23, t), 0.002, steel, 3)
    for (let v of [0, 1]) path((t) => front(t, v), 0.011, chrome)
    for (let i = 0; i < 2; i++) {
      const [x, y, z] = front(0.136 + 0.285 * i, 0.5)
      rod([x, y, z + 0.015], [x, y, z - 0.021], 0.054, chrome, 0.054, 26, g)
      rod([x, y, z - 0.018], [x, y, z - 0.023], 0.041, steel, 0.041, 26, g)
      rod([x, y, z - 0.023], [x, y, z - 0.026], 0.031, white, 0.031, 26, g)
    }
    if (s === 1 || suv)
      for (let i = 0; i < 2; i++) {
        const x = s * (0.536 + i * 0.094),
          y = base + 0.009
        rod([x, y, L - 0.23], [x, y, L + 0.07], 0.042, chrome, 0.042, 24, g)
        rod([x, y, L + 0.069], [x, y, L + 0.071], 0.036, liner, 0.036, 24, g)
      }
  }
  round(0, 0.391, L + 0.109, 0.389, 0.198, 0.042, trim)
  mesh(new T.PlaneGeometry(0.306, 0.153), plate(number), 0, 0.393, L + 0.132, g)
  if (detail) {
    const letter = {
      E: [[0.74, 1], [0, 1], [0, 0], [0.74, 0], null, [0, 0.5], [0.54, 0.5]],
      3: [
        [0, 0.94],
        [0.56, 1],
        [0.74, 0.75],
        [0.59, 0.53],
        [0.15, 0.5],
        [0.59, 0.47],
        [0.74, 0.22],
        [0.58, 0.01],
        [0, 0.07],
      ],
      5: [
        [0.74, 1],
        [0.05, 1],
        [0, 0.54],
        [0.55, 0.49],
        [0.74, 0.31],
        [0.61, 0.04],
        [0, 0],
      ],
      0: [
        [0.17, 1],
        [0.54, 1],
        [0.73, 0.74],
        [0.73, 0.26],
        [0.54, 0],
        [0.17, 0],
        [0, 0.25],
        [0, 0.76],
        [0.17, 1],
      ],
      4: [
        [0.51, 0],
        [0.51, 1],
        [0, 0.33],
        [0.74, 0.33],
      ],
      M: [
        [0, 0],
        [0, 1],
        [0.42, 0.29],
        [0.8, 1],
        [0.8, 0],
      ],
      L: [
        [0, 1],
        [0, 0],
        [0.72, 0],
      ],
    }
    for (let s of [-1, 1]) {
      let code = suv ? (s < 0 ? 'L' : '4M') : s < 0 ? 'E350' : '4M'
      Array.from(code).forEach((ch, i) => {
        let prev = null
        for (let p of letter[ch]) {
          if (!p) {
            prev = null
            continue
          }
          let x = s * 0.412 + (i + p[0] - code.length * 0.5) * 0.034,
            y = H - 0.142 + p[1] * 0.032
          let next = [x, y, nose(1, x, y) + 0.003]
          if (prev) line(prev, next, 0.003, chrome)
          prev = next
        }
      })
    }
  }
  const crestY = H - 0.14
  for (let a of [-1, 1]) {
    const y = a > 0 ? crestY : H - 0.257,
      z = a * (L + 0.066)
    if (a < 0) {
      round(0, y, z + 0.018, 0.804, 0.287, 0.068, liner)
      for (let i = -3; i <= 3; i++) round(0, y + 0.033 * i, z - 0.021, 0.731, 0.011, 0.016, steel)
      round(0, 0.393, z - 0.044, 0.832, 0.127, 0.081, liner)
    }
    mesh(new T.TorusGeometry(0.033, 0.006, 7, 24), chrome, 0, y, z + a * 0.034, g)
    rod([0, y, z], [0, y, z + a * 0.035], 0.029, trim, 0.029, 24, g)
    for (let i = 0; i < 3; i++)
      line(
        [0, y, z + a * 0.037],
        [0.028 * sin((i * 2 * PI) / 3), y + 0.028 * cos((i * 2 * PI) / 3), z + a * 0.037],
        0.003,
        chrome,
      )
  }
  // Rounded trim and swept surfaces share materials and vertex layouts.
  g.traverse((o) => {
    if (!o.isMesh || o.geometry.index) return
    const n = o.geometry.attributes.position.count
    o.geometry.setIndex(Array.from({ length: n }, (_, i) => i))
  })
  batch(g)
  glass.transparent = true
  glass.depthWrite = false
  g.traverse((o) => {
    if (o.material === glass) o.castShadow = false
  })
  return g
}
export const fleet = [
  [3.24, 0, -11.56, 0, false, 0x8195ac, 'BMA 21S'],
  [9.47, 0.112, -16.7, -PI / 2, true, 0xf3efe4, 'LPJ 429'],
  [8.61, 0.112, -52.6, -PI / 2, false, 0xda0e0a, 'ANX 372'],
  [9.97, 0.112, -69.6, -PI / 2, true, 0x111116, 'JGT 752'],
  [3.19, 0, -76.3, 0, true, 0xb9c0c6, 'DTA 703'],
  [-10, 0.112, 10, PI / 2, false, 0x282a2e, 'CKA 077'],
  [-10, 0.112, -44, PI / 2, true, 0x303541, 'KDP 246'],
  [10, 0.112, 20, -PI / 2, false, 0x92979b, 'HGM 412'],
]
export function cars() {
  fleet.forEach(([x, y, z, yaw, suv, color, number], i) => {
    const g = build(suv, color, number, i < 2)
    g.position.set(x, y, z)
    g.rotation.y = yaw
    if (i === 0) g.scale.set(0.975, 0.995, 1)
    if (i === 2) g.scale.set(1.03, 0.976, 0.948)
    scene.add(g)
    block(x, z, yaw ? 4.81 : 1.88, yaw ? 1.89 : 4.74)
  })
}
