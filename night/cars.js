import { paintNormals } from './carFinish.js'
import { shapeSedan } from './coachwork.js'
import { radialTire, polycarbonate, reflectorBank } from './vehicleDetails.js'
// Meter-scale body shells, drawn in longitudinal sections. Forward is -Z.
import * as T from 'three/webgpu'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { mesh, mat, scene, batch, block, rod, rng } from './world.js'
import {
  attribute,
  positionWorld,
  normalViewGeometry,
  positionViewDirection,
  cameraPosition,
  vec3,
  positionLocal,
  texture,
  vec2,
  color,
  smoothstep,
  fwidth,
  mix as blend,
  uv,
} from 'three/tsl'
const PI = Math.PI,
  { sin, cos, sqrt, abs, min, max, pow } = Math
const smooth = (t) => t * t * (3 - 2 * t),
  mix = (x, y, a) => x + (y - x) * a
const rubber = mat(0x171618, 0.73),
  trim = mat(0x111216, 0.42, 0.22),
  liner = mat(0x08080b),
  steel = mat(0xa4a3a4, 0.31, 0.8)
// Rakić optical constants evaluated at red, green and blue wavelengths.
function conductor(n, k, roughness) {
  const reflectance = n.map((v, i) => ((v - 1) ** 2 + k[i] ** 2) / ((v + 1) ** 2 + k[i] ** 2))
  return mat(new T.Color(...reflectance), roughness, 1)
}
const chrome = conductor([3.535, 2.901, 2.145], [4.348, 4.231, 3.862], 0.171),
  rim = conductor([1.558, 1.015, 0.633], [7.712, 6.627, 5.454], 0.274),
  cloth = mat(0x212227, 0.91)
