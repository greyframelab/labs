# esqueleto del tilacino, hueso a hueso, proyectado como en una placa de rayos X (grosor real atravesado)
import numpy as np,cv2,re
from scipy.interpolate import PchipInterpolator as P,CubicSpline
src=open('cuerpo.py').read();ns={}
exec("import numpy as np\nfrom scipy.interpolate import PchipInterpolator as P\n"+'\n'.join(l for l in src.split('\n') if re.match(r'(Xk|top|bot|wid|zc)=',l)),ns);top,bot,wid,zc=ns['top'],ns['bot'],ns['wid'],ns['zc']
SC=2000;PAD=.06;X0,Y0=-1.16-PAD,-.005;WW,HH=int((2.02+2*PAD)*SC),int(.805*SC)   # medio milimetro por pixel
R=np.zeros((HH,WW),np.float32);rg=np.random.default_rng(3)
CR=1.;KC=.78
def pt(p):
    x,y,z=p
    if CR!=1.:x,y,z=.500+(x-.500)*CR,.640+(y-.640)*CR,z*CR
    z=z+float(zc(np.clip(x,-1.12,.818)));return (x+z*.13-X0)*SC,(y-Y0)*SC
def tubo(ps,rs,hueco=.55,dens=1.,out=None,fin=1.):
    global R
    ps=np.array(ps,float);n=len(ps);t=np.linspace(0,1,n);m=max(24,n*14);u=np.linspace(0,1,m)
    q=np.stack([(CubicSpline(t,ps[:,k])(u) if n>2 else np.interp(u,t,ps[:,k])) for k in range(3)],1)
    r=np.interp(u,np.linspace(0,1,len(rs)),rs) if len(rs)<4 else P(np.linspace(0,1,len(rs)),rs)(u);r=r*SC*(CR**.85)
    s=np.array([pt(a) for a in q]);x0,y0=np.floor(s.min(0)-r.max()-3).astype(int);x1,y1=np.ceil(s.max(0)+r.max()+3).astype(int);x0,y0=max(x0,0),max(y0,0);x1,y1=min(x1,WW),min(y1,HH)
    if x1<=x0 or y1<=y0:return
    gy,gx=np.mgrid[y0:y1,x0:x1].astype(np.float32);b=np.zeros(gx.shape,np.float32)
    for i in range(m-1):
        a,d=s[i],s[i+1]-s[i];L=d@d+1e-9;w=np.clip(((gx-a[0])*d[0]+(gy-a[1])*d[1])/L,0,1);rr=r[i]+(r[i+1]-r[i])*w;D2=(gx-a[0]-d[0]*w)**2+(gy-a[1]-d[1]*w)**2
        c=np.sqrt(np.maximum(rr*rr-D2,0))-hueco*np.sqrt(np.maximum((rr*.70)**2-D2,0));b=np.maximum(b,c*(1 if fin==1 else 1+(fin-1)*(i/m)**2))
    R[y0:y1,x0:x1]+=2*b/SC*dens
def largo(a,b,rm,k0=1.9,k1=1.8,cur=0.,dens=1.):  # hueso largo: caña estrecha y extremos anchos
    a,b=np.array(a,float),np.array(b,float);u=np.linspace(0,1,7);n=np.array([-(b-a)[1],(b-a)[0],0]);n/=np.linalg.norm(n)+1e-9
    ps=[a+(b-a)*v+n*cur*np.sin(np.pi*v) for v in u];tubo(ps,[rm*k0,rm*1.42,rm*1.04,rm,rm*1.03,rm*1.36,rm*k1],.80,dens)
# --- columna
def sy(x):return float(top(x))-(.034+.020*np.clip((x+.6)/.4,0,1)*(x<.36)) if x>-.62 else float(np.interp((x+.62)/.5,[-1,0],[(top(-1.12)+bot(-1.12))/2,top(-.62)-.034]))
def ys(x):
    if x>.30:return float(np.interp(x,[.30,.40,.50,.535],[sy(.30),sy(.30)+.012,.628,.640]))
    return sy(x)
