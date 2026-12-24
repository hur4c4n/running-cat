# Dessine l'icône : la tête du chat-fusée sur un fond rond
import bpy, math, sys, os
from mathutils import Vector as V
D = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'); bpy.ops.wm.read_factory_settings(use_empty=True); bpy.ops.import_scene.gltf(filepath=D + '/../robot_cat/robot_cat.glb'); s = bpy.context.scene; bpy.context.view_layer.update()
h = bpy.data.objects['Head_Pivot'].matrix_world.translation; c = bpy.data.objects.new('c', bpy.data.cameras.new('c')); s.collection.objects.link(c); s.camera = c; t = h + V((0, 0, .24)); c.location = t + V((-.75, -2.0, .35)); c.rotation_euler = (t - c.location).to_track_quat('-Z', 'Y').to_euler(); c.data.lens = 88
for p, e in (((-2, -3, 3), 260), ((3, -2, 1), 90), ((0, 3, 3), 200)): l = bpy.data.lights.new('l', 'AREA'); l.energy = e; l.size = 2; o = bpy.data.objects.new('l', l); s.collection.objects.link(o); o.location = V(p); o.rotation_euler = (t - o.location).to_track_quat('-Z', 'Y').to_euler()
s.world = bpy.data.worlds.new('w'); s.world.use_nodes = True; s.world.node_tree.nodes['Background'].inputs[0].default_value = (.5, .55, .6, 1)
s.render.engine = 'CYCLES'; s.cycles.samples = 48; s.render.film_transparent = True; s.render.resolution_x = s.render.resolution_y = 512; s.view_settings.view_transform = 'Standard'; s.render.filepath = sys.argv[1]; bpy.ops.render.render(write_still=True)
from PIL import Image, ImageDraw
W = Image.new('RGBA', (512, 512)); d = ImageDraw.Draw(W); d.rounded_rectangle((8, 8, 503, 503), 112, fill='#e8261c'); d.ellipse((66, 66, 446, 446), fill='#ffc21a'); W.alpha_composite(Image.open(sys.argv[1]).convert('RGBA')); m = Image.new('L', (512, 512)); ImageDraw.Draw(m).rounded_rectangle((8, 8, 503, 503), 112, fill=255); W.putalpha(m)
W.save(D + '/icone.png'); W.save(D + '/icone.ico', sizes=[(n, n) for n in (16, 24, 32, 48, 64, 128, 256)])
