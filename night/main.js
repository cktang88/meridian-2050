import { StreetPass } from './shaders.js'
import { lensFov, setLens, expose, fringe } from './lens.js'
import { accumulate } from './resolve.js'
import { stage, reveal, showFailure, checkFirstRender } from './arrival.js'
import { packBulbs } from './lightBank.js'
import { transport, loadTransport } from './transport.js'
import { readProbes, groundLight, reflectionsAtCars } from './probes.js'
import { wide, tight, referenceCamera } from './calibration.js'
import { diffraction, trackSources } from './optics.js'
import { measure } from './survey.js'
import { ao } from 'three/addons/tsl/display/GTAONode.js'
import { ambience } from './ambience.js'
import { walk } from './walk.js'
import { cars } from './cars.js'
import { plants } from './plants.js'
import * as T from 'three/webgpu'
import {
  convertToTexture,
  vec2,
  vec3,
  screenSize,
  smoothstep,
  mix,
  uniform,
  mrt,
  output,
  normalView,
  diffuseColor,
  transmission,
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
// Safari and iOS browsers share WebKit's graphics stack. Prefer its GL
// backend for these complex physical materials, including on WebGPU devices.
const webkit =
  /AppleWebKit/.test(navigator.userAgent) &&
  (/iPhone|iPad|iPod|Version\/.*Safari/.test(navigator.userAgent) || /Apple/.test(navigator.vendor))
let forceWebGL = params.has('gl') || (webkit && !params.has('gpu'))
window.addEventListener('error', showFailure)
window.addEventListener('unhandledrejection', showFailure)
await stage(1, 'Preparing the renderer')
// Software WebGPU adapters can render offscreen while lacking a canvas
// swap chain. WebGL 2 handles presentation on those systems.
if (!still && !forceWebGL && navigator.gpu && !params.has('gpu')) {
  const adapter = await navigator.gpu.requestAdapter().catch(() => null)
  forceWebGL = !adapter || !!adapter.info?.isFallbackAdapter
}
const renderer = new T.WebGPURenderer({ forceWebGL, antialias: false })
await renderer.init()
await stage(3, 'Loading materials and lighting')
const [probes, grade, radiance] = await Promise.all([readProbes(), groundLight(), loadTransport(), measure()])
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
// Hold the projection steady while the first frame is built across paints.
let pendingResize = false
window.onresize = () => {
  pendingResize = true
}
function frame(i = 1) {
  referenceCamera(camera, i === 2 ? tight : wide)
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
  if (i === 7 || i === 8) {
    camera.position.set(...(i === 7 ? [1.3, 1.78, -3] : [1.73, 1.78, -4.82]))
    camera.lookAt(...(i === 7 ? [3.95, 1.1, -11.4] : [2.67, 1.31, -10.58]))
    camera.fov = lensFov(i === 7 ? 50 : 80)
  }
  camera.updateProjectionMatrix()
}
frame(Number(params.get('view')))
await stage(6, 'Building the street')
sky()
houses()
utilities()
await stage(13, 'Growing trees and hedges')
plants()
await stage(22, 'Assembling the vehicles')
const startOfFleet = scene.children.length
cars()
const vehicles = scene.children.slice(startOfFleet)
reflectionsAtCars(vehicles, probes)
await stage(29, 'Preparing pavement and grass')
ground(grade)
await stage(39, 'Setting up reflections')
const syncBulbs = packBulbs(renderer, scene)
console.log('built')
const pipeline = new T.RenderPipeline(renderer),
  passNode = new StreetPass(scene, camera)
passNode.setMRT(
  mrt({
    output,
    albedo: vec4(diffuseColor.rgb.mul(metalness.oneMinus()).mul(transmission.mul(0.77).oneMinus()), 1),
    normal: vec4(normalView, metalness.mul(roughness.oneMinus())),
  }),
)
const beauty = passNode.getTextureNode(),
  normals = passNode.getTextureNode('normal')
const reflections = ssr(beauty, passNode.getTextureNode('depth'), normals, normals.a, null, camera)
reflections.resolutionScale = 0.6
reflections.maxDistance.value = 9
reflections.thickness.value = 0.16
reflections.quality.value = 0.35
const glow = bloom(beauty, 0.14, 0.48, 1.08)
const contact = ao(passNode.getTextureNode('depth'), normals, camera)
contact.resolutionScale = 0.65
contact.radius.value = 0.56
contact.thickness.value = 0.43
contact.samples.value = 12
const volume = transport(
  camera,
  radiance,
  passNode.getTextureNode('depth'),
  normals,
  passNode.getTextureNode('albedo'),
  still,
)
const color = beauty.rgb
  .mul(volume.a)
  .add(volume.rgb)
  .mul(contact.r.mul(0.8).add(0.2))
  .add(glow.rgb)
  .add(diffraction(beauty))
  .add(reflections.rgb.mul(0.44))
const vignette = uv().sub(0.5).length().pow(2).mul(0.33).oneMinus()
const glass = expose(
  camera,
  color.clamp(0, 256),
  passNode.getTextureNode('depth'),
  glow,
  Number(params.get('focus')),
)
const film = renderOutput(vec4(glass.mul(vignette), 1), T.ACESFilmicToneMapping, T.SRGBColorSpace)
pipeline.outputColorTransform = false
// Preserve the small contrast changes in the asphalt and brushed concrete
// without sharpening silhouettes or increasing the brightness of lamp halos.
const image = convertToTexture(vec4(fringe(convertToTexture(film)), 1))
const cleaned = fxaa(image).rgb
const stepUV = vec2(1).div(screenSize)
const neighbours = image
  .sample(uv().add(stepUV))
  .rgb.add(image.sample(uv().sub(stepUV)).rgb)
  .add(image.sample(uv().add(stepUV.mul(vec2(-1, 1)))).rgb)
  .add(image.sample(uv().add(stepUV.mul(vec2(1, -1)))).rgb)
  .mul(0.25)
const detail = image.rgb.sub(neighbours)
const crisp = smoothstep(0.18, 0.41, detail.g.abs())
  .oneMinus()
  .mul(smoothstep(0.11, 0.3, cleaned.g))
const gradation = cleaned.add(
  detail
    .clamp(-0.095, 0.095)
    .mul(smoothstep(0.5, 0.95, uv().y).mul(0.235).add(0.144))
    .mul(crisp),
)
const lens = uniform(0)
const balanced = gradation.mul(mix(vec3(1.01, 1.023, 1.04), vec3(0.999, 0.967, 0.94), lens))
const dither = hash(screenCoordinate.x.add(screenCoordinate.y.mul(4096))).sub(0.5)
pipeline.outputNode = vec4(balanced.add(dither.mul(0.014)), 1)
const draw = still ? () => pipeline.render() : accumulate(renderer, pipeline, camera)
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
function updateLighting(dt = 0) {
  setLens(camera, Number(params.get('fstop')))
  relight(camera, dt)
  syncBulbs()
  trackSources(camera)
  lens.value = T.MathUtils.smoothstep(50 - camera.fov, 0, 26)
}
function render(dt = 0) {
  updateLighting(dt)
  draw()
}
if (still) {
  window.detail = (eye, target, fov) => {
    camera.position.set(...eye)
    camera.lookAt(...target)
    camera.fov = fov
    camera.updateProjectionMatrix()
    render()
  }
  window.shot = (i, t = 0) => {
    frame(i)
    seconds.value = t
    render()
  }
}
await checkFirstRender(renderer, async () => {
  updateLighting()
  await passNode.prepare(renderer, vehicles, (fraction, name, index, total) =>
    stage(40 + Math.round(51 * fraction), 'Compiling shaders', name, index, total),
  )
  draw()
})
await stage(97, 'Finishing the first frame')
await reveal(renderer, still)
window.onresize = resize
if (pendingResize) resize()
window.removeEventListener('error', showFailure)
window.removeEventListener('unhandledrejection', showFailure)
window.ready = true
console.log('ready', renderer.info.render.calls, renderer.info.render.triangles)
const sound = ambience(),
  update = walk(camera, renderer.domElement, frame)
// Deterministic still captures can step the same collision and walking
// code as the interactive loop without depending on the capture frame rate.
if (still)
  window.survey = (yaw, pitch, frames, draw) => {
    camera.rotation.set(pitch, -yaw, 0, 'YXZ')
    for (let k = 0; k < frames; k++) update(1 / 60)
    if (draw) render()
    return camera.position.toArray()
  }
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
    render(Math.min(dt, 0.08))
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
