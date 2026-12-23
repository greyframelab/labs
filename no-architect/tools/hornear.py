# hornear.py edificio.ifc salida  -> paquete para el motor. Vale para cualquier IFC.
import sys,json,struct,collections,multiprocessing,numpy as np,trimesh,manifold3d as m3,fast_simplification as fs,ifcopenshell,ifcopenshell.geom
from gen import Az
MAT=dict(IfcWindow=1,IfcDoor=1,IfcPlate=1,IfcMember=2,IfcRailing=2,IfcCurtainWall=2,IfcStairFlight=3,IfcStair=3,IfcCable=2,IfcReinforcingBar=2,IfcTendon=2)
SKIP={'IfcOpeningElement','IfcSpace','IfcSite','IfcDistributionPort','IfcAnnotation','IfcGrid','IfcFurnishingElement','IfcFurniture','IfcFlowTerminal','IfcSpatialZone','IfcVirtualElement','IfcGeographicElement','IfcEarthworksFill','IfcEarthworksCut'}
NM=lambda t:{'WallStandardCase':'wall','StairFlight':'stair','RampFlight':'ramp','Member':'beam','BuildingElementProxy':'part','CurtainWall':'glass'}.get(t[3:],t[3:].lower())
def solido(ms):
    for rep in (0,1):
        try:
            if rep: ms=ms.copy();trimesh.repair.fill_holes(ms);trimesh.repair.fix_normals(ms)
            M=m3.Manifold(m3.Mesh(np.asarray(ms.vertices,np.float32),np.asarray(ms.faces,np.uint32)))
            if not M.is_empty() and M.status()==m3.Error.NoError: return M
        except Exception: pass
    return None
