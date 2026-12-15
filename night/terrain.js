import { MathUtils as M } from 'three/webgpu'

export function vergeOffset(z) {
  const bend = M.smoothstep(-z, 12, 29) * (1 - M.smoothstep(-z, 32, 51))
  const cut = M.smoothstep(z, -10, -4) * (1 - M.smoothstep(z, 0, 7))
  return 0.87 * bend + 0.355 * cut
}

export function groundLevel(x, z) {
  const side = x > 0 ? 1 : -1,
    d = Math.abs(x)
  const approach = Math.abs(((z + 9 + 106 - (side === 1 ? 0 : 8) + 180) % 18) - 9)
  const lip = 4.36 - (x > 0 ? vergeOffset(z) : 0)
  const ramp = x > 0 ? Math.min(approach, Math.abs(z + 4.6) - 0.45) : approach
  const level = M.smoothstep(d, lip - 0.05, lip + 0.27)
  const rise = M.smoothstep(d, lip, 6.12)
  const bank = M.lerp(rise, level, M.smoothstep(ramp, 2.62, 3.43))
  return 0.109 * bank * (x < 0 ? M.smoothstep(Math.abs(z + 26), 3, 3.32) : 1)
}
