"""Generate the editable scene, GLB and studio previews in this directory."""
from pathlib import Path
import sys

import bpy
from mathutils import Vector

BASE = Path(__file__).resolve().parent
sys.path[:0] = [str(BASE), str(BASE.parent / "vetra")]
sys.dont_write_bytecode = True

import export_game
import silas

bpy.ops.wm.read_factory_settings(use_empty=True)
silas.register()
bpy.ops.mesh.add_silas()
root = bpy.context.active_object
scene = bpy.context.scene
scene.unit_settings.system = 'METRIC'
for area in bpy.context.screen.areas:
    if area.type == 'VIEW_3D':
        view = area.spaces.active
        view.overlay.show_overlays = False
        view.shading.color_type = 'MATERIAL'
        view.shading.light = 'STUDIO'
        view.shading.studio_light = 'paint.sl'
        view.region_3d.view_distance = 5.9
        view.region_3d.view_location = (0, 0, .65)
        view.region_3d.view_rotation = Vector((5.5, -4.7, 2.6)).to_track_quat('Z', 'Y')
bpy.context.preferences.filepaths.save_version = 0
bpy.ops.wm.save_as_mainfile(filepath=str(BASE / "Silas.blend"), compress=True)

glb = BASE.parents[2] / "public" / "game" / "models" / "Silas.glb"
export_game.export(root, glb, finish_name="Šilas R / Finish")
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=str(glb))
scene = bpy.context.scene
root = scene.objects["Silas_R"]
wheels = [obj for obj in root.children if obj.name.startswith("Wheel_")]
assert {obj.name for obj in wheels} == {"Wheel_FL", "Wheel_FR", "Wheel_RL", "Wheel_RR"}
assert len({obj.data for obj in wheels}) == 1
assert all(abs(obj.location.z - silas.WHEEL_RADIUS) < 1e-5 for obj in wheels)
assert set(obj.name for obj in root.children if obj not in wheels) == {"Body"}
assert len(scene.objects) == 6
for obj in root.children:
    obj.data.calc_loop_triangles()
print("Triangles with four wheels:", sum(len(obj.data.loop_triangles) for obj in root.children))


def aim(obj, point):
    obj.rotation_euler = (Vector(point) - obj.location).to_track_quat('-Z', 'Y').to_euler()


scene.world = bpy.data.worlds.new("Studio")
scene.world.use_nodes = True
nodes = scene.world.node_tree
environment = nodes.nodes.new("ShaderNodeTexEnvironment")
environment.image = bpy.data.images.load(str(Path(bpy.utils.system_resource("DATAFILES")) /
                                            "studiolights/world/studio.exr"))
backdrop = nodes.nodes.new("ShaderNodeMixRGB")
backdrop.inputs[2].default_value = silas.color("383F4D")
light_path = nodes.nodes.new("ShaderNodeLightPath")
nodes.links.new(light_path.outputs["Is Camera Ray"], backdrop.inputs[0])
nodes.links.new(environment.outputs[0], backdrop.inputs[1])
nodes.links.new(backdrop.outputs[0], nodes.nodes["Background"].inputs[0])
nodes.nodes["Background"].inputs[1].default_value = .32

bpy.ops.mesh.primitive_plane_add(size=2000, location=(0, 0, -.0009))
floor = bpy.data.materials.new("Studio / Slate")
floor.use_nodes = True
shader = floor.node_tree.nodes["Principled BSDF"]
shader.inputs["Base Color"].default_value = silas.color("383F4D")
shader.inputs["Roughness"].default_value = .49
bpy.context.object.data.materials.append(floor)

for position, size, energy in (
    ((.25, 3.8, 5.75), (4.2, 1.15), 245),
    ((-3, -3, 3.8), (4.4, .85), 290),
    ((4, -3.3, 1.8), (1.15, 2), 90),
    ((-1, 4, 1.75), (4, .45), 95),
):
    bpy.ops.object.light_add(type='AREA', location=position)
    light = bpy.context.object
    light.data.shape = 'RECTANGLE'
    light.data.size, light.data.size_y = size
    light.data.energy = energy
    aim(light, (0, 0, .55))

bpy.ops.object.camera_add()
scene.camera = bpy.context.object
scene.camera.data.lens = 62
scene.camera.data.clip_end = 2000
scene.render.engine = 'CYCLES'
scene.cycles.samples = 12
scene.cycles.max_bounces = 4
scene.cycles.use_denoising = True
scene.render.resolution_x = 1440
scene.render.resolution_y = 904
scene.render.resolution_percentage = 100
scene.render.image_settings.file_format = 'JPEG'
scene.render.image_settings.quality = 94
scene.view_settings.view_transform = 'AgX'
scene.view_settings.look = 'AgX - High Contrast'

for name, location in (
    ("Silas.jpg", (5.58, -5.68, 2.71)),
    ("Silas-side.jpg", (.58, -8.13, 1.94)),
    ("Silas-rear.jpg", (-5.09, 6.05, 2.53)),
):
    scene.camera.location = location
    aim(scene.camera, (0, 0, .63))
    scene.render.filepath = str(BASE / name)
    bpy.ops.render.render(write_still=True)
