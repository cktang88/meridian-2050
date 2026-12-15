# Nebula Pair

This [animated study](38_nebula_pair.glsl) by Gökay Aydoğan informed the handling of glowing gas and light passing through dust. It is preserved here as a reference. The WebGL viewer runs its own [volume shader](../../shaders/medium.frag).

The four records below come from the [GLSL Studies credits](https://github.com/gokayfem/glsl-studies/blob/fbd8580b87b6b29578f3a4a0f9249128a7de64c9/credit.md) for the components cited in the study. Source links point to the pinned revision.

#### Shader `volumes-lib-00-common`

- **GLSL source** [volumes/lib/00_common.glsl](https://github.com/gokayfem/glsl-studies/blob/fbd8580b87b6b29578f3a4a0f9249128a7de64c9/volumes/lib/00_common.glsl)
- **Contribution and references** Shared Beer–Lambert transmittance, Henyey–Greenstein phase, density noise and light helpers. [Volume transport and references](https://github.com/gokayfem/glsl-studies/blob/fbd8580b87b6b29578f3a4a0f9249128a7de64c9/volumes/README.md#transport-in-studies-0110)
- **First commit** [fca1578](https://github.com/gokayfem/glsl-studies/commit/fca157879abeb3cb34c917a8ed733c96f5f321ac)


#### Shader `volumes-examples-experiment-common`

- **GLSL source** [volumes/examples/experiment_common.glsl](https://github.com/gokayfem/glsl-studies/blob/fbd8580b87b6b29578f3a4a0f9249128a7de64c9/volumes/examples/experiment_common.glsl)
- **Contribution and references** Project helpers for sky radiance, refraction at ice prisms, dielectric Fresnel transmission and finite-source sampling. [Optical models and references](https://github.com/gokayfem/glsl-studies/blob/fbd8580b87b6b29578f3a4a0f9249128a7de64c9/volumes/README.md#models-source-data-and-checks)
- **First commit** [59edae8](https://github.com/gokayfem/glsl-studies/commit/59edae8fe5afd2966f449296cb4ee51f249495cc)

#### Shader `volumes-lib-38-nebula-pair`

- **Study** [Nebula pair](https://github.com/gokayfem/glsl-studies/blob/fbd8580b87b6b29578f3a4a0f9249128a7de64c9/volumes/lib/38_nebula_pair.glsl)
- **Physical model or feature** A reflection nebula and an emitting shell
- **Method, data or observation** [European Southern Observatory, reflection and emission nebulae](https://www.eso.org/public/images/potw2340a/)
- **First commit** [59edae8](https://github.com/gokayfem/glsl-studies/commit/59edae8fe5afd2966f449296cb4ee51f249495cc)

#### Shader `volumes-examples-experiment-render`

- **GLSL source** [volumes/examples/experiment_render.glsl](https://github.com/gokayfem/glsl-studies/blob/fbd8580b87b6b29578f3a4a0f9249128a7de64c9/volumes/examples/experiment_render.glsl)
- **Contribution and references** Project fragment entry point, exposure and display transform for the optical experiments. [Experiment setup](https://github.com/gokayfem/glsl-studies/blob/fbd8580b87b6b29578f3a4a0f9249128a7de64c9/volumes/README.md#studies-2140)
- **First commit** [59edae8](https://github.com/gokayfem/glsl-studies/commit/59edae8fe5afd2966f449296cb4ee51f249495cc)
