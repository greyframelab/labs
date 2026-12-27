"""COLORES: cuatro tonos con su escala y su textura. 0 Re eólico · 1 Fa frigio · 2 Si dórico · 3 Sol# frigio.
Regenera desde el código original bajo, pad, tierra A/D/F y fx E en cada tono; los synths salen de synths.py (TONO y MODO). Percusión y bombo no cambian.
python3 colores.py loops <c> <frase> | python3 colores.py mezcla <carpeta de synths> <salida>"""
import sys,os,re,json,subprocess
TON=[0,3,-3,6];PADT=[0,3,-3,-6]
if sys.argv[1]=='loops':
    c,K_=int(sys.argv[2]),sys.argv[3];os.environ['FRASE']=K_;src=open('loops.py').read();cut=lambda a,b:src[src.index(a):src.index(b)]
    head=src[:src.index('# KICK ---')].replace("sf.write(f't{K}.wav',z,SR)","0").replace("subprocess.run(['ffmpeg','-v','error','-y','-i',f't{K}.wav','-b:a','160k',f'pub/snd/{n}.mp3'],check=True)","0").replace("sf.write(f'raw_{n}.wav',y,SR)","sf.write(f'col/c{COL}/raw_{n}.wav',y,SR,subtype='FLOAT')")
    COL=c;os.makedirs(f'col/c{c}',exist_ok=True);F_=2**(TON[c]/12);G=globals();exec(head,G);_p=play;T_=[F_]
    def play(b,i,t,rate=1.0,**k):_p(b,i,t,rate=rate*(T_[0] if i.endswith('_38') else 1),**k)
    G['play']=play;R=R*F_
    exec(cut('# BAJO ---','# SYNTH:'),G);T_[0]=2**(PADT[COL]/12);pf="pd('pad0m_38'";exec(cut('# PAD / DRONE',pf),G);T_[0]=2**([0,-1,-3,2][COL]/12);exec(cut(pf,'# FX ---'),G)  # el pad F lleva la novena: en frigio se desplaza para no chocar
    T_[0]=2**(PADT[COL]/12)
    fx=cut('# FX ---',"o=json.load(open('pub/hits.json'))").replace("for n in 'ABCDEF':","for n in 'E':");exec(fx,G)
    e=open('earth_snd.py').read();a=e.index('b=os.path.dirname');z=e.index("o=json.load(open('pub/hits.json'))");import obspy,warnings;warnings.filterwarnings('ignore')
    exec(re.sub(r'D2=73\.42',f'D2={73.42*2**(PADT[COL]/12)}',e[a:z]),G)
    os._exit(0)
import numpy as np,soundfile as sf
from scipy import signal
SR=48000;N=9*SR;S,O=sys.argv[2],sys.argv[3];rng=np.random.default_rng(3);rd=lambda f:sf.read(f)[0][:N];rms=lambda x:np.sqrt((x**2).mean())
def niebla(x,blur=.55):                                       # la voz estirada hasta volverse niebla afinada: mismas notas, sin ataques, y cierra en bucle
    w=int(blur*SR)//2*2;h=w//2;m=int(np.ceil(N/h));y=np.zeros((N+2*w,2));win=np.hanning(w)[:,None];xx=np.vstack([x,x[:2*w]])
    for k in range(m):i=int(round(k*N/m));p=np.exp(2j*np.pi*rng.random((w//2+1,2)));y[i:i+w]+=np.fft.irfft(np.abs(np.fft.rfft(xx[i:i+w]*win,axis=0))*p,axis=0)*win
    y[:2*w]+=y[N:N+2*w];y=np.vstack([y[:N]]*2);y=signal.sosfilt(signal.butter(2,[160,3200],'band',fs=SR,output='sos'),y,axis=0)[N:];return y/rms(y)
def cinta(x,d=.0035):                                         # deriva de cinta: ciclos enteros en 9 s
    t=np.arange(N)/N;o=(d*np.sin(2*np.pi*5*t)+.0006*np.sin(2*np.pi*43*t))*SR;i=(np.arange(N)+o)%N;return np.tanh(np.stack([np.interp(i,np.arange(N),x[:,c],period=N) for c in(0,1)],1)*3)/2.7
def metal(x,f):                                               # golpes de percusión convertidos en nota
    y=0
    for m,g in((1,1),(1.5,.7),(2,.6),(3,.4)):b,a=signal.iirpeak(f*m,28,fs=SR);y=y+g*signal.lfilter(b,a,np.vstack([x,x]),axis=0)[N:]
    return y/rms(y)
def reves(x):
    y=niebla(x,.18)[::-1];m=N//8;return y*np.minimum(1,np.tile(np.linspace(0,1,m)**2.2*np.minimum(1,(m-np.arange(m))/200),8))[:,None]
def guarda(y,k,c,ref):
    y=y*rms(ref)/rms(y);p=np.abs(y).max();y=np.tanh(y/p*1.2)/np.tanh(1.2)*.92 if p>.95 else y
    f=int(.004*SR);z=np.vstack([y[-int(.1*SR):],y,y[:int(.3*SR)]]);d=f'{O}/c{c}' if c else O;os.makedirs(d,exist_ok=True);w=f'{O}/_.wav';sf.write(w,z,SR)
    subprocess.run(['ffmpeg','-v','error','-y','-i',w,'-b:a','128k' if c else '160k',f'{d}/{k}.mp3'],check=True)
    f_,q=signal.welch(y.mean(1),SR,nperseg=8192);return round(20*np.log10(rms(y)),1),int((f_*q).sum()/q.sum()),round(float(np.abs(y[0]-y[-1]).max()),3)
for c in range(4):
    for w in('','2','3'):
        for n in 'ABCDEF':
            sy=lambda q:rd(f'{S}/c{c}/raw_synth{q}{w}.wav');x=sy(n)
            y=[lambda:x+niebla(x)*.020,lambda:cinta(x),lambda:x+niebla(x)*.012,lambda:x+reves(sy({'B':'E','D':'E'}.get(n,n)))*.036][c]();a=guarda(y,f'synth{n}{w}',c,x)
            if not c:print('synth'+n+w,*a);continue
            p=rd(f'col/c{c}/raw_pad{n}{w}.wav')
            y=[0,lambda:cinta(p),lambda:p+metal(rd(f'raw_perc{n}{w}.wav'),146.83*2**(-3/12))*.018+niebla(sy('A'))*.014,lambda:cinta(p,.006)][c]();print(c,n+w,'synth',*a,'pad',*guarda(y,f'pad{n}{w}',c,p),end=' ')
            b=rd(f'col/c{c}/raw_bass{n}{w}.wav');print('bass',*guarda(b,f'bass{n}{w}',c,b))
        if c:
            for k in('earthA','earthD','earthF','fxE'):b=rd(f'col/c{c}/raw_{k}{w}.wav');print(c,k+w,*guarda(b,k+w,c,b),end=' | ')
            print()
os.remove(O+'/_.wav')
