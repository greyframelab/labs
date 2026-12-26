"""Ocho vídeos propios, 216 fotogramas a 480x270, bucle perfecto de 9 s. Puntos con luz aditiva: nada de terceros."""
import numpy as np,cv2,json,numba as nb
W,H,NF=480,270,216
@nb.njit(fastmath=True)
def splat(img,x,y,w):
    for i in range(len(x)):
        a=x[i];b=y[i]
        if a<1 or b<1 or a>=W-2 or b>=H-2:continue
        ia=int(a);ib=int(b);fa=a-ia;fb=b-ib;q=w[i]
        img[ib,ia]+=q*(1-fa)*(1-fb);img[ib,ia+1]+=q*fa*(1-fb);img[ib+1,ia]+=q*(1-fa)*fb;img[ib+1,ia+1]+=q*fa*fb
def rot(p,a,b=0.,c=0.):
    ca,sa,cb,sb,cc,sc=np.cos(a),np.sin(a),np.cos(b),np.sin(b),np.cos(c),np.sin(c)
    x,y,z=p.T;x,z=ca*x+sa*z,-sa*x+ca*z;y,z=cb*y-sb*z,sb*y+cb*z;x,y=cc*x-sc*y,sc*x+cc*y;return x,y,z
def proj(x,y,z,s=105,d=3.2,w=None):
    k=d/(d+z);ok=k>0;return (W/2+x*s*k).astype(np.float32),(H/2+y*s*k).astype(np.float32),((w if w is not None else 1)*np.clip(k,0,3)**2*np.ones(len(x))).astype(np.float32)
r=np.random.default_rng(3);TAU=2*np.pi
@nb.njit
def ode(kind,n,dt):
    o=np.zeros((n,3));x,y,z=.1,.0,.1
    for i in range(n+4000):
        if kind==0:                       # Aizawa
            a,b,c,d,e,f=.95,.7,.6,3.5,.25,.1;dx=(z-b)*x-d*y;dy=d*x+(z-b)*y;dz=c+a*z-z**3/3-(x*x+y*y)*(1+e*z)+f*z*x**3
        else:                             # Halvorsen
            a=1.4;dx=-a*x-4*y-4*z-y*y;dy=-a*y-4*z-4*x-z*z;dz=-a*z-4*x-4*y-x*x
        x+=dx*dt;y+=dy*dt;z+=dz*dt
        if i>=4000:o[i-4000]=(x,y,z)
    return o
def setup():
    A=ode(0,170000,.008);A-=A.mean(0);A/=np.abs(A).max()*.8
    B=ode(1,170000,.0035);B-=B.mean(0);B/=np.abs(B).max()*.72
    t=r.random(150000)*TAU;u=r.random(150000)*TAU;R=1+.0*t
    c=np.stack([(2+np.cos(3*t))*np.cos(2*t),(2+np.cos(3*t))*np.sin(2*t),np.sin(3*t)*1.3],1)/2.6
    n=np.stack([np.cos(u),np.sin(u),np.cos(u*2+t)],1)*.13
    return A,B,c+n,t,u
