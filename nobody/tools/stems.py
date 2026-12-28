"""NOBODY · tomas de sala. Tierra y pads de BLIND SPOT (color 3, Sol# frigio) a media velocidad. Los disparos no estan aqui: los toca la sala en directo."""
import sys,subprocess;sys.path.insert(0,'/home/claude/wet')
from voidlib import *
import numpy as np
from scipy import signal
B0='/home/claude/labs/blind-spot/snd/';rg=np.random.default_rng(8);HALL=ir(9.,1700,.04,5)
def lp(x,f,o=4):return signal.sosfilt(signal.butter(o,f,'low',fs=SR,output='sos'),x,axis=0).astype(np.float32)
def hp(x,f,o=2):return signal.sosfilt(signal.butter(o,f,'high',fs=SR,output='sos'),x,axis=0).astype(np.float32)
def bs(n):return np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',B0+n+'.mp3','-ac','2','-ar',str(SR),'-f','f32le','-'],capture_output=True).stdout,np.float32).reshape(-1,2)[:int(9*SR)]
def loop(D,n,rate,a,b,P,V,fi=3.,fo=3.):
    N=int(D*SR);t=np.arange(N)/SR;x=bs(n);L=len(x);m=int(L/rate);y=np.stack([np.interp(np.arange(m)*rate,np.arange(L),x[:,c]) for c in(0,1)],1);o=np.zeros((N,2),np.float32);X=int(1.6*SR);p=int(a*SR);w=np.ones(m);w[:X]=np.sin(np.linspace(0,np.pi/2,X));w[-X:]=np.cos(np.linspace(0,np.pi/2,X));y*=w[:,None]
    while p<min(b*SR,N):e=min(m,N-p);o[p:p+e]+=y[:e];p+=m-X
    return o*(np.interp(t,[a,a+fi,b-fo,b],[0,1,1,0])*np.interp(t,P,V))[:,None].astype(np.float32)
def boom(m,a,f0,f1,d,g):
    x=np.arange(int(d*3.2*SR))/SR;fr=f1+(f0-f1)*np.exp(-x/.22);y=np.tanh(1.7*np.sin(2*np.pi*np.cumsum(fr)/SR))*np.exp(-x/d)*np.minimum(1,x/.012);i=int(a*SR);l=min(len(y),len(m)-i);m[i:i+l]+=(y[:l,None]*g).astype(np.float32)
def sale(n,x,k=1.,q='192k',loopd=False):
    x=x-.10*lp(x,42);x=np.asarray(x,np.float64)*k;e=np.abs(x).max()
    if e>.98:x=np.tanh(x/e*1.4)/np.tanh(1.4)*.98
    if not loopd:f=int(.03*SR);x[-f:]*=np.linspace(1,0,f)[:,None]
    p=subprocess.Popen(['ffmpeg','-v','error','-y','-f','f32le','-ar',str(SR),'-ac','2','-i','-','-c:a','libmp3lame','-b:a',q,f'../audio/{n}.mp3'],stdin=subprocess.PIPE);p.stdin.write(x.astype(np.float32).tobytes());p.stdin.close();p.wait();print(n,round(len(x)/SR,2),'pico',round(float(np.abs(x).max()),2),'rms',round(20*np.log10(np.sqrt((x**2).mean())+1e-9),1))
# CALMA · 72 s que cierran sobre si mismos (2 s de guarda a cada lado)
D=88.;P=[0,D];c=loop(D,'c3/earthD',.5,0,D,[0,20,40,60,D],[.7,.95,.7,1,.7],.01,.01)*1.15+loop(D,'earthB',.25,-0.,D,P,[.24,.24],.01,.01)*.85+loop(D,'c3/padE',.5,0,D,[0,14,30,50,66,D],[.15,.40,.20,.10,.38,.15],.01,.01)*.92+loop(D,'c3/padC',.5,20,62,P,[.30,.30],8,8)*.9
N=len(c);t=np.arange(N)/SR;air=np.stack([signal.sosfilt(signal.butter(2,[70,320],'band',fs=SR,output='sos'),rg.normal(0,1,N)) for _ in(0,1)],1)*(.55+.45*np.sin(2*np.pi*t/7.2))[:,None]*.030
c=lp(c,2600)+air.astype(np.float32);c=c+verb(c*.22,HALL,.85)[:N];L=int(72*SR);X=int(8*SR);b=c[int(4*SR):int(4*SR)+L+X].copy();w=np.linspace(0,np.pi/2,X)[:,None];u=b[:L].copy();u[:X]=b[:X]*np.sin(w)+b[L:L+X]*np.cos(w);g=int(2*SR);sale('calma',np.concatenate([u[-g:],u,u[:g]]),.95,loopd=True)
# TORMENTA · 13 s estirados y su cola
D=21.;m=loop(D,'c3/earthD',.5,0,14.5,[0,3,10,12.5,14.5],[1.3,1.35,1.6,1,.4],.05,1.2)*1.25+loop(D,'earthB',.25,0,13.5,[0,6,11],[.4,.95,1.25],.3,.7)*.85
m+=lp(loop(D,'c3/padE',.5,0,13.6,[0,7,11],[.55,1.,1.1],1.,.8)+loop(D,'c3/padC',.5,0,13.4,[0,1],[.85,.85],2.5,.6)+loop(D,'c3/padA',.5,3,13.2,[0,1],[.8,.8],4,.5)+loop(D,'c3/earthA',.5,0,13.2,[0,9,13],[.35,.8,.5],3,.6),2600)*.92
boom(m,0,64,25.96,2.6,.95);tt=np.arange(len(m))/SR;m+=np.tanh(hp(m,90)*3)*np.interp(tt,[0,5,11,13.4],[0,.10,.26,0])[:,None].astype(np.float32);m=m+verb(m*.24,HALL,.85)[:len(m)];sale('tormenta',m*np.interp(tt,[0,6,10,13,16,D],[1.15,1.45,1.7,.9,.6,0])[:,None].astype(np.float32),.62)
# MURO
D=18.;m=loop(D,'c3/earthD',.5,0,12.5,[0,11],[.9,1.],.05,1.2)*1.25+lp(loop(D,'c3/padB',.5,0,12.4,[0,1],[1.05,1.05],2.2,.8)+loop(D,'c3/padE',1.,.4,12.4,[0,1],[.55,.55],4,.8)+loop(D,'c3/earthF',.5,1,12.2,[0,1],[.45,.45],4,.8),2600)*.92
boom(m,0,58,25.96,3.0,.85);boom(m,11.1,46,25.96,1.2,.45);m=m+verb(m*.24,HALL,.85)[:len(m)];sale('muro',m,.72)
D=11.;m=np.zeros((int(D*SR),2),np.float32);boom(m,0,70,25.96,3.0,1.);m=m+verb(m*.35,HALL,.85)[:len(m)];sale('golpe',m,.9)
L=4.5;x=np.zeros((int(L*SR),2),np.float32);x[:int(.02*SR)]=rg.normal(0,1,(int(.02*SR),2));y=lp(verb(x,HALL,1.),900)[:len(x)][::-1].copy();y/=np.abs(y).max();sale('sube',y*np.linspace(0,1,len(y))[:,None].astype(np.float32)**2,.8)
h=np.asarray(HALL,np.float32);print('ir',h.shape);h=h if h.ndim==2 and h.shape[1]==2 else np.stack([h[0],h[1]],1) if h.ndim==2 else np.stack([h,h],1);sale('sala',h/np.abs(h).max()*.9,1.,'160k')
