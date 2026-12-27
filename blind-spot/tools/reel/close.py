import numpy as np,soundfile as sf,pyloudnorm as pl,obspy,os,warnings;from scipy import signal
warnings.filterwarnings('ignore');SR=48000;a=np.fromfile('a.pcm',np.int16).reshape(-1,2)/32768
z=(np.abs(a).max(1)==0).astype(int);d=np.diff(np.r_[0,z,0]);keep=np.ones(len(a),bool)
for i,j in zip(np.where(d==1)[0],np.where(d==-1)[0]):
    if j-i>=128 and (j-i)%128<3:keep[i:j]=False
a=signal.resample_poly(a[keep],160,147,axis=0);F=int(24.75*SR);N=F+int(5.5*SR);o=np.zeros((N,2));L=min(len(a),F+SR);o[:L]=a[:L];o[F:F+SR]*=np.linspace(1,0,SR)[:,None]**2;o[F+SR:]=0
b=os.path.dirname(obspy.__file__)+'/';uh=obspy.read(b+'signal/tests/data/BW.UH4._.EHZ.D.2010.147.cut.slist.gz')[0].data.astype(float);uh-=uh.mean();dz=obspy.read(b+'io/mseed/tests/data/CH.BALST..LH_two_channels')[1].data.astype(float);dz-=dz.mean()
i=int(np.abs(uh).argmax());ev=uh[i-60:i+1700];T=lambda d:np.arange(int(d*SR))/SR;D=73.42
def q(r,d):y=np.interp(np.arange(0,len(ev)-1,r),np.arange(len(ev)),ev)[:int(d*SR)];y=y/np.abs(y).max();y[-400:]*=np.linspace(1,0,400);return y
def res(x,f,Q):B,A=signal.iirpeak(f,Q,fs=SR);return signal.lfilter(B,A,x)
c=np.zeros((N-F,2));w=np.zeros_like(c)
def put(B,y,t,p=0,g=1):k=int(t*SR);y=y[:max(0,len(B)-k)];B[k:k+len(y)]+=g*y[:,None]*np.array([np.cos((p+1)*np.pi/4),np.sin((p+1)*np.pi/4)])
nz=lambda y:y/np.abs(y).max()
for k in range(7):                                   # siete estaciones
    t=.70*(1-(1-k/7)**1.7)+.02;x=np.r_[q(.12,.12),np.zeros(int(.5*SR))];y=nz(res(x,D*[4,3,6,4.757,8,5.34,12][k],35));put(c,y,t,(-1)**k*(.85-.1*k),.20+.03*k);put(w,y,t,(-1)**k*.6,.12)
y=np.tanh(q(.045,.8)*2.2);t=T(3);s=np.sin(2*np.pi*np.cumsum(36.7*(1+2.2*np.exp(-t/.03)))/SR)*np.exp(-t/.8)*np.minimum(1,t/.002);put(c,s,.75,0,.9);put(c,y,.75,0,.6);put(w,y,.75,0,.35)    # el temblor abre el logo
x=np.interp(np.linspace(20000,50000,int(4.4*SR)),np.arange(len(dz)),dz);x/=x.std();env=np.interp(T(4.4),[0,.05,.5,3.2,4.4],[0,.5,1,.6,0])
for f,p in((2,-.6),(3,.6),(4.757,-.9),(6,.9)):y=nz(res(x,D*f,90))[:len(env)]*env;put(c,y,1.0,p,.13);put(w,y,1.0,p,.10)
r=np.random.default_rng(7)
for k in range(16):u=k/16;y=nz(res(np.r_[q(.2,.03),np.zeros(3000)],D*r.choice([8,12,16,19]),22));put(c,y,1.5+1.05*u**.8,r.uniform(-.8,.8),.09*(1-.4*u))
y=np.tanh(q(.09,.5)*1.8);put(c,y,2.62,0,.4);put(w,y,2.62,0,.3)                                       # réplica
n=int(3*SR);h=T(3);ir=r.standard_normal((n,2))*np.exp(-h/.7)[:,None];ir=signal.sosfilt(signal.butter(2,2200,fs=SR,output='sos'),ir,axis=0);ir/=np.sqrt((ir**2).sum(0));c+=.9*np.stack([signal.fftconvolve(w[:,j],ir[:,j])[:len(w)] for j in(0,1)],1)
c=signal.sosfilt(signal.butter(2,7500,fs=SR,output='sos'),c,axis=0)*np.interp(np.arange(len(c))/SR,[0,4.6,5.45],[1,1,0])[:,None];c*=.72/np.abs(c).max();o[F:]+=c
m=pl.Meter(SR);tp=lambda z:20*np.log10(np.abs(signal.resample_poly(z,4,1,axis=0)).max());o*=10**((-14-m.integrated_loudness(o))/20)
if tp(o)>-1:
    g=np.minimum(1,.86/np.maximum(1e-6,np.abs(o).max(1)));from scipy.ndimage import minimum_filter1d,uniform_filter1d as u1;o*=u1(minimum_filter1d(g,481),240)[:,None]
    if tp(o)>-1:o*=10**((-1-tp(o))/20)
print('LUFS',round(m.integrated_loudness(o),1),'TP',round(tp(o),2),'cierre',round(m.integrated_loudness(o[F:]),1),[round(m.integrated_loudness(o[int(k*2.25*SR):int((k+1)*2.25*SR)]),1) for k in range(11)]);sf.write('reel.wav',o,SR,subtype='PCM_24')
