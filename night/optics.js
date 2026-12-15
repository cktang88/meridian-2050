import { Vector3, Vector4 } from 'three/webgpu'
import { uniform, uv, vec3, vec2, smoothstep, dot } from 'three/tsl'
import { lights } from './lighting.js'

// Faint diffraction around the brightest luminaires. Test the actual HDR
// radiance at each projected emitter, so objects between lens and lamp occlude it.
const points = Array.from({ length: 3 }, () => uniform(new Vector4()))
const coords = new Vector3(),
  aspect = uniform(1)
export function trackSources(camera) {
  camera.updateMatrixWorld()
  aspect.value = camera.aspect
  const visible = []
  for (const [x, y, z] of lights) {
    coords.set(x, y + 0.109, z).applyMatrix4(camera.matrixWorldInverse)
    if (coords.z > -0.5) continue
    const dist = coords.length()
    coords.applyMatrix4(camera.projectionMatrix)
    if (Math.max(Math.abs(coords.x), Math.abs(coords.y)) >= 1) continue
    visible.push([coords.x * 0.5 + 0.5, 0.5 - 0.5 * coords.y, dist])
  }
  visible.sort((a, b) => a[2] - b[2])
  points.forEach((p, i) => {
    if (!visible[i]) p.value.set(0.5, 0.5, 0, 0)
    else {
      const [u, v, d] = visible[i]
      p.value.set(u, v, Math.min(1, 36 / d), Math.min(1.9, 47 / camera.fov))
    }
  })
}
export function diffraction(beauty) {
  let result = vec3(0)
  for (const pt of points) {
    const luminance = beauty.sample(pt.xy).g
    const brightness = smoothstep(2, 28, luminance).mul(pt.z)
    const d = uv().sub(pt.xy).mul(vec2(aspect, 1))
    const r = d.length().mul(820).div(pt.w.max(0.75))
    const ray = (axis) => dot(d, axis).abs().mul(710).div(r.mul(0.055).add(1.1)).add(1).pow(-2)
    const spikes = ray(vec2(0.9659, 0.2588))
      .add(ray(vec2(-0.2588, 0.9659)))
      .add(ray(vec2(0.866, -0.5)).mul(0.33))
    const veil = r.mul(0.066).add(1).pow(-2.32)
    const glare = veil.mul(spikes.mul(0.31).add(0.12)).mul(brightness)
    result = result.add(vec3(1, 0.78, 0.54).mul(glare))
  }
  return result
}
