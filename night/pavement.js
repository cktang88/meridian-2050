import { pavementSignal } from './survey.js'
import * as T from 'three/webgpu'
import {
  texture,
  uv as meshUV,
  positionWorld,
  vec2,
  vec3,
  normalMap,
  smoothstep,
  mix,
  fwidth,
  abs,
} from 'three/tsl'
import { rng } from './world.js'

// Milled aggregate, shallow pits, sand and fines. R and G are Sobel slopes,
// B is reflectance variation and A is a correlated roughness mask.
export function strata(seed, concrete = false) {
  const n = 1024,
    mask = n - 1,
    count = n * n,
    rand = rng(seed)
  const h = new Float32Array(count),
    grain = new Float32Array(count)
  const idx = (x, y) => (x & mask) + ((y & mask) << 10)
  for (let i = 0; i < count; i++) h[i] = rand() * 0.23
  for (let i = 0; i < 136000; i++) {
    const x = rand() * n,
      y = rand() * n
    const a = 0.43 + Math.pow(rand(), 3) * 3.8,
      b = a * (0.46 + 0.48 * rand())
    const angle = rand() * 6.28,
      u = Math.cos(angle),
      v = Math.sin(angle)
    const lum = rand(),
      size = rand() * 0.44 + 0.16,
      polarity = rand() < 0.22 ? -1 : 1
    for (let j = Math.floor(y - a); j <= y + a; j++)
      for (let k = Math.floor(x - a); k <= x + a; k++) {
        const dx = k - x,
          dy = j - y
        const disk = ((u * dx + v * dy) / a) ** 2 + ((u * dy - v * dx) / b) ** 2
        if (disk > 1) continue
        const index = idx(k, j)
        h[index] += Math.min(1, (1 - disk) * 3) * size * polarity
        grain[index] = (polarity > 0 ? lum - 0.22 : -0.34) * (1 - disk * 0.4)
      }
  }
  // Concrete gets a dragged broom finish in the direction of the pour.
  // Each bristle leaves a shallow wandering line, interrupted by exposed stone.
  if (concrete) {
    const bristles = Float32Array.from({ length: n }, () => rand() - 0.5)
    for (let x = 0; x < n; x++) {
      const t = (x / n) * Math.PI * 2
      const drift = Math.sin(2 * t) * 1.42 + Math.cos(5 * t) * 0.44 + Math.sin(17 * t) * 0.12
      for (let y = 0; y < n; y++) {
        const v = y + drift + 0.67 * Math.sin((y * Math.PI) / 64 + t)
        const a = Math.floor(v),
          k = idx(x, y)
        const pull = bristles[a & mask] + (bristles[(a + 1) & mask] - bristles[a & mask]) * (v - a)
        const drag = pull * Math.max(0.1, 1 - Math.abs(grain[k]) * 0.98)
        h[k] += drag * 0.89
        grain[k] = grain[k] * 0.59 + drag * 0.33
      }
    }
  }
  const out = new Uint8ClampedArray(count * 4)
  for (let i = 0; i < count; i++) {
    const x = i & mask,
      y = i >> 10
    const dx = h[idx(x - 1, y)] - h[idx(x + 1, y)],
      dy = h[idx(x, y - 1)] - h[idx(x, y + 1)]
    const slope = concrete ? 39 : 62
    out[4 * i] = 127 + dx * slope
    out[4 * i + 1] = 127 + dy * slope
    out[4 * i + 2] = 96 + grain[i] * 139 + rand() * 37
    out[4 * i + 3] = 173 - 80 * grain[i] + rand() * 38
  }
  return repeat(new T.DataTexture(new Uint8Array(out.buffer), n, n))
}
function repeat(t) {
  t.wrapS = t.wrapT = T.RepeatWrapping
  t.generateMipmaps = t.needsUpdate = true
  t.anisotropy = 8
  t.minFilter = T.LinearMipmapLinearFilter
  t.magFilter = T.LinearFilter
  return t
}

