import numpy as np,pyoidn
def lim(x,al,no):                                                # HDR + albedo y normal de la primera superficie. Escala fija por capa
    m=max(float(np.percentile(x,99)),1e-5);return np.maximum(pyoidn.denoise((x/m*.5).astype(np.float32).copy(),albedo=al,normal=no,hdr=True,quality='high'),0)*(m/.5)
def feat(p,H,W):f=np.fromfile(p+'.fe',np.float32).reshape(H,W,6);return np.clip(f[...,:3],0,1).copy(),f[...,3:].copy()
