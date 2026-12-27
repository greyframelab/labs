"""Los 18 loops de SYNTH con Surge XT (GPL-3, presets de fábrica). 9 s = 4 compases a 106,67 BPM. Se tocan dos vueltas y se guarda la segunda.
SURGE=<carpeta de Surge XT 1.3.4> BANK=<daemon/bank> python3 synths.py <carpeta de salida>"""
import surge,numpy as np,sys,os,json,subprocess,soundfile as sf,pyloudnorm as pl,random
from scipy import signal
from pedalboard import Pedalboard,Chorus,LadderFilter,Compressor
SR=48000;ST=.140625;TONO=int(os.environ.get('TONO','0'));MODO={'frigio':{2:-1},'dorico':{8:1},'':{}}[os.environ.get('MODO','')];OUT=sys.argv[1];BANK=os.environ['BANK'];os.makedirs(OUT,exist_ok=True)
dec=lambda f:np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',f,'-ac','2','-ar',str(SR),'-f','f32le','-'],capture_output=True).stdout,np.float32).reshape(-1,2)
ir=[dec(f'{BANK}/ir_{k}.wav')[:int(d*SR)] for k,d in(('plate',1.3),('hall',3))];ir=[i/np.sqrt((i**2).sum(0)) for i in ir]
flt=lambda x,f,t,o=2:signal.sosfilt(signal.butter(o,f,t,fs=SR,output='sos'),x,axis=0)
rev=lambda x,i:np.stack([signal.oaconvolve(flt(x,250,'high')[:,c],ir[i][:,c])[:len(x)] for c in(0,1)],1)
# frase = 4 compases de 16 separados por |. nota: paso:semitonos sobre Re4 (+ acorde) /largo en pasos *golpes en la ráfaga
def parse(s,base,ln,rng,lead=0,hum=.004):
    ev,hits=[],[]
    for v in(0,1):
        for b,bar in enumerate(s.split('|')):
            for tok in bar.split():
                a,r=tok.split(':');k=1;l=ln
                if'*'in r:r,q=r.split('*');k=int(q)
                if'/'in r:r,q=r.split('/');l=float(q)
                p=float(a);t0=(v*64+b*16+p)*ST
                for j in range(k):
                    t=t0+j*(l*ST/k if k>1 else 0);d=l*ST/k*.8 if k>1 else l*ST;vel=int((112 if p%4==0 else 92)*(1-.45*j/k));
                    if v:hits.append(round(t-64*ST,3))
                    for n in r.split('+'):ev.append((max(0,t-lead+(rng.random()*hum if p%4 else 0)),base+int(n)+MODO.get(int(n)%12,0),d,max(30,vel+rng.randint(-6,6))))
    return ev,sorted(set(hits))
