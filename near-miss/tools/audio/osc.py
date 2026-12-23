# NEAR MISS · NM-3 0X56 · D3BR1S — dark ambient glitch. Ficha: Access to Arasaka. 86 BPM, pedal en Re#, desvíos a Mi (2.ª menor) y La (tritono).
# La atmósfera es el instrumento: el glitch sale de trocear, congelar y frenar el propio dron, el coro y la chapa. Casi sin batería.
import sys,glob; sys.path.insert(0,'.'); sys.path.insert(0,(glob.glob('/root/.claude/skills/synced/*/void-loom-idm-quirurgico/scripts') or ['.'])[0])
import numpy as np, voidlib as L, soundfile as sf, json
from voidlib import *; from scipy import signal
r=np.random.default_rng(2251); L.rng=np.random.default_rng(2251)
BPM=86; b=60/BPM; bar=4*b; st=b/4; F=38.891
def lp(x,f,o=2): return signal.sosfilt(signal.butter(o,f/(SR/2),output='sos'),x,axis=0)
def hp(x,f,o=2): return signal.sosfilt(signal.butter(o,f/(SR/2),'high',output='sos'),x,axis=0)
def bp(x,a,c,o=2): return signal.sosfilt(signal.butter(o,[a/(SR/2),c/(SR/2)],'band',output='sos'),x,axis=0)
IR1=ir(7,1500,.025,3); IRs=ir(1.1,2600,.006,5)
def st2(x,p=0.): a=(p+1)*np.pi/4; return np.stack([x*np.cos(a),x*np.sin(a)],1)
def dron(D,f=F,brillo=0.,per=43.):   # aditivo con formante que respira
    n=int(D*SR); t=np.arange(n)/SR; o=np.zeros((n,2)); fc=190+110*np.sin(2*np.pi*t/per+1)+brillo
    for k in range(1,26):
        for c in range(2):
            fr=f*k*(1+(r.random()-.5)*.004); e=np.exp(-((f*k-fc)/(130+5*k))**2)+(3.6 if k==1 else 1.4 if k==2 else 0); o[:,c]+=np.sin(2*np.pi*fr*t+r.random()*6.28)*e/k**.5*(1+.45*np.sin(2*np.pi*t*(.04+.017*k)+c*1.3+k))
    return o
def coro(D,notas,at=2.,re=2.):   # voces: pulso glotal suave por tres formantes oscuros
    n=int(D*SR); t=np.arange(n)/SR; o=np.zeros((n,2))
    for m in notas:
        for v in range(5):
            f=hz(m)*2**((r.random()-.5)*.28/12)*(1+.0035*np.sin(2*np.pi*(4.1+r.random())*t+r.random()*6)*np.minimum(1,t/3)); p=np.cumsum(f)/SR+r.random(); x=(2*(p%1)-1); x=np.tanh(1.4*x)*(.8+.2*np.sin(2*np.pi*t*(.07+.05*r.random())+v)); a=(r.uniform(-.9,.9)+1)*np.pi/4; o[:,0]+=x*np.cos(a); o[:,1]+=x*np.sin(a)
    y=bp(o,280,470)*1.+bp(o,560,820)*.55+bp(o,1500,2100)*.10+lp(o,220)*.45; e=np.minimum(1,t/at)*np.minimum(1,(D-t)/re); return y*(e**1.5)[:,None]
def chapa(f,d,v=1.):
    tt=T(d); o=0
    for k,a in zip((1,2.32,3.17,4.61,5.93,7.21,9.4),(1,.75,.6,.4,.28,.16,.08)): o=o+a*np.sin(2*np.pi*f*k*tt+r.random()*6+.7*np.sin(2*np.pi*f*.5*tt))*np.exp(-tt*k**.55/(d*.24))
    return lp(o*(1-np.exp(-tt/.0015)),1900)*v
def k808(v,tail,sl=0,f0=F):
    tt=T(min(tail*4.5,9)); f=f0*(1+2.1*np.exp(-tt/.028))*2**(sl/12*np.minimum(1,tt/(tail*1.7))**1.4); p=2*np.pi*np.cumsum(f)/SR
    return np.tanh(1.8*((np.sin(p)+.34*np.sin(2*p)+.20*np.sin(3*p)+.10*np.sin(5*p))*np.exp(-tt/tail)+.18*np.sin(2*np.pi*430*tt)*np.exp(-tt/.004)))*(1-np.exp(-tt/.0008))*np.minimum(1,(tt[-1]-tt)/.2)*v
