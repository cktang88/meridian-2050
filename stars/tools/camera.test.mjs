import { test } from 'node:test'
import assert from 'node:assert/strict'
import { framing, passage, duration, project, limit, zoomAt } from '../camera.js'

test('tour stays in the reconstructed frustum and returns home', () => {
  for (const a of [390 / 844, 2 / 3, 1, 16 / 9, 21 / 9, 32 / 9]) {
    const view = framing(a)
    assert.deepEqual(passage(0, view.home), view.home)
    assert.deepEqual(passage(duration, view.home), view.home)
    for (let i = 0; i <= duration * 10; i++) {
      const cam = passage(i / 10, view.home)
      limit(cam, view)
      const { center, span, eye } = project(cam, view)
      assert.ok(Math.abs(center[0]) + span[0] * 0.5 < 1.45)
      assert.ok(center[1] + span[1] * 0.5 <= 1.00001)
      assert.ok(center[1] - span[1] * 0.5 > -0.33)
      assert.ok(eye[2] >= 0 && eye[2] <= 0.51)
      if (eye[2] > 0) assert.ok(center[1] + span[1] * 0.5 < 0.709)
    }
  }
})
test('cursor zoom keeps the targeted ray on the same screen pixel', () => {
  const view = framing(16 / 9)
  const camera = { ...view.home }
  const point = () => {
    const { center, span } = project(camera, view)
    return [center[0] + 0.08 * span[0], center[1] - 0.18 * span[1]]
  }
  const start = point()
  zoomAt(camera, view, 1.4, 0.08, -0.18)
  point().forEach((v, i) => assert.ok(Math.abs(v - start[i]) < 1e-9))
  assert.ok(project(camera, view).eye[2] > 0.3)
})
test('looking into the valley keeps the camera on Earth', () => {
  const view = framing(0.56)
  const camera = { ...view.home }
  zoomAt(camera, view, 10, 0, 0.37)
  assert.equal(project(camera, view).eye[2], 0)
})