def hornear(ifc,out,nx=9,ny=5,nz=2,solo=None,lim=80000):
    m=ifcopenshell.open(ifc);s=ifcopenshell.geom.settings();s.set('use-world-coords',True);it=ifcopenshell.geom.iterator(s,m,multiprocessing.cpu_count());P=[];it.initialize()
    while True:
        g=it.get()
        if g.type not in SKIP and (solo is None or solo(g)):
            v=np.array(g.geometry.verts,float).reshape(-1,3)[:,[0,2,1]]*[1,1,-1];t=np.array(g.geometry.faces).reshape(-1,3)
            if len(t): P.append([g.type,v,t])
        if not it.next(): break
    a=[];w=[]
    for k,v,t in P: e=v[t[:,1]]-v[t[:,0]];e=e[np.abs(e[:,1])<.01];a+=list(np.arctan2(e[:,2],e[:,0])%(np.pi/2));w+=list(np.hypot(e[:,0],e[:,2]))
    h,b=np.histogram(a,900,weights=w);th=b[h.argmax()]+np.pi/3600;c,q=np.cos(th),np.sin(th);R=np.array([[c,0,q],[0,1,0],[-q,0,c]]);A=np.concatenate([v@R.T for _,v,_ in P]);lo,hi=np.percentile(A,.2,axis=0),np.percentile(A,99.8,axis=0)
    if hi[2]-lo[2]>hi[0]-lo[0]: R=np.array([[0,0,1],[0,1,0],[-1,0,0]])@R;A=np.concatenate([v@R.T for _,v,_ in P]);lo,hi=np.percentile(A,.2,axis=0),np.percentile(A,99.8,axis=0)
    K=60/(hi[0]-lo[0]);cen=(lo+hi)/2;P=[(k,(v@R.T-cen)*K,t) for k,v,t in P];LO,HI=(lo-cen)*K,(hi-cen)*K;print(len(P),'piezas · escala',round(K,2),'· caja',np.round(HI-LO,1))
    rnd=Az('f1')
    def cuts(l,h,n): w=np.cumsum([rnd.r(.35,1.9) for _ in range(n)]);return np.r_[l-50,l+(h-l)*(w/w[-1])[:-1],h+50]
    X=[cuts(LO[i],HI[i],n) for i,n in enumerate((nx,ny,nz))];cells={};rows=[];st=collections.Counter();tot=sum(len(t) for *_,t in P)
    for pi,(k,v,t) in enumerate(P):
        T=v[t];lo,hi=T.min((0,1)),T.max((0,1));ce=(lo+hi)/2;ms=trimesh.Trimesh(T.reshape(-1,3),np.arange(len(T)*3).reshape(-1,3),process=False);ms.merge_vertices(digits_vertex=4);ms.update_faces(ms.nondegenerate_faces())
        ob=max(24,int(len(ms.faces)*min(1,lim/tot)))
        if len(ms.faces)>1.3*ob and len(ms.faces)>200: vv,ff=fs.simplify(ms.vertices.astype(np.float32),ms.faces.astype(np.int32),target_count=max(ob,120));ms=trimesh.Trimesh(vv,ff,process=True)
        if not len(ms.faces): continue
        M=solido(ms);ok=M is not None;mt=MAT.get(k,0)
        R_=[range(max(0,np.searchsorted(x,lo[i]+1e-4)-1),min(len(x)-1,np.searchsorted(x,hi[i]-1e-4))) for i,x in enumerate(X)]
        for i in R_[0]:
            for j in R_[1]:
                for l in R_[2]:
                    bl=np.array([X[0][i],X[1][j],X[2][l]]);bh=np.array([X[0][i+1],X[1][j+1],X[2][l+1]]);wh=(lo>=bl-1e-3).all() and (hi<=bh+1e-3).all()
                    if ok:
                        q=M if wh else M^m3.Manifold.cube(tuple(bh-bl)).translate(tuple(bl))
                        if q.is_empty(): continue
                        g=q.to_mesh();V=np.asarray(g.vert_properties)[:,:3];F=np.asarray(g.tri_verts)
                    else:
                        q=ms
                        if not wh:
                            for ax in range(3):
                                for sg,o in((1,bl),(-1,bh)):
                                    if len(q.faces): n=np.zeros(3);n[ax]=sg;q=q.slice_plane(o,n)
                        V,F=np.asarray(q.vertices),np.asarray(q.faces)
                        if not len(F): continue
                    st['solido' if ok else 'abierto']+=1;Q=V[F].astype(float);N=np.cross(Q[:,1]-Q[:,0],Q[:,2]-Q[:,0]);a_=np.linalg.norm(N,axis=1);z=a_>1e-8;Q,N=Q[z],N[z]/a_[z][:,None];cap=np.zeros(len(Q))
                    if not wh and mt not in(1,2):
                        for ax in range(3):
                            for o in(bl,bh): cap[(np.abs(Q[:,:,ax]-o[ax])<2e-3).all(1)]=1
                    ci=cells.setdefault((i,j,l),len(cells));rows.append((ci,Q,ce,N,mt,cap,pi,(i,j,l)))
    cc=np.zeros((len(cells),3))
    for (i,j,l),n in cells.items(): cc[n]=[(np.clip(x[q],LO[a]-1,HI[a]+1)+np.clip(x[q+1],LO[a]-1,HI[a]+1))/2 for a,(x,q) in enumerate(zip(X,(i,j,l)))]
    D=[]
    for ci,Q,ce,N,mt,cap,pi,_ in rows:
        n=len(Q);d=np.zeros(n*3,dtype=[('p','<i2',3),('c','<i2',3),('n','i1',3),('m','u1'),('i','<u2'),('id','<u2')]);k=32767/80;d['p']=np.round(np.clip(Q.reshape(-1,3)-cc[ci],-79,79)*k);d['c']=np.round(np.clip(ce-cc[ci],-79,79)*k);d['n']=np.round(np.repeat(N,3,0)*127);d['m']=np.repeat(mt+cap*8,3);d['i']=ci;d['id']=pi;D.append(d)
    D=np.concatenate(D);u,ix=np.unique(D,return_inverse=True);ix=ix.reshape(-1);sq,fi=np.unique(ix,return_index=True);od=sq[np.argsort(fi)];rm=np.empty(len(u),int);rm[od]=np.arange(len(u));u=u[od];ix=rm[ix].astype(np.uint32);open(out+'_v.bin','wb').write(u.tobytes());open(out+'_i.bin','wb').write(ix.tobytes())
    pz=[[] for _ in cells]
    for r in rows: pz[r[0]].append([NM(P[r[6]][0]),r[6]])
    e=HI-LO;cam=[1,float(np.clip(e[1]/25,.45,1.4)),float(np.clip(e[2]/25,.6,1.3))];json.dump(dict(cc=cc.round(3).tolist(),CC=[0,0,0],pz=[p[:40] for p in pz],np=[len(p) for p in pz],cam=cam,auto=1,zoom=.72,rad=float(np.linalg.norm(e)/2+11)),open(out+'_meta.json','w'))
    print(tot,'->',len(ix)//3,'triangulos ·',len(cells),'bloques',dict(st),'camara',np.round(cam,2))
if __name__=='__main__': hornear(sys.argv[1],sys.argv[2])
