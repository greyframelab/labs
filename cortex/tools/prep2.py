import nibabel as nib,numpy as np,json
from scipy.ndimage import gaussian_filter as G, label, distance_transform_edt as DT, zoom
D='/home/claude/c2/data/mni_icbm152_%s_tal_nlin_sym_09a_converted.nii.gz'
t1,g,w=[nib.load(D%n).get_fdata().astype('f4')/255 for n in('t1','gm','wm')]
s=np.s_[18:178,22:214,0:160]           # 160x192x160
t1,g,w=t1[s],g[s],w[s]
m=np.clip(g+w,0,1);l,n=label(m>.5);k=np.argmax(np.bincount(l.ravel())[1:])+1;keep=G((l==k).astype('f4'),1)
m*=np.clip(keep*2,0,1);g=g*np.clip(keep*2,0,1);w=w*np.clip(keep*2,0,1)
sd=np.where(m>.5,DT(m>.5),-DT(m<=.5));sd=G(sd.astype('f4'),.6)
ws=np.where(w>.5,DT(w>.5),-DT(w<=.5));ws=G(ws.astype('f4'),.6)
q=lambda a,lo,hi:(np.clip((a-lo)/(hi-lo),0,1)*255).astype('u1')
v=np.stack([q(sd,-12,12),q(ws,-12,12),q(t1,0,1),q(g,0,1)],-1)   # x,y,z,4
v.transpose(2,1,0,3).tofile('web/vol.bin');print(v.shape,(m>.5).mean())
N=np.fromfile('/home/claude/labs/cortex/tools/noche.bin','u1');J=json.load(open('/home/claude/labs/cortex/noche.json'))
N=N.reshape(-1,6,5) if N.size==61600*30 else print(N.size);print(N.shape,N.mean((0,2)))
S=112;e=np.array_split(np.arange(61600),S);A=np.array([np.median(N[i],0) for i in e])/255*1.5
print(np.round(A.mean(2)[::8],2));json.dump(np.round(A,3).tolist(),open('web/laminas.json','w'))
