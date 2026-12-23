# sonido del Reel: cada cruce se abre, se queda colgado y vuelve al revés hasta la nada; al final, la firma. Uso: obra_reel.py cortes.json salida.wav
import numpy as np,soundfile as sf,subprocess,sys,json,os
import pyloudnorm as pl; from scipy.signal import butter,sosfilt
SR=48000; A=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../../audio/'); J=json.load(open(sys.argv[1])); FIN=J['fin']; DUR=FIN+5.5; n=int(DUR*SR); t=np.arange(n)/SR; X=np.zeros((n,2))
def m(k): r=subprocess.run(['ffmpeg','-loglevel','error','-i',A+k+'.mp3','-f','f32le','-ac','2','-ar',str(SR),'-'],capture_output=True).stdout; return np.frombuffer(r,np.float32).reshape(-1,2).astype(float)
def put(x,s,g=1):
    i=int(s*SR); a=max(0,-i); i=max(0,i); k=min(len(x)-a,n-i)
    if k>0: X[i:i+k]+=g*x[a:a+k]
def recorta(x): i=int(np.argmax(np.abs(x).max(1)>.02)); return x[max(0,i-48):]
D=m('dron'); R=m('ritmo'); C=recorta(m('chispa')); K=[recorta(m('cruce_%d'%i)) for i in (1,2,3)]; b=int(240/86*SR); lz=np.arange(n)%(8*b)+b
env=np.full(n,.55); env[:int(.3*SR)]*=np.linspace(0,1,int(.3*SR)); rit=np.full(n,.0)
for i,c in enumerate(J['C']):
    h,T1=c['hit'],c['t1']; k=.62+.38*(5-c['km'])/5; y=C.copy(); L=T1-h; q=int(L*SR); y=y[:q]; f=int(.25*SR); y[-f:]*=np.linspace(1,0,f)[:,None]; put(y,h,k*1.15); put(K[i%3][:q],h,1.1*k)
    r=min(3.0 if i==4 else 1.7,L*.7); z=C[:int(r*SR)][::-1]*np.linspace(0,1,int(r*SR))[:,None]**1.4; put(z,T1-r,k)
    for a,bb,v in ((h-.40,h,.02),(T1-.02,T1+.32,0)): env[int(a*SR):int(bb*SR)]=v
    j=int(T1*SR); w=int(.32*SR); X[j:j+w]*=0
    rit[int(h*SR):int((T1-.3)*SR)]=.30
s=int(.02*SR); ker=np.ones(s)/s; env=np.convolve(env,ker,'same'); rit=np.convolve(rit,ker,'same'); e=int(FIN*SR); env[e:]*=np.interp(t[e:]-FIN,[0,.5,3.5,5.5],[.2,.35,.5,0]); X+=D[lz]*env[:,None]+R[lz]*rit[:,None]
for i,c in enumerate(J['C']): j=int(c['t1']*SR); w=int(.30*SR); X[j:j+w]*=np.concatenate([np.zeros(w-480),np.linspace(0,1,480)])[:,None]
# firma: el golpe al revés abre el vacío; el hilo, un cruce lejano; la palabra, trozos sueltos
z=C[:int(.75*SR)][::-1]*np.linspace(0,1,int(.75*SR))[:,None]**2; put(z,FIN,.75); put(C[:int(4.2*SR)]*np.linspace(1,0,int(4.2*SR))[:,None],FIN+.75,1.05); put(K[1],FIN+1.05,.55)
for i in range(6): g=K[i%3][int(.02*SR):int(.09*SR)]; put(g*np.hanning(len(g))[:,None],FIN+1.5+i*.2,.6)
X=sosfilt(butter(2,28,'hp',fs=SR,output='sos'),X,axis=0); X=sosfilt(butter(3,6000,'lp',fs=SR,output='sos'),X,axis=0); M=pl.Meter(SR)
for _ in range(3): X*=10**((-14.2-M.integrated_loudness(X))/20); p=.84; X=np.where(abs(X)>.55,np.sign(X)*(.55+(p-.55)*np.tanh((abs(X)-.55)/(p-.55))),X)
f=int(.5*SR); X[-f:]*=np.linspace(1,0,f)[:,None]; sf.write(sys.argv[2],X,SR,subtype='PCM_24'); db=lambda a,b:round(20*np.log10(np.sqrt((X[int(a*SR):int(b*SR)]**2).mean())+1e-9))
print('LUFS',round(M.integrated_loudness(X),1),'pico',round(20*np.log10(abs(X).max()),1)); [print(c['n'],'antes',db(c['hit']-.3,c['hit']-.03),'golpe',db(c['hit'],c['hit']+.3),'colgado',db(c['hit']+1,c['t1']-.6),'fin',db(c['t1']-.2,c['t1']-.01),'nada',db(c['t1']+.03,c['t1']+.27)) for c in J['C']]; print('firma',db(FIN,FIN+5))
