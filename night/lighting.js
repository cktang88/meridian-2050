import { poles as run } from './calibration.js'
import { timber, cloudCover } from './survey.js'
import { uv } from 'three/tsl'
import * as T from 'three/webgpu'
import {
  cameraPosition,
  positionLocal,
  normalize,
  texture,
  vec2,
  vec3,
  mix,
  smoothstep,
  uniform,
  dot,
} from 'three/tsl'
import { scene, bulbs, mat, rng, mesh, batch, box, rod, block } from './world.js'
const rand = rng(389)
export const seconds = uniform(0)
function noise() {
  const n = 1024,
    ar = new Float32Array(n * n)
  for (let s = 4; s <= n; s *= 2) {
    const grid = Float32Array.from({ length: s * s }, () => rand() - 0.5),
      amp = 0.6 * Math.pow(s / 4, -0.61)
    for (let y = 0; y < n; y++) {
      const Y = (y * s) / n,
        l = Math.floor(Y),
        v = Y - l,
        k = l * s,
        h = ((l + 1) % s) * s,
        b = v * v * (3 - 2 * v)
      for (let x = 0; x < n; x++) {
        const X = (x * s) / n,
          j = Math.floor(X),
          w = (j + 1) % s,
          u = X - j,
          a = u * u * (3 - 2 * u)
        ar[y * n + x] +=
          amp *
          ((grid[k + j] * (1 - a) + grid[k + w] * a) * (1 - b) +
            (grid[h + j] * (1 - a) + grid[h + w] * a) * b)
      }
    }
  }
  const t = new T.DataTexture(
    Uint8Array.from(ar, (v) => T.MathUtils.clamp((0.5 + v) * 255, 0, 255)),
    n,
    n,
    T.RedFormat,
  )
  t.wrapS = t.wrapT = T.RepeatWrapping
  t.magFilter = T.LinearFilter
  t.minFilter = T.LinearMipMapLinearFilter
  t.generateMipmaps = true
  t.needsUpdate = true
  return t
}
export function sky() {
  const noiseTex = noise(),
    m = new T.MeshBasicNodeMaterial({ side: T.BackSide, fog: false, depthWrite: false })
  const ray = normalize(positionLocal),
    alt = ray.y.max(0.005)
  const p = ray.xz
    .div(alt.add(0.025))
    .mul(0.11)
    .add(vec2(seconds.mul(0.00079).add(0.024), 0.095))
  const field = texture(noiseTex, p)
    .r.mul(0.58)
    .add(texture(noiseTex, p.mul(3.9)).r.mul(0.25))
    .add(texture(noiseTex, p.mul(13)).r.mul(0.17))
  const cloud = cloudCover(ray, seconds, smoothstep(0.484, 0.708, field)).mul(smoothstep(0.02, 0.12, alt))
  const base = mix(vec3(0.02, 0.024, 0.041), vec3(0.016, 0.019, 0.027), smoothstep(0.01, 0.65, alt))
  // Forward scattering persists when the lamp is just beyond the lens.
  const lightRay = vec3(2.86, 8.61, -11.45).sub(cameraPosition)
  const alignment = dot(ray, normalize(lightRay)).max(0)
  const aureole = alignment
    .pow(13)
    .mul(0.069)
    .add(alignment.pow(97).mul(0.29))
    .add(alignment.pow(830).mul(0.42))
  m.colorNode = base
    .add(vec3(0.145, 0.132, 0.126).mul(cloud))
    .add(vec3(0.8, 0.74, 1.04).mul(aureole).mul(lightRay.length().div(27).oneMinus().max(0)))
  const o = mesh(new T.SphereGeometry(178, 44, 28), m, 0, 0, 0)
  o.castShadow = o.receiveShadow = false
  o.renderOrder = 1
  o.onBeforeRender = (_, s, c) => o.position.copy(c.position)
  scene.fog = new T.FogExp2(0x1d2025, 0.007)
  scene.add(new T.HemisphereLight(0xa0b2da, 0xe7bc97, 0.203))
  // HDR radiance for off-screen paint and glazing reflections
  let w = 512,
    h = 256,
    data = new Float32Array(w * h * 4)
  for (let j = 0; j < h; j++)
    for (let i = 0; i < w; i++) {
      let y = j / h,
        x = i / w,
        s = Math.max(0, y - 0.5)
      let horizon = y > 0.53 + 0.024 * Math.sin(x * 60) + rand() * 0.015,
        glint = i % 103 < 2 && Math.abs(y - 0.58) < 0.007 ? 12 : 0
      let v = horizon ? 0.29 - 0.32 * s : y < 0.48 ? 0.043 : 0.009
      data.set([v * 0.84 + glint, v + glint * 0.86, v * 1.39 + glint * 0.6, 1], (j * w + i) * 4)
    }
  const env = new T.DataTexture(data, w, h, T.RGBAFormat, T.FloatType)
  env.mapping = T.EquirectangularReflectionMapping
  env.needsUpdate = true
  scene.environment = env
  scene.environmentIntensity = 0.21
}
function wood() {
  const c = document.createElement('canvas')
  c.width = 512
  c.height = 1024
  const g = c.getContext('2d', { willReadFrequently: true })
  g.fillStyle = '#68462b'
  g.fillRect(0, 0, 512, 1024)
  for (let i = 0; i < 10000; i++) {
    let x = rand() * 512,
      y = rand() * 1024
    g.strokeStyle = rand() < 0.5 ? '#1b0a0580' : '#c29d7555'
    g.lineWidth = rand() * 2
    g.beginPath()
    g.moveTo(x, y)
    g.lineTo(x + rand() * 3 - 1.5, y + rand() * 120)
    g.stroke()
  }
  const map = new T.CanvasTexture(c)
  map.colorSpace = T.SRGBColorSpace
  map.wrapT = T.RepeatWrapping
  map.repeat.y = 3
  let bumpMap = map.clone()
  bumpMap.colorSpace = T.NoColorSpace
  const m = new T.MeshStandardNodeMaterial({ roughness: 0.82, bumpMap, bumpScale: 0.024 })
  const grooves = texture(timber, uv().mul(vec2(22, 2.4))).r
  const cells = texture(timber, uv().mul(vec2(11, 1.67))).r
  const band = texture(map, uv().mul(vec2(2.8, 0.57))).r
  m.colorNode = texture(map, uv().mul(vec2(0.87, 2.5)))
    .rgb.mul(band.mul(2.38).add(0.58))
    .mul(grooves.sub(0.5).mul(3.2).add(0.96).max(0.14))
    .mul(cells.mul(1.24).add(0.29))
    .mul(smoothstep(0, 0.099, uv().y).mul(0.46).add(0.54))
  m.roughnessNode = cells.mul(0.35).add(0.54)
  return m
}
export const lights = []
export function utilities() {
  const group = new T.Group()
  scene.add(group)
  const pole = wood(),
    steel = mat(0xa59c8d, 0.36, 0.52),
    cable = mat(0x15141a),
    lamp = new T.MeshBasicMaterial({ color: new T.Color(82, 63, 41) })
  for (let i = 0; i < run.length; i++) {
    const [x, z, arm, height] = run[i],
      lift = height - 7.26
    const lean = i === 4 ? -0.112 : i === 3 ? 0.17 : 0
    rod([x, 0, z], [x + lean, 8.86 + lift, z], 0.137, pole, 0.086, 24, group)
    block(x, z, 0.33, 0.33)
    for (let dy of [5.36, 5.51, 6.86, 7.23, 8.24])
      rod([x, dy + lift, z], [x, dy + 0.044 + lift, z], 0.119, steel, 0.119, 12, group)
    const path = new T.CatmullRomCurve3(
      [
        [x, 6.78, z],
        [x * 0.68 + arm * 0.32, 7.03, z],
        [x * 0.28 + arm * 0.72, 7.28, z],
        [arm, 7.33, z],
      ].map((a) => new T.Vector3(a[0], a[1] + lift, a[2])),
    )
    mesh(new T.TubeGeometry(path, 12, 0.039, 8, false), steel, 0, 0, 0, group)
    rod([x, 6.49 + lift, z], [x * 0.28 + arm * 0.72, 7.26 + lift, z], 0.017, steel, 0.017, 6, group)
    if (i < run.length - 1 && i !== 4 && i !== 3)
      for (let [h, a] of [
        [8.28, 0.49],
        [5.46, 0.98],
        [5.34, 1.01],
      ]) {
        const [X, Z, , H] = run[i + 1]
        const points = Array.from(
          { length: 16 },
          (_, j) =>
            new T.Vector3(
              x + ((X - x) * j) / 15,
              h + lift * (1 - j / 15) + ((H - 7.26) * j) / 15 - ((4 * a * j) / 15) * (1 - j / 15),
              z + ((Z - z) * j) / 15,
            ),
        )
        mesh(
          new T.TubeGeometry(new T.CatmullRomCurve3(points), 18, 0.014, 5, false),
          cable,
          0,
          0,
          0,
          group,
        ).castShadow = false
      }
    let shell = mesh(new T.SphereGeometry(1, 20, 12), steel, arm + 0.07, 7.339 + lift, z, group)
    shell.scale.set(0.34, 0.097, 0.158)
    let lens = mesh(new T.SphereGeometry(1, 16, 8), lamp, arm, 7.262 + lift, z, group)
    lens.scale.set(0.149, 0.134, 0.135)
    lens.castShadow = false
    lights.push([arm, 7.15 + lift, z])
  }
  for (const d of [0, 1.1]) {
    const pts = [
      [-32, 12.1 + d * 1.18, -16],
      [-17, 9.8 + d * 1.35, -14],
      [-8, 8.04 + d, -24],
      [-1, 5.82 + d, -32],
      [6.19, 5.74 + d, -39.7],
    ].map((a) => new T.Vector3(...a))
    mesh(
      new T.TubeGeometry(new T.CatmullRomCurve3(pts), 32, 0.013, 5, false),
      cable,
      0,
      0,
      0,
      group,
    ).castShadow = false
  }
  // The lateral service drop terminates in the wood line on the west verge.
  rod([-32, 0, -16], [-32, 13.7, -16], 0.19, pole, 0.098, 16, group)
  const shellMat = mat(0x342f2b, 0.62),
    lid = mat(0x16171a, 0.66)
  for (const [x, z] of [
    [-4.92, -34.7],
    [4.88, -62.8],
    [-4.85, 21.4],
  ]) {
    const body = mesh(new T.CylinderGeometry(0.395, 0.316, 0.89, 4), shellMat, x, 0.64, z, group)
    body.rotation.y = Math.PI / 4
    box(x, 1.104, z, 0.594, 0.073, 0.61, lid, group)
    box(x, 1.149, z, 0.497, 0.037, 0.494, shellMat, group)
    for (const a of [-1, 1]) {
      rod([x + 0.232 * a, 0.216, z - 0.18], [x + 0.288 * a, 0.216, z - 0.18], 0.11, lid, 0.11, 18, group)
      box(x + 0.16 * a, 1.159, z, 0.035, 0.028, 0.395, lid, group)
      rod([x + 0.19 * a, 1.056, z - 0.21], [x + 0.19 * a, 1.096, z - 0.36], 0.019, shellMat, 0.019, 8, group)
    }
    rod([x - 0.19, 1.096, z - 0.36], [x + 0.19, 1.096, z - 0.36], 0.022, shellMat, 0.022, 8, group)
    block(x, z, 0.6, 0.66)
  }
  batch(group)
  const fill = new T.PointLight(0xf9ffe1, 259, 16, 2)
  fill.position.set(3.97, 5.21, -47.3)
  scene.add(fill)
  // Additional luminaires across the side street and the bend.
  for (const [x, y, z] of [
    [-8.4, 4.33, -39.8],
    [7.63, 6.24, -84],
    [9.7, 5.9, -91],
  ]) {
    rod([x, 0.1, z], [x, y, z], 0.073, cable, 0.048, 12)
    block(x, z, 0.14, 0.14)
    const lens = mesh(new T.SphereGeometry(0.116, 16, 9), lamp, x, y, z)
    lens.castShadow = false
    const pool = new T.PointLight(0xffefd6, 53, 14, 2)
    pool.position.set(x, y - 0.21, z)
    scene.add(pool)
  }
  // Diffuse bounce from the lit road and soffits. Keep the pools broad and
  // low to avoid harsh secondary cast shadows on the opposite verge.
  for (const [x, y, z, color, I, radius] of [
    [-7, 5.45, -19.7, 0xffe4ba, 113, 24],
    [-5, 4, -50, 0xffeedc, 107, 24],
    [11, 2.2, -32, 0xffa34c, 10, 10],
    [11, 2.2, -51, 0xffac63, 19, 12],
    [2.5, 2.3, -6.4, 0xffe5cb, 2.45, 7],
  ]) {
    const bounce = new T.PointLight(color, I, radius, 1.92)
    bounce.position.set(x, y, z)
    scene.add(bounce)
  }
  const end = new T.PointLight(0xfff2dc, 62, 15, 2)
  end.position.set(6, 4.4, -91)
  scene.add(end)
  const service = new T.PointLight(0xe3edff, 107, 17, 2)
  service.position.set(1.6, 4.6, -72)
  scene.add(service)
  for (let j = 0; j < 5; j++) {
    const l = new T.SpotLight(0xffe9c5, 490, 28, 1.33, 0.22, 2)
    scene.add(l, l.target)
    l.castShadow = j < 3
    l.shadow.mapSize.setScalar(j ? 1024 : 3072)
    l.shadow.bias = -0.00006
    l.shadow.normalBias = 0.016
    l.shadow.camera.near = 0.4
    l.shadow.camera.far = 24
    l.shadow.autoUpdate = false
    spots.push(l)
  }
  for (let j = 0; j < 8; j++) {
    const light = new T.PointLight(0xff9a42, 7.4, 6.5, 2)
    porch.push(light)
    scene.add(light)
  }
}
const spots = [],
  porch = []
