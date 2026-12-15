import { groundLevel } from './terrain.js'
import { solids, bodyRadius as radius } from './world.js'
import { MathUtils as M, Vector2 } from 'three/webgpu'

// All lengths are metres. block() expands each collider by the body radius.
const eye = 1.78
const gravity = 9.81

export function walk(camera, canvas, frame) {
  const pressed = new Set()
  const velocity = new Vector2()
  const desired = new Vector2()
  const stick = new Vector2()
  const touch = new Map()
  let phase = 0,
    gait = 0,
    crouch = 0,
    lift = 0,
    vertical = 0,
    jumpBuffer = 0
  let zoom = camera.fov
  let floor = groundLevel(camera.position.x, camera.position.z)
  let freeMouse = false
  const locked = () => document.pointerLockElement === canvas
  const key = (k) => Number(pressed.has(k))

  function look(x, y) {
    const gain = (0.0023 * Math.tan(M.degToRad(camera.fov * 0.5))) / Math.tan(M.degToRad(26))
    camera.rotation.y -= x * gain
    camera.rotation.x = M.clamp(camera.rotation.x - y * gain, -1.53, 1.53)
  }
  function release() {
    pressed.clear()
    touch.clear()
    velocity.set(0, 0)
    stick.set(0, 0)
    jumpBuffer = gait = 0
    freeMouse = false
  }
  function fallback() {
    // Sandboxed embeds can deny pointer lock. Keep ordinary mouse motion
    // active over the canvas in that case, until Escape or focus loss.
    if (!locked()) freeMouse = true
  }
  document.addEventListener('pointerlockchange', () => {
    if (!locked()) release()
    else freeMouse = false
  })
  document.addEventListener('pointerlockerror', fallback)
  document.addEventListener('mousemove', (e) => {
    if (locked() || (freeMouse && e.target === canvas)) look(e.movementX, e.movementY)
  })
  window.addEventListener('blur', release)
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) release()
  })
  canvas.onpointerdown = (e) => {
    if (e.pointerType === 'mouse') {
      if (e.button !== 0 || locked()) return
      if (!canvas.requestPointerLock) return fallback()
      try {
        canvas.requestPointerLock()?.catch(fallback)
      } catch {
        fallback()
      }
      return
    }
    canvas.setPointerCapture(e.pointerId)
    touch.set(e.pointerId, {
      x: e.clientX,
      y: e.clientY,
      move: e.pointerType === 'touch' && e.clientX < innerWidth * 0.42,
    })
  }
  canvas.onpointermove = (e) => {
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
  canvas.onpointerup =
    canvas.onpointercancel =
    canvas.onlostpointercapture =
      (e) => {
        if (touch.get(e.pointerId)?.move) stick.set(0, 0)
        touch.delete(e.pointerId)
      }
  canvas.onwheel = (e) => (zoom = M.clamp(zoom * Math.exp(e.deltaY * 0.001), 17, 78))

  window.addEventListener('keydown', (e) => {
    if (e.code === 'Escape') {
      if (locked()) document.exitPointerLock()
      return release()
    }
    if (e.metaKey || e.ctrlKey || e.altKey) return
    if (e.code === 'Space' || e.code.startsWith('Arrow')) e.preventDefault()
    if (e.repeat) return
    if (/^[1-8]$/.test(e.key)) {
      frame(+e.key)
      zoom = camera.fov
      velocity.set(0, 0)
      phase = gait = lift = vertical = crouch = jumpBuffer = 0
      floor = groundLevel(camera.position.x, camera.position.z)
    }
    if (e.code === 'KeyF')
      document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen()
    if (e.code === 'Space' && !pressed.has(e.code)) jumpBuffer = 0.105
    pressed.add(e.code)
  })
  window.addEventListener('keyup', (e) => pressed.delete(e.code))

  // Resolve the circular footprint against each solid. Remove the inward
  // component of velocity, preserving tangential motion around corners.
  function move(dt) {
    const p = camera.position
    const x0 = p.x,
      z0 = p.z
    p.x = M.clamp(p.x + velocity.x * dt, -13.65, 13.65)
    p.z = M.clamp(p.z + velocity.y * dt, -78, 34)
    for (const [x, z, w, d] of solids) {
      const dx = p.x - x,
        dz = p.z - z
      if (Math.abs(dx) >= w || Math.abs(dz) >= d) continue
      const sx = dx - M.clamp(dx, radius - w, w - radius)
      const sz = dz - M.clamp(dz, radius - d, d - radius)
      const dist = Math.hypot(sx, sz)
      if (dist >= radius || dist < 1e-8) continue
      const nx = sx / dist,
        nz = sz / dist
      p.x += nx * (radius - dist)
      p.z += nz * (radius - dist)
      const impact = Math.min(0, velocity.x * nx + velocity.y * nz)
      velocity.x -= impact * nx
      velocity.y -= impact * nz
    }
    const ground = groundLevel(p.x, p.z)
    if (jumpBuffer > 0 && lift <= 0 && !key('KeyC')) {
      vertical = 3.22
      jumpBuffer = 0
    }
    jumpBuffer = Math.max(0, jumpBuffer - dt)
    if (lift > 0 || vertical > 0) {
      // Integrate in world height so crossing a curb never raises the jump.
      lift += floor - ground + vertical * dt - gravity * dt * dt * 0.5
      floor = ground
      vertical -= gravity * dt
      if (lift <= 0) lift = vertical = 0
    } else floor = M.damp(floor, ground, 19, dt)
    crouch = M.damp(crouch, key('KeyC'), 14, dt)
    const stride = Math.hypot(p.x - x0, p.z - z0)
    if (!lift) phase += stride * (8.4 - 2.1 * M.smoothstep(velocity.length(), 1.6, 3.9))
    gait = M.damp(gait, lift ? 0 : Math.min(1.3, stride / (dt * 1.55)), 16, dt)
    p.y = eye + floor + lift - 0.55 * crouch + 0.017 * Math.sin(phase) * gait
  }
  return function update(dt) {
    if (!(dt > 0)) return
    look((key('ArrowRight') - key('ArrowLeft')) * dt * 590, (key('ArrowDown') - key('ArrowUp')) * dt * 490)
    const speed = key('KeyC') ? 0.91 : key('ShiftLeft') || key('ShiftRight') ? 3.9 : 1.62
    desired
      .set(key('KeyD') - key('KeyA'), key('KeyS') - key('KeyW'))
      .add(stick)
      .clampLength(0, 1)
      .multiplyScalar(speed)
    // Movement is yaw-relative. Looking up does not reduce walking speed.
    const { x, y } = desired
    const c = Math.cos(camera.rotation.y),
      s = Math.sin(camera.rotation.y)
    desired.set(x * c + y * s, y * c - x * s)
    const steps = Math.ceil(dt * 120),
      h = dt / steps
    for (let k = 0; k < steps; k++) {
      const response = lift ? 3 : 16
      velocity.lerp(desired, 1 - Math.exp(-response * h))
      move(h)
    }
    if (Math.abs(camera.fov - zoom) > 0.001) {
      camera.fov = M.damp(camera.fov, zoom, 14, dt)
      camera.updateProjectionMatrix()
    }
  }
}
