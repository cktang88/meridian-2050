import { PassNode, Frustum, Matrix4, NoToneMapping, ColorManagement, RendererUtils } from 'three/webgpu'

// Initial weights follow the measured shader and draw costs in WebKit.
// One family may share a pipeline across hundreds of meshes.
const families = {
  street: ['Streetlights and shadow maps', 5],
  envelope: ['Brickwork and house trim', 3],
  roofs: ['Roofs and siding', 2],
  doors: ['Garage door enamel', 1],
  sky: ['Night sky and clouds', 0.7],
  trees: ['Tree bark and branches', 1],
  foliage: ['Leaf scattering', 2],
  grass: ['Grass and fallen leaves', 1.4],
  turf: ['Lawn and soil', 1],
  concrete: ['Brushed concrete', 1.4],
  road: ['Asphalt and road repairs', 2],
  grit: ['Loose stone and grit', 1],
  trim: ['Metal and rubber', 3],
  paint: ['Vehicle paint and clearcoat', 3],
  // Keep transparent materials together, in Three's back-to-front order.
  glass: ['Glass, refraction and lenses', 5],
}

function family(object, fleet) {
  const m = object.material
  if (m.transparent || m.transmission) return 'glass'
  if (fleet.has(object)) {
    return m.isMeshPhysicalMaterial || m.isMeshPhysicalNodeMaterial ? 'paint' : 'trim'
  }
  if (m.isMeshBasicNodeMaterial) return 'sky'
  if (m.name === 'Utility pole' || m.isMeshBasicMaterial) return 'street'
  if (m.type === 'LeafMaterial') return 'foliage'
  if (m.type === 'NightGrassMaterial') return 'grass'
  if (m.name === 'Dormant sod') return 'turf'
  if (m.name === 'Broom concrete') return 'concrete'
  if (m.name === 'Road aggregate' || m.name === 'Bitumen seals') return 'road'
  if (object.name === 'Loose aggregate') return 'grit'
  if (m.isMeshStandardNodeMaterial) return 'trees'
  if (m.normalMap?.name === 'Enamel tangent normals') return 'doors'
  if (['lap tangent normals', 'asphalt tangent normals'].includes(m.normalMap?.name)) return 'roofs'
  return 'envelope'
}

function visibleBatches({ scene, camera }, vehicles) {
  camera.updateMatrixWorld()
  scene.updateMatrixWorld()
  const vp = new Matrix4().multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)
  const frustum = new Frustum().setFromProjectionMatrix(vp, camera.coordinateSystem)
  const fleet = new WeakSet()
  for (const vehicle of vehicles) vehicle.traverse((o) => fleet.add(o))
  const members = new WeakMap()
  const visible = new Set()
  scene.traverseVisible((o) => {
    if (!o.isMesh || !o.layers.test(camera.layers)) return
    const group = family(o, fleet)
    members.set(o, group)
    if (!o.frustumCulled || frustum.intersectsObject(o)) visible.add(group)
  })
  const batches = Object.keys(families).filter((k) => visible.has(k))
  return { members, batches }
}

// Render directly into the normal color, albedo, normal and depth buffers.
// This gives the browser a paint opportunity between real shader builds.
// A compile-only pass can't resolve viewport textures for refractive glass.
export class StreetPass extends PassNode {
  constructor(scene, camera) {
    super(PassNode.COLOR, scene, camera)
  }

  async prepare(renderer, vehicles, progress) {
    const { scene, camera } = this
    camera.coordinateSystem = renderer.coordinateSystem
    camera.updateProjectionMatrix()
    const { members, batches } = visibleBatches(this, vehicles)
    const total = batches.reduce((s, k) => s + families[k][1], 0)
    const state = RendererUtils.saveRendererState(renderer)
    try {
      renderer.toneMapping = NoToneMapping
      renderer.outputColorSpace = ColorManagement.workingColorSpace
      let completed = 0
      for (const [index, key] of batches.entries()) {
        const [name, weight] = families[key]
        await progress(completed / total, name, index + 1, batches.length + 1)
        // The light cameras must see all casters, even in the first batch.
        renderer.setRenderObjectFunction((o, s, c, ...args) => {
          if (s !== scene || c !== camera || members.get(o) === key) renderer.renderObject(o, s, c, ...args)
        })
        if (index === 0) {
          super.updateBefore({ renderer })
          renderer.setRenderTarget(this.renderTarget)
          renderer.setMRT(this.getMRT())
          renderer.autoClear = false
        } else renderer.render(scene, camera)
        // WebGPU may defer the expensive work until after submission.
        if (renderer.backend.isWebGPUBackend) await renderer.backend.device.queue.onSubmittedWorkDone()
        completed += weight
      }
    } finally {
      RendererUtils.restoreRendererState(renderer, state)
    }
    await progress(1, 'Occlusion, bloom and reflections', batches.length + 1, batches.length + 1)
    this.prepared = batches.length > 0
  }

  updateBefore(frame) {
    // The first post-processing pass consumes the frame we just built.
    // Every subsequent animation tick renders the complete street normally.
    if (!this.prepared) return super.updateBefore(frame)
    this.prepared = false
  }
}