// A long non-square repeat gives wheel paths, crack repairs and surface
// discoloration independent scales. Marks remain fixed to the road in metres.
export function repairs() {
  const random = rng(9232),
    r = (a, b) => a + (b - a) * random()
  const c = document.createElement('canvas')
  c.width = 1536
  c.height = 4096
  const ctx = c.getContext('2d', { willReadFrequently: true })
  ctx.fillStyle = '#c6c6c6'
  ctx.fillRect(0, 0, c.width, c.height)
  ctx.scale(128, 128)
  ctx.translate(6, 16)
  ctx.lineCap = 'round'
  ctx.lineJoin = 'round'
  function path(points, width, style) {
    ctx.strokeStyle = style
    ctx.lineWidth = width
    ctx.beginPath()
    for (const p of points) ctx.lineTo(...p)
    ctx.stroke()
  }
  function fault(x, y, t, length, w, depth) {
    let p = [[x, y]],
      dir = t
    for (let step = 0; step < length; step++) {
      const angle = dir + r(-0.8, 0.8),
        span = r(0.024, 0.096)
      x += span * Math.cos(angle)
      y += span * Math.sin(angle)
      p.push([x, y])
      dir += r(-0.34, 0.34)
      dir += (t - dir) * 0.095
      if (depth > 0 && random() < 0.033)
        fault(x, y, dir + r(0.67, 1.76) * (random() < 0.5 ? -1 : 1), r(8, 48), w * 0.47, depth - 1)
      if (random() < 0.21) {
        path(p, w * 4.2, '#3f392f12')
        path(p, w * 1.65, '#40393236')
        path(p, w * r(0.4, 1.2), '#2c241b8a')
        p = [[x, y]]
      }
    }
    path(p, w * 0.73, '#302d2880')
  }
  for (let i = 0; i < 210; i++) {
    let x = r(-4.3, 4.3),
      z = r(-16, 16)
    const width = r(0.025, 0.35)
    const g = ctx.createRadialGradient(x, z, 0, x, z, width)
    g.addColorStop(0, '#41382b29')
    g.addColorStop(1, '#4f392b00')
    ctx.fillStyle = g
    ctx.fillRect(x - width, z - width, 2 * width, 2 * width)
  }
  for (let i = 0; i < 27; i++) fault(r(-4.1, 4.1), r(-16, 16), r(0, 6.28), r(26, 120), r(0.003, 0.016), 2)
  fault(-0.51, -5.25, -1.02, 141, 0.016, 2)
  fault(1.12, -4.1, -1.77, 108, 0.009, 2)
  fault(0.81, -10.81, 0.13, 50, 0.036, 2)
  for (let lane of [-2.85, -1.33, 1.06, 2.61]) {
    for (let i = 0; i < 64; i++) {
      let mid = lane + r(-0.15, 0.15),
        z = r(-16, 16)
      path(
        [
          [mid, z],
          [mid + r(-0.079, 0.079), z + r(1.2, 6)],
        ],
        r(0.021, 0.16),
        '#63594e04',
      )
    }
  }
  // R stores the crack stain. GB encode the slopes across its broken edges.
  // Keep this in one texture so no extra sampler is required on WebGL.
  const w = c.width,
    h = c.height,
    data = ctx.getImageData(0, 0, w, h).data
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const i = 4 * (y * w + x)
      const l = x === 0 ? i : i - 4,
        r = x === w - 1 ? i : i + 4
      const u = y === 0 ? i : i - 4 * w,
        d = y === h - 1 ? i : i + 4 * w
      data[i + 1] = 127.5 + (data[l] - data[r]) * 0.55
      data[i + 2] = 127.5 + (data[u] - data[d]) * 0.55
    }
  return repeat(new T.DataTexture(new Uint8Array(data.buffer), w, h))
}

