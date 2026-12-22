exec(open('/home/claude/was/fig2.py').read())
bpy.ops.wm.read_factory_settings(use_empty=True)
import sys
h=int(sys.argv[1])
for i,a in enumerate(L):
    if i%2==h:
        for o in person(*a):o.location.x=i*.68-3.05
bpy.ops.wm.save_as_mainfile(filepath=f'/home/claude/was/figs2_{h}.blend')
