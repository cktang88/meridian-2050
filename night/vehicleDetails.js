// Radial tyre carcass and optical parts for the two foreground vehicles.
// Construction references:
// https://www.michelinman.com/auto/auto-tips-and-advice/tires-101/how-are-tires-made
// https://www.continental-tires.com/tire-knowledge/tire-components/
// https://www.continental-tires.com/tire-knowledge/tire-markings/
import * as T from 'three/webgpu'
import { normalMap, vec2, normalViewGeometry, positionViewDirection, texture, uv } from 'three/tsl'
import { mesh, rng } from './world.js'

const TAU = Math.PI * 2
const { abs, sin, cos, max, min } = Math
const compounds = new Map()

// Encode a tangent-space normal map from a linear height field. U wraps on
// the circumferential axis and V stops at the edges of the material atlas.
// Unequal scales account for the physical aspect ratio of each chart.
function reliefMap(height, w, h, scaleU, scaleV) {
  const data = new Uint8Array(w * h * 4)
  for (let y = 0; y < h; y++) {
    const u = scaleU(y),
      v = scaleV(y)
    const lo = max(y - 1, 0) * w,
      hi = min(y + 1, h - 1) * w
    for (let x = 0; x < w; x++) {
      const i = y * w + x
      const dx = (height[y * w + ((x + w - 1) % w)] - height[y * w + ((x + 1) % w)]) * u
      const dy = (height[lo + x] - height[hi + x]) * v
      const z = 127.5 / Math.sqrt(dx * dx + dy * dy + 1)
      data[i * 4] = Math.round(127.5 + z * dx)
      data[i * 4 + 1] = Math.round(127.5 + z * dy)
      data[i * 4 + 2] = Math.round(127.5 + z)
      data[i * 4 + 3] = 255
    }
  }
  return data
}