def vert(x,l,r,esp,inc,tr=0):
    y=ys(x);dy=(ys(x+.01)-ys(x-.01))/.02;d=np.array([1,dy])/np.hypot(1,dy);a=(x-d[0]*l*.43,y-d[1]*l*.43,0);b=(x+d[0]*l*.43,y+d[1]*l*.43,0)
    tubo([a,((a[0]+b[0])/2,(a[1]+b[1])/2,0),b],[r*1.08,r*.74,r*1.08],.45,.85)
    if esp:tubo([(x-l*.1,y+r*.6,0),(x-l*.1+inc*esp*.6,y+r+esp*.55,0),(x-l*.1+inc*esp,y+r+esp,0)],[l*.24,l*.15,l*.19],.3,.55)
    if tr:
        tubo([(x+l*.30,y+r*.55,0),(x+l*.62,y+r*1.05,0)],[l*.13,l*.10],.2,.8)
        for s in(-1,1):tubo([(x,y,s*r),(x+tr*.5,y-r*.3,s*(r+.03))],[l*.12,l*.07],.2,.6)
x=.505
for k in range(7):l=.040 if k!=1 else .050;vert(x-l/2,l,.0125,[.004,.020,.008,.010,.014,.020,.030][k],[-.3,.1,-.3,-.3,-.3,-.35,-.45][k],.012);x-=l
tubo([(.466,.634,0),(.442,.642,0),(.408,.631,0)],[.0045,.0075,.0036],.35,.6)
for k in range(13):l=.0325;vert(x-l/2,l,.0112,(.041-.0020*k) if k<9 else .020,(-.80 if k<6 else -1.0) if k<9 else (0. if k==9 else .40),.004);x-=l
for k in range(6):l=.0385;vert(x-l/2,l,.0132,.026,.42,.026);x-=l
xs_=x
for k in range(2):l=.034;vert(x-l/2,l,.0135,.018,.1,.012);x-=l
nc=22
for k in range(nc):
    l=(.0268-.0058*(k/nc)+.0090*np.sin(np.pi*k/nc));f=1-k/nc;vert(x-l/2,l,.0032+.0092*f**1.1,.005*max(0,f-.6)*2.5,.2,.016*max(0,f-.6))
    if k<14:tubo([(x-l*.95,ys(x-l)-.010*f,0),(x-l*1.1,ys(x-l)-.010*f-.009*f,0)],[.0026*f+.001,.0016],.2,.8)
    x-=l
    if x<-1.115:break
# --- costillas y esternon
x=.505-.046-6*.040
for k in range(13):
    rx=x-.0325*(k+.5);y0=ys(rx)+.004;c=k/12;low=float(np.interp(k,[0,2,5,8,10,12],[.405,.350,.325,.350,.405,.470]));back=np.interp(k,[0,4,9,12],[.030,.062,.110,.118])
    for s in(-1,1):
        w=float(wid(rx-.03))*np.interp(k,[0,3,12],[.62,.84,.86]);u=np.linspace(0,1,8);ps=[(rx+.006-back*(v**1.25),y0+.012*np.sin(v*7)*(v<.42)-(y0-low)*v**1.12,s*w*np.sin(np.clip(v*1.35+.10,0,1)*np.pi*.62)**.8) for v in u]
        tubo(ps,[.0046,.0034,.0032,.0033,.0036,.0040,.0042,.0036],.30,1.75,fin=.6)
        if k<9:e=ps[-1];tx=.262-.030*k*.92;tubo([e,(e[0]*.55+tx*.45-.004,min(e[1],.318)-.012+.0*k,e[2]*.7),(tx,.312-.004*(k<2),s*.008)],[.0034,.0030,.0028],.2,.45)
