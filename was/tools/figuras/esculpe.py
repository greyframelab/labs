# VØID_LOOM · WAS — las ocho personas (uso: python3 esculpe.py 0 1 2 … ; en la carpeta de trabajo, mh/ con la malla y los .target de MakeHuman, y per/): una persona, chubasquero translúcido con la luz dentro. Escultura: malla base MakeHuman (CC0) + tela simulada.
import sys,random
exec(open(__import__('os').path.dirname(__import__('os').path.abspath(__file__))+'/fig2.py').read().split("def person(")[0])
def esculpe(race,sex,age,wt,arm,elb,hx,hy,seed,capucha=True,name='x'):
    random.seed(seed);V=ORIG.copy()
    for a,k in[('young',1-age),('old',age)]:
        if k:
            V=V+TT(f'{race}-{sex}-{a}')*k+TT(f'universal-{sex}-{a}-averagemuscle-averageweight')*k*(1-abs(wt))
            if wt:V=V+TT(f'universal-{sex}-{a}-averagemuscle-'+('maxweight' if wt>0 else 'minweight'))*k*abs(wt)
    for s,sg in(('L',-1),('R',1)):
        V=rot(V,'clavicle.'+s,'Z',sg*4);V=rot(V,'upperarm01.'+s,'Z',sg*arm);V=rot(V,'lowerarm01.'+s,'X',-elb)
    V=rot(V,'neck01','X',hx*.5);V=rot(V,'head','X',hx*.5);V=rot(V,'head','Y',hy)
    P=np.stack([V[:,0],-V[:,2],V[:,1]],1)*.1;ib=np.unique(np.concatenate(F['body']));P[:,2]-=P[ib][:,2].min();H=P[ib][:,2].max();k=H/1.7
    jz=lambda b:J(np.stack([P[:,0],P[:,2],P[:,1]],1),b);sh=jz('upperarm01.L')[1];hz=jz('head')[1];hw=abs(jz('upperarm01.L')[0])
    def mk(nm,faces):
        idx=np.unique(np.concatenate([np.array(f) for f in faces]));mp={int(a):q for q,a in enumerate(idx)}
        me=bpy.data.meshes.new(nm);me.from_pydata([tuple(P[q]) for q in idx],[],[[mp[q] for q in f] for f in faces]);me.update();o=bpy.data.objects.new(nm,me);bpy.context.collection.objects.link(o);me.polygons.foreach_set('use_smooth',[True]*len(me.polygons));return o
    def mod(o,t,**kw):
        m=o.modifiers.new(t,t)
        for a,v in kw.items():setattr(m,a,v)
        return m
    def noise(o,sc,st):
        t=bpy.data.textures.new(name+str(sc),'CLOUDS');t.noise_scale=sc;m=mod(o,'DISPLACE',strength=st);m.texture=t;m.texture_coords='LOCAL'
    body=mk(name+'_b',F['body']+F['helper-l-eye']+F['helper-r-eye']);mod(body,'SUBSURF',levels=1,render_levels=2)
    # mono ajustado negro debajo
    sk=np.unique(np.concatenate(F['helper-skirt']));top=P[sk][:,2].max()
    under=mk(name+'_u',[f for f in F['helper-tights'] if P[f][:,2].max()<hz-.03]);mod(under,'SUBSURF',levels=1,render_levels=2);mod(under,'DISPLACE',strength=.004,mid_level=0)
    # abrigo muy holgado
    t2=(top-P[sk][:,2])/top;P[sk,0]*=1-.12*np.clip(t2,0,1)
    fs=[f for f in F['helper-skirt'] if P[f][:,2].mean()>.50*k];ti=[f for f in F['helper-tights'] if (P[f][:,2].mean()>top-.09 and P[f][:,2].max()<hz-.005) or (ARM[f].min()>.5 and P[f][:,2].mean()>.5*k)]
    c=mk(name+'_c',ti+fs);mod(c,'WELD',merge_threshold=.004);mod(c,'SUBSURF',levels=2,render_levels=2);mod(c,'DISPLACE',strength=.050*k,mid_level=0);noise(c,.22,.05);noise(c,.06,.020);apply(c)
    vg=c.vertex_groups.new(name='pin')
    for v in c.data.vertices:
        z=v.co.z;w=1 if z>sh+.055*k else 0
        if w:vg.add([v.index],w,'REPLACE')
    for q in(body,under):q.modifiers.new('col','COLLISION');q.collision.thickness_outer=.006;q.collision.cloth_friction=12
    cl=mod(c,'CLOTH');q=cl.settings;q.quality=6;q.mass=.22;q.vertex_group_mass='pin';q.tension_stiffness=22;q.compression_stiffness=14;q.shear_stiffness=7;q.bending_stiffness=.05;q.air_damping=1.5;q.shrink_min=-.24
    cl.collision_settings.use_self_collision=False;cl.collision_settings.distance_min=.006;s=bpy.context.scene;cl.point_cache.frame_end=46
    for f in range(1,47):s.frame_set(f)
    mod(c,'SMOOTH',iterations=2,factor=.4);mod(c,'SUBSURF',levels=1,render_levels=1);apply(c)
    for q in(body,under):q.modifiers.remove(q.modifiers['col'])
    s.frame_set(1)
    ih=np.unique(np.concatenate([f for f in F['body'] if P[f][:,2].min()>hz]));th=P[ih][:,2].max();cy=(P[ih][:,1].min()+P[ih][:,1].max())/2;hh=th-hz
    if capucha:
        def dentro(f):
            m=P[f].mean(0);u=(m[2]-hz)/hh;fr=(cy-m[1])/(hh*.5)
            return (fr<.42 or u>.93) and m[2]>sh+.03*k and abs(ARM[f].max())<.05
        hd=mk(name+'_h',[f for f in F['body'] if dentro(f)])
        for v in hd.data.vertices:
            u=max(0,min(1,(v.co.z-hz)/hh));e=1.26+.20*u;v.co.x*=e*1.04;v.co.y=cy+(v.co.y-cy)*(e+.06)+(-.055*u);v.co.z=hz+(v.co.z-hz)*(1.10 if v.co.z>hz else 1)
        mod(hd,'SMOOTH',iterations=30,factor=.6);mod(hd,'SUBSURF',levels=2,render_levels=2);mod(hd,'DISPLACE',strength=.020,mid_level=0);noise(hd,.09,.022);noise(hd,.035,.007);apply(hd)
    print(name,'sh',sh,'hz',hz,'H',H,'cy',cy,'hw',hw,len(c.data.vertices),flush=True)
    return dict(sh=float(sh),hz=float(hz),H=float(H),cy=float(cy),hw=float(hw),k=float(k))
GENTE=[('african','female',.12,-.1,36,8,-7,16,3,24),('caucasian','male',.95,-.35,38,14,14,-14,11,-20),('asian','female',.0,-.5,37,6,4,-20,5,-24),('african','male',.35,.45,33,10,-4,12,8,20),
('caucasian','female',.85,.55,34,16,10,18,21,16),('asian','male',.9,-.6,38,12,18,8,14,26),('african','female',.9,-.3,37,20,-10,-10,31,-18),('caucasian','male',.05,.0,38,4,20,-22,17,-26)]
if __name__=='__main__':
    import json,time
    for i in map(int,sys.argv[1:]):
        t=time.time();bpy.ops.wm.read_factory_settings(use_empty=True);g=GENTE[i];m=esculpe(*g[:9]);m['giro']=g[9];json.dump(m,open(f'per/{i}.json','w'))
        bpy.ops.wm.save_as_mainfile(filepath=__import__('os').path.abspath(f'per/{i}.blend'));print('t',i,time.time()-t,flush=True)
