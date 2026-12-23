import sys,glob; sys.path.insert(0,'.')
import numpy as np, voidlib as L, soundfile as sf, json
from voidlib import *; from scipy import signal
L.rng=np.random.default_rng(584); r=np.random.default_rng(584)
D=57.0; n=int(D*SR); t=np.arange(n)/SR
def lp(x,f,o=2): b=signal.butter(o,f/(SR/2),output='sos'); return signal.sosfilt(b,x,axis=0)
def hp(x,f,o=2): b=signal.butter(o,f/(SR/2),'high',output='sos'); return signal.sosfilt(b,x,axis=0)
# --- partitura: 16 cruces reales (UTC 21:01:04 = 0 s) [t, distancia km, velocidad km/s]
X=[(3.330,4.464,8.539),(5.236,1.571,13.812),(5.390,4.569,13.865),(5.676,4.361,3.036),(6.222,2.029,8.523),(7.908,4.643,6.963),(18.559,2.770,6.712),(18.978,3.384,14.347),(19.095,3.415,11.894),(20.783,4.377,13.765),(30.733,2.553,13.707),(31.138,1.009,9.056),(39.937,2.986,11.188),(42.299,2.550,9.596),(46.627,.196,12.807),(48.648,3.233,9.926)]
HIT=46.627; BPM=92; b=60/BPM; bar=4*b; t0=HIT-17*bar
F=hz(30)  # Fa#1 46.25
drum,pas,dro,pad,fx=[bus(n,np.float64) for _ in range(5)]
# drone aditivo con formante que barre + sombra
def drone(f,ph,amt):
    o=np.zeros((n,2)); fc=170+130*np.sin(2*np.pi*t/47+ph)+ np.interp(t,[0,30,46,46.6,47,57],[0,60,520,520,40,0])
    for k in range(1,22):
        for c in range(2):
            fr=f*k*(1+(r.random()-.5)*.0035); env=np.exp(-((f*k-fc)/ (150+4*k))**2)+.55*(k<3)
            o[:,c]+=np.sin(2*np.pi*fr*t+r.random()*6.28)*env/(k**.55)*(1+.35*np.sin(2*np.pi*t*(.05+.02*k)+c))
    return o*amt
dro+=drone(F,0,.13); dro+=drone(F*2**(1/12)*2,1.7,.022)*np.interp(t,[0,18,30,46.5,47,57],[0,.4,1,1.6,.2,0])[:,None]; dro+=drone(F*2**(6/12),3,.05)*np.interp(t,[0,28,42,46.5,47,57],[.2,.3,1,1.4,.3,.3])[:,None]
# pad de sierras (menor, i–VI en 2 bloques)
def saw(f,d): 
    tt=np.arange(int(d*SR))/SR; o=np.zeros((len(tt),2))
    for q in (-9,-4,3,8):
        for c in range(2): o[:,c]+=signal.sawtooth(2*np.pi*f*2**((q+c*2-1)/1200)*tt+r.random()*6)
    return o
for a,d,ch in [(t0,6*bar,(54,57,61)),(t0+6*bar,4*bar,(50,57,62)),(t0+10*bar,7*bar,(54,55,61)),(HIT+.02,9.6,(54,57,61,66))]:
    for m in ch:
        s=saw(hz(m),d); e=np.minimum(1,np.arange(len(s))/SR/2.4)*np.minimum(1,(len(s)-np.arange(len(s)))/SR/1.2); place(pad,(s*e[:,None]*.030),a)
pl=lp(pad,430,4); po=lp(pad,1250,4); mixo=np.interp(t,[0,14,17,28,31,45,46.5,47,57],[0,.15,.6,.7,.15,.9,1,.55,.1])[:,None]; pad=pl*(1-mixo)+po*mixo
# puerta 1/16 en el bloque B
g=np.ones(n); st=b/4; P=[[1,1,0,1,0,0,1,0,1,0,1,1,0,1,0,0],[1,0,1,1,0,1,0,0,1,1,0,0,1,0,1,0]]
for i in range(int((n/SR-t0)/st)):
    bb=i//16; 
    if 6<=bb<10 and not P[bb%2][i%16]: a=int((t0+i*st)*SR); g[a:a+int(st*SR)]=.12
