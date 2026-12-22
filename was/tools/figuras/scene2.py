import bpy,sys,math,random,numpy as np
from mathutils import Vector
shot=sys.argv[1];spp=int(sys.argv[2]);scale=int(sys.argv[3])
random.seed(11)
bpy.ops.wm.open_mainfile(filepath='/home/claude/was/figs2.blend')
sc=bpy.context.scene
for o in list(sc.objects):
    if o.type in('LIGHT','CAMERA'):bpy.data.objects.remove(o)
def mat(n,**k):
    m=bpy.data.materials.new(n);m.use_nodes=True;p=m.node_tree.nodes['Principled BSDF']
    for a,v in k.items():p.inputs[a.replace('_',' ')].default_value=v
    return m
cloth=mat('cloth',Base_Color=(.012,.013,.016,1),Roughness=.42,Coat_Weight=.35,Coat_Roughness=.25)
skin=mat('skin',Base_Color=(.010,.011,.013,1),Roughness=.24,Coat_Weight=1,Coat_Roughness=.08)
def emis(n,col,st):
    m=bpy.data.materials.new(n);m.use_nodes=True;nt=m.node_tree;nt.nodes.clear()
    e=nt.nodes.new('ShaderNodeEmission');o=nt.nodes.new('ShaderNodeOutputMaterial');nt.links.new(e.outputs[0],o.inputs[0]);e.inputs[0].default_value=(*col,1);e.inputs[1].default_value=st
    if n=='is':
        r=nt.nodes.new('ShaderNodeObjectInfo');mr=nt.nodes.new('ShaderNodeMapRange');mr.inputs[3].default_value=st*.45;mr.inputs[4].default_value=st*1.5;nt.links.new(r.outputs['Random'],mr.inputs[0]);nt.links.new(mr.outputs[0],e.inputs[1])
    return m
WH=emis('is',(.80,.90,1),2.6);AM=emis('was',(1,.27,.02),5);AM2=emis('l2',(1,.33,.04),2.2);WH2=emis('l3',(.8,.9,1),2.2)
FT='/usr/share/fonts/';import glob
def ff(p):
    g=[f for f in glob.glob(FT+'**/*',recursive=True) if p in f];return bpy.data.fonts.load(sorted(g)[0])
import subprocess
fp=lambda q:bpy.data.fonts.load(subprocess.check_output(['fc-match','-f','%{file}',q]).decode())
FB=fp('Inter:medium');FM=fp('Latin Modern Mono:size=10') 
names=[f'p{i}' for i in range(10)];cols=[]
dg=bpy.context.evaluated_depsgraph_get()
def text(s,size,m,font,ext=.001):
    c=bpy.data.curves.new(s,'FONT');c.body=s;c.size=size;c.font=font;c.align_x='CENTER';c.align_y='CENTER';c.extrude=ext;c.materials.append(m)
    o=bpy.data.objects.new(s,c);sc.collection.objects.link(o);dg=bpy.context.evaluated_depsgraph_get();me=bpy.data.meshes.new_from_object(o.evaluated_get(dg));bpy.data.objects.remove(o);return me
Tis=text('is',.17,WH,FB)
def wrap(me,coat,z,off=.006):
    """proyecta el texto sobre la tela del pecho"""
    me=me.copy()
    from mathutils.bvhtree import BVHTree
    bv=BVHTree.FromPolygons([v.co for v in coat.data.vertices],[p.vertices[:] for p in coat.data.polygons])
    for v in me.vertices:
        x,h=v.co.x,v.co.y+z
        loc,nr,_,_=bv.ray_cast(Vector((x,-2,h)),Vector((0,1,0)));hit=loc is not None
        y=loc.y if hit else -.1
        v.co=Vector((x,y-off-v.co.z,h))
    me.update();return me
hero=0 if shot!='A' else 0
for i,n in enumerate(names):
    b=bpy.data.objects[n+'_b'];c=bpy.data.objects[n+'_c']
    for o,m in((b,skin),(c,cloth)):
        o.location=(0,0,0);o.data.materials.clear();o.data.materials.append(m);sc.collection.objects.unlink(o) if o.name in sc.collection.objects else 0
    col=bpy.data.collections.new(n);col.objects.link(b);col.objects.link(c);col['sh']=b['sh'];cols.append((col,b,c))
    t=bpy.data.objects.new(n+'_is',wrap(Tis,c,b['sh']-.13*b['H']/1.7));col2=bpy.data.collections.new(n+'_t');col2.objects.link(b);col2.objects.link(c);col2.objects.link(t);cols[-1]+=(col2,)
def inst(col,x,y,r,s=1):
    o=bpy.data.objects.new('i',None);o.instance_type='COLLECTION';o.instance_collection=col;o.location=(x,y,0);o.rotation_euler=(0,0,r);o.scale=(s,s,s);sc.collection.objects.link(o);return o
