"""STILL SEEN · sonido de cada animal: drones oscuros y glitch ambient, sin pulso (ficha ref-access-to-arasaka).
Lo que suena tras la muerte es el sonido del animal vivo, estirado (congelado espectral) y roto por los registros reales.
Capas: loops tierra/pad de BLIND SPOT, pads de Surge XT (banco de DAEMON) y sintesis propia. python3 sonido.py partituras.json salida/ id"""
import json,subprocess,sys,os,zlib,numpy as np
from scipy import signal
from voidlib import *
AQ=os.path.dirname(os.path.abspath(__file__));LAB=AQ+'/../../';OUT,ID=sys.argv[2],sys.argv[3];S=json.load(open(sys.argv[1]))[ID]
# semitonos de la tonica · dos tierras y dos pads de BLIND SPOT · cuatro pads de Surge XT · brillo de lo vivo (Hz)
# todos los pads y la primera tierra estan en Sol#, medido: por eso pueden mezclarse y transportarse juntos
PAL={'thylacinus':(0,'c3/earthD','earthB','c3/padE','c3/padC',('4m','1b2','3m','8five'),1500),
'ectopistes':(-3,'c3/earthA','earthC','c3/padA','c3/padD',('0m','2sus','5sus','6five'),1900),
'raphus':(2,'c3/earthF','earthE','c3/padB','c3/padC2',('9m','3b2','1m','4five'),1300),
'ecnomiohyla':(-5,'c3/earthD','earthF','c3/padD','c3/padE3',('10sus','7b2','0five','2five'),1700),
'pinguinus':(-1,'c3/earthF3','earthA2','c3/padE2','c3/padC3',('5b2','4m','9m','0five'),1250),
'equus':(3,'c3/earthF2','earthD','c3/padA2','c3/padB2',('1m','6five','3m','2sus'),1400),
'conuropsis':(-2,'c3/earthA','earthC2','c3/padA3','c3/padD2',('2five','10sus','4five','5sus'),2100),
'hydrodamalis':(-7,'c3/earthF3','earthE3','c3/padB2','c3/padE2',('0m','1b2','9m','4m'),950),
'chelonoidis':(1,'c3/earthF2','earthB2','c3/padD2','c3/padB',('3m','5b2','8five','1m'),1200),
'neomonachus':(-4,'c3/earthD','earthF3','c3/padC2','c3/padA2',('7b2','0m','6five','3b2'),1050),
'moho':(4,'c3/earthA','earthD2','c3/padB3','c3/padA2',('5sus','2sus','10sus','8five'),2300),
'incilius':(-6,'c3/earthF','earthB3','c3/padE','c3/padB3',('4five','3b2','0five','2five'),1600)}
SEMI,E1,E2,P1,P2,SX,BR=PAL[ID];SEED=zlib.crc32(ID.encode())%100000;RT=2**(SEMI/12)
D=S['dur']+1.;N=int(D*SR);M=S['muere'];A=S['ini'];F=S['fin'];TP=S['tp'] or A+2.6;PI=(S['pico'][0]+S['pico'][1]*.7) if S['pico'] else A+(F-A)*.45;B=max(min((PI+F)/2,F-1.5),A+6);tt=np.arange(N)/SR;rg=np.random.default_rng(SEED)
hay=any(g['t']>=M and not g['v'] for g in S['g'])
G=51.913*RT;HALL=ir(9.,1700,.04,5);B0=LAB+'blind-spot/snd/'
def lp(x,f,o=4):return signal.sosfilt(signal.butter(o,f,'low',fs=SR,output='sos'),x,axis=0)
def hp(x,f,o=2):return signal.sosfilt(signal.butter(o,f,'high',fs=SR,output='sos'),x,axis=0)
def bs(n):return np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',B0+n+'.mp3','-ac','2','-ar',str(SR),'-f','f32le','-'],capture_output=True).stdout,np.float32).reshape(-1,2)[:int(9*SR)].astype(np.float64)
E=lambda P,V:np.interp(tt,P,V)[:,None]
def loop(n,rate):
    rate*=RT if rate else 1;x=bs(n);L=len(x);m=int(L/rate);y=np.stack([np.interp(np.arange(m)*rate,np.arange(L),x[:,c]) for c in(0,1)],1);o=np.zeros((N,2));X=int(2.4*SR);w=np.ones(m);w[:X]=np.sin(np.linspace(0,np.pi/2,X));w[-X:]=np.cos(np.linspace(0,np.pi/2,X));y*=w[:,None];p=-X
    while p<N:
        a=max(p,0);e=min(p+m,N)
        if e>a:o[a:e]+=y[a-p:e-p]
        p+=m-X
    return o
