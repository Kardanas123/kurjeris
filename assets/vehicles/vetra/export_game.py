"""Pack the editable paint, trim and lights into a small material atlas for glTF."""
import bpy

def atlas(materials,name):
    mat=bpy.data.materials.new(name)
    mat.use_nodes=True
    graph=mat.node_tree
    bs=graph.nodes.get('Principled BSDF')
    shaders=[m.node_tree.nodes.get('Principled BSDF').inputs for m in materials]
    def image_node(name,colors,linear=False):
        # Four identical texels per swatch to avoid filtering across colours.
        im=bpy.data.images.new(name,4*len(colors),4,alpha=False)
        if linear:
            im.colorspace_settings.name='Non-Color'
        im.pixels[:]=[v for color in colors for _ in range(4) for v in color]*4
        im.pack()
        node=graph.nodes.new('ShaderNodeTexImage')
        node.image=im
        node.interpolation='Closest'
        return node.outputs['Color']
    def srgb(rgb):
        return [12.92*v if v<.0031308 else 1.055*v**(1/2.4)-.055 for v in rgb]+[1]
    albedo=image_node('Paint',[srgb(s['Base Color'].default_value[:3]) for s in shaders])
    light=image_node('Lights',[srgb([v*s['Emission Strength'].default_value
                        for v in s['Emission Color'].default_value[:3]]) for s in shaders])
    orm=image_node('Surface',[(1,s['Roughness'].default_value,s['Metallic'].default_value,1)
                        for s in shaders],True)
    channels=graph.nodes.new('ShaderNodeSeparateColor')
    graph.links.new(orm,channels.inputs[0])
    graph.links.new(channels.outputs[1],bs.inputs['Roughness'])
    graph.links.new(channels.outputs[2],bs.inputs['Metallic'])
    graph.links.new(albedo,bs.inputs['Base Color'])
    graph.links.new(light,bs.inputs['Emission Color'])
    bs.inputs['Emission Strength'].default_value=1
    return mat

def export(root,path,*,finish_name='Vetra • Finish'):
    bpy.ops.object.select_all(action='DESELECT')
    for o in root.children:
        if not o.name.startswith('Wheel_'):
            o.select_set(True)
    bpy.context.view_layer.objects.active=bpy.data.objects['Body']
    bpy.ops.object.join()
    meshes=list(dict.fromkeys(o.data for o in root.children))
    mats=list(dict.fromkeys(m for mesh in meshes for m in mesh.materials))
    finish=atlas(mats,finish_name)
    for mesh in meshes:
        # Joined detail meshes can bring their own UVs. The game reads the atlas
        # from TEXCOORD_0, so make the swatch layer the mesh's only UV layer.
        while mesh.uv_layers:
            mesh.uv_layers.remove(mesh.uv_layers[0])
        uv=mesh.uv_layers.new(name='Swatch')
        slots=[(mats.index(m)+.5)/len(mats) for m in mesh.materials]
        for poly in mesh.polygons:
            for index in poly.loop_indices:
                uv.data[index].uv=(slots[poly.material_index],.5)
            poly.material_index=0
        mesh.materials.clear()
        mesh.materials.append(finish)
        mesh.update()
    root.select_set(True)
    for o in root.children:
        o.select_set(True)
    bpy.ops.export_scene.gltf(filepath=str(path),export_format='GLB',use_selection=True,
                              export_yup=True,export_animations=False,export_cameras=False,
                              export_lights=False,export_tangents=False,export_image_format='AUTO')
