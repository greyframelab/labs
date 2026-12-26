"""EARTH: 6 loops hechos solo con registros sísmicos reales (nada de osciladores salvo resonadores afinados en Re menor)."""
import re,obspy,os,warnings,json;warnings.filterwarnings('ignore')
src=open('loops.py').read();exec(src[:src.index("# KICK ---")])
b=os.path.dirname(obspy.__file__)+'/'
def rd(f):x=obspy.read(b+f)[0].data.astype(np.float64);return x-x.mean()
day=rd('io/mseed/tests/data/CH.BALST..LH_two_channels');dayz=obspy.read(b+'io/mseed/tests/data/CH.BALST..LH_two_channels')[1].data.astype(float);dayz-=dayz.mean()
uh=rd('signal/tests/data/BW.UH4._.EHZ.D.2010.147.cut.slist.gz');nz=rd('signal/tests/data/CRLZ.HHZ.10.NZ.SAC')
def lev(x,w):e=np.sqrt(signal.fftconvolve(x**2,np.ones(w)/w,'same').clip(1e-9));return x/(e+np.median(e)*.5)          # iguala sin borrar el evento
def rs(x,secs):n=int(secs*SR);return np.interp(np.linspace(0,len(x)-1,n),np.arange(len(x)),x)
def reso(x,fs,q=60,gains=None):
    o=0
    for i,f in enumerate(fs):bb,a=signal.iirpeak(f,q,fs=SR);o=o+signal.lfilter(bb,a,x)*(gains[i] if gains else 1)
    return o
