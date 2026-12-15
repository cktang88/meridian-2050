import * as T from 'three/webgpu'
import { mat, scene, box, rod, block, mesh, batch, rng, bulbs } from './world.js'
const random = rng(82)

const patina = rng(917)
// Rain runs along pressed-metal seams. Grit collects on the lower rail and seal.
function enamel() {
  const c = document.createElement('canvas'),
    w = 1024,
    h = 512
  c.width = w
  c.height = h
  const ctx = c.getContext('2d', { willReadFrequently: true })
  const grad = ctx.createLinearGradient(0, 0, 0, h)
  for (const [t, col] of [
    [0, '#8d8679'],
    [0.07, '#d2cfc7'],
    [0.17, '#eeede5'],
    [0.67, '#e5e4dc'],
    [0.91, '#d5d2c6'],
    [1, '#8e8571'],
  ])
    grad.addColorStop(t, col)
  ctx.fillStyle = grad
  ctx.fillRect(0, 0, w, h)
  for (let i = 0; i < 1900; i++) {
    const x = patina() * w,
      y = (0.5 + Math.floor(patina() * 4)) * 128 - 48
    const len = (0.04 + patina()) * 78
    const fade = ctx.createLinearGradient(x, y, x, y + len)
    fade.addColorStop(0, 'rgba(73,58,45,' + patina() * 0.111 + ')')
    fade.addColorStop(1, 'rgba(73,58,45,0)')
    ctx.fillStyle = fade
    ctx.fillRect(x, y, 0.65 + patina() * 2, len)
  }
  for (let i = 0; i < 23000; i++) {
    ctx.fillStyle = patina() < 0.56 ? '#68482c59' : '#52351f39'
    ctx.fillRect(patina() * w, h - 74 * patina() ** 4, 1 + patina() * 2, 1 + patina() * 1.4)
  }
  let pixels = ctx.getImageData(0, 0, w, h)
  for (let i = 0; i < pixels.data.length; i += 4) {
    const v = patina() * 19 - 9.5
    for (let k = 0; k < 3; k++) pixels.data[i + k] += v
  }
  ctx.putImageData(pixels, 0, 0)
  const map = new T.CanvasTexture(c)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 8
  const bumpMap = map.clone()
  bumpMap.colorSpace = T.NoColorSpace
  return mat(0xffffff, 0.51, 0.067, { map, bumpMap, bumpScale: 0.0039 })
}

