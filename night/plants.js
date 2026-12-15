// Winter garden. All coordinates are metres. Geometry is grouped by stand to
// cull the trees behind the viewer without a draw call for each leaf.
import * as T from 'three/webgpu'
import { mat, mesh, rng, block } from './world.js'

const V = (...p) => new T.Vector3(...p),
  up = V(0, 1, 0)
const TAU = Math.PI * 2
const polar = (a, y = 0) => V(Math.cos(a), y, Math.sin(a))
const side = (v) =>
  V()
    .crossVectors(v, Math.abs(v.y) > 0.95 ? V(1, 0, 0) : up)
    .normalize()

// Tiled grain and small overlapping leaves preserve surface detail when the
// finer shoots shrink below one pixel. Their size follows the metre scale.
function grain(bark) {
  const N = 512,
    data = new Uint8Array(N * N * 4),
    random = rng(bark ? 114 : 115)
  const values = new Float32Array(N * N).fill(0.26)
  for (let k = 0; k < (bark ? 5900 : 11000); k++) {
    const a = N * random(),
      b = N * random(),
      w = bark ? 1 + 2 * random() : 3 + 4 * random(),
      h = bark ? 6 + 19 * random() : 2 + 2 * random()
    const slope = (random() - 0.5) * (bark ? 0.26 : 2),
      shade = 0.23 + 0.77 * random()
    for (let j = -Math.ceil(h); j <= h; j++) {
      const x = a + slope * j
      for (let i = -Math.ceil(w); i <= w; i++) {
        const q = (i / w) ** 2 + (j / h) ** 2
        if (q >= 1) continue
        const idx = ((Math.floor(b + j) + N) % N) * N + ((Math.floor(x + i) + N) % N)
        values[idx] = shade * (1 - 0.52 * q + (0.11 * i) / w)
      }
    }
  }
  for (let i = 0; i < values.length; i++) {
    const value = Math.floor(255 * Math.min(1, values[i] + 0.13 * random()))
    data.set([value, value, value, 255], i * 4)
  }
  const texture = new T.DataTexture(data, N, N)
  texture.wrapS = texture.wrapT = T.RepeatWrapping
  texture.minFilter = T.LinearMipmapLinearFilter
  texture.magFilter = T.LinearFilter
  texture.generateMipmaps = true
  texture.needsUpdate = true
  return texture
}