const ruby = new T.MeshPhysicalMaterial({
    color: 0x760006,
    roughness: 0.155,
    metalness: 0.19,
    clearcoat: 1,
    clearcoatRoughness: 0.075,
    ior: 1.544,
  }),
  garnet = mat(0xba0b13, 0.185, 0.29),
  reflector = mat(0xbe090f, 0.24, 0.23),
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
const mirror = mat(0x11151d, 0.087, 0.893)
function enamel(paint, suv) {
  const shell = new T.MeshPhysicalNodeMaterial({
    color: paint,
    clearcoat: 0.58,
    metalness: suv ? 0.068 : 0.634,
  })
  // Stamped panels are sheets. The normal back-face shadow pass for
  // closed solids would let light through the hood and trunk lip.
  shell.shadowSide = T.DoubleSide
  paintNormals(shell)
  const p = positionLocal
  const coord = vec2(p.x.add(p.z.mul(0.689)), p.y.add(p.x.mul(0.21)).sub(p.z.mul(0.397)))
  const grains = texture(finish, coord.mul(0.65))
  const mottling = texture(finish, coord.mul(0.023)).r
  const streaks = texture(finish, coord.mul(vec2(0.135, 0.012))).r
  const spray = smoothstep(0.18, 0.78, p.y)
    .oneMinus()
    .mul(grains.b.mul(0.73).add(mottling.mul(0.37)).add(streaks.mul(0.13)))
  const base = color(paint)
    .mul(suv ? 1.061 : 0.497)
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
  let coverage = smoothstep(width.mul(-0.55), width.mul(0.55), d.sub(0.0038))
    .oneMinus()
    .mul(width.mul(75).max(1).reciprocal())
    .mul(smoothstep(lower - 0.013, lower, p.y))
    .mul(smoothstep(upper, upper + 0.008, p.y).oneMinus())
    .mul(smoothstep(suv ? 0.84 : 0.76, suv ? 0.872 : 0.793, p.x.abs()))
  if (suv) {
    // Filter the narrow diagonal shut line in millimetres on the curved
    // quarter panel. A tube here disappears between adjacent pixel centres.
    const signed = p.y.sub(0.736).sub(p.z.sub(1.744).mul(0.132 / 0.566))
    const footprint = fwidth(signed).max(0.001)
    const reveal = smoothstep(footprint.mul(-0.5), footprint.mul(0.5), signed.abs().sub(0.003))
      .oneMinus()
      .mul(footprint.mul(94).max(1).reciprocal())
      .mul(smoothstep(1.735, 1.76, p.z))
      .mul(smoothstep(2.28, 2.31, p.z).oneMinus())
      .mul(smoothstep(0.82, 0.887, p.x.abs()))
    coverage = coverage.max(reveal)
  }
  shell.colorNode = dust.add(grains.g.mul(suv ? 0.016 : 0.043)).mul(coverage.mul(0.87).oneMinus())
  // A thin, matte film of road salt on rocker panels and bumper faces
  // scatters warm light back from the road below the clear coat.
  if (!suv) {
    const lowerBody = smoothstep(0.22, 0.37, p.y).mul(smoothstep(0.51, 0.69, p.y).oneMinus())
    shell.metalnessNode = lowerBody.mul(-0.29).add(0.634)
    shell.colorNode = shell.colorNode.add(color(0x373331).mul(lowerBody).mul(spray.add(0.61)))
  }
  // Analytic clearcoat over two narrow rolled edges. Use a continuous
  // cylindrical lobe where the bevel is smaller than the pixel footprint.
  // The half vector shifts with the observer even at grazing incidence.
  if (!suv) {
    const L = vec3(2.86, 8.5, -11.45).sub(positionWorld).normalize()
    const V = cameraPosition.sub(positionWorld).normalize()
    const H = L.add(V).normalize()
    const rear = smoothstep(2.29, 2.345, p.z).mul(smoothstep(0.02, 0.48, V.z))
    const roll = (height, slope, spread) => {
      const u = H.x.sub(p.x.mul(0.219))
      const v = H.y.sub(p.y.sub(height).mul(slope).add(0.835))
      const width = fwidth(p.x).mul(0.12).add(0.0048)
      const ridge = fwidth(p.y)
        .mul(slope * 0.55)
        .add(spread)
      const radius = u.div(width).pow(2).add(v.div(ridge).pow(2))
      return radius
        .add(1)
        .pow(-2)
        .mul(0.0048 * spread)
        .div(width.mul(ridge))
    }
    const lobe = roll(0.583, 8.7, 0.051).add(roll(0.886, 9.1, 0.044).mul(0.82))
    const strip = H.y.sub(p.y.sub(0.589).mul(9.5).add(0.835)).abs()
    const broad = smoothstep(0.014, 0.196, strip).oneMinus().mul(H.x.abs().mul(-1.28).add(1).max(0))
    shell.emissiveNode = vec3(1, 0.901, 0.823)
      .mul(lobe)
      .mul(18)
      .add(vec3(0.166, 0.182, 0.193).mul(broad))
      .mul(rear)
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
    metalness: 0,
    ior: 1.523,
    transmission: 1,
    attenuationDistance: 0.004,
    attenuationColor: suv ? new T.Color(0.087, 0.104, 0.092) : new T.Color(0.54, 0.664, 0.55),
    specularIntensity: 0.87,
  })
  const n = 512
  const traces = new Uint8Array(n * n * 4)
  const random = rng(22140)
  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++) {
      const i = (x + y * n) * 4
      const dx = Math.abs(x - n * 0.5) - 197
      const dy = Math.abs(y - n * 0.5) - 197
      // Radius the black ceramic frit to conceal the adhesive at the corners.
      const edge = 59 - Math.hypot(max(dx, 0), max(dy, 0)) - min(max(dx, dy), 0)
      const frit = edge < 14 || (edge < 23 && x % 3 === 0 && y % 3 === 0)
      traces[i] = frit ? 255 : 0
      traces[i + 1] = y % 36 < 1 && edge > 27 ? 255 : 0
      traces[i + 2] = 255 * random()
      traces[i + 3] = 255
    }
  const mask = new T.DataTexture(traces, n, n, T.RGBAFormat)
  mask.generateMipmaps = true
  mask.minFilter = T.LinearMipmapLinearFilter
  mask.magFilter = T.LinearFilter
  mask.needsUpdate = true
  const detail = texture(mask, uv())
  // The rear heating grid belongs to one UV chart. A Z test would leak
  // conductive traces onto the side windows and clip the top of the grid.
  const grid = detail.g.mul(attribute('rearPane', 'float'))
  const edge = detail.r
  // Snell's law. Divide physical thickness by the cosine INSIDE the slab
  // before Three integrates Beer-Lambert attenuation and samples the exit ray.
  const cosI = normalViewGeometry.dot(positionViewDirection).abs().saturate()
  const cosT = cosI
    .pow2()
    .oneMinus()
    .div(1.523 ** 2)
    .oneMinus()
    .sqrt()
  const front = smoothstep(0.88, 1.35, positionLocal.z.negate())
  pane.thicknessNode = front.mul(0.001).add(0.0038).div(cosT)
  const clear = edge.oneMinus().mul(grid.mul(0.018).oneMinus())
  pane.transmissionNode = clear
  pane.colorNode = blend(
    blend(vec3(0.93, 0.982, 0.963), color(0x563116), grid.mul(0.385)),
    color(0x080806),
    edge,
  )
  pane.roughnessNode = detail.b.mul(0.028).add(0.081).add(edge.mul(0.22))
  return pane
}
function plate(number) {
  const c = document.createElement('canvas')
  c.width = 512
  c.height = 256
  const g = c.getContext('2d')
  g.fillStyle = '#e4e0d8'
  g.fillRect(0, 0, 512, 256)
  const sky = g.createLinearGradient(0, 0, 0, 192)
  sky.addColorStop(0, '#879ebe')
  sky.addColorStop(0.38, '#c5d2dd')
  sky.addColorStop(1, '#efeee2')
  g.fillStyle = sky
  g.fillRect(6, 6, 500, 221)
  g.strokeStyle = '#a29984'
  g.lineWidth = 3
  g.strokeRect(5, 5, 502, 246)
  g.strokeStyle = '#b77b52'
  g.beginPath()
  g.moveTo(223, 116)
  g.lineTo(241, 91)
  g.lineTo(275, 91)
  g.lineTo(293, 116)
  g.lineTo(258, 167)
  g.closePath()
  g.stroke()
  g.fillStyle = '#132433'
  g.textAlign = 'center'
  g.font = 'bold 51px serif'
  g.fillText('ARKANSAS', 256, 54, 304)
  g.font = 'bold 167px monospace'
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
  return mat(0xf3f0e6, 0.36, 0.086, { map, emissiveMap: map, emissive: 0x18191c })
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
    top = suv ? 1.651 : 1.265
  const wheelZ = suv ? 1.472 : 1.401,
    tire = suv ? 0.379 : 0.333,
    base = suv ? 0.262 : 0.174,
    arch = tire + (suv ? 0.048 : 0.041)
  const ends = suv ? [-1.303, 2.192, -0.524, 1.947] : [-1.131, 1.648, -0.414, 1.055]
  const [aft, tail, fro, end] = ends
  // Leave a small planar land between opposite fillets. A radius of half
  // the thickness collapses the center triangles and their UV charts.
  const round = (x, y, z, w, h, d, m, a = 0.018) =>
    mesh(new RoundedBoxGeometry(w, h, d, 1, min(a, 0.493 * min(w, h, d))), m, x, y, z, g)
  const line = (p, q, size, m) => rod(p, q, size, m, size, detail ? 7 : 5, g)
  const path = (f, size, m, n = 14) => {
    const pts = Array.from({ length: n + 1 }, (_, i) => new T.Vector3(...f(i / n)))
    mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts), n, size, detail ? 5 : 3, false), m, 0, 0, 0, g)
  }
  function sheet(func, n, d, m, reverse = false, rearPane = false) {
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
    if (detail && m === glass)
      geo.setAttribute(
        'rearPane',
        new T.BufferAttribute(new Float32Array(p.length / 3).fill(Number(rearPane)), 1),
      )
    geo.setIndex(reverse ? ids.reverse() : ids)
    geo.computeVertexNormals()
    mesh(geo, m, 0, 0, 0, g)
  }
  function tireAssembly(s, z) {
    const hub = W - 0.115,
      diam = suv ? 0.239 : 0.207,
      cy = tire - (detail ? (suv ? 0.011 : 0.009) : 0.003)
    const ring = (x, r, b, m) => {
      let obj = mesh(new T.TorusGeometry(r, b, detail ? 10 : 6, detail ? 48 : 26), m, s * (hub + x), cy, z, g)
      obj.rotation.y = PI / 2
    }
    function drum(x, rad, depth, m) {
      rod([s * (hub + x), cy, z], [s * (hub + x + depth), cy, z], rad, m, rad, detail ? 44 : 22, g)
    }
    if (detail) radialTire(g, s, z, hub, cy, tire, diam, suv)
    else {
      drum(-0.1, tire - 0.038, 0.2, rubber)
      drum(-0.09, tire, 0.18, rubber)
      ring(0.072, tire - 0.036, 0.036, rubber)
      ring(-0.072, tire - 0.036, 0.036, rubber)
    }
    drum(0.098, diam, 0.011, liner)
    drum(0.11, diam * 0.796, 0.002, trim)
    ring(0.117, diam - 0.006, 0.009, chrome)
    ring(0.118, diam, 0.009, rim)
    ring(0.121, diam - 0.015, 0.006, steel)
    drum(0.109, 0.063, 0.027, rim)
    drum(0.136, 0.035, 0.008, steel)
    drum(0.145, 0.023, 0.003, chrome)
    if (detail) {
      ring(0.115, diam - 0.028, 0.004, trim)
      ring(0.113, diam * 0.66, 0.006, liner)
      // Valve neck protrudes from the machined rim bed.
      const angle = z > 0 ? 1.26 : 3.52
      const valveY = cy + (diam - 0.018) * cos(angle)
      const valveZ = z + (diam - 0.018) * sin(angle)
      rod(
        [s * (hub + 0.112), valveY, valveZ],
        [s * (hub + 0.141), valveY, valveZ],
        0.005,
        rubber,
        0.003,
        9,
        g,
      )
      round(s * (hub + 0.114), cy, z + diam * 0.604, 0.021, 0.127, 0.064, trim)
    }
    // Die-cast spokes with a recessed root, machined shoulder and bright lip.
    const count = suv ? 8 : 5
    for (let i = 0; i < count; i++) {
      const a = (i * 2 * PI) / count + (z > 0 ? 0.218 : 0.47)
      function spoke(t, u) {
        const r = mix(0.041, diam - 0.004, t)
        const tangent = (u - 0.5) * (suv ? 0.045 + 0.047 * t : 0.047 + 0.026 * t)
        const depth =
          0.133 +
          0.009 * sin(t * PI) -
          0.016 * t * t -
          0.012 * pow(abs(u * 2 - 1), 4) -
          (suv ? 0.005 * Math.exp(-(((u - 0.5) / 0.18) ** 2)) * sin(t * PI) : 0)
        return [s * (hub + depth), cy + cos(a) * r - sin(a) * tangent, z + sin(a) * r + cos(a) * tangent]
      }
      sheet(spoke, 8, 10, rim, s < 0)
      if (detail) {
        // Side faces give the casting thickness against the brake rotor.
        for (const edge of [0, 1])
          sheet(
            (t, v) => {
              const [x, y, z] = spoke(t, edge)
              return [x - s * 0.017 * v, y, z]
            },
            8,
            1,
            steel,
            s < 0 !== Boolean(edge),
          )
      }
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
    }
  }
  const bevel = (z) =>
    (suv ? 0.203 : 0.179) * (1 - sqrt(max(0, 1 - pow(max(0, (abs(z) - L + 0.31) / 0.31), 2))))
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
    const crown = (suv ? 0.02 : 0.009) * Math.exp(-((fender / 0.121) ** 2))
    const press =
      0.009 * Math.exp(-(((y - H + 0.2 - 0.024 * z) / 0.047) ** 2)) -
      0.016 * Math.exp(-(((y - base - 0.133) / 0.088) ** 2))
    return (
      W +
      crown +
      press -
      bevel(z) -
      (suv ? 0.054 : 0.043) * pow(1 - lower, 6) -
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
  round(0, base + 0.083, 0, W * 1.72, 0.202, 2 * L - 0.406, liner, 0.076)
  round(0, base + 0.088, 0, W * 1.203, 0.206, 2 * L - 0.064, liner, 0.063)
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
    // A closed bumper beam, absorber and lower tray bridge the space from
    // the floor pressing to the wraparound skin. The short transverse
    // members prevent overhead light falling through the trunk corners.
    const shellWidth = 2 * W
    round(0, base + 0.102, a * (L - 0.24), shellWidth - 0.128, 0.194, 0.463, liner, 0.079)
    round(0, base + 0.183, a * (L - 0.074), shellWidth - 0.282, 0.185, 0.193, liner, 0.065)
    round(0, base + 0.028, a * (L - 0.242), shellWidth - 0.209, 0.078, 0.52, liner, 0.039)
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
    const bumperH = suv ? 0.632 : 0.606
    for (let s of [-1, 1]) {
      const wrap = (u, t) => {
        const y = mix(base + 0.005, bumperH, t)
        const q = mix(-flank(m, y), 0.553, u)
        let push = 0.009 + 0.049 * pow(sin(PI * t), 0.36)
        if (!suv) push += 0.014 * Math.exp(-(((t - 0.823) / 0.142) ** 2)) + 0.009 * pow(sin(PI * t), 2)
        if (!suv && a > 0 && t > 0.841) {
          // Drop the lip through the range of upward-facing normals that
          // catch the main streetlight just above the bumper crease.
          const r = (t - 0.841) / 0.159
          push = 0.0616 - 0.0017 * r - 0.058 * r ** 1.81
        }
        push *= 1 - smooth(max(0, (u - 0.88) / 0.12)) * 0.98
        return corner(a, s, q, y, push)
      }
      sheet(wrap, 58, detail && a > 0 ? 72 : 32, body, s !== a)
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
      path((u) => wrap(u, suv ? 0.951 : 0.992), 0.005, suv ? chrome : trim, 48)
      if (!suv && a > 0) {
        path((u) => wrap(u, 0.863), 0.0021, trim, 48)
        path((u) => wrap(u, 0.193), 0.003, trim, 48)
      }
      if (suv && a > 0) {
        // Textured black lower cladding wraps to the wheel opening.
        sheet(
          (u, v) => {
            const [x, y, z] = wrap(u, 0.16 + v * 0.31)
            return [x + s * 0.004, y, z + 0.004]
          },
          48,
          4,
          trim,
          s !== a,
        )
      }
    }
  }
  const roofZs = Array.from({ length: 67 }, (_, i) => L * ((2 * i) / 66 - 1))
  for (let a of [-1, 1]) for (let j = 1; j <= 8; j++) roofZs.push(a * (L - 0.002 * j * j))
  roofZs.push(aft + 0.01, aft + 0.113, tail - 0.01, tail - 0.134)
  roofZs.sort((a, b) => a - b)
  const deck = (b, z) => {
    const x = b * flank(z, cap(z)),
      f = max(0, 1 - (L - abs(z)) / 0.39)
    const ridge = z < aft ? 0.014 * Math.exp(-(((abs(b) - 0.72) / 0.105) ** 2)) * (1 - f * f) : 0
    // Turn the shoulder into the cabin along the inner edge of the seal.
    // This leaves the wells between the seats visible through the glazing.
    const lip = W - (suv ? 0.082 : 0.148)
    const cabin =
      T.MathUtils.smoothstep(z, aft, aft + 0.11) * (1 - T.MathUtils.smoothstep(z, tail - 0.14, tail))
    const inset = 1 - T.MathUtils.smoothstep(abs(x), lip - 0.14, lip - 0.012)
    return [
      x,
      cap(z) - 0.49 * cabin * inset + 0.047 * (1 - (suv ? b * b : b ** 4)) * (1 - f * f) + ridge,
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
  const sideX = (t) => W - (suv ? 0.082 : 0.148) - (suv ? 0.112 : 0.149) * t + 0.012 * sin(t * PI)
  const level = (t) => mix(H + 0.005, top - 0.035, t)
  const roofCurve = (z) => (suv ? 0.043 * (0.66 - ((z - 0.478) / 1.21) ** 2) : 0)
  const sideZ = (a, t) => mix(a > 0 ? tail : aft, a > 0 ? end : fro, t) + 0.036 * a * sin(t * PI)
  for (const s of [-1, 1]) {
    const pane = (u, t, offset = 0) => {
      const z = mix(sideZ(-1, t), sideZ(1, t), u)
      return [s * (sideX(t) + offset), level(t) + roofCurve(z) * t, z]
    }
    sheet((u, t) => pane(u, t), 20, 14, glass, s > 0)
    if (suv) {
      // The rear quarter light ends short of the hatch. Continue painted metal
      // from a radiused gasket around the sloping D-pillar.
      const quarter = (t, u) => {
        const setback = 0.406 - 0.161 * t + 0.066 * pow(abs(t * 2 - 1), 9)
        return [
          s * (sideX(t) + 0.005 + 0.027 * sin(PI * u)),
          level(t) + roofCurve(sideZ(1, t) - setback * (1 - u)) * t,
          sideZ(1, t) - setback * (1 - u),
        ]
      }
      sheet((u, t) => quarter(t, u), 12, 20, body, s > 0)
      path((t) => quarter(t, 0), 0.014, trim, 24)
    }

    for (let t of [0, 1]) {
      path((u) => pane(u, t), 0.017, trim)
      path((u) => pane(u, t, 0.023), 0.006, chrome)
    }
    for (let a of [-1, 1]) {
      const r = a > 0 ? (suv ? 0.03 : 0.014) : 0.032
      if (suv || a < 0) path((t) => pane(a > 0 ? 1 : 0, t), r, body)
      if (!suv && a > 0) {
        // The quarter panel sweeps behind the side glass, around the curved
        // C-pillar and into the black border of the backlight.
        const post = (u, t) => {
          const curve = u * PI * 0.5
          const width = 0.258 - t * 0.172
          const rise = 0.031 + 0.014 * (1 - t)
          const crown = 0.015 + 0.009 * t ** 6
          const x = sideX(t) + rise * cos(curve) - 0.033 * u
          const y = level(t) + crown + 0.005 * u - 0.017 * (1 - t)
          const z = sideZ(1, t) - width + (width + 0.038) * sin(curve)
          return [s * x, y, z]
        }
        sheet(post, 18, 22, body, s > 0)
        path((t) => post(0, t), 0.013, trim, 24)
        path((t) => post(1, t), 0.009, trim, 24)
        sheet(
          (u, t) => {
            const [x, y, z] = post(u, 1)
            return [x - s * t * 0.015, y - 0.034 * t, z - t * 0.033]
          },
          18,
          3,
          body,
          s < 0,
        )
      } else if (!suv) {
        sheet(
          (u, t) => {
            const pt = pane(0, t)
            pt[0] += s * u * (0.075 - 0.055 * t)
            pt[2] -= u * (0.108 - 0.08 * t)
            pt[1] -= (1 - t) * u * 0.048
            return pt
          },
          4,
          12,
          body,
          s > 0,
        )
      }
      for (let t of [0, 1]) {
        let [x, y, z] = pane(a > 0 ? 1 : 0, t)
        round(x, y, z, r * 1.93, r * 1.45, r * 1.63, body, r * 0.68)
      }
      if (a < 0) path((t) => pane(0.014, t, r * 0.6), 0.016, trim)
    }
    if (suv) {
      // Fixed triangular quarter pane immediately aft of the rear passenger door.
      path((t) => [s * (sideX(t) + 0.017), level(t) + roofCurve(1.041) * t, 0.974 + 0.139 * t], 0.013, trim)
      path((t) => [s * (sideX(t) + 0.031), level(t) + roofCurve(1.041) * t, 0.974 + 0.139 * t], 0.003, steel)
    }
    for (let z of suv ? [0.217, 1.283] : [0.267]) {
      path((t) => [s * sideX(t), level(t) + roofCurve(z) * t, z - 0.027 * t], 0.039, trim)
      path((t) => [s * (sideX(t) + 0.039), level(t) + roofCurve(z) * t, z - 0.027 * t], 0.003, chrome)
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
        round(s * cx, H - 0.14, z - 0.19, 0.022, 0.038, 0.165, steel)
        path(
          (t) => [
            s * (cx + 0.01 + 0.024 * sin(t * PI)),
            H - 0.129 + 0.005 * sin(t * PI),
            z - 0.285 + 0.204 * t,
          ],
          0.018,
          suv ? rim : chrome,
          12,
        )
        line([s * (cx + 0.015), H - 0.125, z - 0.29], [s * (cx + 0.015), H - 0.124, z - 0.264], 0.017, chrome)
      }
    }
    const mz = aft + (suv ? 0.18 : 0.24)
    line([s * (W - 0.09), H + 0.063, mz], [s * (W + 0.096), H + 0.113, mz], 0.032, trim)
    mesh(
      new RoundedBoxGeometry(0.211, 0.126, 0.151, 5, 0.059),
      suv ? trim : body,
      s * (W + 0.048),
      H + 0.112,
      mz,
      g,
    )
    mesh(
      new RoundedBoxGeometry(0.201, 0.118, 0.105, 5, 0.044),
      liner,
      s * (W + 0.048),
      H + 0.112,
      mz + 0.037,
      g,
    )
    mesh(new T.SphereGeometry(1, 24, 16), mirror, s * (W + 0.048), H + 0.112, mz + 0.089, g).scale.set(
      0.085,
      0.043,
      0.008,
    )
    if (suv) {
      const rail = (t) => {
        const z = mix(-0.38, 1.789, t)
        return [s * 0.626, top + 0.046 + roofCurve(z) + 0.009 * sin(PI * t), z]
      }
      path(rail, 0.026, steel, 36)
      for (let z of [-0.245, 1.66])
        round(s * 0.626, top + 0.041 + roofCurve(z), z, 0.081, 0.091, 0.292, trim, 0.035).rotation.x =
          z > 0 ? 0.079 : -0.054
    }
  }
  for (let a of [-1, 1]) {
    const pane = (u, t) => {
      let f = u * 2 - 1
      return [
        f * sideX(t),
        level(t) + 0.042 * (1 - f * f) + roofCurve(sideZ(a, t)) * t,
        sideZ(a, t) + a * 0.081 * (1 - f * f),
      ]
    }
    sheet(pane, 20, 10, glass, a < 0, a > 0)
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
    for (let s of [0, 1]) {
      if (suv || a < 0) path((t) => pane(s, t), 0.026, body)
      else {
        // Follow the adhesive at the inner corner. The glass has a longer
        // slant height than the vertical distance between the seals.
        const gasket = (inset, t) => {
          const [x, y, z] = pane(s ? 1 - inset : inset, t)
          return [x, y + 0.011, z + 0.013]
        }
        for (const top of [0, 1]) {
          const rx = top ? 0.095 : 0.055
          const ry = top ? 0.161 : 0.097
          sheet(
            (u, v) => {
              const t = ry * (1 - sin(v * PI * 0.5))
              const inset = 0.016 + rx * (1 - cos(v * PI * 0.5)) * u
              return gasket(inset, top ? 1 - t : t)
            },
            3,
            12,
            liner,
            Boolean(s) === Boolean(top),
          )
        }
      }
    }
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
        top - 0.023 + 0.054 * (1 - f * f) + 0.027 * sin(t * PI) + roofCurve(mix(fro, end, t)),
        mix(fro - 0.08 * (1 - f * f), end + 0.08 * (1 - f * f), t),
      ]
    },
    22,
    14,
    body,
    true,
  )
  for (let s of [-1, 1])
    path(
      (t) => {
        const z = mix(fro, end, t)
        return [s * sideX(1), top - 0.029 + roofCurve(z), z]
      },
      0.03,
      body,
      24,
    )
  if (suv) round(0, top - 0.012, 2, 0.768 * W * 2, 0.065, 0.28, body)
  // Interior and rear parcel shelf.
  round(0, H - 0.41, (aft + tail) / 2, sideX(0) * 1.89, 0.065, tail - aft - 0.05, liner)
  for (const s of [-1, 1]) {
    round(
      s * (sideX(0) - 0.063),
      H - 0.187,
      (aft + tail) * 0.5,
      0.122,
      0.394,
      tail - aft - 0.064,
      liner,
      0.032,
    )
    round(s * 0.382, H - 0.345, -0.156, 0.514, 0.136, 0.458, cloth, 0.066)
    if (suv) round(s * 0.369, H - 0.124, 1.74, 0.457, 0.419, 0.174, cloth, 0.058)
  }
  round(0, H - 0.285, -0.261, 0.236, 0.29, 0.756, liner, 0.055)
  round(0, H - 0.241, 0.897, 1.226, 0.15, 0.461, cloth, 0.051)
  for (let z of [0.041, 1.024])
    for (let s of [-1, 1]) {
      round(s * 0.39, H - 0.105, z, 0.526, 0.483, 0.18, cloth, 0.069).rotation.x = 0.17
      const head = H + (z > 1 ? 0.021 : 0.118)
      mesh(
        new RoundedBoxGeometry(0.248, 0.163, 0.138, 4, 0.064),
        cloth,
        s * 0.423,
        head + (s < 0 ? 0.036 : -0.008),
        z + 0.037,
        g,
      )
      if (detail)
        for (let k of [-1, 1])
          line(
            [s * 0.423 + 0.076 * k, head - 0.071, z + 0.041],
            [s * 0.423 + 0.076 * k, head - 0.124, z + 0.041],
            0.008,
            steel,
          )
    }
  round(0, H - 0.031, aft + 0.233, sideX(0) * 1.88, 0.156, 0.483, trim, 0.056)
  round(-0.398, H + 0.024, aft + 0.397, 0.365, 0.12, 0.234, trim, 0.057)
  round(0, H + 0.025, tail - 0.17, 1.43, 0.052, 0.39, cloth)
  round(0, top - 0.116, fro - 0.029, 0.231, 0.084, 0.069, liner, 0.026)
  line([0, top - 0.101, fro - 0.073], [0, top + 0.016, fro - 0.019], 0.011, trim)
  for (let s of [-1, 1]) round(s * 0.306, top - 0.067, fro + 0.105, 0.345, 0.044, 0.159, liner)
  mesh(new T.TorusGeometry(0.172, 0.016, 6, 24), trim, -0.403, H + 0.078, -0.474, g).rotation.x = -0.42
  line([-0.403, H - 0.059, -0.738], [-0.403, H + 0.081, -0.477], 0.042, trim)
  round(-0.403, H + 0.078, -0.474, 0.131, 0.096, 0.083, trim, 0.033)
  for (const t of [0.12, PI - 0.12, -PI * 0.5])
    line(
      [-0.403, H + 0.078, -0.474],
      [-0.403 + 0.165 * cos(t), H + 0.078 + 0.155 * sin(t), -0.474 - 0.06 * sin(t)],
      0.017,
      trim,
    )
  round(0, H + 0.058, tail - 0.082, 0.214, 0.069, 0.107, trim)
  round(0, H + 0.073, tail - 0.029, 0.173, 0.021, 0.011, ruby)
  // Faceted lamp clusters. Lens edges wrap into the rear quarters.
  if (!suv) {
    // The trunk and light recesses share the same paint. Roll the short
    // return on its trailing edge, catching grazing sky only near the lip.
    sheet(
      (u, v) => {
        const x = (u * 2 - 1) * (0.464 + v * 0.074)
        const y = 0.603 + v * 0.25
        return [x, y, nose(1, x, y) + 0.0018 + 0.009 * pow(v, 6)]
      },
      32,
      14,
      body,
    )
    path(
      (u) => {
        const x = (u * 2 - 1) * 0.476
        return [x, 0.607, nose(1, x, 0.607) + 0.007]
      },
      0.004,
      trim,
      26,
    )
    for (let s of [-1, 1]) {
      // Lower rear splash shield and parking sensor flush with the bumper.
      round(0.409 * s, 0.244, L + 0.067, 0.439, 0.055, 0.06, trim, 0.019)
      if (detail) {
        const x = s * 0.527
        const z = nose(1, x, 0.426) + 0.068
        rod([x, 0.426, z - 0.011], [x, 0.426, z + 0.001], 0.015, trim, 0.015, 24, g)
        rod([x, 0.426, z], [x, 0.426, z + 0.002], 0.012, body, 0.012, 24, g)
      }
    }
  }
  const cover = detail ? polycarbonate() : null
  const lampY = H - (suv ? 0.221 : 0.21)
  for (let s of [-1, 1]) {
    const lamp = (t, v, push) => {
      const y = lampY + (v - 0.47) * (suv ? 0.209 : 0.184) + 0.011 * t - 0.013 * (1 - t) ** 3
      return corner(
        1,
        s,
        mix(-0.192 + 0.126 * v, suv ? 0.453 - 0.219 * (1 - v) : 0.204 - 0.124 * (1 - v), t),
        y,
        0.011 + push + 0.009 * sin(v * PI),
      )
    }
    sheet((t, v) => lamp(t, v, 0), 32, 8, suv ? garnet : ruby, s < 0)
    for (let j of [0, 1]) {
      path((u) => lamp(u, j, 0.001), 0.008, trim)
      path((u) => lamp(j, u, 0.001), 0.008, trim)
    }
    if (detail) {
      // The cover bridges the internal molded prisms. The unlit cells are
      // visible through it, and remain stationary as the highlight travels.
      const window = (u, v) => lamp(u, v, 0.014 + 0.008 * sin(v * PI) * sin(PI * u))
      sheet(window, 44, 11, cover, s < 0)
      for (let j of [0, 1]) {
        sheet((u, v) => lamp(u, j, 0.014 * v), 44, 2, steel, s < 0 !== Boolean(j))
        sheet((u, v) => lamp(j, u, 0.014 * v), 11, 2, trim, s > 0 !== Boolean(j))
        path((t) => window(t, j), 0.004, steel, 40)
        path((t) => window(j, t), 0.003, trim, 20)
      }
    }
    if (suv) {
      sheet((u, v) => lamp(0.018 + u * 0.967, 0.718 + v * 0.192, 0.004), 22, 4, white, s < 0)
      for (let j = 0; j < 4; j++)
        path((t) => lamp(0.052 + t * 0.895, 0.146 + j * 0.147, 0.003), 0.007, reflector, 29)
      if (detail) {
        reflectorBank(sheet, lamp, garnet, s < 0, 0.05, 0.064, 0.88, 0.61, 25, 6)
        reflectorBank(sheet, lamp, rim, s < 0, 0.05, 0.74, 0.87, 0.143, 27, 2)
      }
      for (let i = 1; i < 16; i++) path((t) => lamp(i / 16, 0.746 + 0.153 * t, 0.005), 0.004, chrome, 4)
    } else {
      path((t) => lamp(0.158 + 0.572 * t, 0.377, 0.004), 0.008, reflector, 18)
      path((t) => lamp(0.104 + 0.73 * t, 0.848, 0.003), 0.004, ruby, 18)
      if (detail) {
        // The inner lenticular reflector is enclosed by a narrow mirrored return.
        path((t) => lamp(0.982, t * 0.9 + 0.044, 0.006), 0.004, chrome, 19)
        reflectorBank(sheet, lamp, garnet, s < 0, 0.16, 0.42, 0.563, 0.183, 18, 3)
        reflectorBank(sheet, lamp, ruby, s < 0, 0.079, 0.071, 0.801, 0.203, 23, 3)
      }
    }
    const front = (t, v, relief = 0) => {
      const y = H - (suv ? 0.363 : 0.317) + v * 0.14 + 0.082 * t
      return corner(-1, s, mix(-0.245, 0.349 - 0.068 * (1 - v), t), y, 0.009 + relief)
    }
    sheet((u, v) => front(u, v), 28, 7, detail ? trim : white, s > 0)
    for (let v of [0, 1]) path((t) => front(t, v), 0.009, chrome, 36)
    if (detail) {
      const window = (u, v) => front(u, v, 0.034 + 0.013 * sin(u * PI) * sin(v * PI))
      sheet(window, 42, 12, cover, s > 0)
      for (const k of [0, 1]) {
        sheet((u, v) => front(u, k, 0.034 * v), 40, 2, steel, s > 0 !== Boolean(k))
        sheet((u, v) => front(k, u, 0.034 * v), 15, 2, trim, s < 0 !== Boolean(k))
        path((t) => window(t, k), 0.0048, chrome, 40)
        path((t) => window(k, t), 0.004, trim, 14)
      }
      reflectorBank(sheet, front, rim, s > 0, 0.573, 0.067, 0.292, 0.864, 9, 5)
    }
    for (let i = 0; i < 2; i++) {
      const [x, y, z] = front(0.14 + 0.245 * i, 0.5)
      if (!detail) {
        rod([x, y, z + 0.015], [x, y, z - 0.021], 0.054, chrome, 0.054, 26, g)
        rod([x, y, z - 0.021], [x, y, z - 0.023], 0.042, steel, 0.042, 26, g)
        continue
      }
      // Recessed aluminum reflector bowl. Each segment has a small tilt
      // so that a point on the street does not illuminate all facets at once.
      const radius = i === 0 ? 0.057 : 0.053
      const origin = z - 0.01
      for (let k = 0; k < 20; k++) {
        const sector = (u, v) => {
          const t = ((k + u) * PI) / 10
          const r = radius * (0.21 + 0.79 * v)
          return [x + r * cos(t), y + r * sin(t), origin - 0.014 * v * v + 0.0021 * sin(k * 1.82) * (u - 0.5)]
        }
        sheet(sector, 2, 5, rim)
      }
      const lip = (r, d, b, m) => mesh(new T.TorusGeometry(r, b, 7, 44), m, x, y, origin - d, g)
      lip(radius, 0.014, 0.004, chrome)
      lip(radius * 0.9, 0.013, 0.0021, trim)
      if (i === 0) {
        lip(0.034, 0.018, 0.0035, steel)
        mesh(new T.SphereGeometry(1, 26, 14), mirror, x, y, origin - 0.018, g).scale.set(0.032, 0.032, 0.011)
      } else {
        rod([x, y, z], [x, y, origin - 0.017], 0.012, steel, 0.013, 14, g)
        mesh(new T.SphereGeometry(1, 18, 10), chrome, x, y, origin - 0.017, g).scale.set(0.012, 0.012, 0.006)
      }
    }
    if (detail) {
      // Amber side marker and the coaxial lens inside each fog-light housing.
      const amber = mat(0xb65f1e, 0.22, 0.42)
      sheet(
        (t, v) => {
          const [x, y, z] = front(0.889 + t * 0.106, 0.095 + v * 0.79)
          return [x + s * 0.004, y, z - 0.003]
        },
        6,
        3,
        amber,
        s > 0,
      )
      const fx = s * (suv ? 0.594 : 0.559)
      const fy = suv ? 0.443 : 0.406
      const fz = -L - 0.092
      round(fx, fy, fz + 0.03, 0.232, 0.123, 0.086, trim, 0.043)
      rod([fx, fy, fz], [fx, fy, fz - 0.019], 0.049, chrome, 0.047, 32, g)
      rod([fx, fy, fz - 0.019], [fx, fy, fz - 0.023], 0.041, mirror, 0.041, 32, g)
      mesh(new T.SphereGeometry(1, 18, 10), steel, fx, fy, fz - 0.023, g).scale.set(0.032, 0.032, 0.008)
    }
    if (s === 1 || suv)
      for (let i = 0; i < 2; i++) {
        const x = s * (0.344 + i * 0.08),
          y = base + 0.057
        rod([x, y, L - 0.23], [x, y, L + 0.101], 0.039, chrome, 0.042, 24, g)
        rod([x, y, L + 0.099], [x, y, L + 0.102], 0.034, liner, 0.036, 24, g)
      }
  }
  if (suv) {
    // The stamped hatch surrounds a recessed plate tub below the grab
    // handle. A swept arm clamps the blade to the lower rear glass.
    const lift = (x, y, offset) => [x, y, nose(1, x, y) + offset]
    for (const s of [-1, 1]) {
      path((t) => lift(s * (0.674 - 0.077 * t), 0.658 + 0.443 * t, 0.006), 0.0049, trim, 28)
      path((t) => lift(s * (0.329 - 0.036 * t), 0.651 + 0.234 * t, 0.014), 0.006, body, 26)
      round(0.618 * s, 0.491, L + 0.117, 0.164, 0.031, 0.031, ruby, 0.012)
    }
    path((t) => lift((t - 0.5) * 1.348, 0.659 - 0.012 * sin(t * PI), 0.009), 0.0046, trim, 48)
    round(0, 0.897, L + 0.075, 0.732, 0.057, 0.077, body, 0.022)
    round(0, 0.866, L + 0.082, 0.675, 0.017, 0.077, chrome, 0.008)
    round(0, 0.856, L + 0.074, 0.275, 0.017, 0.046, trim, 0.005)
    round(0, 0.742, L + 0.067, 0.478, 0.194, 0.029, liner, 0.021)
    round(0, 0.742, L + 0.078, 0.342, 0.173, 0.023, trim, 0.009)
    mesh(new T.PlaneGeometry(0.306, 0.153), plate(number), 0, 0.742, L + 0.091, g)
    rod([-0.248, 1.236, 2.251], [-0.248, 1.236, 2.308], 0.026, trim, 0.022, 18, g)
    line([-0.248, 1.236, 2.308], [0.131, 1.268, 2.298], 0.011, trim)
    path((t) => [(t - 0.5) * 0.57 + 0.181, 1.264 + 0.011 * t, 2.299 - 0.034 * t * t], 0.009, trim)
  } else {
    round(0, 0.424, L + 0.129, 0.389, 0.198, 0.042, trim)
    mesh(new T.PlaneGeometry(0.306, 0.153), plate(number), 0, 0.426, L + 0.152, g)
  }
  if (detail) {
    const letter = {
      A: [[0, 0], [0.34, 1], [0.45, 1], [0.8, 0], null, [0.126, 0.36], [0.64, 0.36]],
      T: [[0, 1], [0.8, 1], null, [0.4, 1], [0.4, 0]],
      I: [
        [0.37, 1],
        [0.37, 0],
      ],
      C: [
        [0.76, 0.86],
        [0.62, 1],
        [0.19, 1],
        [0.02, 0.78],
        [0.02, 0.21],
        [0.19, 0],
        [0.62, 0],
        [0.76, 0.13],
      ],
      X: [[0, 0], [0.74, 1], null, [0, 1], [0.74, 0]],
      D: [
        [0, 1],
        [0, 0],
        [0.51, 0],
        [0.74, 0.24],
        [0.74, 0.76],
        [0.51, 1],
        [0, 1],
      ],
      W: [
        [0, 1],
        [0.11, 0],
        [0.19, 0],
        [0.4, 0.64],
        [0.61, 0],
        [0.68, 0],
        [0.8, 1],
      ],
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
      let code = suv ? (s < 0 ? 'XLE' : 'AWD') : s < 0 ? 'E350' : '4MATIC'
      Array.from(code).forEach((ch, i) => {
        let prev = null
        for (let p of letter[ch]) {
          if (!p) {
            prev = null
            continue
          }
          const squeeze = code.length > 4 ? 0.0224 : 0.033
          let x = s * 0.422 + (i + p[0] - code.length * 0.5) * squeeze,
            y = H - 0.126 + p[1] * (code.length > 4 ? 0.023 : 0.029)
          let next = [x, y, nose(1, x, y) + 0.013]
          if (prev) line(prev, next, 0.0024, chrome)
          prev = next
        }
      })
    }
  }
  const crestY = H - 0.14
  for (let a of [-1, 1]) {
    const y = a > 0 ? crestY : H - (suv ? 0.29 : 0.237),
      z = a > 0 ? nose(1, 0, y) - 0.022 : -L - (suv ? 0.051 : 0.077)
    if (a < 0) {
      const inlet = suv ? 0.453 : 0.383
      round(0, y, z + 0.037, 0.804, 0.287, 0.108, liner, 0.032)
      for (let i = -3; i <= 3; i++)
        round(0, y + 0.033 * i, z - 0.023, 0.731, suv ? 0.017 : 0.011, 0.016, steel)
      const lip = -L - 0.139
      round(0, inlet, lip + 0.049, 0.832, 0.143, 0.104, liner, 0.034)
      if (detail) {
        const frame = (t) => {
          const a = t * 2 * PI
          const x = Math.sign(cos(a)) * pow(abs(cos(a)), 0.22)
          const h = Math.sign(sin(a)) * pow(abs(sin(a)), 0.28)
          return [x * (0.398 + h * 0.009), y + 0.151 * h, z - 0.026]
        }
        path(frame, 0.011, chrome, 96)
        for (let k = -10; k <= 10; k++) {
          round(k * 0.034, y, z - 0.019, 0.005, 0.201, 0.008, trim)
          round(k * 0.036, inlet, lip - 0.004, 0.004, 0.104, 0.01, trim)
        }
        for (let k = -2; k <= 2; k++) round(0, inlet + k * 0.019, lip - 0.007, 0.774, 0.004, 0.008, trim)
      }
    }
    if (suv) {
      const badge = z + a * 0.039
      const size = a < 0 ? 1.38 : 1
      const ellipse = (xRadius, yRadius, offset, dz) =>
        path(
          (t) => [
            size * xRadius * sin(t * PI * 2),
            y + size * (offset + yRadius * cos(t * PI * 2)),
            badge + a * dz,
          ],
          0.004,
          chrome,
          40,
        )
      ellipse(0.057, 0.036, 0, 0)
      ellipse(0.046, 0.012, 0.017, 0.001)
      ellipse(0.012, 0.031, -0.001, 0.002)
      mesh(new T.SphereGeometry(1, 22, 12), trim, 0, y, badge - a * 0.017, g).scale.set(
        size * 0.056,
        size * 0.035,
        0.017,
      )
      continue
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
  if (!suv) shapeSedan(g)
  // Batch lamp covers before enabling their transparent render pass.
  if (cover) cover.transparent = true
  glass.transparent = true
  glass.depthWrite = false
  g.traverse((o) => {
    if (o.material === glass || o.material === cover) o.castShadow = false
    if (o.material === cover) o.geometry.computeTangents()
  })
  return g
}
export const fleet = [
  [3.248, 0, -11.56, 0, false, 0x809dbf, 'BMA 21S'],
  [9.58, 0.112, -16.99, -PI / 2, true, 0xede7da, 'LPJ 429'],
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
    if (i === 0) g.scale.set(0.938, 0.978, 1)
    if (i === 2) g.scale.set(1.03, 0.976, 0.948)
    scene.add(g)
    block(x, z, yaw ? 4.81 : 1.88, yaw ? 1.89 : 4.74)
  })
}