g=np.convolve(g,np.hanning(289)/np.hanning(289).sum(),'same'); pad*=g[:,None]
# --- batería rota medio tiempo
def k808(v,tail,sl=0):
    tt=T(tail*4); f=F*(1+2.2*np.exp(-tt/.026))*2**(sl/12*np.minimum(1,tt/(tail*1.6))**1.5); p=2*np.pi*np.cumsum(f)/SR
    return np.tanh(1.7*((np.sin(p)+.30*np.sin(2*p)+.16*np.sin(3*p)+.07*np.sin(5*p))*np.exp(-tt/tail)+.25*np.sin(2*np.pi*500*tt)*np.exp(-tt/.004)))*(1-np.exp(-tt/.0007))*np.minimum(1,(tt[-1]-tt)/.15)*v
def seco(v): tt=T(.32); f=125+115*np.exp(-tt/.02); x=np.sin(2*np.pi*np.cumsum(f)/SR+2.2*np.sin(2*np.pi*413*tt)*np.exp(-tt/.018)); return lp(np.tanh(2.4*x*np.exp(-tt/.075)),1600)*v
def clic(v,f): tt=T(.02); return np.sin(2*np.pi*f*tt+3*np.sin(2*np.pi*f*1.47*tt)*np.exp(-tt/.002))*np.exp(-tt/.0035)*v*.6
kt=[]
K=[[(0,1,.5),(7,.7,.18),(10,.85,.3)],[(0,1,.35),(3,.6,.12),(11,.9,.5)],[(0,1,.7),(6,.7,.15),(9,.55,.12),(14,.8,.2)],[(0,1,.3),(5,.7,.15),(10,.9,.6)]]
C=[[2,3,5,9,11,12,15],[1,4,6,7,10,13,14],[0,3,6,9,12,13,15]]
for q in range(17):
    A=t0+q*bar; dens=0 if q<2 else 1 if q<6 else 1.25 if q<10 else .0 if q<12 else .8 if q<15 else 0
    if q in (0,1): place(drum,k808(.8,.9,-3 if q else 0),A); kt.append(A)
    if dens:
        for s,v,tl in K[(q*3+1)%4]:
            place(drum,k808(v*min(1,dens),tl,-5 if (tl>.55 and q%2) else 0),A+s*st); kt.append(A+s*st)
        place(drum,seco(.62),A+8*st,.05)
        if q%2: place(drum,seco(.26),A+13*st+.008,-.3)
        for i,s in enumerate(C[q%3]):
            if r.random()<.55*dens+.2: place(drum,clic(.13+.07*r.random(),r.choice([830,1110,1480,1760])),A+s*st+(.011 if s%2 else 0),r.uniform(-.7,.7))
        if q%4==1:
            for i in range(6): place(drum,clic(.10+.02*i,900+110*i),A+15*st+i*st/6,(-1)**i*.5)
        if q in (5,9,14):
            for i in range(3): place(drum,k808(.55+.12*i,.09),A+12*st+i*b/3*1.0); kt.append(A+12*st+i*b/3)
    if 12<=q<15:
        for i in range(16): place(drum,clic(.05+.004*i,1300),A+i*st,np.sin(i*1.3)*.8)
# --- cruces reales: silbido grave de paso (doppler) + chapa; cerca = fuerte, rápido = corto
def plate(f,d,v):
    tt=T(d); o=0
    for k,a in zip((1,2.32,3.17,4.61,5.93,7.21),(1,.7,.55,.35,.25,.15)): o=o+a*np.sin(2*np.pi*f*k*tt+r.random()*6+.6*np.sin(2*np.pi*f*.5*tt))*np.exp(-tt*k**.6/(d*.22))
    return lp(o*(1-np.exp(-tt/.0015)),2100)*v
