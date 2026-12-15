import { rng } from './world.js'
import { lights } from './lighting.js'

// Head-relative stereo field, initialized only from a user gesture.
export function ambience() {
  let ctx,
    master,
    enabled = false
  const lamps = []
  function start() {
    ctx = new AudioContext()
    master = ctx.createGain()
    master.gain.value = 0
    master.connect(ctx.destination)
    const random = rng(995)
    function breeze(low, high, pan, rate) {
      const b = ctx.createBuffer(1, ctx.sampleRate * 15, ctx.sampleRate),
        d = b.getChannelData(0)
      for (let i = 0; i < d.length; i++)
        d[i] = (random() - 0.5) * Math.min(1, i / 2000, (d.length - i) / 2000)
      const source = ctx.createBufferSource()
      source.buffer = b
      source.loop = true
      const a = ctx.createBiquadFilter(),
        c = ctx.createBiquadFilter(),
        p = ctx.createStereoPanner(),
        gain = ctx.createGain()
      p.pan.value = pan
      a.type = 'highpass'
      a.frequency.value = low
      c.type = 'lowpass'
      c.frequency.value = high
      source.connect(a).connect(c).connect(gain).connect(p).connect(master)
      const lfo = ctx.createOscillator(),
        depth = ctx.createGain()
      gain.gain.value = 0.117
      lfo.frequency.value = rate
      depth.gain.value = 0.046
      lfo.connect(depth).connect(gain.gain)
      lfo.start()
      source.start()
    }
    breeze(55, 210, 0.14, 0.09)
    breeze(240, 540, -0.82, 0.146)
    breeze(280, 590, 0.74, 0.078)
    for (const [x, y, z] of lights) {
      const node = ctx.createPanner()
      node.positionX.value = x
      node.positionY.value = y
      node.positionZ.value = z
      node.rolloffFactor = 2
      node.refDistance = 3
      node.connect(master)
      for (const n of [1, 2, 4]) {
        const tone = ctx.createOscillator(),
          gain = ctx.createGain()
        tone.frequency.value = n * 120 + random() * 0.8
        gain.gain.value = 0.021 / n
        tone.connect(gain).connect(node)
        tone.start()
      }
      lamps.push(node)
    }
  }
  window.addEventListener('keydown', (e) => {
    if (e.code !== 'KeyM' || e.repeat) return
    if (!ctx) start()
    ctx.resume()
    enabled = !enabled
    master.gain.setTargetAtTime(enabled ? 0.56 : 0, ctx.currentTime, 0.17)
  })
  return (camera) => {
    if (!enabled) return
    const p = camera.position,
      l = ctx.listener
    l.setPosition(p.x, p.y, p.z)
    l.setOrientation(-Math.sin(camera.rotation.y), 0, -Math.cos(camera.rotation.y), 0, 1, 0)
  }
}
