import { MathUtils as M } from 'three/webgpu'

export function vergeOffset(z) {
  const bend = M.smoothstep(-z, 12, 29) * (1 - M.smoothstep(-z, 32, 51))
  const cut = M.smoothstep(z, -10, -4) * (1 - M.smoothstep(z, 0, 7))
  return 0.87 * bend + 0.355 * cut
}

export function westOffset(z) {
  return 0.95 * M.smoothstep(-z, 11.4, 20.4) * (1 - M.smoothstep(-z, 33.3, 43))
}

export function groundLevel(x, z) {
  const side = x > 0 ? 1 : -1,
    d = Math.abs(x)
  const approach = Math.abs(((z + 9 + 106 - (side === 1 ? 0 : 8) + 180) % 18) - 9)
  const lip = 4.36 - (x > 0 ? vergeOffset(z) : westOffset(z))
  const ramp = x > 0 ? Math.min(approach, Math.abs(z + 4.33) - 0.39) : approach
  const level = M.smoothstep(d, lip - 0.05, lip + 0.27)
  const rise = M.smoothstep(d, lip, 6.12)
  const bank = M.lerp(rise, level, M.smoothstep(ramp, 2.62, 3.43))
  return 0.109 * bank * (x < 0 ? M.smoothstep(Math.abs(z + 27.1), 1.9, 2.22) : 1)
}

// Match the sod to the depressed back edge of each rolled curb return.
export function turfDrop(x, z) {
  if ((x > 0 && z >= -13 && z <= -1) || (x < 0 && z >= -25 && z <= -11)) return 0
  const off = Math.abs(((z + 115 - (x > 0 ? 0 : 8) + 180) % 18) - 9)
  const start = 4.575 - (x > 0 ? vergeOffset(z) : westOffset(z))
  return 0.053 * (1 - M.smoothstep(off, 3, 4)) * M.clamp((6.125 - Math.abs(x)) / (6.125 - start), 0, 1)
}