random.seed(11)
HX,HY=0,0
AX,AY={'A':(1.75,.1),'B':(99,99),'C':(3.4,-.6),'D':(0,0)}[shot]
if shot=='D':HX,HY=-2.6,5.2
R={'A':(-60,60,-6,120),'D':(-16,16,-1,45),'B':(-14,14,-1,40),'C':(-60,60,-40,75)}[shot]
cam={'A':((-.5,-5.6,2.25),(0.62,3.2,.80),32),'D':((-.35,-2.35,1.24),(.12,0,1.20),52),'B':((.42,-2.35,1.50),(-.10,0,1.38),55),'C':((-1.5,-10.5,8.6),(.2,2.2,0),32)}[shot]
C=Vector(cam[0]);n=0;pitch=1.02
y=R[2]
row=0
while y<R[3]:
    x=R[0]+(row%2)*pitch*.5
    while x<R[1]:
        px=x+random.uniform(-.36,.36);py=y+random.uniform(-.36,.36)
        d=math.hypot(px-HX,py-HY);dc=math.hypot(px-C.x,py-C.y)
        keep=d>(1.45 if shot=='A' else 1.05 if shot in'BD' else 1.7) and not(shot in'ABD' and (dc<2.0 or (py<(0 if shot=='D' else HY)-.2 and abs(px-(C.x+((0 if shot=='D' else HX)-C.x)*(py-C.y)/((0 if shot=='D' else HY)-C.y)))<(1.0 if shot=='A' else .95))))
        # cono de camara
        v=Vector((px,py,0))-Vector((C.x,C.y,0));f=Vector((cam[1][0]-C.x,cam[1][1]-C.y,0)).normalized()
        a=abs(math.atan2(f.x*v.y-f.y*v.x,f.x*v.x+f.y*v.y))
        from mathutils import noise as N
        keep=keep and N.noise(Vector((px*.23,py*.23,3)))>-.30 and not(shot in'ACD' and math.hypot(px-AX,py-AY)<1.35)
        if keep and (a<math.radians(42) or dc<4):
            k=random.choice([0,1,2,3,4,5,6,7,0,1,2,3,4,5,6,7,8,9]);inst(cols[k][3],px,py,random.gauss(0,.42) if random.random()<.8 else random.uniform(-1.3,1.3),random.uniform(.94,1.04));n+=1
        x+=pitch
    y+=pitch*.95;row+=1
print('figuras',n)
# protagonista: was
b,c=cols[hero][1:3];z=b['sh']-.13
hc=bpy.data.collections.new('hero');hc.objects.link(b);hc.objects.link(c)
hc.objects.link(bpy.data.objects.new('w',wrap(text('was',.17,AM,FB),c,z)))
l=text('an Italian Olympic boxer',.026,AM2,FM,.0004);hc.objects.link(bpy.data.objects.new('l',wrap(l,c,z-.105)))
inst(hc,HX,HY,0.0)
if shot!='B':   # quien llega: 'is' blanco calido, recien encendido
    ai=2;b2,c2=cols[ai][1:3];NW=emis('new',(1,.88,.70),6)
    ac=bpy.data.collections.new('arr');ac.objects.link(b2);ac.objects.link(c2);ac.objects.link(bpy.data.objects.new('n',wrap(text('is',.17,NW,FB),c2,b2['sh']-.115)))
    inst(ac,AX,AY,.06,1.06)
# suelo mojado
bpy.ops.mesh.primitive_plane_add(size=500);fl=bpy.context.object
fm=mat('floor',Base_Color=(.004,.0045,.005,1),Roughness=.10,Specular_IOR_Level=.22);nt=fm.node_tree;p=nt.nodes['Principled BSDF']
no=nt.nodes.new('ShaderNodeTexNoise');no.inputs['Scale'].default_value=350;no.inputs['Detail'].default_value=5
n2=nt.nodes.new('ShaderNodeTexNoise');n2.inputs['Scale'].default_value=2200
bu=nt.nodes.new('ShaderNodeBump');bu.inputs['Strength'].default_value=.10;bu.inputs['Distance'].default_value=.02;nt.links.new(no.outputs['Fac'],bu.inputs['Height']);nt.links.new(bu.outputs[0],p.inputs['Normal'])
mr=nt.nodes.new('ShaderNodeMapRange');mr.inputs[1].default_value=.4;mr.inputs[2].default_value=.65;mr.inputs[3].default_value=.04;mr.inputs[4].default_value=.24;nt.links.new(n2.outputs['Fac'],mr.inputs[0]);nt.links.new(mr.outputs[0],p.inputs['Roughness'])
fl.data.materials.append(fm)
# luz: contra fria lejana y alta
def area(loc,tar,e,sx,sy,col):
    l=bpy.data.lights.new('a','AREA');l.shape='RECTANGLE';l.size=sx;l.size_y=sy;l.energy=e;l.color=col;o=bpy.data.objects.new('a',l);o.location=loc;o.rotation_euler=(Vector(tar)-Vector(loc)).to_track_quat('-Z','Y').to_euler();sc.collection.objects.link(o);o.visible_camera=False;o.visible_glossy=True
if shot=='C':
    area((-6,26,17),(0,3,0),5000,40,5,(.62,.78,1));sc.collection.objects[-1].visible_glossy=True;area((14,2,12),(0,2,1),1500,3,14,(.62,.78,1))
