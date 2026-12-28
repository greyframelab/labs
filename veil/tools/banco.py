"""El banco de sonido de VEIL (V3IL v5). Synths: Surge XT 1.3.4 (GPL-3) con presets de fábrica y de terceros incluidos; golpes y texturas: daemon/bank.
Todo en Sol. SURGE=<carpeta de Surge XT> BANK=<daemon/bank> PYTHONPATH=<blind-spot/tools> python3 banco.py <veil/snd>
Clases: loop (drones sin costura, con cola de 0,15 s antes y 0,3 s después), acorde (pads y coros), nota (synths), golpe, textura, sala."""
import surge,numpy as np,sys,os,json,subprocess,soundfile as sf,pyloudnorm as pl,warnings
from scipy import signal
from math import gcd
warnings.filterwarnings('ignore')
SR=48000;OUT=sys.argv[1];SOLO=sys.argv[2:];BANK=os.environ['BANK'];os.makedirs(OUT,exist_ok=True)
flt=lambda x,f,t,o=2:signal.sosfilt(signal.butter(o,f,t,fs=SR,output='sos'),x,axis=0)
dec=lambda f:np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',f'{BANK}/{f}','-ac','2','-ar',str(SR),'-f','f32le','-'],capture_output=True).stdout,np.float32).reshape(-1,2).astype(float)
def tono(x,st):                                   # cambia el tono (y la duración) st semitonos
    if abs(st)<.01:return x
    n=int(len(x)/2**(st/12));i=np.linspace(0,len(x)-1,n);return np.stack([np.interp(i,np.arange(len(x)),x[:,c]) for c in(0,1)],1)
def ancho(x,k=.5):                                # grave en mono y lados contenidos
    m=x.mean(1);s=flt(((x[:,0]-x[:,1])/2)[:,None],170,'high')[:,0];g=min(1,k*np.sqrt((m**2).mean())/(np.sqrt((s**2).mean())+1e-9));return np.stack([m+s*g,m-s*g],1)
def nivel(x,L,pk=.89):
    v=pl.Meter(SR,block_size=.4).integrated_loudness(np.vstack([x,x,x]) if len(x)<SR else x);x=x*10**((L-v)/20);p=abs(x).max();return np.tanh(x/p*1.0)*pk if p>1.6 else x*min(1,pk/p)
def bordes(x,a,b):
    a,b=int(a*SR),int(b*SR);x=x.copy();x[:a]*=np.sin(np.linspace(0,np.pi/2,a))[:,None]**2;x[-b:]*=np.cos(np.linspace(0,np.pi/2,b))[:,None]**2;return x
M={}
def guarda(n,x,kbps,**k):
    f=f'{OUT}/{n}.wav';sf.write(f,x,SR,subtype='PCM_24');subprocess.run(['ffmpeg','-y','-v','error','-i',f,'-c:a','libmp3lame','-b:a',f'{kbps}k',f'{OUT}/{n}.mp3'],check=True);os.remove(f);M[n]=k;print(n,round(len(x)/SR,1),k,flush=True)
def capa(p,notas,dur,vel=88,t=0,cola=0):
    surge.load(p);return surge.play([(t,m,dur-t,vel) for m in notas],dur+cola).astype(float)
