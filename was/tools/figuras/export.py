import bpy,numpy as np,math,random,struct,sys,json
from mathutils import Vector
from mathutils.bvhtree import BVHTree
from mathutils.kdtree import KDTree
part=int(sys.argv[1])
bpy.ops.wm.open_mainfile(filepath='/home/claude/was/figs2.blend')
sc=bpy.context.scene;random.seed(1)
def hemi(n):
    while 1:
        v=Vector((random.gauss(0,1),random.gauss(0,1),random.gauss(0,1)))
        if v.length>1e-3:break
    v.normalize();return v if v.dot(n)>0 else -v
import os;os.makedirs('/home/claude/was/geo',exist_ok=True)
for i in range(10):
    if i%2!=part:continue
    b=bpy.data.objects[f'p{i}_b'];c=bpy.data.objects[f'p{i}_c'];sh,H=b['sh'],b['H']
    for o in(b,c):o.location=(0,0,0)
    # cuello: base de la cabeza (altura) para el giro
    dg=bpy.context.evaluated_depsgraph_get()
    me=bpy.data.meshes.new_from_object(b.evaluated_get(dg));o=bpy.data.objects.new('t',me);sc.collection.objects.link(o)
    c2=c.copy();c2.data=c.data.copy();sc.collection.objects.link(c2);bpy.context.view_layer.objects.active=c2
    m=c2.modifiers.new('r','REMESH');m.mode='VOXEL';m.voxel_size=.0042;bpy.ops.object.modifier_apply(modifier='r');m=c2.modifiers.new('s','SMOOTH');m.factor=.5;m.iterations=4;bpy.ops.object.modifier_apply(modifier='s')
    bpy.ops.object.select_all(action='DESELECT');o.select_set(True);c2.select_set(True);bpy.context.view_layer.objects.active=c2;bpy.ops.object.join();o=c2;me=o.data
    me.update();n=len(me.vertices)
    V=[v.co.copy() for v in me.vertices];N=[v.normal.copy() for v in me.vertices];bv=BVHTree.FromPolygons(V,[p.vertices[:] for p in me.polygons])
    vis=np.zeros(n,bool)
    for k in range(n):
        q=V[k]+N[k]*.0015
        for _ in range(9):
            if bv.ray_cast(q,hemi(N[k]),1.2)[0] is None:vis[k]=True;break
    # quita lo que nunca se ve
    import bmesh;bm=bmesh.new();bm.from_mesh(me);bm.verts.ensure_lookup_table()
    dele=[f for f in bm.faces if not any(vis[v.index] for v in f.verts)];bmesh.ops.delete(bm,geom=dele,context='FACES');bmesh.ops.triangulate(bm,faces=bm.faces);bm.to_mesh(me);bm.free();me.update()
    hv=[v.co.copy() for v in me.vertices];hn=[v.normal.copy() for v in me.vertices];kd=KDTree(len(hv))
    for k,v in enumerate(hv):kd.insert(v,k)
    kd.balance();T0=len(me.polygons)
    neck=sh+.055*H/1.7;top=max(v.z for v in hv);hc=[v for v in hv if v.z>neck+.07];nx=sum(v.x for v in hc)/len(hc);ny=sum(v.y for v in hc)/len(hc)+.02
    out=b'';meta={'i':i,'H':H,'sh':sh,'nx':nx,'ny':ny,'neck':neck,'top':top,'lods':[]}
    for lod,tri in enumerate((36000,4200,1000)):
        d=o.copy();d.data=me.copy();sc.collection.objects.link(d);nT=T0
        if lod==2: # de lejos: fuera las islas pequeñas y soldado, para que al simplificar no salgan jirones
            bm=bmesh.new();bm.from_mesh(d.data);bmesh.ops.remove_doubles(bm,verts=bm.verts,dist=.004);bm.verts.ensure_lookup_table();vi=set();isl=[]
            for v in bm.verts:
                if v in vi:continue
                p=[v];c=[];vi.add(v)
                while p:
                    x=p.pop();c.append(x)
                    for e in x.link_edges:
                        y=e.other_vert(x)
                        if y not in vi:vi.add(y);p.append(y)
                isl.append(c)
            bmesh.ops.delete(bm,geom=[v for c in isl if len(c)<.012*len(bm.verts) for v in c],context='VERTS')
            for _ in range(2):bmesh.ops.smooth_vert(bm,verts=bm.verts,factor=.5,use_axis_x=True,use_axis_y=True,use_axis_z=True)
            bm.to_mesh(d.data);bm.free();d.data.update();nT=len(d.data.polygons)
        m=d.modifiers.new('d','DECIMATE');m.ratio=min(1,tri/nT)
        bpy.context.view_layer.update();md=bpy.data.meshes.new_from_object(d.evaluated_get(bpy.context.evaluated_depsgraph_get()));bpy.data.objects.remove(d)
        P=np.array([v.co[:] for v in md.vertices]);I=np.array([p.vertices[:] for p in md.polygons]).reshape(-1)
        NN=np.zeros_like(P);AO=np.zeros(len(P))
        for k,v in enumerate(md.vertices):
            s=Vector((0,0,0));vn=v.normal
            for co,ix,di in kd.find_n(v.co,3 if lod==0 else 12):
                if hn[ix].dot(vn)>.1:s+=hn[ix]
            nn=(s if s.length>1e-4 else vn.copy()).normalized();NN[k]=nn
            a=0;q=v.co+vn*.004;R=36 if lod<2 else 20
            for _ in range(R):
                h=bv.ray_cast(q,(hemi(nn)+nn).normalized(),.9);a+=1 if h[0] is None else min(1,h[3]/.9)**.6*.6
            AO[k]=a/R*(.55+.45*min(1,v.co.z/.5))
        z=P[:,2];mask=np.clip((z-neck)/.05,0,1);mask=mask*mask*(3-2*mask);far=np.hypot(P[:,0]-nx,P[:,1]-ny)
        mask*=np.clip((.24-far)/.05,0,1)
        assert len(P)<65536
        pos=np.clip(P/np.array([1.,1.,2.])*32767,-32767,32767).astype('<i2');nor=np.round(NN*127).astype('i1')
        out+=np.concatenate([pos.tobytes()and np.frombuffer(pos.tobytes(),'u1').reshape(-1,6),nor.view('u1'),np.round(AO*255).astype('u1')[:,None],np.round(mask*255).astype('u1')[:,None],np.zeros((len(P),1),'u1')],1).tobytes()+I.astype('<u2').tobytes()
        meta['lods'].append([len(P),len(I)])
    if len(out)%2:out+=b'\0'
    open(f'/home/claude/was/geo/{i}.bin','wb').write(out);json.dump(meta,open(f'/home/claude/was/geo/{i}.json','w'));print(i,T0,meta['lods'],len(out),flush=True)
    bpy.data.objects.remove(o)