for k in range(7):tubo([(.268-.032*k,.311,0),(.243-.032*k,.309,0)],[.0062,.0050,.0062],.4,.75)
# --- cintura escapular y pelvis
def lamina(pol,dens,z,ro=9):
    global R
    m=np.zeros((HH,WW),np.float32);q=np.array([pt((a,b,z)) for a,b in pol]);t=np.linspace(0,1,len(q)+1);cs=CubicSpline(t,np.vstack([q,q[:1]]),bc_type='periodic')(np.linspace(0,1,160));cv2.fillPoly(m,[np.round(cs*8).astype(np.int32)],1.,cv2.LINE_AA,3)
    e=m-cv2.GaussianBlur(m,(0,0),ro);R+=dens*(m*.55+np.clip(e,0,1)*m*1.0)
for s in(-1,1):
    lamina([(.095,.560),(.112,.588),(.160,.602),(.186,.590),(.214,.548),(.238,.505),(.258,.476),(.250,.456),(.226,.470),(.176,.508),(.124,.532)],.0075,s*.078)
    tubo([(.132,.580,s*.088),(.180,.540,s*.098),(.236,.486,s*.100),(.262,.470,s*.096)],[.0018,.0036,.0042,.0050],.2,1.);tubo([(.262,.470,s*.090),(.282,.440,s*.050)],[.0022,.0012],.1,.8)
    lamina([(-.300,.586),(-.285,.560),(-.345,.515),(-.385,.482),(-.400,.462),(-.420,.470),(-.415,.500),(-.360,.560),(-.322,.592)],.0070,s*.048);tubo([(-.31,.574,s*.05),(-.36,.522,s*.052),(-.405,.480,s*.055)],[.0070,.0065,.0120],.5,.8)
    tubo([(-.408,.474,s*.054),(-.460,.468,s*.050),(-.515,.448,s*.044),(-.540,.424,s*.030),(-.520,.404,s*.014),(-.468,.400,s*.007),(-.420,.418,s*.018),(-.400,.452,s*.044)],[.0105,.0070,.0092,.0098,.0072,.0060,.0062,.0092],.5,.85)
    lamina([(-.505,.452),(-.545,.430),(-.530,.402),(-.500,.402),(-.506,.425)],.0050,s*.030,6)
# --- patas
def dedos(x,y,z,l1,k,n=4):
    for j in range(n):
        o=(j-(n-1)/2);z1=z+o*.0095;a=(x+.004*o,y,z+o*.0055);b=(x+l1,y*.36+.010,z1);largo(a,b,.0033,1.6,1.55);c=(b[0]+.021*k,b[1]-.004,z1*1.0);largo(b,c,.0028,1.6,1.35);d=(c[0]+.014*k,.0105,z1);largo(c,d,.0025,1.5,1.2);tubo([d,(d[0]+.010,.0100,z1),(d[0]+.019,.0035,z1)],[.0030,.0022,.0004],.1,1.)
def carpo(x,y,z,n,r,dx,dy):
    for j in range(n):tubo([(x+rg.uniform(-dx,dx),y+rg.uniform(-dy,dy),z+rg.uniform(-.010,.010))]*2+[(x+rg.uniform(-dx,dx),y+rg.uniform(-dy,dy),z)],[r*rg.uniform(.8,1.1)]*2,.5,.55)
for z,a in((.074,.045),(-.074,-.060)):
    H_=(.250,.462,z*1.08);E=(.196,.318,z*1.02);C=(.243+a-.002,.098,z)
    tubo([(H_[0]-.004,H_[1]+.002,z),(H_[0]+.004,H_[1]-.004,z)],[.0165,.0150],.55);largo(H_,E,.0098,1.55,1.75,-.010);R_=(E[0]+.006,E[1]-.010,z);largo(R_,C,.0066,1.6,1.75,.007)
    tubo([(E[0]-.026,E[1]+.020,z),(E[0]-.014,E[1]-.004,z),(E[0]+.004+a*.30,.225,z*1.03),(C[0]-.012,C[1]+.004,z*1.05)],[.0090,.0098,.0056,.0042],.6,.9)
    carpo(C[0]+.003,C[1]-.014,z,7,.0066,.010,.007);tubo([(C[0]-.012,C[1]-.012,z),(C[0]-.026,C[1]-.022,z)],[.0050,.0062],.4,.8);dedos(C[0]+.008,C[1]-.026,z,.030,1.,5)