export function relight(camera, dt = 0) {
  const dist = ([x, y, z]) => (x - camera.position.x) ** 2 + (z - camera.position.z) ** 2
  lights.sort((a, b) => dist(a) - dist(b))
  const score = (a) =>
    dist(a) +
    (a[0] < 0 ? 1200 * T.MathUtils.smoothstep(camera.position.x, -3, 1) : 0) +
    Math.max(
      0,
      (a[0] - camera.position.x) * Math.sin(camera.rotation.y) +
        (a[2] - camera.position.z) * Math.cos(camera.rotation.y),
    ) *
      175
  bulbs.sort((a, b) => score(a) - score(b))
  spots.forEach((l, i) => {
    const [x, y, z] = lights[i]
    if (l.position.z !== z) {
      l.intensity = Math.abs(z + 11.45) < 1 ? 598 : 245
      l.position.set(x, y, z)
      l.target.position.set(x + 1.46, 0, z + 1.4)
      l.shadow.needsUpdate = true
    }
  })
  // Hold each visible fitting in its own slot and cross the dark point
  // before that slot is reused. This avoids bright pops during a turn.
  const chosen = bulbs.slice(0, porch.length)
  const requests = chosen.filter((b) => !porch.some((l) => l.sourcePoint === b))
  for (const light of porch) {
    if (!chosen.includes(light.sourcePoint)) {
      light.intensity = dt ? Math.max(0, light.intensity - 25 * dt) : 0
      if (light.intensity > 0) continue
      light.sourcePoint = requests.shift()
      if (!light.sourcePoint) continue
      const [x, y, z] = light.sourcePoint
      light.position.set(x - Math.sign(x) * 0.23, y, z)
    }
    light.intensity = dt ? Math.min(7.4, light.intensity + 27 * dt) : 7.4
  }
}
