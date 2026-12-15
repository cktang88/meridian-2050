// Diffuse transport and atmospheric single scattering, evaluated in linear HDR.
// The depth belongs to the perspective scene camera, not the full-screen quad.
import * as T from 'three/webgpu'
import {
  Fn,
  Loop,
  If,
  float,
  uniform,
  uniformArray,
  vec2,
  vec3,
  vec4,
  uv,
  texture,
  texture3D,
  getViewPosition,
  dot,
  smoothstep,
  atan,
  tan,
  hash,
  screenCoordinate,
} from 'three/tsl'
import { poles } from './calibration.js'
import field from './bake/irradiance.png?inline'
import shadows from './bake/visibility.png?inline'

export async function loadTransport() {
  const img = new Image()
  img.src = field
  const [visibility] = await Promise.all([new T.TextureLoader().loadAsync(shadows), img.decode()])
  visibility.flipY = false
  visibility.generateMipmaps = false
  visibility.minFilter = T.LinearFilter
  visibility.colorSpace = T.NoColorSpace
  const canvas = document.createElement('canvas')
  canvas.width = img.width
  canvas.height = img.height
  const c = canvas.getContext('2d')
  c.drawImage(img, 0, 0)
  const pixels = c.getImageData(0, 0, canvas.width, canvas.height).data
  const volume = new T.Data3DTexture(new Uint8Array(pixels.buffer), 56 * 6, 14, 184)
  volume.magFilter = volume.minFilter = T.LinearFilter
  volume.needsUpdate = true
  return { volume, visibility }
}

export function transport(camera, maps, depth, normals, albedo, still) {
  const inverse = uniform(camera.projectionMatrixInverse)
  const world = uniform(camera.matrixWorld)
  const lamps = uniformArray(
    poles.map(([, z, x, h]) => new T.Vector4(x, h - 0.27, z, z === -11.45 ? 598 : 245)),
  )
  const visibility = texture(maps.visibility)
  const field = texture3D(maps.volume)
  const steps = still ? 10 : 6
  const integration = Fn(() => {
    const point = getViewPosition(uv(), depth.r, inverse).toVar()
    const ray = world.mul(vec4(point.normalize(), 0)).xyz.toVar()
    const distance = point.length().min(115).toVar()
    const eye = world.mul(vec4(0, 0, 0, 1)).xyz.toVar()
    const N = world.mul(vec4(normals.xyz, 0)).xyz.toVar()
    const p = world.mul(vec4(point, 1)).xyz.add(N.mul(0.205)).toVar()
    // Six signed-axis lobes per probe. Each lobe already contains
    // cosine-weighted incoming light divided by pi. Clamp to texel
    // centres so the trilinear filter never reaches an adjacent lobe.
    const q = p
      .add(vec3(17.5, 0, 85))
      .div(vec3(35, 7, 115))
      .toVar()
    const bounds = q.min(q.oneMinus())
    const limit = smoothstep(0, 0.035, bounds.x.min(bounds.z))
      .mul(smoothstep(0.87, 1, q.y).oneMinus())
      .mul(smoothstep(-0.06, 0.01, q.y))
    const local = q.x.clamp(0.5 / 56, 1 - 0.5 / 56)
    function irradiance(c, axis) {
      const u = local.add(c.lessThan(0).select(3, 0)).add(axis).div(6)
      const energy = field.sample(vec3(u, q.yz)).rgb
      return energy.mul(energy).mul(c.mul(c))
    }
    const incoming = irradiance(N.x, 0).add(irradiance(N.y, 1)).add(irradiance(N.z, 2))
    const bounce = incoming.mul(albedo.rgb.clamp()).mul(limit).mul(0.76).toVar()

    // Equiangular integration around each streetlight. Let s=b+a tan(theta)
    // along the camera ray. The Jacobian cancels 1/r^2, leaving dtheta/a.
    // Stop the march at the nearest visible surface or light range boundary.
    const scatter = float(0).toVar()
    const jitter = hash(screenCoordinate.x.add(screenCoordinate.y.mul(6673)))
      .mul(0.56)
      .add(0.22)
    Loop(8, ({ i }) => {
      const lamp = lamps.element(i).toVar()
      const offset = lamp.xyz.sub(eye).toVar()
      const b = dot(offset, ray).toVar()
      const closest = ray.mul(b).sub(offset)
      const r2 = dot(closest, closest)
        .add(0.16 * 0.16)
        .toVar()
      If(
        r2
          .lessThan(28 * 28)
          .and(b.greaterThan(-28))
          .and(b.lessThan(distance.add(28))),
        () => {
          const a = r2.sqrt().toVar()
          const span = float(28 * 28)
            .sub(r2)
            .sqrt()
          const start = b.negate().max(span.negate())
          const end = distance.sub(b).min(span)
          const lo = atan(start.div(a)).toVar()
          const arc = atan(end.div(a)).sub(lo).max(0).toVar()
          const subtotal = float(0).toVar()
          Loop({ start: 0, end: steps, name: 'j', type: 'int' }, ({ j }) => {
            const theta = lo.add(arc.mul(float(j).add(jitter)).div(steps))
            const s = b.add(a.mul(tan(theta))).toVar()
            const travel = ray.mul(s).sub(offset).toVar()
            const range = travel.length().max(0.01).toVar()
            const oct = travel.xz.div(travel.abs().dot(vec3(1)).max(0.001))
            const pixel = vec2(oct.x.add(oct.y), oct.x.sub(oct.y))
              .mul(0.5)
              .add(0.5)
              .clamp(0.5 / 256, 1 - 0.5 / 256)
            const chart = vec2(pixel.x, pixel.y.add(float(i)).div(8))
            const blocker = visibility.sample(chart).level(0).r.mul(28)
            const lit = smoothstep(-0.16, 0.13, blocker.sub(range))
            const cone = smoothstep(-0.06, 0.26, travel.y.negate().div(range))
            const window = range.div(28).pow(4).oneMinus().max(0).pow2()
            // Henyey-Greenstein phase, g = .46. Photon travels from
            // emitter to sample then back along the negative view ray.
            const cosine = dot(ray, travel).negate().div(range).clamp(-1, 1)
            const phase = float(0.7884 / (4 * Math.PI)).div(cosine.mul(-0.92).add(1.2116).pow(1.5))
            const transmittance = s.add(range).mul(-0.00145).exp()
            subtotal.addAssign(phase.mul(transmittance).mul(lit).mul(window).mul(cone))
          })
          scatter.addAssign(subtotal.mul(arc).mul(lamp.w).div(a.mul(steps)))
        },
      )
    })
    const air = vec3(1, 0.834, 0.651).mul(scatter).mul(0.000236)
    const transmission = distance.mul(-0.00145).exp()
    return vec4(air.add(bounce.mul(transmission)), transmission)
  })
  return integration()
}
