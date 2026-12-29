import sys
import numpy as np,subprocess,soundfile as sf,pyloudnorm as pl
from scipy import signal
"""C4NOPY, la música de OVERHEAD 7: vuelta de 100 s (36 compases a 86,4 BPM, pedal en Mi), circular y sin costura. V=1..3: misma forma y mismos golpes, otras voces.
Bancos: veil/snd, blind-spot/snd (Surge XT, GPL-3) y síntesis propia. Uso: python3 overhead/tools/c4nopy.py <1|2|3> <salida.wav> (necesita ffmpeg con rubberband)"""
import os
V=int(sys.argv[1]);RAIZ=os.path.abspath(os.path.join(os.path.dirname(__file__),"..",".."))
SR=48000;L=100.0;N=int(L*SR);BAR=L/36;PRE=.1;S16=BAR/16;D=RAIZ+'/veil/snd/'
rng=np.random.default_rng(549+V);C={}
def dec(f):
    if f not in C:C[f]=np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',f,'-ac','2','-ar',str(SR),'-f','f32le','-'],capture_output=True,check=True).stdout,np.float32).reshape(-1,2).astype(float)
    return C[f]
def tono(x,st):
    n=int(len(x)/2**(st/12));i=np.linspace(0,len(x)-1,n);return np.stack([np.interp(i,np.arange(len(x)),x[:,c]) for c in(0,1)],1)
flt=lambda x,f,t,o=2:signal.sosfilt(signal.butter(o,f,t,fs=SR,output='sos'),x,axis=0)
TR=-3   # el banco está en Sol; la pieza, en Mi
B=lambda:np.zeros((N,2))
def pon(b,x,t,g=1,pan=0):              # escritura circular: el final cae sobre el principio, bucle sin costura
    i=int(round(t*SR));k=(i+np.arange(len(x)))%N;np.add.at(b,k,x*g*np.array([np.cos((pan+1)*np.pi/4),np.sin((pan+1)*np.pi/4)])*1.414)
def s(n,st=0):return tono(dec(D+n+'.mp3'),TR+st)
def env(x,a,r):
    x=x.copy();a,r=int(a*SR),int(r*SR);x[:a]*=np.sin(np.linspace(0,np.pi/2,a))[:,None]**2;x[-r:]*=np.cos(np.linspace(0,np.pi/2,r))[:,None]**2;return x
T=np.arange(N)/SR
def curva(p):                          # automatización circular en compases
    t=[a*BAR for a,_ in p];v=[b for _,b in p];return np.interp(T,t,v,period=L)[:,None]
def largo(n,st=0):                     # drone que cubre el bucle entero, cruzado consigo mismo
    x=s(n,st)[int(.2*SR):-int(.4*SR)];X=int(6*SR);b=B();h=len(x)-X;k=int(np.ceil(N/h));paso=N/k;x=env(x,6,6)
    for i in range(k):pon(b,x[:int(paso)+X] if len(x)>int(paso)+X else x,i*paso/SR)
    return b