export function pavement(m, tar, base, shade, grain) {
  const world = positionWorld.xz
  const uv = meshUV().mul(m.userData.scale / (tar ? 3.85 : 2.34))
  const material = strata(tar ? 471 : 927, !tar)
  const chip = texture(material, uv)
  const fines = texture(material, uv.mul(1.717).add(0.311))
  const fissure = tar ? texture(repairs(), world.div(vec2(12, 32)).add(0.5)) : null
  const patch = tar ? fissure.r : grain.sub(0.245).mul(0.38).add(0.9)
  let tilt = tar ? fissure.gb.sub(0.5) : vec2(0)
  const grunge = texture(base, world.mul(0.048)).g
  const silt = texture(base, world.mul(0.31).add(0.183)).r
  const variance = grunge.mul(0.34).add(silt.mul(0.66))
  const salt = chip.b.sub(0.5)
  const edge = abs(positionWorld.x)
  const rut = abs(edge.sub(1.93)).sub(0.79).abs()
  const tread = smoothstep(0.05, 0.41, rut).oneMinus()
  const drain = smoothstep(3.51, 4.22, edge.add(variance.mul(0.48)))
  const dark = tar
    ? pavementSignal(true).mul(patch.mul(1.22)).mul(drain.mul(-0.31).add(1)).mul(tread.mul(-0.07).add(1))
    : patch.mul(0.945).mul(pavementSignal(false))
  const mineral = variance
    .sub(tar ? 0.118 : 0.27)
    .mul(tar ? 0.31 : 0.94)
    .add(1)
  m.colorNode = shade
    .mul(dark)
    .mul(mineral)
    .mul(salt.mul(tar ? 1.42 : 1.25).add(1.047))
    .mul(
      fines.b
        .sub(0.5)
        .mul(tar ? 1.24 : 0.95)
        .add(1),
    )
  // Porous dirt traps in sheltered depressions, then thins into small
  // islands of silt across the concrete. All marks move with the surface.
  const grit = smoothstep(0.08, 0.47, silt.add(salt.mul(0.51)))
  let deposits = smoothstep(0.012, 0.18, patch.sub(0.775).abs())
    .mul(0.82)
    .add(smoothstep(3.54, 4.17, edge.add(variance.mul(0.56))).mul(0.45))
  if (!tar) {
    const stain = texture(base, world.mul(0.09)).r
    const drip = smoothstep(4.1, 4.85, edge).oneMinus()
    const gutter = smoothstep(0.033, 0.08, positionWorld.y).oneMinus()
    const dirt = texture(base, world.mul(vec2(0.69, 0.19))).g
    const soil = smoothstep(0.135, 0.37, dirt).mul(0.43).add(0.57)
    m.colorNode = m.colorNode.mul(mix(1, soil, gutter))
    const crossU = positionWorld.z.add(0.98).fract().sub(0.5)
    const bands = crossU.abs()
    const width = fwidth(positionWorld.z).mul(0.61).max(0.004)
    const seam = smoothstep(0, width.add(0.008), bands)
      .oneMinus()
      .mul(width.mul(91).max(1).reciprocal())
      .mul(-0.54)
      .add(1)
    const crossV = positionWorld.x.add(0.32).mul(0.506).fract().sub(0.5)
    const grout = crossV.abs()
    const across = fwidth(positionWorld.x).mul(0.33).max(0.002)
    const groove = smoothstep(0, across.add(0.004), grout)
      .oneMinus()
      .mul(across.mul(192).max(1).reciprocal())
      .mul(-0.56)
      .add(1)
    const gap = mix(grout.mul(1.98), bands, drip)
    const pocket = smoothstep(0.004, 0.019, gap)
      .oneMinus()
      .mul(0.49)
      .add(smoothstep(0.012, 0.099, gap).oneMinus().mul(0.51))
    deposits = pocket
      .mul(0.66)
      .add(gutter.mul(0.53))
      .add(smoothstep(0.055, 0.115, dirt).oneMinus().mul(0.13))
    // Both shoulders of a saw cut tip away from the flat pavement.
    tilt = vec2(
      crossV.sign().mul(groove.sub(1)).mul(drip.oneMinus()),
      crossU.sign().mul(seam.sub(1)).mul(drip),
    ).mul(0.55)
    // Exposed stones along the rolled lip and black silt at the asphalt join.
    const low = smoothstep(0.006, 0.019, positionWorld.y.add(salt.mul(0.012)))
    const wear = mix(0.77, 1.39, low).mul(salt.mul(1.67).add(1))
    const saltLine = mix(1, wear, gutter)
    m.colorNode = m.colorNode
      .mul(saltLine)
      .mul(vec3(1.23, 1.061, 0.802))
      .mul(stain.sub(0.27).mul(0.65).add(1))
      .mul(mix(groove, seam, drip))
      .mul(drain.mul(-0.29).add(1))
    const ramp = smoothstep(3.7, 4.6, edge).mul(smoothstep(5.59, 6.05, edge).oneMinus())
    const tire = world.y.add(4.44).abs().sub(0.83).abs()
    const stainEdge = smoothstep(0.08, 0.52, tire.add(silt.mul(0.094)))
    const apron = ramp.mul(smoothstep(1.79, 2.68, world.y.add(4.44).abs()).oneMinus())
    m.colorNode = m.colorNode.mul(mix(1, stainEdge.mul(0.33).add(0.69), apron))
  }
  const soilMask = deposits.mul(grit.mul(0.76).add(0.24)).saturate()
  m.colorNode = m.colorNode.mul(mix(vec3(1), vec3(0.56, 0.38, 0.205), soilMask))
  // A second band of centimetre-scale slope survives minification of
  // the smallest grains. Filter the fine lobe before highlights start to alias.
  const coarse = texture(material, uv.mul(0.323).add(0.179))
  const footprint = fwidth(uv).length().mul(1024)
  const micro = smoothstep(0.8, 4.5, footprint).oneMinus()
  const slope = chip.rg
    .sub(0.5)
    .add(fines.rg.sub(0.5).mul(micro.mul(0.69)))
    .add(coarse.rg.sub(0.5).mul(tar ? 0.51 : 0.39))
    .add(tilt)
  m.normalNode = normalMap(vec3(slope.add(0.5), 1), vec2(tar ? 1.16 : 1.02))
  m.roughnessNode = chip.a
    .add(tar ? tread.mul(-0.116) : 0.095)
    .sub(salt.mul(0.26))
    .add(patch.sub(0.74).mul(0.58))
    .add(micro.oneMinus().mul(0.038))
    .add(soilMask.mul(0.14))
    .clamp(0.34, 0.98)
}

