# render de una persona con sus tres luces: contraluz, «is» y «was». Uso: ilumina.py persona ancho muestras carpeta_absoluta
import bpy,sys,math,json,subprocess
from mathutils import Vector,Matrix
I,W,spp,OUTD=sys.argv[1],int(sys.argv[2]),int(sys.argv[3]),sys.argv[4]
bpy.ops.wm.open_mainfile(filepath=__import__('os').path.abspath(f'per/{I}.blend'));sc=bpy.context.scene;M=json.load(open(f'per/{I}.json'));giro=M['giro']
def nm(n):
    m=bpy.data.materials.new(n);m.use_nodes=True;nt=m.node_tree;nt.nodes.clear();o=nt.nodes.new('ShaderNodeOutputMaterial');return m,nt,o
def pr(nt,**k):
    p=nt.nodes.new('ShaderNodeBsdfPrincipled')
    for a,v in k.items():p.inputs[a.replace('_',' ')].default_value=v
    return p
piel,nt,o=nm('piel');p=pr(nt,Base_Color=(.020,.017,.017,1),Roughness=.34,Coat_Weight=.35,Coat_Roughness=.18,Subsurface_Weight=.05);nt.links.new(p.outputs[0],o.inputs[0])
mono,nt,o=nm('mono');p=pr(nt,Base_Color=(.006,.006,.007,1),Roughness=.85,Specular_IOR_Level=.15);nt.links.new(p.outputs[0],o.inputs[0])
# plástico translúcido: deja pasar, difunde y brilla; más opaco de canto
pl,nt,o=nm('plastico');tr=nt.nodes.new('ShaderNodeBsdfTransparent');tr.inputs[0].default_value=(.86,.89,.93,1);tl=nt.nodes.new('ShaderNodeBsdfTranslucent');tl.inputs[0].default_value=(.80,.84,.90,1);df=nt.nodes.new('ShaderNodeBsdfDiffuse');df.inputs[0].default_value=(.30,.33,.38,1)
gl=nt.nodes.new('ShaderNodeBsdfGlossy');gl.inputs['Roughness'].default_value=.09;lw=nt.nodes.new('ShaderNodeLayerWeight');lw.inputs[0].default_value=.45
a=nt.nodes.new('ShaderNodeMixShader');a.inputs[0].default_value=.12;nt.links.new(tl.outputs[0],a.inputs[1]);nt.links.new(df.outputs[0],a.inputs[2])
r=nt.nodes.new('ShaderNodeMapRange');r.inputs[3].default_value=.36;r.inputs[4].default_value=.86;nt.links.new(lw.outputs['Facing'],r.inputs[0])
b=nt.nodes.new('ShaderNodeMixShader');nt.links.new(r.outputs[0],b.inputs[0]);nt.links.new(tr.outputs[0],b.inputs[1]);nt.links.new(a.outputs[0],b.inputs[2])
fr=nt.nodes.new('ShaderNodeFresnel');fr.inputs[0].default_value=1.42;c=nt.nodes.new('ShaderNodeMixShader');nt.links.new(fr.outputs[0],c.inputs[0]);nt.links.new(b.outputs[0],c.inputs[1]);nt.links.new(gl.outputs[0],c.inputs[2]);nt.links.new(c.outputs[0],o.inputs[0])
# detalle fino: pliegues de film arrugado en el plástico, punto técnico en la malla de debajo
def relieve(nt,capas):
    tc=nt.nodes.new('ShaderNodeTexCoord');prev=None
    for tipo,esc,fuerza,dist in capas:
        if tipo=='vor':
            t=nt.nodes.new('ShaderNodeTexVoronoi');t.feature='F1';t.inputs['Scale'].default_value=esc;n=nt.nodes.new('ShaderNodeTexNoise');n.inputs['Scale'].default_value=esc*.35;n.inputs['Detail'].default_value=3;nt.links.new(tc.outputs['Object'],n.inputs['Vector'])
            mx=nt.nodes.new('ShaderNodeVectorMath');mx.operation='MULTIPLY_ADD';mx.inputs[1].default_value=(.09,.09,.09);nt.links.new(n.outputs['Color'],mx.inputs[0]);nt.links.new(tc.outputs['Object'],mx.inputs[2]);nt.links.new(mx.outputs[0],t.inputs['Vector']);sal=t.outputs['Distance']
        elif tipo=='ruido':
            t=nt.nodes.new('ShaderNodeTexNoise');t.inputs['Scale'].default_value=esc;t.inputs['Detail'].default_value=5;t.inputs['Roughness'].default_value=.6;nt.links.new(tc.outputs['Object'],t.inputs['Vector']);sal=t.outputs[0]
        else:
            t=nt.nodes.new('ShaderNodeTexWave');t.bands_direction='Z';t.inputs['Scale'].default_value=esc;t.inputs['Distortion'].default_value=.4;nt.links.new(tc.outputs['Object'],t.inputs['Vector']);sal=t.outputs['Fac']
        b=nt.nodes.new('ShaderNodeBump');b.inputs['Strength'].default_value=fuerza;b.inputs['Distance'].default_value=dist;nt.links.new(sal,b.inputs['Height'])
        if prev:nt.links.new(prev.outputs[0],b.inputs['Normal'])
        prev=b
    for n in nt.nodes:
        if n.type in('BSDF_GLOSSY','BSDF_TRANSLUCENT','BSDF_DIFFUSE','BSDF_PRINCIPLED','FRESNEL'):nt.links.new(prev.outputs[0],n.inputs['Normal'])