for z,a in((.080,-.05),(-.080,.075)):
    h=(-.402,.474,z*.74);K=(-.315+a*.40,.300,z*.98);T_=(-.462+a,.156,z)
    tubo([(h[0]-.002,h[1],z*.70),(h[0]+.003,h[1]-.004,z*.74)],[.0150,.0140],.5);largo((h[0]-.012,h[1]-.012,z*.86),K,.0108,1.6,1.80,.012)
    tubo([(K[0]+.021,K[1]+.012,z),(K[0]+.022,K[1]-.004,z)],[.0062,.0056],.4);largo((K[0]-.002,K[1]-.020,z),T_,.0088,1.9,1.55,.010);tubo([(K[0]-.017,K[1]-.030,z*1.1),((K[0]+T_[0])/2-.012,(K[1]+T_[1])/2-.006,z*1.12),(T_[0]-.010,T_[1]+.004,z*1.1)],[.0055,.0030,.0052],.5,.9)
    tubo([(T_[0]-.021,T_[1]+.012,z),(T_[0]-.014,T_[1]-.002,z),(T_[0]-.004,T_[1]-.022,z)],[.0088,.0082,.0076],.45);tubo([(T_[0]+.002,T_[1]-.012,z),(T_[0]+.010,T_[1]-.018,z)],[.0095,.0088],.5);carpo(T_[0]+.008,T_[1]-.036,z,6,.0062,.008,.006);dedos(T_[0]+.014,T_[1]-.052,z,.040,1.)
# --- craneo
CR=KC
def linea(ps,r,d=1.,h=.2,z=0):tubo([(a,b,z) for a,b in ps],r if isinstance(r,list) else [r]*2,h,d)
# perfil medido sobre un craneo real visto de lado (Smithsonian, USNM; foto en Animal Diversity Web): cresta hacia atras, frente alta y escalon hasta el morro
PER=[(.499,.661),(.512,.671),(.530,.680),(.552,.687),(.578,.692),(.612,.694),(.640,.692),(.657,.685),(.676,.675),(.700,.664),(.728,.652),(.757,.643),(.786,.632),(.802,.624),(.812,.606),(.811,.592)]
lamina(PER+[(.790,.587),(.750,.585),(.706,.584),(.668,.590),(.640,.594),(.600,.592),(.560,.594),(.520,.596),(.508,.606),(.503,.630)],.0120,0,16)                     # paredes del craneo
lamina([(.668,.672),(.700,.661),(.745,.645),(.785,.630),(.806,.618),(.811,.598),(.780,.588),(.730,.585),(.690,.585),(.664,.594),(.657,.620),(.660,.650)],.0085,0,11)     # maxilar y premaxilar
lamina([(.506,.650),(.530,.669),(.566,.678),(.604,.674),(.624,.655),(.620,.628),(.596,.611),(.556,.606),(.522,.614),(.508,.630)],.0052,0,12)                            # caja del cerebro
lamina([(.632,.684),(.652,.680),(.668,.669),(.664,.655),(.645,.655),(.631,.668)],-.0052,0,5)                                                                           # seno frontal: aire
lamina([(.680,.655),(.712,.647),(.752,.636),(.786,.624),(.794,.612),(.770,.604),(.722,.604),(.686,.612),(.674,.634)],-.0068,0,9)                                        # cavidad nasal: aire
linea(PER[:8],[.0040,.0050,.0052,.0046,.0040,.0036,.0034,.0036],1.25);linea(PER[7:14],[.0036,.0034,.0032,.0030,.0028,.0028,.0024],1.25);linea([(.662,.676),(.700,.656),(.745,.640),(.788,.627)],[.0014,.0016,.0014,.0012],1.)   # cresta, frente y nasales
linea([(.502,.660),(.504,.636),(.509,.612),(.520,.598)],[.0042,.0036,.0046,.0056],1.05);linea([(.512,.655),(.514,.634),(.520,.616)],.0016,.8)                              # occipital
linea([(.655,.688),(.650,.668),(.636,.652),(.630,.628),(.642,.604)],[.0022,.0026,.0030,.0026,.0022],.9);linea([(.648,.668),(.660,.648),(.664,.624),(.658,.602)],[.0014,.0024,.0024,.0014],1.)            # pared de la orbita y lamina cribosa
linea([(.560,.594),(.610,.592),(.650,.594),(.690,.592),(.740,.590),(.790,.592),(.808,.596)],[.0030,.0032,.0036,.0038,.0036,.0036,.0042],1.25);linea([(.672,.606),(.720,.600),(.770,.599),(.802,.601)],.0015,1.)   # paladar y vomer
linea([(.630,.600),(.616,.586),(.609,.582)],[.0036,.0028,.0016],.9)                                                                                                     # pterigoides
for k in range(9):   # cornetes: laminas finas enrolladas dentro de la nariz
    v=k/8;y0=.650-.038*v;linea([(.666,y0),(.690,y0+.004-.006*v),(.722,y0-.006+.004*np.sin(k*2.1)),(.752-.010*(k%3),y0-.014+.008*v)],[.0009,.0013,.0011,.0006],.95,.1)
