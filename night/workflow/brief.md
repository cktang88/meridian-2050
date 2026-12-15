# Night Walk direction

These are verbatim excerpts from the project owner's messages, in order, with the original spelling. The quoted tutorial and forum discussion supplied as creative references are summarized separately. This file covers scene direction. Use [the reusable prompts](prompts.md) for a new run.

## Scene and evidence

> Render this photorealistically in threejs w shaders etc u can start w a vid be sure to sim wvery single detail light reflection pbr all of it screen space reflection and more tsl shaders

> I want an exact explorable world

> There should be absolutely no demo or placeholder features anywhere everything must be cinematic production fidelity

> Yes, use sub-agents

> Zoom in on rhe original pics to get everything correct i dont care if u have to literally trace over it or do sculpting w clay

[Wide photograph](../../C70F395E-4B92-4D35-8DB2-4C39760D8BC9.jpg) · [Tight photograph](../../95A7AA77-B852-4217-B7CE-0AF4E7C965E3.jpg) · [Traced coordinates](../reference/landmarks.json)

## Graphics revisions

> u need usbsurface scattering whatever go look do research into how shit reflects off metal wood concrete polycarbonate rubber thick glass etc lookat how to model grass there's definitely a way research references for everything cross reference and then make it exactly like that b;uild ur code code or engine if need be no shortcuts this is hard so make sure u put in full effort

> u need to be doing ray tracing and diffuse whatever and stuff and scattering techniques etc and realistically model how light is coming and going eg raymarching etc and hdr bc right now the image looks pretty flat idk

> and make sure ur reasoning in 3d space i mean if u rotate cam 30 deg left or right i mean u gotta make sure the 3d objs make sense that's how u woud make the 2d make sense, eg cards must have car shapes houses must have shapes that make sense like ahouse eg why dont u try walking around and exploring and you'll see new perspectives

## Delivery, interaction and compatibility

> publish gh pages on that branch ty

> mouse should be look dont need to drag to look thats crazy weird make a proper first person char controller

> no textures etc on safari??

> and need loading bar ty

> whys there no nomral maps anywhere verythng is flat smh

> and uv maps

> come on now go through a full gfx checklist for aa gfx

> need some real lifeness, 50-80mm bokeh chromatic abberration, dust and dirt on lends and ground etc

> or should we first start w gaussian splatting the image and then starting from taht?

> compilihng shaders step takes too long gotta break that up in the loading bar propportionally and have intermediate sream of tex o what shader sis compiling

## Guidance drawn from the supplied examples

The Three.js and WebGPU walkthrough article emphasized a scene brief grounded in physical detail, specialist reviews, repeatable camera positions, and inspecting actual frames after each revision. The photography discussion emphasized focus falloff, small optical imperfections and dirt that follows surface wear. The deliverable here is an interactive street. The example films' shot lengths and production schedules belong to those examples.

The comparison photographs constrain what is visible along two very similar sightlines. The hidden sides of buildings, cars and trees remain estimates. See the [overlap analysis](../reference/graphics.md#source-coverage-and-gaussian-splatting) before planning a scan.