A3,B3,K3,kt,ku=setup()
sw=r.normal(size=(9000,3));sw/=np.linalg.norm(sw,axis=1)[:,None];sp=r.random(9000);si=r.integers(1,4,9000)
sh=r.uniform(-1,1,(70,3));sho=r.random(70);shr=r.normal(size=(70,3));shs=r.uniform(.08,.36,70)
yy,xx=np.mgrid[0:H,0:W].astype(np.float32);X=(xx-W/2)/H*2;Y=(yy-H/2)/H*2
def frame(k,i):
    p=i/NF;a=TAU*p;im=np.zeros((H,W),np.float32)
    if k=='A':                                                    # atractor de Aizawa: una medusa que gira y late
        seg=((np.arange(len(A3))/len(A3)*6-p*6)%1);w=.05+.75*np.exp(-seg*7)
        q=proj(*rot(A3*(1+.06*np.sin(a*4)),a,1.1+.3*np.sin(a)),112,3.,w);splat(im,*q);im*=.75
    if k=='B':
        seg=((np.arange(len(B3))/len(B3)*9-p*9)%1);w=.04+.7*np.exp(-seg*9);splat(im,*proj(*rot(B3,a,.6*np.sin(a),a),118,3.,w));im*=.8
    if k=='C':                                                    # nudo: tubo de anillos
        w=(np.sin(ku*2+kt*18-a*8)>.45)*.55+.03;splat(im,*proj(*rot(K3,a,.8+.4*np.sin(a)),118,3.,w))
    if k=='D':                                                    # enjambre que cruza en oleadas
        ph=(p*si+sp)%1;s=(ph-.5)*5;lane=np.floor(sp*7)/7
        x=s;y=np.sin(s*1.6+lane*TAU+a*2)*(.35+.4*lane)+sw[:,1]*.09;z=np.cos(s*1.3+lane*9)*.6+sw[:,2]*.09
        for d in range(7):splat(im,*proj(x-d*.018*si,y,z,105,3.2,np.full(9000,.55*.75**d)))
    if k=='E':                                                    # interferencia de tres focos
        v=0
        for j in range(3):cx,cy=1.1*np.cos(a+j*TAU/3),.6*np.sin(a*2+j*TAU/3);v=v+np.sin(np.hypot(X-cx,Y-cy)*26-a*12)
        im=np.clip((np.abs(v)-1.75)*1.5,0,1)*np.clip(1.5-np.hypot(X*.7,Y),0,1)
    if k=='F':                                                    # láminas que caen, solo cantos y brillo
        for j in range(70):
            zz=((sho[j]+p*(1+j%3))%1);z=2.6-zz*4.6;b=np.array([[-1,-1,0],[1,-1,0],[1,1,0],[-1,1,0]])*[shs[j],shs[j]*(.25+.6*sho[j]),0]
            x,y,q=rot(b,shr[j,0]+a*(1+j%2),shr[j,1]+a,shr[j,2]);k_=3.2/(3.2+q+z)
            pt=np.stack([W/2+(x+sh[j,0]*2.1)*105*k_,H/2+(y+sh[j,1]*1.3)*105*k_],1)
            nrm=np.cross(np.c_[x,y,q][1]-np.c_[x,y,q][0],np.c_[x,y,q][3]-np.c_[x,y,q][0]);l=abs(nrm[2])/(np.linalg.norm(nrm)+1e-6);f=np.sin(np.pi*zz)
            o=np.zeros((H,W),np.uint8);cv2.fillPoly(o,[(pt*8).astype(np.int32)],int(150*l**6*f+10*f),cv2.LINE_AA,3);cv2.polylines(o,[(pt*8).astype(np.int32)],True,int(230*f),1,cv2.LINE_AA,3);im=np.maximum(im,o/255.)
    if k=='G':                                                    # esfera de armónicos que se abre
        n=60000;g=np.arange(n)+.5;th=np.arccos(1-2*g/n);f=np.pi*(1+5**.5)*g
        rr=.75+.34*np.sin(4*f*0+5*th+a*3)*np.cos(3*f-a*2)+.12*np.sin(9*th-a*6)
        P=np.stack([np.sin(th)*np.cos(f),np.cos(th),np.sin(th)*np.sin(f)],1)*rr[:,None];w=.08+.85*np.clip(rr-.86,0,1)*2.4
        splat(im,*proj(*rot(P,a,.5),112,3.,w))
    if k=='H':                                                    # túnel de anillos rotos
        for j in range(34):
            z=((j/34+p*2)%1);R=.16/(1.02-z);n=int(200+900*z);t=np.arange(n)/n*TAU;m=np.sin(t*(3+j%4)+j*2.4+a*(1+j%3))>.1
            q=R*(1+.05*np.sin(t*9+a*4+j));splat(im,(W/2+q[m]*np.cos(t[m]+j*.3)*H/2).astype(np.float32),(H/2+q[m]*np.sin(t[m]+j*.3)*H/2).astype(np.float32),np.full(m.sum(),.25+1.1*z,np.float32))
    b=cv2.GaussianBlur(im,(0,0),3)
    return np.clip(np.power(np.clip(im*1.15+b*.55,0,1),.8)*255,0,255).astype(np.uint8)
if __name__=='__main__':
    ev={};rows=[]
    for k in 'ABCDEFGH':
        v=np.array([frame(k,i) for i in range(NF)])
        # x-t: máximo en y (con contraste local) ; la onda se rellena con esto
        P=cv2.resize(np.percentile(v,97 if k in'EGC' else 99,axis=1).astype(np.uint8),(960,864),interpolation=cv2.INTER_CUBIC)
        P=cv2.createCLAHE(2.2,(6,6)).apply(P);P[P<16]=0;cv2.imwrite(f'pub/vid/p{k}.jpg',P,[1,88])
        a=np.zeros((9*144,12*256),np.uint8)
        for i in range(108):q,c=divmod(i,12);a[q*144:q*144+144,c*256:c*256+256]=cv2.resize(v[i*2],(256,144),interpolation=cv2.INTER_AREA)
        cv2.imwrite(f'pub/vid/a{k}.jpg',a,[1,86])
        # partitura: cuándo se enciende cada octava parte del cuadro
        e=v.reshape(NF,H,8,W//8).mean((1,3));e=(e-e.min(0))/(np.ptp(e,axis=0)+1e-6);l=[]
        for x in range(8):
            d=e[:,x]-np.roll(e[:,x],6)
            for i in range(NF):
                if d[i]>.18 and d[i]>=d[np.arange(i-6,i+7)%NF].max():l.append((round(i/24,3),x,round(float(.3+.6*min(1,d[i])),2),.2))
        ev[k]=sorted(l);print(k,len(l),v.mean().round(1))
        rows.append(np.hstack([cv2.resize(v[60],(400,225)),cv2.resize(v[150],(400,225)),cv2.resize(P,(400,225))]))
    json.dump(ev,open('events.json','w'));cv2.imwrite('gen.jpg',np.vstack([np.hstack(rows[i:i+2]) for i in range(0,8,2)]))
