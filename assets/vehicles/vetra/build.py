import bpy,sys,os
from mathutils import Vector
from pathlib import Path
base=Path(__file__).parent
sys.path.insert(0,str(base))
sys.dont_write_bytecode=True
import vetra
bpy.ops.wm.read_factory_settings(use_empty=True)
sc=bpy.context.scene
vetra.register()
bpy.ops.mesh.add_vetra()
root=bpy.context.active_object
for obj in root.children:
    print(obj.name,len(obj.data.polygons),sum(len(f.vertices)-2 for f in obj.data.polygons))
sc.unit_settings.system='METRIC'
for area in bpy.context.screen.areas:
    if area.type=='VIEW_3D':
        v=area.spaces.active
        v.overlay.show_overlays=False
        v.shading.color_type='MATERIAL'
        v.shading.light='STUDIO'
        v.shading.studio_light='paint.sl'
        v.region_3d.view_distance=6.1
        v.region_3d.view_location=(0,0,.60)
        v.region_3d.view_rotation=Vector((6,-5,2.65)).to_track_quat('Z','Y')
bpy.context.preferences.filepaths.save_version=0
bpy.ops.wm.save_as_mainfile(filepath=str(base/'Vetra.blend'),compress=True)
import export_game
game_model=base.parents[2]/'public/game/models/Vetra.glb'
export_game.export(root,game_model)
# Render the actual game asset after reimporting, outside the editable scene.
bpy.ops.wm.read_factory_settings(use_empty=True)
sc=bpy.context.scene
bpy.ops.import_scene.gltf(filepath=str(game_model))
wheels=[o for o in sc.objects if o.name.startswith('Wheel_')]
assert len(wheels)==4 and len({o.data for o in wheels})==1
assert all(abs(o.location.z-.33)<1e-5 for o in wheels)
assert len(sc.objects)==6
tris=sum(len(o.data.loop_triangles) for o in sc.objects if o.type=='MESH')
print('Game model triangles',tris)

def point(obj,target):
    obj.rotation_euler=(Vector(target)-obj.location).to_track_quat('-Z','Y').to_euler()
bpy.ops.object.camera_add()
cam=sc.camera=bpy.context.object
def camera(loc):
    cam.location=loc
    point(cam,(0,0,.62))
    cam.data.lens=57
camera((6.34,-5.35,2.995))
sc.world=bpy.data.worlds.new("Studio")
sc.world.use_nodes=True
nt=sc.world.node_tree
env=nt.nodes.new("ShaderNodeTexEnvironment")
env.image=bpy.data.images.load(os.path.join(bpy.utils.system_resource("DATAFILES"),"studiolights/world/studio.exr"))
nt.links.new(env.outputs[0],nt.nodes['Background'].inputs[0])
nt.nodes['Background'].inputs[1].default_value=.355
bpy.ops.mesh.primitive_plane_add(size=200,location=(0,0,-.0005))
floor_mat=bpy.data.materials.new('Studio • Slate')
floor_mat.use_nodes=True
bpy.context.object.data.materials.append(floor_mat)
floor=bpy.context.object.data.materials[0].node_tree.nodes.get('Principled BSDF')
floor.inputs['Base Color'].default_value=vetra.rgb('444B56')
floor.inputs['Metallic'].default_value=.1
floor.inputs['Roughness'].default_value=.51
for pos,w,h,e in [((.25,3.8,5.75),4.2,1.15,235),((-3,-3,3.8),4.4,.85,270),((4,-3.3,1.8),1.15,2,85),((-1,4,1.75),4,.45,85)]:
    bpy.ops.object.light_add(type='AREA',location=pos)
    o=bpy.context.object
    point(o,(0,0,.45))
    o.data.shape='RECTANGLE'
    o.data.size=w
    o.data.size_y=h
    o.data.energy=e
sc.render.engine='CYCLES'
sc.cycles.samples=16
sc.cycles.max_bounces=4
sc.cycles.use_denoising=True
sc.render.resolution_x=1440
sc.render.resolution_y=936
sc.render.resolution_percentage=100
sc.view_settings.view_transform='AgX'
sc.view_settings.look='AgX - High Contrast'
def render(path):
    sc.render.image_settings.file_format='JPEG'
    sc.render.image_settings.quality=95
    sc.render.filepath=str(base/path)
    bpy.ops.render.render(write_still=True)
render('Vetra.jpg')
camera((-5.55,6.45,2.58))
render('Vetra-rear.jpg')
camera((4.42,6.9,3.62))
render('Vetra-side.jpg')
