# NO MATCH · cuerpo del tilacino como campo de distancias (carne, hueso)
import numpy as np
from scipy.interpolate import PchipInterpolator as P
NX,NY,NZ=384,224,128
X0,X1,Y0,Y1,Z0,Z1=-1.16,.86,-.005,.80,-.17,.25
xs=np.linspace(X0,X1,NX,dtype=np.float32);ys=np.linspace(Y0,Y1,NY,dtype=np.float32);zs=np.linspace(Z0,Z1,NZ,dtype=np.float32)
Xk=[-1.12,-.9,-.7,-.55,-.45,-.3,-.1,.1,.25,.35,.45,.52,.58,.64,.70,.76,.80,.818]
top=P(Xk,[.300,.385,.452,.522,.570,.597,.588,.592,.618,.628,.652,.690,.698,.682,.668,.657,.640,.612])
bot=P(Xk,[.288,.345,.383,.372,.350,.352,.312,.278,.285,.370,.470,.528,.552,.566,.573,.576,.580,.592])
wid=P(Xk,[.006,.020,.033,.058,.090,.100,.112,.118,.106,.080,.070,.079,.077,.056,.044,.040,.034,.016])
zc=P([-1.12,-.8,-.5,.3,.45,.6,.82],[-.07,-.025,0,0,.012,.045,.125])
def smin(a,b,k):
    h=np.clip(.5+.5*(b-a)/k,0,1);return b*(1-h)+a*h-k*h*(1-h)
def seg(p,a,b,r0,r1,sz=1.):
    a=np.array(a,np.float32);b=np.array(b,np.float32);d=b-a;q=[p[i]-a[i] for i in range(3)]
    t=np.clip((q[0]*d[0]+q[1]*d[1]+q[2]*d[2])/(d@d),0,1);r=r0+(r1-r0)*t
    return np.sqrt((q[0]-d[0]*t)**2+(q[1]-d[1]*t)**2+((q[2]-d[2]*t)*sz)**2)-r
def chain(p,pts,k=.02,sz=1.):
    o=None
    for (a,ra),(b,rb) in zip(pts[:-1],pts[1:]):
        s=seg(p,a,b,ra,rb,sz);o=s if o is None else smin(o,s,k)
    return o
