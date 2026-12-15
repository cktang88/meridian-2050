import { normalViewGeometry, positionWorld, texture, vec2, vec3, mix, uv, smoothstep } from 'three/tsl'
import { pavement, contactAtlas } from './pavement.js'
import { solids } from './world.js'
import { vergeOffset, groundLevel } from './terrain.js'
import { fleet } from './cars.js'
import * as T from 'three/webgpu'
import { rng, scene, mat, box, mesh, batch } from './world.js'
const random = rng(879),
  r = (a, b) => a + (b - a) * random()
function surface(kind, scale, rough, bump, contact) {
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
      v = tar ? 96 + f * 68 : grass ? 87 + f * 78 : 134 + f * 84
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
  const relief = map.clone()
  relief.colorSpace = T.NoColorSpace
  let m = mat(0xffffff, rough, 0, { map, bumpMap: relief, bumpScale: bump })
  if (!grass) {
    // Project chassis and tire footprints onto the receiving material. Soft
    // underbody occlusion is independent of camera and shadow-map resolution.
    m = new T.MeshStandardNodeMaterial({ roughness: rough, bumpMap: relief, bumpScale: bump })
    const base = texture(map, uv()).rgb
    const grain = texture(map, uv().mul(2.359)).r
    let shade = base
    for (const [x, , z, turn] of fleet) {
      if (tar === !!turn) continue
      const delta = positionWorld.xz.sub(vec2(x, z)).abs()
      const edge = delta.sub(turn ? vec2(2.28, 0.83) : vec2(0.83, 2.35))
      const d = edge.x.max(edge.y)
      shade = shade.mul(smoothstep(-0.06, 0.6, d).mul(0.95).add(0.05))
    }
    m.colorNode = shade.mul(
      grain
        .sub(tar ? 0.12 : 0.3)
        .mul(tar ? 1.45 : 0.61)
        .add(1.01),
    )
    pavement(m, tar, map, shade, grain)
  } else {
    m = new T.MeshStandardNodeMaterial({ roughness: 0.93, bumpMap: relief, bumpScale: 0.015 })
    const p = positionWorld.xz
    const fine = texture(map, p.mul(0.481)).rgb
    const clumps = texture(map, p.mul(0.031)).g
    const blades = texture(map, p.mul(0.177)).r
    const dry = smoothstep(0.048, 0.17, clumps.mul(0.63).add(blades.mul(0.37)))
    const khaki = mix(vec3(0.56, 0.65, 0.5), vec3(1.38, 1.21, 1.15), dry)
    m.colorNode = fine
      .mul(khaki)
      .mul(vec3(1.24, 1.23, 1.57))
      .mul(blades.mul(0.84).add(0.92))
  }
  m.colorNode = m.colorNode.mul(contact)

  m.userData.scale = scale
  return m
}
export function ground() {
  const contact = contactAtlas(solids)
  const asphalt = surface(0, 6.8, 0.71, 0.034, contact),
    lawn = surface(1, 4, 0.97, 0.058, contact),
    cement = surface(2, 3, 0.86, 0.017, contact),
    joint = mat(0x51493b),
    g = new T.Group()
  scene.add(g)
  function slab(x, z, w, d, y, m, h = 0.13) {
    const geo = new T.BoxGeometry(w, h, d, 1, 1, d > 99 ? 185 : 1),
      uv = geo.attributes.uv,
      pos = geo.attributes.position
    if (m.userData.scale)
      for (let i = 0; i < uv.count; i++)
        uv.setXY(
          i,
          (pos.getX(i) + x + pos.getY(i)) / m.userData.scale,
          (pos.getZ(i) + z + pos.getY(i)) / m.userData.scale,
        )
    mesh(geo, m, x, y - h * 0.5, z, g)
  }
  slab(0, 0, 300, 350, -0.08, lawn)
  slab(0, -25, 8.72, 185, 0, asphalt)
  const tarPatch = mat(0x363333, 0.89)
  // Sealed fractures with tapered, irregular edges.
  const fracture = []
  function crack(x, z, t, w, L) {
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
      if (w > 0.008 && random() < 0.056) crack(u, v, a + 0.75, w * 0.48, 22)
      x = u
      z = v
      t += r(-0.31, 0.31)
    }
  }
  for (let j = 0; j < 105; j++) crack(r(-4.5, 4.5), r(-82, 40), r(0, 6.28), r(0.003, 0.013), r(16, 78))
  const seam = new T.BufferGeometry()
  seam.setAttribute('position', new T.Float32BufferAttribute(fracture, 3))
  seam.computeVertexNormals()
  tarPatch.side = T.DoubleSide
  mesh(seam, tarPatch, 0, 0, 0, g).castShadow = false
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
      const opening = side === 1 ? Math.min(off, Math.abs(z + 4.6) - 0.45) : off
      const curb = T.MathUtils.smoothstep(opening, 2.62, 3.43)
      const mouth = side < 0 ? Math.abs(z + 26) : 100
      const flare = mouth < 5.2 ? 2.2 - Math.sqrt(Math.max(0, 2.2 ** 2 - (5.2 - mouth) ** 2)) : 0
      const wiggle = 0.012 * Math.sin(z * 3.4) + r(-0.007, 0.007)
      const joint = step % 30 === 0 ? 0.009 : 0
      for (let k = 0; k < path.length; k++) {
        const x = side * (path[k] + wiggle + flare)
        const y = 0.003 + (h[k] - 0.002) * (0.308 + 0.692 * curb) + r(-0.0016, 0.0016) - (k > 4 ? joint : 0)
        const a = v.length / 3,
          b = a - path.length
        v.push(x, y, z)
        tex.push((x + y) / 3, z / 3)
        if (step > 0 && k > 0 && mouth >= 3 && (side === 1 || Math.abs(z - 0.1 + 26) >= 3))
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

        if (apron) {
          const entry = box(side * 5.35, 0.022, mid, 1.51, 0.11, 1, cement, g)
          entry.rotation.z = 0.05 * side
        }
        if (!drive) slab(side * 5.35, mid, 1.55, 1, 0.098, lawn)
      }
      for (let i = -6; i < 6; i++) {
        if (i >= -2 && i < 2) continue
        slab(side * 6.8, z + i * 1.5 + 0.75, 1.4, 1.487, r(0.108, 0.115), cement)
      }
      for (const sign of [-1, 1]) {
        slab(side * 10.75, z + sign * 6, 6.5, 6, 0.103, lawn)
        if (side < 0 && z === -26) continue
        let ramp = box(side * 5.35, 0.022, z + sign * 1.5, 1.51, 0.11, 2.99, cement, g)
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
      if (x < -4.3 && x > -6.12 && Math.abs(z + 26) < 5.21 && obj.material === lawn) {
        const f = Math.max(0, 5.2 - Math.abs(z + 26))
        const q = Math.sqrt(Math.max(0, 2.2 ** 2 - f * f))
        p.setX(i, p.getX(i) - (2.2 - q) * T.MathUtils.smoothstep(x, -6.11, -4.7))
      }
      if (x > 4.08 && x < 6.15 && z >= -11 && z <= 7) {
        const shift = vergeOffset(z)
        p.setX(i, p.getX(i) - shift * (1 - T.MathUtils.smoothstep(x, 4.55, 6.12)))
        if (obj.material === lawn && z > -9 && z <= -8 && x < 6.11) {
          const fall = T.MathUtils.smoothstep(z, -9, -8) * (1 - T.MathUtils.smoothstep(x, 4.57, 6.12))
          p.setY(i, p.getY(i) - 0.078 * fall)
        }
      }
      if (x > 3.9 && x < 6.11 && z < -12) {
        const taper = vergeOffset(z)
        p.setX(i, p.getX(i) - taper * (1 - T.MathUtils.smoothstep(x, 4.66, 6.08)))
      }
    }
  }
  const p = [],
    colors = [],
    col = new T.Color()
  function tri(a, b, c, f) {
    p.push(...a, ...b, ...c)
    for (let i = 0; i < 3; i++) colors.push(col.r * f, col.g * f, col.b * f)
  }
  for (let i = 0; i < 10500; i++) {
    let x = (random() < 0.5 ? -1 : 1) * (random() < 0.75 ? r(4.1, 6.4) : r(0, 13)),
      z = r(-64, 28),
      y = Math.abs(x) < 4.36 ? 0.004 : 0.117,
      t = r(0, 6.28),
      l = r(0.01, 0.053),
      u = Math.sin(t) * l,
      v = Math.cos(t) * l
    if (x > 3.8 && x < 6.12) x -= vergeOffset(z) * (1 - T.MathUtils.smoothstep(x, 4.66, 6.08))
    if (x < 0 && Math.abs(z + 26) < 4 && Math.abs(x) > 4.15) continue
    if (y > 0.1 && groundLevel(x, z) < 0.088) continue
    if (
      y > 0.1 &&
      Math.abs(x) < 6.1 &&
      (Math.abs(((z + 106 - (x > 0 ? 0 : 8) + 9) % 18) - 9) < 3 || (x > 0 && z > -8 && z < -1))
    )
      continue
    col.set([0x864426, 0xa3723d, 0x765130, 0x573927, 0xc78f48][i % 5])
    let a = [x - u, y, z - v],
      b = [x + u, y + 0.012, z + v],
      c = [x + v * 0.56, y + 0.015, z - u * 0.56],
      d = [x - v * 0.45, y, z + u * 0.45]
    tri(a, b, c, 0.94)
    tri(a, b, d, 0.59)
  }
  const firstBlade = p.length / 3
  const blade = rng(41304)
  for (let i = 0; i < 298000; i++) {
    let s = random() < 0.5 ? -1 : 1,
      x = r(4.61, 13),
      z = r(-42, 17)
    if (
      (s === 1 && z > -8 && z < -1) ||
      (s < 0 && Math.abs(z + 26) < 4.3) ||
      (x > 6.1 && x < 7.5) ||
      Math.abs(((z + 106 - (s === 1 ? 0 : 8) + 9) % 18) - 9) < 3
    )
      continue
    if (s > 0 && x < 6.1) x -= vergeOffset(z) * (1 - T.MathUtils.smoothstep(x, 4.66, 6.08))
    x *= s
    col.set([0x836d43, 0xa49063, 0x6f6537, 0x938556][i % 4])
    const root = x > 0 && z >= -9 && z <= -8 ? Math.min(0.097, groundLevel(x, z)) : 0.097
    const dx = r(-0.032, 0.034),
      dz = r(-0.03, 0.03)
    const size = 0.006 + 0.006 * blade()
    const mag = Math.hypot(dx, dz) || 1
    const wx = (size * dz) / mag,
      wz = (-size * dx) / mag
    tri(
      [x - wx, root, z - wz],
      [x + wx, root, z + wz],
      [x + dx, root + r(0.014, 0.044), z + dz],
      0.92 + 0.31 * blade(),
    )
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(p, 3))
  geo.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  // A bent blade scatters light through both sides. Use a shared clump
  // normal at its root, relaxing it toward the blade normal at the tip.
  geo.computeVertexNormals()
  const normals = geo.attributes.normal
  for (let i = 0; i < normals.count; i += 3) {
    const nx = normals.getX(i),
      ny = normals.getY(i),
      nz = normals.getZ(i)
    // Match the normal to the visible face even on leaning blades.
    const sign = ny < 0 ? -1 : 1
    for (let j = 0; j < 3; j++)
      normals.setXYZ(
        i + j,
        nx * sign,
        Math.abs(ny) + (i >= firstBlade ? (j === 2 ? 0.69 : 1.36) : 0.42),
        nz * sign,
      )
  }
  geo.normalizeNormals()
  const litter = new T.MeshStandardNodeMaterial({ roughness: 1, vertexColors: true, side: T.DoubleSide })
  litter.normalNode = normalViewGeometry
  mesh(geo, litter, 0, 0, 0).castShadow = false
}
