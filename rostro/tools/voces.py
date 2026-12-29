"""ROSTRO · la garganta. Genera rostro/snd/ con Surge XT 1.3.4 (GPL-3, presets que trae) y golpes del banco de DAEMON.
SURGE=<carpeta usr de Surge XT> BANK=<labs/daemon/bank> python3 voces.py <salida>
 · v_*.mp3  una voz por familia de emoción: bucle de 10 s en Do (raíz 36), sin costura, a −20 LUFS. Márgenes: 0,1 s delante, 0,3 s detrás
 · g_*.mp3  golpes: un acorde por familia de expresión, bajo e impactos"""
import surge,numpy as np,soundfile as sf,pyloudnorm as pl,os,sys,subprocess,warnings
from scipy import signal
warnings.filterwarnings('ignore')
SR=48000; OUT=sys.argv[1]; BANK=os.environ['BANK']; os.makedirs(OUT,exist_ok=True); mt=pl.Meter(SR); mc=pl.Meter(SR,block_size=.2)
find=lambda n:[x for x in surge.IDX if x.lower().endswith(n.lower())][0]
flt=lambda x,f,t,o=2:signal.sosfiltfilt(signal.butter(o,f,t,fs=SR,output='sos'),x,axis=0)
dec=lambda f:np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',f,'-ac','2','-ar',str(SR),'-f','f32le','-'],capture_output=True).stdout,np.float32).reshape(-1,2).astype(float)
def ancho(x,k=.6):   # grave en mono y laterales con tope: se oye igual en una sala con un altavoz
    m=x.mean(1);s=flt((x[:,0]-x[:,1])/2,200,'high');s=s*min(1,k*np.sqrt((m**2).mean())/(np.sqrt((s**2).mean())+1e-9));return np.stack([m+s,m-s],1)
def mp3(n,y,br='128k'):
    sf.write(OUT+'/_.wav',y,SR,subtype='FLOAT');subprocess.run(['ffmpeg','-v','error','-y','-i',OUT+'/_.wav','-b:a',br,f'{OUT}/{n}.mp3'],check=True);os.remove(OUT+'/_.wav')
def info(n,y):
    f,p=signal.welch(y.mean(1),SR,nperseg=8192);print(f"{n:12} LUFS {mc.integrated_loudness(y):6.1f} pico {np.abs(y).max():.2f} centro {int((f*p).sum()/p.sum()):5} >4k {100*p[f>4000].sum()/p.sum():4.1f}% mono {10*np.log10((y.mean(1)**2).mean()/(y**2).mean()):5.1f}",flush=True)
# familia: capas (preset, acorde en semitonos sobre Do3, peso), paso alto, paso bajo, saturación
V=dict(
 miedo=([('Dark Whisper',[0,1,6],1),('Ghostly Voices',[12,13,18],.6)],150,3800,1),      # susurros y un coro lejano en racimo
 furia=([('Foul Throat',[-12,0,1],1),('Orc',[0,1],.55)],85,3200,2.2),                    # garganta rota, semitono contra semitono
 grito=([('Hell Choir 1',[0,6,13],1),('The Voice',[12,18],.7)],110,4200,1.8),            # coro en tritono
 panico=([('Buzzy Bees And Sitars',[0,1,7],1),('Chaos Theory',[12,13],.5)],160,3800,1.3),# enjambre
 dolor=([('Distorted Choir 2',[0,3,8],1),('Vocodarian',[0,8],.5)],110,3600,1.6),
 risa=([('Robochoir 2',[0,4,8],1),('Munchkin 2',[0,8],.35)],160,3400,1.2),               # acorde aumentado: alegría que no cierra
 tristeza=([('Deep Choir',[0,3,7,14],1),('Alone',[12,15],.6)],90,3400,1),
 angustia=([('Bowed',[0,1,8],1),('Yeti Funeral',[0,1],.8)],110,3000,1),
 asco=([('Grains Of Filth',[0,6],1),('Chewsy',[0],.5)],110,3000,1.5),
 desprecio=([('Gregorian Rant Mono',[0],1),('Sci-Fi Church',[0,5,10],.6)],100,3400,1.1),
 luz=([('OAH Choir',[0,7,16,19],.9),('Synth Choir MW O-Ah',[12,16,19],.45)],110,4200,1), # el único acorde mayor de la pieza
 sorpresa=([('Shining Broth',[0,6,11],1),('Digitized Choir',[12,18],.6)],140,4200,1))
