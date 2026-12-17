"""Saludo de estudio para las cuatro figuras. Ejecutar después de estudio.py."""
from math import cos, exp, pi, sin
from pathlib import Path
import bpy

output = Path(__file__).resolve().parents[2]/'output'/'cerditos'
path = output/'Los-tres-cerditos.blend'
bpy.ops.wm.open_mainfile(filepath=str(path))
scene = bpy.context.scene
scene.frame_start, scene.frame_end = 1, 120
scene.render.fps = 24
scene.render.fps_base = 1
scene.render.use_persistent_data = True

def gate(t, start, end, ramp):
    u = max(0, min(1, (t-start)/ramp, (end-t)/ramp))
    return u*u*(3-2*u)

# Conservar la postura original en el primer cuadro si se regenera el saludo.
scene.frame_set(1)
for i, col in enumerate(scene.collection.children):
    wolf = col.name == 'Lobo'
    for obj in col.objects:
        if obj.data or obj.parent is None:
            continue
        tag = obj.name.split('.')[0]
        if tag not in ('arm', 'head', 'tail', 'eye', 'brow', 'jaw', 'mouth', 'ear'):
            continue
        side = -1 if '.L' in obj.name else 1
        turn, scale = obj.rotation_euler.copy(), obj.scale.copy()
        obj.animation_data_clear()
        for frame in range(1, 122):
            t = (frame-1)/24
            phase = 2*pi*t/5
            sway = sin(phase*2 + i*1.3)*gate(t,0,5,.6)
            start = .12+i*.71
            wave = 0 if wolf else gate(t,start,start+1.92,.47)
            beat = sin((t-start)*pi*4)
            puff = gate(t,2.85,4.57,.55) if wolf else 0
            blink = sum(exp(-((t-at)/.061)**2) for at in [.55+i*.58, 3.82+i*.26])
            nod = gate(t,3.52,4.94,.41)*sin(phase*4)
            obj.rotation_euler, obj.scale = turn, scale
            r, s = obj.rotation_euler, obj.scale
            if tag == 'head':
                r.z += sway*.086 + wave*.09 - puff*.08
                r.y += sway*.15 - puff*.33
                r.x += wave*beat*.046 + nod*.11 - puff*.1
            elif tag == 'arm':
                if side < 0:
                    r.z -= wave*(1.68 + .24*beat)
                    r.x -= wave*.51
                else:
                    r.z += sway*.09
                    r.x -= wave*.32
            elif tag == 'tail':
                r.y += sin(phase*6)*(.37 if wolf else .22)
            elif tag == 'ear':
                r.z += side*(sway*.075 + wave*.12*beat - puff*.16)
            elif tag == 'eye':
                s.y *= 1-.94*blink
            elif tag == 'brow':
                r.z += side*(puff*.16 - wave*.15)
            elif tag == 'jaw':
                s.x *= 1+.29*puff
                s.y *= 1+.16*puff
                s.z *= 1+.09*puff
            elif tag == 'mouth':
                s.x *= 1-.62*puff
                s.y *= 1+.28*puff + wave*(.18+.16*beat)
            prop = 'scale' if tag in ('eye','jaw','mouth') else 'rotation_euler'
            obj.keyframe_insert(data_path=prop, frame=frame)

scene.frame_set(1)
bpy.context.preferences.filepaths.save_version=0
bpy.ops.wm.save_as_mainfile(filepath=str(path),compress=True,relative_remap=False)
scene.render.resolution_percentage = 50
scene.cycles.samples = 5
scene.render.image_settings.file_format = 'FFMPEG'
scene.render.ffmpeg.format = 'MPEG4'
scene.render.ffmpeg.codec = 'H264'
scene.render.ffmpeg.constant_rate_factor = 'HIGH'
scene.render.ffmpeg.ffmpeg_preset = 'GOOD'
scene.render.filepath = str(output/'Saludo.mp4')
bpy.ops.render.render(animation=True)