for s in(-1,1):
    tubo([(.512,.604,s*.016),(.502,.598,s*.016)],[.0078,.0072],.4);tubo([(.513,.600,s*.026),(.518,.588,s*.027)],[.0046,.0024],.3,.8)                                       # condilo y apofisis
    tubo([(.549,.604,s*.022),(.562,.609,s*.020)],[.0098,.0088],.10,1.15);tubo([(.553,.592,s*.028),(.561,.586,s*.028)],[.0096,.0090],.62,.9)                               # peñasco y bulla
    tubo([(.541,.598,s*.046),(.539,.611,s*.054),(.549,.626,s*.063),(.572,.633,s*.069),(.602,.630,s*.070),(.630,.620,s*.064),(.654,.610,s*.054),(.682,.606,s*.042)],[.0050,.0068,.0074,.0070,.0074,.0084,.0090,.0070],.38,.95)   # arco cigomatico
    tubo([(.541,.606,s*.050),(.543,.592,s*.048)],[.0054,.0028],.3,.8)                                                                                                   # apofisis postglenoidea
    a=np.linspace(-.5,4.3,11);tubo([(.652+.0185*np.cos(t),.640+.0170*np.sin(t),s*.040) for t in a],[.0014,.0026,.0028,.0016],.2,.9)                                         # borde de la orbita, abierto por detras
    a=np.linspace(0,2*np.pi,10);tubo([(.692+.0062*np.cos(t),.6165+.0044*np.sin(t),s*.036) for t in a],[.0015]*4,.1,1.1)                                                     # agujero infraorbitario
    def raiz(x,y,l,r,z,inc=0,ab=1):tubo([(x,y,z),(x+inc*.5,y+ab*l*.55,z),(x+inc,y+ab*l,z)],[r,r*.72,r*.26],.42,1.15)
    def diente(x,y,l,r,z,inc=0,ab=-1):tubo([(x,y-ab*.007,z),(x+inc*.4,y+ab*l*.45,z),(x+inc,y+ab*l,z)],[r*.72,r,r*.22],.15,1.55)
    q=s*.030
    for k,xm in enumerate((.655,.672,.690,.707)):diente(xm-.004,.577,.0115,.0058,q);diente(xm+.004,.577,.0088,.0046,q);raiz(xm-.005,.586,.0150,.0026,q,-.0012);raiz(xm+.005,.586,.0140,.0024,q,.0010)
    for k,xm in enumerate((.722,.736,.750)):diente(xm,.578,.0098-.001*k,.0045,q*.9);raiz(xm-.003,.586,.0120,.0020,q*.9,-.001);raiz(xm+.003,.586,.0115,.0020,q*.9,.0008)
    diente(.777,.580,.036,.0062,s*.020,-.006);tubo([(.778,.583,s*.021),(.774,.600,s*.023),(.762,.616,s*.024),(.748,.625,s*.024)],[.0062,.0060,.0044,.0016],.45,1.15)
    for k in range(4):diente(.792+.0045*k,.585,.0092,.0024,s*(.014-.003*k),.002)
    # mandibula
    J=lambda u:(float(np.interp(u,[0,.25,.6,1],[.558,.612,.690,.782])),float(np.interp(u,[0,.25,.6,1],[.562,.526,.497,.487])))
    tubo([(*J(u),s*(.042-.030*u)) for u in np.linspace(0,1,8)],[.0066,.0112,.0128,.0126,.0118,.0108,.0094,.0068],.50,.85)
    tubo([(.560,.566,s*.046),(.551,.572,s*.046)],[.0070,.0066],.3);tubo([(.580,.552,s*.045),(.594,.578,s*.047),(.590,.606,s*.046)],[.0100,.0078,.0032],.45,.75);tubo([(.566,.552,s*.044),(.545,.538,s*.040)],[.0058,.0022],.3,.8)
    up=lambda u:(J(u)[0],J(u)[1]+.0115)
    for u in(.36,.44,.52,.60):x_,y_=up(u);diente(x_-.004,y_,.0105,.0054,s*.026,0,1);diente(x_+.005,y_,.0080,.0044,s*.026,0,1);raiz(x_-.005,y_-.002,.0130,.0022,s*.026,-.001,-1);raiz(x_+.005,y_-.002,.0130,.0022,s*.026,.001,-1)
    for u in(.67,.735,.80):x_,y_=up(u);diente(x_,y_,.0090,.0042,s*.020,0,1)
    x_,y_=up(.90);diente(x_,y_,.030,.0058,s*.014,.007,1)
    for k in range(3):diente(.783+.0038*k,.497,.0075,.0022,s*(.010-.003*k),.002,1)