// Separate texture bands for embossed lettering and the abraded running face.
// The sidewall sizes are estimates from the modeled rim and rolling radius.
function compound(suv) {
  if (compounds.has(suv)) return compounds.get(suv)
  const W = 2048,
    H = 256
  const c = document.createElement('canvas')
  c.width = W
  c.height = H
  const g = c.getContext('2d', { willReadFrequently: true })
  const rand = rng(suv ? 8042 : 2459)
  g.fillStyle = '#646464'
  g.fillRect(0, 0, W, H)
  const line = (points, width, shade) => {
    g.lineWidth = width
    g.strokeStyle = shade
    g.beginPath()
    for (const [x, y] of points) g.lineTo(x, y)
    g.stroke()
  }
  for (let x = 0; x < W; x += 3)
    line(
      [
        [x, 94],
        [x + 12, 29],
      ],
      1,
      '#747474',
    )
  for (let y of [15, 17, 22, 88, 93, 101, 103, 113])
    line(
      [
        [0, y],
        [W, y],
      ],
      y === 88 ? 2.2 : 1.1,
      '#969696',
    )
  const stamp = (text, x, y, size, w) => {
    g.font = 'bold ' + size + 'px sans-serif'
    g.textAlign = 'center'
    g.lineWidth = 2
    g.strokeStyle = '#535353'
    g.strokeText(text, x, y, w)
    g.fillStyle = '#cdcdcd'
    g.fillText(text, x, y, w)
  }
  for (const x of [0, 1024]) {
    stamp(suv ? '245/55 R19' : '225/50 R16', x + 272, 75, 55, 374)
    stamp('RADIAL', x + 734, 75, 48, 203)
    stamp('TUBELESS', x + 498, 76, 19, 109)
    stamp('M+S', x + 939, 74, 27, 73)
    for (const dx of [59, 370, 650, 911]) {
      line(
        [
          [x + dx, 21],
          [x + dx + 7, 13],
          [x + dx + 14, 21],
          [x + dx, 21],
        ],
        1.5,
        '#cacaca',
      )
    }
  }
  // Thin sipes run across individual tread blocks. The deeper circumferential
  // grooves and transverse cuts are geometry, so they hold their silhouette.
  for (let k = 0; k < 5; k++) {
    const y = 139 + k * 21
    for (let j = -1; j <= 64; j++) {
      const x = j * 32 + 7 * k + rand() * 1.8
      for (const dx of [0, 8, 16]) {
        const p = x + dx
        line(
          [
            [p, y],
            [p + 2, y + 5],
            [p - 1, y + 10],
            [p + 2, y + 14],
            [p + 3, y + 19],
          ],
          1.4,
          '#313131',
        )
      }
    }
  }
  const pixels = g.getImageData(0, 0, W, H).data
  const diffuse = new Uint8Array(W * H * 4)
  const height = new Uint8Array(W * H)
  const rough = new Uint8Array(W * H * 4)
  for (let i = 0; i < W * H; i++) {
    const x = i % W,
      y = (i / W) | 0,
      tread = y > 128
    const relief = pixels[4 * i] - 100
    const wear = 1.5 * sin((x * TAU * 8) / W + sin(y * 0.08)) + 0.84 * sin((x * TAU * 27) / W + y * 0.21)
    const grain = rand() - 0.5
    const dust = tread ? 6 + 17 * rand() ** 8 : max(0, wear - 1) * 3
    const value = max(7, 26 + dust + wear + 13 * grain + relief * (tread ? 0.09 : 0.145))
    diffuse[4 * i] = value
    diffuse[4 * i + 1] = value * 0.966
    diffuse[4 * i + 2] = value * 0.936
    diffuse[4 * i + 3] = 255
    height[i] = min(255, max(0, 100 + relief + grain * (tread ? 47 : 16)))
    rough[4 * i + 1] = min(255, (tread ? 178 : 157) + grain * 52 + wear * 4 - relief * 0.32)
    rough[4 * i + 3] = 255
  }
  const wrap = (data, format = T.RGBAFormat) => {
    const t = new T.DataTexture(data, W, H, format)
    t.wrapS = T.RepeatWrapping
    t.generateMipmaps = true
    t.magFilter = T.LinearFilter
    t.minFilter = T.LinearMipmapLinearFilter
    t.anisotropy = 4
    t.needsUpdate = true
    return t
  }
  const map = wrap(diffuse)
  map.colorSpace = T.SRGBColorSpace
  const material = new T.MeshStandardMaterial({
    map,
    roughnessMap: wrap(rough),
    // Printed sidewall relief and worn tread have different texel pitches.
    // Scale the central differences by half the inverse pitch of each band.
    normalMap: wrap(
      reliefMap(
        height,
        W,
        H,
        (y) => (suv ? 0.0031 : 0.0036) * (y > 128 ? 0.84 : 1),
        (y) => (suv ? 0.003 : 0.0038) * (y > 128 ? 0.58 : 1),
      ),
    ),
    normalMapType: T.TangentSpaceNormalMap,
    vertexColors: true,
  })
  compounds.set(suv, material)
  return material
}

