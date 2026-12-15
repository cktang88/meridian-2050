"""Open the portable model in a white sweep. Run from the repository root."""
import os

import bpy
from mathutils import Vector

bpy.ops.wm.read_factory_settings(use_empty=True)
output = os.path.abspath('dist/keyboard')
bpy.ops.import_scene.gltf(filepath=os.path.join(output, 'MOJO68.glb'))
scene = bpy.context.scene
scene.render.engine = 'CYCLES'
scene.cycles.samples = 112
scene.cycles.use_denoising = False
scene.cycles.max_bounces = 10
scene.cycles.transparent_max_bounces = 12
scene.cycles.use_adaptive_sampling = True
scene.cycles.adaptive_threshold = .029
scene.cycles.sample_clamp_indirect = 4
scene.cycles.caustics_reflective = False
scene.cycles.caustics_refractive = False
scene.render.resolution_x = 1600
scene.render.resolution_y = 900
scene.render.resolution_percentage = 100
scene.world = bpy.data.worlds.new('Overhead fill')
scene.world.use_nodes = True
sky = scene.world.node_tree.nodes['Background']
sky.inputs[0].default_value = (.75, .78, .81, 1)
sky.inputs[1].default_value = .435


def area(name, energy, pos, w, h):
    bpy.ops.object.light_add(type='AREA', location=pos)
    obj = bpy.context.object
    obj.name = name
    obj.rotation_euler = (-obj.location).to_track_quat('-Z', 'Y').to_euler()
    obj.data.shape = 'RECTANGLE'
    obj.data.energy = energy
    obj.data.size = w
    obj.data.size_y = h


area('Window', 2.95, (-.19, .28, .28), .52, .24)
area('Bounce card', .93, (.32, -.12, .18), .26, .22)
area('Rim light', .47, (0, .29, .045), .48, .024)
area('Left strip', .24, (-.34, -.12, .045), .33, .018)
bpy.ops.mesh.primitive_plane_add(size=8, location=(0, 0, -.00002))
bpy.context.object.name = 'Sweep'
bpy.ops.object.camera_add(location=(-.126, -.355, .485))
camera = bpy.context.object
camera.rotation_euler = (Vector((0, 0, .016))-camera.location).to_track_quat('-Z', 'Y').to_euler()
camera.data.lens = 52
camera.data.clip_start = .001
scene.camera = camera
scene.render.filepath = '//studio.png'
scene.view_settings.view_transform = 'AgX'
scene.view_settings.look = 'AgX - Medium High Contrast'
for area in bpy.context.screen.areas:
    if area.type == 'VIEW_3D':
        area.spaces.active.region_3d.view_perspective = 'CAMERA'
        area.spaces.active.overlay.show_overlays = False
        area.spaces.active.shading.color_type = 'TEXTURE'
bpy.ops.file.pack_all()
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(output, 'MOJO68.blend'), compress=True)
bpy.ops.render.render(write_still=True)
