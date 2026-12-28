"""CORTEX 2.1 · cuatro sueños. Cada uno: tempo, tono, escala, batería, bajo, sintes, dron y notas de mano propios.
   17 láminas x 5 cables x 4 sueños = 340 frases. Dentro de un sueño todo comparte tono: cualquier mezcla de láminas suena bien.
   python3 banco3.py A B C D"""
import sys;sys.path.insert(0,'/home/claude/c2')
from voidlib import *
import voidlib,numpy as np,json,subprocess,os
from scipy import signal
import mne;mne.set_log_level('ERROR')
OUT='/home/claude/c2/fuente/snd3';os.makedirs(OUT,exist_ok=True)
sos=lambda x,s:signal.sosfilt(s,x,axis=0)
lp=lambda x,f,o=2:sos(x,signal.butter(o,min(f,23000)/(SR/2),output='sos'));hp=lambda x,f,o=2:sos(x,signal.butter(o,f/(SR/2),'high',output='sos'));bp=lambda x,a,b,o=2:sos(x,signal.butter(o,[a/(SR/2),b/(SR/2)],'band',output='sos'))
saw,sqr=signal.sawtooth,signal.square
Z=np.fromfile('/home/claude/c2/noche.bin','u1').reshape(-1,6,5)/255*1.5;ZZ=np.array_split(Z,17)
D=np.array([a.mean((0,2)) for a in ZZ]);D=(D-D.min(0))/(D.max(0)-D.min(0));de,th,al,si,be,ga=D.T
raw=mne.io.read_raw_edf('/home/claude/c2/data/n16.edf',preload=False);nm={c.upper():c for c in raw.ch_names};chs=[nm[c] for c in['FP2-F4','F4-C4','C4-P4','P4-O2','C4-A1']];fs=100.
R1,R2=ir(5,1900,.02,3),ir(1.1,3400,.006,5)
KIT={'A':dict(bpm=108,r=27,esc=[0,3,5,7,10]),'B':dict(bpm=122,r=25,esc=[0,1,5,7,8]),'C':dict(bpm=88,r=31,esc=[0,2,3,7,8]),'D':dict(bpm=100,r=34,esc=[0,3,6,7,10])}
K_=sys.argv[1] if len(sys.argv)>1 and __name__!='__main__' else 'A'
class E:pass
g=E()
def usa(k):
    g.k=k;c=KIT[k];g.st=60/c['bpm']/4;g.bar=16*g.st;g.L=2*g.bar;g.n1=int(round(g.L*SR));g.N=2*g.n1+int(4*SR);g.r=c['r'];g.F=hz(c['r']);g.esc=c['esc'];g.H={}
def pasos(k,c,b):x=ZZ[k][:,b,c].mean(1);e=np.array([a.mean() for a in np.array_split(x,32)]);return (e-e.mean())/(e.std()+1e-9)
def add(b,y,s,v=1,pan=0,dt=0):
    for q in(0,1):place(b,y,q*g.L+s*g.st+dt,pan,v)
def save(n,z,br='96k'):
    t=f'/tmp/{n}.wav';sf.write(t,z,SR);subprocess.run(['ffmpeg','-v','error','-y','-i',t,'-b:a',br,f'{OUT}/{n}.mp3'],check=True);os.remove(t)
def fin(n,b,db,hits=(),lpf=9000,w=0,room=0):
    if w:b=b+verb(b,R1,w,220)
    if room:b=b+verb(b,R2,room,180)
    b=lp(b,lpf,1);y=b[g.n1:2*g.n1].astype('f8');y*=10**(db/20)/(np.sqrt((y**2).mean())+1e-9);p=np.abs(y).max()
    if p>.9:y=np.tanh(y/p*1.5)/np.tanh(1.5)*.9
    save(g.k+n,np.vstack([y[-int(.1*SR):],y,y[:int(.3*SR)]]));g.H[n]=sorted({round(float(h)%g.L,4) for h in hits})
