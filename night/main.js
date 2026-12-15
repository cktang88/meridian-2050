import { ao } from 'three/addons/tsl/display/GTAONode.js'
import { ambience } from './ambience.js'
import { walk } from './walk.js'
import { cars } from './cars.js'
import { plants } from './plants.js'
import * as T from 'three/webgpu'
import {
  pass,
  mrt,
  output,
  normalView,
  metalness,
  roughness,
  vec4,
  uv,
  hash,
  screenCoordinate,
  renderOutput,
} from 'three/tsl'
import { ssr } from 'three/addons/tsl/display/SSRNode.js'
import { bloom } from 'three/addons/tsl/display/BloomNode.js'
import { fxaa } from 'three/addons/tsl/display/FXAANode.js'
import { scene } from './world.js'
import { ground } from './ground.js'
import { houses } from './houses.js'
import { sky, utilities, relight, seconds } from './lighting.js'
const params = new URLSearchParams(location.search),
  still = params.has('still')
const renderer = new T.WebGPURenderer({ forceWebGL: params.has('gl'), antialias: false })
await renderer.init()
console.log(renderer.backend.isWebGPUBackend ? 'WebGPU' : 'WebGL2')
renderer.shadowMap.enabled = true
renderer.shadowMap.type = T.PCFShadowMap
renderer.toneMapping = T.ACESFilmicToneMapping
renderer.toneMappingExposure = 1
document.body.append(renderer.domElement)
const camera = new T.PerspectiveCamera(52, 1, 0.065, 210)
camera.rotation.order = 'YXZ'
let budget = 2200000
function resize() {
  const scale = still ? 1 : Math.min(devicePixelRatio, Math.sqrt(budget / (innerWidth * innerHeight)))
  renderer.setSize(Math.round(innerWidth * scale), Math.round(innerHeight * scale), false)
  renderer.domElement.style.cssText = 'width:100vw;height:100dvh'
  camera.aspect = innerWidth / innerHeight
  camera.updateProjectionMatrix()
}
resize()
window.onresize = resize
function frame(i = 1) {
  camera.position.set(1.48, 1.78, 0)
  camera.rotation.set(0.0413, -0.15926, 0, 'YXZ')
  camera.fov = 50.29
  if (i === 2) {
    camera.fov = 23.566
    camera.rotation.set(0.03397, -0.22879, 0, 'YXZ')
  }
  if (i === 3) {
    camera.position.set(6.82, 1.74, -8)
    camera.rotation.set(-0.09, -0.45, 0, 'YXZ')
  }
  if (i === 4) {
    camera.position.set(1, 1.67, -18)
    camera.rotation.set(-0.02, -2.69, 0, 'YXZ')
  }
  if (i === 5) {
    camera.position.set(2, 1.69, -33)
    camera.rotation.set(0.013, -0.12, 0, 'YXZ')
  }
  if (i === 6) {
    camera.position.set(-2, 1.7, -3)
    camera.rotation.set(-0.02, 1.04, 0, 'YXZ')
  }
  camera.updateProjectionMatrix()
}
frame(Number(params.get('view')))
sky()
ground()
houses()
utilities()
plants()
cars()
console.log('built')
const pipeline = new T.RenderPipeline(renderer),
  passNode = pass(scene, camera)
passNode.setMRT(mrt({ output, normal: vec4(normalView, metalness.mul(roughness.oneMinus())) }))
const beauty = passNode.getTextureNode(),
  normals = passNode.getTextureNode('normal')
const reflections = ssr(beauty, passNode.getTextureNode('depth'), normals, normals.a, null, camera)
reflections.resolutionScale = 0.6
reflections.maxDistance.value = 9
reflections.thickness.value = 0.16
reflections.quality.value = 0.35
const glow = bloom(beauty, 0.19, 0.39, 1.08)
const contact = ao(passNode.getTextureNode('depth'), normals, camera)
contact.resolutionScale = 0.65
contact.radius.value = 0.56
contact.thickness.value = 0.43
contact.samples.value = 12
const color = beauty.rgb.mul(contact.r.mul(0.7).add(0.3)).add(glow.rgb).add(reflections.rgb.mul(0.72))
const vignette = uv().sub(0.5).length().pow(2).mul(0.43).oneMinus()
const film = renderOutput(vec4(color.mul(vignette), 1), T.ACESFilmicToneMapping, T.SRGBColorSpace)
pipeline.outputColorTransform = false
pipeline.outputNode = vec4(
  fxaa(film).rgb.add(
    hash(screenCoordinate.x.add(screenCoordinate.y.mul(4096)))
      .sub(0.5)
      .mul(0.021),
  ),
  1,
)
const target =
  still && renderer.backend.isWebGPUBackend
    ? new T.RenderTarget(innerWidth, innerHeight, { depthBuffer: false })
    : null
if (target) {
  renderer.setRenderTarget(target)
  const view = document.createElement('canvas')
  view.width = innerWidth
  view.height = innerHeight
  renderer.domElement.replaceWith(view)
  window.resolveFrame = async () => {
    const bytes = await renderer.readRenderTargetPixelsAsync(target, 0, 0, innerWidth, innerHeight)
    // WebGPU readback pads all but the last row to 256-byte boundaries.
    const rowBytes = innerWidth * 4
    const stride = Math.ceil(rowBytes / 256) * 256
    const image = new ImageData(innerWidth, innerHeight)
    for (let y = 0; y < innerHeight; y++) {
      image.data.set(bytes.subarray(y * stride, y * stride + rowBytes), y * rowBytes)
    }
    view.getContext('2d').putImageData(image, 0, 0)
  }
}
function render() {
  relight(camera)
  pipeline.render()
}
if (still)
  window.shot = (i, t = 0) => {
    frame(i)
    seconds.value = t
    render()
  }
render()
document.querySelector('progress').remove()
window.ready = true
console.log('ready', renderer.info.render.calls, renderer.info.render.triangles)
const sound = ambience(),
  update = walk(camera, renderer.domElement, frame)
let last = 0
if (!still) {
  let warmup = 0,
    elapsed = 0,
    count = 0
  renderer.setAnimationLoop((t) => {
    const dt = (t - last) * 0.001
    last = t
    update(Math.min(0.08, dt))
    sound(camera)
    seconds.value = t * 0.001
    render()
    // Adapt pixel count only after shader warmup, with hysteresis between steps.
    if (warmup++ < 20 || document.hidden) return
    elapsed += dt
    if (++count >= 45) {
      const fps = count / elapsed
      const next =
        fps < 32 ? Math.max(540000, budget * 0.72) : fps > 56 ? Math.min(2200000, budget * 1.15) : budget
      if (next !== budget) {
        budget = next
        resize()
      }
      count = elapsed = 0
    }
  })
}
