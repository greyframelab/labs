"""CORTEX 2.0 · banco: 17 láminas x 5 cables = 85 frases de 2 compases (108 BPM) + notas de mano + fx. Todo sale del EEG de esa media hora."""
import sys;sys.path.insert(0,'/home/claude/c2')
from voidlib import *
import numpy as np,json,subprocess,os,glob
from scipy import signal
from concurrent.futures import ThreadPoolExecutor
import mne;mne.set_log_level('ERROR')
OUT='app/snd';BPM=108;ST=60/BPM/4;BAR=16*ST;LP=2*BAR;n1=int(round(LP*SR));N=2*n1+int(4*SR)
sos=lambda x,s:signal.sosfilt(s,x,axis=0)
lp=lambda x,f,o=2:sos(x,signal.butter(o,f/(SR/2),output='sos'))
hp=lambda x,f,o=2:sos(x,signal.butter(o,f/(SR/2),'high',output='sos'))
bp=lambda x,a,b,o=2:sos(x,signal.butter(o,[a/(SR/2),b/(SR/2)],'band',output='sos'))
Z=np.fromfile('/home/claude/labs/cortex/tools/noche.bin','u1').reshape(-1,6,5)/255*1.5
B=np.array([a.mean(0) for a in np.array_split(Z,17)]);D=B.mean(2);D=(D-D.min(0))/(D.max(0)-D.min(0));de,th,al,si,be,ga=D.T
zz=(B.mean(2)-B.mean((0,2)))/B.mean(2).std(0);dom=zz.argmax(1)
TR=[{0:0,1:0,2:7,3:1,4:3,5:3}[d] for d in dom];TR=[t if t<6 else -5 for t in TR];print('banda dominante',dom.tolist(),'tono',TR)
R1,R2=ir(5,1900,.02,3),ir(1.1,3400,.006,5)
raw=mne.io.read_raw_edf('data/n16.edf',preload=False);nm={c.upper():c for c in raw.ch_names};chs=[nm[c] for c in['FP2-F4','F4-C4','C4-P4','P4-O2','C4-A1']];fs=100.
def pasos(k,c,bandas):                       # 32 pasos: actividad real de ese canal en esa media hora
    x=np.array_split(Z,17)[k][:,bandas,c].mean(1);e=np.array([a.mean() for a in np.array_split(x,32)]);return (e-e.mean())/(e.std()+1e-9)
def add(b,y,s,g=1,pan=0,dt=0):                # escribe en las dos vueltas (y en la anterior: cola circular)
    for v in(0,1):place(b,y,v*LP+s*ST+dt,pan,g)
H={}
def fin(nm_,b,db,hits=(),lpf=9000,w=0,room=0):
    if w:b=b+verb(b,R1,w,220)
    if room:b=b+verb(b,R2,room,180)
    b=lp(b,lpf,1);y=b[n1:2*n1].astype('f8');r=np.sqrt((y**2).mean())+1e-9;y*=10**(db/20)/r;p=np.abs(y).max()
    if p>.9:y=np.tanh(y/p*1.5)/np.tanh(1.5)*.9
    f=192;z=np.vstack([y[-int(.1*SR):],y,y[:int(.3*SR)]]);save(nm_,z,'128k');H[nm_]=sorted({round(float(h)%LP,4) for h in hits})
def save(nm_,z,br='128k'):
    t=f'/tmp/{nm_}.wav';sf.write(t,z,SR);subprocess.run(['ffmpeg','-v','error','-y','-i',t,'-b:a',br,f'{OUT}/{nm_}.mp3'],check=True);os.remove(t)
