src=open(__import__('os').path.dirname(__import__('os').path.abspath(__file__))+'/fig.py').read()
i=src.index('T={k');j=src.index("S=json.load")
src=src[:i]+"_T={}\ndef TT(k):\n    if k not in _T:_T[k]=tgt(k)\n    return _T[k]\n"+src[j:src.index('def build')]
src=src.replace("F['helper-tights']+F['helper-skirt']))","F['helper-tights']+F['helper-skirt']+F['helper-hair']))")
exec(src)
import random
ORIG=V0
for b in('upperleg01.L','upperleg01.R'):
    w=wsum(b);w[_h]=(w[_b][_i]*_w).sum(1);WS[b]=w
ARM=WS['upperarm01.L']+WS['upperarm01.R']
def apply(o):
    bpy.context.view_layer.objects.active=o
    for m in list(o.modifiers):bpy.ops.object.modifier_apply(modifier=m.name)
def person(name,race,sex,age,wt,arm,elb,hx,hy,hem,hair,seed):
    # age: 'child' | 0..1 (joven-mayor)
    V=ORIG.copy()
    ag=[('child',1)] if age=='child' else ([('child',.45),('young',.55)] if age=='teen' else [('young',1-age),('old',age)])
    for a,k in ag:
        if k:
            V=V+TT(f'{race}-{sex}-{a}')*k
            V=V+TT(f'universal-{sex}-{a}-averagemuscle-averageweight')*k*(1-abs(wt))
            if wt:V=V+TT(f'universal-{sex}-{a}-averagemuscle-'+('maxweight' if wt>0 else 'minweight'))*k*abs(wt)
    for s,sg in(('L',-1),('R',1)):
        V=rot(V,'clavicle.'+s,'Z',sg*4);V=rot(V,'upperarm01.'+s,'Z',sg*arm);V=rot(V,'lowerarm01.'+s,'X',-elb-(8 if s=='L' and seed%3==0 else 0))
    V=rot(V,'neck01','X',hx*.5);V=rot(V,'head','X',hx*.5);V=rot(V,'head','Y',hy)
    for sd,sg in(('L',-1),('R',1)):V=rot(V,'upperleg01.'+sd,'Z',sg*4.5)
    P=np.stack([V[:,0],-V[:,2],V[:,1]],1)*.1
    ib=np.unique(np.concatenate(F['body']));P[:,2]-=P[ib][:,2].min();H=P[ib][:,2].max();k=H/1.7
    jz=lambda b:J(np.stack([P[:,0],P[:,2],P[:,1]],1),b)
    sh=jz('upperarm01.L')[1];hz=jz('head')[1];hw=abs(jz('upperarm01.L')[0])+.015
    def mk(nm,faces):
        idx=np.unique(np.concatenate([np.array(f) for f in faces]));mp={int(a):q for q,a in enumerate(idx)}
        me=bpy.data.meshes.new(nm);me.from_pydata([tuple(P[q]) for q in idx],[],[[mp[q] for q in f] for f in faces]);me.update()
        o=bpy.data.objects.new(nm,me);bpy.context.collection.objects.link(o)
        me.polygons.foreach_set('use_smooth',[True]*len(me.polygons));return o
    def mod(o,t,**kw):
        m=o.modifiers.new(t,t)
        for a,v in kw.items():setattr(m,a,v)
        return m
    def noise(o,sc,st,seedt=''):
        t=bpy.data.textures.new(name+str(sc)+seedt,'CLOUDS');t.noise_scale=sc;m=mod(o,'DISPLACE',strength=st);m.texture=t;m.texture_coords='LOCAL'
    body=mk(name+'_b',F['body']+F['helper-l-eye']+F['helper-r-eye']);mod(body,'SUBSURF',levels=1,render_levels=1)
    parts=[]
    sk=np.unique(np.concatenate(F['helper-skirt']));top=P[sk][:,2].max()
    # pantalon
    leg=mk(name+'_l',[f for f in F['helper-tights'] if P[f][:,2].mean()<top+.02 and P[f][:,2].min()>.05*k and ARM[f].max()<.05])
    mod(leg,'WELD',merge_threshold=.003);mod(leg,'SUBSURF',levels=2,render_levels=2);mod(leg,'DISPLACE',strength=.016*k,mid_level=0);noise(leg,.07,.022);apply(leg);parts.append(leg)
    # zapato
    sho=mk(name+'_s',[f for f in F['body'] if P[f][:,2].mean()<.085*k]);mod(sho,'SOLIDIFY',thickness=.02);mod(sho,'REMESH',mode='VOXEL',voxel_size=.009);mod(sho,'SMOOTH',iterations=14,factor=.6);mod(sho,'DISPLACE',strength=.009,mid_level=0);apply(sho);sho.data.polygons.foreach_set('use_smooth',[True]*len(sho.data.polygons));parts.append(sho)
    # abrigo / chaqueta / falda hasta 'hem'
    t2=(top-P[sk][:,2])/top;P[sk,0]*=1-.20*np.clip(t2,0,1)
    fs=[f for f in F['helper-skirt'] if P[f][:,2].mean()>hem*k]
    ti=[f for f in F['helper-tights'] if P[f][:,2].mean()>top-.09 and P[f][:,2].max()<hz-.01 or (abs(P[f][:,0]).mean()>hw-.02 and P[f][:,2].mean()>.55*k)]
    c=mk(name+'_c',ti+fs);mod(c,'WELD',merge_threshold=.004);mod(c,'SUBSURF',levels=1,render_levels=1);mod(c,'DISPLACE',strength=.022,mid_level=0);noise(c,.18,.035);noise(c,.07,.012,'b');apply(c)
    vg=c.vertex_groups.new(name='pin')
    for v in c.data.vertices:
        w=max(0,min(1,(v.co.z-(sh-.10*k))/.10),min(1,max(0,(abs(v.co.x)-hw)/.03)) if v.co.z>.42*H else 0)
        if w>0:vg.add([v.index],w,'REPLACE')
    body.modifiers.new('col','COLLISION');body.collision.thickness_outer=.014
    cl=mod(c,'CLOTH');q=cl.settings;q.quality=4;q.mass=.35;q.vertex_group_mass='pin';q.tension_stiffness=20;q.compression_stiffness=20;q.shear_stiffness=8;q.bending_stiffness=.25;q.air_damping=2;q.shrink_min=-.12
    cl.collision_settings.use_self_collision=False;cl.collision_settings.distance_min=.006
    s=bpy.context.scene;cl.point_cache.frame_end=34
    for f in range(1,35):s.frame_set(f)
    mod(c,'SUBSURF',levels=1,render_levels=1);mod(c,'SOLIDIFY',thickness=.007);apply(c);body.modifiers.remove(body.modifiers['col']);s.frame_set(1);parts.append(c)
    # pelo
    ih=np.unique(np.concatenate([f for f in F['body'] if P[f][:,2].min()>hz]));top_h=P[ih][:,2].max();xm=abs(P[ih][:,0]).max();cy=(P[ih][:,1].min()+P[ih][:,1].max())/2;hh=top_h-hz
    if hair!='bald':
        def scalp(f):
            m=P[f].mean(0);u=(m[2]-hz)/hh;fr=(cy-m[1])/(hh*.5)  # fr>0 cara
            if abs(m[0])>.86*xm and u<.75:return False
            if abs(m[0])<.55*xm and fr>-.45 and u<.60:return False
            return u>.18+max(0,fr+.25)*.85 and u>(.62 if fr>.25 else .1)
        fa=[f for f in F['body'] if P[f][:,2].min()>hz-.01 and scalp(f)]
        th={'crop':.010,'short':.022,'afro':.055,'bun':.013,'bob':.014,'long':.014}[hair]*(k**.5)
        o=mk(name+'_h',fa);mod(o,'SUBSURF',levels=2,render_levels=2);mod(o,'SMOOTH',iterations=4,factor=.5);apply(o)
        # el pelo nace a ras de piel en el borde y gana cuerpo hacia dentro: sin reborde de casco
        import bmesh;bm=bmesh.new();bm.from_mesh(o.data);bd=[v.co.copy() for v in bm.verts if v.is_boundary];bm.free()
        from mathutils.kdtree import KDTree
        kd=KDTree(len(bd));[kd.insert(q,ii) for ii,q in enumerate(bd)];kd.balance();vg=o.vertex_groups.new(name='g')
        an={'crop':.030,'short':.034,'afro':.050,'bun':.030,'bob':.022,'long':.022}[hair]
        for v in o.data.vertices:
            w=min(1,kd.find(v.co)[2]/an);vg.add([v.index],(w*(2-w))**.8,'REPLACE')
        mod(o,'DISPLACE',strength=th+.003,mid_level=.0,vertex_group='g')
        for sc_,am in((.030,.55),(.011,.40)):
            tx=bpy.data.textures.new(name+'p'+str(sc_),'CLOUDS');tx.noise_scale=sc_;m=mod(o,'DISPLACE',strength=(.011 if hair!='afro' else .022)*am*2,mid_level=.5,vertex_group='g');m.texture=tx;m.texture_coords='LOCAL'
        mod(o,'SOLIDIFY',thickness=.018,offset=-1);apply(o);parts.append(o)
        if hair in('bob','long'):
            lim=hz-(.02 if hair=='bob' else .17)*k
            o=mk(name+'_h2',[f for f in F['helper-hair'] if P[f][:,2].mean()>lim and not(P[f][:,1].mean()<cy-.012*k and abs(P[f][:,0]).mean()<.80*xm and P[f][:,2].mean()<hz+.80*hh) and not P[f][:,1].mean()<cy-.045*k])
            mod(o,'SUBSURF',levels=2,render_levels=2);noise(o,.022,.016);mod(o,'SOLIDIFY',thickness=.012);apply(o);parts.append(o)
        if hair=='bun':
            bpy.ops.mesh.primitive_uv_sphere_add(radius=.042,location=(0,cy+hh*.42,hz+hh*.78));o=bpy.context.object;noise(o,.02,.008);apply(o);bpy.ops.object.shade_smooth();parts.append(o)
    bpy.ops.object.select_all(action='DESELECT')
    for o in parts:o.select_set(True)
    bpy.context.view_layer.objects.active=c;bpy.ops.object.join();c.name=name+'_c'
    body['sh']=float(sh);body['H']=float(H);print(name,round(H,2),len(c.data.vertices),flush=True);return body,c
L=[('p0','caucasian','male',.95,.3,36,-3,4,-8,.42,'crop',1),('p1','african','female',.1,0,37,-4,-4,12,.12,'afro',2),
('p2','asian','female',.35,-.3,38,-4,0,-6,.40,'bob',3),('p3','caucasian','female',.9,.5,34,-4,3,8,.50,'bun',4),
('p4','african','male',.3,.3,35,-3,-3,0,.70,'crop',5),('p5','asian','male',.5,0,37,-4,-2,-14,.72,'short',6),
('p6','caucasian','female',.05,-.2,38,-4,-6,4,.74,'long',7),('p7','caucasian','male',.35,0,37,-3,-3,10,.16,'short',8),
('p8','african','female','child',0,36,-3,-10,0,.40,'afro',9),('p9','asian','male','teen',-.2,37,-4,-2,14,.72,'short',10)]
