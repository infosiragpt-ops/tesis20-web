"""Blender 4.5. Bake Catmull-Clark sections for the storybook cast.

Run from the repo with blender -b -t 4 -P scripts/cerditos/perfiles.py.
The meshes are rotational lofts with elliptic sections and offset centres.
Store just one four/five-number section per ring, instead of shipping a loader
and thousands of identical vertices for every instance of the same head.
"""
from math import pi, cos, sin
from pathlib import Path
import json
import bpy

# Rows in stage coordinates (Y up): height, half width, half depth, X, Z.
# Offset rows give the ears their fold and the muzzle its forward taper.
CAGES = {
    "pig": [
        (-21.5,0,0,0,2),(-21,9,9,0,2),(-18,19,17,0,1),(-12,26,21),
        (-6,28,22.6),(1,26,22),(10,23.6,20),(17,18,15),(21,11,9),(22,0,0),
    ],
    "ear": [
        (-3,0,0),(-2,5,3.5),(3,8,4,1),(10,9.4,3.9,3),
        (15,7.6,3.3,6,1),(17.5,5.3,2.6,9,3),(18,0,0,13,6),
    ],
    "snout": [
        (-6,0,0),(-5.8,7,4.7),(-3,9.2,6.6),(1.7,10,6.9),
        (4.4,9.4,6.2),(5.4,7.3,4.8),(5.9,0,0),
    ],
    "dungarees": [
        (12,0,0),(12.4,11,10),(16,17,13.5),(22.5,18.7,15),
        (28,18.3,15),(29,18,14.9),(29.5,14,12),(30,0,0),
    ],
    "shirt": [
        (20,0,0),(22,17,13),(27,18.2,14.7),(32,17.6,14.4),
        (39,15.5,12.5),(45,12.2,10),(49,0,0),
    ],
    "boater": [
        (-1,0,0),(-.7,22,20),(0,29,26),(1.2,30,27),(2,28,25),
        (1.3,20,18),(1.7,18.2,16.7),(7,17.5,16),(12,15.5,14),
        (13.6,12,11),(13.5,0,0),
    ],
    "wolf": [
        (-20,0,0,0,1),(-19,10,10),(-15,18,16),(-8,25,19),
        (-2,25.2,20),(8,22.5,19.8),(16,18,16),(21,11,10),(22,0,0),
    ],
    "point": [
        (-4,0,0),(-2,7,5),(4,9.6,5.5),(10,8.6,4.3,1),
        (17,6.2,3,2),(24,3.2,1.8,4),(26,0,0,5),
    ],
    "nose": [
        (-4,0,0),(-3,5,4),(0,7.3,5),(3,6,4),(4,4,2.8),(4.5,0,0),
    ],
    "tuft": [
        (-1,0,0),(0,4,3),(3,6,4.2,1),(7,5,3.4,3),(12,3,2,6),(16,0,0,6,1),
    ],
}

def sections(name, rows):
    # One horizontal face strip per band. Keep the order even when a brim
    # folds back on itself. The auxiliary attribute follows subdivision.
    n = 16
    points, faces = [], []
    for i, row in enumerate(rows):
        y, a, b, x, z = (list(row)+[0,0])[:5]
        for j in range(n):
            t = 2*pi*j/n
            points.append((x + a*sin(t), -z - b*cos(t), y))
            k, h = i*n+j, i*n+(j+1)%n
            if i:
                faces.append((k-n, h-n, h, k))
    data = bpy.data.meshes.new(name)
    data.from_pydata(points, [], faces)
    order = data.attributes.new("ring", "FLOAT", "POINT")
    for i, val in enumerate(order.data):
        val.value = i//n
    obj = bpy.data.objects.new(name, data)
    bpy.context.scene.collection.objects.link(obj)
    mod = obj.modifiers.new("Suavizado", "SUBSURF")
    mod.levels = 2
    evaluated = obj.evaluated_get(bpy.context.evaluated_depsgraph_get())
    mesh = evaluated.to_mesh()
    bands = {}
    for v, attr in zip(mesh.vertices, mesh.attributes["ring"].data):
        bands.setdefault(round(attr.value * 4), []).append(v.co.copy())
    result = []
    for key in sorted(bands):
        xs, ys, zs = zip(*bands[key])
        ring = [sum(zs)/len(zs), (max(xs)-min(xs))/2, (max(ys)-min(ys))/2,
                (max(xs)+min(xs))/2, -(max(ys)+min(ys))/2]
        row = [round(v*100) for v in ring]
        while len(row)>3 and row[-1]==0:
            row.pop()
        result.append(row)
    assert len(result) == 4*(len(rows)-1)+1
    assert result[0][1:3] == result[-1][1:3] == [0,0]
    evaluated.to_mesh_clear()
    bpy.data.objects.remove(obj, do_unlink=True)
    bpy.data.meshes.remove(data)
    return result

target = Path(__file__).resolve().parents[2]/'src/nido/cuentos/three/toys/cerditos-profiles.js'
values = [f"  {name}: {json.dumps(sections(name, rows), separators=(',', ':'))}," for name, rows in CAGES.items()]
target.write_text('// Generado con Blender por scripts/cerditos/perfiles.py. Unidades de 0,01.\nexport const profiles = {\n'+'\n'.join(values)+'\n};\n')