dr=B();co=B();sat=B();ri=B();enj=B();fx=B();sub=B()
# ---- drones
dr+=largo('dr_casa')*curva([(0,.9),(8,.8),(16,.55),(25.6,.75),(26,0),(26.6,.0),(31,0),(31.05,.9),(36,.9)])
dr+=largo('dr_boveda')*curva([(0,.35),(6,.6),(14,.3),(22,.8),(25.9,1),(26,0),(31,0),(31.05,.8),(36,.35)])
dr+=largo('dr_maquina')*curva([(0,0),(10,.0),(14,.55),(22,.55),(25.9,.8),(26,0),(26.5,.25),(31,.5),(33,.2),(36,0)])
# ---- los otros dueños: coro (OneWeb), tuba (Rusia), canto (China), pad (Europa)
for c,n,g in((1,'coro_hondo_g',.75),(5,'coro_cinta_e',.55),(9,'coro_hondo_e',.55),(13,'coro_cinta_a',.6),(17,'coro_hondo_g',.6),(21,'coro_hondo_a',.75),(23.5,'coro_cinta_a',.7),(31,'coro_hondo_g',1.1),(33.5,'coro_cinta_e',.6)):pon(co,s(n),c*BAR,g,rng.uniform(-.25,.25))
for c,n,g in((3,'pad_quietud_g',.5),(11,'pad_cuchillas_e',.45),(15,'pad_cine_a',.45),(20,'pad_cuchillas_g',.5),(23,'pad_cine_a',.6),(31,'pad_calor_g',.8)):pon(co,s(n),c*BAR,g)
for c,st,g in((4.5,0,.30),(12.75,-4,.28),(17.5,1,.30),(22,0,.34),(24,1,.38),(32.5,0,.34)):pon(co,s('no_tuba_55',st),c*BAR,g,.35)
for c,st,g in((8.5,0,.35),(16,1,.35),(21,-4,.4)):pon(co,s('ba_canto',st),c*BAR,g,-.2)
# ---- el paso de la máquina: compases 7 y 19 (el punto más cercano)
for c in(7,19):
    x=s('go_gong0');r=x[::-1];r=env(r[-int(min(len(r),BAR*1.5*SR)):],BAR*.9,.01);pon(sat,r,c*BAR-len(r)/SR,.55)
    pon(sat,s('go_braam0' if c==7 else 'go_braam3'),c*BAR,.75);pon(sat,s('go_imp3'),c*BAR,.8);pon(sat,s('go_metal3',-7),c*BAR+S16*3,.4,.4);pon(sat,s('ba_reese',0),(c-.75)*BAR,.5)
    n=int(7*BAR*SR);t=np.arange(n)/SR;q=(t-3.5*BAR)/BAR                   # motor: Doppler y panorama siguen al satélite
    f=164.8/2*2**(-1.2*np.tanh(q*1.1)/12);ph=2*np.pi*np.cumsum(f)/SR;am=np.exp(-(q/1.15)**2);m=sum(np.sin(ph*k*(1+.0013*k))/k**1.15 for k in(1,2,3,4,5,7));m*=(.72+.28*np.sin(2*np.pi*t/(S16*2)))*am;m=np.tanh(m*1.2)
    pn=np.clip(-q/1.8,-1,1);y=np.stack([m*np.cos((pn+1)*np.pi/4),m*np.sin((pn+1)*np.pi/4)],1);pon(sat,flt(y,1300,'low'),(c-3.5)*BAR,.20)
# ---- la primera máquina: un motor solo que cruza de lado a lado mientras corta (0,7 a 10,9 s)
n=int(10.4*SR);t=np.arange(n)/SR;u=t/10.4;f=82.4*2**(-2.2*np.tanh((u-.42)*3)/12);ph=2*np.pi*np.cumsum(f)/SR;w=sum(np.sin(ph*k*(1+.0011*k))/k**1.1 for k in(1,2,3,5,7,9));w=np.tanh(w*(.66+.34*np.sin(2*np.pi*t/(S16*3)))*1.1)*np.sin(np.pi*np.clip(u,0,1))**1.3;pn=np.clip((u-.45)*2.2,-1,1)*(1 if V!=2 else -1);w=np.stack([w*np.cos((pn+1)*np.pi/4),w*np.sin((pn+1)*np.pi/4)],1);pon(sat,flt(w,1500,'low'),.7,.34)
pon(sat,s('go_sub1'),.7,.5)
for j in range(13):                                    # las láminas de los demás dueños: placas graves, a tempo
    pos=3*BAR+round(j/12*3.1*BAR/S16)*S16;nm=('go_metal3','go_mt2','go_metal3','go_timp0')[(j+V)%4];pon(sat,flt(s(nm,[0,-5,1,-7,-2,-12][(j*2+V)%6]),1900,'low'),pos,.20+.012*j,[-.7,.5,-.2,.8,-.5,.1][j%6])
# ---- 808 afinado y ritmo roto, medio tiempo
def k808(d,f0=41.2,sl=0):
    t=np.arange(int((d+.05)*SR))/SR;f=f0*(1+2*np.exp(-t/.026))*2**(sl/12*np.clip(t/d,0,1)**1.6);p=2*np.pi*np.cumsum(f)/SR
    x=np.sin(p)+.32*np.sin(2*p)+.16*np.sin(3*p);x=np.tanh(1.7*x*np.exp(-t/(d*.42)))+.22*np.sin(2*np.pi*480*t)*np.exp(-t/.004);x*=np.minimum(1,(len(t)-np.arange(len(t)))/(.02*SR));return np.stack([x,x],1)
