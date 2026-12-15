import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { referenceCamera, wide, tight, poles } from './calibration.js'
import { PerspectiveCamera, Vector3 } from 'three/webgpu'
import { walk } from './walk.js'
import { block, solids } from './world.js'
import { groundLevel, vergeOffset, westOffset, turfDrop } from './terrain.js'
import { fleet } from './cars.js'

function harness() {
  globalThis.window = new EventTarget()
  globalThis.document = new EventTarget()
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
  return { camera, canvas, tick, key, preset, update }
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
  for (let i = 1; i <= 8; i++) key('Digit' + i, true, String(i))
  assert.deepEqual(preset, [1, 2, 3, 4, 5, 6, 7, 8])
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

test('Rolled curbs lower the turf at the road and meet the sidewalk at full height', () => {
  for (const [side, z] of [
    [1, -31],
    [-1, -41],
  ]) {
    const x = side * (4.575 - (side === 1 ? vergeOffset(z) : westOffset(z)))
    assert.ok(turfDrop(x, z) > 0.05)
    assert.equal(turfDrop(side * 6.125, z), 0)
    assert.equal(turfDrop(x, z + 1), 0)
    assert.ok(turfDrop(x, z + 0.5) < turfDrop(x, z))
  }
  assert.equal(turfDrop(4.45, -7.6), 0)
  assert.equal(turfDrop(-4.575, -19), 0)
})

test('Baked HDR probes are independent and the ground chart covers 32 by 115.2 metres at 10 cm', () => {
  function png(name, width, height, channels = 2) {
    const bytes = readFileSync(new URL('./bake/' + name + '.png', import.meta.url))
    assert.equal(bytes.readUInt32BE(0), 0x89504e47)
    assert.equal(bytes.readUInt32BE(16), width)
    assert.equal(bytes.readUInt32BE(20), height)
    assert.equal(bytes[24], 8)
    assert.equal(bytes[25], channels)
    return bytes
  }
  assert.ok(!png('probe0', 512, 256).equals(png('probe1', 512, 256)))
  png('grade', 320, 1152)
  png('irradiance', 56 * 6, 14 * 184)
  png('visibility', 256, poles.length * 256, 0)
})

test('The inspection route turns thirty degrees either way and walks around both car footprints', async () => {
  const { route } = await import('./route.js')
  solids.length = 0
  for (const [x, , z, yaw] of fleet) block(x, z, yaw ? 4.81 : 1.88, yaw ? 1.89 : 4.74)
  const { camera, tick, key } = harness()
  const stops = {}
  for (const { moves, name, yaw } of route) {
    camera.rotation.y = 0
    for (const [direction, metres] of moves) {
      key(direction)
      tick(Math.round((metres / 1.62) * 60))
      key(direction, false)
      tick(68)
    }
    const { x, z } = camera.position
    assert.ok(!solids.some(([a, b, w, d]) => Math.abs(a - x) < w && Math.abs(b - z) < d))
    stops[name] = { x, z, yaw }
  }
  assert.equal(Math.round(stops.right.yaw - stops.left.yaw), 60)
  assert.ok(stops['driver-side'].x < 0)
  assert.ok(stops['passenger-side'].x > fleet[0][0] + 1)
  assert.ok(stops['front-quarter'].z < fleet[0][2] - 2.45)
  assert.ok(stops.hatch.x < fleet[1][0] - 2.5)
  assert.ok(stops.headlamps.x > fleet[1][0] + 2.5)
})

test('Jump cannot repeat in air and the player settles on the curb', () => {
  solids.length = 0
  const { camera, key, tick } = harness()
  camera.position.set(5.22, 1.89, -11.45)
  tick(60)
  const standing = camera.position.y
  key('Space')
  tick(19)
  assert.ok(camera.position.y > standing + 0.5)
  key('Space', false)
  key('Space')
  tick(25)
  assert.ok(Math.abs(camera.position.y - standing) < 0.001)
  key('KeyC')
  tick(40)
  assert.ok(Math.abs(camera.position.y - standing + 0.55) < 0.001)
})

test('Sprinting diagonally is normalized and independent of pitch or render rate', () => {
  solids.length = 0
  function sprint(rate, pitch, diagonal) {
    const { camera, key, update } = harness()
    camera.rotation.x = pitch
    const start = camera.position.clone()
    key('ShiftRight')
    key('KeyW')
    if (diagonal) key('KeyD')
    for (let i = 0; i < rate; i++) update(1 / rate)
    return Math.hypot(camera.position.x - start.x, camera.position.z - start.z)
  }
  const straight = sprint(60, 0, false)
  assert.ok(straight > 3.6 && straight < 3.9)
  assert.ok(Math.abs(sprint(15, 1.4, true) - straight) < 0.001)
})

test('50 and 80 mm presets use the vertical field of a 24 mm sensor', async () => {
  const { lensFov } = await import('./lens.js')
  for (const mm of [50, 80]) {
    assert.ok(Math.abs(lensFov(mm) - (mm === 50 ? 26.9915 : 17.0615)) < 0.001)
  }
})

test('Metric normal encoding wraps the seam and follows increasing UV direction', async () => {
  const { slopes } = await import('./relief.js')
  const samples = Float32Array.from({ length: 64 }, (_, i) => Math.sin(((i % 8) * Math.PI) / 4) * 0.04)
  const normal = slopes(samples, 8, 8, 1, 2)
  const pixel = normal.image.data
  assert.ok(pixel[0] < 110 && pixel[16] > 145)
  for (let i = 0; i < pixel.length; i += 4) {
    const unit = [0, 1, 2].map((c) => pixel[i + c] / 127.5 - 1)
    assert.ok(Math.abs(Math.hypot(...unit) - 1) < 0.009)
    assert.ok(Math.abs(unit[1]) < 0.005 && unit[2] > 0.95)
  }
  assert.equal(normal.generateMipmaps, true)
  assert.equal(normal.colorSpace, '')
})
