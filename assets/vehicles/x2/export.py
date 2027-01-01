"""Export the saved X2 and render the phone card from the game mesh."""
from pathlib import Path
import sys

import bpy
from mathutils import Vector

BASE = Path(__file__).resolve().parent
MODELS = BASE.parents[2] / "public" / "game" / "models"
sys.path.insert(0, str(BASE.parent / "vetra"))
sys.dont_write_bytecode = True
import export_game

bpy.ops.wm.open_mainfile(filepath=str(BASE / "X2.blend"))
root = bpy.data.objects["X2"]
# Keep the brakes with Body and pack all finishes into a single material.
export_game.export(root, MODELS / "X2.glb", finish_name="X2 / Finish")

scene = bpy.context.scene
scene.world = bpy.data.worlds.new("Studio")
scene.world.use_nodes = True
graph = scene.world.node_tree
env = graph.nodes.new("ShaderNodeTexEnvironment")
env.image = bpy.data.images.load(str(Path(bpy.utils.system_resource("DATAFILES")) /
                                      "studiolights/world/studio.exr"))
graph.links.new(env.outputs[0], graph.nodes["Background"].inputs[0])
bpy.ops.object.camera_add(location=(6.1, -6.8, 2.96))
camera = scene.camera = bpy.context.object
camera.rotation_euler = (Vector((0, 0, .51))-camera.location).to_track_quat('-Z', 'Y').to_euler()
camera.data.lens = 60
scene.render.engine = 'CYCLES'
scene.cycles.samples = 12
scene.cycles.use_denoising = True
scene.render.film_transparent = True
scene.render.resolution_x = 480
scene.render.resolution_y = 276
scene.render.resolution_percentage = 100
scene.render.image_settings.file_format = 'WEBP'
scene.render.image_settings.color_mode = 'RGBA'
scene.render.image_settings.quality = 94
scene.render.filepath = str(MODELS / "previews" / "x2.webp")
bpy.ops.render.render(write_still=True)
