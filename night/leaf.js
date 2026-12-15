// A thin, two-sided scattering layer for discrete leaves. See Wang et al.,
// Real-Time Rendering of Plant Leaves (SIGGRAPH 2005), section 3, eqs. 1–5.
// https://www.microsoft.com/en-us/research/wp-content/uploads/2016/02/leaf.pdf
// https://www.pbr-book.org/4ed/Volume_Scattering/Transmittance
import { leafRelief } from './plantRelief.js'
import { DoubleSide, MeshStandardNodeMaterial, PhysicalLightingModel } from 'three/webgpu'
import {
  attribute,
  diffuseColor,
  fwidth,
  materialColor,
  mix,
  normalView,
  smoothstep,
  normalLocal,
  tangentLocal,
  tangentGeometry,
  transformNormalToView,
  faceDirection,
  texture,
  uv,
  vec3,
  vec4,
} from 'three/tsl'

// xy run from one margin to the other and petiole to tip. z selects the
// bronze pigment. w controls the exposed fraction of leaf tissue, and is
// exactly zero on stems, trunks and the solid interiors of plantings.
const blade = attribute('lamina', 'vec4')
const mature = blade.z
const exposure = blade.w

// Estimate relative thickness across each blade. The central vein is thicker
// near the petiole. Paired secondary veins sweep forward toward the edge.
// Conserve approximate vein coverage when a leaf projects to a few pixels.
function ridge(distance, halfWidth) {
  const filter = fwidth(distance).mul(0.5).max(0.002)
  return smoothstep(halfWidth.negate().sub(filter), halfWidth.add(filter), distance.abs())
    .oneMinus()
    .mul(halfWidth.div(filter).min(1))
}
const x = blade.x.mul(2).sub(1)
const y = blade.y
const midrib = ridge(x, y.mul(-0.047).add(0.072))
const arch = y.mul(20.5).sub(x.abs().mul(2.14)).sub(x.mul(x).mul(0.41))
const lateral = ridge(arch.sin(), y.mul(-0.044).add(0.113))
const veins = midrib.mul(0.52).add(lateral.mul(0.12))
const thickness = veins.add(1.04).sub(x.abs().mul(0.074)).sub(y.mul(0.059))

// Use the texture only for the surface derivative. Thickness and color
// stay analytic, including where the canopy geometry has no leaf blade.
const footprint = fwidth(blade.xy)
const resolved = smoothstep(0.06, 0.34, footprint.x.max(footprint.y)).oneMinus()

class LeafLight extends PhysicalLightingModel {
  constructor() {
    super()
    // Diffuse BTDF = (uncollided + internally scattered flux) / pi.
    // The optical depths and diffuse return are RGB estimates for the two
    // leaf populations. They are neither measured spectra nor a fitted
    // LEAFMOD solution. The indirect field remains Three's diffuse IBL.
    const opticalDepth = mix(vec3(4.71, 3.68, 5.23), vec3(3.65, 4.41, 5.13), mature)
    const scatter = mix(vec3(0.009, 0.017, 0.006), vec3(0.013, 0.008, 0.005), mature)
    const diffuseT = opticalDepth.mul(thickness).negate().exp().add(scatter)
    this.btdf = diffuseT
      .mul(exposure)
      .mul(1 / Math.PI)
      .mul(diffuseColor.rgb.oneMinus().saturate())
      .toVar()
  }

  direct(input, builder) {
    super.direct(input, builder)
    // Use the same attenuated and shadowed irradiance as the surface BRDF.
    // Only the hemisphere behind the face visible to the eye transmits.
    const cosBack = normalView.dot(input.lightDirection).negate().max(0)
    input.reflectedLight.directDiffuse.addAssign(input.lightColor.mul(cosBack).mul(this.btdf))
  }
}

export class LeafMaterial extends MeshStandardNodeMaterial {
  static get type() {
    return 'LeafMaterial'
  }
  constructor(map, forest = false) {
    super({ map, vertexColors: true, side: DoubleSide, alphaTest: forest ? 0.465 : 0.46 })
    const matte = materialColor.rgb.mul(forest ? vec3(2.04, 2.13, 2.72) : vec3(0.984, 1.185, 0.843))
    const reflectance = matte.mul(mix(1, veins.mul(0.23).add(0.86), exposure))
    this.colorNode = vec4(reflectance, materialColor.a)
    // A waxy laurel cuticle has a narrower highlight than a retained
    // winter leaf. Thick veins interrupt the glossy surface.
    const cuticle = mature.mul(0.16).add(0.61).add(veins.mul(0.19))
    this.roughnessNode = mix(0.93, cuticle, exposure.mul(resolved.mul(0.34).add(0.66)))
    if (!forest) {
      // Tangent axes come from the actual folded blade. Avoid solving a
      // derivative frame across discarded cutout pixels on subpixel shoots.
      const n = normalLocal
      const b = n.cross(tangentLocal).mul(tangentGeometry.w)
      const tissue = texture(leafRelief(), uv())
      const tilt = tissue.rg.mul(2).sub(1).mul(resolved).mul(exposure)
      const bumped = n.add(tangentLocal.mul(tilt.x)).add(b.mul(tilt.y))
      this.normalNode = transformNormalToView(bumped).mul(faceDirection)
    }
  }
  setupLightingModel() {
    return new LeafLight()
  }
}
