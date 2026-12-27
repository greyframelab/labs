# Dibuja veil/tierra.png desde land.json y cit.json (node datos.js). Ejecutar en esta carpeta.
import json,numpy as np,cv2
W,H=4096,2048
P=json.load(open('land.json'));m=np.zeros((H*2,W*2),np.uint8)
for p in P:
    rs=[]
    for r in p:
        r=np.array(r,float); lo=r[:,0].copy(); d=np.diff(lo); lo[1:]-=np.cumsum(np.round(d/360)*360); la=r[:,1]
        if abs(lo[-1]-lo[0])>180:
            lo=np.concatenate([lo,[lo[-1],lo[0]]]); la=np.concatenate([la,[-90,-90]])
        rs.append((lo,la))
    for off in (-360,0,360):
        q=[np.round(np.stack([(lo+off+180)/360*W*2,(90-la)/180*H*2],1)*16).astype(np.int32) for lo,la in rs]
        cv2.fillPoly(m,q,255,cv2.LINE_AA,4)
land=cv2.resize(m,(W,H),interpolation=cv2.INTER_AREA)
c=np.array(json.load(open('cit.json')))
L=np.zeros((H,W),np.float32);rng=np.random.default_rng(3)
for lo,la,p in c:
    if p<800: continue
    n=int(np.clip((p/1500)**.72,1,2500)); r=0.02*(p/1e4)**.42
    a=rng.normal(0,1,(n,2))*r*np.where(rng.random((n,1))<.6,.5,1.6)
    x=((lo+a[:,0]/max(.2,np.cos(np.radians(la)))+180)/360*W)%W; y=(90-la-a[:,1])/180*H
    np.add.at(L,(np.clip(y,0,H-1).astype(int),x.astype(int)%W),1.0)
L=cv2.GaussianBlur(L,(0,0),.7)+.12*cv2.GaussianBlur(L,(0,0),3)
L=(1-np.exp(-L*.55))*(land>60)
sh=np.stack([np.zeros_like(land),land,(L*255).astype(np.uint8)],2)
cv2.imwrite('../../tierra.png',sh)
print([int((land[:,i]>128).sum()) for i in (0,2048,4095)], int((land[200]>128).sum()))
