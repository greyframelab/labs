import bpy,math
bpy.ops.wm.read_factory_settings(use_empty=True)
for h in(0,1):
    with bpy.data.libraries.load(f'/home/claude/was/figs2_{h}.blend') as (a,b):b.objects=[o for o in a.objects if o[-2:] in('_b','_c')]
    for o in b.objects:bpy.context.scene.collection.objects.link(o)
bpy.ops.wm.save_as_mainfile(filepath='/home/claude/was/figs2.blend')
p=open('/home/claude/was/prev.py').read();p=p[p.index('sc=bpy.context.scene;sc.render'):]
exec(p.replace('1200','1900').replace('ca.lens=50','ca.lens=31').replace('prev.png','prev2.png').replace('samples=32','samples=12'))
