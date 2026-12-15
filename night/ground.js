import { grit } from './grit.js'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { slopes } from './relief.js'
import { AggregateMaterial } from './scattering.js'
import { sod, undergrowth } from './verge.js'
import { normalMap, positionWorld, texture, vec2, vec3, mix, uv, smoothstep } from 'three/tsl'
import { pavement, contactAtlas } from './pavement.js'
import { solids } from './world.js'
import { vergeOffset, westOffset, turfDrop } from './terrain.js'
import { fleet } from './cars.js'
import * as T from 'three/webgpu'
import { rng, scene, mat, mesh, batch } from './world.js'
const random = rng(879),
  r = (a, b) => a + (b - a) * random()
function surface(kind, scale, rough, contact, grade) {
  const n = 1024,
    c = document.createElement('canvas')
  c.width = c.height = n
  const ctx = c.getContext('2d', { willReadFrequently: true }),
    im = ctx.createImageData(n, n),
    heights = new Float32Array(n * n)
  for (let s = 2; s <= n; s *= 2) {
    const grid = Float32Array.from({ length: s * s }, () => random() - 0.5),
      amp = s === n ? 1 : s === 512 ? 0.54 : 0.103
    for (let j = 0; j < n; j++) {
      const y = (j * s) / n,
        a = Math.floor(y),
        v = y - a,
        k = a * s,
        l = ((a + 1) % s) * s
      for (let i = 0; i < n; i++) {
        const x = (i * s) / n,
          b = Math.floor(x),
          u = x - b,
          d = (b + 1) % s
        heights[j * n + i] +=
          amp *
          ((grid[k + b] * (1 - u) + grid[k + d] * u) * (1 - v) +
            (grid[l + b] * (1 - u) + grid[l + d] * u) * v)
      }
    }
  }
  const grass = kind === 1,
    tar = kind === 0
  for (let i = 0; i < heights.length; i++) {
    const f = heights[i],
      v = tar ? 96 + f * 68 : grass ? 87 + f * 78 : 134 + f * 48
    im.data.set([v, v * (grass ? 0.865 : 1), v * (grass ? 0.49 : 0.96), 255], i * 4)
  }
  ctx.putImageData(im, 0, 0)
  if (grass) {
    for (let i = 0; i < 190000; i++) {
      let x = r(0, n),
        y = r(0, n),
        l = r(1, 9)
      ctx.strokeStyle = ['#baa56580', '#4a4c1560', '#d5aa6788', '#48352077', '#cddd7444'][i % 5]
      ctx.beginPath()
      ctx.moveTo(x, y)
      ctx.lineTo(x + r(-l, l), y + r(-l, l))
      ctx.stroke()
    }
  }
  if (tar) {
    function split(x, y, t, w, L) {
      for (let j = 0; j < L; j++) {
        let a = t + r(-0.78, 0.78),
          X = x + Math.cos(a) * 4,
          Y = y + Math.sin(a) * 4
        ctx.beginPath()
        ctx.moveTo(x, y)
        ctx.lineTo(X, Y)
        ctx.strokeStyle = '#30292430'
        ctx.lineWidth = w * 3.6
        ctx.stroke()
        ctx.strokeStyle = '#211f20a0'
        ctx.lineWidth = w * r(0.3, 1.2)
        ctx.stroke()
        if (w > 1 && random() < 0.045) split(x, y, a + 0.86, w * 0.5, r(4, 34))
        t += r(-0.25, 0.25)
        x = X
        y = Y
      }
    }
    for (let i = 0; i < 16; i++) split(r(0, n), r(0, n), r(0, 6.28), r(0.6, 2.3), r(14, 132))
  }
  const map = new T.CanvasTexture(c)
  map.wrapS = map.wrapT = T.RepeatWrapping
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 8
  let m
  if (!grass) {
    // Project chassis and tire footprints onto the receiving material. Soft
    // underbody occlusion is independent of camera and shadow-map resolution.
    m = new AggregateMaterial({ roughness: rough })
    m.userData.scale = scale
    const base = texture(map, uv()).rgb
    const grain = texture(map, uv().mul(2.359)).r
    let shade = base
    for (const [x, , z, turn] of fleet) {
      if (tar === !!turn) continue
      const delta = positionWorld.xz.sub(vec2(x, z)).abs()
      const edge = delta.sub(turn ? vec2(2.28, 0.83) : vec2(0.83, 2.35))
      const d = edge.x.max(edge.y)
      shade = shade.mul(smoothstep(0.055, 0.66, d).mul(0.978).add(0.022))
    }
    pavement(m, tar, map, shade, grain)
    // The albedo maps were fitted under a Lambertian diffuse response.
    m.colorNode = m.colorNode.mul(tar ? 1.204 : 1.273)
  } else {
    m = new T.MeshStandardNodeMaterial({ roughness: 0.93 })
    for (let i = 0; i < heights.length; i++) heights[i] *= 0.0033
    const sodMap = slopes(heights, n, n, 2.08, 2.08)
    const fiberUV = uv().mul(scale / 2.08)
    const under = texture(sodMap, fiberUV)
    const thatch = texture(sodMap, fiberUV.mul(0.247))
    m.normalNode = normalMap(vec3(under.rg.add(thatch.rg.sub(0.5).mul(0.58)), under.b))
    const p = positionWorld.xz
    const fine = texture(map, vec2(fiberUV.x, fiberUV.y.negate())).rgb
    const clumps = texture(map, p.mul(0.031)).g
    const blades = texture(map, p.mul(0.177)).r
    const dry = smoothstep(0.048, 0.17, clumps.mul(0.63).add(blades.mul(0.37)))
    const khaki = mix(vec3(0.56, 0.65, 0.5), vec3(1.38, 1.21, 1.15), dry)
    const sodStain = texture(map, p.mul(vec2(0.064, 0.049))).r
    const shade = smoothstep(3, 5, p.x).oneMinus().mul(0.32).oneMinus()
    const turf = smoothstep(5.55, 7.65, p.x)
    const contrast = smoothstep(0.046, 0.158, sodStain).mul(0.51).add(0.72)
    m.colorNode = fine
      .mul(khaki)
      .mul(mix(vec3(1.11, 1.08, 1.55), vec3(1.49, 1.54, 1.84), turf))
      .mul(shade)
      .mul(contrast)
      .mul(blades.mul(0.84).add(0.92))
  }
  if (grade) {
    m.colorNode = m.colorNode.mul(grade.contact)
    m.emissiveNode = m.colorNode.mul(grade.diffuse).mul(0.18).mul(contact)
  }
  m.colorNode = m.colorNode.mul(contact)

  m.name = tar ? 'Road aggregate' : grass ? 'Dormant sod' : 'Broom concrete'
  m.userData.scale = scale
  return m
}
export function ground(grade) {
  const contact = contactAtlas(solids)
  const asphalt = surface(0, 6.8, 0.71, contact, grade),
    lawn = surface(1, 4, 0.97, contact, grade),
    cement = surface(2, 3, 0.86, contact, grade),
    joint = mat(0x51493b),
    g = new T.Group()
  scene.add(g)
  function slab(x, z, w, d, y, m, h = 0.13) {
    const geo =
      m === cement
        ? new RoundedBoxGeometry(w, h, d, 1, 0.009)
        : new T.BoxGeometry(w, h, d, 1, 1, d > 99 ? 185 : 1)
    const { uv } = geo.attributes
    // Unfold each box by its face dimensions. Bevel UVs include the arc
    // length of the lip. A shared XZ origin keeps adjacent top faces aligned.
    if (m.userData.scale) {
      const scale = m.userData.scale
      for (let i = 0; i < uv.count; i++) {
        const face = Math.floor((i * 6) / uv.count)
        const u = uv.getX(i) - 0.5,
          v = uv.getY(i) - 0.5
        const a = face < 2 ? z + u * d : x + u * w
        const b = face === 2 || face === 3 ? z - v * d : y + v * h
        uv.setXY(i, a / scale, b / scale)
      }
    }
    return mesh(geo, m, x, y - h * 0.5, z, g)
  }
  slab(0, 0, 300, 350, -0.08, lawn)
  slab(0, -25, 8.72, 185, 0, asphalt)
  const seal = rng(218)
  const sealHeight = Float32Array.from({ length: 64 * 256 }, (_, i) => {
    const x = ((i % 64) + 0.5) / 64
    return 0.00148 * Math.sin(Math.PI * x) ** 2 + 0.00022 * (seal() - 0.5)
  })
  const tarPatch = mat(0x363333, 0.68, 0, { normalMap: slopes(sealHeight, 64, 256, 0.019, 0.22) })
  tarPatch.name = 'Bitumen seals'
  // Sealed fractures with tapered, irregular edges.
  const fracture = [],
    sealUV = []
  function crack(x, z, t, w, L) {
    let along = 0
    for (let j = 0; j < L; j++) {
      let a = t + r(-0.47, 0.47),
        d = r(0.035, 0.16),
        u = x + Math.cos(a) * d,
        v = z + Math.sin(a) * d
      if (Math.abs(u) > 4.35) return
      const k = w * (1 - j / L) * r(0.5, 1.55),
        dx = Math.sin(t) * k,
        dz = -Math.cos(t) * k
      const A = [x - dx, 0.002, z - dz],
        B = [x + dx, 0.002, z + dz],
        C = [u + dx, 0.002, v + dz],
        D = [u - dx, 0.002, v - dz]
      fracture.push(...A, ...B, ...C, ...C, ...D, ...A)
      const end = along + d / 0.22
      sealUV.push(0, along, 1, along, 1, end, 1, end, 0, end, 0, along)
      along = end
      if (w > 0.008 && random() < 0.056) crack(u, v, a + 0.75, w * 0.48, 22)
      x = u
      z = v
      t += r(-0.31, 0.31)
    }
  }
  for (let j = 0; j < 105; j++) crack(r(-4.5, 4.5), r(-82, 40), r(0, 6.28), r(0.003, 0.013), r(16, 78))
  const seam = new T.BufferGeometry()
  seam.setAttribute('position', new T.Float32BufferAttribute(fracture, 3))
  seam.setAttribute('uv', new T.Float32BufferAttribute(sealUV, 2))
  seam.computeVertexNormals()
  tarPatch.side = T.DoubleSide
  mesh(seam, tarPatch, 0, 0, 0, g).castShadow = false
  sod(g, lawn, cement)
  // Apron crossing to the south-facing garage on the opposite side.
  for (let j = 0; j < 8; j++) slab(-10.8, -46 + j * 2, 3.38, 1.984, 0.126, cement)
  slab(-10.8, -39, 3.38, 16, 0.116, joint)
  for (const side of [-1, 1]) {
    if (side === 1) slab(side * 6.8, -25, 1.42, 185, 0.098, joint)
    else {
      slab(-6.8, -73.25, 1.42, 88.5, 0.098, joint)
      slab(-6.8, 22.25, 1.42, 90.5, 0.098, joint)
      slab(-9.14, -26, 9.68, 10.5, 0.002, asphalt)
    }

    // Continuous cast-in-place gutter with flared curb returns and dropped approaches.
    const v = [],
      indices = [],
      tex = []
    const path = [4.103, 4.117, 4.164, 4.28, 4.331, 4.362, 4.38, 4.412, 4.51, 4.584, 4.606]
    const h = [0.001, 0.002, 0.004, 0.003, 0.011, 0.049, 0.079, 0.102, 0.107, 0.103, 0.087]
    const rows = 1800
    for (let step = 0; step <= rows; step++) {
      const z = -115 + step * 0.1
      const off = Math.abs(((z + 9 + 106 - (side === 1 ? 0 : 8) + 180) % 18) - 9)
      const opening = side === 1 ? Math.min(off, Math.abs(z + 4.33) - 0.39) : off
      const curb = T.MathUtils.smoothstep(opening, 2.62, 3.43)
      const mouth = side < 0 ? Math.abs(z + 27.1) + 1.1 : 100
      const flare = mouth < 5.2 ? 2.2 - Math.sqrt(Math.max(0, 2.2 ** 2 - (5.2 - mouth) ** 2)) : 0
      const wiggle = 0.012 * Math.sin(z * 3.4) + r(-0.009, 0.009)
      const joint = step % 30 === 0 ? 0.009 : 0
      for (let k = 0; k < path.length; k++) {
        const x = side * (path[k] + wiggle + flare)
        const y = 0.003 + (h[k] - 0.002) * (0.308 + 0.692 * curb) + r(-0.0016, 0.0016) - (k > 4 ? joint : 0)
        const a = v.length / 3,
          b = a - path.length
        v.push(x, y, z)
        // Unroll the actual gutter cross section instead of squashing
        // the aggregate on its nearly vertical riser.
        const along =
          k === 0 ? x : tex[2 * (a - 1)] * 3 + side * Math.hypot(x - v[3 * a - 3], y - v[3 * a - 2])
        tex.push(along / 3, z / 3)
        if (step > 0 && k > 0 && mouth >= 3 && (side === 1 || Math.abs(z - 0.1 + 27.1) >= 1.9))
          indices.push(...(side === 1 ? [b - 1, a - 1, a, b - 1, a, b] : [b - 1, a, a - 1, b - 1, b, a]))
      }
    }
    const curbGeo = new T.BufferGeometry()
    curbGeo.setAttribute('position', new T.Float32BufferAttribute(v, 3))
    curbGeo.setAttribute('uv', new T.Float32BufferAttribute(tex, 2))
    curbGeo.setIndex(indices)
    curbGeo.computeVertexNormals()
    mesh(curbGeo, cement, 0, 0, 0, g)
    for (let z = -106 + (side === 1 ? 0 : 8); z < 58; z += 18) {
      slab(side * 24, z, 20, 18, 0.105, lawn)
      for (let i = -9; i < 9; i++) {
        const mid = z + i + 0.5,
          apron = side === 1 && mid > -8 && mid < -1,
          drive = Math.abs(i + 0.5) < 3 || apron

        if (side === 1 && mid > -13 && mid < -1) continue
        if (side === -1 && mid >= -25 && mid < -11) {
          slab(-9.28, mid, 9.41, 1, 0.115, lawn)
        } else if (!drive) slab(side * 5.35, mid, 1.55, 1, 0.098, lawn)
      }
      for (let i = -6; i < 6; i++) {
        if (i >= -2 && i < 2) continue
        slab(side * 6.8, z + i * 1.5 + 0.75, 1.4, 1.487, r(0.108, 0.115), cement)
      }
      for (const sign of [-1, 1]) {
        slab(side * 10.75, z + sign * 6, 6.5, 6, 0.103, lawn)
        if (side < 0 && z === -26) continue
        const ramp = slab(side * 5.35, z + sign * 1.5, 1.51, 2.99, 0.077, cement, 0.11)
        ramp.rotation.z = 0.05 * side
        for (let i = 0; i < 4; i++)
          slab(side * (7.085 + i * 1.97), z + sign * 1.5, 1.961, 2.988, 0.112, cement)
      }
    }
  }
  // Three concrete panels join the walk at the near cut in the curb.
  for (let i = 0; i < 3; i++) slab(10.75, -6.65 + 2.18 * i, 6.5, 2.17, 0.112, cement)
  slab(5.15, -93.2, 7.2, 9, 0.12, cement)
  // Back the expansion slots so their bottoms never expose the void.
  for (const sx of [-1, 1]) {
    if (sx === 1) slab(10.75, -4.48, 6.5, 6.56, 0.108, joint)
    for (let z = -106 + (sx === 1 ? 0 : 8); z < 58; z += 18) {
      if (sx === -1 && z === -26) continue
      slab(sx * 10.1, z, 7.91, 6, 0.103, joint)
    }
  }
  batch(g)
  // Shallow left bend beyond the first approach.
  for (const obj of g.children) {
    const p = obj.geometry.attributes.position
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i) + obj.position.x,
        z = p.getZ(i) + obj.position.z
      if (x < -4.08 && x > -6.17) {
        const movement = westOffset(z) * (1 - T.MathUtils.smoothstep(-x, 4.63, 6.1))
        p.setX(i, p.getX(i) + movement)
      }
      if (x < -4.3 && x > -6.12 && Math.abs(z + 27.1) < 4.11 && obj.material === lawn) {
        const f = Math.max(0, 4.1 - Math.abs(z + 27.1))
        const q = Math.sqrt(Math.max(0, 2.2 ** 2 - f * f))
        p.setX(i, p.getX(i) - (2.2 - q) * T.MathUtils.smoothstep(x, -6.11, -4.7))
      }
      if (x > 4.08 && x < 7.6 && z >= -13 && z <= 7) {
        const shift = vergeOffset(z)
        const narrow =
          0.24 *
          T.MathUtils.smoothstep(x, 4.6, 6.09) *
          (1 - T.MathUtils.smoothstep(x, 7.1, 7.5)) *
          T.MathUtils.smoothstep(z, -13, -9) *
          (1 - T.MathUtils.smoothstep(z, -2, 1))
        p.setX(i, p.getX(i) - narrow - shift * (1 - T.MathUtils.smoothstep(x, 4.55, 6.12)))
      }
      if (x > 3.9 && x < 6.11 && z < -13) {
        const taper = vergeOffset(z)
        p.setX(i, p.getX(i) - taper * (1 - T.MathUtils.smoothstep(x, 4.66, 6.08)))
      }
      if (obj.material === lawn && Math.abs(x) > 4.53 && Math.abs(x) < 4.63)
        p.setY(i, p.getY(i) - turfDrop(p.getX(i) + obj.position.x, z))
    }
  }
  // Garage thresholds, garage returns and porch steps are already
  // transformed by the architectural batching pass. Continue the same
  // brushed concrete texture over their tread, rise and sloped sill.
  scene.updateMatrixWorld(true)
  const v = new T.Vector3()
  scene.traverse((o) => {
    if (!o.isMesh || !o.material.userData.poured) return
    const geo = (o.geometry = o.geometry.clone()),
      { position, uv } = geo.attributes
    for (let i = 0; i < position.count; i++) {
      v.fromBufferAttribute(position, i).applyMatrix4(o.matrixWorld)
      uv.setXY(i, (v.x + v.y) / 3, (v.z + v.y) / 3)
    }
    o.material = cement
  })
  grit(fracture)
  undergrowth()
}
