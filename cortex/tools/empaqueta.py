"""Dos pasadas de luz3 -> 9 JPEG (3 capas de luz por imagen) + profundidad y mapa de cables. python3 empaqueta4.py hD ...
   raw4/<k>_1.raw: lo que se ve directo, a tamaño completo y sin ruido. raw4/<k>_2.raw: lo que llega tras rebotar, a la mitad, alisado."""
import numpy as np,cv2,json,sys,os
C=json.load(open('camaras.json'));MF='app4/luz.json'
for k in sys.argv[1:]:
    hor=C[k]['w']>C[k]['h'];w,h=(2560,1440) if hor else (1440,2560);w2,h2=w//2,h//2;os.makedirs(f'f4/luz/{k}',exist_ok=True)
    D=np.memmap(f'raw4/{k}_1.raw','f4','r',shape=(h,w,25));N=np.memmap(f'raw4/{k}_2.raw','f4','r',shape=(h2,w2,25));G=[];S=[];K9=np.ones((3,3),'u1');K9[1,1]=0
    P=np.zeros((h//8,w//8,5),'f4')
    vid=np.zeros((h,w),'f4')
    for i in range(17):vid=np.maximum(vid,D[:,:,i])
    vid=cv2.erode((vid>2e-3).astype('u1'),np.ones((5,5),'u1'))>0     # dónde hay cristal a la vista
    for i in range(25):
        a=np.array(D[:,:,i]);b=np.array(N[:,:,i]);a=np.minimum(a,cv2.dilate(a,K9)*1.3)
        if i>=17:                                                  # el desenfoque del fondo, sin grano
            t=float(np.percentile(a[::2,::2],99.97))+1e-6;q=(np.sqrt(np.clip(a/t,0,1))*255+.5).astype('u1');q=cv2.fastNlMeansDenoising(q,None,11,5,15).astype('f4');a=np.where(a>t*.98,a,(q/255)**2*t)
        b=np.minimum(b,cv2.dilate(b,K9));s=float(np.percentile(b,99.9))+1e-6;q=(np.sqrt(np.clip(b/s,0,1))*255+.5).astype('u1');q=cv2.medianBlur(q,3) if i<17 else q
        q=cv2.fastNlMeansDenoising(q,None,20,7,21);f=cv2.GaussianBlur(q.astype('f4'),(0,0),1.6 if i<17 else 2.0 if i<22 else 1.1);b=cv2.resize((f/255)**2*s,(w,h),interpolation=cv2.INTER_CUBIC)
        if i==22:                    # el foco reflejado en las láminas deja discos: fuera
            e=lambda n:cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(n,n));m=np.sqrt(a);o=cv2.morphologyEx(m,cv2.MORPH_OPEN,e(37));g=cv2.GaussianBlur(cv2.morphologyEx(cv2.resize(o,None,fx=.2,fy=.2),cv2.MORPH_OPEN,e(77)),(0,0),6);m=m-cv2.dilate(np.clip(o-cv2.resize(g,(w,h)),0,None),e(7));a=np.where(vid,np.clip(m,0,None)**2,a)
        a=np.clip(a+b,0,None);s=float(np.percentile(a[::2,::2],99.93))+1e-5
        if 17<=i<22:P[:,:,i-17]=cv2.resize(a,(w//8,h//8),interpolation=cv2.INTER_AREA)
        G.append((np.sqrt(np.clip(a/s,0,1))*255+.5).astype('u1'));S.append(round(s,5))
    for j in range(9):
        t=[G[j*3+c] if j*3+c<25 else np.zeros((h,w),'u1') for c in range(3)];cv2.imwrite(f'f4/luz/{k}/{j}.jpg',cv2.merge(t[::-1]),[cv2.IMWRITE_JPEG_QUALITY,90,cv2.IMWRITE_JPEG_SAMPLING_FACTOR,cv2.IMWRITE_JPEG_SAMPLING_FACTOR_444])
    z=np.fromfile(f'raw4/{k}_1.raw.z','f4').reshape(h//4,w//4);z=cv2.erode(z,np.ones((11,11),'u1'));z=cv2.GaussianBlur(z,(0,0),max(w,h)/1600*9);z.astype('<f2').tofile(f'f4/luz/{k}/z.bin')
    if C[k]['a'][2]<20:P[int(h/8*.80):]*=0                       # los reflejos del suelo no se tocan
    P=np.stack([cv2.GaussianBlur(cv2.dilate(P[:,:,c],np.ones((7,7),'u1')),(0,0),2.4) for c in range(5)],2);m=np.where(P.max(2)>.22,P.argmax(2)+1,0).astype('u1');m.tofile(f'f4/luz/{k}/c.bin')
    for q,i,f in(('hI',23,.02),('hM',22,.5),('vM',22,.5)):
        if k==q:S[i]=round(S[i]*f,6)
    M=json.load(open(MF)) if os.path.exists(MF) else {};M[k]=dict(C[k],w=w,h=h,s=S);json.dump(M,open(MF,'w'));print(k,sum(os.path.getsize(f'f4/luz/{k}/{f}') for f in os.listdir(f'f4/luz/{k}'))//1024,'KB',np.bincount(m.ravel()),flush=True)
    from paquete import une;une(f'app4/luz/{k}.bin',[(f,f'f4/luz/{k}/{f}') for f in sorted(os.listdir(f'f4/luz/{k}'))])
