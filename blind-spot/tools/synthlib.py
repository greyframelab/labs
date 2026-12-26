"""BL-9S 0X6B · SL1T — 106,67 BPM (9 s de vídeo = 4 compases). Las entradas y los golpes libres salen del tráfico real."""
import json,sys;from bankplay import *
BPM=60*16/9;ST=60/BPM/4;BAR=16*ST;DUR=18.6;N=int(DUR*SR);r=np.random.default_rng(9)
EV=json.load(open('events.json'))
V={k:bus(N) for k in('kick','perc','bass','synth','pad','fx')};hits={k:[] for k in V}
def st2(x):return np.stack([x,x],1).astype(np.float32)
def put(k,x,t,g=1,pan=0,mark=None):
    if x.ndim==1:x=st2(x)
    l,rr=np.cos((pan+1)*np.pi/4)*1.41,np.sin((pan+1)*np.pi/4)*1.41
    place(V[k],x*np.array([l,rr],np.float32),max(0,t),gain=g)
    if mark:hits[k].append((round(t,4),mark))
# --- 909 propia ---
def bd(d=.42,a=190,f=47,dr=1.6,v=1):
    t=T(d);p=2*np.pi*np.cumsum(f+(a-f)*np.exp(-t/.018)+34*np.exp(-t/.07))/SR
    return np.tanh(dr*np.sin(p)*np.exp(-t/(d*.42)))*v*np.minimum(1,t/.0008)*np.minimum(1,(d-t)/.02)
def noise(d):return r.standard_normal(int(d*SR))
def sd(d=.2,tone=185,v=1):
    t=T(d);b=np.sin(2*np.pi*tone*t+3*np.exp(-t/.01))*np.exp(-t/.05)+.6*np.sin(2*np.pi*tone*1.78*t)*np.exp(-t/.03)
    n=signal.sosfilt(signal.butter(2,[900,5200],'band',fs=SR,output='sos'),noise(d))*np.exp(-t/.055)
    return (b*.8+n*.55)*v
def clap(d=.24,v=1):
    t=T(d);e=sum(np.where(t>=q,np.exp(-(t-q)/.006),0) for q in(0,.011,.021))+np.where(t>=.031,.8*np.exp(-(t-.031)/.06),0)
    return signal.sosfilt(signal.butter(2,[800,3600],'band',fs=SR,output='sos'),noise(d))*e*.8*v
def hat(d=.05,v=1,p=1):
    t=T(d);m=sum(np.sign(np.sin(2*np.pi*q*p*t)) for q in(263,400,421,474,587,845))/6
    return signal.sosfilt(signal.butter(3,[3800,8200],'band',fs=SR,output='sos'),m)*np.exp(-t/(d*.35))*v*2
def tom(f,d=.3,v=1):
    t=T(d);return np.sin(2*np.pi*np.cumsum(f*(1+.6*np.exp(-t/.02)))/SR)*np.exp(-t/(d*.3))*v
def rim(v=1):
    t=T(.04);return (np.sin(2*np.pi*1720*t)+.6*np.sin(2*np.pi*820*t))*np.exp(-t/.006)*v
# --- synths ---
def fmb(f0,f1,d,idx=2.6,v=.6,rat=1):
    t=T(d);p=2*np.pi*np.cumsum(f1+(f0-f1)*np.exp(-t/.025))/SR
    return np.tanh(1.8*(np.sin(p+(idx*np.exp(-t/.07)+.4)*np.sin(rat*2*p))+.35*np.sin(2*p))*(1-np.exp(-t/.002))*np.exp(-t/(d*.6)))*v*np.minimum(1,(d-t)/.006)
def acid(f,d,cut=1400,v=.5):
    t=T(d);x=2*((f*t)%1)-1;y=np.zeros_like(x);nb=max(1,len(x)//128)
    zi=np.zeros((1,2))
    for i in range(nb+1):
        a=x[i*128:(i+1)*128]
        if not len(a):break
        c=90+cut*np.exp(-i*128/SR/(d*.35));b_,a_=signal.iirpeak(min(c,9000),2.2,fs=SR);s=signal.butter(2,min(c*1.2,9000),fs=SR,output='sos')
        y[i*128:(i+1)*128],zi=signal.sosfilt(s,a,zi=zi)
    return np.tanh(y*2.4)*np.exp(-t/(d*.7))*np.minimum(1,t/.002)*np.minimum(1,(d-t)/.006)*v
def pluck(f,d=.35,idx=1.8,rat=1.41,v=.3):
    t=T(d);return np.sin(2*np.pi*f*t+idx*np.exp(-t/.05)*np.sin(2*np.pi*f*rat*t))*np.exp(-t/(d*.3))*np.minimum(1,t/.003)*v