// Height-aware contact shading under the objects on a lot. The CPU rasterizes
// a soft distance field once, after all collision footprints have been built.
export function contactAtlas(solids) {
  const w = 640,
    h = 3072,
    scale = 16,
    values = new Uint8Array(w * h).fill(255)
  for (const [x, z, W, D] of solids) {
    const radius = Math.min(1.8, 0.32 + Math.min(W, D) * 0.96)
    const a = W - 0.22,
      b = D - 0.22
    for (
      let j = Math.max(0, Math.floor((z + 120 - b - radius) * scale));
      j < Math.min(h, (z + 120 + b + radius) * scale);
      j++
    ) {
      for (
        let i = Math.max(0, Math.floor((x + 20 - a - radius) * scale));
        i < Math.min(w, (x + 20 + a + radius) * scale);
        i++
      ) {
        const dx = Math.max(0, Math.abs(i / scale - 20 - x) - a),
          dz = Math.max(0, Math.abs(j / scale - 120 - z) - b)
        const d = Math.min(1, Math.sqrt(dx * dx + dz * dz) / radius)
        values[j * w + i] = Math.min(values[j * w + i], Math.round(255 * (1 - 0.79 * (1 - d) ** 2.4)))
      }
    }
  }
  const map = new T.DataTexture(values, w, h, T.RedFormat)
  map.minFilter = map.magFilter = T.LinearFilter
  map.needsUpdate = true
  return texture(map, positionWorld.xz.add(vec2(20, 120)).div(vec2(40, 192))).r
}
