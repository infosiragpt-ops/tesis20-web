"""Create an editable cast file and a Cycles proof of the actual web meshes.
Run after reparto.mjs. Use Blender in background mode on its default scene.
"""
import json
from pathlib import Path
import os
from math import radians
from mathutils import Matrix, Vector
import bpy

project = Path(__file__).resolve().parents[2]
output = project/'output'/'cerditos'
output.mkdir(parents=True, exist_ok=True)
cast = json.loads((project/'tmp'/'nido'/'reparto.json').read_text())
bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
scene.name = 'Los tres cerditos'
scene.render.engine = 'CYCLES'
scene.cycles.device = 'CPU'
scene.cycles.samples = int(os.getenv('SAMPLES','12'))
scene.cycles.use_denoising = True
scene.cycles.max_bounces = 4
scene.render.resolution_x,scene.render.resolution_y = 2560,1120
scene.render.resolution_percentage = int(os.getenv('SIZE','100'))
scene.view_settings.view_transform = 'AgX'
scene.view_settings.look = 'AgX - Medium High Contrast'
scene.render.image_settings.file_format = 'PNG'
scene.world = bpy.data.worlds.new('Luz de día')
scene.world.use_nodes = True
scene.world.node_tree.nodes.get('Background').inputs[0].default_value = (.75,.83,1,1)
scene.world.node_tree.nodes.get('Background').inputs[1].default_value = .44
cache = {}

def material(settings, painted=False, plaid=False):
    key = json.dumps([settings,painted,plaid])
    if key not in cache:
        color, rough, metal, emission, strength = settings
        mat = bpy.data.materials.new('Rubor' if painted else 'Color %02d'%len(cache))
        mat.diffuse_color = (*color,1)
        mat.use_nodes = True
        tree = mat.node_tree
        bsdf = tree.nodes.get('Principled BSDF')
        bsdf.inputs['Base Color'].default_value = (*color,1)
        bsdf.inputs['Roughness'].default_value = rough
        bsdf.inputs['Metallic'].default_value = metal
        bsdf.inputs['Emission Color'].default_value = (*emission,1)
        bsdf.inputs['Emission Strength'].default_value = strength
        if painted:
            col = tree.nodes.new('ShaderNodeVertexColor')
            col.location = (-530,240)
            col.layer_name = 'Tinte'
            tree.links.new(col.outputs['Color'], bsdf.inputs['Base Color'])
        if plaid:
            img = bpy.data.images.new('Cuadros de Tito', width=8, height=8)
            colors = [[.48,.008,.018,1],[.92,.07,.065,1],[1,.50,.30,1]]
            img.colorspace_settings.name='Non-Color'
            img.pixels = [v for i in range(64) for v in colors[int(i%8<3)+int(i<24)]]
            img.pack()
            tex = tree.nodes.new('ShaderNodeTexImage')
            tex.image = img
            tex.location = (-530,240)
            tree.links.new(tex.outputs['Color'],bsdf.inputs['Base Color'])
        cache[key] = mat
    return cache[key]

def triples(data):
    return list(zip(*[iter(data)]*3))

def restore(source, parent, collection):
    mesh = None
    if 'mesh' in source:
        data = source['mesh']
        mesh = bpy.data.meshes.new(source['name'])
        mesh.from_pydata(triples(data['positions']), [], triples(data['indices']))
        mesh.materials.append(material(data['material'], bool(data['rgb']), bool(data['plaid'])))
        if data['plaid']:
            uv = mesh.uv_layers.new(name='UVMap')
            for loop in mesh.loops:
                offset = loop.vertex_index*2
                uv.data[loop.index].uv = data['plaid'][offset:offset+2]
        if data['rgb']:
            attr = mesh.color_attributes.new(name='Tinte',type='FLOAT_COLOR',domain='POINT')
            for row,rgb in zip(attr.data,triples(data['rgb'])):
                row.color = (*rgb,1)
        for poly in mesh.polygons:
            poly.use_smooth = source['name'] not in ('BoxGeometry','ConeGeometry')
    obj = bpy.data.objects.new(source['name'],mesh)
    collection.objects.link(obj)
    if not mesh:
        obj.empty_display_type='PLAIN_AXES'
        obj.empty_display_size=.06
    obj.parent = parent
    m = source['matrix']
    obj.matrix_basis = Matrix([m[i:i+4] for i in range(0,16,4)]).transposed()
    for child in source['children']:
        restore(child,obj,collection)
    return obj

for i,(name, source) in enumerate(cast.items()):
    col = bpy.data.collections.new(name.title())
    scene.collection.children.link(col)
    rig = restore(source,None,col)
    rig.name = name.title()
    rig.scale = (3.42,)*3
    rig.rotation_euler = (radians(90),0,radians([12,4,-6,-18][i]))
    rig.location = ((i-1.5)*.82, [.055,-.035,-.035,.055][i], 0)

def aim(obj, pos):
    obj.rotation_euler=(Vector(pos)-obj.location).to_track_quat('-Z','Y').to_euler()

def light(name, position, energy, size, tint):
    data = bpy.data.lights.new(name, 'AREA')
    data.energy, data.shape, data.size, data.color = energy, 'DISK', size, tint
    ob=bpy.data.objects.new(name,data)
    scene.collection.objects.link(ob)
    ob.location=position
    aim(ob,(0,0,.5))

light('Ventana', (-2.1,-3.3,4.3), 330, 3.3, (1,.88,.77))
light('Relleno', (3,-3,2.4), 175, 3, (.77,.89,1))
light('Contorno', (.5,2.1,3.1), 395, 2.5, (1,.85,.68))
bpy.ops.mesh.primitive_plane_add(size=150,location=(0,0,-.002))
ground=bpy.context.object
ground.name='Papel de fondo'
ground.data.materials.append(material([[.45,.65,.61],.88,0,[0]*3,0]))
bpy.ops.object.camera_add(location=(0,-7.7,1.71))
cam=scene.camera=bpy.context.object
cam.data.type='ORTHO'
cam.data.ortho_scale=3.57
aim(cam,(0,0,.51))
scene.render.filepath = '//Los-tres-cerditos.png'
bpy.context.preferences.filepaths.save_version=0
bpy.ops.wm.save_as_mainfile(filepath=str(output/'Los-tres-cerditos.blend'),compress=True,relative_remap=False)
bpy.ops.render.render(write_still=True)
