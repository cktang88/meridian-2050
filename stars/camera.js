// Camera targets are positions on the original focal plane (one unit = 4096 px).
// Use separate local coordinates for ground travel and interstellar travel.
export const clamp = (x, lo, hi) => Math.min(hi, Math.max(lo, x))
const mix = (a, b, t) => a + (b - a) * t
const smooth = (t) => ((t = clamp(t, 0, 1)), t * t * (3 - 2 * t))

export function framing(aspect) {
  const wide = smooth((aspect - 0.72) / 0.93)
  const height = Math.min(1 - 0.07 * wide, 2.72 / aspect)
  return {
    aspect,
    height,
    home: { x: 0, y: Math.max(0.5 + 0.02 * wide, 0.81 - height * 0.38), zoom: 0, shift: 0 },
  }
}

export function limit(camera, view) {
  const h = view.height * Math.exp(-camera.zoom)
  const edge = 1.44 - h * view.aspect * 0.5
  camera.x = clamp(camera.x, -edge, edge)
  camera.y = clamp(camera.y, -0.32 + h * 0.5, 1 - h * 0.5)
  camera.shift = clamp(camera.shift, -1, 1)
}

export function zoomAt(camera, view, delta, u = 0, v = 0) {
  const before = Math.exp(-camera.zoom)
  camera.zoom = clamp(camera.zoom + delta, 0, Math.log(8))
  const step = view.height * (before - Math.exp(-camera.zoom))
  camera.x += u * step * view.aspect
  camera.y += v * step
  limit(camera, view)
}

export function project(camera, view) {
  const { x, y, zoom, shift } = camera
  const h = view.height * Math.exp(-zoom)
  // Leave Earth only once the ground is out of the field of view. When
  // the user aims at the valley the same gesture operates a telephoto lens.
  const sky = smooth((0.708 - y - h * 0.5) / 0.117)
  const z = sky * 0.51 * smooth((zoom - 0.14) / 1.95)
  const dolly = clamp(shift + x * 1.5, -1, 1)
  const forward = 0.024 * (1 - Math.exp(-zoom))
  const eye = [x * z + shift * (0.00036 + z * 0.055), y * z, z]
  const groundEye = [dolly * 0.014 + x * forward, y * forward, forward]
  return { center: [x, y], span: [h * view.aspect, h], eye, groundEye }
}

// A camera spline from the lookout, past the Lagoon, into the bulge and back.
// Logarithmic magnification keeps apparent speed continuous across scales.
export const duration = 54
export function passage(t, home) {
  const keys = [
    [0, home.x, home.y, 0, 0],
    [6, 0.014, 0.633, 0.54, 0.74],
    [14, -0.019, 0.411, 0.76, -0.37],
    [23, -0.004, 0.351, 1.17, 0.1],
    [31, -0.039, 0.414, 1.71, 0.81],
    [38, 0.016, 0.307, 1.57, -0.51],
    [45, 0.022, 0.242, 0.92, -0.42],
    [duration, home.x, home.y, 0, 0],
  ]
  const i = Math.max(
    1,
    keys.findIndex((k) => k[0] >= t),
  )
  const a = keys[Math.max(0, i - 2)],
    b = keys[i - 1],
    c = keys[i],
    d = keys[Math.min(i + 1, keys.length - 1)]
  const u = clamp((t - b[0]) / (c[0] - b[0]), 0, 1)
  function curve(j) {
    const s = i === 1 ? 0 : 0.5 * (c[j] - a[j])
    const e = i === keys.length - 1 ? 0 : 0.5 * (d[j] - b[j])
    return mix(b[j], c[j], smooth(u)) + u * (1 - u) * (s * (1 - u) - e * u)
  }
  return { x: curve(1), y: curve(2), zoom: curve(3), shift: curve(4) }
}
