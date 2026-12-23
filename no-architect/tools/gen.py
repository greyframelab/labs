import hashlib, struct, sys, numpy as np, math
ROUND=6752727; RAND=bytes.fromhex("4718e4c915615edec5b59e8aa2a04b9e68bf6faf43eb5ad89103b763e647dd5e")
class Az:                       # todo sale del numero publico: sha256(azar|modulo|contador)
    def __init__(s,k): s.k=k; s.i=0; s.b=b''
    def u(s):
        if len(s.b)<4: s.b=hashlib.sha256(RAND+s.k.encode()+struct.pack('>I',s.i)).digest(); s.i+=1
        x=int.from_bytes(s.b[:4],'big')/2**32; s.b=s.b[4:]; return x
    def r(s,a,b): return a+(b-a)*s.u()
    def c(s,L): return L[int(s.u()*len(L))]
    def p(s,q): return s.u()<q
boxes=[]
def box(x0,y0,z0,x1,y1,z1,m=0):
    lo=np.minimum((x0,y0,z0),(x1,y1,z1)); hi=np.maximum((x0,y0,z0),(x1,y1,z1))
    if (hi-lo).min()<1e-3: return
    boxes.append((lo,hi,m))
FL=3.2
def slab(x0,z0,x1,z1,y,t,a,m=0,rail=True,col=None):
    box(x0,y-t,z0,x1,y,z1,m)
    box(x0+.12,y,z0+.12,x1-.12,y+.012,z1-.12,1)            # laca encima
    if rail and x1-x0>2 and z1-z0>2:
        for (ax,az,bx,bz) in ((x0,z0,x1,z0),(x0,z1,x1,z1),(x0,z0,x0,z1),(x1,z0,x1,z1)):
            q=a.u()
            if q<.32: continue
            L=max(abs(bx-ax),abs(bz-az)); n=int(L/.14)
            if q<.62: box(min(ax,bx)-.05,y,min(az,bz)-.05,max(ax,bx)+.05,y+1.05,max(az,bz)+.05,m)
            else:
                box(min(ax,bx)-.02,y+1.02,min(az,bz)-.02,max(ax,bx)+.02,y+1.06,max(az,bz)+.02,3)
                for i in range(n+1):
                    f=i/n; X=ax+(bx-ax)*f; Z=az+(bz-az)*f; box(X-.009,y,Z-.009,X+.009,y+1.03,Z+.009,3)
def stair(x,z,y0,y1,w,d,ax,m=2):
    n=max(2,int(round((y1-y0)/.178))); run=.28
    for i in range(n):
        y=y0+(i+1)*(y1-y0)/n; s=d*i*run; e=s+d*run
        if ax=='x': box(x+s,y-.30,z,x+e,y,z+w,m)
        else: box(x,y-.30,z+s,x+w,y,z+e,m)
    return n*run
def frame(x0,y0,z0,x1,y1,z1,t,ax,m=0):       # caja hueca abierta en un eje
    box(x0,y0,z0,x1,y0+t,z1,m); box(x0,y1-t,z0,x1,y1,z1,m)
    if ax=='x': box(x0,y0+t,z0,x1,y1-t,z0+t,m); box(x0,y0+t,z1-t,x1,y1-t,z1,m)
    else: box(x0,y0+t,z0,x0+t,y1-t,z1,m); box(x1-t,y0+t,z0,x1,y1-t,z1,m)
def fins(x0,y0,z0,x1,y1,z1,ax,p,t,m=0):
    L=(x1-x0) if ax=='x' else (z1-z0); n=max(1,int(L/p))
    for i in range(n+1):
        s=i*p
        if ax=='x': box(x0+s,y0,z0,x0+s+t,y1,z1,m)
        else: box(x0,y0,z0+s,x1,y1,z0+s+t,m)
def wall(x0,z0,x1,z1,y0,y1,a,m=0):           # muro con huecos reales
    ax='x' if x1-x0>z1-z0 else 'z'; L=max(x1-x0,z1-z0); y=y0
    while y<y1-.01:
        h=FL*a.c([1,1,2,3]); yt=min(y1,y+h); q=a.u()
        if q<.36 and L>3 and yt-y>2.5:
            o0=a.r(.12,.5)*L; o1=min(L-.4,o0+a.r(.15,.45)*L); b=y+a.c([0,.9,.9]); tt=yt-a.c([.5,.9])
            def S(s0,s1,ya,yb):
                if ax=='x': box(x0+s0,ya,z0,x0+s1,yb,z1,m)
                else: box(x0,ya,z0+s0,x1,yb,z0+s1,m)
            S(0,o0,y,yt); S(o1,L,y,yt)
            if b>y: S(o0,o1,y,b)
            S(o0,o1,tt,yt)
            if a.p(.4):
                n=int((o1-o0)/.35)
                for i in range(1,n): S(o0+i*.35,o0+i*.35+.06,b,tt)
        else: box(x0,y,z0,x1,yt,z1,m)
        y=yt