def nrm(x):return x/np.abs(x).max()
D2=73.42;LOOPN=int(9*SR)
def tile(L,R):V['kick'][:LOOPN*2]=np.stack([np.tile(L[:LOOPN],2),np.tile(R[:LOOPN],2)],1);
def seam(x,f=int(.4*SR)):x=x[:LOOPN+f].copy();w=np.linspace(0,1,f);x[:f]=x[:f]*w+x[LOOPN:LOOPN+f]*(1-w);return x[:LOOPN]
# A · 24 h de Suiza en 9 s, excitando un acorde
f=[[D2,D2*1.5,D2*2,D2*2.378,D2*3,D2*4],[D2,D2*1.335,D2*2,D2*2.67,D2*3.175,D2*4],[D2*.75,D2*1.5,D2*1.78,D2*2.25,D2*3,D2*3.56]][K]
L=seam(nrm(reso(lev(rs(np.roll(day,K*len(day)//3),9.5),9000),f,50,[1.6,1,1,.7,.6,.35])));Rr=seam(nrm(reso(lev(rs(np.roll(dayz,K*len(day)//3),9.5),9000),[q*1.003 for q in f],50,[1.6,1,1,.7,.6,.35])))
tile(L,Rr);V['kick']+=wet(V['kick'],.3,HALL);out('earthA',-22,[3.06],5000)
# B · temblor de Baviera a 25x: el retumbar tal cual
x=np.roll(rs(uh,9.4)[::[1,-1,1][K]],[0,0,int(4.5*SR)][K]);x=signal.sosfilt(signal.butter(4,[[28,900],[28,500],[40,1500]][K],'band',fs=SR,output='sos'),x);x=np.sign(x)*np.abs(nrm(x))**.55
tile(seam(x),seam(np.roll(x,int(.011*SR))));out('earthB',-20.5,[[1.2,1.32,2.5,5.3],[4.1,6.9,8.08,8.2],[.8,5.7,5.82,7]][K],4000)
# C · el golpe del temblor, tocado como percusión
i=int(np.abs(uh).argmax());ev=uh[i-60:i+1500];h=[]
def hitq(r_,d):y=np.interp(np.arange(0,len(ev)-1,r_),np.arange(len(ev)),ev)[:int(d*SR)];y=nrm(y);y=np.tanh(y*2.2);y[-600:]*=np.linspace(1,0,600);return y
sp=[100*q/SR for q in(18,26,36,52,75)]
for s in range(128):
    p=s%16;br=(s//16)%4;ph=s%64
    if cyc([5,7,4][K],16,br+K,ph) or cyc([3,2,3][K],[11,7,13][K],br,ph):
        k=(ph*[3,2,7][K]+K)%5;y=hitq(sp[k],.5);put('kick',y,s*ST,.8 if p%8==0 else .5,np.sin(ph*1.3)*.7);h.append(s*ST)
    if br==[3,1,3][K] and p==[12,12,8][K]:
        for j in range(10):put('kick',hitq(sp[4]*(1+.05*j),.06),s*ST+j*ST*.4,.3+.04*j,-.8+.16*j);h.append(s*ST+j*ST*.4)
out('earthC',-20,h,6000)
# D · núcleo: el día a cámara lenta, solo sub
x=seam(nrm(reso(lev(rs(dayz[[20000,45000,58000][K]:[42000,67000,80000][K]],9.5),20000),[[D2/2,D2*.75,D2],[D2/2,D2*.667,D2],[D2/2,D2*.594,D2*.89]][K],35,[1,.7,.8])));tile(x,x);out('earthD',-19.5,[0],400)
# E · Nueva Zelanda, 2009: el tren de ondas abierto por una puerta rítmica
x=lev(rs(nz,9.4),30000)*.5+rs(nz,9.4)/np.abs(nz).max()*4;x=nrm(signal.sosfilt(signal.butter(4,[60,2600],'band',fs=SR,output='sos'),x));e=np.zeros(LOOPN+SR);h=[]
for s in range(64):
    if cyc([7,5,10][K],16,(s//16)*[3,2,5][K],s):a=int(s*ST*SR);m=int(ST*SR*(1.6 if s%[3,2,5][K]==0 else .8));e[a:a+m]=np.minimum(1,np.arange(m)/90)*np.exp(-np.arange(m)/(m*.45));h.append(s*ST)
y=seam(x)*e[:LOOPN];z=seam(np.roll(x,700))*e[:LOOPN];tile(y,z);V['kick']+=wet(V['kick'],.12);out('earthE',-20,h,7000)
# F · pulsos: cada pico del día es un clic afinado
en=np.abs(signal.hilbert(lev(day,600)));pk,_=signal.find_peaks(en,distance=520,height=np.percentile(en,97));h=[]
sc=[[0,3,5,7,10,12,15,19],[-2,0,3,7,8,12,14,15],[0,5,7,10,12,17,19,24]][K]
for j,p_ in enumerate(pk):
    t=(p_/len(day)*9*[1,-1,1][K]+[0,9,4.5][K])%9;t=round(t/(ST/2))*(ST/2);w=day[max(0,p_-20):p_+120];g_=nrm(np.interp(np.linspace(0,len(w)-1,int(.12*SR)),np.arange(len(w)),w))
    y=reso(np.r_[g_,np.zeros(int(.4*SR))],[D2*4*2**(sc[int(en[p_]*7)%8]/12)],70)
    for v_ in(0,9):put('kick',nrm(y)*.5,t+v_,.6,np.sin(j*2.1)*.9);
    h.append(t)
V['kick']+=wet(V['kick'],.2,HALL);out('earthF',-22,h,6000)
o=json.load(open('pub/hits.json'));o.update({k:v for k,v in H.items()});json.dump(o,open('pub/hits.json','w'))
if K:raise SystemExit
# textura del globo: 64 vueltas x 512 muestras = 24 h seguidas
import cv2
z=lev(day,4000)*.5+day/np.abs(day).max()*5;n=len(z)//(64*512);t=z[:n*64*512].reshape(64,512,n);a=np.where(np.abs(t.max(2))>np.abs(t.min(2)),t.max(2),t.min(2));a=a/np.percentile(np.abs(a),99.7)
cv2.imwrite('pub/vid/earth.png',np.clip(128+a*120,0,255).astype(np.uint8));print('picos',len(pk))