env=lambda x,a,d:(1-np.exp(-x/a))*np.exp(-x/d)
def fade(y,q=.04):q=int(q*SR);y=y.copy();y[-q:]*=np.linspace(1,0,q);return y
# ---------- bombos
def k808(v,tail,slide=0,click=.5,sw=3.2,f0=None):
    f0=f0 or g.F;x=T(min(tail*4.5,3.2));c=np.clip(x/(tail*2.2),0,1)**1.4;f=f0*2**(slide/12*c)*(1+sw*np.exp(-x/.022));p=2*np.pi*np.cumsum(f)/SR
    y=np.sin(p)+.36*np.sin(2*p)*np.exp(-x/(tail*.7))+.24*np.sin(3*p)*np.exp(-x/(tail*.45))+.12*np.sin(5*p)*np.exp(-x/(tail*.2));y=y*np.exp(-x/tail)*(1-np.exp(-x/.0007))+click*np.sin(2*np.pi*520*x)*np.exp(-x/.004);return fade(np.tanh(2.2*y)/np.tanh(2.2),.02)*.74*v
def kroto(v,k):                                                    # B: corto, con cuerpo y mordida
    x=T(.34);f=g.F*2*(1+4.2*np.exp(-x/.013)+.5*np.exp(-x/.06));y=np.sin(2*np.pi*np.cumsum(f)/SR)*np.exp(-x/(.075+.02*(k%3)));y+=.5*np.sin(2*np.pi*g.F*x)*env(x,.006,.12);y+=.35*np.sin(2*np.pi*930*x+2*np.sin(2*np.pi*1310*x))*np.exp(-x/.004);return fade(lp(np.tanh(3.4*y),5200))*.62*v
def kabis(v,long=1):                                               # C: hondo y blando
    x=T(1.9 if long else .5);f=g.F*(1+1.5*np.exp(-x/.05));y=np.sin(2*np.pi*np.cumsum(f)/SR)*env(x,.004,.62 if long else .14);y+=.3*np.sin(4*np.pi*g.F*x)*env(x,.004,.2)+.18*np.sin(6*np.pi*g.F*x)*env(x,.01,.12);return fade(np.tanh(1.6*y),.1)*.8*v
def kcrush(v,k):                                                   # D: triturado
    x=T(.26);f=g.F*(1+5*np.exp(-x/.018));y=np.sin(2*np.pi*np.cumsum(f)/SR)*np.exp(-x/.09)*1.6;y=crush(np.clip(y,-1,1),5,6+k%5);return fade(lp(y,3600))*.62*v
# ---------- golpes y agudos (oscuros, sin eco)
def dry(v=1,f0=125):
    r=np.random.default_rng(3);x=T(.32);f=f0+115*np.exp(-x/.018);y=np.sin(2*np.pi*np.cumsum(f)/SR+1.8*np.sin(2*np.pi*311*x)*np.exp(-x/.012))*np.exp(-x/.075)+.35*np.sin(2*np.pi*1.5*f0*x)*np.exp(-x/.11);return (lp(np.tanh(3.2*y),1900)+.18*bp(r.standard_normal(len(x)),700,3000)*np.exp(-x/.035))*.52*v
def golpe(v,k):                                                    # B: chapa sorda de FM
    x=T(.28);f=172+14*(k%4);y=np.sin(2*np.pi*f*x+(5*np.exp(-x/.02)+.8*np.exp(-x/.09))*np.sin(2*np.pi*f*1.63*x))*np.exp(-x/.07);y+=.6*np.sin(2*np.pi*92*x)*np.exp(-x/.09);return fade(lp(np.tanh(2.6*y),2700))*.5*v