def seco(v): tt=T(.3); f=112+95*np.exp(-tt/.022); return lp(np.tanh(2.6*np.sin(2*np.pi*np.cumsum(f)/SR+2.6*np.sin(2*np.pi*331*tt)*np.exp(-tt/.02))*np.exp(-tt/.07)),1200)*v
def clic(v,f): tt=T(.02); return np.sin(2*np.pi*f*tt+3*np.sin(2*np.pi*f*1.47*tt)*np.exp(-tt/.002))*np.exp(-tt/.003)*v
# material para el glitch: 12 s de atmósfera densa y chapa, muy presente en medios
def materia():
    M=dron(12,F*2,260,17)*.10+coro(12,(51,54,57,58),.05,.05)*.5
    for i in range(16): place(M,st2(chapa(F*r.choice([4,4.24,5.66,6]),1.6,.32),r.uniform(-.8,.8)),i*.72)
    M=np.tanh(1.6*M/np.abs(M).max()*1.5); return hp(M,130)
MAT=materia()
def trozo(dur,rate=1.,rev=False,pos=None):   # un corte de la materia, a otra velocidad
    n=int(dur*SR); p=int((r.uniform(0,9) if pos is None else pos)*SR); x=MAT[p:p+int(n*rate)+2]; i=np.arange(n)*rate; y=np.stack([np.interp(i,np.arange(len(x)),x[:,c]) for c in range(2)],1); y=y[::-1] if rev else y; f=min(int(.0025*SR),n//3); w=np.ones(n); w[:f]=np.linspace(0,1,f); w[-f:]=np.linspace(1,0,f); return y*w[:,None]
def rotura(B,t,cerca,dur=.55):   # el gesto de un cruce: congela un instante y lo repite cada vez más deprisa. Más cerca = más corto, más rápido, más fuerte
    pos=r.uniform(0,9); g=st*(1.0-.55*cerca)*.75; k=0; tt=0.; rate=r.choice([.5,.75,1.,1.])
    while tt<dur:
        x=trozo(g*r.choice([.9,.6,.9]),rate,k%3==2,pos); a=(.62-.35*tt/dur)*(.45+.75*cerca); pan=(-1)**k*.55*min(1,tt/.2); B_=x*np.array([1-max(0,pan),1+min(0,pan)]); place(B,B_,t+tt,gain=a); tt+=g; g=max(.012,g*(.80 if k%4 else 1.0)); rate*=r.choice([1,1,.94]); k+=1
def freno(x,t,d=.35):   # tape-stop de toda la mezcla
    i=int(t*SR); n=int(d*SR); s=np.cumsum((1-np.arange(n)/n)**1.3); y=np.stack([np.interp(i+s,np.arange(i,min(len(x),i+n+2)),x[i:i+n+2,c]) for c in range(2)],1)*np.linspace(1,.0,n)[:,None]**.4; x[i:i+n]=y
def atasco(x,t,g,rep,dec=.97,rev=False):   # la mezcla se atasca: repite su último trozo
    i=int(t*SR); n=int(g*SR); s=x[i:i+n].copy(); f=int(.002*SR); w=np.ones(n); w[:f]=np.linspace(0,1,f); w[-f:]=np.linspace(1,0,f)
    for k in range(rep):
        y=s[::-1] if rev and k%2 else s; m=min(n,len(x)-i-k*n)
        if m>0: x[i+k*n:i+k*n+m]=(y*w[:,None]*dec**k)[:m]
PL=[[0,3,6,7,10,13],[2,5,9,11,14],[0,1,6,8,13,15],[3,4,10,12]]
def pulso(D,B,t,q,dens=1.):   # el ritmo: medio tiempo roto y escaso, clics finos en plantillas
    if q%2==0: place(D,k808(.85,.75,-4 if q%4==2 else 0),t)
    if q%4==1: place(D,k808(.6,.14),t+6*st); place(D,k808(.7,.4),t+7*st)
    if q%4==3:
        for i in range(3): place(D,k808(.5+.12*i,.08),t+12*st+i*b/3)
    if q%2: place(D,st2(seco(.40),.05),t+8*st)
    for i,s in enumerate(PL[q%4]): place(D,st2(clic((.10+.06*r.random())*dens,r.choice([610,830,1110,1390])),r.uniform(-.8,.8)),t+s*st+(.012 if s%2 else 0))
    if q%2:
        for i in range(8): place(D,st2(clic(.05+.012*i,760+70*i),(-1)**i*.6),t+14*st+i*st/4)
def acaba(x): x=x+hp(x,300,1)*.9+bp(x,420,1600)*.5; return lp(x,7000,1)
