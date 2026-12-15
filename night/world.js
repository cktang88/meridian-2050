import * as T from 'three/webgpu'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
export const scene = new T.Scene(),
  solids = [],
  bulbs = []
export const bodyRadius = 0.21
export function block(x, z, w, d) {
  solids.push([x, z, w * 0.5 + bodyRadius, d * 0.5 + bodyRadius])
}
export function rng(seed) {
  return () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
}
export const mat = (color, roughness = 0.78, metalness = 0, opts = {}) =>
  new T.MeshStandardMaterial({ color, roughness, metalness, ...opts })
export function mesh(g, m, x, y, z, parent = scene) {
  const o = new T.Mesh(g, m)
  o.position.set(x, y, z)
  o.castShadow = o.receiveShadow = true
  parent.add(o)
  return o
}
const cube = new T.BoxGeometry()
export function box(x, y, z, w, h, d, m, parent) {
  let o = mesh(cube, m, x, y, z, parent)
  o.scale.set(w, h, d)
  return o
}
export function rod(a, b, r, m, r2 = r, n = 9, parent) {
  const A = new T.Vector3(...a),
    B = new T.Vector3(...b),
    p = A.clone().lerp(B, 0.5)
  let o = mesh(new T.CylinderGeometry(r2, r, A.distanceTo(B), n), m, ...p, parent)
  o.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), B.sub(A).normalize())
  return o
}
export function batch(group) {
  group.updateWorldMatrix(true, true)
  const batches = new Map(),
    inv = group.matrixWorld.clone().invert()
  group.traverse((o) => {
    if (!o.isMesh || o.isInstancedMesh || Array.isArray(o.material) || o.material.transparent) return
    const k = [
      o.material.id,
      o.castShadow,
      o.receiveShadow,
      !!o.geometry.index,
      Object.keys(o.geometry.attributes).sort(),
    ].join()
    if (!batches.has(k)) batches.set(k, [])
    batches.get(k).push(o)
  })
  for (let set of batches.values()) {
    if (set.length < 2) continue
    const first = set[0],
      geo = mergeGeometries(
        set.map((o) => o.geometry.clone().applyMatrix4(inv.clone().multiply(o.matrixWorld))),
      )
    if (!geo) continue
    set.forEach((o) => o.removeFromParent())
    const obj = mesh(geo, first.material, 0, 0, 0, group)
    obj.castShadow = first.castShadow
    obj.receiveShadow = first.receiveShadow
  }
}