def click(k,v=1):x=T(.022);return lp(np.sin(2*np.pi*(1500+130*(k%5))*x+3*np.sin(2*np.pi*(2310+90*k)*x))*np.exp(-x/.0035),4400)*.36*v
def hat(v=1,d=.028,p=1):x=T(d*5);return bp(sum(np.sign(np.sin(2*np.pi*f*p*x)) for f in(205.3,304.4,369.6,522.7,800,540))/6,5000,8300)*np.exp(-x/d)*.36*v
def tom(m,v=1,d=.11,b=.6):x=T(d*4);return fade(lp(np.tanh(1.7*np.sin(2*np.pi*np.cumsum(hz(m)*(1+b*np.exp(-x/.03)))/SR)*np.exp(-x/d)),1700))*.36*v
def zap(k,v=1,d=.05):x=T(d*3);f=(420+170*(k%6))*np.exp(-x/(d*.8))+60;return lp(sqr(2*np.pi*np.cumsum(f)/SR,.3)*np.exp(-x/d),3800)*.26*v
def blip(k,v=1):x=T(.03);return lp(np.sin(2*np.pi*(700+211*(k%7))*x)*np.exp(-x/.007),4200)*.40*v
def madera(k,v=1):x=T(.12);f=210+37*(k%6);return lp((np.sin(2*np.pi*f*x)+.6*np.sin(2*np.pi*f*2.41*x)*np.exp(-x/.01))*np.exp(-x/.022),2600)*.42*v
# ---------- 20 materias de nota: 5 por sueño
def barre(s,f0,f1,tau,q=3):                                        # filtro que se cierra: mezcla de tres pasos bajos
    x=np.arange(len(s))/SR;a,b,c=lp(s,f0,q),lp(s,(f0*f1)**.5,q),lp(s,f1,q);e=np.exp(-x/tau);return a*e*e+b*2*e*(1-e)+c*(1-e)**2
def nota(k,c,m,d=1.7):
    x=T(d);f=hz(m);r=np.random.default_rng(int(m)*7+c+ord(k)*31);w=2*np.pi*f;voidlib.rng=np.random.default_rng(int(m)+ord(k));i=k+str(c)
    u=lambda *q:sum(saw(w*2**(z/1200)*x+r.uniform(0,6)) for z in q)/len(q)
    if i=='A0':y=np.tanh(1.7*(karplus(f,d,1,.34,.991)+.5*karplus(f*1.004,d,1,.2,.990)))*np.exp(-x/.42)
    elif i=='A1':y=np.sin(w*x+(2.6*np.exp(-x/.05)+.5*np.exp(-x/.4))*np.sin(w*1.414*x)+.8*np.exp(-x/.02)*np.sin(w*3.51*x))*np.exp(-x/.30)
    elif i=='A2':y=np.tanh(2.4*(np.sin(np.pi*np.cumsum(f*(1+1.6*np.exp(-x/.016)))/SR)+.45*np.sin(w*x)*np.exp(-x/.2))*np.exp(-x/.26))+.4*np.sin(w*x)*np.exp(-x/.5)
    elif i=='A3':y=np.tanh(1.6*barre(sum(saw(w/2*2**(q/1200)*x+r.uniform(0,6)) for q in(-14,3,13)),2600,420,.13))*np.exp(-x/.55)
    elif i=='A4':s=saw(w*(1+.004*np.sin(32*x))*x)+saw(w*1.003*x+1);y=(sum(a*bp(s,q*.86,q*1.16) for q,a in((430,1),(780,.8),(2250,.18)))+.25*lp(s,320))*env(x,.045,.75)
    elif i=='B0':y=barre(u(-9,8,0),3400,500,.06)*np.exp(-x/.22)                                                  # punteo de sierra
    elif i=='B1':y=barre(sqr(w*x,.22)+.6*sqr(w*1.005*x,.35),2900,380,.09)*np.exp(-x/.30)                          # pulso ácido
    elif i=='B2':y=np.tanh(2.2*np.sin(2*np.pi*np.cumsum(f/2*(1+.9*np.exp(-x/.028)))/SR)*np.exp(-x/.17))+.35*np.sin(w*1.5*x)*np.exp(-x/.05)
    elif i=='B3':y=np.tanh(1.8*np.sin(w/2*x+(3.4*np.exp(-x/.18)+.6)*np.sin(w/2*x+1.2*np.sin(w*x))))*np.exp(-x/.45)    # gruñido FM
    elif i=='B4':y=lp(u(-17,-5,6,15)+.7*saw(w*1.498*x),1500)*(1-np.exp(-x/.09))*np.exp(-x/.6)                     # muro de sierras
    elif i=='C0':y=lp(u(-5,4),1300)*(.7+.3*np.sin(2*np.pi*4.6*x)*np.clip(x/.5,0,1))*(1-np.exp(-x/.16))*np.exp(-x/.9)    # arco
    elif i=='C1':q=430+500*np.exp(-x/.35);s=u(-4,5);y=(bp(s,360,560)+.8*bp(s,820,1180)+.3*lp(s,260))*env(x,.09,.8)
    elif i=='C2':y=np.tanh(1.5*(np.sin(2*np.pi*np.cumsum(f/2*(1+.35*np.exp(-x/.05)))/SR)+.5*np.sin(w*.795*x)*np.exp(-x/.12)+.3*np.sin(w*1.34*x)*np.exp(-x/.07)))*np.exp(-x/.34)       # membrana
    elif i=='C3':q=np.clip(x/.7,0,1)**1.3;y=np.tanh(1.7*np.sin(np.pi*np.cumsum(f*2**(-q*5/12))/SR)+.4*np.sin(2*np.pi*np.cumsum(f*2**(-q*5/12))/SR))*env(x,.004,.7)                    # caída 808
    elif i=='C4':y=sum(np.sin(w*h*x+r.uniform(0,6))*env(x,.12+.05*n,.9/(1+.3*n))/(1+n) for n,h in enumerate((1,1.4983,2.0039,2.52,3.01)))     # aliento aditivo
    elif i=='D0':y=lp(crush(np.clip(saw(w*x)*np.exp(-x/.2)*1.2,-1,1),4,9),3400)
    elif i=='D1':y=np.sin(w*x)*np.sin(w*1.0595*2.01*x)*np.exp(-x/.28)+.5*np.sin(w*x)*np.exp(-x/.18)                # anillo
    elif i=='D2':y=np.tanh(2*np.sin(2*np.pi*np.cumsum(f/2*(1+7*np.exp(-x/.02)))/SR))*np.exp(-x/.15)+.5*np.sin(w/2*x)*env(x,.01,.4)
    elif i=='D3':q=1+2.2*np.exp(-x/.12);y=lp(np.where((f/2*x)%1<.5,1,-1)*saw(w/2*q*x),2300)*np.exp(-x/.4)            # sync
    else:y=lp(u(-11,0,12),1900)*(sqr(2*np.pi*x/(60/100/8),.45)>0)*env(x,.01,.6)                                    # troceada
    y=lp(y,4300 if c<2 else 3000)*np.minimum(1,np.arange(len(y))/(.0012*SR));y=fade(y,.05);return y/np.abs(y).max()