def estira(x,k,win=.42,seed=1):  # congelado espectral: conserva el color y borra todo ataque
    W=int(win*SR)//2*2;h=W//4;w=np.hanning(W);r=np.random.default_rng(seed);n=int(len(x)*k)//h;o=np.zeros((n*h+W,2))
    for i in range(n):
        p=int(i*h/k);s=x[p:p+W]
        if len(s)<W:s=np.pad(s,((0,W-len(s)),(0,0)))
        for c in(0,1):Z=np.fft.rfft(s[:,c]*w);o[i*h:i*h+W,c]+=np.fft.irfft(np.abs(Z)*np.exp(2j*np.pi*r.random(len(Z))),W)*w
    return o/1.5
def rampa(L,a,b):
    e=np.ones(L);i=min(L,int(a*SR));j=min(L,int(b*SR));e[:i]*=np.sin(np.linspace(0,np.pi/2,i))**2;e[-j:]*=np.cos(np.linspace(0,np.pi/2,j))**2;return e[:,None]
def pon(o,x,t,g=1.,pan=0.):
    i=int(t*SR);
    if i<0 or i>=N:return
    l=min(len(x),N-i);o[i:i+l]+=x[:l]*g*np.array([np.cos((pan+1)*np.pi/4),np.sin((pan+1)*np.pi/4)])*1.41
XX=lambda l:list(np.maximum.accumulate(np.array(l,float)+np.arange(len(l))*1e-4))
nz=lambda x:x/(np.sqrt((x**2).mean())+1e-9)
eD,eB,pE,pC=[nz(loop(*q)) for q in((E1,.5),(E2,.25),(P1,.5),(P2,.5))]
# Surge XT (banco de DAEMON), a media velocidad y congelado
def bk(n,r):
    x=np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',LAB+'daemon/bank/pad'+n+'_44.mp3','-ac','2','-ar',str(SR),'-f','f32le','-'],capture_output=True).stdout,np.float32).reshape(-1,2).astype(np.float64);r*=RT;m=int(len(x)/r);return np.stack([np.interp(np.arange(m)*r,np.arange(len(x)),x[:,c]) for c in(0,1)],1)
def sg(n,r,sd):x=bk(n,r)[int(.6*SR):];return nz(estira(x,(D+1)/(len(x)/SR),.5,sd))[:N]
sA,sB,sC=sg(SX[0],.5,SEED+21),sg(SX[1],.5,SEED+22),sg(SX[2],.5,SEED+23)
# dron propio: aditivo con formante que barre, sombra de segunda menor
dr=np.zeros((N,2))
for k in range(1,17):
    fo=np.exp(-((k-(4.5+3*np.sin(2*np.pi*tt/29+.6)))/1.9)**2)+.55/k
    for c in(0,1):dr[:,c]+=np.sin(2*np.pi*G/2*k*(1+(c-.5)*.0013)*tt+.5*np.sin(2*np.pi*tt/(11+k*1.7))+rg.random()*6.3)*fo/k**.5
