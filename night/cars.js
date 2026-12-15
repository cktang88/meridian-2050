// Meter-scale body shells, drawn in longitudinal sections. Forward is -Z.
import * as T from 'three/webgpu'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { mesh, mat, scene, batch, block, rod, rng } from './world.js'
import { positionLocal, texture, vec2, color, smoothstep, fwidth, mix as blend, uv } from 'three/tsl'
const PI = Math.PI,
  { sin, cos, sqrt, abs, min, max, pow } = Math
const smooth = (t) => t * t * (3 - 2 * t),
  mix = (x, y, a) => x + (y - x) * a
const rubber = mat(0x171618, 0.73),
  trim = mat(0x111216, 0.42, 0.22),
  liner = mat(0x08080b),
  steel = mat(0xa4a3a4, 0.31, 0.8)
const chrome = mat(0xd3d6dc, 0.16, 0.91),
  rim = mat(0xd8d6d3, 0.207, 0.56),
  cloth = mat(0x212227, 0.91)
const ruby = mat(0x850005, 0.16, 0.24, { emissive: 0x1a0002 }),
  reflector = mat(0x890505, 0.21, 0.27, { emissive: 0x240002 }),
  white = mat(0xadb5ba, 0.17, 0.54)
// Independent channels for clear-coat variation, aluminum flake and road dust.
// Local position keeps the finish continuous across adjacent swept panels.
function finishTexture() {
  const n = 512,
    seed = rng(49140)
  const pixels = new Uint8Array(n * n * 4)
  for (let i = 0; i < pixels.length; i += 4) {
    pixels[i] = 255 * seed()
    pixels[i + 1] = seed() > 0.918 ? 255 : 0
    pixels[i + 2] = 255 * seed() ** 12
    pixels[i + 3] = 255
  }
  const map = new T.DataTexture(pixels, n, n, T.RGBAFormat)
  map.wrapS = map.wrapT = T.RepeatWrapping
  map.generateMipmaps = true
  map.minFilter = T.LinearMipmapLinearFilter
  map.magFilter = T.LinearFilter
  map.needsUpdate = true
  return map
}
const finish = finishTexture()
function enamel(paint, suv) {
  const shell = new T.MeshPhysicalNodeMaterial({
    color: paint,
    clearcoat: 0.58,
    metalness: suv ? 0.068 : 0.634,
  })
  const p = positionLocal
  const coord = vec2(p.x.add(p.z.mul(0.689)), p.y.add(p.x.mul(0.21)).sub(p.z.mul(0.397)))
  const grains = texture(finish, coord.mul(0.65))
  const mottling = texture(finish, coord.mul(0.023)).r
  const streaks = texture(finish, coord.mul(vec2(0.135, 0.012))).r
  const spray = smoothstep(0.18, 0.78, p.y)
    .oneMinus()
    .mul(grains.b.mul(0.73).add(mottling.mul(0.37)).add(streaks.mul(0.13)))
  const base = color(paint)
    .mul(suv ? 1.061 : 0.658)
    .mul(grains.r.mul(0.068).add(0.966))
  const dust = blend(base, color(0x897565), spray.mul(0.39))
  // Filter the door reveals against the pixel footprint. Thin geometry here
  // aliases into dotted lines when viewed across the street.
  const lower = suv ? 0.324 : 0.236,
    upper = suv ? 1.17 : 0.931
  const t = p.y
    .sub(lower)
    .div(upper - lower)
    .clamp()
  const arc = t.mul(PI).sin()
  const line = p.z.add(arc.mul(0.048))
  const front = line.add(suv ? 1.224 : 1.01)
  const mid = line.sub(suv ? 0.23 : 0.267)
  const back = p.z
    .sub(1.33)
    .add(arc.mul(0.068))
    .add(
      smoothstep(0, 1, t)
        .oneMinus()
        .mul(suv ? 0.368 : 0.386),
    )
  const d = front.abs().min(mid.abs()).min(back.abs())
  const width = fwidth(p.z).add(fwidth(p.y).mul(0.23)).max(0.002)
  const coverage = smoothstep(width.mul(-0.55), width.mul(0.55), d.sub(0.0038))
    .oneMinus()
    .mul(width.mul(75).max(1).reciprocal())
    .mul(smoothstep(lower - 0.013, lower, p.y))
    .mul(smoothstep(upper, upper + 0.008, p.y).oneMinus())
    .mul(smoothstep(suv ? 0.84 : 0.76, suv ? 0.872 : 0.793, p.x.abs()))
  shell.colorNode = dust.add(grains.g.mul(suv ? 0.016 : 0.043)).mul(coverage.mul(0.87).oneMinus())
  // A thin, matte film of road salt on rocker panels and bumper faces
  // scatters warm light back from the road below the clear coat.
  if (!suv) {
    const lowerBody = smoothstep(0.22, 0.37, p.y).mul(smoothstep(0.51, 0.69, p.y).oneMinus())
    shell.emissiveNode = color(0x261f19).mul(lowerBody).mul(spray.add(0.72))
    shell.metalnessNode = lowerBody.mul(-0.17).add(0.634)
  }
  shell.clearcoatNode = coverage.oneMinus().mul(0.58)
  shell.roughnessNode = mottling.mul(0.049).add(0.228).add(spray.mul(0.17)).add(grains.r.mul(0.043))
  shell.clearcoatRoughnessNode = grains.r.mul(0.054).add(0.115).add(streaks.mul(0.042)).add(spray.mul(0.18))
  return shell
}
function heatedGlass(suv) {
  const pane = new T.MeshPhysicalNodeMaterial({
    color: suv ? 0x081019 : 0x1f302b,
    side: T.DoubleSide,
    metalness: 0.008,
    ior: 1.21,
    specularIntensity: 0.105,
  })
  const n = 512
  const traces = new Uint8Array(n * n * 4)
  const random = rng(22140)
  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++) {
      const i = (x + y * n) * 4
      const edge = Math.min(x, y, n - x, n - y)
      const frit = edge < 14 || (edge < 23 && x % 3 === 0 && y % 3 === 0)
      traces[i] = frit ? 255 : 0
      traces[i + 1] = y % 36 < 2 && edge > 27 ? 255 : 0
      traces[i + 2] = 255 * random()
      traces[i + 3] = 255
    }
  const mask = new T.DataTexture(traces, n, n, T.RGBAFormat)
  mask.generateMipmaps = true
  mask.minFilter = T.LinearMipmapLinearFilter
  mask.magFilter = T.LinearFilter
  mask.needsUpdate = true
  const detail = texture(mask, uv())
  const grid = detail.g.mul(smoothstep(suv ? 2.01 : 1.09, suv ? 2.1 : 1.13, positionLocal.z))
  const edge = detail.r
  const tint = blend(color(suv ? 0x080c13 : 0x1c2b27), color(0x07080a), edge)
  pane.colorNode = blend(tint, color(0x564733), grid.mul(0.47))
  pane.roughnessNode = detail.b.mul(0.053).add(0.205)
  pane.opacityNode = edge
    .mul(0.5)
    .add(grid.mul(0.137))
    .add(suv ? 0.934 : 0.642)
    .clamp()
  return pane
}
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
  return mat(0xf3f0e6, 0.38, 0.16, { map, emissiveMap: map, emissive: 0x211e1a })
}
function build(suv, paint, number, detail) {
  const g = new T.Group()
  const body = detail
    ? enamel(paint, suv)
    : new T.MeshPhysicalMaterial({
        color: paint,
        roughness: 0.31,
        metalness: suv ? 0.21 : 0.61,
        clearcoat: 0.49,
        clearcoatRoughness: 0.21,
      })
  const glass = detail
    ? heatedGlass(suv)
    : new T.MeshPhysicalMaterial({
        color: suv ? 0x0b121b : 0x1d2d29,
        roughness: 0.28,
        metalness: 0,
        ior: 1.13,
        specularIntensity: 0.11,
        side: T.DoubleSide,
        opacity: suv ? 0.91 : 0.63,
      })
  const W = suv ? 0.96 : 0.863,
    L = suv ? 2.43 : 2.35,
    H = suv ? 1.17 : 0.931,
    top = suv ? 1.675 : 1.274
  const wheelZ = suv ? 1.44 : 1.367,
    tire = suv ? 0.373 : 0.318,
    base = suv ? 0.262 : 0.174,
    arch = tire + 0.041
  const ends = suv ? [-1.345, 2.23, -0.47, 1.965] : [-1.131, 1.697, -0.414, 1.011]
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
      diam = suv ? 0.233 : 0.207,
      cy = tire - 0.003
    const ring = (x, r, b, m) => {
      let obj = mesh(new T.TorusGeometry(r, b, detail ? 10 : 6, detail ? 48 : 26), m, s * (hub + x), cy, z, g)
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
    drum(0.11, diam * 0.796, 0.002, trim)
    ring(0.117, diam - 0.006, 0.009, chrome)
    ring(0.118, diam, 0.009, rim)
    ring(0.121, diam - 0.015, 0.006, steel)
    drum(0.109, 0.063, 0.027, rim)
    drum(0.136, 0.035, 0.008, steel)
    drum(0.145, 0.023, 0.003, chrome)
    if (detail) {
      ring(0.105, tire - 0.045, 0.003, trim)
      ring(0.109, tire - 0.052, 0.002, trim)
      ring(0.111, diam + 0.014, 0.003, rubber)
      ring(0.115, diam - 0.028, 0.004, trim)
      ring(0.113, diam * 0.66, 0.006, liner)
      for (let k = -2; k <= 2; k++) ring(0.035 * k, tire - 0.002, 0.004, trim)
      round(s * (hub + 0.114), cy, z + diam * 0.604, 0.021, 0.127, 0.064, trim)
    }
    // Die-cast spokes with a recessed root, machined shoulder and bright lip.
    const count = suv ? 8 : 5
    for (let i = 0; i < count; i++) {
      const a = (i * 2 * PI) / count + (z > 0 ? 0.218 : 0.47)
      function spoke(t, u) {
        const r = mix(0.041, diam - 0.004, t)
        const tangent = (u - 0.5) * (suv ? 0.038 + 0.031 * t : 0.047 + 0.026 * t)
        const depth = 0.132 + 0.007 * sin(t * PI) - 0.016 * t * t - 0.014 * pow(abs(u * 2 - 1), 4)
        return [s * (hub + depth), cy + cos(a) * r - sin(a) * tangent, z + sin(a) * r + cos(a) * tangent]
      }
      sheet(spoke, 7, 6, rim, s < 0)
      for (let edge of [0, 1]) {
        path((t) => spoke(t, edge), 0.0045, steel, 7)
        path((t) => spoke(t, edge ? 0.88 : 0.12), 0.002, chrome, 7)
      }
    }
    if (detail) {
      for (let i = 0; i < 5; i++) {
        const a = (i * 2 * PI) / 5
        const p = (x) => [s * (hub + x), cy + cos(a) * 0.044, z + sin(a) * 0.044]
        rod(p(0.136), p(0.148), 0.012, liner, 0.012, 10, g)
        rod(p(0.148), p(0.151), 0.0075, chrome, 0.0075, 6, g)
      }
      // Shoulder blocks across the tire and a sidewall bead catch grazing light.
      ring(0.103, tire - 0.03, 0.002, rubber)
      sheet(
        (t, u) => {
          const a = 2 * PI * t + 0.066 * abs(u - 0.5)
          const r = tire + 0.0019 * cos(t * 2 * PI * 58) - 0.003 * (u - 0.5) ** 2
          return [s * (hub + 0.174 * (u - 0.5)), cy + r * cos(a), z + r * sin(a)]
        },
        232,
        4,
        rubber,
        s < 0,
      )
    }
  }
  const bevel = (z) => 0.22 * (1 - sqrt(max(0, 1 - pow(max(0, (abs(z) - L + 0.31) / 0.31), 2))))
  const roll = (z) => {
    const hood = max(0, (-z - 1.072) / (L - 1.072))
    const trunk = max(0, (z - tail) / (L - tail))
    return (
      (suv ? 0.094 * hood + 0.042 * hood ** 3 + 0.06 * hood ** 9 : 0.082 * hood + 0.045 * hood ** 4) +
      (suv ? 0.03 : 0.027) * trunk ** 2
    )
  }
  const cap = (z) =>
    H - roll(z) - 0.042 * (1 - sqrt(max(0, 1 - pow(max(0, (abs(z) - L + 0.048) / 0.048), 2))))
  const flank = (z, y) => {
    const lower = max(0, min(1, (H - y) / (0.52 * H)))
    const fender = Math.hypot(abs(z) - wheelZ, max(0, y - tire)) - arch
    const crown = (suv ? 0.028 : 0.015) * Math.exp(-((fender / 0.121) ** 2))
    const press =
      0.009 * Math.exp(-(((y - H + 0.2 - 0.024 * z) / 0.047) ** 2)) -
      0.016 * Math.exp(-(((y - base - 0.133) / 0.088) ** 2))
    return (
      W +
      crown +
      press -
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
      16,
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
      // Blackened rear face of the wheel housing behind the suspension.
      round(s * (W - 0.275), tire + 0.171, wz, 0.068, arch + 0.187, arch * 2 + 0.03, liner)
      const edge = (t, offset = 0) => {
        const radius = arch + offset
        const y = tire + sin(t * PI) * radius
        const z = wz + cos(t * PI) * radius
        return [s * (flank(z, y) + 0.005), y, z]
      }
      // Rolled arch lip over a dark, recessed wheel well.
      path((t) => edge(t), suv ? 0.012 : 0.006, trim, 42)
      sheet(
        (u, t) => {
          let [x, y, z] = edge(u, 0.044 * t)
          return [x + s * (0.013 * sin(PI * t) - 0.006 * t), y, z]
        },
        48,
        7,
        body,
        s < 0,
      )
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
          s * (flank(wz + a * arch, tire) - 0.03),
          (tire + base) / 2,
          wz + a * arch,
          0.07,
          tire - base + 0.016,
          0.036,
          suv ? trim : body,
        )
    }
    round(s * (W - 0.048), base + 0.02, 0, 0.105, 0.082, 2 * (wheelZ - arch), suv ? trim : body)
    if (suv) {
      round(s * (W - 0.002), base - 0.036, 0, 0.122, 0.04, 1.98, steel)
      round(s * (W - 0.012), base - 0.006, 0, 0.138, 0.021, 1.964, trim)
      for (let z of [-0.67, 0.67]) round(s * (W - 0.125), base - 0.06, z, 0.26, 0.035, 0.058, liner)
    }
    path(
      (t) => {
        const z = (wheelZ - arch - 0.038) * (2 * t - 1)
        const y = base + 0.095 + 0.009 * z
        return [s * (flank(z, y) + 0.002), y, z]
      },
      0.009,
      suv ? steel : body,
      24,
    )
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
    const bumperH = suv ? 0.612 : 0.615
    for (let s of [-1, 1]) {
      const wrap = (u, t) => {
        const y = mix(base + 0.005, bumperH, t)
        const q = mix(-flank(m, y), 0.553, u)
        let push = 0.009 + 0.049 * pow(sin(PI * t), 0.36)
        if (!suv) push += 0.018 * Math.exp(-(((t - 0.796) / 0.118) ** 2)) + 0.011 * pow(sin(PI * t), 2)
        push *= 1 - smooth(max(0, (u - 0.88) / 0.12)) * 0.98
        return corner(a, s, q, y, push)
      }
      sheet(wrap, 48, 18, body, s !== a)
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
      path((u) => wrap(u, suv ? 0.945 : 0.992), 0.006, suv ? chrome : trim, 48)
    }
  }
  const roofZs = Array.from({ length: 67 }, (_, i) => L * ((2 * i) / 66 - 1))
  for (let a of [-1, 1]) for (let j = 1; j <= 8; j++) roofZs.push(a * (L - 0.002 * j * j))
  roofZs.sort((a, b) => a - b)
  const deck = (b, z) => {
    const x = b * flank(z, cap(z)),
      f = max(0, 1 - (L - abs(z)) / 0.39)
    const ridge = z < aft ? 0.014 * Math.exp(-(((abs(b) - 0.72) / 0.105) ** 2)) * (1 - f * f) : 0
    return [
      x,
      cap(z) + 0.047 * (1 - b * b) * (1 - f * f) + ridge,
      z + Math.sign(z) * 0.026 * f * f * (1 - b * b),
    ]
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
  const level = (t) => mix(H + 0.005, top - 0.035, t)
  const sideZ = (a, t) => mix(a > 0 ? tail : aft, a > 0 ? end : fro, t) + 0.036 * a * sin(t * PI)
  for (const s of [-1, 1]) {
    const pane = (u, t, offset = 0) => [s * (sideX(t) + offset), level(t), mix(sideZ(-1, t), sideZ(1, t), u)]
    sheet((u, t) => pane(u, t), 20, 14, glass, s > 0)
    if (suv) {
      // The rear quarter light ends short of the hatch. Continue painted metal
      // from a radiused gasket around the sloping D-pillar.
      const quarter = (t, u) => {
        const setback = 0.311 - 0.119 * t + 0.055 * pow(abs(t * 2 - 1), 9)
        return [s * (sideX(t) + 0.005 + 0.027 * sin(PI * u)), level(t), sideZ(1, t) - setback * (1 - u)]
      }
      sheet((u, t) => quarter(t, u), 12, 20, body, s > 0)
      path((t) => quarter(t, 0), 0.014, trim, 24)
    }

    for (let t of [0, 1]) {
      path((u) => pane(u, t), 0.017, trim)
      path((u) => pane(u, t, 0.023), 0.006, chrome)
    }
    for (let a of [-1, 1]) {
      const r = a > 0 ? 0.037 : 0.033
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
      if (!suv || a < 0) path((t) => pane(a > 0 ? 0.988 : 0.014, t, r * 0.6), 0.016, trim)
    }
    for (let z of suv ? [0.23, 1.36] : [0.267]) {
      path((t) => [s * sideX(t), level(t), z - 0.06 * t], 0.039, trim)
      path((t) => [s * (sideX(t) + 0.039), level(t), z - 0.06 * t], 0.003, chrome)
    }
    for (let z of [aft + 0.121, 0.278, 1.33]) {
      const upper = H - 0.005
      if (!detail)
        path(
          (t) => {
            const y = mix(base + 0.062, upper, t)
            const zz =
              z -
              (z > 1
                ? (z - wheelZ + arch + 0.064) * (1 - smooth(t)) + 0.068 * sin(t * PI)
                : 0.063 * sin(PI * t))
            return [s * (flank(zz, y) + 0.002), y, zz]
          },
          0.0032,
          trim,
          48,
        )
      if (z > 0) {
        const cx = flank(z - 0.19, H - 0.14)
        round(s * cx, H - 0.14, z - 0.19, 0.022, 0.028, 0.159, trim)
        path(
          (t) => [
            s * (cx + 0.01 + 0.024 * sin(t * PI)),
            H - 0.129 + 0.005 * sin(t * PI),
            z - 0.285 + 0.204 * t,
          ],
          0.018,
          suv ? body : chrome,
          12,
        )
        line([s * (cx + 0.015), H - 0.125, z - 0.29], [s * (cx + 0.015), H - 0.124, z - 0.264], 0.017, chrome)
      }
    }
    const mz = aft + 0.22
    line([s * (W - 0.09), H + 0.063, mz], [s * (W + 0.096), H + 0.113, mz], 0.032, trim)
    mesh(new RoundedBoxGeometry(0.227, 0.134, 0.151, 4, 0.059), body, s * (W + 0.087), H + 0.126, mz, g)
    mesh(new RoundedBoxGeometry(0.207, 0.11, 0.083, 4, 0.04), trim, s * (W + 0.087), H + 0.126, mz + 0.037, g)
    mesh(new T.SphereGeometry(1, 24, 16), steel, s * (W + 0.087), H + 0.126, mz + 0.076, g).scale.set(
      0.085,
      0.043,
      0.008,
    )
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
    // Seal the windshield base to the compound curvature of the hood and deck.
    sheet(
      (u, t) => {
        const [x, y, z] = pane(u, 0)
        const low = deck(x / flank(z, cap(z)), z)
        return [x, mix(low[1] - 0.018, y, t), z + a * (1 - t) * 0.02]
      },
      32,
      2,
      trim,
      a < 0,
    )
    for (let t of [0, 1]) path((u) => pane(u, t), 0.014, trim)
    path(
      (u) => {
        const [x, y, z] = pane(u, 0)
        return [x, y - 0.002, z + a * 0.013]
      },
      0.004,
      steel,
      32,
    )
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
        top - 0.023 + 0.054 * (1 - f * f) + 0.032 * sin(t * PI),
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
  round(0, H + 0.008, (aft + tail) / 2, sideX(0) * 1.96, 0.049, tail - aft - 0.021, liner)
  for (let z of [0.041, 1.024])
    for (let s of [-1, 1]) {
      round(s * 0.39, H - 0.105, z, 0.526, 0.483, 0.18, cloth, 0.069).rotation.x = 0.17
      const head = H + (z > 1 ? 0.083 : 0.145)
      mesh(new RoundedBoxGeometry(0.254, 0.178, 0.153, 3, 0.07), cloth, s * 0.39, head, z + 0.037, g)
      if (detail)
        for (let k of [-1, 1])
          line(
            [s * 0.39 + 0.076 * k, head - 0.071, z + 0.041],
            [s * 0.39 + 0.076 * k, head - 0.124, z + 0.041],
            0.008,
            steel,
          )
    }
  round(0, H + 0.035, aft + 0.167, 1.47, 0.072, 0.51, trim)
  round(0, H + 0.025, tail - 0.17, 1.43, 0.052, 0.39, cloth)
  round(0, top - 0.091, fro - 0.029, 0.213, 0.074, 0.059, trim, 0.026)
  line([0, top - 0.081, fro - 0.073], [0, top + 0.016, fro - 0.019], 0.011, trim)
  for (let s of [-1, 1]) round(s * 0.306, top - 0.014, fro + 0.018, 0.345, 0.044, 0.159, liner)
  mesh(new T.TorusGeometry(0.172, 0.016, 6, 24), trim, -0.403, H + 0.078, -0.474, g).rotation.x = -0.42
  round(0, H + 0.058, tail - 0.082, 0.214, 0.069, 0.107, trim)
  round(0, H + 0.073, tail - 0.029, 0.173, 0.021, 0.011, ruby)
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
      mat(0x1f2a39, 0.22, 0.74),
    )
    path(
      (u) => {
        const x = (u * 2 - 1) * 0.649
        return [x, 0.576, nose(1, x, 0.576) + 0.061]
      },
      0.009,
      chrome,
      30,
    )
  }
  const lampY = H - 0.214
  for (let s of [-1, 1]) {
    const lamp = (t, v, push) => {
      const y = lampY + (v - 0.47) * (suv ? 0.195 : 0.211) + 0.023 * t - 0.021 * (1 - t) ** 3
      return corner(
        1,
        s,
        mix(-0.204 + 0.129 * v, 0.347 - (suv ? 0.109 * (1 - v) : 0), t),
        y,
        0.011 + push + 0.009 * sin(v * PI),
      )
    }
    sheet((t, v) => lamp(t, v, 0), 16, 5, ruby, s < 0)
    for (let j of [0, 1]) {
      path((u) => lamp(u, j, 0.001), 0.008, trim)
      path((u) => lamp(j, u, 0.001), 0.008, trim)
    }
    if (suv) {
      sheet((u, v) => lamp(0.018 + u * 0.967, 0.718 + v * 0.192, 0.004), 22, 4, white, s < 0)
      for (let j = 0; j < 4; j++)
        path((t) => lamp(0.052 + t * 0.895, 0.146 + j * 0.147, 0.003), 0.009, reflector, 25)
      for (let i = 1; i < 16; i++) path((t) => lamp(i / 16, 0.746 + 0.153 * t, 0.005), 0.004, chrome, 4)
    } else {
      path((t) => lamp(0.158 + 0.572 * t, 0.377, 0.004), 0.006, reflector, 18)
      path((t) => lamp(0.104 + 0.73 * t, 0.848, 0.003), 0.005, ruby, 18)
    }
    const front = (t, v) => {
      const y = H - 0.363 + v * 0.14 + 0.11 * t
      return corner(-1, s, mix(-0.245, 0.349 - 0.068 * (1 - v), t), y, 0.012)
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
  round(0, 0.409, L + 0.129, 0.389, 0.198, 0.042, trim)
  mesh(new T.PlaneGeometry(0.306, 0.153), plate(number), 0, 0.411, L + 0.152, g)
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
  [3.265, 0, -11.56, 0, false, 0x809dbf, 'BMA 21S'],
  [9.53, 0.112, -16.99, -PI / 2, true, 0xede7da, 'LPJ 429'],
  [9.03, 0.112, -52.6, -PI / 2, false, 0x890f09, 'ANX 372'],
  [8.22, 0.112, -69.6, -PI / 2, true, 0x111116, 'JGT 752'],
  [3.19, 0, -76.3, 0, true, 0x918e82, 'DTA 703'],
  [-10, 0.112, 10, PI / 2, false, 0x282a2e, 'CKA 077'],
  [10, 0.112, 20, -PI / 2, false, 0x92979b, 'HGM 412'],
]
export function cars() {
  fleet.forEach(([x, y, z, yaw, suv, color, number], i) => {
    const g = build(suv, color, number, i < 2)
    g.position.set(x, y, z)
    g.rotation.y = yaw
    if (i === 0) g.scale.set(0.953, 0.978, 1)
    if (i === 2) g.scale.set(1.03, 0.976, 0.948)
    scene.add(g)
    block(x, z, yaw ? 4.81 : 1.88, yaw ? 1.89 : 4.74)
  })
}
