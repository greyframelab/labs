# gcc -O3 -march=native -ffast-math -fopenmp campo_sdf.c -o campo_sdf -lm && python3 empaqueta.py
# las 14 formas, de fórmula a malla compacta: posición 16 bits, normal 8, material 8, índices en diferencias, todo por planos de byte y gzip
import numpy as np,gzip,struct,os,subprocess
from skimage.measure import marching_cubes
from malla import sdf
D='../../mallas';os.makedirs(D,exist_ok=True);tot=0
for ty in range(14):
    F=sdf(ty,[-6.6,6.6]*3,.1);I=np.argwhere(F<.09);lo=I.min(0)*.1-6.6-.13;hi=I.max(0)*.1-6.6+.13;L=(hi-lo).max()
    h=.0145
    while 1:
        b=[x for i in range(3) for x in (lo[i],hi[i])];F=sdf(ty,b,h);V,T,_,_=marching_cubes(F,.32*h,spacing=(h,)*3)
        if len(T)<250000: break
        h*=max(1.04,(len(T)/240000)**.5)
    V=(V+lo).astype(np.float32);V=np.ascontiguousarray(V)
    o=np.frombuffer(subprocess.run(['./campo_sdf',str(ty),'-',f'{1.15*h:.5f}'],input=V.tobytes(),capture_output=True).stdout,np.float32).reshape(-1,4);N=o[:,1:]/(np.linalg.norm(o[:,1:],axis=1,keepdims=True)+1e-9);M=o[:,0].astype(np.uint8)
    lo2,hi2=V.min(0),V.max(0);P=np.round((V-lo2)/(hi2-lo2)*65535).astype(np.int64);dP=np.diff(P,axis=0,prepend=0)%65536
    f=T.reshape(-1).astype(np.int64);d=np.diff(f,prepend=0);z=np.where(d>=0,2*d,-2*d-1).astype(np.uint32);n8=np.round(N*127).astype(np.int8).view(np.uint8)
    pl=lambda a,nb:b''.join(((a>>(8*k))&255).astype(np.uint8).tobytes() for k in range(nb))
    B=struct.pack('<II6f',len(V),len(T),*lo2,*hi2)+b''.join(pl(dP[:,k],2) for k in range(3))+b''.join(n8[:,k].tobytes() for k in range(3))+M.tobytes()+pl(z,3)
    assert z.max()<2**24;G=gzip.compress(B,9,mtime=0);open(f'{D}/{ty}.bin','wb').write(G);tot+=len(G);print(ty,'h',round(h,4),'v',len(V),'t',len(T),'KB',len(G)//1024,'caja',np.round(lo2,1),np.round(hi2,1),'mat',np.bincount(M,minlength=5),flush=True)
print('MB',tot/1e6)
