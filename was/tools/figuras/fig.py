import bpy,json,numpy as np,math,sys
from mathutils import Matrix,Vector
M='/home/claude/was/mh/'
V0=[];F={};g=None
for l in open(M+'base.obj'):
    if l[0:2]=='v ':V0.append([float(x) for x in l.split()[1:4]])
    elif l[0:2]=='g ':g=l.split()[1];F.setdefault(g,[])
    elif l[0:2]=='f ':F[g].append([int(x.split('/')[0])-1 for x in l.split()[1:]])
V0=np.array(V0)
def tgt(n):
    d=np.zeros_like(V0)
    for l in open(M+n+'.target'):
        if l[0]=='#' or not l.strip():continue
        p=l.split();d[int(p[0])]+=[float(x) for x in p[1:4]]
    return d
T={k:tgt(k) for k in['caucasian-male-young','caucasian-female-young','caucasian-male-old','caucasian-female-old','universal-male-young-averagemuscle-averageweight','universal-female-young-averagemuscle-averageweight','universal-male-old-averagemuscle-averageweight','universal-female-old-averagemuscle-averageweight']}
S=json.load(open(M+'default.mhskel'));W=json.load(open(M+'default_weights.mhw'))['weights']
kids={}
for b,d in S['bones'].items():kids.setdefault(d['parent'],[]).append(b)
def desc(b):
    r=[b]
    for k in kids.get(b,[]):r+=desc(k)
    return r
def wsum(b):
    w=np.zeros(len(V0))
    for k in desc(b):
        for i,x in W.get(k,[]):w[i]+=x
    return np.clip(w,0,1)
WS={b:wsum(b) for b in['upperarm01.L','upperarm01.R','lowerarm01.L','lowerarm01.R','neck01','head','spine01','clavicle.L','clavicle.R']}
from scipy.spatial import cKDTree
_b=np.unique(np.concatenate(F['body']));_h=np.unique(np.concatenate([F['helper-tights'][0]]+F['helper-tights']+F['helper-skirt']))
_d,_i=cKDTree(V0[_b]).query(V0[_h],k=6);_w=1/(_d+.01);_w/=_w.sum(1)[:,None]
for k in WS:WS[k][_h]=(WS[k][_b][_i]*_w).sum(1)
def J(V,b):return V[S['joints'][S['bones'][b]['head']]].mean(0)
def rot(V,b,ax,deg):
    c=J(V,b);R=np.array(Matrix.Rotation(math.radians(deg),3,ax))
    w=WS[b][:,None];return V*(1-w)+((V-c)@R.T+c)*w
def build(name,sex,age,arm,elbow,headx,heady,seed,coat=True):
    V=V0+T[f'caucasian-{sex}-young']*(1-age)+T[f'caucasian-{sex}-old']*age+T[f'universal-{sex}-young-averagemuscle-averageweight']*(1-age)+T[f'universal-{sex}-old-averagemuscle-averageweight']*age
    for s,sg in(('L',-1),('R',1)):
        V=rot(V,'clavicle.'+s,'Z',sg*4)
        V=rot(V,'upperarm01.'+s,'Z',sg*arm);V=rot(V,'lowerarm01.'+s,'X',-elbow);
    V=rot(V,'neck01','X',headx*.5);V=rot(V,'head','X',headx*.5);V=rot(V,'head','Y',heady)
    P=np.stack([V[:,0],-V[:,2],V[:,1]],1)*.1
    P[:,2]-=P[np.unique(np.concatenate(F['body']))][:,2].min()
    def mk(nm,faces):
        idx=np.unique(np.concatenate([np.array(f) for f in faces]));mp={int(a):i for i,a in enumerate(idx)}
        me=bpy.data.meshes.new(nm);me.from_pydata([tuple(P[i]) for i in idx],[],[[mp[i] for i in f] for f in faces]);me.update()
        o=bpy.data.objects.new(nm,me);bpy.context.collection.objects.link(o);
        for p in me.polygons:p.use_smooth=True
        return o
    body=mk(name+'_b',F['body']+F['helper-l-eye']+F['helper-r-eye'])
    m=body.modifiers.new('s','SUBSURF');m.levels=1;m.render_levels=1
    # coat
    hip=P[F['helper-skirt'][0][0]]
    sk=np.unique(np.concatenate(F['helper-skirt']));top=P[sk][:,2].max()
    tights=[f for f in F['helper-tights'] if P[f][:,2].mean()>top-.09]
    hz=J(V,'head')[1]*.1-V[np.unique(np.concatenate(F['body']))][:,1].min()*.1
    tights=[f for f in tights if P[f][:,2].max()<hz-.01]
    ax=P[sk].mean(0);k=1-.20*np.clip((top-P[sk][:,2])/top,0,1);P[sk,0]*=k
    F2=P
    c=mk(name+'_c',tights+F['helper-skirt'])
    bpy.context.view_layer.objects.active=c
    m=c.modifiers.new('w','WELD');m.merge_threshold=.004
    m=c.modifiers.new('s','SUBSURF');m.levels=1;m.render_levels=1
    m=c.modifiers.new('d','DISPLACE');m.strength=.018;m.mid_level=0
    t=bpy.data.textures.new(name,'CLOUDS');t.noise_scale=.18;m2=c.modifiers.new('n','DISPLACE');m2.texture=t;m2.strength=.03;m2.texture_coords='LOCAL'
    for md in list(c.modifiers):bpy.ops.object.modifier_apply(modifier=md.name)
    hw=abs(J(V,'upperarm01.L')[0])*.1+.015
    vg=c.vertex_groups.new(name='pin')
    sh=J(V,'upperarm01.L')[1]*.1-V[np.unique(np.concatenate(F['body']))][:,1].min()*.1
    for v in c.data.vertices:
        w=max(0,min(1,(v.co.z-(sh-.10))/.10),min(1,max(0,(abs(v.co.x)-hw)/.03)) if v.co.z>.72 else 0)
        if w>0:vg.add([v.index],w,'REPLACE')
    body.modifiers.new('col','COLLISION');body.collision.thickness_outer=.008
    cl=c.modifiers.new('cloth','CLOTH');q=cl.settings;q.quality=4;q.mass=.35;q.vertex_group_mass='pin';q.tension_stiffness=20;q.compression_stiffness=20;q.shear_stiffness=8;q.bending_stiffness=.6;q.air_damping=2;q.shrink_min=-.10
    cl.collision_settings.use_self_collision=False;cl.collision_settings.distance_min=.006
    sc=bpy.context.scene;cl.point_cache.frame_end=28
    for f in range(1,28):sc.frame_set(f)
    bpy.context.view_layer.objects.active=c;bpy.ops.object.modifier_apply(modifier='cloth')
    m=c.modifiers.new('ss','SUBSURF');m.levels=1;m.render_levels=1;bpy.ops.object.modifier_apply(modifier='ss');m=c.modifiers.new('so','SOLIDIFY');m.thickness=.006;bpy.ops.object.modifier_apply(modifier='so')
    body.modifiers.remove(body.modifiers['col'])
    sc.frame_set(1)
    # pecho
    print(name,'h',P[np.unique(np.concatenate(F['body']))][:,2].max(),'chest',sh)
    return body,c,sh
