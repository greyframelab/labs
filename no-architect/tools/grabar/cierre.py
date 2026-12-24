# python3 cierre.py cuerpo.wav reel.wav   -> anade el sonido de la firma (5,5 s) y masteriza a -14 LUFS
# Este cierre es el de NO ARCHITECT, siete piezas que encajan. Cada obra lleva el suyo: cambiarlo, no copiarlo.
import sys,numpy as np,soundfile as sf,pyloudnorm as pl
from scipy.signal import butter,sosfiltfilt,fftconvolve
SR=48000; x,sr=sf.read(sys.argv[1]); assert sr==SR; F=round(len(x)/SR/3)*3*SR if len(x)/SR%3<.5 or len(x)/SR%3>2.5 else int(len(x)/SR//3)*3*SR; N=F+int(5.5*SR); o=np.zeros((N,2)); L=min(len(x),F+int(1.0*SR),N); o[:L]=x[:L]
k=np.ones(N); a=F; b=F+int(1.0*SR); k[a:b]=np.linspace(1,0,b-a)**2; k[b:]=0; o*=k[:,None]
rg=np.random.default_rng(6752727); D=36.708; c=np.zeros((N-F,2)); wet=np.zeros_like(c); lp=lambda y,f:sosfiltfilt(butter(4,f,fs=SR,output='sos'),y,axis=0)
def put(b,y,t,p=0,g=1):
    i=int(t*SR); y=y[:max(0,len(b)-i)]; b[i:i+len(y)]+=g*y[:,None]*np.array([np.cos((p+1)*np.pi/4),np.sin((p+1)*np.pi/4)])
T=lambda d:np.arange(int(d*SR))/SR
def bloque(f,d=.28):      # una pieza de hormigon que encaja: cuerpo grave + dos modos, sin ruido
    t=T(d); return (np.sin(2*np.pi*(f*t+f*.02*(1-np.exp(-t/.012))))*np.exp(-t/.05)+.35*np.sin(2*np.pi*f*2.76*t)*np.exp(-t/.022)+.16*np.sin(2*np.pi*f*5.4*t)*np.exp(-t/.009))*np.minimum(1,t/.0012)
ts=.70*(1-(1-np.arange(7)/7)**1.7)*1.0      # siete piezas, como los siete hilos, cada vez mas juntas
for i,t in enumerate(ts[::1]): p=(-1)**i*(.8-.1*i); y=bloque(D*[8,6,5.34,4,3.56,3,2][i]); put(c,y,.02+t,p,.34+.05*i); put(wet,y,.02+t,p,.12)
t=T(3.2); f=D*(1+2*np.exp(-t/.026)); ph=2*np.pi*np.cumsum(f)/SR; y=np.tanh(1.6*(np.sin(ph)+.35*np.sin(2*ph)+.12*np.sin(3*ph)))*np.exp(-t/.85)*np.minimum(1,t/.002)
put(c,y,.75,0,.95); put(wet,y,.75,0,.25)                  # el vacio se abre: 808 en Re
for i,(m,p) in enumerate(((8,-.9),(12,0),(16*1.0595,.9))):   # rojo, verde, azul: el color llega tarde, cada canal a su fotograma
    t=T(3.4); y=sum(np.sin(2*np.pi*D*m*h*(1+.0009*(-1)**h)*t+h)/h**2.2*np.exp(-t*(.9+.5*h)) for h in range(1,6))*np.minimum(1,t/.006); put(c,y,1.05+i*2/24,p,.13); put(wet,y,1.05+i*2/24,p,.16)
for i in range(18): u=i/18; t=T(.05); fr=D*rg.choice([12,16,19,24,32]); y=np.sin(2*np.pi*fr*t+1.6*np.sin(2*np.pi*fr*1.41*t)*np.exp(-t/.008))*np.exp(-t/.010)*np.minimum(1,t/.001); s=1.5+1.1*u**.8; put(c,y,s,rg.uniform(-.7,.7),.10*(1-.5*u)); put(wet,y,s,rg.uniform(-.7,.7),.07)
y=bloque(D*2,.6); put(c,y,2.6,0,.55); put(wet,y,2.6,0,.3)      # la ultima pieza
t=T(5.5); dr=sum(np.sin(2*np.pi*D*h*(1+.0012*(-1)**h)*t+h*2.1)/h**1.1 for h in range(1,9))*np.interp(t,[0,.75,1.4,4.2,5.5],[0,.1,1,.8,0])**1.2; put(c,dr,0,0,.10)
n=int(3.2*SR); q=np.arange(n)/SR; ir=lp(rg.standard_normal((n,2))*np.exp(-q/.75)[:,None],1700); ir/=np.sqrt((ir**2).sum(0)); w=np.stack([fftconvolve(wet[:,j],ir[:,j])[:len(wet)] for j in(0,1)],1)
c=lp(c+.9*w,7000); e=np.interp(np.arange(len(c))/SR,[0,4.6,5.45],[1,1,0]); c*=e[:,None]; c*=.80/np.abs(c).max(); o[F:]+=c
from scipy.signal import resample_poly
m=pl.Meter(SR); g=10**((-14-m.integrated_loudness(o))/20); tp=lambda z:20*np.log10(np.abs(resample_poly(z,4,1,axis=0)).max()); o*=g; T_=tp(o)
if T_>-1: o*=10**((-1-T_)/20)
print('LUFS',round(m.integrated_loudness(o),1),'TP',round(tp(o),2),'cierre',round(m.integrated_loudness(o[F:]),1),len(o)/SR); sf.write(sys.argv[2],o,SR)