elif shot=='A':
    area((0,30,16),(0,3,1),4500,60,2,(.62,.78,1));area((-8,-4,6),(0,2,1.3),420,1.5,4,(.7,.82,1))
else:
    area((3.2,3.2,3.6),(0,0,1.4),260,.6,2.5,(.62,.78,1));area((-3,1.6,2.6),(0,0,1.4),110,.4,2.5,(.62,.78,1));area((-2.2,-2.6,3.2),(0,0,1.4),26,1.2,1.2,(.75,.85,1))
# el ambar de la palabra: rebote en la cara y charco en el suelo
sh=cols[hero][1]['sh']
def am(loc,tar,e,sz):
    area(loc,tar,e,sz,sz*.6,(1,.30,.03));sc.collection.objects[-1].visible_glossy=False
am((0,-.42,sh-.18),(0,-.05,sh+.27),{'A':3,'B':2.6,'C':3,'D':2}[shot],.22)
am((0,-.35,sh-.1),(0,-1.1,0),{'A':14,'B':2,'C':45,'D':10}[shot],.3)
if shot!='B':
    sa=cols[2][1]['sh'];wc=(1,.84,.64)
    area((AX,AY-.45,sa-.16),(AX,AY-.05,sa+.25),{'A':13,'C':16,'D':2.8}[shot],.25,.16,wc);sc.collection.objects[-1].visible_glossy=False
    area((AX,AY+.1,5.5),(AX,AY,0),{'A':150,'C':260,'D':50}[shot],.4,.4,wc);sc.collection.objects[-1].data.spread=math.radians(24);sc.collection.objects[-1].visible_glossy=False
w=bpy.data.worlds.new('w');sc.world=w;w.use_nodes=True;w.node_tree.nodes['Background'].inputs[0].default_value=(.0012,.0016,.0022,1)
# niebla en material (respeta desenfoque y reflejos)
fd={'A':.024,'B':.05,'C':.011,'D':.05}[shot];z0={'A':7,'B':2.6,'C':20,'D':2.8}[shot];hz=[v*{'A':.20,'B':.14,'C':.10,'D':.14}[shot] for v in(.010,.0145,.020)]
for m in bpy.data.materials:
    if m.name in('was','l2','new'):continue
    nt=m.node_tree;out=next(x for x in nt.nodes if x.type=='OUTPUT_MATERIAL');src=out.inputs[0].links[0].from_socket
    cd=nt.nodes.new('ShaderNodeCameraData');a=nt.nodes.new('ShaderNodeMath');a.operation='SUBTRACT';a.inputs[1].default_value=z0;nt.links.new(cd.outputs['View Distance'],a.inputs[0])
    b2=nt.nodes.new('ShaderNodeMath');b2.operation='MAXIMUM';b2.inputs[1].default_value=0;nt.links.new(a.outputs[0],b2.inputs[0])
    e=nt.nodes.new('ShaderNodeMath');e.operation='MULTIPLY';e.inputs[1].default_value=-fd;nt.links.new(b2.outputs[0],e.inputs[0])
    x=nt.nodes.new('ShaderNodeMath');x.operation='EXPONENT';nt.links.new(e.outputs[0],x.inputs[0])
    em=nt.nodes.new('ShaderNodeEmission');em.inputs[0].default_value=(*hz,1);mx=nt.nodes.new('ShaderNodeMixShader')
    nt.links.new(x.outputs[0],mx.inputs[0]);nt.links.new(em.outputs[0],mx.inputs[1]);nt.links.new(src,mx.inputs[2]);nt.links.new(mx.outputs[0],out.inputs[0])
w.node_tree.nodes['Background'].inputs[0].default_value=(*hz,1)
ca=bpy.data.cameras.new('c');ca.lens=cam[2];ca.clip_end=1000;co=bpy.data.objects.new('c',ca);co.location=C;co.rotation_euler=(Vector(cam[1])-C).to_track_quat('-Z','Y').to_euler();sc.collection.objects.link(co);sc.camera=co
ca.dof.use_dof=True;ca.dof.focus_distance=(Vector((0,-.12,1.35 if shot!='D' else 1.2))-C).length;ca.dof.aperture_fstop={'A':2.8,'B':1.8,'C':8,'D':1.8}[shot]
sc.render.engine='CYCLES';cy=sc.cycles;cy.samples=spp;cy.use_adaptive_sampling=True;cy.adaptive_threshold=.02;cy.use_denoising=True;cy.max_bounces=5;cy.sample_clamp_indirect=4;cy.use_light_tree=True
sc.render.resolution_x=1920;sc.render.resolution_y=1080;sc.render.resolution_percentage=scale
vl=sc.view_layers[0];vl.use_pass_z=True
sc.view_settings.view_transform='Raw'
sc.render.image_settings.file_format='OPEN_EXR';sc.render.image_settings.color_depth='32'
sc.render.filepath=f'/home/claude/was/out/{shot}';bpy.ops.render.render(write_still=True)