def cort(y,d):y=y[:int(d*4.5*SR)];return fade(y*np.exp(-np.arange(len(y))/SR/d),.01)
# ---------- plantillas de bombo, ocho por sueño
KP={'A':['A.....a...a.....|A..a......a..a..','A.....a..a....aa|A.....a...a..a..','A..a...a..a..a..|A.....a..a.a..a.','A.........a.....|A..a......a.....','A.a...a...a.a...|A..a..a....a..aa','A.....a..a.a..a.|A..a......a.....','A...a......a..a.|..A...a...a....a','A..a..a..a......|A......a..a.a...'],
'B':['A.a...a..aa.a...|A.a..a..a.a...aa','A..aa.....a..a..|a.A...aa..A.a...','A.a.....A.a..a..|A....a.a..A...aa','A..a.a..a...aa..|A.a...a...aa..a.','A.....aa.a..a...|..A.a.a...A..a.a','A.a..a.a....a.a.|A..a..a..a..a.a.','A..a....a.a.a...|A.a.a...a..a...a','A....a..aa....a.|A..a..aa..a.a...'],
'C':['A...............|......A.........','A.........a.....|................','A...............|A.......a.......','A.......A.......|..........a.....','A...........a...|....A...........','A.....a.........|........A.......','A...............|..............aa','....A...........|A.........a.....'],
'D':['A......a.a......|A..a.........a.a','A..a......a.a...|......A..a......','A....a.....a....|A....a.....a.a.a','A.aa......a.....|A......aa.......','..A....a..A.....|A...a.....a...aa','A......a........|A.a....a..a.a...','A...a..a........|a...A...a..a.a..','A.a.......a..a..|A......a.....aaa']}
CL=[[0,3,5,6,9,11,14],[1,2,5,8,10,11,13],[0,4,5,7,10,13,15],[2,3,6,9,12,13,14],[0,2,7,8,11,14,15],[1,4,6,9,10,12,15]]
def eegv(k,ms,Q=50,sp=165):
    c0=(k+.5)/17*raw.times[-1];X=raw.get_data(picks=chs,start=int((c0-g.L*82)*fs),stop=int((c0+g.L*82)*fs+9000));o_=np.zeros((g.N,2),'f4')
    for c in range(5):
        z=X[c];z=np.tanh(z/(np.percentile(np.abs(z),92)+1e-12)*.8);n2=g.n1+int(.4*SR);z=np.interp(np.arange(n2)/SR*sp*fs,np.arange(len(z)),z);o=np.zeros(n2)
        for j,mm in enumerate(ms[c]):bb,aa=signal.iirpeak(hz(mm),Q,fs=SR);o+=signal.lfilter(bb,aa,z)*[1,.7,.4][j]
        o=np.tanh(o/np.sqrt((o**2).mean())*.6);cf=int(.4*SR);r_=np.linspace(0,1,cf);w0=o[:g.n1].copy();w0[:cf]=w0[:cf]*r_+o[g.n1:g.n1+cf]*(1-r_);p=([-.8,-.4,0,.4,.8][c]+1)*np.pi/4;ww=np.tile(w0,4)[:g.N]
        o_[:,0]+=(ww*np.cos(p)).astype('f4');o_[:,1]+=(ww*np.sin(p)).astype('f4')
    return o_