export function plants() {
  const crownRand = rng(2944),
    rand = rng(4826),
    r = (lo, hi) => lo + (hi - lo) * rand()
  const choose = (a) => a[Math.floor(rand() * a.length)]
  const tint = (c, v) => new T.Color(c).multiplyScalar(v)
  const leaves = mat(0xffffff, 0.93, 0, { vertexColors: true, side: T.DoubleSide })
  const hedge = leaves.clone(),
    bark = leaves.clone()
  hedge.map = grain(false)
  bark.map = grain(true)
  hedge.color.setScalar(1.7)
  bark.color.setScalar(1.83)
  const oak = [0x544329, 0x594432, 0x785435, 0x624634],
    laurel = [0x454d25, 0x3a4c25, 0x3c4427, 0x545e30],
    pine = [0x273027, 0x273525, 0x293425, 0x2a3629]
  const hulls = Array.from({ length: 4 }, (_, i) => new T.IcosahedronGeometry(1, i).attributes.position)
  let pos = [],
    norm = [],
    rgb = [],
    index = []
  function vertex(p, n, c, v) {
    const i = pos.length / 3
    pos.push(p.x, p.y, p.z)
    norm.push(n.x, n.y, n.z)
    rgb.push(c.r * v, c.g * v, c.b * v)
    return i
  }
  function flush(label, shadow = true) {
    if (!pos.length) return
    const geo = new T.BufferGeometry()
    for (const [key, val] of [
      ['position', pos],
      ['normal', norm],
      ['color', rgb],
    ])
      geo.setAttribute(key, new T.Float32BufferAttribute(val, 3))
    geo.setIndex(index)
    const wood = label === 'Winter maple'
    if (shadow) {
      const uv = new Float32Array((pos.length * 2) / 3)
      for (let i = 0, j = 0; i < pos.length; i += 3, j += 2) {
        const [x, y, z] = [pos[i], pos[i + 1], pos[i + 2]]
        uv[j] = x * 0.54 + z * 0.68 + 0.003 * Math.sin(y * 4)
        uv[j + 1] = y * (wood ? 0.35 : 0.64) + (x - z) * (wood ? 0.013 : 0.17)
      }
      geo.setAttribute('uv', new T.BufferAttribute(uv, 2))
    }
    const o = mesh(geo, shadow ? (wood ? bark : hedge) : leaves, 0, 0, 0)
    o.name = label
    o.castShadow = o.receiveShadow = shadow
    pos = []
    norm = []
    rgb = []
    index = []
  }
  // Join elliptical rings to produce continuous, gently tapering limbs.
  function limb(path, base, top, c, sides = 5) {
    let axis = side(path[1].clone().sub(path[0]).normalize())
    const ridges = Array.from({ length: sides }, () => [r(0.85, 1.12), r(0.64, 1.24)])
    for (let j = 0; j < path.length; j++) {
      let v = path[Math.min(j + 1, path.length - 1)]
        .clone()
        .sub(path[Math.max(0, j - 1)])
        .normalize()
      const cross = V().crossVectors(v, axis).normalize()
      axis = V().crossVectors(cross, v)
      const t = j / (path.length - 1),
        radius = base + (top - base) * t
      const start = pos.length / 3
      for (let k = 0; k < sides; k++) {
        const a = (k * TAU) / sides,
          n = axis.clone().multiplyScalar(Math.cos(a)).addScaledVector(cross, Math.sin(a))
        const [width, shade] = ridges[k]
        const i = vertex(path[j].clone().addScaledVector(n, radius * width), n, c, shade)
        if (j > 0) {
          const next = start + ((k + 1) % sides)
          index.push(i - sides, next - sides, i, i, next - sides, next)
        }
      }
    }
  }
  function maple(x, z, h, depth) {
    const wood = tint(0x836952, r(0.68, 1.07))
    const trunk = V(x, 0.04, z),
      crown = V(x + 0.013 * h, 0.254 * h, z - 0.012 * h)
    block(x, z, h * 0.047, h * 0.047)
    limb(
      [
        trunk,
        trunk.clone().lerp(crown, 0.095),
        trunk
          .clone()
          .lerp(crown, 0.66)
          .addScaledVector(polar(r(0, TAU)), h * 0.012),
        crown,
      ],
      0.027 * h,
      0.017 * h,
      wood,
      12,
    )
    for (let i = 0; i < 8; i++) {
      const ray = polar((i * TAU) / 8 + r(-0.22, 0.22))
      limb(
        [
          trunk.clone().addScaledVector(up, h * 0.058),
          trunk
            .clone()
            .addScaledVector(ray, h * 0.029)
            .addScaledVector(up, h * 0.013),
          trunk.clone().addScaledVector(ray, h * r(0.052, 0.106)),
        ],
        h * 0.011,
        0.007,
        wood,
      )
    }
    function grow(p, d, L, radius, k) {
      const steps = k > 2 ? 5 : 3,
        path = [p],
        dirs = []
      for (let i = 0; i < steps; i++) {
        d = d.clone().addScaledVector(polar(r(0, TAU), r(-1, 1)), r(0.09, 0.24))
        d.y += 0.055
        d.normalize()
        p = p.clone().addScaledVector(d, L / steps)
        path.push(p)
        dirs.push(d)
      }
      limb(path, radius, k ? radius * 0.64 : 0.0008, wood, radius > 0.045 ? 8 : radius > 0.015 ? 5 : 3)
      if (k === 0) return
      const theta = r(0, TAU)
      for (let j = 0; j < (k > 1 ? 3 : 2); j++) {
        const at = j === 0 ? steps : j === 1 ? steps - 1 : Math.floor(steps * 0.38)
        const forward = dirs[at - 1]
        const turn = side(forward).applyAxisAngle(forward, theta + 2.4 * j)
        const angle = j === 0 ? r(0.06, 0.42) : r(0.53, 1.09)
        const dir = forward.clone().multiplyScalar(Math.cos(angle)).addScaledVector(turn, Math.sin(angle))
        dir.y = Math.max(dir.y, k > 2 ? -0.33 : -0.58)
        grow(
          path[at],
          dir.normalize(),
          L * (j === 0 ? r(0.68, 0.88) : r(0.52, 0.8)),
          radius * (j === 0 ? 0.69 : 0.47),
          k - 1,
        )
      }
    }
    for (let j = 0; j < 6; j++) {
      const d = polar(j * 2.4 + r(-0.26, 0.26), j === 0 ? 5 : r(0.33, 1.79)).normalize()
      const p = crown.clone().lerp(trunk, r(0.0, 0.09))
      grow(p, d, h * r(0.172, 0.238), h * r(0.01, 0.015), depth)
    }
  }
  // Irregular solid canopy lobes with a darker core and individual shoots.
  function clump(center, sx, sy, sz, color, lod, shoots, detail = false) {
    const phase = r(0, TAU),
      c = tint(color, r(0.71, 1.1)),
      v = hulls[lod]
    const deform = (n) =>
      1 +
      0.063 * Math.sin(n.x * 7 + n.y * 5 + phase) +
      0.059 * Math.cos(n.z * 9 + n.y * 8) +
      0.037 * Math.sin(n.y * 11 - n.z * 7 + phase)
    const point = (n, k) => V(center.x + n.x * sx * k, center.y + n.y * sy * k, center.z + n.z * sz * k)
    for (let j = 0; j < v.count; j++) {
      const n = V().fromBufferAttribute(v, j)
      const i = vertex(point(n, deform(n)), n, c, r(0.31, 0.64) * (0.8 + 0.43 * n.y))
      index.push(i)
    }
    // Small outer boughs break up the silhouette of distant stands.
    if (lod === 0 && sy > 0.75) {
      for (let b = 0; b < 7; b++) {
        const y = crownRand() * 1.27 - 0.28,
          t = crownRand() * TAU,
          u = Math.sqrt(1 - y * y)
        const n = V(Math.cos(t) * u, y, Math.sin(t) * u)
        const offset = point(n, 0.91),
          scale = 0.19 + crownRand() * 0.21
        const face = hulls[0]
        for (let v = 0; v < face.count; v++) {
          const N = V().fromBufferAttribute(face, v)
          const P = V(offset.x + N.x * scale * sx, offset.y + N.y * scale * sy, offset.z + N.z * scale * sz)
          index.push(vertex(P, N, c, 0.43 + 0.25 * N.y))
        }
      }
    }
    for (let j = 0; j < shoots; j++) {
      const a = r(0, TAU),
        y = r(detail ? -0.7 : -1, 1),
        u = Math.sqrt(1 - y * y)
      const n = V(Math.cos(a) * u, y, Math.sin(a) * u)
      const p = point(n, deform(n) * r(0.88, 1.02))
      const tangent = side(n).applyAxisAngle(n, r(0, TAU)),
        normal = V().crossVectors(n, tangent).normalize()
      const dir = n
        .clone()
        .addScaledVector(up, r(0.02, 0.78))
        .addScaledVector(normal, r(-0.68, 0.68))
        .normalize()
      const length = detail ? r(0.048, 0.096) : r(0.072, 0.155) * Math.min(sx, sy, sz)
      const width = length * r(0.15, 0.37),
        lum = r(0.6, 1.34) * (0.94 + 0.43 * y)
      const m = n.clone().addScaledVector(normal, r(-1, 1)).normalize()
      const a1 = vertex(p.clone().addScaledVector(tangent, -width), m, c, lum * 0.52)
      const a2 = vertex(p.clone().addScaledVector(tangent, width), m, c, lum * 0.8)
      const a3 = vertex(p.clone().addScaledVector(dir, length), m, c, lum)
      index.push(a1, a2, a3)
      if (detail) {
        const a4 = vertex(p.clone().addScaledVector(dir, -length * 0.6), m, c, lum * 0.35)
        index.push(a2, a1, a4)
      }
    }
  }
  function forest(x, z, h) {
    const foliage = rand() < 0.64 ? pine : laurel,
      stem = V(x, 0.01, z),
      tip = V(x + r(-1, 1), h * 0.93, z + r(-1, 1))
    const wood = tint(0x4f3725, r(0.54, 0.87)),
      broad = rand() < 0.58
    limb([stem, stem.clone().lerp(tip, 0.56), tip], h * 0.018, 0.042, wood, 6)
    for (let i = 0; i < 11; i++) {
      const a = i * 2.4,
        t = i / 11,
        k = broad ? Math.sin(t * 2.63 + 0.51) : 1 - t * 0.82
      const p = stem.clone().lerp(tip, broad ? 0.53 + t * 0.46 : 0.25 + t * 0.72)
      const branch = p.clone().addScaledVector(polar(a, 0.37), h * r(0.13, 0.21) * k)
      const w = h * r(0.124, 0.207) * (broad ? 1 : k + 0.3)
      limb([p, branch], h * 0.006, 0.026, wood, 3)
      clump(branch, w, w * r(0.71, 1.23), w * 0.92, choose(foliage), 0, 68)
    }
  }
  for (const s of [-1, 1]) {
    for (let z = -114; z <= 64; z += 6) {
      forest(s * r(30, 40), z + r(-2, 2), r(8.2, 16))
      forest(s * r(43, 58), z + r(-2, 2), r(10.5, 18.5))
      if (z % 30 === 0) flush('Woodland', false)
    }
    flush('Woodland', false)
  }
  for (const z of [-121, 67]) {
    for (let x = -34; x <= 34; x += 4) forest(x, z + r(-4, 4), r(6, 13))
    flush('Woodland', false)
  }
  for (let [x, z, h, k] of [
    [5.97, -51, 8.2, 5],
    [-8.75, -13.2, 10.6, 5],
    [-10, -34, 7.3, 4],
    [10.3, 11, 7.4, 4],
    [-9.6, 19, 8.1, 4],
    [-9, -68, 8, 4],
    [9.1, -81, 8.5, 4],
  ]) {
    maple(x, z, h, k)
    flush('Winter maple')
  }
  for (const s of [-1, 1])
    for (let z = -106 + (s > 0 ? 0 : 8); z < 58; z += 18) {
      const details = Math.abs(z + 10) < 52
      for (let i = 0; i < 5; i++) {
        const x = s * r(11.82, 12.23),
          u = z - 6.53 - i * r(1.08, 1.19),
          w = r(0.67, 0.91)
        const h = Math.min(
          s === 1 && z === -16 ? 0.71 : 1.69,
          i === 4 && rand() < 0.56 ? r(1.2, 1.69) : r(0.48, 0.76),
        )
        const color = choose(laurel)
        clump(V(x, 0.11 + h * 0.71, u), w, h, w, color, details ? 3 : 1, details ? 1050 : 130, details)
        block(x, u, 1.31 * w, 1.31 * w)
      }
      if (rand() < 0.74) {
        const x = s * 11.68,
          u = z - 12.73,
          h = Math.min(s === 1 && z === -16 ? 0.81 : 2.9, r(1.39, 2.9))
        clump(
          V(x, h * 0.55, u),
          0.78,
          h * 0.58,
          0.86,
          choose(pine),
          details ? 3 : 1,
          details ? 1150 : 180,
          details,
        )
        block(x, u, 1, 1)
      }
      if ((z === -16 && s === 1) || (z === -34 && s === 1) || rand() < 0.27) {
        const x = s * (s === 1 && (z === -34 || z === -16) ? 13.28 : 10.35),
          u = z - (z === 2 ? 8.31 : s === 1 && z === -16 ? 12.1 : 10.67),
          h = r(1.4, 2.55),
          root = V(x, 0.08, u)
        block(x, u, 0.25, 0.25)
        for (let i = 0; i < 8; i++) {
          const tip = root
            .clone()
            .addScaledVector(polar(i * 2.4), r(0.39, 1.03))
            .addScaledVector(up, h * r(0.58, 1))
          limb(
            [
              root,
              root
                .clone()
                .lerp(tip, 0.42)
                .addScaledVector(polar(i * 1.81), 0.175),
              root
                .clone()
                .lerp(tip, 0.71)
                .addScaledVector(polar(i * 1.23), 0.124),
              tip,
            ],
            0.033,
            0.014,
            new T.Color(0x583626),
          )
          clump(tip, 0.62, 0.77, 0.62, choose(oak), 1, details ? 690 : 88, details)
        }
      }
      flush('Garden')
    }
  // Layer saplings below the bare trunks along both far woodland edges.
  for (const z of [-122, 71]) {
    for (let i = 0; i < 136; i++) {
      const x = r(-28, 28),
        size = r(1.64, 3.12)
      clump(V(x, size * 0.59, z + r(-3, 4)), size, size * r(0.94, 1.57), size, choose(pine), 0, 42)
    }
    flush('Understory', false)
  }
}