def k808(F0,v,tail,slide=0,click=.5,sw=3.2):
    x=T(min(tail*4.5,3.2));c=np.clip(x/(tail*2.2),0,1)**1.4;f=F0*2**(slide/12*c)*(1+sw*np.exp(-x/.022));ph=2*np.pi*np.cumsum(f)/SR
    y=np.sin(ph)+.36*np.sin(2*ph)*np.exp(-x/(tail*.7))+.24*np.sin(3*ph)*np.exp(-x/(tail*.45))+.12*np.sin(5*ph)*np.exp(-x/(tail*.2));y=y*np.exp(-x/tail)*(1-np.exp(-x/.0007))+click*np.sin(2*np.pi*520*x)*np.exp(-x/.004)
    y=np.tanh(2.2*y)/np.tanh(2.2);y[-900:]*=np.linspace(1,0,900);return y*.74*v
def dry(v=1,f0=125):
    r=np.random.default_rng(3);x=T(.32);f=f0+115*np.exp(-x/.018);y=np.sin(2*np.pi*np.cumsum(f)/SR+1.8*np.sin(2*np.pi*311*x)*np.exp(-x/.012))*np.exp(-x/.075)+.35*np.sin(2*np.pi*1.5*f0*x)*np.exp(-x/.11);return (lp(np.tanh(3.2*y),1900)+.18*bp(r.standard_normal(len(x)),700,3000)*np.exp(-x/.035))*.52*v
def click(k,v=1):x=T(.022);return lp(np.sin(2*np.pi*(1500+130*(k%5))*x+3*np.sin(2*np.pi*(2310+90*k)*x))*np.exp(-x/.0035),4400)*.36*v
def hat(v=1,d=.028,p=1):x=T(d*5);return bp(sum(np.sign(np.sin(2*np.pi*f*p*x)) for f in(205.3,304.4,369.6,522.7,800,540))/6,5000,8300)*np.exp(-x/d)*.36*v
def tom(m,v=1):x=T(.4);return lp(np.tanh(1.7*np.sin(2*np.pi*np.cumsum(hz(m)*(1+.6*np.exp(-x/.03)))/SR)*np.exp(-x/.11)),1500)*.34*v
# ---- notas: cinco materias, una por cable
def nota(c,m,d=1.6,v=1):
    x=T(d);f=hz(m);r=np.random.default_rng(int(m)*7+c)
    if c==0:                                                                     # cuerda física oscura
        import voidlib;voidlib.rng=np.random.default_rng(int(m));y=karplus(f,d,1,.34,.991)+.5*karplus(f*1.004,d,1,.2,.990);y=np.tanh(1.7*y)*np.exp(-x/.42)
    elif c==1:y=np.sin(2*np.pi*f*x+(2.6*np.exp(-x/.05)+.5*np.exp(-x/.4))*np.sin(2*np.pi*f*1.414*x)+.8*np.exp(-x/.02)*np.sin(2*np.pi*f*3.51*x))*np.exp(-x/.30)
    elif c==2:f2=f/2;y=np.tanh(2.4*(np.sin(2*np.pi*np.cumsum(f2*(1+1.6*np.exp(-x/.016)))/SR)+.45*np.sin(4*np.pi*f2*x)*np.exp(-x/.2))*np.exp(-x/.26))+.4*np.sin(2*np.pi*f*x)*np.exp(-x/.5)
    elif c==3:                                                                   # reese que se cierra
        s=sum(signal.sawtooth(2*np.pi*f/2*2**(q/1200)*x+r.uniform(0,6)) for q in(-14,3,13));a,b=lp(s,2600,2),lp(s,420,3);e=np.exp(-x/.13);y=np.tanh(1.2*(a*e+b*(1-e)))*np.exp(-x/.55)
    else:                                                                        # garganta: formantes que abren
        s=signal.sawtooth(2*np.pi*f*(1+.004*np.sin(2*np.pi*5.1*x))*x)+signal.sawtooth(2*np.pi*f*1.003*x+1);y=sum(a*bp(s,fc*.86,fc*1.16) for fc,a in((430,1),(780,.8),(2250,.18)))+.25*lp(s,320);y*=(1-np.exp(-x/.045))*np.exp(-x/.75)
    y=lp(y,4200 if c<2 else 3000);y*=np.minimum(1,np.arange(len(y))/(.0012*SR));q=int(.05*SR);y[-q:]*=np.linspace(1,0,q);return y/np.abs(y).max()*v
