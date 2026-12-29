"""Último repaso de cada plano, después de empaqueta.py: alisa el grano de los cables desenfocados y baja los destellos sueltos sobre el cristal. python3 limpia.py hD ..."""
import cv2,numpy as np,json,sys,os,shutil
from paquete import une
M=json.load(open('app4/luz.json'));ss=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1));el=lambda n:cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(n,n))
for k in sys.argv[1:]:
    s=M[k]['s'];os.makedirs(f'f5/luz/{k}',exist_ok=True);I=[cv2.imread(f'f4/luz/{k}/{j}.jpg')[:,:,::-1] for j in range(9)];G=[I[i//3][:,:,i%3].copy() for i in range(25)]
    v=np.zeros(G[0].shape,'f4')
    for i in range(17):v=np.maximum(v,(G[i]/255.)**2*s[i])
    v=cv2.GaussianBlur(cv2.erode((v>4e-3).astype('f4'),np.ones((5,5))),(0,0),3)
    for i in range(17,25):
        g=G[i];q=cv2.fastNlMeansDenoising(g,None,30,7,17).astype('f4')
        if i<22:o=q
        else:
            w=ss(45,120,cv2.GaussianBlur(g.astype('f4'),(0,0),3));p=cv2.fastNlMeansDenoising(g,None,12,5,15).astype('f4');o=p*(1-w)+q*w
            f=cv2.GaussianBlur(cv2.morphologyEx(o,cv2.MORPH_OPEN,el(45)),(0,0),5);o=o-np.clip(o-f,0,None)*.82*v
        G[i]=np.clip(o+.5,0,255).astype('u1')
    for j in range(9):
        t=[G[j*3+c] if j*3+c<25 else G[0]*0 for c in range(3)]
        if j<5:shutil.copy(f'f4/luz/{k}/{j}.jpg',f'f5/luz/{k}/{j}.jpg')
        else:cv2.imwrite(f'f5/luz/{k}/{j}.jpg',cv2.merge(t[::-1]),[cv2.IMWRITE_JPEG_QUALITY,91,cv2.IMWRITE_JPEG_SAMPLING_FACTOR,cv2.IMWRITE_JPEG_SAMPLING_FACTOR_444])
    for f in('z.bin','c.bin'):shutil.copy(f'f4/luz/{k}/{f}',f'f5/luz/{k}/{f}')
    une(f'app4/luz/{k}.bin',[(f,f'f5/luz/{k}/{f}') for f in sorted(os.listdir(f'f5/luz/{k}'))]);print(k,os.path.getsize(f'app4/luz/{k}.bin')//1024,flush=True)