def seco():
    t=np.arange(int(.32*SR))/SR;p=2*np.pi*np.cumsum(125+115*np.exp(-t/.018))/SR;x=np.tanh(2.2*np.sin(p+1.6*np.sin(2*np.pi*331*t)*np.exp(-t/.03))*np.exp(-t/.075));return flt(np.stack([x,x],1),1600,'low')
def clic(f):
    t=np.arange(int(.03*SR))/SR;x=np.sin(2*np.pi*f*t+2.2*np.sin(2*np.pi*f*1.37*t))*np.exp(-t/.0035);return flt(np.stack([x,x],1),4200,'low')
GI=(V-1);KP=[[(0,1.6,0),(5,.35,0),(11,.5,0)],[(0,.5,0),(3,.3,0),(10,2.0,-5)],[(0,1.8,0),(6,.3,0),(13,.35,1)],[(2,.4,0),(7,.5,0),(12,.22,0),(13.33,.22,0),(14.66,.3,0)]]
SP=[[(8,1)],[(8,1),(15,.4)],[(8,1)],[(8,1),(11,.35)]];CP=[[2,3,6,9,14],[1,4,6,7,12,13],[3,5,10,14,15],[2,6,7,9,11]]
amb=lambda c:9<=c<18 or 20<=c<25.7
for c in range(36):
    if amb(c):
        lib=c in(12,16)
        for i,d,sl in KP[(c+GI)%4]:
            if lib and i>4:continue
            pon(sub,k808(d,41.2,sl),(c+i/16)*BAR,.62)
        for i,g in SP[c%4]:
            pon(ri,seco(),(c+i/16)*BAR,.42*g);
            if g==1:pon(ri,s('go_snr2' if c%2 else 'go_snrs1',-2),(c+i/16)*BAR,.33)
    if amb(c) or c in(8,32,33):
        for i in CP[(c*3+GI)%4]:pon(ri,clic(rng.uniform(1300,2000)),(c+i/16)*BAR+rng.uniform(0,.004),.15*rng.uniform(.5,1),rng.uniform(-.7,.7))
        if c%4==3:
            for j in range(6):pon(ri,clic(1500-90*j),(c+15/16+j/96)*BAR,.12*(1-j/8),-.6+.24*j)
for c,g in((9,.8),(13,.4),(20,.85),(24,.5)):pon(ri,s('go_k_orch'),c*BAR,g*.6)
# ---- SPACEX: el enjambre. Fuera de DUEÑO, apenas asoma; en DUEÑO (compases 26-31) es lo único que queda
Q=dict(a=s('pu_0'),b=s('pu_1'),c=s('pu_2'));Q12={k:tono(v,12) for k,v in Q.items()};Q7={k:tono(v,7) for k,v in Q.items()}
for c in range(36):
    due=26<=c<31
    for i in range(16):
        if due:
            f=c-26+i/16
            if f<.28:continue
            nv=1+int(f*1.1)                                            # cada compás, una voz más
            for v in range(min(nv,5)):
                if (i*[1,3,5,7,11][v]+v*2)%16<[9,5,6,4,7][v]:
                    x=[Q['c'],Q['a'],Q12['b'],Q7['a'],Q12['a']][v];pon(enj,x,(c+i/16)*BAR+[0,0,S16/2,S16/3,S16/4][v],[.60,.38,.20,.24,.15][v]*(.6+.4*rng.random())*(.55+.45*min(1,f/3)),[0,-.55,.6,.35,-.8][v])
        elif 10<=c<18 or 20<=c<26:
            if (i*5+c)%16<4:pon(enj,Q['a'],(c+i/16)*BAR,.17*rng.uniform(.6,1),rng.uniform(-.6,.6))
