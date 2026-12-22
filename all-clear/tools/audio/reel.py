# VØID_LOOM · ALL CLEAR — sonido del Reel (35 s, mismas marcas que pelicula.html). 4L-CL 0X6E · W41L: 110 BPM, pedal en Re.
# Cierre propio: la sirena de Luhansk, que no se ha parado, llega arriba justo cuando se abre la Ø y se queda sin vueltas con la firma.
import os,sys
from voidlib import *
import voidlib,json;voidlib.rng=rng=np.random.default_rng(110);AQUI=os.path.dirname(os.path.abspath(__file__));OUT=sys.argv[1] if len(sys.argv)>1 else '/tmp'
BPM=110;B=60/BPM;BAR=4*B;S=B/4;FIN=11*BAR;ST=FIN+5.6;D=ST+5.5;n=int(D*SR);t=np.arange(n)/SR;P=36.71
lp=lambda x,f,o=2:signal.sosfilt(signal.butter(o,f,output='sos',fs=SR),x,axis=0);hp=lambda x,f,o=2:signal.sosfilt(signal.butter(o,f,'high',output='sos',fs=SR),x,axis=0)
ENV=lambda p:auto(n,p)
HIT=[('ZAP',2,.45,1.0),('DON',3,.75,.5),('KHA',4,.55,1.189),('DNI',5,.30,.75),('SUM',6,.1,1.0),('CHE',7,-.1,1.335)]
# --- sirena mecánica: el rotor coge vueltas, ondea y al final se para
def sirena(t0,f1,per,ph0=0,sube=1.5):
    d=np.maximum(0,t-t0);r=1-np.exp(-d/sube*2.2);w=.80+.20*np.cos(2*np.pi*d/per+ph0+np.pi*0)
    v=r*w;v=np.where(t<FIN,v,0);k=int(FIN*SR);v[k:]=v[k-1]*np.exp(-(t[k:]-FIN)/1.25);v=signal.lfilter([1-.9995],[1,-.9995],v)
    f=f1*v;p=2*np.pi*np.cumsum(f)/SR;x=np.zeros(n)
    for m,g in((1,1.),(1.2,.8)):
        for h in(1,2,3,4,5,7):x+=g*np.sin(h*p*m+h*.7)/h**1.25*np.clip((1500-f*m*h)/700,0,1)
    a=np.where(d>0,v**1.6,0)*np.where(t<FIN,1,np.clip(1-(t-FIN)/4.6,0,1));chop=1-.25*(.5+.5*np.sin(p/9)) # aire troceado por el rotor
    return np.tanh(x*.8)*a*chop
sir=bus(n,np.float64)
for i,(k,b,pan,m) in enumerate(HIT):
    place(sir,sirena(b*BAR,293.66*m,2*BAR if i%2==0 else 3*BAR,0,1.0+.15*i),0,pan,.26 if m<1.1 else .17)