for m_,g in((1,.30),(6,.16)):dr+=(np.sin(2*np.pi*G*2*2**(m_/12)*tt+np.sin(2*np.pi*tt/9))*g*(.5+.5*np.sin(2*np.pi*tt/17+m_)))[:,None]
dr=nz(lp(dr,1100));ca=np.where(tt<M,0,-1*np.clip((tt-M)/3.2,0,1)+np.clip((tt-A-4)/6,0,1));sb=np.tanh(1.5*np.sin(2*np.pi*np.cumsum(G/2*2**(ca/12))/SR)+.5*np.sin(2*np.pi*np.cumsum(G*2**(ca/12))/SR))[:,None]
# VIVO: calido, respira sin compas
vivo=lp(pE*.8+pC*.55+eD*.5,BR)*(.80+.20*np.sin(2*np.pi*tt/4.7-1.2)*np.sin(2*np.pi*tt/7.9+.4))[:,None]
mv=int(M*SR);tm=1.5;n=int(tm*SR);u=np.arange(n)/n;pos=mv-n*.0+np.cumsum((1-u)**1.7)   # la cinta se para al morir
v=vivo.copy();v[mv:]=0
for c in(0,1):v[mv:mv+n,c]=np.interp(pos,np.arange(N),vivo[:,c])*(1-u)**.6
v*=E([0,.03,2,M],[.55,.7,.9,1.05])
# FANTASMA: el mismo sonido vivo, estirado
fan=nz(estira(vivo[:mv],(D-M+1)/M,seed=3))[:N-mv];f2=np.zeros((N,2));f2[mv:mv+len(fan)]=fan
z=nz(estira(vivo[int(1*SR):int(4*SR)],8,.18,5));o12=np.stack([np.interp(np.arange(len(z)//1)*1.4983,np.arange(len(z)),z[:,c],right=0) for c in(0,1)],1)
den=np.zeros(N)
for g in S['g']:
    if g['t']>=M:i=int(g['t']*SR);d=np.arange(N-i)/SR;den[i:]+=(1-np.exp(-d/.5))*np.exp(-d/2.2)
den=np.clip(den/min(21,max(6,den.max())),0,1)**.7*(1 if hay else 0)
fant=lp(f2,1900)*E([0,M+.6,A+.5,B,F,D],[0,0,.34,.5,.42,.3])*(1+1.5*den)[:,None]
dst=np.tanh(hp(f2*.8+eB*.7,80)*1.6);dst=lp(dst,1500)*(den**1.3)[:,None]*1.0
# GLITCH: cada registro rasga un trozo de la textura. Sin rejilla: entrada blanda, duracion y sitio irregulares
gl=np.zeros((N,2));bank=[lp(vivo[:mv],2600),z,o12[:int(12*SR)],sB,sC,nz(bk(SX[3],1.))]
for g in S['g']:
    if g['t']<0:continue
    vi=bool(g['v']);t0=g['t']+rg.gamma(1.6,.10)*(0 if vi else 1)
    if (g['j']>6 and rg.random()<.45) or (g['j']>40 and rg.random()<.6) or (vi and g['j']>3):continue
    q=bank[rg.integers(0,6)];L=int(rg.uniform(.35,1.7)*SR);p=rg.integers(0,len(q)-L);r=rg.choice([.5,.749,1.,1.,1.4983]);m=int(L/max(r,1))
    x=np.stack([np.interp(np.arange(m)*r,np.arange(L),q[p:p+L,c]) for c in(0,1)],1);x=x/(np.sqrt((x**2).mean())+1e-6)
    pon(gl,x*rampa(len(x),rg.uniform(.05,.30),rg.uniform(.2,.9)),t0,(.10 if vi else .22)/(1+g['n']*.035),rg.uniform(-.8,.8))
def roto(src,t0,du,seed,g):  # bufer que se atasca: trozos de largo desigual, cada vez mas lentos
    r=np.random.default_rng(seed);i=int(t0*SR);o=[];a=i-int(.3*SR);L=r.uniform(.018,.05)
    while sum(map(len,o))<du*SR:
        n=int(L*SR);x=src[a:a+n].copy();x*=rampa(n,.003,.004)
        if r.random()<.3:x=x[::-1]
        o+=[x,np.zeros((int(r.exponential(.018)*SR),2))];L*=r.uniform(.82,1.42);L=min(L,.19)
        if r.random()<.25:a+=int(r.uniform(-.06,.06)*SR)
    y=np.concatenate(o)[:int(du*SR)];y*=rampa(len(y),.01,.25);return y*g
cama=lp(sB*.5+f2*.6+eB*.5+dst*.5+pC*.35,2600);c2=lp(vivo,2400)
EV=[(M+.05,.55,2,.7),(F+.28,.7,10,.42)]+([(TP+.1,.6,3,.75),(PI,.95,7,.95)]+[(t,float(rg.uniform(.3,.7)),4+k,.62) for k,t in enumerate(TP+3+np.cumsum(rg.uniform(2.2,5.2,9))) if t<F-1 and abs(t-PI)>1.2] if hay else [(A+(F-A)*.55,.5,5,.35)])
ev=[(c2,M-.42,.42,1,.55)]+[(cama,t,d,s,g) for t,d,s,g in(EV)]
for s,t,d,k,g in ev:y=roto(s,t,d,k,g);pon(gl,y,t,1.,(k*37%10)/9-.5)
# polvo digital, irregular y muy bajo
for t in np.cumsum(rg.exponential(.17 if hay else .42,300)):
    if t>D-1:break
    n=int(.012*SR);x=np.arange(n)/SR;w=np.sin(2*np.pi*rg.uniform(500,1500)*x)*np.exp(-x/.0022);pon(gl,np.stack([w,w],1),t,.10*rg.random()**2*(.5+den[int(t*SR)]),rg.uniform(-.9,.9))
# la muerte: grave que entra desde atras y cae, sin golpe
x=np.arange(int(5.5*SR))/SR;bo=np.tanh(1.8*np.sin(2*np.pi*np.cumsum(G/2*(1+.9*np.exp(-x/.5)))/SR))*np.minimum(1,(x/.10)**1.5)*np.exp(-x/1.5);hu=np.zeros((N,2));pon(hu,np.stack([bo,bo],1),M,.95)
r9=np.zeros((int(4*SR),2));r9[:int(.03*SR)]=rg.normal(0,1,(int(.03*SR),2));re=lp(verb(r9,HALL,1.),700)[::-1].copy();re/=np.abs(re).max();
for t,g in(((PI,.55),(F+.3,.38)) if hay else ((F+.3,.30),)):pon(hu,re*np.linspace(0,1,len(re))[:,None]**2,t-4,g)
# cierre propio: el sonido vivo vuelve un instante, muy lejos, y se apaga
ci=np.zeros((N,2));y=lp(vivo[int(2*SR):int(5.2*SR)],620);pon(ci,y*rampa(len(y),1.2,1.8),F+.9,.5)
mix=v*.36+eD*.16*E([0,M,M+1.5,A+2,B,D],[.5,.5,.25,.8,1,.8])+eB*.15*E(XX([0,M,A,A+9,B,F,D]),[.3,.3,.7,1.3,1.1,.8,.6])+dr*.115*E(XX([0,M,M+2,A,A+9,B,F,D]),[.45,.5,.35,.9,1.35,1.2,1.,.8])+sb*.15*E(XX([0,M,M+.3,A,A+9,B,F,D]),[.45,.6,.2,.75,1.05,.9,.75,.5])+lp(sA,1300)*.13*E(XX([0,M,M+2,A+1,A+9,B,F,D]),[.35,.4,.25,.8,1.1,1.1,.9,.6])+lp(sB,1700)*.12*E(XX([0,A,A+4,A+9,B,B+4,D]),[0,0,.7,1.2,.8,.2,0])+lp(sC,1500)*(.055*den)[:,None]+fant*.15+dst*.24+gl*.52+hu*.42+ci*.4
mix=mix+verb(mix*.10+gl*.32+hu*.10+ci*.5,HALL,.9)[:N];mix=mix-.25*signal.sosfiltfilt(signal.butter(2,[180,420],'band',fs=SR,output='sos'),mix,axis=0)
sh=signal.sosfiltfilt(signal.butter(1,520,'high',fs=SR,output='sos'),mix,axis=0);mix=mix-.38*sh
if not hay:mix*=E([0,M+2,A+2,F-2,F+1,D],[1,1,.62,.40,.55,.5])
mix*=E([0,.25,D-1.8,D-.6,D],[0,1,1,0,0]);y=master(mix,-15.5 if hay else -16.5,-1.2,130,8000);w=OUT+'/'+ID+'.wav';sf.write(w,y,SR,subtype='PCM_24');subprocess.run(['ffmpeg','-v','error','-y','-i',w,'-c:a','libmp3lame','-b:a','160k',OUT+'/'+ID+'.mp3'],check=True)

def m(a,b):
    q=y[int(a*SR):int(b*SR)];P=np.abs(np.fft.rfft(q.mean(1)*np.hanning(len(q))))**2;f=np.fft.rfftfreq(len(q),1/SR);e=lambda l,h:round(float(10*np.log10(P[(f>=l)&(f<h)].sum()/P.sum()+1e-12)),1);return round(float(20*np.log10(np.sqrt((q**2).mean())+1e-9)),1),e(20,60),e(60,250),e(250,2000),e(2000,6000)
h=480;q=np.log(np.sqrt((y[:len(y)//h*h].mean(1).reshape(-1,h)**2).mean(1))+1e-4);o=np.maximum(np.diff(q),0);o=o[int(A*100):int(F*100)];o=o-o.mean();c=np.correlate(o,o,'full')[len(o)-1:];c/=c[0]
print(ID,round(D,1),'vivo',m(0,M),'despues',m(A,F),'cierre',m(F,D-1.6),'periodicidad',round(float(c[12:90].max()),2),'pico',round(float(np.abs(y).max()),2),'nan',bool(np.isnan(y).any()),flush=True)