export function radialTire(group, s, z, hub, cy, radius, rim, suv) {
  const p = [],
    uv = [],
    tint = [],
    idx = []
  const w = suv ? 0.105 : 0.095
  const side = suv ? 0.1225 : 0.1125
  const n = suv ? 60 : 56
  const phase = (z < 0 ? 0.16 : 0.38) + s * 0.096
  const crown = (x) => radius - 0.003 * (x / w) ** 2 - 0.013 * (x / w) ** 10
  const depth = suv ? 0.0084 : 0.0067
  const add = (turn, x, r, v, value, face = 1) => {
    const a = turn * TAU
    const y = cy + r * cos(a)
    // A short flat contact patch flares the loaded sidewalls but leaves the
    // metal bead seat circular. Smooth the two shoulders into the footprint.
    const compression = T.MathUtils.smoothstep(-cos(a), 0.888, 1)
    const flex = T.MathUtils.smoothstep(r, rim + 0.009, radius - 0.028)
    const bulge = 0.008 * compression * flex * (x / side) ** 3
    p.push(s * (hub + x + bulge), 0.5 * (y + Math.hypot(y, 0.002)), z + r * sin(a))
    uv.push(phase - s * turn * face, v / 256)
    const tone = value * (1 - 0.49 * compression * flex)
    tint.push(tone, tone, tone)
  }
  const grid = (rows, cols, put) => {
    const base = p.length / 3
    for (let i = 0; i < rows; i++)
      for (let j = 0; j < cols; j++) {
        put(i, j)
        if (i === 0 || j === 0) continue
        const a = base + i * cols + j,
          b = a - cols
        if (s > 0) idx.push(b - 1, a - 1, b, b, a - 1, a)
        else idx.push(b - 1, b, a - 1, b, a, a - 1)
      }
  }
  const profile = [
    [0.098, rim - 0.003, 120, 0.45],
    [0.107, rim + 0.002, 117, 0.6],
    [0.111, rim + 0.008, 112, 0.87],
    [0.111, rim + 0.014, 105, 0.83],
    [0.109, rim + 0.017, 101, 0.62],
    [0.11, rim + 0.021, 97, 0.86],
    [side - 0.001, (radius + rim) * 0.5 - 0.009, 71, 0.97],
    [side, (radius + rim) * 0.5 + 0.008, 56, 1],
    [side - 0.001, radius - 0.043, 38, 1],
    [side - 0.003, radius - 0.039, 32, 0.94],
    [side - 0.002, radius - 0.036, 29, 0.93],
    [side - 0.004, radius - 0.03, 19, 0.96],
    [w + 0.005, radius - 0.024, 12, 0.92],
    [w, crown(w) - depth, 10, 0.65],
  ]
  // At the shoulder the two sidewall charts meet the tread atlas. Split
  // vertices there to avoid collapsed UV triangles and flip the inboard
  // lettering so it reads from the opposite direction.
  const seams = []
  const wrapGrid = (cols, point) => {
    const first = p.length / 3
    grid(97, cols, point)
    for (let j = 0; j < cols; j++) seams.push([first + j, first + j + 96 * cols])
  }
  for (const face of [-1, 1]) {
    wrapGrid(profile.length, (i, j) => {
      const [x, r, v, tone] = profile[face < 0 ? j : profile.length - j - 1]
      add(i / 96, x * face, r, v, tone, face)
    })
  }
  wrapGrid(19, (i, j) => {
    const x = (w * (j - 9)) / 9
    add(i / 96, x, crown(x) - depth, 139 + 52 * (x / w + 1), 0.42)
  })
  // Five bands separated by four drainage grooves. Vary pitch with a
  // periodic function to close the tread cleanly after one revolution.
  const cut = [-1, -0.584, -0.196, 0.196, 0.584, 1]
  const shoulder = [0, 0.014, 0.068, 0.4, 0.735, 0.932, 0.986, 1]
  const middle = [0, 0.014, 0.069, 0.54, 0.931, 0.986, 1]
  for (let k = 0; k < 5; k++) {
    const lo = cut[k] * w + (k === 0 ? 0 : 0.0034)
    const hi = cut[k + 1] * w - (k === 4 ? 0 : 0.0034)
    const segment = (a) => a + 0.14 * sin((TAU * a * 7) / n) + 0.083 * sin((TAU * a * 17) / n)
    const edge = k === 0 || k === 4
    const across = edge ? shoulder : middle
    for (let j = 0; j < n; j++) {
      const a = segment(j),
        b = segment(j + 1)
      grid(middle.length, across.length, (i, l) => {
        const u = middle[i],
          v = across[l],
          x = lo + (hi - lo) * v
        const rake = (k < 2 ? 1 : -1) * (0.19 * v + 0.068 * sin(v * Math.PI)) + (k % 2) * 0.33
        const turn = (a + 0.052 + (b - a - 0.105) * u + rake) / n
        const bevel = T.MathUtils.smoothstep(min(u, 1 - u, v, 1 - v), 0, 0.03)
        const top = crown(x) - depth * (1 - bevel) * 1.024
        add(turn, x, top, 139 + 52 * (x / w + 1), 0.55 + 0.45 * bevel)
      })
    }
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(p, 3))
  geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  geo.setAttribute('color', new T.Float32BufferAttribute(tint, 3))
  geo.setIndex(idx)
  geo.computeVertexNormals()
  // The first and last rings coincide geometrically but U differs by one.
  // Preserve that texture wrap and reconcile both sides of the shading frame.
  const frame = new T.Vector3(),
    other = new T.Vector3()
  const join = (attribute) => {
    for (const [first, last] of seams) {
      frame.fromBufferAttribute(attribute, first)
      frame.add(other.fromBufferAttribute(attribute, last)).normalize()
      attribute.setXYZ(first, frame.x, frame.y, frame.z)
      attribute.setXYZ(last, frame.x, frame.y, frame.z)
    }
  }
  join(geo.attributes.normal)
  geo.computeTangents()
  join(geo.attributes.tangent)
  mesh(geo, compound(suv), 0, 0, 0, group)
}

