import { CanvasTexture, Vector2, LinearMipmapLinearFilter, LinearFilter, MathUtils } from 'three/webgpu'
import {
  Fn,
  Loop,
  If,
  texture,
  uniform,
  uniformArray,
  vec2,
  vec3,
  vec4,
  float,
  uv,
  smoothstep,
  mix,
  convertToTexture,
  perspectiveDepthToViewZ,
  screenSize,
} from 'three/tsl'
import { rng } from './world.js'

// Full-frame 24 mm sensor height. Keep the same vertical field across aspect ratios.
export const lensFov = (mm) => MathUtils.radToDeg(2 * Math.atan(12 / mm))
const focal = uniform(0.026),
  stop = uniform(2.8)

export function setLens(camera, aperture) {
  focal.value = 0.012 / Math.tan(MathUtils.degToRad(camera.fov) * 0.5)
  stop.value =
    aperture > 0
      ? MathUtils.clamp(aperture, 1.2, 16)
      : MathUtils.lerp(3.5, 1.8, MathUtils.smoothstep(focal.value, 0.026, 0.076))
}

// Fixed on the front element. Defocused specks and a few wider drying marks
// scatter veiling light locally rather than drawing dots over the night sky.
function dustGlass() {
  const c = document.createElement('canvas'),
    w = (c.width = 1024),
    h = (c.height = 768)
  const g = c.getContext('2d')
  const rand = rng(83207)
  g.fillStyle = '#000'
  g.fillRect(0, 0, w, h)
  g.globalCompositeOperation = 'lighter'
  for (let k = 0; k < 1620; k++) {
    const x = rand() * w,
      y = rand() * h
    const large = k < 64
    const r = large ? 8 + rand() * 26 : 1.5 + 6 * rand() ** 3
    const opacity = (large ? 0.09 : 0.27) * (0.4 + 0.6 * rand())
    const halo = g.createRadialGradient(x, y, 0, x, y, r)
    const a = 'rgba(255,255,255,'
    halo.addColorStop(0, a + opacity * (large ? 0.32 : 1) + ')')
    halo.addColorStop(0.68, a + opacity * 0.65 + ')')
    halo.addColorStop(0.83, a + opacity + ')')
    halo.addColorStop(1, a + '0)')
    g.fillStyle = halo
    g.fillRect(x - r, y - r, 2 * r, 2 * r)
  }
  const map = new CanvasTexture(c)
  map.magFilter = LinearFilter
  return texture(map, uv()).r
}

export function expose(camera, color, depth, glow, focus) {
  const distance = (d) => perspectiveDepthToViewZ(d, float(camera.near), float(camera.far)).negate()
  // A small center-weighted cross on the subject. Use the median to avoid
  // pulling focus onto a single branch, wire or sparkle.
  const read = (x, y) => distance(depth.sample(vec2(x, y)).r)
  const a = read(0.464, 0.558),
    b = read(0.5, 0.576),
    c = read(0.536, 0.558)
  const af = a
    .min(b)
    .max(c.min(a.max(b)))
    .clamp(0.46, 60)
  const plane = focus > 0 ? float(MathUtils.clamp(focus, 0.3, 150)) : af
  const z = distance(depth.r)
  // Thin lens circle of confusion, signed radius in sensor heights.
  const coc = focal
    .pow2()
    .mul(z.sub(plane))
    .div(stop.mul(0.048).mul(z).mul(plane.sub(focal)))
  const plate = convertToTexture(vec4(color, coc.clamp(-0.019, 0.019)))
  // A pupil tap covers several sensor samples at large defocus. Filter
  // that area in linear light to keep distant bulbs from splitting into dots.
  plate.value.generateMipmaps = true
  plate.value.minFilter = LinearMipmapLinearFilter
  const N = 32
  const points = uniformArray(
    Array.from({ length: N }, (_, i) => {
      const angle = i * 2.39996323
      const radius = Math.sqrt((i + 0.5) / N)
      return new Vector2(Math.cos(angle) * radius, Math.sin(angle) * radius)
    }),
  )
  const optical = Fn(() => {
    const d = uv().sub(0.5)
    const radial = d.dot(d).mul(2)
    const coord = uv().sub(d.mul(radial).mul(0.0032))
    const center = plate.sample(coord).toVar()
    const radius = center.a.abs().mul(screenSize.y).toVar()
    const value = center.rgb.toVar()
    If(radius.greaterThan(0.48), () => {
      const lod = radius.mul(0.314).max(1).log2().toVar()
      const sum = plate.sample(coord).level(lod).rgb.toVar()
      const total = float(1).toVar()
      Loop(N, ({ i }) => {
        const q = points.element(i)
        const tap = plate
          .sample(coord.add(q.mul(radius).div(screenSize)))
          .level(lod)
          .toVar()
        // Stop foreground silhouettes bleeding into blurred distant lights.
        const reach = tap.a.abs().mul(screenSize.y)
        const w = smoothstep(-1, 0.5, reach.sub(q.length().mul(radius))).mul(
          smoothstep(-0.0006, 0, center.a.mul(tap.a).mul(500)),
        )
        sum.addAssign(tap.rgb.mul(w))
        total.addAssign(w)
      })
      value.assign(mix(center.rgb, sum.div(total), smoothstep(0.48, 1.3, radius)))
    })
    const dust = dustGlass()
    const haze = glow.rgb.min(vec3(0.92)).add(value.min(vec3(0.35)).mul(0.18))
    return vec4(value.mul(dust.mul(-0.042).add(1)).add(haze.mul(dust).mul(1.24)), 1)
  })
  return convertToTexture(optical()).rgb
}

// Lateral chromatic aberration vanishes on axis. Offset red and blue only
// after the aperture integration so highlights keep their rounded shape.
export function fringe(image) {
  const d = uv().sub(0.5)
  const offset = d.mul(d.dot(d)).mul(0.00164)
  return vec3(image.sample(uv().add(offset)).r, image.g, image.sample(uv().sub(offset)).b)
}