def pata_d(x,z,a=0,b=0):return [((x+.005,.475,z*.82),.070),((x-.045,.325,z),.040),((x+a*.6+.005,.20,z),.0245),((x+a,.095,z),.0185),((x+a+.012,.032,z),.0200),((x+a+.058,.016,z),.0170)]
def pata_t(x,z,a=0):return [((x,.470,z*.75),.090),((x+.085+a*.4,.300,z),.056),((x+.01+a*.8,.215,z),.034),((x-.065+a,.150,z),.0195),((x-.035+a,.045,z),.0175),((x-.02+a,.024,z),.0180),((x+.045+a,.015,z),.0165)]
LEGS=[pata_d(.245,.072,.045),pata_d(.235,-.072,-.06),pata_t(-.40,.078,-.05),pata_t(-.40,-.078,.075)]
JAW=[((.545,.560,0),.030),((.60,.522,.0),.024),((.68,.494,0),.0165),((.765,.484,0),.0125)]
vol=np.zeros((NZ,NY,NX,2),np.uint8)
Y,Z=np.meshgrid(ys,zs,indexing='xy')
RIB=np.linspace(-.17,.27,13)
for i,x in enumerate(xs):
    z=Z-zc(x);p=(np.full_like(Y,x),Y,z)
    xc=np.clip(x,-1.12,.818);t,b,w=top(xc),bot(xc),wid(xc);c,h=(t+b)/2,(t-b)/2
    n=2.25;e=(np.abs((Y-c)/h)**n+np.abs(z/w*(1+.22*(Y-c)/h*(1 if x<.4 else -.2)))**n+1e-9)**(1/n)
    gx=np.hypot((Y-c)/h**2,z/w**2)/np.maximum(np.hypot((Y-c)/h,z/w),1e-4)
    F=(e-1)/np.maximum(gx,1/ max(h,w))
    if x<-1.12 or x>.818:F=np.maximum(F,0)+abs(x-xc)
    f=F.copy();bone=np.full_like(F,1.)
    for L in LEGS:
        if min(q[0][0]-q[1] for q in L)-.08<x<max(q[0][0]+q[1] for q in L)+.08:
            f=smin(f,chain(p,L,.028),.035)
            bone=np.minimum(bone,chain(p,[(q,min(r*.30+.0025,.0125)) for q,r in L],.004))
            for q,r in L[1:-1]:bone=smin(bone,seg(p,q,(q[0],q[1]+.001,q[2]),min(r*.42+.004,.019),min(r*.42+.004,.019)),.012)
    if x>.45:
        j=chain(p,JAW,.012,.62);f=smin(f,j,.012);bone=np.minimum(bone,chain(p,[(q,r*.38) for q,r in JAW],.004,.45))
        # dientes
        for tx,ln in((.795,.034),(.77,.012),(.745,.013),(.72,.014)):
            for s in(-1,1):f=np.minimum(f,seg(p,(tx,.580,s*wid(tx)*.72),(tx-.004,.580-ln,s*wid(tx)*.72),.0055,.0012));bone=np.minimum(bone,seg(p,(tx,.592,s*wid(tx)*.72),(tx-.004,.580-ln,s*wid(tx)*.72),.0055,.0012))
        for tx,ln in((.745,.030),(.715,.012),(.69,.012)):
            yb=np.interp(tx,[.68,.765],[.492,.478])+.010
            for s in(-1,1):f=np.minimum(f,seg(p,(tx,yb,s*.017),(tx+.003,yb+ln,s*.017),.005,.0012));bone=np.minimum(bone,seg(p,(tx,yb-.01,s*.017),(tx+.003,yb+ln,s*.017),.005,.0012))
        for s in(-1,1):
            er=np.sqrt(((x-.505)/.60)**2+((Y-.704)/1.05)**2+((z-s*.058)/.80)**2)-.041
            er=np.maximum(er,-(np.sqrt(((x-.532)/.65)**2+((Y-.714)/1.02)**2+((z-s*.066)/.72)**2)-.033));f=smin(f,er,.016)
            ey=np.sqrt((x-.632)**2+(Y-.640)**2+(z-s*.057)**2)-.0095;f=smin(f,ey-.004,.012);bone=np.maximum(bone,-(ey-.008))
        bone=np.minimum(bone,np.maximum(np.maximum(np.abs(F+.013)-.0038,(np.sqrt(((x-.66)/.17)**2+((Y-.625)/.10)**2)-1)*.1 if x<.66 else -1.),-(np.sqrt((x-.632)**2+(Y-.640)**2+(z*np.sign(z)-.056)**2)-.023)))
    if x<.52:
        sy=t-(.032+.018*np.clip((x+.6)/.5,0,1)*(x<.33));per=.5+.5*np.cos(2*np.pi*x/.0335);r=np.interp(x,[-1.12,-.6,-.4,.5],[.002,.008,.015,.015])*(.62+.38*per)
        if x>-1.12:
            bone=np.minimum(bone,np.hypot(Y-sy,z)-r)
            if per>.45 and -.6<x<.35:bone=np.minimum(bone,np.maximum(np.abs(z)-.0035,np.maximum(Y-(t-.012),sy-Y)))
    if -.36<x<.33:
        for k,rx in enumerate(RIB):
            u_=np.clip((sy-Y)/.25,0,1);xx=x+(sy-Y)*.62-.16*u_*u_*(sy-Y>0)
            low=b+.02+(.0 if k>3 else .10-.028*k if 0 else 0)+(0.10*(4-k)/4 if k<4 else 0)
            bone=np.minimum(bone,np.maximum(np.maximum(np.abs(xx-rx)-.0052,np.abs(F+.020)-.0042),low-Y))
    if -.52<x<-.30: # pelvis
        for s in(-1,1):bone=np.minimum(bone,seg(p,(-.33,.555,s*.045),(-.46,.455,s*.050),.016,.013,1.6))
    if .10<x<.30:
        for s in(-1,1):bone=np.minimum(bone,seg(p,(.17,.585,s*.062),(.245,.455,s*.080),.020,.012,2.4))
    vol[:,:,i,0]=np.clip(128+f/.05*127,0,255);vol[:,:,i,1]=np.clip(128+bone/.025*127,0,255)
vol.tofile('cuerpo.bin')
import cv2
# prueba: silueta lateral y radiografia
f=vol[...,0]<128;b=vol[...,1]<128
side=np.clip(f.sum(0)*3.2,0,140)+np.clip(b.sum(0)*14,0,115);top_=np.clip(f.sum(1)*2,0,200)
im=np.vstack([side[::-1],top_]).astype(np.uint8)
cv2.imwrite('sil.png',cv2.resize(im,None,fx=3.6,fy=3.6*(.805/224)/(2.02/384),interpolation=cv2.INTER_CUBIC))
print(vol.nbytes/1e6)
