// Winter garden. All coordinates are metres. Geometry is grouped by stand to
// cull the trees behind the viewer without a draw call for each leaf.
import * as T from 'three/webgpu'
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js'
import { mesh, rng, block } from './world.js'
import { normalMap, texture, vec2 } from 'three/tsl'
import { barkMaps } from './plantRelief.js'
import { LeafMaterial } from './leaf.js'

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
function grain() {
  const N = 512,
    data = new Uint8Array(N * N * 4),
    random = rng(115)
  const values = new Float32Array(N * N).fill(0.26)
  for (let k = 0; k < 11000; k++) {
    const a = N * random(),
      b = N * random(),
      w = 3 + 4 * random(),
      h = 2 + 2 * random()
    const slope = (random() - 0.5) * 2,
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

// Density of leaf clusters at scales below a single shoot. The texture wraps
// all the way around each 3D crown. Layers of foliage remain visible through
// holes where no leaf overlaps its neighbours.
function leafDensity(texture, forest) {
  const { data, width: N } = texture.image
  const random = rng(forest ? 12635 : 9856),
    density = new Float32Array(N * N)
  for (const step of [8, 16, 32, 64, 128, 256]) {
    const field = Float32Array.from({ length: step * step }, () => random() - 0.5)
    for (let j = 0; j < N; j++) {
      const y = (j * step) / N,
        row = Math.floor(y),
        v = y - row
      const a = row * step,
        b = ((row + 1) % step) * step
      for (let i = 0; i < N; i++) {
        const x = (i * step) / N,
          l = Math.floor(x),
          r = (l + 1) % step,
          u = x - l
        density[j * N + i] +=
          ((field[a + l] * (1 - u) + field[a + r] * u) * (1 - v) +
            (field[b + l] * (1 - u) + field[b + r] * u) * v) *
          (step === 8 ? 0.51 : 1)
      }
    }
  }
  for (let i = 0; i < N * N; i++) {
    const a = i * 4
    const q = density[i] + data[a] / 255 - 0.49
    data[a + 3] = Math.max(0, Math.min(255, Math.round((q + (forest ? 0.484 : 0.83)) * 220)))
  }
  // Continuous regions for the opaque limbs.
  for (let i = 0; i < 32; i++) for (let j = 0; j < 32; j++) data[4 * (i * N + j) + 3] = 255
}

export function plants() {
  const offshoot = rng(389),
    crownRand = rng(2944),
    rand = rng(4826),
    r = (lo, hi) => lo + (hi - lo) * rand()
  const choose = (a) => a[Math.floor(rand() * a.length)]
  const tint = (c, v) => new T.Color(c).multiplyScalar(v)
  const maps = barkMaps()
  const bark = new T.MeshStandardNodeMaterial({ map: maps.color, vertexColors: true, side: T.DoubleSide })
  const detail = texture(maps.normal)
  bark.normalNode = normalMap(detail, vec2(0.82))
  bark.roughnessNode = detail.a
  const leaves = new LeafMaterial(grain(), true),
    hedge = new LeafMaterial(grain())
  leafDensity(leaves.map, true)
  leafDensity(hedge.map, false)
  bark.color.setScalar(1.42)
  const oak = [0x544329, 0x594432, 0x785435, 0x624634],
    laurel = [0x454d25, 0x3a4c25, 0x3c4427, 0x545e30],
    pine = [0x273027, 0x273525, 0x293425, 0x2a3629]
  // Weld each plant profile once. Reusing these vertices across the facets
  // keeps the whole tree line inexpensive enough for walking past it.
  const hulls = Array.from({ length: 4 }, (_, i) => {
    const geo = new T.IcosahedronGeometry(1, i)
    geo.deleteAttribute('uv')
    geo.deleteAttribute('normal')
    const welded = mergeVertices(geo)
    const directions = Array.from({ length: welded.attributes.position.count }, (_, j) =>
      V().fromBufferAttribute(welded.attributes.position, j),
    )
    const triangles = welded.index.array
    return { directions, triangles }
  })
  const stems = []
  // V is arclength down the branch. U wraps the full circumference and
  // duplicates the final point so no triangle crosses the cylindrical seam.
  let barkUV = null
  // One normalized byte per optical channel, populated only on leaf blades.
  // First vertex orders are petiole-first, edge-first or a triangular tip.
  const laminae = []
  function blade(first, form, bronze, exposed) {
    laminae.push(first, form, bronze ? 255 : 0, exposed)
  }
  function leafAttributes(geo) {
    const packed = new Uint8Array(geo.attributes.position.count * 4)
    const profiles = [
      [128, 0, 0, 117, 128, 255, 255, 117],
      [0, 97, 255, 97, 128, 255, 128, 0],
      [0, 0, 255, 0, 128, 255],
    ]
    for (let i = 0; i < laminae.length; i += 4) {
      const shape = profiles[laminae[i + 1]]
      for (let j = 0; j < shape.length; j += 2) {
        const to = 4 * laminae[i] + j * 2
        packed[to] = shape[j]
        packed[to + 1] = shape[j + 1]
        packed[to + 2] = laminae[i + 2]
        packed[to + 3] = laminae[i + 3]
      }
    }
    geo.setAttribute('lamina', new T.Uint8BufferAttribute(packed, 4, true))
    laminae.length = 0
  }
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
    if (wood) {
      geo.setAttribute('uv', new T.Float32BufferAttribute(barkUV, 2))
      barkUV = null
      stems.length = 0
    } else {
      leafAttributes(geo)
      const uv = new Float32Array((pos.length * 2) / 3)
      for (let i = 0, j = 0; i < pos.length; i += 3, j += 2) {
        const x = pos[i],
          y = pos[i + 1],
          z = pos[i + 2]
        if (!shadow) {
          uv[j] = 0.241 * x + 0.259 * z + 0.043 * Math.sin(y * 1.31)
          uv[j + 1] = 0.32 * y + 0.09 * (x - z) + 0.055 * Math.sin(x * 0.6)
          continue
        }
        uv[j] = x * 0.54 + z * 0.68 + 0.003 * Math.sin(y * 4)
        uv[j + 1] = y * 0.64 + (x - z) * 0.17
      }
      // Align the texture tangent basis with the actual folded blades.
      // Grouped distant tufts retain the continuous canopy UVs.
      const blades = geo.attributes.lamina.array
      for (let j = 0; j < uv.length; j += 2) {
        if (blades[j * 2 + 3] < 100) continue
        uv[j] = blades[j * 2] / 255
        uv[j + 1] = blades[j * 2 + 1] / 255
      }
      // Reserve a padded 24 by 24 texel UV island in the opaque 32 by
      // 32 corner of the leaf atlas. Even non-transmitting wood needs
      // a nonsingular tangent frame when batched with the leaves.
      for (const [first, ring, rows] of stems) {
        for (let row = 0; row < rows; row++) {
          for (let col = 0; col < ring; col++) {
            const off = 2 * (first + row * ring + col)
            uv[off] = (4 + (24 * col) / (ring - 1)) / 512
            uv[off + 1] = (4 + (24 * row) / (rows - 1)) / 512
          }
        }
      }
      // The shader uses normalized blade coordinates in exponentials.
      // Expand the compact source after extracting each UV island so GL and
      // WebGPU interpolate the same floating point range on cutout geometry.
      geo.setAttribute(
        'lamina',
        new T.Float32BufferAttribute(
          Float32Array.from(blades, (x) => x / 255),
          4,
        ),
      )
      stems.length = 0
      geo.setAttribute('uv', new T.BufferAttribute(uv, 2))
    }
    if (shadow && !wood) geo.computeTangents()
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
    const ring = sides + 1
    if (!barkUV) stems.push([pos.length / 3, ring, path.length])
    const u0 = path[0].x * 0.173 + path[0].z * 0.19
    let v0 = path[0].y / 1.54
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
      if (barkUV && j) v0 += path[j].distanceTo(path[j - 1]) / 1.54
      for (let k = 0; k < ring; k++) {
        const a = ((k % sides) * TAU) / sides,
          n = axis.clone().multiplyScalar(Math.cos(a)).addScaledVector(cross, Math.sin(a))
        const [width, shade] = ridges[k % sides]
        const i = vertex(path[j].clone().addScaledVector(n, radius * width), n, c, shade)
        if (barkUV) barkUV.push(u0 + k / sides, v0)
        if (j > 0 && k < sides) {
          const next = start + ((k + 1) % ring)
          index.push(i - ring, next - ring, i, i, next - ring, next)
        }
      }
    }
  }
  function maple(x, z, h, depth) {
    barkUV = []
    const streetTree = x > 0 && z > -58 && z < -55
    const westTree = x < 0 && z === -14.8
    const wood = tint(streetTree ? 0xa38c64 : 0x877360, r(0.68, 1.07) * (westTree ? 0.47 : 1))
    const diameterScale = streetTree ? 0.78 : westTree ? 0.72 : 1
    // Paired buds develop in opposite directions along the previous year's
    // growth. Fine zigzagging tips keep light catching the outer crown.
    function twig(base, axis, length, width) {
      const sideAxis = side(axis).applyAxisAngle(axis, offshoot() * TAU)
      const points = [base]
      for (let i = 1; i < 4; i++)
        points.push(
          base
            .clone()
            .addScaledVector(axis, (length * i) / 3)
            .addScaledVector(sideAxis, (offshoot() - 0.5) * 0.11 * length)
            .addScaledVector(up, 0.017 * i * i * length),
        )
      const first = pos.length / 3
      let along = base.y / 1.54
      for (let i = 0; i < 4; i++) {
        if (i > 0) along += points[i].distanceTo(points[i - 1]) / 1.54
        const w = width * (1 - i * 0.28)
        for (let j = 0; j <= 3; j++) {
          const n = sideAxis.clone().applyAxisAngle(axis, ((j % 3) * TAU) / 3)
          barkUV.push(j / 3, along)
          const id = vertex(points[i].clone().addScaledVector(n, w), n, wood, 0.48)
          if (i && j < 3) {
            const next = first + i * 4 + j + 1
            index.push(id - 4, next - 4, id, id, next - 4, next)
          }
        }
      }
    }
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
      0.027 * h * diameterScale,
      0.017 * h * diameterScale,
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
      const width = radius * (k <= 2 ? 0.72 : 0.83 * diameterScale)
      limb(path, width, k ? width * 0.64 : 0.0012, wood, radius > 0.045 ? 8 : radius > 0.015 ? 5 : 3)
      if (k <= 2 && (depth === 5 || offshoot() < 0.32)) {
        const angle = offshoot() * TAU
        const pairs = depth === 5 ? 3 : 1
        for (let j = 0; j < pairs; j++) {
          const v = dirs[j],
            root = path[j].clone().lerp(path[j + 1], 0.35 + 0.52 * offshoot())
          for (let sign = -1; sign <= 1; sign += 2) {
            if (offshoot() < 0.27) continue
            const lateral = side(v).applyAxisAngle(v, angle + j * 1.54)
            const tip = v
              .clone()
              .addScaledVector(lateral, sign * (0.45 + offshoot() * 0.84))
              .addScaledVector(up, 0.27)
              .normalize()
            twig(
              root,
              tip,
              L * (0.31 + offshoot() * 0.46),
              Math.min(0.009, width * (streetTree ? 0.63 : 0.52)),
            )
          }
        }
      }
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
      const p = crown.clone().lerp(trunk, r(0.0, j < 2 ? 0.06 : 0.21))
      grow(p, d, h * r(0.172, 0.238), h * r(0.01, 0.015), depth)
    }
    if (streetTree) {
      // The road-facing crown has room to stretch over the verge. The
      // leaning trunk divides just above the parked car into a pair of
      // upright leaders, the left scaffold reaching toward the service wire.
      for (let i = 0; i < pos.length; i += 3) {
        const lean = T.MathUtils.smoothstep(pos[i + 1], 0.15, 4)
        const dx = pos[i] - x
        pos[i] -= lean * (0.64 + Math.max(0, dx) * 0.22 - Math.min(0, dx) * 0.23)
        pos[i + 1] *= 1.055
      }
    }
  }
  // Alternate petioles on a flexible shoot. Each leaf has a broad base,
  // pointed apex and a small droop, with highlights broken up by its roll.
  const bronzeBuds = rng(28835),
    laurelBuds = rng(78466)
  function sprayLeaves(base, end, axis, count, pigment, buds = bronzeBuds) {
    const tangent = side(axis)
    const angle = buds() * TAU
    for (let i = 0; i < count; i++) {
      const t = (i + buds()) / count
      const stalk = base.clone().lerp(end, t)
      const across = tangent.clone().applyAxisAngle(axis, angle + i * 2.4)
      // Carolina cherry laurel has glossy 2–3 inch blades.
      // https://plants.ces.ncsu.edu/plants/prunus-caroliniana/
      const bronze = buds === bronzeBuds
      const span = bronze ? 0.058 + 0.064 * buds() : 0.051 + 0.026 * buds()
      const length = across
        .clone()
        .addScaledVector(axis, 0.26 + 0.82 * buds())
        .normalize()
      const ridge = axis
        .clone()
        .cross(length)
        .normalize()
        .applyAxisAngle(length, (buds() - 0.5) * 1.4)
      const norm = ridge.clone().cross(length).normalize()
      const half = span * (0.15 + 0.114 * buds())
      // The midrib stays raised over the two curved margins. The more
      // flexible retained leaves curl more than the evergreen blades.
      const curl = (bronze ? 0.32 : 0.19) + Math.sin(t * 11) * 0.084
      const middle = stalk
        .clone()
        .addScaledVector(length, span * 0.46)
        .addScaledVector(norm, -curl * half)
      const edgeNormal = (sign) =>
        norm
          .clone()
          .addScaledVector(ridge, sign * curl)
          .normalize()
      const tip = stalk
        .clone()
        .addScaledVector(length, span)
        .addScaledVector(up, -span * 0.21)
      const tone = (0.46 + 0.76 * buds()) * (0.57 + 0.45 * t)
      const from = vertex(stalk, norm, pigment, tone * 0.58)
      blade(from, 0, bronze, bronze ? 154 : 231)
      vertex(middle.clone().addScaledVector(ridge, half), edgeNormal(1), pigment, tone * 0.85)
      vertex(tip, norm, pigment, tone)
      vertex(middle.clone().addScaledVector(ridge, -half), edgeNormal(-1), pigment, tone * 0.73)
      index.push(from, from + 1, from + 2, from, from + 2, from + 3)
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
    const close = detail && center.x > 0 && center.z < -7 && center.z > -47
    const density = close ? 0.928 : detail ? 0.87 : 0.96
    const start = pos.length / 3
    for (const n of v.directions) {
      vertex(point(n, density * deform(n)), n, c, r(0.18, 0.49) * (0.8 + 0.43 * n.y))
    }
    for (const i of v.triangles) index.push(start + i)
    // Preserve the seeded layout of the established stand after welding.
    for (let j = v.directions.length; j < v.triangles.length; j++) rand()

    // Clusters start on a branch, not on a regular grid. Each lobe has its
    // own tilt, aspect, eccentricity and crop of sprays along its outer edge.
    if ((lod === 0 && sy > 0.75) || detail) {
      const count = detail ? 23 : 7
      for (let b = 0; b < count; b++) {
        const y = crownRand() * 1.48 - 0.48,
          angle = TAU * crownRand(),
          u = Math.sqrt(1 - y * y)
        const n = V(Math.cos(angle) * u, y, Math.sin(angle) * u)
        const scale = detail ? 0.133 + crownRand() * 0.205 : 0.17 + crownRand() * 0.22
        const offset = point(n, deform(n) * (detail ? 0.81 : 0.89))
        const q = new T.Quaternion().setFromEuler(new T.Euler(angle, phase, 2 * angle))
        const stretch = V(
          scale * sx,
          scale * sy * (0.64 + crownRand() * 0.66),
          scale * sz * (0.7 + crownRand() * 0.52),
        )
        // The dense inner growth catches little light. Keep its normal
        // field close to the overall surface so the outer shoots carry
        // most of the fine lighting variation.
        const face = hulls[0],
          origin = pos.length / 3
        for (const direction of face.directions) {
          const N = direction.clone().applyQuaternion(q)
          const P = N.clone()
            .multiply(stretch)
            .multiplyScalar((close ? 0.69 : 0.92) + 0.14 * Math.sin(7 * N.x - 10 * N.z + angle))
            .add(offset)
          if (close) N.lerp(n, 0.71).normalize()
          vertex(P, N, c, (0.355 + 0.24 * N.y) * (0.86 + 0.43 * y))
        }
        for (const i of face.triangles) index.push(origin + i)
        const sprays = detail ? 21 : 5
        for (let k = 0; k < sprays; k++) {
          const dir = polar(angle + 2.4 * k, crownRand() * 1.87 - 0.62)
            .add(n)
            .normalize()
          const lateral = side(dir)
          const extent = dir.clone().multiply(stretch)
          const root = offset.clone().addScaledVector(extent, close ? 0.4 : 0.67)
          const tip = offset.clone().addScaledVector(extent, 1.06 + 0.35 * crownRand())
          const lum = (0.6 + 0.42 * crownRand()) * (0.79 + 0.43 * y)
          if (close && k % 3 !== 0) {
            const twig = offset.clone().lerp(tip, 0.91)
            const axis = extent.clone().normalize()
            const tangent = side(axis)
            const top = vertex(twig, axis, c, 0.47)
            for (let q = 0; q < 3; q++) {
              const normal = tangent.clone().applyAxisAngle(axis, (q * TAU) / 3)
              vertex(offset.clone().addScaledVector(normal, 0.0037), normal, c, 0.32)
              index.push(top, top + 1 + q, top + 1 + ((q + 1) % 3))
            }
            stems.push([top, top + 4])
            sprayLeaves(offset, twig, axis, 4, c, laurelBuds)
            continue
          }
          const mid = root.clone().lerp(tip, 0.51)
          const span = Math.min(close ? 0.026 : 1, extent.length() * (detail ? 0.13 : 0.21))
          const m = dir.clone().lerp(n, 0.39).normalize()
          const id = vertex(root, m, c, lum * 0.32)
          blade(id, 0, false, detail ? 143 : 27)
          vertex(mid.clone().addScaledVector(lateral, span), m, c, lum * 0.72)
          vertex(tip, m, c, lum)
          vertex(mid.clone().addScaledVector(lateral, -span), m, c, lum * 0.93)
          index.push(id, id + 1, id + 2, id, id + 2, id + 3)
        }
      }
    }
    for (let j = 0; j < shoots; j++) {
      const a = r(0, TAU),
        y = r(detail ? -0.7 : -1, 1),
        u = Math.sqrt(1 - y * y)
      const n = V(Math.cos(a) * u, y, Math.sin(a) * u)
      const p = point(n, deform(n) * r(0.86, 1.03))
      const tangent = side(n).applyAxisAngle(n, r(0, TAU)),
        normal = V().crossVectors(n, tangent).normalize()
      const dir = n
        .clone()
        .addScaledVector(up, r(0.02, 0.78))
        .addScaledVector(normal, r(-0.68, 0.68))
        .normalize()
      const length = detail ? r(0.048, 0.096) : r(0.072, 0.155) * Math.min(sx, sy, sz)
      const width = length * r(0.15, 0.37),
        lum = r(0.56, 1.15) * (0.89 + 0.31 * y)
      const m = n.clone().addScaledVector(normal, r(-1, 1)).normalize()
      const a1 = vertex(p.clone().addScaledVector(tangent, -width), m, c, lum * 0.52)
      const a2 = vertex(p.clone().addScaledVector(tangent, width), m, c, lum * 0.8)
      const a3 = vertex(p.clone().addScaledVector(dir, length), m, c, lum)
      index.push(a1, a2, a3)
      blade(a1, detail ? 1 : 2, false, detail ? 128 : 40)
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
      const scale = s < 0 && z < -22 ? 0.71 : s > 0 && z < -75 ? 0.8 : 1
      forest(s * r(30, 40), z + r(-2, 2), r(8.2, 16) * scale)
      forest(s * r(43, 58), z + r(-2, 2), r(10.5, 18.5) * scale)
      if (z % 30 === 0) flush('Woodland', false)
    }
    flush('Woodland', false)
  }
  for (const z of [-121, 67]) {
    for (let x = -34; x <= 34; x += 4) {
      const clearing = z < 0 ? (x < -4 ? 0.89 : x < 6 ? 0.81 : 0.63) : 1
      forest(x, z + r(-4, 4), r(6, 13) * clearing)
    }
    flush('Woodland', false)
  }
  for (let [x, z, h, k] of [
    [7.75, -56.36, 8.2, 5],
    [-9.99, -14.8, 11.1, 5],
    [-13.58, -36.64, 7.3, 4],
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
      const lowBorder = s === 1 && z === -34
      // Keep the west hedge between the side driveway and the house.
      const sideDrive = s < 0 && z === -26
      const sideGarage = s < 0 && z === -44
      const inset = s === 1 && (z === -52 || z === -70) ? 0.94 : sideDrive ? -1.68 : sideGarage ? -2.89 : 0
      for (let i = 0; i < 5; i++) {
        const x = s * (r(11.72, 12.06) - inset - (lowBorder ? i * 0.26 : 0)),
          u = z - 6.53 - i * r(1.08, 1.19),
          w = r(0.63, 0.84)
        const h = Math.min(
          lowBorder ? 0.64 : s === 1 && z === -16 ? 0.71 : 1.69,
          i === 4 && rand() < 0.56 ? r(1.2, 1.69) : r(0.48, 0.76),
        )
        const color = tint(choose(laurel), lowBorder ? 0.85 : 1)
        const crownHeight = lowBorder ? 0.74 + Math.sin(i * 1.35) * 0.061 : h
        clump(
          V(x, 0.11 + crownHeight * 0.71, u),
          lowBorder ? w * 1.47 : w,
          crownHeight,
          lowBorder ? w * 1.21 : w,
          color,
          details ? 3 : 1,
          details ? 1050 : 130,
          details,
        )
        block(x, u, (lowBorder ? 1.8 : 1.31) * w, 1.31 * w)
      }
      if (rand() < 0.74) {
        const x = s * (lowBorder ? 9.94 : 11.68 - inset),
          u = z - (s === -1 && z === -8 ? 11.89 : 12.73),
          h = Math.min(lowBorder ? 0.95 : s === 1 && z === -16 ? 0.81 : 2.9, r(1.39, 2.9))
        clump(
          V(x, h * 0.55, u),
          lowBorder ? 1.08 : 0.78,
          h * 0.58,
          0.86,
          choose(pine),
          details ? 3 : 1,
          details ? 1150 : 180,
          details,
        )
        block(x, u, lowBorder ? 1.64 : 1, 1)
      }
      if ((z === -16 && s === 1) || (z === -34 && s === 1) || rand() < 0.27) {
        const x = s * (s === 1 && z === -16 ? 14.75 : lowBorder ? 13.21 : sideDrive ? 13.96 : 10.35),
          u = z - (z === 2 ? 8.31 : s === 1 && z === -16 ? 12.1 : lowBorder ? 12.17 : 10.67),
          h = r(1.4, 2.55) * (lowBorder ? 0.54 : 1),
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
          clump(
            tip,
            lowBorder ? 0.42 : 0.62,
            lowBorder ? 0.45 : 0.77,
            0.62,
            choose(oak),
            1,
            details ? 690 : 88,
            details,
          )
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
  // Loblolly pines rising above the right eaves. A bare straight stem ends
  // in an uneven crown. Each surviving whorl carries several horizontal
  // boughs whose tips turn up under fresh growth.
  const fascicle = rng(195),
    needles = rng(59344)
  function loblolly(x, z, height, spread) {
    const wood = tint(0x5b4736, r(0.4, 0.7))
    const foot = V(x, 0, z)
    const head = V(x + r(-0.45, 0.45), height, z + r(-0.64, 0.64))
    const shaft = (t) => foot.clone().lerp(head, t)
    limb([foot, shaft(0.05), shaft(0.56), shaft(0.88), head], height * 0.015, 0.027, wood, 6)
    for (let level = 0; level < 5; level++) {
      const start = 0.568 + 0.081 * level
      const phase = r(0, TAU)
      for (let j = 0; j < 5; j++) {
        const azimuth = phase + (j * TAU) / 5 + r(-0.34, 0.34)
        const rise = 0.37 + 0.11 * level
        const d = polar(azimuth, rise).normalize()
        const base = shaft(start + r(-0.015, 0.019))
        const reach = spread * r(0.68, 1.14) * (1 - 0.026 * level ** 2)
        const tip = base.clone().addScaledVector(d, reach)
        const elbow = base.clone().lerp(tip, 0.57).addScaledVector(up, r(-0.32, 0.15))
        limb([base, elbow, tip], r(0.043, 0.084), 0.017, wood, 4)
        const scale = spread * r(0.21, 0.44)
        const shade = choose(pine)
        clump(tip, scale, scale * r(0.42, 0.64), scale * r(0.74, 1.18), shade, 0, 37)
        for (let k = 0; k < 4; k++) {
          const dir = polar(azimuth + k * 2.42, r(0.15, 1)).normalize()
          const length = r(0.56, 1.16) * scale
          const spray = tip.clone().addScaledVector(dir, length)
          limb([tip, spray], 0.022, 0.007, wood, 3)
          clump(spray, scale * 0.61, scale * 0.38, scale * 0.52, choose(pine), 0, 26)
          // Short terminal sprays extend past the crown in all directions.
          const color = tint(shade, 0.8 + fascicle() * 0.8)
          for (let n = 0; n < 26; n++) {
            const axis = polar(2.4 * n, fascicle() * 2.3 - 0.72).normalize()
            const across = side(axis).applyAxisAngle(axis, fascicle() * TAU)
            const length = scale * (0.49 + fascicle() * 0.32)
            const start = spray.clone().addScaledVector(axis, 0.24 * scale)
            const apex = spray.clone().addScaledVector(axis, length)
            const width = length * 0.086
            const i = vertex(start.clone().addScaledVector(across, -width), axis, color, 0.38)
            vertex(start.clone().addScaledVector(across, width), axis, color, 0.6)
            vertex(apex, axis, color, 0.95)
            blade(i, 2, false, 29)
            index.push(i, i + 1, i + 2)
            // The exposed tips carry three 15–25 cm needles per fascicle.
            // https://plants.ces.ncsu.edu/plants/pinus-taeda/
            if (n % 5 !== 0) continue
            const sheath = apex.clone().addScaledVector(axis, -0.068)
            for (let q = 0; q < 3; q++) {
              const fan = across.clone().applyAxisAngle(axis, (q * TAU) / 3)
              const dir = axis
                .clone()
                .addScaledVector(fan, 0.39 + needles() * 0.35)
                .normalize()
              const normal = fan.clone().cross(dir).normalize()
              const j = vertex(sheath.clone().addScaledVector(fan, -0.00165), normal, color, 0.52)
              vertex(sheath.clone().addScaledVector(fan, 0.00165), normal, color, 0.57)
              vertex(sheath.clone().addScaledVector(dir, 0.153 + needles() * 0.1), normal, color, 0.95)
              blade(j, 2, false, 72)
              index.push(j, j + 1, j + 2)
            }
          }
        }
      }
    }
    clump(head, 0.86, 0.91, 0.86, choose(pine), 1, 93)
  }
  for (const tree of [
    [28.94, -82.4, 14.1, 3.21],
    [31.82, -80.74, 12.33, 2.84],
    [32.61, -55.94, 13.36, 3.08],
    [31.96, -51.82, 15.18, 3.17],
    [28.72, -47.29, 12.14, 3.11],
    [31.13, -39.9, 13.27, 3.53],
  ])
    loblolly(...tree)
  flush('Pine crowns', false)

  // A coppiced ornamental just beyond the second apron. The old bronze
  // leaves cling mostly to short side shoots near the ends of the canes.
  const root = V(11.48, 0.07, -37.53)
  block(root.x, root.z, 0.68, 0.57)
  const oldWood = tint(0x624427, 0.74)
  for (let stem = 0; stem < 14; stem++) {
    const out = polar(stem * 2.4)
    const len = r(0.28, 0.84)
    const foot = root.clone().addScaledVector(out, len * 0.14)
    const tip = root
      .clone()
      .addScaledVector(out, len)
      .addScaledVector(up, r(2.74, 3.95) - 0.42 * len)
    const knee = foot.clone().lerp(tip, 0.41).addScaledVector(out, 0.097)
    const fork = foot.clone().lerp(tip, 0.64).addScaledVector(out, -0.13)
    limb([foot, knee, fork, tip], 0.046, 0.014, oldWood, 5)
    for (let j = 0; j < 8; j++) {
      const base = j < 2 ? knee.clone().lerp(fork, j / 2) : fork.clone().lerp(tip, (j - 2) / 5)
      const heading = polar(j * 2.4, r(0.5, 1.33))
        .add(out)
        .normalize()
      const end = base.clone().addScaledVector(heading, r(0.25, 0.58))
      limb([base, end], 0.013, 0.004, oldWood, 3)
      const w = r(0.18, 0.44)
      // Retained leaves lose pigment first on the exposed upper shoots.
      const sun = T.MathUtils.smoothstep(end.y, 1.55, 3.83)
      const pigment = tint(choose(oak), r(0.8, 1.32))
      pigment.r *= 0.47 + 0.4 * sun
      pigment.g *= 0.82 + 0.68 * sun
      pigment.b *= 0.64 + 0.45 * sun
      for (let k = 0; k < 7; k++) {
        const dir = polar(k * 2.4, r(-0.31, 1.0))
          .addScaledVector(heading, 0.41)
          .normalize()
        const from = end.clone().lerp(base, r(0, 0.57))
        const shoot = from.clone().addScaledVector(dir, w * r(0.78, 1.56))
        limb([from, shoot], 0.005, 0.0015, oldWood, 3)
        sprayLeaves(from, shoot, dir, Math.floor(r(14, 30)), pigment)
      }
    }
  }
  for (const [x, z, h] of [
    [10.5, -37.8, 0.42],
    [11.32, -37.23, 0.49],
    [11.79, -37.55, 0.33],
  ]) {
    block(x, z, 0.59, 0.6)
    clump(V(x, 0.13 + h * 0.67, z), 0.58, h, 0.41, choose(laurel), 2, 430, true)
  }
  flush('Porch garden')
}
