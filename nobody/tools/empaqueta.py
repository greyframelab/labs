# VØID_LOOM · NOBODY · empaqueta la luz (un webp por electrodo y plano) y los disparos. Uso: python3 empaqueta.py h A B ... | v A B ... | datos
# Limpieza: Open Image Denoise (Intel), guiada por el color y la normal de la primera superficie, que el trazador guarda sin ruido: asi no se pierde una vena.
import numpy as np,cv2,sys,json,os
W0='/home/claude/wet/';sys.path.insert(0,W0);OUT=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..');K=8.;J=OUT+'/luz/luz.json'
def enc(p,x,q=92):cv2.imwrite(p,(np.clip(np.cbrt(np.clip(x,0,K)/K)*255+np.random.default_rng(1).uniform(-.5,.5,x.shape),0,255)+.5).astype(np.uint8)[:,:,::-1],[cv2.IMWRITE_WEBP_QUALITY,q])
def plano(s,k):
    from od import lim,feat
    wall=k in'WF';f=f'{W0}{"n" if s=="h" else "nv"}/{k}.f32';nb=47 if wall else 10;px=os.path.getsize(f)//(nb*12);W=int(round((px*16/9)**.5));H=px//W
    if s=='v':W,H=H,W
    r=np.memmap(f,np.float32,'r',shape=(H,W,nb,3));al,no=feat(f,H,W);g=lambda i:lim(np.array(r[:,:,i]),al,no);dw,dh=(240,135) if s=='h' else (135,240)
    d=OUT+f'/luz/{s}{k}';os.makedirs(d,exist_ok=True);M=[]
    if not wall:
        for i in range(10):x=g(i);m=float(max(np.percentile(x,99.7),1e-5));M.append(m);enc(f'{d}/{i}.webp',x/m)
        a,b=(960,540) if s=='h' else (540,960);q=np.fromfile(f'{W0}{"b" if s=="h" else "v"}/d{k}.f32',np.float32).reshape(b,a,2);z=np.where(q[...,1]>0,q[...,1],q[...,0]);z=1/np.clip(z,.3,30);z=cv2.GaussianBlur(z.astype(np.float32),(0,0),9);z-=np.median(z);cv2.resize(z,(dw,dh),interpolation=cv2.INTER_AREA).astype(np.float16).tofile(d+'/d.bin')
    else:
        nc=9 if s=='h' else 5;ix=np.zeros((9,dh,dw),np.uint8);ac=[np.zeros((H,W,3),np.float32) for _ in range(9)];lu=np.zeros((45,dh,dw),np.float32)
        for i in range(45):
            x=g(i);m=float(max(np.percentile(x,99.93),1e-5));M.append(m);R,c=divmod(i,nc);l=(R%3)*3+c%3;ac[l]+=x/m;lu[i]=cv2.GaussianBlur(cv2.resize(x.max(-1)/m,(dw,dh),interpolation=cv2.INTER_AREA),(0,0),4)
        for l in range(9):
            C=[i for i in range(45) if (divmod(i,nc)[0]%3)*3+divmod(i,nc)[1]%3==l];ix[l]=np.array(C)[np.argmax(lu[C],0)];enc(f'{d}/{l}.webp',ac[l],90)
        for i in(45,46):x=g(i);m=float(max(np.percentile(x,99.7),1e-5));M.append(m);enc(f'{d}/{i-36}.webp',x/m)
        ix.tofile(d+'/i.bin')
    j=json.load(open(J)) if os.path.exists(J) else {};j[s+k]=dict(m=[round(x,6) for x in M],muro=int(wall));json.dump(j,open(J,'w'));print(s+k,W,H,sum(os.path.getsize(d+'/'+x) for x in os.listdir(d))//1024,'KB',flush=True)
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