KP=['A.....a...a.....|A..a......a..a..','A.....a..a....aa|A.....a...a..a..','A..a...a..a..a..|A.....a..a.a..a.','A.........a.....|A..a......a.....','A.a...a...a.a...|A..a..a....a..aa','A.....a..a.a..a.|A..a......a.....']
CL=[[0,3,5,6,9,11,14],[1,2,5,8,10,11,13],[0,4,5,7,10,13,15],[2,3,6,9,12,13,14]];GT=['1011001011010010','1101101001011010','1010110110010110','1110010110100101','1001011010010111']
def lamina(k):
    F0=hz(27+TR[k]);R=51+TR[k];rg=np.random.default_rng(100+k)
    # C4-P4 · bombo
    b=bus(N);h=[];p=KP[[3,0,1,2,5,4][min(5,int((1-de[k])*3+be[k]*3))] if k%3 else k%6].replace('|','');long=.26+.6*de[k]
    for s,c in enumerate(p):
        if c=='.':continue
        A=c=='A';add(b,k808(F0,1 if A else .72,long if A else .16,-5 if A and s==16 and k%4==1 else 0),s);h.append(s*ST)
    if si[k]>.35 or k%5==4:
        for q in range(4):add(b,k808(F0,.4+.07*q,.07,0,.8),30,dt=q*ST/2);h.append((30+q/2)*ST)
    fin(f'k{k}',b,-14.5,h,5200)
    # F4-C4 · percusión
    b=bus(N);h=[];e=pasos(k,1,[4,5]);ds=.40+.6*max(be[k],ga[k])
    for bar in(0,1):
        add(b,dry(1,118+6*(k%4)),bar*16+8);h.append((bar*16+8)*ST)
        for i,s in enumerate(CL[(k+bar)%4]):
            if i/7<ds:add(b,click(i+k,.9),bar*16+s,1,.75*(-1)**i);h.append((bar*16+s)*ST)
    for s in range(32):
        if e[s]>.9-1.5*ds:
            rr=[1,1,2,1,4,3][(s*5+k)%6] if e[s]>.7 else 1
            for q in range(rr):add(b,hat((.6 if s%4 else .36)*(1-.15*q),.05 if s%4==2 else .018,1+.05*q),s,1,.55*np.sin(s*1.7+k),q*ST/rr)
            h.append(s*ST)
    add(b,dry(.42,140),31)
    if k%3==1:
        for i,s in enumerate((25,27,28)):add(b,tom(39+TR[k]-3*i,.8),s,1,-.4+.4*i);h.append(s*ST)
    fin(f'p{k}',b,-20,h,9000,0,.22)
    # Fp2-F4 · secuencia de cuerdas y FM
    b=bus(N);h=[];e=pasos(k,0,[3,4]);sc=[0,3,7,10,12,1] if k%4 else [0,1,7,8,12,3];q=np.sort(np.argsort(-e)[:7+int(6*be[k]+3*th[k])])
    for i,s in enumerate(q):
        m=R+12*(k%5==2)+sc[(i*[2,3,4,5][k%4]+k)%6];c=[0,1,0,3][(k+(s>=16))%4];v=float(np.clip(.55+.2*e[s],.3,1));add(b,nota(c,m,.7)*np.exp(-T(.7)/(.10+.16*th[k])),s,v,.7*np.sin(i*2.1+k));h.append(s*ST)
        if e[s]>1.5:
            for r in(1,2,3):add(b,nota(c,m,.3)*np.exp(-T(.3)/.05),s,v*.6*.8**r,-.7*np.sin(i*2.1),r*ST/2)
    fin(f's{k}',b,-22,h,3800,.55)
    # P4-O2 · bajo
    tt=np.arange(N)/SR;ty=k%3;g=np.array([int(c) for c in(GT[k%5]+GT[(k+2)%5])],'f4');G=np.repeat(g,int(ST*SR)+1)
    idx=((tt%LP)/ST).astype(int)%32;G=np.where(g[idx]>0,1.,.06);G=lp(G,170,1)
    if ty==0:x=np.stack([np.tanh(1.6*(signal.sawtooth(2*np.pi*round(F0*2*2**((-14+4*c)/1200)*LP)/LP*tt)+signal.sawtooth(2*np.pi*round(F0*2*2**((13-3*c)/1200)*LP)/LP*tt+1))) for c in(0,1)],1)
    elif ty==1:f=round(F0*2*LP)/LP;I=1.1+1.6*np.sin(np.pi*tt/BAR)**2;x=np.stack([np.tanh(1.5*np.sin(2*np.pi*f*tt+I*np.sin(2*np.pi*f*tt*(1 if c else 2)+c)+.5*I*np.sin(2*np.pi*f*3*tt))) for c in(0,1)],1)
    else:f=round(F0*2*LP)/LP;x=np.stack([np.tanh(2*signal.square(2*np.pi*f*tt+.1*c,.5+.32*np.sin(2*np.pi*tt/LP+c*.4))) for c in(0,1)],1)
    m_=(.5+.5*np.sin(2*np.pi*tt/LP*(1+k%2)-1))[:,None]*(.35+.65*al[k]);x=(lp(x,260,3)*.7+lp(x,1100,3)*(.15+.45*m_))*G[:,None]
    fin(f'b{k}',x.astype('f4'),-19.5,[s*ST for s in range(32) if g[s] and not g[s-1]],2600)
    # C4-A1 · dron y la señal cruda cantando
    X=raw.get_data(picks=chs,start=int((k+.5)/17*raw.times[-1]*fs-LP*82*fs),stop=int((k+.5)/17*raw.times[-1]*fs+LP*82*fs+9000));sp=165;y_=np.zeros((N,2),'f4')
    q=lambda f:round(f*LP)/LP;cen=260+700*th[k]
    for i in range(1,24):
        f=q(F0*i);a=(np.exp(-((f-cen)/230)**2)+.5*np.exp(-f/90))/i**.35;w_=q(.25*(1+i%4))
        for c in(0,1):y_[:,c]+=(a*np.sin(2*np.pi*f*tt+i*1.7+.7*np.sin(2*np.pi*w_*tt+c*1.2))*(1+.3*np.sin(2*np.pi*q(.23)*tt+i))).astype('f4')
    for m,a in((R,.8),(R+7,.55),(R+(3 if k%2 else 10),.5),(R+13,.10+.2*de[k])):
        for c in(0,1):y_[:,c]+=(a*.55*lp(signal.sawtooth(2*np.pi*q(hz(m)*2**((c*9-4)/1200))*tt+c)+signal.sawtooth(2*np.pi*q(hz(m)*2**((5-c*8)/1200))*tt),700+900*al[k],2)).astype('f4')
    ms=((58,70,75),(54,66,78),(51,63,70),(46,58,66),(39,51,64))
    for c in range(5):
        z=X[c];z=np.tanh(z/(np.percentile(np.abs(z),92)+1e-12)*.8);n2=n1+int(.4*SR);z=np.interp(np.arange(n2)/SR*sp*fs,np.arange(len(z)),z);o=np.zeros(n2)
        for j,mm in enumerate(ms[c]):bb,aa=signal.iirpeak(hz(mm+TR[k]),50,fs=SR);o+=signal.lfilter(bb,aa,z)*[1,.7,.4][j]
        o=np.tanh(o/np.sqrt((o**2).mean())*.6);cf=int(.4*SR);r_=np.linspace(0,1,cf);w0=o[:n1].copy();w0[:cf]=w0[:cf]*r_+o[n1:n1+cf]*(1-r_);p_=([-.8,-.4,0,.4,.8][c]+1)*np.pi/4;ww=np.tile(w0,4)[:N]
        y_[:,0]+=(ww*np.cos(p_)*1.25).astype('f4');y_[:,1]+=(ww*np.sin(p_)*1.25).astype('f4')
    tm=1-(.55*al[k]+.15)*(.5+.5*np.sign(np.sin(2*np.pi*tt/(2*ST)+.01)));y_*=lp(tm,60,1)[:,None].astype('f4')
    fin(f'd{k}',y_,-22.5,[],3000,.5)