Q=dict(
A=dict(p='Plucks/VHS Soundtrack',base=62,ln=1.8,lp=4200,wet=(1,.22),f=[
 '0:7 3:3 6:2 10:-2 13:0/1*2|0:10 3:7 6:2 10:3|0:7 3:3 6:2 10:-2 12:-4/3|2:3 6:2 8:0 14:-5',
 '0:0 2:3 5:7 11:10|0:12 3:10 6:7 12:3/1*3|0:0 2:3 5:7 11:14|0:12 6:10 9:7 12:2',
 '0:14 4:12 7:7|1:10 4:7 10:3 13:2/1*2|0:14 4:12 7:7 14:5|0:3 3:2 6:0 11:-5']),
B=dict(p='Polysynths/Jupiter-8',base=50,ln=5,lead=.009,lp=3800,wet=(1,.24),sweep=(500,3600,2),f=[
 '0:0+7+14+15 6:0+7+12+14/3|0:-4+3+8+14/7 10:-4+3+7+12/4|0:-2+5+12+14 6:-2+5+10+12/3|0:-5+2+7+10/6 11:-5+2+5+9/4',
 '0:0+7+10+15/7 11:2+7+14/2|3:3+10+14/5 12:3+7+12/3|0:0+7+10+17/7 11:2+9+14/2|3:-4+3+7+12/9',
 '0:-4+3+7+14/9 12:-2+5/2|0:-2+5+9+12/9|0:0+7+14+15/9 12:3+7/2|0:0+5+10+12/6 8:0+3+7+12/6']),
C=dict(p='Plucks/Saw Pluck',base=50,ln=.8,lp=5200,wet=(0,.10),sweep=(380,3800,1),res=.35,f=[
 '0:0 1:12 3:7 4:0 6:10 7:12 9:3 10:0 12:7 14:15 15:12/1*2|0:0 1:12 3:7 5:3 6:10 8:0 9:14 11:7 12:0 14:10|0:0 1:12 3:7 4:0 6:10 7:12 9:3 10:0 12:7 14:17 15:15|0:0 2:12 3:7 5:3 6:10 8:0/2*6 11:7 13:12 14:10',
 '0:0 3:0 4:12 6:15 7:14 10:7 11:0 13:3|0:0 3:0 4:12 6:10 9:7 12:0/2*4 15:3|0:0 3:0 4:12 6:15 7:14 10:7 11:0 13:3|0:-4 3:-4 4:8 6:12 8:-2 10:-2 11:10 13:14',
 '0:0 2:7 4:14 5:12 7:7 9:0 11:15 13:14|0:0 2:7 4:10 5:12 7:3 9:0 10:7/2*5 14:12|0:0 2:7 4:14 5:17 7:15 9:0 11:7 13:12|0:0 1:0 4:7 6:10 9:12 10:14 12:15/2*3 15:12']),
D=dict(p='Leads/Moogy Saw',base=50,ln=3.4,lp=3400,wet=(1,.30),mono=1,f=[
 '0:12/6 7:15/2.5 10:14/5|0:10/7 8:7/6|0:12/6 7:19/2.5 10:17/5|0:14/5 6:10/3 10:9/5',
 '2:7/5 8:10/2 10:12/6|2:14/9 13:15/2|0:14/3 4:12/4 9:7/6|2:5/4 7:3/8',
 '0:0/10 12:7/3|0:8/8 10:7/2 12:3/3|0:0/10 12:10/3|0:12/6 7:14/2 9:12/6']),
E=dict(p='Polysynths/Retrograde',base=62,ln=.9,lead=.010,tune=-.112,lp=4600,wet=(0,.42),f=[
 '0:0+3+7+10 3:0+3+7+10/.6 10:0+3+7+10|2:-4+0+3+7 5:-4+0+3+7/.6 12:-4+0+3+7/1*3|0:0+3+7+10 3:0+3+7+10/.6 10:-2+2+5+10|2:-2+2+5+9 7:-2+2+5+9/.6 14:-5+2+5',
 '2:0+3+7+14 6:0+3+7+14/.6 11:0+3+7+12|0:0+3+7+14/.6 6:0+3+7+12 13:0+3+7+10/1*2|2:-4+3+7+12 6:-4+3+7+12/.6 11:-4+3+7+10|0:-2+2+5+12/.6 6:-2+2+5+10 9:-2+2+5+9/2*5',
 '0:0+5+7+10 6:0+5+7+10/.6 7:0+5+7+10/.6 14:0+3+7+12|4:0+3+7+12 10:0+3+7+10/.6|0:3+7+10+14 6:3+7+10+14/.6 7:3+7+10+14/.6 14:2+5+9+12|4:2+5+9+12 11:0+3+7+10/3*8']),
F=dict(p='Plucks/Soft Sync Saw',base=50,ln=1,lead=.006,lp=4800,wet=(0,.14),f=[
 '0:0/2*3 5:12 7:7/1*2 11:3/3*7|2:10 4:0/2*5 9:14 13:7/1*3|0:0/2*3 5:12 7:15/1*2 11:3/3*9|3:-2 6:5/2*4 10:10 12:12/3*12',
 '1:7 3:7/1*2 8:0/3*8 13:10|0:12/2*6 6:3 9:7/1*3 14:0|1:7 3:7/1*2 8:0/3*8 13:14|0:15/2*6 4:12 7:7 10:3/4*14',
 '0:0 4:12/3*5 9:10/1*2 12:7|1:3 5:0/4*12 11:14 14:12/1*2|0:0 4:12/3*5 9:17/1*2 12:15|2:14/2*4 6:10 8:7/2*5 12:0/3*10'])) 
