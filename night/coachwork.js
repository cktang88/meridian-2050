// Shape the body-in-white, glazing and weatherstrips in the same local
// coordinates. The axle, tyre and low sill datums remain fixed in metres.
import { Matrix4, Vector3, MathUtils } from 'three/webgpu'
const { smoothstep } = MathUtils
function shell(result, x, y, z) {
  const shoulder = smoothstep(y, 0.685, 0.927)
  const cab = smoothstep(y, 0.95, 1.254)
  // The sill line rises into the rear quarter. The trailing edge of
  // the windscreen and the top of the B-pillar share a continuous arch.
  const fall = 0.114 * (1 - smoothstep(z, -0.32, 1.88)) * (0.37 + 0.63 * smoothstep(z, -2.32, -1.37))
  const arch = 0.035 - 0.071 * ((z - 0.295) / 0.89) ** 2
  const height = y + cab * arch - (1 - cab) * shoulder * fall
  // The plan section narrows around both bumpers and headlamp returns.
  const snout = smoothstep(-z, 1.75, 2.39)
  const rear = smoothstep(z, 1.78, 2.38)
  const cheek = smoothstep(Math.abs(x), 0.28, 0.871)
  const glass = smoothstep(y, 0.905, 1.204)
  const depth = z + cheek * (snout * 0.121 - rear * 0.054)
  const breadth = x * (1 - 0.054 * snout - 0.016 * rear + 0.02 * glass)
  return result.set(breadth, height, depth)
}

export function shapeSedan(group) {
  group.updateMatrixWorld(true)
  const p = new Vector3(),
    target = new Vector3(),
    dx = new Vector3(),
    dy = new Vector3(),
    dz = new Vector3()
  const h = 0.0003
  const inv = new Matrix4()
  group.traverse((obj) => {
    if (!obj.isMesh) return
    const geo = obj.geometry
    const a = geo.attributes.position
    inv.copy(obj.matrixWorld).invert()
    const n = geo.attributes.normal
    for (let i = 0; i < a.count; i++) {
      p.fromBufferAttribute(a, i).applyMatrix4(obj.matrixWorld)
      const { x, y, z } = p
      if (y < 0.684 && Math.abs(z) < 1.74) continue
      shell(target, x, y, z)
      // Transform smooth normals by the inverse transpose of the
      // local Jacobian. Rebuilding face normals would lose seam tangency.
      shell(dx, x + h, y, z)
        .sub(target)
        .divideScalar(h)
      shell(dy, x, y + h, z)
        .sub(target)
        .divideScalar(h)
      shell(dz, x, y, z + h)
        .sub(target)
        .divideScalar(h)
      p.fromBufferAttribute(n, i).transformDirection(obj.matrixWorld)
      const A = p.x,
        B = p.y,
        C = p.z
      p.crossVectors(dy, dz).multiplyScalar(A)
      target.applyMatrix4(inv)
      a.setXYZ(i, target.x, target.y, target.z)
      p.addScaledVector(target.crossVectors(dz, dx), B)
      p.addScaledVector(target.crossVectors(dx, dy), C).transformDirection(inv)
      n.setXYZ(i, p.x, p.y, p.z)
    }
    geo.boundingSphere = geo.boundingBox = null
  })
}
