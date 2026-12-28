# STILL SEEN · radiografia sintetica: grosor de hueso y de carne atravesados, en unidades de placa (2 x 0,92)
import numpy as np,cv2
from scipy.interpolate import PchipInterpolator as P,CubicSpline
SC=2000;PAD=.06;X0,Y0=-1.16-PAD,-.005;WW,HH=int((2.02+2*PAD)*SC),int(.925*SC)
class Placa:
    def __init__(s,ob=.13,seed=3):s.R=np.zeros((HH,WW),np.float32);s.C=np.zeros((HH,WW),np.float32);s.ob=ob;s.rg=np.random.default_rng(seed)
    def pt(s,p):x,y=p[0],p[1];z=p[2] if len(p)>2 else 0;return (x+z*s.ob-X0)*SC,(y-Y0)*SC
    def tubo(s,ps,rs,hueco=.55,dens=1.,fin=1.,carne=False,plano=1.):
        ps=np.array([list(p)+[0]*(3-len(p)) for p in ps],float);n=len(ps);t=np.r_[0,np.cumsum(np.linalg.norm(np.diff(ps,axis=0),axis=1))];
        if t[-1]<1e-6:ps[-1,0]+=1e-4;t=np.linspace(0,1,n)
        t=np.maximum.accumulate(t/t[-1]+np.arange(n)*1e-9);t/=t[-1];rs=np.atleast_1d(np.array(rs,float));m=int(max(14,min(150,n*11)));u=np.linspace(0,1,m)
        q=np.stack([(CubicSpline(t,ps[:,k])(u) if n>2 else np.interp(u,t,ps[:,k])) for k in range(3)],1)
        if len(rs)==1:rs=np.r_[rs,rs]
        r=(P(t,rs)(u) if len(rs)==n and n>2 else np.interp(u,np.linspace(0,1,len(rs)),rs) if len(rs)<4 else P(np.linspace(0,1,len(rs)),rs)(u))*SC;r=np.maximum(r,.3)
        a_=np.array([s.pt(a) for a in q]);x0,y0=np.floor(a_.min(0)-r.max()-3).astype(int);x1,y1=np.ceil(a_.max(0)+r.max()+3).astype(int);x0,y0=max(x0,0),max(y0,0);x1,y1=min(x1,WW),min(y1,HH)
        if x1<=x0 or y1<=y0:return
        k=2 if carne else 1;gy,gx=np.mgrid[y0:y1:k,x0:x1:k].astype(np.float32);b=np.zeros(gx.shape,np.float32)
        for i in range(m-1):
            a,d=a_[i],a_[i+1]-a_[i];L=d@d+1e-9;R_=max(r[i],r[i+1])+2;bx0,by0=np.minimum(a_[i],a_[i+1])-R_;bx1,by1=np.maximum(a_[i],a_[i+1])+R_;I0,I1=max(0,int((by0-y0)/k)),int((by1-y0)/k)+2;J0,J1=max(0,int((bx0-x0)/k)),int((bx1-x0)/k)+2
            X,Y=gx[I0:I1,J0:J1],gy[I0:I1,J0:J1]
            if not X.size:continue
            w=np.clip(((X-a[0])*d[0]+(Y-a[1])*d[1])/L,0,1);rr=r[i]+(r[i+1]-r[i])*w;D=(X-a[0]-d[0]*w)**2+(Y-a[1]-d[1]*w)**2;c=np.sqrt(np.maximum(rr*rr-D,0))
            if hueco:c=c-hueco*np.sqrt(np.maximum((rr*.70)**2-D,0))
            if fin!=1:c=c*(1+(fin-1)*(i/m)**2)
            b[I0:I1,J0:J1]=np.maximum(b[I0:I1,J0:J1],c)
        b=2*b/SC*dens*plano
        if carne:b=cv2.resize(b,(x1-x0,y1-y0),interpolation=cv2.INTER_LINEAR);z=s.C[y0:y1,x0:x1];s.C[y0:y1,x0:x1]=(z**5+b**5)**.2
        else:s.R[y0:y1,x0:x1]+=b
    def carne(s,ps,rs,plano=1.):s.tubo(ps,rs,0,1.,carne=True,plano=plano)
    def largo(s,a,b,rm,k0=1.9,k1=1.8,cur=0.,dens=1.):
        a,b=[np.array(list(v)+[0]*(3-len(v)),float) for v in(a,b)];u=np.linspace(0,1,7);n=np.array([-(b-a)[1],(b-a)[0],0]);n/=np.linalg.norm(n)+1e-9;s.tubo([a+(b-a)*v+n*cur*np.sin(np.pi*v) for v in u],[rm*k0,rm*1.42,rm*1.04,rm,rm*1.03,rm*1.36,rm*k1],.80,dens)
    def lamina(s,pol,dens,z=0,ro=9,carne=False,recto=False):
        m=np.zeros((HH,WW),np.float32);q=np.array([s.pt((a[0],a[1],z)) for a in pol]);cs=q if recto else CubicSpline(np.linspace(0,1,len(q)+1),np.vstack([q,q[:1]]),bc_type='periodic')(np.linspace(0,1,40*len(q)));cv2.fillPoly(m,[np.round(cs*8).astype(np.int32)],1.,cv2.LINE_AA,3)
        if carne:s.C=np.maximum(s.C,dens*cv2.GaussianBlur(m,(0,0),ro));return
        s.R+=dens*(m*.55+np.clip(m-cv2.GaussianBlur(m,(0,0),ro),0,1)*m)
    def anillo(s,c,a,b,r,dens=1.,z=0,rot=0):
        t=np.linspace(0,2*np.pi,15);s.tubo([(c[0]+a*np.cos(k)*np.cos(rot)-b*np.sin(k)*np.sin(rot),c[1]+a*np.cos(k)*np.sin(rot)+b*np.sin(k)*np.cos(rot),z) for k in t],[r]*4,.2,dens)
    def columna(s,cur,n,r,esp=lambda t:0,inc=lambda t:0,tr=lambda t:0,lado=1,dens=1.,crec=0.,quev=lambda t:0):
        # cur: puntos; n vertebras; r(t) radio; esp(t) altura de la espina; lado: hacia donde queda el lomo
        c=np.array([list(p)+[0]*(3-len(p)) for p in cur],float);t=np.r_[0,np.cumsum(np.linalg.norm(np.diff(c,axis=0),axis=1))];Lt=t[-1];t/=Lt;f=CubicSpline(t,c);e=np.cumsum(np.r_[0,1+crec*(np.arange(n)/n)]);e/=e[-1];out=[]
        for k in range(n):
            a,b=f(e[k]),f(e[k+1]);l=np.linalg.norm(b-a);u=(e[k]+e[k+1])/2;m=f(u);d=(b-a)/l;N=np.array([-d[1],d[0],0])*lado;rr=r(u);s.tubo([m-d*l*.43,m,m+d*l*.43],[rr*1.08,rr*.76,rr*1.08],.45,.85*dens)
            h=esp(u)
            if h>0:g=inc(u)*h;s.tubo([m+N*rr*.6,m+N*(rr+h*.55)+d*g*.6,m+N*(rr+h)+d*g],[l*.24,l*.15,l*.19],.3,.55*dens)
            if tr(u):
                for z in(-1,1):s.tubo([m+np.array([0,0,z*rr]),m+d*tr(u)*.4-N*rr*.3+np.array([0,0,z*(rr+tr(u))])],[l*.14,l*.08],.2,.6*dens)
            q=quev(u)
            if q>0:s.tubo([m-d*l*.45-N*rr,m-d*l*.6-N*(rr+q)],[l*.09,l*.06],.2,.7*dens)
            s.tubo([m+d*l*.30+N*rr*.6,m+d*l*.62+N*rr*1.0],[l*.12,l*.09],.2,.7*dens);out.append((m,d,N,l))
        return out
    def costilla(s,a,m,b,z,r,dens=1.6,fin=.6):
        a,m,b=np.array(a[:2],float),np.array(m[:2],float),np.array(b[:2],float);u=np.linspace(0,1,8);ps=[]
        for v in u:q=(1-v)**2*a+2*v*(1-v)*m+v*v*b;ps.append((q[0],q[1],z*np.sin(np.clip(v*1.3+.12,0,1)*np.pi*.62)))
        s.tubo(ps,[r*1.35,r*1.02,r*.95,r,r*1.05,r*1.15,r*1.15,r],.30,dens,fin=fin)
    def falanges(s,a,ang,ls,r,cur=0,z=0,garra=1.,dens=1.):
        a=np.array(a[:2],float)
        for i,l in enumerate(ls):b=a+l*np.array([np.cos(ang),np.sin(ang)]);s.largo((*a,z),(*b,z),r*(1-.12*i),1.55,1.4,0,dens);a=b;ang+=cur
        if garra:b=a+garra*np.array([np.cos(ang),np.sin(ang)]);c=b+garra*.5*np.array([np.cos(ang+cur*1.6),np.sin(ang+cur*1.6)]);s.tubo([(*a,z),(*b,z),(*c,z)],[r*.95,r*.62,r*.12],.1,dens)
        return a
    def fin(s,n):
        s.R=np.maximum(s.R,0);tr=np.random.default_rng(8).random((HH//5,WW//5)).astype(np.float32);tr=cv2.resize(cv2.GaussianBlur(tr,(0,0),1.),(WW,HH),interpolation=cv2.INTER_CUBIC);tr=(tr-tr.mean())/tr.std();s.R*=np.clip(1+.075*tr,.7,1.3);s.R=cv2.GaussianBlur(s.R,(0,0),.9);s.C=cv2.GaussianBlur(s.C,(0,0),3)
        np.savez_compressed(n+'.npz',R=s.R.astype(np.float16),C=s.C.astype(np.float16));v=np.clip(s.C*2.2,0,.42)+np.clip(s.R*24,0,1.3);cv2.imwrite(n+'.png',cv2.resize((np.clip(v/1.5,0,1)[::-1]**.8*255).astype(np.uint8),(1070,462),interpolation=cv2.INTER_AREA))