for j,f in enumerate((26.28,27,28,29,30)):pon(sub,k808(2.3 if j<4 else .5),f*BAR,.55)
pon(sub,k808(2.0,41.2,1),30.5*BAR,.5)
# ---- transiciones
x=s('go_imp5');pon(fx,x,26*BAR-.02,.55);pon(fx,s('go_troll0'),31*BAR,.75);pon(fx,s('go_imp0'),31*BAR,1);pon(fx,s('go_sub1'),31*BAR,.7);pon(fx,s('go_gong0',-5),31*BAR,.55)
r=s('coro_hondo_g')[::-1];r=env(r[-int(1.6*BAR*SR):],BAR,.01);pon(fx,r,31*BAR-len(r)/SR,.75)
for c,n in((2,'te_tex10'),(10,'te_tex20'),(18,'te_tex31'),(24,'te_tex15'),(33,'te_tex5')):x=dec(D+n+'.mp3');pon(fx,env(flt(x[:int(7*SR)],2200,'low'),1.5,2.5),c*BAR,.32,rng.uniform(-.4,.4))
# ---- BLIND SPOT: bucles de 4 compases a 106,67 BPM en Fa frigio (color 1) -> Mi frigio a 86,4
BS=RAIZ+'/blind-spot/snd/';RB={}
def bs(n,st=-1):
    k=(n,st)
    if k not in RB:
        x=np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',BS+n+'.mp3','-ac','2','-ar',str(SR),'-af',f'rubberband=tempo={9/(4*BAR):.6f}:pitch={2**(st/12):.6f}','-f','f32le','-'],capture_output=True,check=True).stdout,np.float32).reshape(-1,2).astype(float)
        o=int(PRE*4*BAR/9*SR);RB[k]=(x,o)
    return RB[k]
def frase(b,n,c,cc=4,g=.5,pan=0,lp=2600,hp=0,a=.02,r=.35,st=-1,des=0):    # cc compases desde el compás c; des = por dónde empieza la frase
    x,o=bs(n,st);i=o+int(des*BAR*SR);y=x[i:i+int((cc*BAR+r)*SR)];y=env(y,a,r);y=flt(y,lp,'low');y=flt(y,hp,'high') if hp else y;pon(b,y,c*BAR,g,pan)
syn=B();bp=B();ti=B()
for n,c,cc,g,lp in(((f'c1/pad{"DCE"[V-1]}'),2,4,.42,1500),('c1/padA2',6,4,.40,1700),(f'c1/pad{"BDA"[V-1]}2',12,4,.38,1700),(f'c1/pad{"EAB"[V-1]}',16,4,.40,1500),('c1/padC2',21,4,.42,1900),('c1/padD3',31,4,.5,1600)):frase(bp,n,c,cc,g,0,lp,110,1.2,2.2)
SY={1:(('c1/synthB',9,4,.34,-.25,1500),('c1/synthD2',13,4,.30,.3,1900),('c1/synthC3',15,3,.24,-.4,1900),('c1/synthF',20,4,.36,.2,1700),('c1/synthA2',22,3.9,.22,-.45,2200),('c1/synthD',24,1.9,.30,.4,2100),('c1/synthC',32,3,.24,.25,1500)),2:(('c1/synthF2',9,4,.34,.25,1500),('c1/synthC',12,4,.28,-.35,1800),('c1/synthB3',15,3,.32,.1,1600),('c1/synthE',20,4,.24,-.4,1900),('c1/synthD3',21,4,.28,.35,2000),('c1/synthB2',24,1.9,.34,0,1700),('c1/synthF3',32,3,.26,-.25,1400)),3:(('c1/synthC2',9,4,.28,-.3,1700),('c1/synthF',11,4,.32,.2,1500),('c1/synthA3',14,4,.20,.45,2100),('c1/synthD',20,4,.30,-.2,1800),('c1/synthB',22,3.9,.34,.3,1600),('c1/synthE3',24,1.9,.24,-.4,2100),('c1/synthD2',32,3,.24,.2,1500))}[V]
for n,c,cc,g,pan,lp in SY:frase(syn,n,c,cc,g,pan,lp,130)
PK={1:(('percB2',10,2,.24),('percE',13,3,.22),('percB3',16,2,.26),('percC2',20,4,.24),('percE3',23,2.8,.28)),2:(('percF',10,3,.20),('percC',14,4,.22),('percE2',20,3,.24),('percB',23,2.8,.26)),3:(('percE3',10,2,.22),('percF2',13,3,.20),('percD2',16,2,.34),('percB3',20,3,.26),('percC3',23,2.8,.26))}[V]
for n,c,cc,g in PK:frase(ti,n,c,cc,g,0,3600,160,.004,.05,0)
for n,c,cc,g,lp in(('c1/earthF2',4,4,.30,1300),('c1/earthF',17,4,.32,1300),('c1/earthA2',25,1,.4,1500)):frase(bp,n,c,cc,g,0,lp,140,.8,1.5)
# ---- salas (convolución circular)
def sala(x,ir,g,lp=1700):
    h=flt(dec(D+ir+'.mp3'),lp,'low');h=flt(h,120,'high');h=h[:N];h=h/np.sqrt((h**2).sum(0)).max();y=np.stack([np.fft.irfft(np.fft.rfft(x[:,c])*np.fft.rfft(h[:,c],N),N) for c in(0,1)],1);return y*g