// HELLA describes molded segmented reflectors with vapor deposited aluminum,
// a seal, discrete projection modules, and a clear or patterned cover lens.
// https://www.hella.com/techworld/uk/technical/automotive-lighting/headlights/
// https://www.hella.com/techworld/uk/technical/automotive-lighting/signal-lights-in-cars/
//
// Polycarbonate dispersion at 20 C. Sellmeier fit of Sultanova et al. (2009)
// https://refractiveindex.info/?shelf=organic&book=polycarbonate&page=Sultanova
const lambda = 0.58929
const nPC = Math.sqrt(1 + (1.4182 * lambda ** 2) / (lambda ** 2 - 0.021304))
const f0PC = ((nPC - 1) / (nPC + 1)) ** 2

let coating
export function polycarbonate() {
  if (!coating) {
    const rand = rng(1775),
      n = 512
    const film = new Uint8Array(n * n)
    for (let i = 0; i < film.length; i++) film[i] = rand() * 64 + rand() ** 34 * 101
    for (let k = 0; k < 86; k++) {
      const x = rand() * n,
        y = rand() * n,
        angle = rand() * TAU
      const span = rand() * 36 + 5
      for (let i = 0; i < span; i++) {
        const dx = Math.floor(x + i * cos(angle)) & (n - 1)
        const dy = Math.floor(y + i * sin(angle) + i * i * 0.002) & (n - 1)
        film[dx + n * dy] += 67
      }
    }
    // Pack scuff relief and local roughness together so the clear housing
    // needs only one sampler on the WebGL path.
    const detail = reliefMap(
      film,
      n,
      n,
      () => 0.003,
      () => 0.008,
    )
    for (let i = 0; i < film.length; i++) detail[4 * i + 3] = film[i]
    coating = new T.DataTexture(detail, n, n)
    coating.generateMipmaps = true
    coating.minFilter = T.LinearMipmapLinearFilter
    coating.magFilter = T.LinearFilter
    coating.needsUpdate = true
  }
  // Clear front surface over real recessed optics. The clear surface adds
  // its own specular radiance and attenuates the housing by 1-F. Its nearly
  // uniform thickness permits a thin-window approximation (no ray offset).
  const shell = new T.MeshPhysicalNodeMaterial({
    color: 0x000000,
    metalness: 0,
    ior: nPC,
    depthWrite: false,
    blending: T.CustomBlending,
    blendSrc: T.OneFactor,
    blendDst: T.OneMinusSrcAlphaFactor,
    blendSrcAlpha: T.OneFactor,
    blendDstAlpha: T.OneMinusSrcAlphaFactor,
  })
  const cosine = normalViewGeometry.dot(positionViewDirection).abs().clamp()
  shell.opacityNode = cosine
    .oneMinus()
    .pow(5)
    .mul(1 - f0PC)
    .add(f0PC)
  const film = texture(coating, uv())
  shell.roughnessNode = film.a.mul(0.229).add(0.076)
  shell.normalNode = normalMap(film.rgb, vec2(0.017))
  return shell
}

// Split the reflector into an array of stamped cells. Duplicating the
// vertices at the folds preserves the discontinuity in the surface normal.
export function reflectorBank(sheet, lens, material, flip, left, bottom, width, height, nx, ny) {
  const dx = width / nx,
    dy = height / ny
  for (let i = 0; i < nx; i++)
    for (let j = 0; j < ny; j++) {
      const pitch = ((i % 3) - 1) * 0.00062
      const leftEdge = left + dx * i,
        base = bottom + j * dy
      sheet(
        (u, v) => {
          const r = (u - 0.5) ** 2 + (v - 0.5) ** 2
          return lens(leftEdge + dx * u, base + dy * v, 0.001 + 0.009 * r + pitch * u)
        },
        3,
        2,
        material,
        flip,
      )
    }
}
