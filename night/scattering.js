// Small corrections to Three's physical lighting model. Keep its GGX
// specular, area lights and environment integration. All directions in
// direct() are in view space. The material classes have different types
// so their shader programs can never alias in the pipeline cache.
import { MeshStandardNodeMaterial, PhysicalLightingModel } from 'three/webgpu'
import {
  normalView,
  positionViewDirection,
  diffuseColor,
  roughness,
  vec3,
  cameraViewMatrix,
  dot,
  Fn,
} from 'three/tsl'

// Oren & Nayar, 1994, eq. 30. The projected dot product already contains
// sin(theta_i) sin(theta_o). Divide by cos(min(theta_i,theta_o)) to avoid
// arccos, azimuth singularities and the tangent at grazing angles.
const slopeFactor = Fn(([nl, nv, lv, variance]) => {
  const a = variance.mul(-0.5).div(variance.add(0.33)).add(1)
  const b = variance.mul(0.45).div(variance.add(0.09))
  return a.add(b.mul(lv.sub(nl.mul(nv)).max(0)).div(nl.max(nv).max(0.001)))
}).setLayout({
  name: 'aggregateDiffuse',
  type: 'float',
  inputs: ['nl', 'nv', 'lv', 'variance'].map((name) => ({ name, type: 'float' })),
})
class AggregateModel extends PhysicalLightingModel {
  direct(input, builder) {
    super.direct(input, builder)
    const { lightDirection: L, lightColor, reflectedLight } = input
    const v = positionViewDirection
    const nl = dot(normalView, L).saturate()
    const nv = dot(normalView, v).saturate()
    const variance = roughness.mul(0.535).pow2()
    const strength = slopeFactor(nl, nv, dot(v, L), variance)
    // Apply the difference to the Lambert term already accumulated.
    reflectedLight.directDiffuse.addAssign(
      lightColor
        .mul(diffuseColor.rgb)
        .mul(nl.mul(1 / Math.PI))
        .mul(strength.sub(1)),
    )
  }
}
export class AggregateMaterial extends MeshStandardNodeMaterial {
  static get type() {
    return 'NightAggregateMaterial'
  }
  setupLightingModel() {
    return new AggregateModel()
  }
}

// A restrained directional scattering lobe for longitudinal wood fibres.
// Light incident along one fibre direction exits on a cone about that axis.
// Across the grain the half-vector tolerance is narrow, along the ring it
// is broad. Pigment absorbs blue during the subsurface part of the path.
class TimberModel extends PhysicalLightingModel {
  direct(input, builder) {
    super.direct(input, builder)
    const { lightDirection: L, lightColor, reflectedLight } = input
    const axis = builder.material.fibre.transformDirection(cameraViewMatrix)
    const v = positionViewDirection
    const mismatch = dot(L, axis).add(dot(v, axis))
    const cone = mismatch.pow2().mul(-8.4).exp()
    const incoming = dot(normalView, L).saturate()
    const amount = incoming.mul(cone).mul(0.16)
    const tint = diffuseColor.rgb.sqrt().mul(vec3(0.98, 0.81, 0.58))
    reflectedLight.directDiffuse.addAssign(tint.mul(lightColor).mul(amount))
  }
}
export class TimberMaterial extends MeshStandardNodeMaterial {
  static get type() {
    return 'NightTimberMaterial'
  }
  setupLightingModel() {
    return new TimberModel()
  }
}

// Thin grass tissue transmits a fraction of the diffuse light from the
// opposite hemisphere. Keep the GGX surface term and partition diffuse
// energy between reflection and transmission based on blade height.
class GrassModel extends PhysicalLightingModel {
  direct(input, builder) {
    super.direct(input, builder)
    const { lightDirection: L, lightColor, reflectedLight } = input
    const cosine = dot(normalView, L)
    const opposite = cosine.negate().max(0)
    const fraction = builder.material.tip.mul(0.235)
    const scatter = vec3(0.91, 0.99, 0.54).mul(opposite).sub(cosine.max(0))
    reflectedLight.directDiffuse.addAssign(
      diffuseColor.rgb
        .mul(lightColor)
        .mul(scatter)
        .mul(fraction)
        .mul(1 / Math.PI),
    )
  }
}
export class GrassMaterial extends MeshStandardNodeMaterial {
  static get type() {
    return 'NightGrassMaterial'
  }
  setupLightingModel() {
    return new GrassModel()
  }
}