def tower(k,cx,cz,y0,y1,sc=1.0,dens=1.0):
    a=Az(k); G=2.4*sc
    ws=[]
    for i in range(a.c([3,4,5])):
        ax=a.c('xz'); L=G*a.c([2,3,4,5]); t=a.c([.4,.5,.8]); ox=G*a.c([-3,-2,-1,0,1,2]); oz=G*a.c([-3,-2,-1,0,1,2])
        a0=y0+FL*int(a.r(0,.25)*(y1-y0)/FL); a1=y1-FL*int(a.r(0,.3)*(y1-y0)/FL)
        r=(cx+ox,cz+oz,cx+ox+(L if ax=='x' else t),cz+oz+(L if ax=='z' else t))
        wall(*r,a0,a1,a); ws.append((r,a0,a1))
    y=y0+FL
    while y<y1:
        for (r,a0,a1) in ws:
            if not(a0<=y<a1) or not a.p(.62*dens): continue
            x0,z0,x1,z1=r; q=a.u(); th=a.c([.22,.3,.3,.55])
            w=G*a.c([1,2,2,3,4]); s=a.c([-1,1])
            if x1-x0>z1-z0:
                f0=a.c([0,0,.25,.5])*(x1-x0); X0=x0+f0-a.c([0,0,1.2]); X1=x1+a.c([0,0,1.2,2.4]); Z0,Z1=(z0-w,z1) if s<0 else (z0,z1+w)
            else:
                f0=a.c([0,0,.25,.5])*(z1-z0); Z0=z0+f0-a.c([0,0,1.2]); Z1=z1+a.c([0,0,1.2,2.4]); X0,X1=(x0-w,x1) if s<0 else (x0,x1+w)
            if X1-X0<1 or Z1-Z0<1: continue
            if q<.60:
                slab(X0,Z0,X1,Z1,y,th,a)
                if a.p(.55):
                    ax=a.c('xz'); up=FL*a.c([1,1,2]); d=a.c([-1,1]); L=round(up/.178)*.28; W=a.c([1.1,1.3,1.8])
                    if ax=='x': stair(X0+.3 if d>0 else X1-.3,a.r(Z0,max(Z0,Z1-W)),y,y+up,W,d,'x')
                    else: stair(a.r(X0,max(X0,X1-W)),Z0+.3 if d>0 else Z1-.3,y,y+up,W,d,'z')
                if a.p(.3):
                    for i in range(3): 
                        px=a.r(X0+.3,X1-.3); pz=a.r(Z0+.3,Z1-.3); box(px-.1,y,pz-.1,px+.1,y+FL*a.c([1,2,3]),pz+.1,0)
            elif q<.80: frame(X0,y,Z0,X1,y+FL*a.c([1,1,2]),Z1,.28,a.c('xz'))
            elif q<.92: fins(X0,y,Z0,X1,y+FL*a.c([1,2,4]),Z1 if a.p(.5) else Z0+.4,'x',a.c([.3,.45,.6]),.09)
            else: fins(X0,y,Z0,X0+.4,y+FL*a.c([2,3,5]),Z1,'z',a.c([.3,.45,.6]),.09)
        y+=FL*a.c([1,1,1,2])
    return ws
def tear(bands,test):          # desgarro: bandas horizontales del edificio se deslizan y se estiran
    global boxes
    ys=sorted({y for b in bands for y in b[:2]}); out=[]
    for lo,hi,m in boxes:
        if not test((lo+hi)/2): out.append((lo,hi,m)); continue
        cs=[lo[1]]+[y for y in ys if lo[1]+.01<y<hi[1]-.01]+[hi[1]]
        for a,b in zip(cs,cs[1:]):
            l=lo.copy();h=hi.copy();l[1]=a;h[1]=b;mid=(a+b)/2;mm=m
            for (y0,y1,dx,st,k) in bands:
                if y0<=mid<y1:
                    l[0]+=dx;h[0]+=dx
                    if h[1]-l[1]>.05 and (h[0]-l[0])*(h[2]-l[2])>.3:
                        u=Az(f'{k}{round(l[0],2)}{round(l[2],2)}').u()
                        if dx>0: h[0]+=st*u**3
                        else: l[0]-=st*u**3
                        mm=4 if m in(0,1) else m
            out.append((l,h,mm))
    boxes[:]=out
def finish(path,cam,cuts=[]):
    out=[]
    I=np.eye(3).ravel()
    for lo,hi,m in boxes:
        c=(lo+hi)/2;h=(hi-lo)/2; pieces=[(c,None)]
        for (n,d,shift,reg) in cuts:   # plano de corte: un lado se queda, el otro se desliza
            if reg and not reg(c): continue
            e=np.abs(n)@h; s=n@c-d
            new=[]
            for (cc,cl) in pieces:
                if s+e<=0: new.append((cc,cl))
                elif s-e>=0: 
                    if shift is not None: new.append((cc+shift,cl))
                else:
                    new.append((cc,(n,d)))
                    if shift is not None: new.append((cc+shift,(-n,-(d+n@shift))))
            pieces=new
        for cc,cl in pieces:
            out.append(list(cc)+list(h)+list(I)+(list(cl[0])+[cl[1]] if cl else [0,0,0,0])+[m,1 if cl else 0])
    A=np.array(out,np.float32); P=np.zeros(64,np.float32); P[:len(cam)]=cam
    with open(path,'wb') as f: f.write(P.tobytes()); f.write(struct.pack('i',len(A))); f.write(A.tobytes())
    print(len(A),'cajas')