CR=1.;R=np.maximum(R,0);tr=np.random.default_rng(8).random((HH//5,WW//5)).astype(np.float32);tr=cv2.resize(cv2.GaussianBlur(tr,(0,0),1.),(WW,HH),interpolation=cv2.INTER_CUBIC);tr=(tr-tr.mean())/tr.std();R*=np.clip(1+.075*tr,.7,1.3)
np.save('hueso2.npy',cv2.GaussianBlur(R,(0,0),.9))
c=np.load('carne.npy');c=cv2.resize(c,(WW,HH),interpolation=cv2.INTER_CUBIC)
gy,gx=np.mgrid[0:HH,0:WW].astype(np.float32);xm,ym=gx/SC+X0,gy/SC+Y0;t=np.clip((xm-.36)/.20,0,1);t=t*t*(3-2*t);f=1/(1+t*(KC-1));zx=np.where(xm>.50,.50+(xm-.50)/KC,xm);c=cv2.remap(c,((zx-X0)*SC).astype(np.float32),((.640+(ym-.640)*f-Y0)*SC).astype(np.float32),cv2.INTER_LINEAR)
np.save('carne2.npy',np.maximum(cv2.GaussianBlur(c,(0,0),2.2),0))
v=np.clip(c*2.2,0,.42)+np.clip(R*24,0,1.3);cv2.imwrite('rx2.png',cv2.resize((np.clip(v/1.5,0,1)[::-1]**.8*255).astype(np.uint8),None,fx=.5,fy=.5,interpolation=cv2.INTER_AREA))
