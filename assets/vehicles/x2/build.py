"""Generate the editable scene and studio previews in this directory."""
from pathlib import Path
import sys

import bpy
from mathutils import Vector

BASE = Path(__file__).resolve().parent
sys.path[:0] = [str(BASE)]
sys.dont_write_bytecode = True

import x2

bpy.ops.wm.read_factory_settings(use_empty=True)
x2.register()
bpy.ops.mesh.add_x2()
root = bpy.context.active_object
assert len(root.children) == 12
for suffix in ("FL","FR","RL","RR"):
    wheel = bpy.data.objects["Wheel_" + suffix]
    brake = bpy.data.objects["Caliper_" + suffix]
    assert wheel.location == brake.location and brake.parent == root
    assert wheel.data == bpy.data.objects["Wheel_FL"].data
    assert brake.data == bpy.data.objects["Caliper_FL"].data
    facing = brake.rotation_euler.to_matrix() @ Vector((1, 0, 0))
    assert facing.x * wheel.location.x < 0
for obj in root.children:
    assert not obj.data.validate(), obj.name
    assert all(face.area > 1e-10 for face in obj.data.polygons), obj.name
x2.unregister()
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
bpy.ops.wm.save_as_mainfile(filepath=str(BASE / "X2.blend"), compress=True)


def aim(obj, point):
    obj.rotation_euler = (Vector(point) - obj.location).to_track_quat('-Z', 'Y').to_euler()


scene.world = bpy.data.worlds.new("Studio")
scene.world.use_nodes = True
nodes = scene.world.node_tree
environment = nodes.nodes.new("ShaderNodeTexEnvironment")
environment.image = bpy.data.images.load(str(Path(bpy.utils.system_resource("DATAFILES")) /
                                            "studiolights/world/studio.exr"))
backdrop = nodes.nodes.new("ShaderNodeMixRGB")
backdrop.inputs[2].default_value = x2.color("383F4D")
light_path = nodes.nodes.new("ShaderNodeLightPath")
nodes.links.new(light_path.outputs["Is Camera Ray"], backdrop.inputs[0])
nodes.links.new(environment.outputs[0], backdrop.inputs[1])
nodes.links.new(backdrop.outputs[0], nodes.nodes["Background"].inputs[0])
nodes.nodes["Background"].inputs[1].default_value = .49

bpy.ops.mesh.primitive_plane_add(size=2000, location=(0, 0, -.0009))
floor = bpy.data.materials.new("Studio / Slate")
floor.use_nodes = True
shader = floor.node_tree.nodes["Principled BSDF"]
shader.inputs["Base Color"].default_value = x2.color("383F4D")
shader.inputs["Roughness"].default_value = .49
bpy.context.object.data.materials.append(floor)

for position, size, energy in (
    ((4.8, .7, .85), (1.7, .35), 65),
    ((-4.9, 1.2, 1.08), (1.6, .76), 95),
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
scene.camera.data.lens = 56
scene.camera.data.clip_end = 2000
scene.render.engine = 'CYCLES'
scene.cycles.samples = 7
scene.cycles.max_bounces = 4
scene.cycles.use_denoising = True
scene.render.resolution_x = 1440
scene.render.resolution_y = 904
scene.render.resolution_percentage = 90
scene.render.image_settings.file_format = 'JPEG'
scene.render.image_settings.quality = 94
scene.view_settings.view_transform = 'AgX'
scene.view_settings.look = 'AgX - Medium High Contrast'

for name, location in (
    ("X2-wheel.jpg", (2.18, -3.08, .805)),
    ("X2-detail.jpg", (5.63, -3.33, 1.724)),
    ("X2.jpg", (7.42, -4.49, 2.48)),
    ("X2-side.jpg", (.02, -9.12, 1.25)),
    ("X2-rear.jpg", (-7.39, 5.15, 2.58)),
    ("X2-front.jpg", (6.03, 0, 1.39)),
    ("X2-back.jpg", (-6.39, 0, 1.48)),
    ("X2-high.jpg", (5.83, -6.21, 3.95)),
):
    scene.camera.location = location
    scene.view_settings.exposure = -1.15 if name == "X2-detail.jpg" else 0
    target = (location[0]*.258 if location[1] == 0 else 0, 0, .517)
    if name == "X2-wheel.jpg":
        target = (1.265, -.984, .374)
    elif name == "X2-detail.jpg":
        target = (1.32, 0, .436)
    aim(scene.camera, target)
    scene.render.filepath = str(BASE / name)
    bpy.ops.render.render(write_still=True)