if __name__=='__main__':
    with ThreadPoolExecutor(2) as ex:list(ex.map(lamina,range(17)))
    for c in range(5):
        for m in(39,45,51,57,63,69,75,81):
            y=nota(c,m,1.7);y=y*10**(-15/20)/np.sqrt((y[:int(.35*SR)]**2).mean());y=np.tanh(y*1.1)/1.1*.8;save(f'n{c}_{m}',np.stack([y,y],1),'112k')
    F0=hz(27);x=T(3.4)
    im=np.tanh(3*np.sin(2*np.pi*np.cumsum(F0*(1+5*np.exp(-x/.035)))/SR)*np.exp(-x/.9))+.5*dry(1)[0:1].sum()*0;im[:len(dry())]+=dry(1.3);y=bus(len(x));place(y,im,0);pl=karplus(hz(39),3,1,.4,.997)+karplus(hz(39)*2.76,3,.7,.3,.996);place(y,lp(pl,2200),0,0,.5);y=y*.7+verb(y,R1,.9,120);save('hit',y/np.abs(y).max()*.92)
    L_=int(4*BAR/2*SR);tt=np.arange(L_)/SR;u=tt/tt[-1];f=np.cumsum(hz(39)*2**(2*u**1.6))/SR;y=np.stack([sum(signal.sawtooth(2*np.pi*f*2**(q/1200)+c) for q in(-15-6*c,0,12+5*c)) for c in(0,1)],1);lo,mi=lp(y,350,2),lp(y,2600,2);y=(lo*(1-u[:,None])+mi*u[:,None])*(.12+.88*u[:,None]**1.7)*(1-.6*u[:,None]*(np.sin(2*np.pi*np.cumsum(4+26*u**2)/SR)>0)[:,None]);y=lp(y,5000,1);save('rise',y/np.abs(y).max()*.6)
    y=bus(int(1.2*SR));r=np.random.default_rng(1)
    for i in range(9):place(y,click(i,1.6-.12*i),.35*(1-.72**i),r.uniform(-.8,.8))
    place(y,k808(F0*2,.8,.12,-9),0);y=y+verb(y,R1,.4,200);save('off',y/np.abs(y).max()*.6)
    y=bus(int(1.6*SR));place(y,k808(F0,1,.35,0,1),.0);place(y,dry(.7),0)
    for i in range(7):place(y,click(i*2,.5+.12*i),.012+.028*i,(-1)**i*.6)
    y=y+verb(y,R1,.35,200);save('on',y/np.abs(y).max()*.75)
    # respiración: el sueño. 16 s en bucle
    L0=16.;n0=int(L0*SR);tt=np.arange(n0)/SR;q=lambda f:round(f*L0)/L0;y=np.zeros((n0,2))
    for i in range(1,16):
        for c in(0,1):y[:,c]+=np.exp(-((F0*i-190)/140)**2)/i**.3*np.sin(2*np.pi*q(F0*i)*tt+i+.6*np.sin(2*np.pi*q(.125)*tt+c))*(.6+.4*np.sin(2*np.pi*q(.1875)*tt+i*.8))
    y=y*(.55+.45*np.sin(2*np.pi*.25*tt-1.5))[:,None]+.6*np.stack([np.sin(2*np.pi*q(F0)*tt),np.sin(2*np.pi*q(F0)*tt)],1)*(.6+.4*np.sin(2*np.pi*.25*tt-1.5))[:,None];y=y/np.sqrt((y**2).mean())*10**(-24/20);save('dream',np.vstack([y[-4800:],y,y[:14400]]),'112k')
    json.dump(dict(st=ST,loop=LP,tr=TR,dom=dom.tolist(),hits=H,notas=[39,45,51,57,63,69,75,81]),open('app/banco.json','w'))