def norm(x):return x/(np.sqrt((x**2).mean())+1e-9)*.1
# ---- DRONES: tres presets superpuestos, 36 s sin costura. dato = qué lectura los llama
DR=dict(
 casa=[('Jacky Ligon/Atmospheres/Planet Surge',[31,43,50],1,900),('Basses/Mellow',[31],.7,400),('Jacky Ligon/Pads/Granularity',[43,50],.6,1200)],
 maquina=[('Psiome Send Sound/Basses/Phaser Modular',[31,38],1,800),('Bluelight/Pads/Res Wave Shift',[43,50],.8,1500),('Inigo Kennedy/Atmospheres/Deep Space 5',[31,43],.7,900)],
 boveda=[('Inigo Kennedy/Atmospheres/Winter 6',[31,43,50],1,1100),('Slowboat/Atmospheres/5th Harmonics',[31,43],.8,1400),('Emu/Pads/Ghostly Voices',[43,55],.5,1600)],
 piel=[('Jacky Ligon/Soundscapes/X-Wave Minimalism',[43,50],1,1500),('Xenofish/Pads/Biosphere',[31,43],.9,900),('Psiome Send Sound/Pads/Texture Space',[43,55],.7,1500)],
 viento=[('Bluelight/Pads/Gods',[31,43,50],1,1500),('Inigo Kennedy/Atmospheres/Deep Space 4',[31,43,50],.8,1000),('Databroth/Pads/Ember',[55,62],.5,1700)],
 tormenta=[('Psiome Send Sound/Basses/Distort',[31,38],1,1100),('Zoozither/Vox/Hell Choir 1',[43,44,50],.8,1500),('Jacky Ligon/Atmospheres/Orchestral',[43,49],.7,1500)])
def drone(n):
    L,X=36,6;y=0
    for p,ns,g,lp in DR[n]:
        x=norm(flt(capa(p,ns,L+X+6),lp,'low',3)[6*SR:(6+L+X)*SR]);y=y+x*g
    y=flt(y,28,'high');f=np.sin(np.linspace(0,np.pi/2,X*SR))[:,None];z=y[:L*SR].copy();z[:X*SR]=y[:X*SR]*f+y[L*SR:(L+X)*SR]*np.sqrt(1-f**2)
    z=nivel(ancho(z),-20);z=np.vstack([z[-int(.15*SR):],z,z[:int(.3*SR)]]);guarda('dr_'+n,z,112,tipo='loop',dur=L)
# ---- ACORDES: Solm9 · Mi♭maj7 · La♭maj7 (el desvío de semitono) · Dom7
AC=dict(g=[43,50,58,62,69],e=[39,46,55,58,62],a=[44,51,60,63,67],c=[36,48,55,58,63])
PA=dict(cuchillas=('Databroth/Pads/Run The Blades',1800),quietud=('Vospi/Pads/Stillness In Time',1900),cine=('TNMG/Pads/Motion Picture',1700),calor=('Pads/MKS-70 Warm Pad',1500))
CO=dict(hondo=('Giana Brotherz/Pads/Deep Choir',1700),cinta=('Slowboat/Pads/Choir Space ',1900))
def acordes():
    for k,D,L in(('pad',PA,-21),('coro',CO,-22)):
        for n,(p,lp) in D.items():
            for a in('gea' if k=='coro' else 'geac'):
                ns=AC[a] if k=='pad' else AC[a][1:4];x=flt(capa(p,ns,9,82,cola=5),lp,'low',2);x=flt(x,90 if k=='pad' else 140,'high');guarda(f'{k}_{n}_{a}',nivel(ancho(bordes(x,1.6,3.5),.6),L),96,tipo='acorde',dur=14)