NAME=dict(A='TAPE KEYS',B='POLY',C='SEQUENCE',D='SOLO',E='STABS',F='SYNC GLITCH')
mt=pl.Meter(SR);H={}
def widthfix(x):
    m=x.mean(1);s=(x[:,0]-x[:,1])/2;s=flt(s[:,None],180,'high')[:,0];g=min(1,.55*np.sqrt((m**2).mean())/(np.sqrt((s**2).mean())+1e-9));return np.stack([m+s*g,m-s*g],1)
for n in(sys.argv[2] if len(sys.argv)>2 else 'ABCDEF'):
    q=Q[n]
    for w in range(3):
        rng=random.Random(w*7+ord(n));ev,h=parse(q['f'][w],q['base']+TONO,q['ln'],rng,q.get('lead',0));P=surge.load(q['p'])
        if'tune'in q:P.parameters['a_pitch'].raw_value=.5+q['tune']/14           # semitonos
        x=surge.play(ev,18.6).astype(np.float64)
        if not q.get('mono'):x=Pedalboard([Chorus(rate_hz=.35,depth=.12,centre_delay_ms=9,feedback=0,mix=.35)])(x.T.astype(np.float32),SR).T.astype(np.float64)
        if'sweep'in q:                                                    # filtro de 24 dB que respira con el compás
            lo,hi,bars=q['sweep'];b=256;f=LadderFilter(LadderFilter.Mode.LPF24,cutoff_hz=lo,resonance=q.get('res',.15),drive=1.4);y=[];pd=Pedalboard([f])
            for i in range(0,len(x),b):
                ph=(i/SR)/(bars*16*ST)*2*np.pi+w*1.3;f.cutoff_hz=float(lo*(hi/lo)**(.5-.5*np.cos(ph)));y.append(pd.process(x[i:i+b].T.astype(np.float32),SR,reset=i==0).T)
            x=np.vstack(y).astype(np.float64)
        x/=np.abs(x).max()+1e-9;x=np.tanh(x*1.5)/np.tanh(1.5);x=flt(flt(x,90,'high'),q['lp'],'low')
        x=widthfix(x+rev(x,q['wet'][0])*q['wet'][1])
        x=Pedalboard([Compressor(threshold_db=-16,ratio=2.5,attack_ms=8,release_ms=120)])(x.T.astype(np.float32),SR).T
        a=int(9*SR);y=x[a:2*a];y=y*10**((-20.5-mt.integrated_loudness(y))/20);pk=np.abs(y).max()
        if pk>.8:y=np.tanh(y/pk*1.3)/np.tanh(1.3)*.8
        c=int(.01*SR);y[:c]=y[:c]*np.linspace(0,1,c)[:,None]+x[2*a:2*a+c]*(np.abs(y).max()/np.abs(x[a:2*a]).max())*np.linspace(1,0,c)[:,None]
        z=np.vstack([y[-int(.1*SR):],y,y[:int(.3*SR)]]);k='synth'+n+['','2','3'][w];sf.write(f'{OUT}/raw_{k}.wav',y,SR,subtype='FLOAT');sf.write(f'{OUT}/z.wav',z,SR);subprocess.run(['ffmpeg','-v','error','-y','-i',f'{OUT}/z.wav','-b:a','160k',f'{OUT}/{k}.mp3'],check=True)
        H[k]=sorted({t for t in h if 0<=t<9});f_,p=signal.welch(y.mean(1),SR,nperseg=8192);print(k,NAME[n],'LUFS',round(mt.integrated_loudness(y),1),'pico',round(float(np.abs(y).max()),2),'centro',int((f_*p).sum()/p.sum()),'agudos',int(10*np.log10(p[f_>2500].sum()/p.sum())),'mono',round(20*np.log10(np.sqrt((y.mean(1)**2).mean())/np.sqrt((y**2).mean())),1),'costura',round(float(np.abs(y[0]-y[-1]).max()),3),len(H[k]))
json.dump(H,open(OUT+'/hits_synth.json','w'))
