# EXR → PNG 8 bits: R contraluz (v/2,4)^1/2 · G «is» y B «was» (v/200)^1/4. Uso: empaqueta.py carpeta_exr carpeta_png 0 1 2 …
import OpenEXR,numpy as np,cv2,sys
d,o=sys.argv[1:3];rg=np.random.default_rng(1)
K=1.0   # escala de los núcleos: 1 = 1000 px de ancho
odd=lambda n:int(round(n*K))|1
def limpia(v,otra):  # el limpiador de ruido mezcla los bordes de una palabra en la otra: donde está la otra palabra y no la propia, se rehace el halo
    D=lambda q,k:cv2.dilate((q>70).astype(np.uint8),np.ones((odd(k),odd(k)),np.uint8));m=D(otra,5)*(1-D(v,9))
    y=np.clip(v/200,0,1)**.25;y=cv2.inpaint((y*65535).astype(np.uint16),m,4*K,cv2.INPAINT_TELEA).astype(np.float32)/65535
    z=cv2.GaussianBlur(cv2.morphologyEx(y,cv2.MORPH_OPEN,cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(odd(25),odd(25)))),(0,0),4*K)   # y los reflejos sueltos pegados a la palabra
    c=cv2.GaussianBlur(cv2.dilate(D(v,9),np.ones((odd(61),odd(61)),np.uint8)).astype(np.float32),(0,0),9*K)*(1-D(v,7));return y+(np.minimum(y,z)-y)*c,int(m.sum())
def nitidez(x):  # enfoque suave, hecho aquí para que en directo no cueste nada
    return np.clip(x+.55*(x-cv2.GaussianBlur(x,(0,0),1.1*K)),0,1)
for i in sys.argv[3:]:
    ch=OpenEXR.File(f'{d}/{i}.exr',separate_channels=True).channels();g=lambda c:np.array(next(v for k,v in ch.items() if k.split('.')[-1]==c).pixels).astype(np.float32)
    K=g('R').shape[1]/1000;B,nb=limpia(g('B'),g('G'));G,ng=limpia(g('G'),g('B'));y=np.stack([B,G,nitidez(np.sqrt(np.clip(g('R')/2.4,0,1)))],-1)*255;cv2.imwrite(f'{o}/{i}.png',np.clip(y+rg.uniform(-.5,.5,y.shape)*(y>.3),0,255).round().astype(np.uint8));print(i,ng,nb)
    a=np.hstack([G,B]);yy,xx=np.where(G>.75);c=lambda q:q[yy.min()-60:yy.max()+60,xx.min()-120:xx.max()+120];cv2.imwrite(f'/tmp/c{i}.png',np.hstack([c(G),c(B)])*255)