def lamina(k):
    K=g.k;st=g.st;R=g.r+24;rg=np.random.default_rng(1000*ord(K)+k);e2=pasos(k,2,[0,4]);tt=np.arange(g.N)/SR;q=lambda f:max(1,round(f*g.L))/g.L
    # BOMBO: plantilla + golpes fantasma donde sube el EEG
    b=bus(g.N);h=[];p=list(KP[K][(k*3+int(de[k]*5))%8].replace('|',''))
    if K!='C':
        for s in np.argsort(-e2)[:1+k%3]:
            if p[s]=='.' and s%8:p[s]='a'
        if k%4==3:p=p[16:]+p[:16]
    for s,c in enumerate(p):
        if c=='.':continue
        A=c=='A';h.append(s*st)
        if K=='A':add(b,k808(1 if A else .72,.24+.6*de[k] if A else .16,-5 if A and s==16 and k%4==1 else 0),s)
        elif K=='B':add(b,kroto(1 if A else .66,k),s)
        elif K=='C':add(b,kabis(1 if A else .7,A),s)
        else:add(b,kcrush(1 if A else .7,k),s);A and add(b,k808(.5,.2,0,0),s)
    n=[0,3,2,4,6,0,3][k%7]
    if n and K!='C':
        for j in range(n):add(b,(k808(.4+.07*j,.07,0,.8) if K=='A' else kroto(.35+.06*j,k) if K=='B' else kcrush(.35+.06*j,k+j)),[30,14,28,31][k%4],dt=j*st*2/n);h.append(([30,14,28,31][k%4]+j*2/n)*st)
    if K=='C' and k%2:
        for j in range(3):add(b,tom(g.r+12,.5+.1*j,.09),28,1,.3*(j-1),j*st*4/3)
    fin(f'k{k}',b,{'A':-14.5,'B':-15,'C':-16,'D':-15.5}[K],h,5200,0,.12 if K=='C' else 0)
    # PERCUSIÓN
    b=bus(g.N);h=[];e=pasos(k,1,[4,5]);ds=.40+.6*max(be[k],ga[k])
    def P(y,s,v=1,pan=0,dt=0):add(b,y,s,v,pan,dt);h.append(s*st+dt)
    for bar in(0,1):
        o=bar*16
        if K=='A':
            P(dry(1,118+6*(k%4)),o+8);
            for i,s in enumerate(CL[(k+bar)%6]):
                if i/7<ds:P(click(i+k,.9),o+s,1,.75*(-1)**i)
        elif K=='B':
            for s in ((4,12),(4,11),(5,12),(4,13))[(k+bar)%4]:P(golpe(1,k),o+s)
            for s in rg.choice([2,7,9,14,15],2,False):P(golpe(.32,k+1),o+int(s),1,.3)
        elif K=='C':
            if (k+bar)%2:P(dry(.8,96),o+8)
            for i,s in enumerate(CL[(k*2+bar)%6][:3+k%3]):P(tom(g.r+12+g.esc[(i*2+k)%5],.7,.16),o+s,1,.8*np.sin(i*2+k))
            for i,s in enumerate(CL[(k+3)%6]):P(madera(i+k,.35+.2*(i%2)),o+s,1,-.8*np.cos(i*1.7))
        else:
            P(golpe(.8,k+2),o+[7,11,9,6][(k+bar)%4])
            for i,s in enumerate(CL[(k+bar*2)%6]):P(zap(i+k,.7,.03+.03*(i%3)),o+s,1,.8*(-1)**i)
    for s in range(32):
        if K in 'AB' and (e[s]>.9-1.5*ds or (K=='B' and s%2==0 and k%3)):
            rr=[1,1,2,1,4,3][(s*5+k)%6] if e[s]>.7 else 1
            for j in range(rr):add(b,hat((.6 if s%4 else .36)*(1-.15*j)*(1 if K=='A' else .8),(.05 if s%4==2 else .018)*(1+.5*(k%3==2)),(1 if K=='A' else 1.12)+.05*j),s,1,.55*np.sin(s*1.7+k),j*st/rr)
            h.append(s*st)
        if K=='D' and e[s]>.35:
            rr=[4,6,3,8,2][(s+k)%5]
            for j in range(rr):add(b,blip(k+j*(1 if s%2 else -1),.6*(1-.08*j)),s,1,.9*np.sin(j+s),j*st*[1,2,1][s%3]/rr)
            h.append(s*st)
        if K=='C' and e[s]>1.3:P(click(s,.5),s,1,.8*np.sin(s))
    if k%3==1 and K in 'AB':
        for i,s in enumerate((25,27,28)):P(tom(g.r+12-3*i,.8),s,1,-.4+.4*i)
    fin(f'p{k}',b,{'A':-20,'B':-19.5,'C':-22,'D':-21}[K],h,9000,.12 if K=='C' else 0,.22)
    # SINTE: tres oficios por sueño
    b=bus(g.N);h=[];e=pasos(k,0,[3,4]);of=k%3;es=g.esc
    def S(c,m,s,v,d,pan=0,dt=0):add(b,cort(nota(K,c,m,1.7),d) if d<1 else nota(K,c,m,1.7),s,v,pan,dt);h.append(s*st+dt)
    if K=='A' or (K=='B' and of==2) or (K=='D' and of==1):                        # secuencia rota escrita por el EEG
        qs=np.sort(np.argsort(-e)[:6+int(6*be[k]+3*th[k])])
        for i,s in enumerate(qs):
            m=R+12*(k%5==2)+es[(i*[2,3,4,5][k%4]+k)%5]+12*(i%4==3);c=[0,1,0,3][(k+(s>=16))%4] if K=='A' else i%2;v=float(np.clip(.55+.2*e[s],.3,1));S(c,m,s,v,.10+.16*th[k],.7*np.sin(i*2.1+k))
            if e[s]>1.5:[S(c,m,s,v*.6*.8**j,.05,-.7*np.sin(i*2.1),j*st/2) for j in(1,2,3)]
    elif K=='B' and of==0:                                                          # arpegio a semicorcheas
        n_=[3,5,7,6][k%4]
        for s in range(32):
            if (s*5+k)%7==0:continue
            S(0,R+es[(s%n_)*2%5]+12*((s//n_)%2),s,.45+.4*(s%4==0)+.12*float(np.clip(e[s],-1,1)),.06+.10*(.5+.5*np.sin(np.pi*s/16+k)),.5*np.sin(s*.9))
    elif K=='B':                                                                    # acordes cortados
        for i,s in enumerate(CL[k%6]+[x+16 for x in CL[(k+1)%6][:5]]):[S(1,R+es[(j*2+(s>=16))%5],s,.5,.09,(-.6,0,.6)[j]) for j in range(3)]
    elif K=='C':                                                                    # pocas notas largas que se rozan
        for i,s in enumerate(np.sort(np.argsort(-e)[:3+of])):S([0,1,4][of],R+es[(i*3+k)%5]+(12 if i%2 else 0),int(s),.8,2,.6*(-1)**i);S([1,4,0][of],R+es[(i*3+k+2)%5],int(s),.35,2,-.6*(-1)**i,st*1.5)
    elif of==0:                                                                     # D: tartamudos de tono
        for i,s in enumerate(np.sort(np.argsort(-e)[:5])):
            n_=[6,8,4,12,5][(i+k)%5]
            for j in range(n_):S(0,R+es[(i+k)%5]+[0,12,-12,1][i%4]*(j>n_//2),int(s),.8*(1-.05*j),.03,.8*np.sin(j),j*st*2/n_)
    else:                                                                           # D: bloque troceado
        for i,s in enumerate((0,7,16,20,27)):[S(4 if i%2 else 1,R+es[(i+j*2)%5],s,.55,.30,(-.7,0,.7)[j]) for j in range(3)]
    fin(f's{k}',b,{'A':-22,'B':-21.5,'C':-21,'D':-22}[K],h,3900,{'A':.55,'B':.25,'C':.9,'D':.30}[K])
    # BAJO
    sh=[(0,0),(0,1),(0,0),(0,-2),(0,3),(0,1)][k%6];sem=np.where((tt%g.L)<g.bar,sh[0],sh[1]);f=q(g.F*2)*2**(sem/12);ph=np.cumsum(f)/SR;h=[]
    if K=='C':
        b=bus(g.N)
        for i,s in enumerate(((0,18),(0,12,22),(2,16),(0,20,28))[k%4]):add(b,k808(.9,.75,[-5,-7,3,-12][(i+k)%4],.1,.6,g.F*2*2**(es[(i*2)%5]/12)),s);h.append(s*st)
        fin(f'b{k}',b,-20,h,1500)
    else:
        T_=[''.join('1' if (i*[5,7,3,9,11][k%5]+k)%16<9 else '0' for i in range(16)),'1011001011010010','1101101001011010','1010110110010110','1110010110100101','1001011010010111'];G_=(T_[k%6]+T_[(k+2)%6]);idx=((tt%g.L)/st).astype(int)%32;gg=np.array([int(c) for c in G_])[idx].astype('f4')
        if K=='D':fr=(tt%g.L)/st%1;gg=gg*np.where((idx+k)%5==0,(np.floor(fr*8)%2==0),fr<.62+.3*(idx%3==0))
        if K=='B':fr=(tt%g.L)/st%1;gg=gg*np.exp(-fr*[.4,1.6,.8][of])
        gg=.05+.95*lp(gg,170,1);x=[]
        for c in(0,1):
            if K=='A':y=[np.tanh(1.6*(saw(2*np.pi*ph*2**((-14+4*c)/1200))+saw(2*np.pi*ph*2**((13-3*c)/1200)+1))),np.tanh(1.5*np.sin(2*np.pi*ph+(1.1+1.6*np.sin(np.pi*tt/g.bar)**2)*np.sin(2*np.pi*ph*(1 if c else 2)+c))),np.tanh(2*sqr(2*np.pi*ph+.1*c,.5+.32*np.sin(2*np.pi*tt/g.L+c*.4)))][of]
            elif K=='B':I=[2.8,1.6,4][of]*(.35+.65*np.sin(np.pi*tt/(g.st*[6,8,4][of]))**2);y=np.tanh(1.7*np.sin(2*np.pi*ph+I*np.sin(2*np.pi*ph*[1,.5,2][of]+.6*np.sin(2*np.pi*ph*3)+.2*c)))
            else:z=sqr(2*np.pi*ph+.05*c,.5)*saw(2*np.pi*ph*(1.5+1.2*np.floor(4*(.5+.5*np.sin(2*np.pi*tt/g.bar+k)))/4));y=np.tanh(1.4*z)
            x.append(y)
        x=np.stack(x,1);mm=(.5+.5*np.sin(2*np.pi*tt/g.L*(1+k%3)-1))[:,None]*(.35+.65*al[k]);x=(lp(x,260,3)*.7+lp(x,{'A':1100,'B':1500,'D':1900}[K],3)*(.12+.48*mm))*gg[:,None]
        fin(f'b{k}',x.astype('f4'),{'A':-19.5,'B':-19,'D':-20.5}[K],[s*st for s in range(32) if G_[s]=='1' and G_[s-1]=='0'],2600)
    # DRON
    y=np.zeros((g.N,2),'f4');cen={'A':260+700*th[k],'B':420+300*al[k],'C':200+420*th[k],'D':520+500*ga[k]}[K];F1=q(g.F)
    for i in range(1,24):
        fq=F1*i*(1 if K!='D' else 1+.0004*i*i);fq=q(fq);a=(np.exp(-((fq-cen)/{'A':230,'B':300,'C':150,'D':180}[K])**2)+.5*np.exp(-fq/90))/i**.35;w_=q(.25*(1+i%4))
        for c in(0,1):y[:,c]+=(a*np.sin(2*np.pi*fq*tt+i*1.7+.7*np.sin(2*np.pi*w_*tt+c*1.2))*(1+.3*np.sin(2*np.pi*q(.23)*tt+i))).astype('f4')
    ch=[(0,7,es[1+k%2],es[1]+12),(0,es[2],es[4],13),(0,es[3],es[1]+12,es[4]),(0,7,12,es[1])][k%4]
    for j,(m,a) in enumerate(zip(ch,(.8,.55,.45,.14+.2*de[k]))):
        for c in(0,1):
            f_=hz(R+m);z=saw(2*np.pi*q(f_*2**((c*9-4)/1200))*tt+c)+saw(2*np.pi*q(f_*2**((5-c*8)/1200))*tt)
            if K=='C':z=bp(z,380,620)*1.6+bp(z,900,1250)*.9+.3*lp(z,260)
            elif K=='D':z=lp(z,1500)*(sqr(2*np.pi*tt/(g.st*(1,2,1.5,3)[j]) +j,.5)*.5+.5)
            elif K=='B':z=lp(z,900+900*al[k])
            else:z=lp(z,700+900*al[k])
            y[:,c]+=(a*.55*z).astype('f4')
    b0=g.r+24;y+=eegv(k,((b0+7,b0+19,b0+24),(b0+3 if 3 in es else b0+5,b0+15,b0+27),(b0,b0+12,b0+19),(b0-5,b0+7,b0+15),(b0-12,b0,b0+12)),{'A':50,'B':35,'C':90,'D':25}[K],{'A':165,'B':240,'C':80,'D':330}[K])*{'A':1.2,'B':.9,'C':1.5,'D':1.3}[K]
    per={'A':2,'B':1,'C':32,'D':3}[K]*st;pr=(.55*al[k]+.15) if K!='C' else .35;tm=1-pr*(.5+.5*np.sign(np.sin(2*np.pi*tt/per+.01))) if K!='C' else 1-pr*(.5+.5*np.sin(2*np.pi*tt/per));y*=lp(tm,60,1)[:,None].astype('f4')
    fin(f'd{k}',y,-22.5,[],3000,.5)
if __name__=='__main__':
    for kk in sys.argv[1:]:
        usa(kk)
        for k in range(17):lamina(k)
        ns=[g.r+12+6*i for i in range(8)]
        for c in range(5):
            for m in ns:y=nota(kk,c,m,1.7);y=y*10**(-15/20)/np.sqrt((y[:int(.35*SR)]**2).mean());y=np.tanh(y*1.1)/1.1*.8;save(f'{kk}n{c}_{m}',np.stack([y,y],1),'80k')
        json.dump(dict(bpm=KIT[kk]['bpm'],st=g.st,loop=g.L,r=g.r,esc=g.esc,hits=g.H,notas=ns),open(f'/home/claude/c2/fuente/banco_{kk}.json','w'));print(kk,'ok',flush=True)