N=10*SR; X=2*SR
for n,(capas,hp,lp,sat) in V.items():
    if len(sys.argv)>2 and n not in sys.argv[2:]: continue
    x=0
    for p,ch,w in capas:
        surge.load(find(p)); y=surge.play([(.05,48+c,17.5,92) for c in ch],18).astype(float)[int(3.5*SR):int(3.5*SR)+N+X]; y=flt(y,hp,'high')
        x=x+y*w*10**((-20-mt.integrated_loudness(y))/20)
    x/=np.abs(x).max(); x=np.tanh(x*sat)/np.tanh(sat); x=ancho(flt(x,lp,'low'))
    r=np.linspace(0,1,X)[:,None]*np.pi/2; y=x[:N].copy(); y[:X]=y[:X]*np.sin(r)+x[N:N+X]*np.cos(r)       # costura de 2 s a potencia constante
    e=np.sqrt(signal.sosfiltfilt(signal.butter(1,.5,fs=SR,output='sos'),np.tile((y**2).mean(1),3))[N:2*N].clip(1e-9)); y*=((e/np.median(e))**-.5)[:,None]   # sin hoyos: la voz la mueve la cara
    y*=10**((-20-mt.integrated_loudness(y))/20); pk=np.abs(y).max(); y=y if pk<.8 else np.tanh(y/.8)*.8; info('v_'+n,y)
    mp3('v_'+n,np.vstack([y[-int(.1*SR):],y,y[:int(.3*SR)]]))
def golpe(n,x,dur,lufs,hp=30,lp=4000,sat=1.4,cola=.4):
    x=x[:int(dur*SR)]; x=flt(x,hp,'high') if hp>30 else x; x=flt(x,lp,'low'); x/=np.abs(x).max()+1e-9; x=np.tanh(x*sat)/np.tanh(sat); x=ancho(x,.5)
    i=int(np.argmax(np.abs(x).max(1)>.04)); x=x[max(0,i-48):]; a=48; x[:a]*=np.linspace(0,1,a)[:,None]; k=int(cola*SR); x[-k:]*=np.linspace(1,0,k)[:,None]**2
    x*=10**((lufs-mc.integrated_loudness(x[:int(1.2*SR)]))/20); pk=np.abs(x).max(); x=x if pk<.9 else np.tanh(x/.9)*.9; info('g_'+n,x); mp3('g_'+n,x,'160k')
if len(sys.argv)<3:
    def S(p,ch,d,base=48,t=3): surge.load(find(p)); return surge.play([(.05,base+c,d,112) for c in ch],t).astype(float)
    nz=lambda x:x/(np.abs(x).max()+1e-9)
    pad=lambda a,b,w:(lambda n:np.vstack([a,np.zeros((n-len(a),2))])+np.vstack([b,np.zeros((n-len(b),2))])*w)(max(len(a),len(b)))
    golpe('x',pad(nz(S('Distorted FM',[0,1,-12],.35)),nz(S('Foul Throat',[0,13],.5)),.7),2.2,-16,60,3600,2.4)
    golpe('t',pad(nz(S('FX/Metal Pluck',[0,6],.4)),nz(S('Dark Whisper',[0,6],.5)),.4),2.2,-18,90,3400,1.4)
    golpe('c',nz(S('Plucks/VHS Soundtrack',[0,7,10,15],1.0,48,4)),3.2,-19,90,3000,1.1,1.2)
    golpe('l',pad(nz(S('Plucks/VHS Soundtrack',[0,7,12,16,23],1.0,48,4)),nz(S('OAH Choir',[12,16,19],1.2,48,4)),.35),3.2,-19,90,3600,1.1,1.2)
    golpe('bajo',nz(S('Distorted FM',[0],.5,36,2)),1.4,-16,30,1500,2.0,.5)
    for i,(b,k) in enumerate((('braam0_38','imp0'),('braam2_38','imp4'))): golpe(f'imp{i}',pad(nz(dec(f'{BANK}/{b}.mp3')),nz(dec(f'{BANK}/{k}.mp3')),.8),4.5,-13,30,3400,1.6,2)
