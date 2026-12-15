import { renderer } from './renderer.js'
import { framing, limit, clamp, zoomAt, passage, duration, project } from './camera.js'

const canvas = document.querySelector('canvas')
const status = document.querySelector('#status')
const nav = document.querySelector('nav')
const dialog = document.querySelector('dialog')
const $ = (id) => document.getElementById(id)
const reduced = matchMedia('(prefers-reduced-motion: reduce)')
const params = new URLSearchParams(location.search)

function fail(err) {
  console.error(err)
  document.body.classList.remove('loaded')
  status.hidden = false
  nav.hidden = true
  status.textContent = err.message || 'The scene could not load. Reload to try again.'
}

async function start() {
  const scene = await renderer(canvas)
  const pointers = new Map()
  const keys = new Set()
  let view = framing(innerWidth / innerHeight)
  let clock = clamp(Number(params.get('frame')) || 0, 0, duration)
  const target = passage(clock, view.home)
  const camera = { ...target }
  let playing = false,
    pending = false,
    last = 0,
    timer,
    hidden = false
  let lastTap = 0,
    dragged = false

  function wake() {
    if (!pending) requestAnimationFrame(frame)
    pending = true
  }
  function resize() {
    const home = camera.zoom === 0 && !playing
    const aspect = canvas.clientWidth / canvas.clientHeight
    view = framing(aspect)
    const ratio = Math.min(
      devicePixelRatio,
      4096 / Math.max(canvas.clientWidth, canvas.clientHeight),
      Math.sqrt(8.4e6 / (canvas.clientWidth * canvas.clientHeight)),
    )
    canvas.width = Math.round(canvas.clientWidth * ratio)
    canvas.height = Math.round(canvas.clientHeight * ratio)
    if (home) Object.assign(target, view.home)
    limit(target, view)
    Object.assign(camera, target)
    wake()
  }
  function reveal() {
    if (hidden || dialog.open) return
    nav.classList.add('visible')
    clearTimeout(timer)
    timer = setTimeout(() => nav.classList.remove('visible'), 2700)
  }
  function flight(run) {
    playing = run
    $('flight').querySelector('span').textContent = playing ? 'Pause' : clock ? 'Resume' : 'Fly through'
    $('symbol').setAttribute('d', playing ? 'M6 5H9V19H6ZM15 5H18V19H15Z' : 'M6 4 20 12 6 20Z')
    wake()
  }
  function manual() {
    if (playing || clock) {
      clock = 0
      flight(false)
    }
    wake()
  }
  function reset() {
    manual()
    Object.assign(target, view.home)
    reveal()
  }
  function advance(delta, u = 0, v = 0) {
    manual()
    zoomAt(target, view, delta, u, v)
  }
  function frame(now) {
    pending = false
    const dt = last ? Math.min(0.12, (now - last) * 0.001) : 0.016
    last = now
    if (playing) {
      clock = Math.min(duration, clock + dt)
      Object.assign(target, passage(clock, view.home))
      if (clock >= duration) {
        clock = 0
        flight(false)
      }
    }
    if (keys.size) {
      const dir = (a, b) => Number(keys.has(a)) - Number(keys.has(b))
      const speed = view.height * Math.exp(-target.zoom) * dt * 0.48
      target.x += dir('arrowright', 'arrowleft') * speed
      target.y += dir('arrowdown', 'arrowup') * speed
      target.shift += dir('d', 'a') * dt * 1.14
      zoomAt(target, view, dir('w', 's') * dt * 0.86)
    }
    limit(target, view)
    let moving = playing || !!keys.size
    const k = reduced.matches && !playing ? 1 : 1 - Math.exp(-dt * (playing ? 6 : 11))
    for (const axis of Object.keys(camera)) {
      const delta = target[axis] - camera[axis]
      if (Math.abs(delta) > 0.000012 && k < 1) {
        camera[axis] += delta * k
        moving = true
      } else camera[axis] = target[axis]
    }
    limit(camera, view)
    scene.draw({ ...project(camera, view), time: playing ? clock : 0, moving })
    if (moving) wake()
  }
  canvas.addEventListener(
    'wheel',
    (e) => {
      e.preventDefault()
      const units = e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? innerHeight : 1
      advance(
        clamp(-e.deltaY * units * (e.ctrlKey ? 0.008 : 0.0016), -0.62, 0.62),
        e.clientX / innerWidth - 0.5,
        e.clientY / innerHeight - 0.5,
      )
    },
    { passive: false },
  )

  function gesture() {
    const [a, b = a] = pointers.values()
    return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, distance: Math.hypot(a.x - b.x, a.y - b.y) }
  }
  canvas.onpointerdown = (e) => {
    canvas.focus({ preventScroll: true })
    canvas.setPointerCapture(e.pointerId)
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY })
    dragged = pointers.size > 1
  }
  canvas.onpointermove = (e) => {
    if (!pointers.has(e.pointerId)) {
      if (e.pointerType === 'mouse') reveal()
      return
    }
    const old = gesture()
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY })
    const next = gesture()
    const dx = old.x - next.x,
      dy = old.y - next.y
    if (!dx && !dy && old.distance === next.distance) return
    dragged = true
    manual()
    const step = (Math.exp(-target.zoom) * view.height) / innerHeight
    if (e.shiftKey) target.shift -= (dx * 3.6) / innerWidth
    else {
      target.x += dx * step
      target.y += dy * step
    }
    if (old.distance > 2 && next.distance > 2)
      zoomAt(
        target,
        view,
        Math.log(next.distance / old.distance),
        next.x / innerWidth - 0.5,
        next.y / innerHeight - 0.5,
      )
    limit(target, view)
  }
  canvas.onpointerup = (e) => {
    pointers.delete(e.pointerId)
    if (dragged) return
    if (lastTap && e.timeStamp - lastTap < 340) {
      reset()
      lastTap = 0
    } else {
      lastTap = e.timeStamp
      hidden = false
      reveal()
    }
  }
  canvas.onlostpointercapture = (e) => pointers.delete(e.pointerId)

  function help() {
    if (playing) flight(false)
    keys.clear()
    dialog.showModal()
  }
  async function full() {
    if (!document.fullscreenEnabled) return
    if (document.fullscreenElement) await document.exitFullscreen()
    else await document.documentElement.requestFullscreen()
  }
  $('fullscreen').hidden = !document.fullscreenEnabled
  const actions = {
    reset,
    flight: () => flight(!playing),
    in: () => advance(0.32),
    out: () => advance(-0.32),
    help,
    fullscreen: full,
  }
  for (const [name, action] of Object.entries(actions)) {
    $(name).onclick = () => {
      canvas.focus({ preventScroll: true })
      action()
      reveal()
    }
  }
  nav.onpointermove = reveal
  dialog.onclick = (e) => {
    if (e.target === dialog) dialog.close()
  }
  addEventListener('keydown', (e) => {
    if (dialog.open || e.altKey || e.ctrlKey || e.metaKey) return
    const key = e.key.toLowerCase()
    if ((key === ' ' || key === 'enter') && e.target.closest('button')) return
    if (['arrowleft', 'arrowright', 'arrowdown', 'arrowup', 'a', 'd', 'w', 's'].includes(key)) {
      e.preventDefault()
      manual()
      keys.add(key)
    } else if (!e.repeat) {
      if (key === 'h') {
        hidden = !hidden
        canvas.focus()
        if (hidden) nav.classList.remove('visible')
        else reveal()
        return
      }
      const action = {
        r: reset,
        home: reset,
        ' ': actions.flight,
        f: full,
        '?': help,
        '=': actions.in,
        '+': actions.in,
        '-': actions.out,
        escape: () => flight(false),
      }[key]
      if (action) {
        e.preventDefault()
        action()
        reveal()
      }
    }
  })
  addEventListener('keyup', (e) => keys.delete(e.key.toLowerCase()))
  addEventListener('blur', () => keys.clear())
  addEventListener('resize', resize)
  document.addEventListener('visibilitychange', () => {
    last = 0
  })
  canvas.addEventListener('webglcontextlost', (e) => {
    e.preventDefault()
    fail(new Error('Graphics interrupted. Waiting for the GPU…'))
  })
  canvas.addEventListener('webglcontextrestored', () => location.reload())

  if (clock) await scene.ready
  resize()
  requestAnimationFrame(() => {
    document.body.classList.add('loaded')
    status.hidden = true
    nav.hidden = false
    if (clock) flight(false)
  })
  await scene.ready
  document.body.dataset.sources = scene.count
  if (params.has('fly')) flight(true)
  else wake()
}

start().catch(fail)