place(sir,sirena(-6,146.83,4*BAR),0,.85,.24);place(sir,sirena(-6,110.,6*BAR,1.),0,.2,.17)
sir=lp(hp(sir,90),1700)*ENV([(0,.95),(2*BAR,.8),(8*BAR,.66),(10*BAR,.8),(FIN,1.),(D,1)])[:,None]
# --- pedal y Reese
dro=sum(np.sin(2*np.pi*P*k*t*(1+.0007*(k%3-1))+k)/k**.9*np.exp(-((P*k-(230+170*np.sin(2*np.pi*t/19)))/330)**2*(k>2)) for k in range(1,18))
dro=np.stack([dro,np.roll(dro,int(.011*SR))],1)*.10
ntc=np.zeros(n);bn=[0,0,0,0,1,0,-2,0,0,3,1]
for i,s in enumerate(bn):ntc[int(i*BAR*SR):int((i+1)*BAR*SR)]=s
f=2*P*2**(ntc/12);re=sum(signal.sawtooth(2*np.pi*np.cumsum(f*(1+c))/SR+j) for j,c in enumerate((-.006,.0055,.0012)))/3
fc=ENV([(0,120),(3*BAR,200),(5*BAR,360),(8*BAR,650),(9*BAR,420),(FIN,1100),(D,1100)]);l1,l2=lp(re,190),lp(re,950);mx=np.clip((fc-120)/980,0,1);re=np.tanh((l1*(1-mx)+l2*mx)*1.8)
PT=['1001001010110100','1011010011001011','1001101100101101','1010011010010111'];G=np.zeros(n)
for b in range(3,11):
    for s in range(16):G[int((b*16+s)*S*SR):int((b*16+s+1)*S*SR)]=int(PT[(b*3+b//2)%4][s])
G=signal.lfilter(np.ones(150)/150,[1],G);re=np.stack([re,np.roll(re,300)],1)*(G*ENV([(0,0),(3*BAR,.4),(5*BAR,.8),(8*BAR,1),(FIN,1.1),(D,1)]))[:,None]*.17
# --- batería
def k808(tail,sl=0,f=P):
    q=T(min(tail*2.6,3.2));ff=f*(1+3.0*np.exp(-q/.022))*2**(sl/12*np.clip(q/tail,0,1)**2);p=2*np.pi*np.cumsum(ff)/SR;x=np.sin(p)+.42*np.sin(2*p)*np.exp(-q/(.6*tail))+.26*np.sin(3*p)*np.exp(-q/.4)+.16*np.sin(2*np.pi*520*q)*np.exp(-q/.003);x*=np.exp(-q/tail)*(1-np.exp(-q/.0009));x[-1500:]*=np.linspace(1,0,1500);return np.tanh(2*x)
def seco(f=205,d=.085):
    q=T(.4);p=2*np.pi*np.cumsum(f*(.55+.45*np.exp(-q/.028)))/SR;return lp(np.tanh(2.6*np.sin(p+1.8*np.sin(p*1.51)*np.exp(-q/.02)))*np.exp(-q/d)*(1-np.exp(-q/.0006)),1700)
def clic(f):
    q=T(.03);return np.sin(2*np.pi*f*q+2.2*np.sin(2*np.pi*f*1.41*q))*np.exp(-q/.0038)*(1-np.exp(-q/.0004))
def placa(f,d=.5):
    q=T(d*3);return sum(np.sin(2*np.pi*f*r*q+r)*np.exp(-q*(1+.5*i)/d)/(1+i) for i,r in enumerate((1,1.47,2.09,2.56,3.41)))*(1-np.exp(-q/.001))
def hat(d=.02):
    q=T(d*5);x=sum(np.sign(np.sin(2*np.pi*f*q)) for f in(205,304,370,523,540,800));return signal.sosfilt(signal.butter(2,[4200,6800],'band',output='sos',fs=SR),x)*np.exp(-q/d)
dr=bus(n,np.float64);pc=bus(n,np.float64);fx=bus(n,np.float64);kt=[];ev=[]
def K(c,g,tail=.3,sl=0):place(dr,k808(tail,sl)*g,c);kt.append(c);ev.append(['k',round(c,3),g])
KP=[[0,3,7,10.67],[0,2.5,6,11,14],[0,3,5,10,13.5],[0,6,7.5,11,13,14.33]];SN=[[8],[8,15],[8,13.5],[8,11.5]]
for b in range(2,11):
    c=b*BAR;q=np.interp(b,[2,3,5,8,11],[.35,.6,.85,1,1]);v=(b*3+b//4)%4
    if b==2:v=0
    for j,s in enumerate(KP[v]):
        if j and rng.random()>.3+.75*q:continue
        K(c+s*S,(.62 if j else .8)*(.75+.25*q),.26 if j else .55)
    for s in SN[v] if b>2 else [8]:place(dr,seco(205 if s==8 else 262,.09 if s==8 else .05)*(.56 if s==8 else .26),c+s*S,.03);ev.append(['s',round(c+s*S,3),1])
    # clics en 13 contra 16 y charles, con fusas al cerrar
    for i in range(16):
        k=(b*16+i)%13
        if k in(0,3,5,8,10,11) and rng.random()<.35+.6*q:place(pc,clic([1250,1500,1680,1100][k%4])*(.13+.06*(k==0)),c+(i+(.17 if i%2 else 0))*S,.7*np.sin(k*1.9))
        if b>=4 and i%2==0 and rng.random()<.85:place(pc,hat(.05 if i==14 else .016)*(.05+.025*(i%4==2)),c+(i+(.17 if i%4 else 0))*S,.25)
    if b>=4:
        for s in(4.5,12) if b%2 else(5.5,14.5):place(pc,placa([146.8,174.6,220][b%3])*.075,c+s*S,-.5+.3*(b%4))
    if b in(4,7,9,10): # ráfagas de cierre
        m=9 if b>5 else 6
        for r in range(m):place(dr,k808(.09,0,P*(1.5+.06*r))*(.22+.03*r),c+3*B+r*B/m);ev.append(['r',round(c+3*B+r*B/m,3),.4])
# --- cada sirena nueva: aspiración, hueco y golpe
hu=np.ones(n);pre=sir+dro
for i,(k,b,pan,m) in enumerate(HIT+[('ALL',8,0,1),('TOP',10,0,1)]):
    c=b*BAR;L=int(.75*BAR*SR);i0=int(c*SR);z=verb(pre[i0-L:i0][::-1],ir(1.4,2000,seed=20+i),1.,120)[::-1][:L];fx[i0-L:i0]+=z*(np.linspace(0,1,L)[:,None]**3)*.7
    h0=int((c-S*1.0)*SR);hu[h0:i0]=0;place(dr,k808(1.5,-5)*.75,c);kt.append(c);place(fx,placa(73.4*(1+.19*(i%2)),1.3)*.13,c,pan*.5)
    g=pre[i0-int(.4*SR):i0-int(.2*SR)].copy();tt=c+2*S;L0=.13
    for r in range(14):
        m_=min(len(g),int(L0*SR));y=g[:m_];w=np.minimum(1,np.minimum(np.arange(m_),np.arange(m_)[::-1])/80)[:,None];place(fx,np.tanh(y*w*5)*.20*(1-r/16),tt);tt+=L0*(1 if r%5 else 1.5);L0=max(.02,L0*.84)
hu=signal.filtfilt(np.ones(140)/140,[1],hu)
# re-secuenciado del último compás antes del clímax y del corte
sc=sidechain(n,kt,.5,.17);cor=np.where(t<FIN,1,np.exp(-np.clip(t-FIN,0,2)/.004))[:,None]
bat=(dr*.66+pc*1.5)*cor
for b in(7,10):
    a0=int((b*BAR+2*B)*SR);seg=bat[a0:a0+int(2*B*SR)].copy();s_=int(S*SR);o=[0,1,1,1,4,4,2,3]
    for i,j in enumerate(o):
        y=seg[j*s_:(j+1)*s_].copy()
        if i in(5,):y=y[::-1]
        w=np.minimum(1,np.minimum(np.arange(len(y)),np.arange(len(y))[::-1])/70)[:,None];bat[a0+i*s_:a0+i*s_+len(y)]=y*w
sub=np.sin(2*np.pi*P*t)+.35*np.sin(4*np.pi*P*t);sub=np.stack([sub]*2,1)*(ENV([(0,.3),(2*BAR,.5),(8*BAR,.7),(FIN,.7),(FIN+.05,0),(D,0)]))[:,None]*.06
IL=ir(5.6,1800,seed=5);IS=ir(1.1,2400,seed=8);H=hu[:,None]
mel=(sir*2.1*sc**.6+dro*sc*cor+re*sc*cor)*H
# al final: silencio y, solo, el rotor de Luhansk que vuelve a coger vueltas
u=FIN+3.7;ap=ST+.75;d=np.maximum(0,t-u);v=np.where(d>0,1-np.exp(-(d/1.3)**1.7),0);v=np.where(t>ap,np.interp(ap,t,v)*np.exp(-np.maximum(0,t-ap)/1.5),v);p=2*np.pi*np.cumsum(146.83*v)/SR;l=sum(g*np.sin(h*p*m+h)/h**1.25 for m,g in((1,1),(1.2,.8)) for h in(1,2,3,4,5,7))
ul=np.tanh(l)*v**1.5*.42*np.clip((D-.3-t)/1.6,0,1);ul=np.stack([ul*.55,ul],1);ul=lp(hp(ul,80),1600)
place(fx,np.zeros(10),0);fin=bus(n,np.float64);place(fin,k808(1.9,-7)*.85,ap);place(fin,placa(73.4,1.6)*.16,ap,.1);place(fin,seco(160,.12)*.3,ST+1.05,.2)
for k in range(9):place(fin,clic([1100,1250,1500][k%3])*.12,ST+1.5+k*.12,(k%3-1)*.5)
ul=ul+fin+verb(fin,IL,.4,140)
mix=mel+sub*H*sc+fx*cor+bat+verb((sir*1.05+re*.25*cor+fx*cor),IL,.50,150)*(.35+.65*H)+verb(bat,IS,.17,240)
im=k808(2.6,-9)*.8;place(mix,im,FIN);mix+=ul+verb(ul,IL,.25,150)
mix=mix+lp(hp(np.tanh(mix*2.6),260),1900)*.18
mix[-int(.5*SR):]*=np.linspace(1,0,int(.5*SR))[:,None]
mix=master(lp(mix,9500,1),-14,-1.2,lp=9500);sf.write(OUT+'/all-clear_reel.wav',mix,SR,subtype='PCM_24')
open(os.path.join(AQUI,'..','reel-golpes.js'),'w').write('// lo genera tools/audio/reel.py\nexport const GOLPES_REEL = '+json.dumps([[a,b] for k,a,b in ev if k=='k' and a<FIN])+';\n')
print(json.dumps(verify(mix,[(0,2*BAR),(2*BAR,8*BAR),(8*BAR,FIN),(FIN+.5,FIN+3.5),(ST,ST+3)],OUT+'/esp_reel.png'),ensure_ascii=False,default=str));print(D,FIN,ST)