# ---- NOTAS: synths que tocan las cifras de la lectura (raíz Sol3 y Sol4)
NO=dict(retro=('Polysynths/Retrograde',2.2,2600,-.112),cinta=('Plucks/VHS Soundtrack',2.5,2600,0),tuba=('Psiome Send Sound/Leads/Tuba Cello',4,1700,0),cuerda=('Kinsey Dulcet/Keys/Solo String DX Stack',4.5,2000,0),xp=('Polysynths/Xpander 1',3,1900,0))
def notas():
    for n,(p,d,lp,tn) in NO.items():
        for r in(55,67):
            surge.load(p)
            if tn:surge.PL.parameters['a_pitch'].raw_value=.5+tn/14
            x=surge.play([(0,r,d,96)],d+2.5).astype(float);x=flt(flt(x,lp,'low',2),110,'high');guarda(f'no_{n}_{r}',nivel(ancho(bordes(x,.004,1.8)),-19),96,tipo='nota',raiz=r)
    for i,(p,lp) in enumerate((('Plucks/Saw Pluck',1500),('Plucks/Soft Sync Saw',1300),('Basses/Mellow',900))):     # pulso grave de la máquina
        x=capa(p,[43],.22,104,cola=.9);guarda(f'pu_{i}',nivel(ancho(bordes(flt(x,lp,'low',3),.002,.4),.3),-18),96,tipo='nota',raiz=43)
    x=capa('Psiome Send Sound/Basses/Distort',[31],7,100,cola=1);guarda('ba_reese',nivel(ancho(bordes(flt(flt(x,900,'low',3),30,'high'),.05,2),.3),-17),112,tipo='nota',raiz=31)
    x=capa('Jacky Ligon/Soundscapes/Gliding',[31,43],10,90,cola=3);guarda('ba_canto',nivel(ancho(bordes(flt(flt(x,1100,'low',3),32,'high'),1.5,4),.4),-19),96,tipo='nota',raiz=31)
# ---- GOLPES, impactos y texturas del banco de DAEMON
GO=dict(k_orch=(900,-14),k_taiko=(900,-14),k_drk=(1000,-14),k_boom=(1200,-13),taiko0=(1100,-16),taiko4=(1100,-15),timp0=(1000,-17),snr2=(1300,-17),snrs1=(1500,-20),mt2=(1700,-21),metal3=(1500,-21),gong0=(1600,-20),imp0=(1500,-14),imp3=(1300,-13),imp5=(1600,-15),sub1=(900,-14),braam0_44=(1500,-16),braam3_44=(1500,-18),troll0=(1300,-19))
TE=dict(tex4=0,tex15=0,tex31=0,tex50=0,tex11=0,tex10=0,tex5=0,tex20=0)
def clase(x):                                      # tono dominante -> cuánto hay que moverlo hasta Sol, Si♭ o Re
    f,P=signal.welch(x.mean(1),SR,nperseg=32768);k=(f>70)&(f<1200);m=69+12*np.log2(f[k]/440);C=np.zeros(120);np.add.at(C,(np.round(m*10)%120).astype(int),P[k]);C=np.convolve(np.r_[C[-2:],C,C[:2]],np.ones(5),'valid');p=C.argmax()/10
    return min((((q-p+6)%12)-6 for q in(7,10,2)),key=abs)
def banco():
    ext=lambda i:next(f for f in(i+'.mp3',i+'.wav') if os.path.exists(f'{BANK}/{f}'))
    for i,(lp,L) in GO.items():
        x=dec(ext(i));x=tono(x,-1) if i.endswith('_44') else x;x=flt(flt(x,lp,'low',3),26,'high');d=min(len(x)/SR,7);x=bordes(x[:int(d*SR)],.0008,min(1.2,d*.45));guarda('go_'+i.replace('_44',''),nivel(ancho(x,.4),L),96,tipo='golpe')
    for i in TE:
        x=dec(ext(i));s=clase(x);x=flt(flt(tono(x,s),1900,'low',3),120,'high');guarda('te_'+i,nivel(ancho(bordes(x,2.5,4),.7),-22),96,tipo='textura',giro=round(s,2))
    for n,d in(('ir_hall',4.5),('ir_space',7)):
        x=dec(n+'.wav')[:int(d*SR)];x=bordes(flt(x,2200,'low'),.0005,d*.4);x/=np.sqrt((x**2).sum(0));guarda(n,x/abs(x).max()*.9,112,tipo='sala')
T=dict(drones=lambda:[drone(n) for n in DR],acordes=acordes,notas=notas,banco=banco)
for t in(SOLO or T):T[t]()
j=f'{OUT}/banco.json';V=json.load(open(j)) if os.path.exists(j) else {};V.update(M);json.dump(V,open(j,'w'),indent=0,ensure_ascii=False)