// One repeat covers 2.1 m of wall or 2.4 m of sloping roof.
function masonry(kind) {
  const c = document.createElement('canvas')
  c.width = c.height = 1024
  const g = c.getContext('2d', { willReadFrequently: true }),
    brick = kind === 'brick',
    clap = kind === 'lap'
  g.fillStyle = brick ? '#b49a85' : '#282322'
  g.fillRect(0, 0, 1024, 1024)
  const w = brick ? 1024 / 9 : clap ? 1024 : 128,
    h = 1024 / (brick ? 27 : 16)
  for (let j = 0; j < Math.round(1024 / h); j++) {
    for (let i = clap ? 0 : -(j % 2) * w * 0.5; i < 1024; i += w) {
      const y = j * h,
        v = random() * 24,
        grad = g.createLinearGradient(i, y, i, y + h)
      const base = brick ? [99 + v * 2, 53 + v, 37 + v] : clap ? [214, 213, 202] : [74 + v, 71 + v, 67 + v]
      for (const [q, f] of [
        [0, clap ? 0.52 : 0.72],
        [0.1, clap ? 0.8 : 1.12],
        [0.77, 0.97],
        [0.91, 1],
        [1, clap ? 1.06 : 0.57],
      ]) {
        grad.addColorStop(q, 'rgb(' + base.map((b) => Math.round(b * f)).join(',') + ')')
      }
      g.fillStyle = grad
      g.fillRect(i, y, w - (clap ? 0 : brick ? 4 : 2), h - (brick ? 4 : clap ? 1 : 2))
      if (brick) {
        for (let k = 0; k < 32; k++) {
          g.fillStyle = random() > 0.5 ? '#381f1515' : '#ecd2b519'
          g.fillRect(i + random() * (w - 16), y + random() * (h - 8), 10 * random(), 3 * random())
        }
      }
    }
  }
  // Overlap, granular streaking and narrow shadow lines at the shingle butts.
  if (!clap && !brick) {
    for (let y = 0; y < 1024; y += 64) {
      for (let i = -48; i < 1024; ) {
        const span = 24 + patina() * 116
        const drop = patina() * 6
        g.fillStyle = patina() < 0.6 ? '#160c0a3d' : '#d6c8af21'
        g.fillRect(i, y + 4, span, 57 + drop)
        g.fillStyle = '#171518aa'
        g.fillRect(i, y + 57 + drop, span, 6)
        g.fillRect(i, y + 40, 3, 18)
        g.fillStyle = '#e0d2bd44'
        g.fillRect(i, y + 55 + drop, span, 2)
        i += span
      }
    }
  }
  for (let i = 0; i < 2150; i++) {
    const x = patina() * 1024,
      y = patina() * 1024
    g.fillStyle = brick ? '#4d261015' : clap ? '#513b1f0b' : '#433c3220'
    g.fillRect(x, y, 1 + patina() * 5, patina() * (clap ? 90 : 30))
  }
  let im = g.getImageData(0, 0, 1024, 1024)
  for (let i = 0; i < im.data.length; i += 4) {
    const v = (random() - 0.5) * (clap ? 11 : brick ? 42 : 84)
    for (let k = 0; k < 3; k++) im.data[i + k] += v
  }
  g.putImageData(im, 0, 0)
  const map = new T.CanvasTexture(c)
  map.colorSpace = T.SRGBColorSpace
  map.wrapS = map.wrapT = T.RepeatWrapping
  map.anisotropy = 8
  let bumpMap = map.clone()
  bumpMap.colorSpace = T.NoColorSpace
  return mat(0xffffff, 0.86, 0, { map, bumpMap, bumpScale: clap ? 0.008 : brick ? 0.019 : 0.036 })
}