for (tc,dist,vel) in X[:-2]+X[-1:]:
    near=(5.2-dist)/5; w=.18+1.6/vel*1.1; L0=int(6*w*SR); tt=(np.arange(L0)/SR-3*w)
    dop=1/(1+.24*np.tanh(tt/(w*.35))); f=(95+vel*9)*dop; p=2*np.pi*np.cumsum(f)/SR; e=1/(1+(tt/(w*.33))**2)*np.hanning(L0)
    s=np.tanh(1.5*(np.sin(p)+.5*np.sin(2.01*p)+.35*np.sin(3.02*p+np.sin(p*.5))))*e*(.10+.26*near); pn=np.tanh(tt/(w*.5))*r.choice([-1,1])*.85; a=(pn+1)*np.pi/4
    place(pas,lp(np.stack([s*np.cos(a),s*np.sin(a)],1),1900),tc-3*w); place(pas,plate(F*4*r.choice([1,1.122,1.335]),1.6,.05+.20*near),tc,r.uniform(-.5,.5))
# --- acercamiento de los 196 m: tensión y casi silencio de 0,45 s
R=7.6; tt=T(R); p=2*np.pi*np.cumsum(F*2*2**(tt/R*1.55))/SR; s=np.tanh(2*(signal.sawtooth(p)+signal.sawtooth(p*1.007)))*(tt/R)**2.4*.34
s=s*(1-.85*(signal.square(2*np.pi*np.cumsum(3+22*(tt/R)**2)/SR)>0)); place(fx,lp(s,900),HIT-.45-R)
I=plate(F*2,7,1.0); 
IR1=ir(6,1700,.02,3); IRs=ir(1.2,3000,.006,5)
rv=verb(np.pad(np.stack([I,I],1)[:int(1.2*SR)]*.5,((0,int(4*SR)),(0,0))),IR1,1,60)[::-1]; rv=rv[-int(4*SR):]; place(fx,rv*np.linspace(0,1,len(rv))[:,None]**2*.9,HIT-.45-4)
imp=bus(n,np.float64)
for k,gn in ((k808(1.25,2.1,-5),1),): place(imp,k,HIT,gain=gn)
place(imp,I*.42,HIT); place(imp,plate(F*2.67,5,.22),HIT+.03,-.5); place(imp,plate(F*3.56,4,.16),HIT+.055,.5); place(imp,seco(.9),HIT)
for i in range(9): place(imp,plate(F*6*r.uniform(.8,1.5),.7,.12*.8**i),HIT+.35+.19*i**1.25,r.uniform(-.9,.9))
sc=sidechain(n,kt,.5,.16); hold=np.interp(t,[0,HIT-.5,HIT-.45,HIT-.004,HIT,D-3.5,D],[1,1,.035,.035,1,1,0])[:,None]
drum2=drum+verb(drum,IRs,.16,250); sat=hp(np.tanh(3*drum),180)*.16
wet=verb(pad*.8+pas*.7+dro*.12,IR1,.55,120)+verb(imp,IR1,.75,70)+verb(fx,IR1,.3,120)
pre=(drum2*.95+sat+(dro*1.0+pad*1.1)*sc+pas*1.0+fx*.9)+verb(pad*.8+pas*.7+dro*.12,IR1,.55,120)*sc+verb(fx,IR1,.3,120)
mix=(pre*np.interp(t,[0,HIT,HIT+.3,D],[1,1,.8,.8])[:,None]+imp*.95+verb(imp,IR1,.75,70))*np.interp(t,[0,1.2],[0,1])[:,None]*hold
mix=mix+hp(mix,420,2)*1.5; mix=lp(mix,9000,1); out=master(mix.astype(np.float64)); print(json.dumps(verify(out,[(0,8),(8,18),(18,30),(30,46),(46.6,50),(50,56)],'spec.png'),default=str))
sf.write('NM-2 0X5C - M1SS (validacion v1).wav',out,SR,subtype='PCM_24')
