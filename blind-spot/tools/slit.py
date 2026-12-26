import numpy as np,cv2,gen
from gen import frame,W,H
rows=[]
for k in 'ABCDEFGH':
    gen.NF=432;S=[]
    for i in range(432):
        f=frame(k,i).astype(np.float32);a=int(H*(.5 if k!='D' else .55))
        S.append(np.maximum(f[a-2:a+3].mean(0),.42*f[int(H*.3)-2:int(H*.3)+3].mean(0)))
    P=np.clip(np.array(S)*(1.1),0,255).astype(np.uint8);P=cv2.resize(P,(960,864),interpolation=cv2.INTER_CUBIC);P[P<8]=0
    cv2.imwrite(f'pub/vid/p{k}.jpg',P,[1,88]);rows.append(cv2.resize(P,(480,432)))
cv2.imwrite('slit.jpg',np.vstack([np.hstack(rows[:4]),np.hstack(rows[4:])]))