// Stamped steel panels with stepped, beveled edges.
function raisedPanel() {
  const p = [],
    idx = []
  for (const [x, r] of [
    [0, 0],
    [0.018, 0.014],
    [0.018, 0.024],
    [0.004, 0.046],
    [0.004, 0.054],
    [0.022, 0.07],
  ]) {
    const k = p.length / 3
    for (const [a, b] of [
      [1, 1],
      [1, -1],
      [-1, -1],
      [-1, 1],
    ])
      p.push(x, a * (0.217 - r), b * (0.273 - r))
    if (k)
      for (let j = 0; j < 4; j++) {
        const n = k + ((j + 1) % 4)
        idx.push(k + j, n, n - 4, k + j, n - 4, k + j - 4)
      }
  }
  idx.push(20, 22, 21, 20, 23, 22)
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(p, 3))
  geo.setIndex(idx)
  geo.computeVertexNormals()
  return geo
}
export function houses() {
  const brick = masonry('brick'),
    vinyl = masonry('lap'),
    roof = masonry('asphalt')
  const trim = mat(0xcfc4ae),
    recess = mat(0x7c7260),
    dark = mat(0x211c1b),
    glass = mat(0x182433, 0.18, 0.43)
  const warm = mat(0xd7904c, 0.4, 0, { emissive: 0xffb462, emissiveIntensity: 0.237 })
  const glow = new T.MeshBasicMaterial({ color: new T.Color(14, 6, 2) })
  const paint = enamel(),
    almond = paint.clone(),
    terracotta = mat(0x772722, 0.62),
    ivoryBrick = brick.clone(),
    panel = raisedPanel(),
    white = mat(0xdcd8c8),
    tan = mat(0xbcad97),
    ridge = mat(0x514940)
  const navy = vinyl.clone(),
    sand = vinyl.clone()
  almond.color.set(0xcfb999)
  ivoryBrick.color.setRGB(1.19, 2.98, 4.32)
  ivoryBrick.roughness = 0.94
  navy.color.set(0x828888)
  sand.color.set(0xc8b392)
  const g = new T.Group()
  scene.add(g)
  for (const s of [-1, 1])
    for (let z = -106 + (s === 1 ? 0 : 8); z < 58; z += 18) {
      const start = g.children.length,
        firstLight = bulbs.length
      const nearest = s === 1 && z === -16,
        far = s === 1 && z === -106,
        next = s === 1 && z === -34,
        deep = far || (z >= -85 && z <= 46)
      const front = nearest ? 13.28 : (next ? 13.12 : 14) + random() * (next ? 0.08 : 0.8),
        h = nearest ? 2.94 : 2.87 + random() * 0.34
      const choice = nearest ? brick : [brick, vinyl, navy, sand][Math.floor(random() * 4)]
      const wall = next || far ? vinyl : choice
      const door = nearest || random() < 0.65 ? paint : almond
      const P = (x, y, u) => [s * (front + x), 0.11 + y, z + u]
      const B = (x, y, u, w, a, d, m) => box(...P(x, y, u), w, a, d, m, g)
      function M(x, y, u, w, a, d, m) {
        const geo = new T.BoxGeometry(w, a, d, 1, a > 2 ? 8 : 1, 1),
          p = geo.attributes.position,
          uv = geo.attributes.uv,
          n = geo.attributes.normal
        for (let i = 0; i < p.count; i++)
          uv.setXY(
            i,
            (Math.abs(n.getX(i)) > 0.5 ? p.getZ(i) + u : p.getX(i) + x) / 2.1,
            (p.getY(i) + y) / 2.1,
          )
        return mesh(geo, m, ...P(x, y, u), g)
      }
      function face(m, verts, u, v) {
        const geo = new T.BufferGeometry()
        geo.setAttribute(
          'position',
          new T.Float32BufferAttribute(
            verts.flatMap((p) => P(...p)),
            3,
          ),
        )
        geo.setAttribute(
          'uv',
          new T.Float32BufferAttribute(
            verts.flatMap((a) => [u(a), v(a)]),
            2,
          ),
        )
        geo.setIndex(verts.length === 3 ? [0, 1, 2] : [0, 1, 2, 0, 2, 3])
        geo.computeVertexNormals()
        m.side = T.DoubleSide
        mesh(geo, m, 0, 0, 0, g)
      }
      function gable(from, to, u, width, H, m) {
        const run = width / 2,
          rise = H - h
        for (let x of [from, to])
          face(
            m,
            [
              [x, h, u - run],
              [x, H, u],
              [x, h, u + run],
            ],
            (a) => a[2] / 2.1,
            (a) => a[1] / 2.1,
          )
        for (let a of [-1, 1]) {
          const angle = a * Math.atan(rise / run),
            len = Math.hypot(run, rise)
          for (let [x, w, material, dy, th] of [
            [(from + to) / 2, to - from + 0.65, roof, 0.05, 0.145],
            [from - 0.33, 0.09, trim, 0, 0.21],
            [to + 0.33, 0.09, trim, 0, 0.21],
            [from - 0.38, 0.065, white, 0.084, 0.049],
          ]) {
            const o = B(x, (h + H) * 0.5 + dy, u + a * run * 0.5, w, th, len + 0.29, material)
            o.rotation.x = angle
            if (material === roof) {
              const geo = (o.geometry = o.geometry.clone()),
                attr = geo.attributes.uv
              for (let i = 0; i < attr.count; i++)
                attr.setXY(i, (attr.getX(i) * w) / 2.4, (attr.getY(i) * len) / 2.4)
            }
          }
          B((from + to) / 2, h - 0.126, u + a * (run + 0.18), to - from + 0.72, 0.15, 0.1, trim)
          B((from + to) / 2, h - 0.054, u + a * (run + 0.208), to - from + 0.74, 0.045, 0.113, white)
        }
        B((from + to) / 2, H + 0.125, u, to - from + 0.74, 0.073, 0.153, ridge)
      }
      function hip(x = 0, u = 0, run = 3.7, rise = 1.83) {
        const H = h + rise,
          left = x - 0.437,
          right = x + 10.437,
          A = left + run,
          Bx = right - run
        const U = [A, H, u],
          V = [Bx, H, u],
          lf = [left, h, u - run],
          rf = [right, h, u - run],
          lb = [left, h, u + run],
          rb = [right, h, u + run]
        for (let [pts, k] of [
          [[lf, lb, U], 2],
          [[lb, rb, V, U], 0],
          [[rb, rf, V], 2],
          [[rf, lf, U, V], 0],
        ]) {
          face(
            roof,
            pts,
            (a) => a[k] / 2.4,
            (a) => ((a[1] - h) * Math.hypot(run, H - h)) / (H - h) / 2.4,
          )
        }
        for (const [a, b] of [
          [lf, U],
          [lb, U],
          [rf, V],
          [rb, V],
          [U, V],
        ])
          rod(P(...a), P(...b), 0.044, ridge, 0.044, 8, g)
        if ((nearest || next) && u === 0) {
          // Ridge shingles overlap above the flashings. The bolted flue collar
          // sits on the upper run away from the front gutter.
          for (const path of [
            [lf, U],
            [lb, U],
            [U, V],
          ]) {
            const a = new T.Vector3(...P(...path[0])),
              b = new T.Vector3(...P(...path[1]))
            const count = Math.ceil(a.distanceTo(b) / 0.177)
            for (let k = 0; k < count; k++) {
              const p = a.clone().lerp(b, k / count),
                q = a.clone().lerp(b, (k + 1.057) / count)
              rod([...p], [...q], 0.078, ridge, 0.064, 6, g)
            }
          }
          const y = h + rise * 0.64
          rod(P(x + 4.2, y - 0.1, -1.35), P(x + 4.2, y + 0.31, -1.35), 0.052, recess, 0.052, 10, g)
          rod(P(x + 4.2, y + 0.307, -1.35), P(x + 4.2, y + 0.356, -1.35), 0.094, ridge, 0.07, 10, g)
          for (let k = 0; k < 23; k++) {
            const t = k / 23
            const X = left + (A - left) * t - 0.006
            const Y = h + (H - h) * t + 0.004
            const width = 2 * run * (1 - t)
            B(X, Y, u, 0.02, 0.017, width, ridge)
          }
        }
        B(x + 5, h - (u === 0 ? 0.087 : u === -8.18 ? 0.108 : 0.098), u, right - left, 0.164, run * 2, trim)
        for (const a of [-1, 1]) {
          B((left + right) * 0.5, h - 0.028, u + a * run, right - left + 0.09, 0.06, 0.095, white)
          const x = a === 1 ? right : left
          B(x, h - 0.052, u, 0.12, 0.118, run * 2 + 0.16, trim)
          B(x + 0.05 * a, h - 0.009, u, 0.088, 0.052, run * 2 + 0.17, white)
          B(x + 0.02 * a, h - 0.12, u, 0.102, 0.033, run * 2 + 0.11, recess)
        }
      }
      const bay = (nearest ? 0.89 : 0.08) + random() * 0.66
      M(5, h / 2, 0, 10, h, 6.52, wall)
      M(7.1, h / 2, -7.08, 10, h, 7.64, wall)
      M((bay + 2.125) * 0.5, h / 2, -8.18, 2.125 - bay, h, 4.8, nearest ? brick : wall)
      block(s * (front + 5), z, 10, 6.52)
      block(s * (front + 7.1), z - 7.08, 10, 7.64)
      block(s * (front + (bay + 2.125) * 0.5), z - 8.18, 2.125 - bay, 4.8)
      B(z === -34 ? -1 : 0, 0.004, 0, z === -34 ? 4 : 2, 0.008, 6, recess)
      const sloped = nearest || random() < 0.52 || z === -34 || far || z === -52 || z === -70
      if (sloped) hip(0, 0, 3.7, nearest ? 2.89 : next ? 2.47 : far ? 1.42 : 1.51 + patina() * 0.71)
      else gable(0, 10, 0, 6.52, h + 1.6 + random() * 0.73, wall)
      const rise = 1.6 + random() * 0.82,
        peak = (nearest ? 0.99 : 1.36) + random() * 0.56
      if (nearest || far || next || rise > 1.87) hip(2.1, -7.08, 4.18, rise)
      else gable(2.1, 12.1, -7.08, 7.64, h + rise, wall)
      if (nearest || (!far && !next && peak > 1.52))
        gable(bay, 5.45, -8.18, 4.8, h + peak, nearest ? brick : wall)
      else hip(bay, -8.18, 2.76, far ? 1.19 : peak)
      if (!nearest && peak > 1.72) {
        M(5.3, h + 0.67, -6.42, 0.66, 2.94, 0.79, brick)
        B(5.3, h + 2.166, -6.42, 0.732, 0.078, 0.867, tan)
        B(5.3, h + 2.21, -6.42, 0.546, 0.121, 0.592, dark)
        B(5.3, h + 2.317, -6.42, 0.688, 0.079, 0.703, ridge)
      }
      // Track reveal, weather seals and sectional door.
      const garageStart = g.children.length
      B(-0.07, 1.17, 0, 0.15, 2.34, 5.54, recess)
      const sheet = B(-0.154, 1.15, 0, 0.026, 2.28, 5.27, door)
      sheet.geometry = sheet.geometry.clone()
      const uv = sheet.geometry.attributes.uv
      for (let i = 0; i < uv.count; i++) uv.setX(i, sheet.geometry.attributes.position.getZ(i) + 0.5)
      B(-0.178, 0.024, 0, 0.051, 0.049, 5.31, dark)
      for (let a of [-1, 1]) {
        B(-0.172, 1.2, 2.7 * a, 0.11, 2.4, 0.12, trim)
        B(-0.211, 1.2, 2.633 * a, 0.046, 2.4, 0.03, white)
        M(-0.09, 1.29, 3.025 * a, 0.22, 2.58, 0.5, brick)
        B(-0.1, 2.58, 3.025 * a, 0.25, 0.082, 0.55, trim)
        B(-0.12, h * 0.48, 3.25 * a, 0.1, h * 0.96, 0.1, trim)
        if (deep) {
          rod(P(-0.273, 0.21, 3.213 * a), P(-0.273, h - 0.31, 3.213 * a), 0.048, trim, 0.048, 8, g)
          rod(P(-0.273, h - 0.31, 3.213 * a), P(-0.401, h - 0.153, 3.213 * a), 0.05, trim, 0.05, 8, g)
          rod(P(-0.273, 0.21, 3.213 * a), P(-0.5, 0.081, 3.242 * a), 0.05, trim, 0.05, 8, g)
          for (let k of [0.33, 1.51, 2.41]) B(-0.28, k, 3.211 * a, 0.1, 0.033, 0.119, recess)
        }
      }
      B(-0.17, 2.41, 0, 0.14, 0.14, 5.62, trim)
      B(-0.21, 2.493, 0, 0.13, 0.05, 5.63, white)
      for (let j = 0; j < 4; j++) {
        B(-0.167, 0.026 + 0.562 * j, 0, 0.005, 0.009, 5.26, recess)
        if (deep)
          for (let i = 0; i < 8; i++) {
            const u = (i - 3.5) * 0.648,
              y = 0.301 + 0.562 * j
            const shape = panel.clone(),
              p = shape.attributes.position
            const uv = []
            for (let k = 0; k < p.count; k++)
              uv.push(0.5 + (u - s * p.getZ(k)) / 5.27, (y + p.getY(k)) / 2.28)
            shape.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
            mesh(shape, door, ...P(-0.17, y, u), g).rotation.y = s === 1 ? Math.PI : 0
          }
      }
      // Barrel lock and zinc handle, centered on the bottom section.
      if (deep) {
        rod(P(-0.17, 0.728, 0), P(-0.206, 0.728, 0), 0.024, ridge, 0.024, 10, g)
        for (const a of [-1, 1]) B(-0.19, 0.31, a * 0.075, 0.046, 0.043, 0.047, recess)
        rod(P(-0.216, 0.31, -0.089), P(-0.216, 0.31, 0.089), 0.013, trim, 0.013, 8, g)
        if (sloped) for (let i = -4; i <= 4; i++) B(-0.502, h - 0.071, i * 0.785, 0.026, 0.111, 0.029, recess)
      }
      function lantern(x, y, u, on) {
        B(x, y, u, 0.1, 0.221, 0.107, dark)
        B(x - 0.11, y + 0.088, u, 0.204, 0.034, 0.035, dark)
        B(x - 0.165, y, u, 0.137, 0.201, 0.135, on ? glow : glass)
        for (let a of [-1, 1]) {
          B(x - 0.165, y + 0.107 * a, u, 0.178, 0.034, 0.169, dark)
          B(x - 0.237, y, u + 0.065 * a, 0.013, 0.204, 0.013, dark)
        }
        rod(P(x - 0.165, y + 0.126, u), P(x - 0.165, y + 0.22, u), 0.121, dark, 0.023, 6, g)
        rod(P(x - 0.165, y - 0.183, u), P(x - 0.165, y - 0.12, u), 0.022, dark, 0.086, 6, g)
        if (on) bulbs.push([...P(x - 0.31, y, u), 0.28])
      }
      const lit = !nearest && (random() < 0.46 || z === -34 || z === -52 || far)
      for (const a of [-1, 1]) lantern(-0.235, 2.025, 2.951 * a, lit)
      if (nearest) {
        const assembly = new T.Group()
        assembly.add(...g.children.slice(garageStart))
        assembly.scale.z = 0.831
        assembly.position.z = (z - 2.7) * 0.169
        g.add(assembly)
        M(-0.023, 1.412, 2.67, 0.071, 2.824, 1.17, wall)
        B(-0.101, 1.415, 3.179, 0.126, 2.83, 0.064, trim)
        block(s * (front - 0.21), z - 0.46, 0.23, 5.5)
      }
      // Brick soldier course around segmental arched windows.
      const pair = nearest || random() < 0.65,
        awake = random() < 0.34 && !nearest && !far
      for (let i = 0; i < (pair ? 2 : 1); i++) {
        const u = pair ? -7.12 - i * 2.11 : -8.18,
          w = pair ? 0.602 : 1.328
        const arc = (x, y) => Math.sqrt(Math.max(0, 1 - x * x)) * y
        const pane = awake ? warm : glass
        B(bay - 0.061, 1.43, u, 0.134, 1.91, w * 2 + 0.165, trim)
        B(bay - 0.136, 1.45, u, 0.032, 1.828, 2 * w, pane)
        for (let a of [-1, 1]) {
          B(bay - 0.131, 1.43, u + a * (w + 0.054), 0.069, 1.91, 0.076, white)
          if (!pair) B(bay - 0.11, 1.43, u + a * (w + 0.315), 0.14, 1.94, 0.398, dark)
        }
        if (deep) {
          const n = pair ? 17 : 23
          if (nearest || peak > 1.66)
            for (let k = 0; k < n; k++) {
              const t0 = (Math.PI * k) / n,
                t1 = (Math.PI * (k + 1)) / n
              const arch = (x, t, r) => [bay - x, 2.36 + (0.326 + r) * Math.sin(t), u + Math.cos(t) * (w + r)]
              face(
                pane,
                [arch(0.141, t0, 0), arch(0.141, t1, 0), [bay - 0.141, 2.36, u]],
                () => 0,
                () => 0,
              )
              face(
                trim,
                [arch(0.154, t0, 0), arch(0.154, t1, 0), arch(0.154, t1, 0.075), arch(0.154, t0, 0.075)],
                () => 0,
                () => 0,
              )
              const r = k === Math.floor(n / 2) ? 0.275 : 0.224
              face(
                k === Math.floor(n / 2) ? trim : brick,
                [arch(0.102, t0, 0.075), arch(0.102, t1, 0.075), arch(0.102, t1, r), arch(0.102, t0, r)],
                (p) => p[1] * 0.35,
                (p) => p[2] * 0.27,
              )
            }
          for (let j = 0; j < 16; j++)
            B(bay - 0.155, 0.61 + j * 0.111, u, 0.01, 0.022, 2 * w, awake ? recess : dark)
          for (let j = -1; j <= 1; j++) B(bay - 0.177, 1.441 + j * 0.455, u, 0.047, 0.042, 2 * w, trim)
          for (let j = -1; j <= 1; j++) {
            const dy = arc(j * 0.5, nearest || peak > 1.66 ? 0.326 : 0)
            B(bay - 0.171, 1.45 + 0.5 * dy, u + j * w * 0.5, 0.045, 1.84 + dy, 0.031, trim)
          }
        }
        B(bay - 0.165, 2.36, u, 0.052, 0.062, 2 * w + 0.011, white)
        B(bay - 0.15, 0.487, u, 0.34, 0.094, 2 * w + 0.34, trim)
      }
      // Sheltered entry and path.
      B(2, 1.18, -4.34, 0.24, 2.36, 1.27, trim)
      B(1.85, 1.14, -4.34, 0.1, 2.28, 1.08, dark)
      B(1.78, 1.59, -4.34, 0.04, 0.89, 0.72, awake ? warm : glass)
      for (let a of [-1, 1]) {
        B(1.785, 0.67, -4.34 + a * 0.22, 0.069, 0.63, 0.32, recess)
        B(1.742, 1.58, -4.34 + a * 0.129, 0.034, 0.9, 0.024, trim)
      }
      B(1.741, 1.58, -4.34, 0.032, 0.03, 0.72, trim)
      B(1.745, 1.005, -4.78, 0.127, 0.077, 0.064, trim)
      B(0.9, 0.077, -4.4, 2.4, 0.154, 2.2, recess)
      B(-0.82, 0.021, -4.371, 1.24, 0.043, 2.1, tan)
      B(-1.919, 0.012, -3.78, 0.988, 0.023, 1.62, tan)
      B(0.9, 2.65, -4.4, 2.8, 0.17, 2.76, trim)
      B(0.9, 2.81, -4.4, 2.87, 0.15, 2.93, ridge)
      B(-0.05, 1.32, -5.42, 0.23, 2.64, 0.23, trim)
      M(-0.05, 0.478, -5.42, 0.37, 0.956, 0.37, brick)
      B(-0.05, 0.981, -5.42, 0.391, 0.074, 0.391, trim)
      B(-0.05, 2.52, -5.42, 0.344, 0.15, 0.344, white)
      block(s * (front - 0.05), z - 5.42, 0.385, 0.385)
      lantern(1.945, 1.986, -5.212, !nearest && (awake || random() < 0.6 || z === -52))
      for (let a of [-1, 1])
        for (let i = 0; i < 3; i++) {
          const u = a === -1 ? -10.928 : 3.29
          B(3 + i * 2.86, 1.5, u, 1.43, 1.64, 0.12, trim)
          B(3 + i * 2.86, 1.5, u + 0.073 * a, 1.3, 1.48, 0.08, glass)
          B(3 + i * 2.86, 1.5, u + 0.119 * a, 1.31, 0.053, 0.042, trim)
          B(3 + i * 2.86, 1.5, u + 0.113 * a, 0.05, 1.5, 0.038, trim)
        }
      if (((!nearest && (random() < 0.72 || z === -34)) || nearest || z === -52) && !far) {
        const u = s === 1 ? ({ [-16]: -5.25, [-34]: 4.55, [-52]: 4.19 }[z] ?? -4.1) : -4.1
        const x = (next ? 3.927 : nearest ? 4.9 : 4.79 + patina() * 0.22) - front
        const H = next ? 1.035 : nearest ? 1.02 : z === -52 ? 0.91 : 0.88 + patina() * 0.19
        const W = next ? 0.431 : 0.398 + patina() * 0.054
        if (nearest || next || z === -52 || patina() < 0.54) {
          // Recessed joints, half-brick bond at returns, and an overhanging cap.
          const facing = z === -52 ? ivoryBrick : brick
          B(x, H / 2, u, W - 0.028, H - 0.015, W - 0.028, recess)
          const courses = Math.round(H / 0.079)
          for (let j = 0; j < courses; j++) {
            const h = H / courses
            for (const sign of [-1, 1]) {
              const depth = W * 0.5 - 0.006
              const short = (sign === 1) === (j % 2 === 0)
              const o = M(
                x + sign * W * 0.25,
                (j + 0.5) * h,
                u,
                depth,
                h - 0.005,
                W - 0.004 + patina() * 0.004,
                facing,
              )
              if (short) o.rotation.y = Math.PI
            }
          }
          B(x, H + 0.015, u, W + 0.036, 0.055, W + 0.036, next ? ridge : recess)
          M(x, H + 0.067, u, W + 0.028, 0.065, W + 0.028, facing)
          B(x - 0.5 * W - 0.009, H - 0.194, u, 0.025, 0.231, 0.277, ridge)
          B(x - 0.5 * W - 0.027, H - 0.194, u, 0.017, 0.196, 0.244, dark)
          B(x - 0.5 * W - 0.044, H - 0.143, u, 0.033, 0.018, 0.088, recess)
          B(x - 0.5 * W - 0.039, H - 0.246, u, 0.013, 0.023, 0.192, recess)
          block(s * (x + front), z + u, W + 0.09, W + 0.08)
        } else {
          const tone = patina() > 0.5 ? navy : dark
          B(x, 0.47, u, 0.122, 0.94, 0.132, trim)
          B(x - 0.046, 0.852, u, 0.59, 0.092, 0.137, trim)
          B(x - 0.08, 0.957, u, 0.524, 0.163, 0.223, tone)
          rod(P(x - 0.345, 1.032, u), P(x + 0.186, 1.032, u), 0.112, tone, 0.112, 18, g)
          B(x - 0.351, 0.968, u, 0.019, 0.176, 0.238, dark)
          rod(P(x - 0.364, 1.035, u), P(x - 0.349, 1.035, u), 0.114, dark, 0.114, 18, g)
          B(x - 0.116, 1.085, u + 0.12, 0.024, 0.2, 0.026, terracotta)
          B(x - 0.067, 1.168, u + 0.12, 0.11, 0.052, 0.021, terracotta)
          block(s * (x + front), z + u, 0.51, 0.26)
        }
      }
      if (s === 1 && z === -106) {
        const end = new T.Group()
        end.add(...g.children.slice(start))
        end.rotation.y = Math.PI / 2
        end.position.set(112.3, 0, -81.3)
        g.add(end)
        for (let j = firstLight; j < bulbs.length; j++) {
          const [x, y, z] = bulbs[j]
          bulbs[j] = [112.3 + z, y, -81.3 - x, 0.3]
        }
      }
    }
  batch(g)
  // Contact occlusion at sill plates, along foundations, and beneath eaves.
  for (const obj of g.children) {
    const m = obj.material
    if (m !== brick && m !== ivoryBrick && m !== vinyl && m !== navy && m !== sand) continue
    const geometry = obj.geometry,
      p = geometry.getAttribute('position')
    const colors = new Float32Array(3 * p.count)
    for (let i = 0; i < p.count; i++) {
      const y = p.getY(i) + obj.position.y
      const v = 1 - 0.56 * Math.exp(-Math.abs(y - 0.12) * 4.2) - 0.37 * Math.exp(-Math.abs(y - 3.07) * 6.4)
      colors.set([v, v, v], i * 3)
    }
    geometry.setAttribute('color', new T.BufferAttribute(colors, 3))
    m.vertexColors = true
  }
}
