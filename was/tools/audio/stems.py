# VØID_LOOM · WAS — música: W4-S 0X56 · T3NSE · dark glitch ambient (ficha «ref - Access to Arasaka», solo audio)
#  bed.mp3    bucle de 24 compases (67 s): dron en pedal de Re#, pad de sierras que respira, 40 latidos lejanos (cada uno a su tempo),
#             chapa granulada, puerta a 1/16, clics finos y errores; 808 de cola larga muy espaciados. Sin batería marcada.
#  fue.mp3    «is» → «was»: un latido solo, corte, la nota que baja un semitono, impacto 808 y cola   (el cambio cae en t = 3,2 s)
#             después, ese instante congelado se estira con el cuerpo y se marcha
#  cambia_N   relevo entre dos personas: 1,7 s troceados y un latido nuevo
#  llega.mp3  alguien llega: granos que suben, un latido nuevo y un acorde que se abre
#  latido_N / glitch_N: golpes sueltos para las ediciones
import sys,os,json,subprocess;sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from voidlib import *
import voidlib;voidlib.rng=rng=np.random.default_rng(1986)
OUT=sys.argv[1];os.makedirs(OUT,exist_ok=True)
B=60/86;BAR=4*B;P=38.89
lpf=lambda x,f,o=2:signal.sosfilt(signal.butter(o,f,output='sos',fs=SR),x,axis=0);hpf=lambda x,f,o=2:signal.sosfilt(signal.butter(o,f,'high',output='sos',fs=SR),x,axis=0)
def saw(f,d,c,K=26):
    t=T(d);K=int(min(K,3000//f));return sum(np.sin(2*np.pi*k*f*2**(c/1200)*t+rng.uniform(0,6))/k for k in range(1,K+1))
def k808(tail,vel=1,sl=0,f=P,cl=.12):
    t=T(tail*2.6+.1);ff=f*(1+2*np.exp(-t/.026))*2**(sl/12*np.clip(t/tail,0,1)**2);ph=2*np.pi*np.cumsum(ff)/SR
    x=np.sin(ph)+.34*np.sin(2*ph)+.18*np.sin(3*ph)*np.exp(-t/.5);x*=np.exp(-t/tail);x+=cl*np.sin(2*np.pi*500*t)*np.exp(-t/.003);x*=1-np.exp(-t/.0015);x[-960:]*=np.linspace(1,0,960);return np.tanh(1.7*x)*vel
def click(f,v):
    t=T(.03);return np.sin(2*np.pi*f*t+2*np.sin(2*np.pi*f*1.41*t))*np.exp(-t/.0035)*(1-np.exp(-t/.0003))*v
def heart(f,v):
    t=T(.6);a=lambda t0:np.where(t>t0,np.sin(2*np.pi*f*(t-t0)+1.2*np.exp(-np.maximum(t-t0,0)/.02))*np.exp(-np.maximum(t-t0,0)/.075)*(1-np.exp(-np.maximum(t-t0,0)/.004)),0);x=np.tanh(2*(a(0)+.6*a(.17)))*v;x[-480:]*=np.linspace(1,0,480);return x
IRL=ir(6.5,1700,seed=5);IRS=ir(1.4,2400,seed=8)
def mp3(x,name,lufs=None,peak=None):
    x=np.asarray(x,np.float64)
    if x.ndim==1:x=np.stack([x,x],1)
    if lufs is not None:x=master(x,lufs,-1.2,lp=9000)
    else:x=x/np.abs(x).max()*10**(peak/20)
    w=f'{OUT}/{name}.wav';sf.write(w,x,SR,subtype='PCM_24');return x
def acorde(ms,d,g=.03,oct_=4):
    b=bus(int(d*SR));e=np.minimum(1,np.minimum(T(d)/2.6,(d-T(d))/2.8))
    for j,m in enumerate(ms):
        for c in(-9,0,7):place(b,saw(P*oct_*2**(m/12),d,c)*e*g,0,(j-1.5)*.38+c*.03)
    return b
def errores(src,n,dur,seed):  # edita la mezcla: trozos repetidos a 1/32 y 1/64, al revés y una octava abajo
    r=np.random.default_rng(seed);o=bus(int(dur*SR));s32=B/8
    for _ in range(n):
        t0=round(r.uniform(0,dur-1)/s32)*s32;L=int(s32*r.choice([1,.5,.5,2])*SR);a=int(r.integers(0,len(src)-L*4));g=src[a:a+L].copy()
        if r.random()<.4:g=g[::-1]
        if r.random()<.5:g=np.repeat(g,2,axis=0)[:L]
        w=np.minimum(1,np.minimum(np.arange(L),np.arange(L)[::-1])/140)[:,None];R=int(r.integers(3,11))
        for k in range(R):place(o,g*w*(1-.06*k),t0+k*L/SR,0,1)
    return o
def bed():
    NB=24;L=NB*BAR;TAIL=9;D=L+TAIL;n=int(D*SR);t=np.arange(n)/SR;w=2*np.pi/L
    dr=np.zeros(n);form=260+420*(.5-.5*np.cos(w*2*t))
    for k in range(1,26):
        f=round(P*k*L)/L;g=.9*(k==1)+.42*(k==2)+np.exp(-((f-form)/150)**2)/k**.45;a=rng.uniform(0,6)
        dr+=g*(np.sin(2*np.pi*f*t+a)+.6*np.sin(2*np.pi*(f+k*2/L)*t+a*2))
    q=lambda f:round(f*L)/L
    dr+=(1.1*np.sin(2*np.pi*q(P*2*2**(1/12))*t)+.8*np.sin(2*np.pi*q(P*2*2**(6/12))*t+1))*(.5-.5*np.cos(w*t))**2*.9
    dr=np.stack([dr,np.roll(dr,1400)],1)*.075
    pad=bus(n)
    for i,ch in enumerate([(0,3,7,14),(-4,3,8,12),(0,3,10,15),(1,5,8,12),(0,7,10,15),(-2,3,5,10)]):place(pad,acorde(ch,4*BAR+3),i*4*BAR)
    op=(.5-.5*np.cos(w*3*t+.8))[:,None];pad=lpf(pad,420)*1.1+lpf(pad,1500)*op*1.5
    # puerta a 1/16 en dos pasajes (Bs-2x) y temblor (Cynosure)
    PT=[[1,1,0,1,0,0,1,0,1,0,1,1,0,1,0,0],[1,0,1,1,0,1,0,0,1,1,0,0,1,0,1,1]];st=B/4;G=np.ones(n)
    for b in list(range(6,10))+list(range(17,22)):
        for s in range(16):
            i0,i1=int((b*16+s)*st*SR),int((b*16+s+1)*st*SR);G[i0:i1]=PT[b%2][s]
    G=signal.lfilter([1/200]*200,[1],G);pad=pad*(.12+.88*G[:,None])
    cr=bus(n)
    for k in range(40):
        per=L/round(L/rng.uniform(.78,1.3));f=rng.choice([1.5,2,3,4,4.5,6])*P*2;p=rng.uniform(-.95,.95);h=heart(f,.05*rng.uniform(.3,1));x=rng.uniform(0,per)
        while x<L:place(cr,h,x,p);x+=per
    low=bus(n)
    for b,q_,tl,sl in[(0,0,2.6,0),(3,2.75,.3,0),(4,0,2.4,-3),(8,0,2.6,0),(9,3.25,1.2,-5),(12,0,3,0),(15,2.5,.25,0),(15,3,.25,0),(16,0,2.6,1),(20,0,2.8,0),(22,3.25,1.4,-5)]:place(low,k808(tl,.62,sl),(b*4+q_)*B)
    fx=bus(n);PL=[[0,3,4,7,10,11,14],[2,3,6,9,12,13,15],[0,5,6,7,10,14]]
    for b in list(range(2,12))+list(range(14,24)):
        for s in PL[b%3]:
            if rng.random()<.75:place(fx,click(rng.uniform(1500,2200),.075*rng.uniform(.3,1)),(b*4+s/4)*B,rng.uniform(-.8,.8))
            if rng.random()<.10:
                for r in range(6):place(fx,click(1300+90*r,.05),(b*4+s/4+r/32)*B,rng.uniform(-.5,.5))
    src=sum(karplus(f,3,1,.14,.997) for f in(116.6,173.1,246.9,311.1));gr=grains(signal.resample(src,len(src)*4),L,16,(.06,.32),.35,(.5,1.02))
    place(fx,lpf(gr,1500)*.11*(.4+.6*(.5-.5*np.cos(w*2*np.arange(len(gr))/SR)))[:,None],0)
    er=errores(pad[:int(L*SR)]*1.6+gr[:int(L*SR)]*.10,46,L-1,4);fx[:len(er)]+=hpf(lpf(er,2600),140)*.85
    dry=dr+pad*.95+cr+low*.75+fx;wet=verb(pad*.6+cr*1.2+fx*.8+dr*.1,IRL,1.,110)+verb(fx,IRS,.35)
    x=dry+wet;m=int(L*SR);y=x[:m].copy();y[:n-m]+=x[m:n];y=lpf(np.concatenate([y[-SR:],y]),7500,1)[SR:]
    # máster sin romper el bucle
    z=master(np.concatenate([y[-2*SR:],y,y[:2*SR]]).astype(float),-16.5,-1.5,lp=9000)[2*SR:-2*SR]
    sf.write(f'{OUT}/bed.wav',z,SR,subtype='PCM_24');json.dump({'bpm':86,'bed':len(z)/SR},open(f'{OUT}/stems.json','w'));return z
def estira(src,d,seed):  # el instante del corte, congelado y estirado: lo que hace el cuerpo en la imagen
    r=np.random.default_rng(seed);N=16384;H=N//4;w=np.hanning(N)[:,None];o=bus(int(d*SR)+N,np.float64);M=len(src)-N
    for i,a in enumerate(range(0,int(d*SR),H)):
        g=src[int(M*(a/(d*SR))**1.5):][:N]*w;F=np.fft.rfft(g,axis=0);F=np.abs(F)*np.exp(1j*r.uniform(0,2*np.pi,F.shape));o[a:a+N]+=np.fft.irfft(F,axis=0)*w
    return o[:int(d*SR)]/(np.abs(o).max()+1e-9)
def cambia(i):  # relevo entre dos personas: 1,7 s troceados, y un latido nuevo al llegar
    r=np.random.default_rng(300+i);n=int(3.6*SR);x=bus(n);a=acorde([(0,3,7,14),(-4,3,8,12),(1,5,8,12),(-2,3,5,10)][i],5)[SR:4*SR];g=lpf(a,1700)*2.4;st=B/8;t0=0.
    while t0<1.62:
        L=st*r.choice([.5,.5,1,1,2]);m=int(L*SR);k=int(r.integers(0,len(g)-m));z=g[k:k+m]*np.minimum(1,np.minimum(np.arange(m),np.arange(m)[::-1])/120)[:,None]
        if r.random()<.72:place(x,(z[::-1] if r.random()<.3 else z)*np.sin(np.pi*min(1,(t0+.2)/1.8))**.6,t0,0,1)
        if r.random()<.35:place(x,click(900+r.uniform(0,900),.09),t0,r.uniform(-.7,.7))
        t0+=L
    place(x,k808(.5,.34,-1,cl=.05),1.62);place(x,heart(P*[4,6,4,8][i],.30),1.66,0);place(x,heart(P*[4,6,4,8][i],.20),2.82,0)
    x+=verb(x,IRS,.35)[:n]+verb(x,IRL,.35,140)[:n];return x*np.minimum(1,(3.6-T(3.6))/1.1)[:,None]
def fue():
    D=25;n=int(D*SR);C=3.2;x=bus(n);sg=bus(n)
    for k,t0 in enumerate(np.arange(.15,C-.1,.82)):place(x,heart(P*4,.42*(1-.12*k)),t0)        # su latido
    for r in range(13):place(x,click(700+rng.uniform(0,900),.16),C+r*.0769,rng.uniform(-.6,.6));place(x,heart(P*rng.choice([4,6,8]),.10),C+r*.0769,rng.uniform(-.5,.5))
    src=acorde((0,3,7),4)[SR:3*SR];er=errores(src*3,9,1.05,8);place(x,lpf(er,2200)*.7,C)
    d=5.5;tt=T(d);f=P*4*2**(-(1/12)*np.clip((tt-1.0)/1.1,0,1));s=(np.sin(2*np.pi*np.cumsum(f)/SR)+.35*np.sin(4*np.pi*np.cumsum(f)/SR)+.2*np.sin(6*np.pi*np.cumsum(f)/SR))*np.minimum(1,tt/.02)*np.minimum(1,(d-tt)/2.4)
    place(sg,s*.20,C+1.05)
    place(x,k808(3.2,.95,-3),C+1.05)
    a=acorde((-1,2,6,11),15,.03);place(sg,lpf(a,1300)*1.3,C+2.2)                                  # el acorde, un semitono por debajo
    g=grains(signal.resample(sum(karplus(q,3,1,.14,.997) for q in(110,164.8,233)),SR*9),13,18,(.05,.3),.4,(.5,1));place(sg,lpf(g,1400)*.09,C+2)
    for k in range(5):place(x,k808(1.8,.30,-2,cl=0),C+4.9+k*BAR*.9)
    e=estira(np.concatenate([src*3+acorde((-1,2,6,11),4,.03)[SR:3*SR],lpf(a,1300)[SR:5*SR]]),12.5,77);tt=T(12.5)[:len(e)];br=np.clip(1-tt/11,0,1)[:,None];e=lpf(e,2300)*br**2+lpf(e,520)*(1-br**2)*1.4;e*=(np.minimum(1,tt/2.6)**1.6*np.minimum(1,(12.5-tt)/7)**1.3)[:,None];place(sg,e*.34,C+2.5)   # el cuerpo se estira y se marcha
    for k in range(26):t1=C+2.9+7*(k/26)**1.4;place(x,click(620+rng.uniform(0,700),.10*(1-k/30)),t1,(-1)**k*min(.9,.15+k/26))   # las filas se sueltan, cada vez más lejos
    y=x+sg+verb(x*.5+sg,IRL,1.,90)[:n];y*=np.minimum(1,(D-np.arange(n)/SR)/5)[:,None];y=lpf(y,7500,1);return mp3(y,'fue',lufs=-15)
def llega():
    D=17;n=int(D*SR);x=bus(n);sg=bus(n)
    r=grains(signal.resample(sum(karplus(q,3,1,.2,.997) for q in(155.6,233.1,311.1,466.2)),SR*6),3.4,46,(.03,.14),.4,(.5,1.5));r*=(np.linspace(0,1,len(r))**2)[:,None];place(sg,lpf(r,2600)*.24,0)
    for k in range(16):place(x,click(900+k*70,.05+.004*k),.3+k*.17*(1-k*.018),rng.uniform(-.7,.7))
    place(x,k808(1.9,.6,2),3.25)
    for k in range(12):place(x,heart(P*6,.34*np.exp(-k*.13)),3.25+k*.86)
    place(sg,lpf(acorde((0,3,7,14),11,.032),1900)*1.5,2.9)
    y=x+sg+verb(x*.5+sg,IRL,1.,110);y*=np.minimum(1,(D-np.arange(n)/SR)/5)[:,None];return mp3(lpf(y,7500,1),'llega',lufs=-16)
if __name__=='__main__':
    z=bed();print(verify(z,[(0,20),(20,45),(45,66)]))
    a=fue();b=llega();print('fue',verify(a,[(0,3.1),(4.2,10),(10,24)])['bandas_dB'],'llega',verify(b,[(0,3),(3,10)])['LUFS'])
    for i in range(4):mp3(cambia(i),f'cambia_{i}',peak=-9)
    for i in range(6):
        h=bus(int(2.6*SR));place(h,heart(P*[4,6,8,9,6,4][i],.6),0,(-.6,.5,-.2,.3,.7,-.7)[i]);h+=verb(h,IRL,1.1,150)[:len(h)];h*=np.minimum(1,(2.6-T(2.6))/1.2)[:,None];mp3(h,f'latido_{i}',peak=-9)
        e=errores(z[int((5+8*i)*SR):int((9+8*i)*SR)],2,1.4,30+i);e+=verb(e,IRS,.4);mp3(hpf(e,120),f'glitch_{i}',peak=-9)
    for f in sorted(os.listdir(OUT)):
        if f.endswith('.wav'):subprocess.run(['ffmpeg','-y','-v','error','-i',f'{OUT}/{f}','-b:a','192k',f'{OUT}/{f[:-4]}.mp3'],check=True)