relieve(pl.node_tree,[('vor',16,.55,.012),('vor',44,.35,.004),('ruido',160,.18,.0012)])
relieve(mono.node_tree,[('onda',95,.7,.0016)]);relieve(piel.node_tree,[('ruido',220,.25,.0008)])
raiz=bpy.data.objects.new('raiz',None);sc.collection.objects.link(raiz)
for n,m in(('x_b',piel),('x_u',mono),('x_c',pl),('x_h',pl)):
    q=bpy.data.objects.get(n)
    if q:q.data.materials.clear();q.data.materials.append(m);q.parent=raiz
z=M['sh']-.13
# tres luces en un solo render, una por canal: R contraluz · G «is» · B «was». Las letras son luz aditiva: no se tapan entre sí
import subprocess
from mathutils.bvhtree import BVHTree
u=bpy.data.objects['x_u'];dg=bpy.context.evaluated_depsgraph_get();bv=BVHTree.FromObject(u,dg);sg=1 if giro>0 else -1
FN=bpy.data.fonts.load(subprocess.check_output(['fc-match','-f','%{file}','Inter:semibold']).decode())
for w_,col,tam in(('is',(0,1,0,1),.165),('was',(0,0,1,1),.118)):
    em,nt,o=nm('luz_'+w_);e=nt.nodes.new('ShaderNodeEmission');e.inputs[0].default_value=col;e.inputs[1].default_value=85 if w_=='is' else 95;tt=nt.nodes.new('ShaderNodeBsdfTransparent');ad=nt.nodes.new('ShaderNodeAddShader');nt.links.new(e.outputs[0],ad.inputs[0]);nt.links.new(tt.outputs[0],ad.inputs[1]);nt.links.new(ad.outputs[0],o.inputs[0])
    cu=bpy.data.curves.new('t','FONT');cu.body=w_;cu.size=tam;cu.align_x='CENTER';cu.align_y='CENTER';cu.extrude=.002;cu.font=FN;cu.materials.append(em)
    t=bpy.data.objects.new('t_'+w_,cu);sc.collection.objects.link(t);x0=-.02*sg;rz=-math.radians(giro)*.55
    h=min((bv.ray_cast(Vector((x0+x*math.cos(rz),-1,z)),Vector((0,1,0)))[0] or Vector((0,-.1,0))).y-x*math.sin(rz) for x in(-.10,-.06,-.03,0,.03,.06,.10));t.location=(x0,h-.010,z);t.rotation_euler=(math.pi/2,0,rz);t.parent=raiz
raiz.rotation_euler=(0,0,math.radians(giro))
def area(loc,tar,e,sx,sy,col):
    l=bpy.data.lights.new('a','AREA');l.shape='RECTANGLE';l.size=sx;l.size_y=sy;l.energy=e;l.color=col;q=bpy.data.objects.new('a',l);q.location=loc;q.rotation_euler=(Vector(tar)-Vector(loc)).to_track_quat('-Z','Y').to_euler();sc.collection.objects.link(q);q.visible_camera=False
if 1:
    area((-1.7,1.5,2.3),(0,0,1.25),120,.22,2.4,(.83,0,0));area((1.9,1.1,1.7),(0,0,1.25),60,.16,2.2,(.83,0,0));area((.2,-1.6,3.4),(0,0,1.4),12,.9,.5,(.88,0,0))
w=bpy.data.worlds.new('w');sc.world=w;w.use_nodes=True;w.node_tree.nodes['Background'].inputs[0].default_value=(0,0,0,1)
ca=bpy.data.cameras.new('c');ca.lens=70;co=bpy.data.objects.new('c',ca);co.location=(0,-3.05,1.22);co.rotation_euler=(Vector((0,0,1.27))-co.location).to_track_quat('-Z','Y').to_euler();sc.collection.objects.link(co);sc.camera=co
sc.render.engine='CYCLES';cy=sc.cycles;cy.samples=spp;cy.use_adaptive_sampling=True;cy.adaptive_threshold=.015;cy.use_denoising=True;cy.max_bounces=12;cy.transparent_max_bounces=16;cy.transmission_bounces=8;cy.diffuse_bounces=5;cy.sample_clamp_indirect=6;cy.caustics_reflective=False
if len(sys.argv)>5:
    x0,x1,y0,y1=map(float,sys.argv[5].split(','));sc.render.use_border=True;sc.render.use_crop_to_border=True;sc.render.border_min_x,sc.render.border_max_x,sc.render.border_min_y,sc.render.border_max_y=x0,x1,y0,y1
sc.render.film_transparent=True;sc.render.resolution_x=W;sc.render.resolution_y=int(W*1.5);sc.render.resolution_percentage=100;sc.view_settings.view_transform='Raw'
sc.render.image_settings.file_format='OPEN_EXR';sc.render.image_settings.color_mode='RGBA';sc.render.image_settings.color_depth='16';sc.render.filepath=f'{OUTD}/{I}.exr';bpy.ops.render.render(write_still=True)
