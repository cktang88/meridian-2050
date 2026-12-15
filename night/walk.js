import { solids } from './world.js'
import { MathUtils as M, Vector2 } from 'three/webgpu'
export function walk(camera, canvas, frame) {
  const pressed = new Set(),
    vel = new Vector2(),
    stick = new Vector2(),
    touch = new Map()
  let phase = 0,
    zoom = camera.fov
  function look(x, y) {
    const gain = (0.0023 * camera.fov) / 52
    camera.rotation.y -= x * gain
    camera.rotation.x = M.clamp(camera.rotation.x - y * gain, -1.48, 1.48)
  }
  window.addEventListener('keydown', (e) => {
    if (e.metaKey || e.ctrlKey || e.altKey) return
    if (/^[1-6]$/.test(e.key)) {
      frame(+e.key)
      zoom = camera.fov
      vel.set(0, 0)
      phase = 0
    }
    if (e.code === 'KeyF' && !e.repeat)
      document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen()
    pressed.add(e.code)
  })
  window.addEventListener('keyup', (e) => pressed.delete(e.code))
  window.addEventListener('blur', () => {
    pressed.clear()
    touch.clear()
    stick.set(0, 0)
  })
  canvas.ondblclick = (e) => {
    if (e.pointerType !== 'touch') canvas.requestPointerLock?.()
  }
  canvas.onpointerdown = (e) => {
    canvas.setPointerCapture(e.pointerId)
    touch.set(e.pointerId, {
      x: e.clientX,
      y: e.clientY,
      move: e.pointerType === 'touch' && e.clientX < innerWidth * 0.42,
    })
  }
  canvas.onpointermove = (e) => {
    if (document.pointerLockElement === canvas) {
      look(e.movementX, e.movementY)
      return
    }
    const p = touch.get(e.pointerId)
    if (!p) return
    if (p.move)
      stick
        .set(e.clientX - p.x, e.clientY - p.y)
        .divideScalar(74)
        .clampLength(0, 1)
    else {
      look(e.clientX - p.x, e.clientY - p.y)
      p.x = e.clientX
      p.y = e.clientY
    }
  }
  canvas.onlostpointercapture = (e) => {
    if (touch.get(e.pointerId)?.move) stick.set(0, 0)
    touch.delete(e.pointerId)
  }
  canvas.onwheel = (e) => (zoom = M.clamp(zoom * Math.exp(e.deltaY * 0.001), 17, 78))
  function clear(x, z) {
    return (
      Math.abs(x) < 13.65 &&
      z < 34 &&
      z > -78 &&
      !solids.some(([a, b, w, d]) => Math.abs(a - x) < w && Math.abs(b - z) < d)
    )
  }
  const key = (k) => Number(pressed.has(k))
  return function update(dt) {
    const rot = camera.rotation,
      p = camera.position
    look((key('ArrowRight') - key('ArrowLeft')) * dt * 590, (key('ArrowDown') - key('ArrowUp')) * dt * 490)
    const axis = new Vector2(key('KeyD') - key('KeyA'), key('KeyS') - key('KeyW'))
      .add(stick)
      .clampLength(0, 1)
    const speed = key('ShiftLeft') ? 3.9 : 1.62
    vel.lerp(axis.multiplyScalar(speed), 1 - Math.exp(-10 * dt))
    const dx = (vel.x * Math.cos(rot.y) + vel.y * Math.sin(rot.y)) * dt,
      dz = (vel.y * Math.cos(rot.y) - vel.x * Math.sin(rot.y)) * dt
    const x = p.x,
      z = p.z
    if (clear(p.x + dx, p.z)) p.x += dx
    if (clear(p.x, p.z + dz)) p.z += dz
    phase += Math.hypot(x - p.x, z - p.z) * 8.3
    p.y = M.damp(
      p.y,
      1.78 +
        M.smoothstep(Math.abs(p.x), 4.36, 4.69) * 0.109 +
        Math.sin(phase) * 0.019 * Math.min(1, vel.length()) -
        0.55 * key('KeyC'),
      10,
      dt,
    )
    if (Math.abs(camera.fov - zoom) > 0.001) {
      camera.fov = M.damp(camera.fov, zoom, 14, dt)
      camera.updateProjectionMatrix()
    }
  }
}
