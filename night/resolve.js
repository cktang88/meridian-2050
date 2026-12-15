// Spatial edge filtering stays active during motion. At a stationary camera,
// integrate complementary subpixel samples across frames, one render per tick.
// Discard history on movement so disocclusions never inherit old silhouettes.
import { RenderTarget, RenderPipeline, Vector2, Vector3, Quaternion } from 'three/webgpu'
import { texture, uniform, mix, vec4 } from 'three/tsl'

const pattern = [
  [-3, -1],
  [3, 1],
  [1, -3],
  [-1, 3],
  [-1, -1],
  [1, 1],
  [-3, 3],
  [3, -3],
]
export function accumulate(renderer, pipeline, camera) {
  let read = new RenderTarget(1, 1, { depthBuffer: false })
  let write = read.clone()
  const previous = texture(read.texture)
  const weight = uniform(0)
  const now = pipeline.outputNode.rgb
  // Approximate linear-light blending after display mapping, before the
  // final canvas copy. The two display buffers use four bytes per pixel.
  pipeline.outputNode = vec4(mix(now.max(0).pow2(), previous.rgb.pow2(), weight).sqrt(), 1)
  const result = texture(write.texture)
  const present = new RenderPipeline(renderer, result)
  present.outputColorTransform = false
  const lastEye = new Vector3(),
    lastRotation = new Quaternion(),
    size = new Vector2()
  let samples = 0,
    lastFov = 0,
    lastTime = 0
  return (time = performance.now()) => {
    renderer.getDrawingBufferSize(size)
    const moved =
      lastEye.distanceToSquared(camera.position) > 1e-10 ||
      1 - Math.abs(lastRotation.dot(camera.quaternion)) > 1e-12 ||
      lastFov !== camera.fov
    lastEye.copy(camera.position)
    lastRotation.copy(camera.quaternion)
    lastFov = camera.fov
    if (moved || time - lastTime > 140) samples = 0
    lastTime = time
    if (read.width !== size.x || read.height !== size.y) {
      read.setSize(size.x, size.y)
      write.setSize(size.x, size.y)
      renderer.initRenderTarget(read)
      samples = 0
    }
    previous.value = read.texture
    result.value = write.texture
    weight.value = 1 - 1 / Math.min(8, samples + 1)
    const projection = camera.projectionMatrix
    if (samples > 0) {
      const [x, y] = pattern[(samples - 1) % pattern.length]
      projection.elements[8] += x / (4 * size.x)
      projection.elements[9] += y / (4 * size.y)
      camera.projectionMatrixInverse.copy(projection).invert()
    }
    renderer.setRenderTarget(write)
    try {
      pipeline.render()
    } finally {
      if (samples > 0) camera.updateProjectionMatrix()
      renderer.setRenderTarget(null)
    }
    present.render()
    samples++
    const temp = read
    read = write
    write = temp
  }
}
