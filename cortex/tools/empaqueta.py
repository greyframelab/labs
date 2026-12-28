"""raw de luz2 -> 9 JPEG (3 capas de luz por imagen) + profundidad y mapa de cables. python3 empaqueta.py hD ..."""
import numpy as np,cv2,json,sys,os
C=json.load(open('camaras.json'));MF='app/luz.json';M=json.load(open(MF)) if os.path.exists(MF) else {}
for k in sys.argv[1:]:
    w,h=C[k]['w'],C[k]['h'];L=np.fromfile(f'R_{k}.raw','f4').reshape(h,w,25,3).mean(3);os.makedirs(f'fuente/luz/{k}',exist_ok=True)
    G=[];S=[];K9=np.ones((3,3),'u1');K9[1,1]=0
    for i in range(25):
        a=L[:,:,i].copy();a=np.minimum(a,cv2.dilate(a,K9)*1.15);s=float(np.percentile(a,99.93))+1e-5;q=(np.sqrt(np.clip(a/s,0,1))*255+.5).astype('u1')
        d=cv2.fastNlMeansDenoising(q,None,9 if i<17 else 6,5,13)
        if k in('hG','vG','hL','vL') and i>=22:                    # el foco reflejado en las láminas deja discos con grano: fuera
            m=cv2.fastNlMeansDenoising(cv2.medianBlur(cv2.medianBlur(q,5),5),None,22,7,21).astype('f4')
            if i==22:
                e=lambda n:cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(n,n));o=cv2.morphologyEx(m,cv2.MORPH_OPEN,e(23));f=cv2.GaussianBlur(cv2.morphologyEx(cv2.resize(o,None,fx=.25,fy=.25),cv2.MORPH_OPEN,e(61)),(0,0),6);f=cv2.resize(f,(w,h));m=m-cv2.dilate(np.clip(o-f,0,255),e(5))
            d=np.clip(m,0,255).astype('u1')
        G.append(d);S.append(round(s,5))
    for j in range(9):
        t=[G[min(j*3+c,24)] if j*3+c<25 else np.zeros((h,w),'u1') for c in range(3)];cv2.imwrite(f'fuente/luz/{k}/{j}.jpg',cv2.merge(t[::-1]),[cv2.IMWRITE_JPEG_QUALITY,90,cv2.IMWRITE_JPEG_SAMPLING_FACTOR,cv2.IMWRITE_JPEG_SAMPLING_FACTOR_444])
    z=np.fromfile(f'R_{k}.raw.z','f4').reshape(h//4,w//4);z=cv2.erode(z,np.ones((7,7),'u1'));z=cv2.GaussianBlur(z,(0,0),w/1600*9);z.astype('<f2').tofile(f'fuente/luz/{k}/z.bin')
    p=np.stack([cv2.resize(L[:,:,17+c],(w//8,h//8),interpolation=cv2.INTER_AREA) for c in range(5)],2)
    if C[k]['a'][2]<20:p[int(h/8*.80):]*=0                       # los reflejos del suelo no se tocan
    p=np.stack([cv2.GaussianBlur(cv2.dilate(p[:,:,c],np.ones((5,5),'u1')),(0,0),1.5) for c in range(5)],2);m=np.where(p.max(2)>.22,p.argmax(2)+1,0).astype('u1');m.tofile(f'fuente/luz/{k}/c.bin')
    for q,i,f in(('hI',23,.02),('hM',22,.5),('vM',22,.5)):
        if k==q:S[i]=round(S[i]*f,6)
    M[k]=dict(C[k],s=S);json.dump(M,open(MF,'w'));print(k,sum(os.path.getsize(f'fuente/luz/{k}/{f}') for f in os.listdir(f'fuente/luz/{k}'))//1024,'KB',np.bincount(m.ravel()))
