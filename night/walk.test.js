import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { referenceCamera, wide, tight, poles } from './calibration.js'
import { PerspectiveCamera, Vector3 } from 'three/webgpu'
import { walk } from './walk.js'
import { block, solids } from './world.js'
import { groundLevel, vergeOffset } from './terrain.js'
import { fleet } from './cars.js'

function harness() {
  globalThis.window = new EventTarget()
  globalThis.document = {}
  globalThis.innerWidth = 1280
  const camera = new PerspectiveCamera(50.29)
  referenceCamera(camera, wide)
  const canvas = { setPointerCapture() {} }
  const preset = []
  const update = walk(camera, canvas, (i) => preset.push(i))
  const tick = (n) => {
    for (let i = 0; i < n; i++) update(1 / 60)
  }
  const key = (code, down = true, value = '') =>
    window.dispatchEvent(Object.assign(new Event(down ? 'keydown' : 'keyup'), { code, key: value }))
  return { camera, canvas, tick, key, preset }
}

test('Walk toward the sedan, stop at its bumper, and slide left past it', () => {
  solids.length = 0
  const [x, , z] = fleet[0]
  block(x, z, 1.88, 4.74)
  const { camera, tick, key } = harness()
  key('KeyW')
  tick(410)
  assert.ok(camera.position.z > -9.01 && camera.position.z < -8.9)
  key('KeyA')
  tick(155)
  assert.ok(camera.position.x < 2 && camera.position.z < -9.5)
  window.dispatchEvent(new Event('blur'))
  tick(90)
  const p = camera.position.clone()
  tick(60)
  assert.ok(p.distanceTo(camera.position) < 0.001)
})

test('Two touch contacts move and look independently, then release', () => {
  const { camera, canvas, tick } = harness()
  const finger = (pointerId, clientX, clientY) => ({ pointerId, clientX, clientY, pointerType: 'touch' })
  canvas.onpointerdown(finger(1, 90, 340))
  canvas.onpointerdown(finger(2, 900, 200))
  canvas.onpointermove(finger(1, 90, 260))
  canvas.onpointermove(finger(2, 930, 240))
  tick(60)
  assert.ok(camera.position.z < -1 && camera.rotation.y < -0.2 && camera.rotation.x < 0)
  canvas.onlostpointercapture({ pointerId: 1 })
  tick(120)
  assert.ok(camera.position.z > -1.7)
})

test('All camera shortcuts and zoom limits', () => {
  const { camera, canvas, tick, key, preset } = harness()
  for (let i = 1; i <= 6; i++) key('Digit' + i, true, String(i))
  assert.deepEqual(preset, [1, 2, 3, 4, 5, 6])
  canvas.onwheel({ deltaY: -5000 })
  tick(120)
  assert.ok(camera.fov >= 17 && camera.fov < 17.01)
})

test('Dropped entries, curved verges and the side drive agree with pedestrian height', () => {
  assert.equal(groundLevel(0, -22), 0)
  assert.equal(groundLevel(-6.8, -26), 0)
  assert.equal(groundLevel(6.8, -16), 0.109)
  assert.ok(groundLevel(5.2, -16) < groundLevel(5.2, -11))
  assert.ok(groundLevel(4.02, -30) > 0.1)
  for (let i = -770; i < 330; i++) {
    const z = i * 0.1
    assert.ok(Math.abs(vergeOffset(z) - vergeOffset(z + 0.1)) < 0.012)
  }
})

test('Both photo lenses place the three main streetlights within five pixels of their traced centers', () => {
  const measurements = JSON.parse(readFileSync(new URL('./reference/landmarks.json', import.meta.url)))
  const [w, h] = measurements.size
  const camera = new PerspectiveCamera(50, w / h, 0.065, 210)
  for (const [key, lens] of Object.entries({ wide, tight })) {
    referenceCamera(camera, lens)
    camera.updateMatrixWorld()
    assert.ok(Math.abs((camera.projectionMatrix.elements[5] * h) / 2 - lens.focal) < 0.1)
    for (let i = 0; i < 3; i++) {
      const [, z, arm, height] = poles[3 - i]
      const point = new Vector3(arm, height + 0.002, z).project(camera)
      const [x, y] = measurements[key].lights[i]
      const error = Math.hypot(((point.x + 1) * w) / 2 - x, ((1 - point.y) * h) / 2 - y)
      assert.ok(error < 5, `${key} light ${i + 1}: ${error.toFixed(2)}px`)
    }
  }
})
