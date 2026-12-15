// Three normally expands a full BRDF for every light. Keep independent
// shadowed spotlights, but use one shader loop for all unshadowed bulbs.
// This bounds shader size even for clearcoat, transmission and leaf tissue.
import { AnalyticLightNode, Light, Vector4 } from 'three/webgpu'
import { Loop, If, directPointLight, positionView, uniformArray, vec4, cameraViewMatrix } from 'three/tsl'

class LightBank extends Light {
  constructor(sources) {
    super()
    this.sources = sources
    this.points = sources.map(() => new Vector4())
    this.powers = sources.map(() => new Vector4())
  }

  sync() {
    this.sources.forEach(({ position, color, intensity, distance, decay }, i) => {
      this.points[i].set(position.x, position.y, position.z, distance)
      this.powers[i].set(color.r * intensity, color.g * intensity, color.b * intensity, decay)
    })
  }
}

class LightBankNode extends AnalyticLightNode {
  static get type() {
    return 'NightLightBankNode'
  }
  constructor(bank) {
    super(bank)
    this.points = uniformArray(bank.points)
    this.powers = uniformArray(bank.powers)
  }

  setup(builder) {
    const lights = builder.lightsNode
    const receiver = builder.context.positionView || positionView
    Loop({ start: 0, end: this.light.sources.length, name: 'bulb', type: 'int' }, ({ bulb }) => {
      const point = this.points.element(bulb).toVar()
      const delta = cameraViewMatrix.mul(vec4(point.xyz, 1)).xyz.sub(receiver).toVar()
      If(delta.dot(delta).lessThan(point.w.mul(point.w)), () => {
        const power = this.powers.element(bulb).toVar()
        lights.setupDirectLight(
          builder,
          this,
          directPointLight({
            color: power.rgb,
            lightVector: delta,
            cutoffDistance: point.w,
            decayExponent: power.w,
          }),
        )
      })
    })
  }
}

export function packBulbs(renderer, scene) {
  const sources = scene.children.filter((o) => o.isPointLight && !o.castShadow && o.distance > 0)
  const bank = new LightBank(sources)
  renderer.library.addLight(LightBankNode, LightBank)
  scene.remove(...sources)
  scene.add(bank)
  return () => bank.sync()
}
