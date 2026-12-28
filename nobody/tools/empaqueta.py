# VØID_LOOM · NOBODY · empaqueta la luz (un webp por electrodo y plano) y los disparos. Uso: python3 empaqueta.py h A B ... | v A B ... | datos
import numpy as np,cv2,sys,json,os
W0='/home/claude/wet/';sys.path.insert(0,W0);OUT=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..');K=8.;J=OUT+'/luz/luz.json'
from multiprocessing import Pool
def enc(p,x,q=95):cv2.imwrite(p,(np.clip(np.cbrt(np.clip(x,0,K)/K)*255+np.random.default_rng(1).uniform(-.5,.5,x.shape),0,255)+.5).astype(np.uint8)[:,:,::-1],[cv2.IMWRITE_WEBP_QUALITY,q])
def limpia(a,wall,dos=1):
    m=max(np.percentile(a,99.93 if wall else 99.7),1e-5);x=np.sqrt(np.clip(a/m,0,4)/4);hi=np.clip(a/m-4,0,None);u=(x*65535).astype(np.uint16)
    d=np.stack([cv2.fastNlMeansDenoising(u[:,:,c].copy(),h=[3400. if wall else 2300.],templateWindowSize=5,searchWindowSize=13,normType=cv2.NORM_L1) for c in range(3)],-1).astype(np.float32)/65535
    if not wall and dos:                                      # lo que llega por laminas esmeriladas trae grano grueso: segunda pasada solo donde lo hay
        g=d.max(-1);b=cv2.GaussianBlur(g,(0,0),2.);n=cv2.GaussianBlur(np.abs(g-b),(0,0),14);w=np.clip((n-.006)/.010,0,1)[...,None]
        if w.max()>0:
            f=cv2.GaussianBlur(d,(0,0),5);G=np.abs(cv2.Sobel(f.max(-1),cv2.CV_32F,1,0))+np.abs(cv2.Sobel(f.max(-1),cv2.CV_32F,0,1));e=cv2.bilateralFilter(cv2.GaussianBlur(d,(0,0),2.2),0,.10,9);w=w*(n[...,None]>0);d=d*(1-w)+e*w
    return (d**2*4+np.minimum(hi,3 if wall else 99))*m
def plano(s,k):
    wall=k in'VWF';H,W=(1080,1920) if s=='h' else (1920,1080);nb=47 if wall else 10;f=f'{W0}{"b" if s=="h" else "v"}/{k}'
    if s=='h' and wall and os.path.exists(f+'.npy'):b=np.load(f+'.npy',mmap_mode='r');bb=np.load(f+'_bb.npy') if wall else None;g=lambda i:np.asarray(b[i],np.float32)
    else:
        rr=np.memmap(f+'.f32',np.float32,'r',shape=(H,W,nb,3));bb=None;g=lambda i:limpia(np.array(rr[:,:,i]),wall and i<45)
    d=OUT+f'/luz/{s}{k}';os.makedirs(d,exist_ok=True);M=[]
    if not wall:
        for i in range(10):x=g(i);m=float(max(np.percentile(x,99.7),1e-5));M.append(m);enc(f'{d}/{i}.webp',x/m)
        q=np.fromfile(f'{W0}{"b" if s=="h" else "v"}/d{k}.f32',np.float32).reshape(H//2,W//2,2);z=np.where(q[...,1]>0,q[...,1],q[...,0]);z=1/np.clip(z,.3,30);z=cv2.GaussianBlur(z.astype(np.float32),(0,0),9);z-=np.median(z);cv2.resize(z,(W//8,H//8),interpolation=cv2.INTER_AREA).astype(np.float16).tofile(d+'/d.bin')
    else:
        nc=9 if s=='h' else 5;ix=np.zeros((9,H//8,W//8),np.uint8);ac=[np.zeros((H,W,3),np.float32) for _ in range(9)];lu=np.zeros((45,H//8,W//8),np.float32)
        for i in range(45):
            x=g(i);m=float(max(np.percentile(x,99.93),1e-5));M.append(m);r,c=divmod(i,nc);l=(r%3)*3+c%3;ac[l]+=x/m;lu[i]=cv2.GaussianBlur(cv2.resize(x.max(-1)/m,(W//8,H//8),interpolation=cv2.INTER_AREA),(0,0),4)
        for l in range(9):
            C=[i for i in range(45) if (divmod(i,nc)[0]%3)*3+divmod(i,nc)[1]%3==l];ix[l]=np.array(C)[np.argmax(lu[C],0)];enc(f'{d}/{l}.webp',ac[l],93)
        for i in(45,46):x=g(i);m=float(max(np.percentile(x,99.7),1e-5));M.append(m);enc(f'{d}/{i-36}.webp',x/m)
        ix.tofile(d+'/i.bin')
    j=json.load(open(J)) if os.path.exists(J) else {};j[s+k]=dict(m=[round(x,6) for x in M],muro=int(wall));json.dump(j,open(J,'w'));print(s+k,sum(os.path.getsize(d+'/'+x) for x in os.listdir(d))//1024,'KB',flush=True)
def datos():
    from org import all;o=[];A=all();B=[]
    MES='jan feb mar apr may jun jul aug sep oct nov dec'.split()
    for r in A:
        t=np.concatenate(r['T']);a=np.concatenate(r['A']);c=np.concatenate([np.full(len(x),i) for i,x in enumerate(r['T'])]);k=np.argsort(t,kind='stable');t,a,c=np.round(t[k]*1e4).astype(int),a[k],c[k]
        D=np.diff(t,prepend=0);n=D//60000;L=int(n.sum())+len(t);d=np.zeros(L,np.uint16);ch=np.full(L,255,np.uint8);am=np.zeros(L,np.int16);p=np.cumsum(n+1)-1;d[:]=60000;d[p]=D%60000;ch[p]=c;am[p]=np.clip(np.round(a*10),-32000,32000)
        # cuanto brilla en el muro: percentil 85 de su actividad
        T=np.arange(0,r['dur'],.1);e=np.zeros(len(T));np.add.at(e,np.minimum((t/1e3).astype(int),len(T)-1),(np.abs(a)/50)**.9);x=np.zeros(len(T));s=0
        for i in range(len(T)):s=s*np.exp(-.1/.34)+e[i];x[i]=s
        v=not r['id']=='fs417-org0'
        if not v:am[p]=-32768                                       # este archivo no trae voltajes: se marca, no se inventan
        f=r['src'].split('\\')[-1].split('spont')[1];o.append(dict(id=r['id'],v=int(v),dur=r['dur'],n=len(t),l=L,q=round(float(np.percentile(x,85)),3),f=f'{int(f[:2])} {MES[int(f[2:4])-1]} 20{f[4:6]}'));B+=[d.tobytes(),am.tobytes(),ch.tobytes(),b'\0'*(L%2)]
    open(OUT+'/luz/disparos.bin','wb').write(b''.join(B));json.dump(o,open(OUT+'/luz/disparos.json','w'));print(len(o),sum(x['n'] for x in o),sum(map(len,B))//1024,'KB',o[1])
if __name__=='__main__':
    if sys.argv[1]=='datos':datos()
    else:
        for k in sys.argv[2:]:plano(sys.argv[1],k)