corte=np.ones((N,1));a,b=int((26*BAR+.05)*SR),int(26.27*BAR*SR);corte[a:b]=0;r=int(.03*SR);corte[a-r:a,0]=np.linspace(1,0,r);corte[b:b+r//10,0]=np.linspace(0,1,r//10)
post=np.ones((N,1));z=int(26.27*BAR*SR);zf=int(31*BAR*SR);post[a:zf]=.0;post[a-r:a,0]=np.linspace(1,0,r)      # en DUEÑO, las salas de los demás se callan
duck=np.ones(N)
wet=sala(co+sat*.7+fx*.5+bp*1.0+syn*1.5,'ir_space',.55)*post+sala(ri*.8+enj*.35+ti*1.3,'ir_hall',.32,2600)
med=dr*.66+co*.55*post+bp*2.3*post+syn*3.2*post+ti*3.4*post+wet;e=np.abs(sub).max(1);e=signal.sosfiltfilt(signal.butter(1,6,fs=SR,output='sos'),e);med*=(1-.45*np.clip(e/.5,0,1))[:,None]
vs=dict(bs_pads=bp*2.3,bs_synths=syn*3.2,bs_perc=ti*3.4,drones=dr*.9,otros=co*.62*post,maquina=sat*.8,ritmo=ri*.95,spacex=enj*1.0,sub=sub*.85,fx=fx*.75)
m=(med+sat*.8+ri*.95+enj*1.0+sub*.85+fx*.75)*corte
m=flt(np.vstack([m[-SR*4:],m]),25,'high')[SR*4:];m=flt(np.vstack([m[-SR*4:],m]),9500,'low')[SR*4:]
lo=m.mean(1);lo=signal.sosfiltfilt(signal.butter(2,120,fs=SR,output='sos'),lo);lat=(m[:,0]-m[:,1])/2;lat=signal.sosfiltfilt(signal.butter(2,140,'high',fs=SR,output='sos'),lat);mid=m.mean(1);m=np.stack([mid+lat,mid-lat],1)
met=pl.Meter(SR)
for _ in range(4):
    m*=10**((-14-met.integrated_loudness(m))/20);u=signal.resample_poly(m,4,1,axis=0);p=np.abs(u).max(1).reshape(-1,4).max(1);g=np.minimum(1,.84/np.maximum(p,1e-6))
    from scipy.ndimage import minimum_filter1d,uniform_filter1d
    w=int(.006*SR);g=uniform_filter1d(minimum_filter1d(g,w*2+1,mode='wrap'),w,mode='wrap');m*=g[:,None]
u=signal.resample_poly(m,4,1,axis=0);print('LUFS %.1f TP %.2f dB'%(met.integrated_loudness(m),20*np.log10(np.abs(u).max())))
sf.write(sys.argv[2],m,SR,subtype='PCM_24')
F=np.abs(np.fft.rfft(m.mean(1)))**2;fr=np.fft.rfftfreq(N,1/SR)
for a,b in((20,60),(60,120),(120,500),(500,2000),(2000,6000),(6000,12000)):print(a,b,'%.1f dB'%(10*np.log10(F[(fr>=a)&(fr<b)].sum()/F.sum())))
for i in range(0,36,2):
    q=m[int(i*BAR*SR):int((i+2)*BAR*SR)];print('c%02d %5.1f s  %.1f'%(i,i*BAR,met.integrated_loudness(q)),end=' | ')
print('\ncostura',np.abs(m[0]-m[-1]))
for k,v in vs.items():print(k,'%.1f'%(20*np.log10(np.sqrt((v**2).mean())+1e-9)))
