# VØID_LOOM · ALL CLEAR — tomas del motor en vivo. 4L-CL 0X6E · W41L: 110 BPM, pedal en Re, medio tiempo.
# La sirena la hace el navegador (motor.js), una voz por región. Aquí salen el ritmo, el bajo, el dron y el golpe.
# Cada bucle dura 8 compases y se guarda con un compás de más por delante y por detrás: el corte del MP3 nunca se oye.
from voidlib import *
import voidlib,json,subprocess,os
BPM=110;B=60/BPM;BAR=4*B;S=B/4;R=26;n=int(R*BAR*SR);t=np.arange(n)/SR;P=36.71;OUT=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','..','audio')
lp=lambda x,f,o=2:signal.sosfilt(signal.butter(o,f,output='sos',fs=SR),x,axis=0);hp=lambda x,f,o=2:signal.sosfilt(signal.butter(o,f,'high',output='sos',fs=SR),x,axis=0)
def k808(tail,sl=0,f=P):
    q=T(min(tail*2.6,3.2));ff=f*(1+3.0*np.exp(-q/.022))*2**(sl/12*np.clip(q/tail,0,1)**2);p=2*np.pi*np.cumsum(ff)/SR;x=np.sin(p)+.42*np.sin(2*p)*np.exp(-q/(.6*tail))+.26*np.sin(3*p)*np.exp(-q/.4)+.16*np.sin(2*np.pi*520*q)*np.exp(-q/.003);x*=np.exp(-q/tail)*(1-np.exp(-q/.0009));x[-1500:]*=np.linspace(1,0,1500);return np.tanh(2*x)
def seco(f=205,d=.085):
    q=T(.4);p=2*np.pi*np.cumsum(f*(.55+.45*np.exp(-q/.028)))/SR;return lp(np.tanh(2.6*np.sin(p+1.8*np.sin(p*1.51)*np.exp(-q/.02)))*np.exp(-q/d)*(1-np.exp(-q/.0006)),1700)
def clic(f):
    q=T(.03);return np.sin(2*np.pi*f*q+2.2*np.sin(2*np.pi*f*1.41*q))*np.exp(-q/.0038)*(1-np.exp(-q/.0004))
def placa(f,d=.5):
    q=T(d*3);return sum(np.sin(2*np.pi*f*r*q+r)*np.exp(-q*(1+.5*i)/d)/(1+i) for i,r in enumerate((1,1.47,2.09,2.56,3.41)))*(1-np.exp(-q/.001))
def hat(d=.02):
    q=T(d*5);x=sum(np.sign(np.sin(2*np.pi*f*q)) for f in(205,304,370,523,540,800));return signal.sosfilt(signal.butter(2,[4200,6800],'band',output='sos',fs=SR),x)*np.exp(-q/d)

IL=ir(5.6,1800,seed=5);IS=ir(1.1,2400,seed=8);KP=[[0,3,7,10.67],[0,2.5,6,11,14],[0,3,5,10,13.5],[0,6,7.5,11,13,14.33]];SN=[[8],[8,15],[8,13.5],[8,11.5]];golpes={}
def guarda(x,nom,pico):
    a=int(7*BAR*SR);x=x[a:a+int(10*BAR*SR)];escribe(x,nom,pico)
def escribe(x,nom,pico):
    x=x/np.abs(x).max()*pico;f='/tmp/'+nom+'.wav';sf.write(f,x,SR,subtype='PCM_24');subprocess.run(['ffmpeg','-loglevel','error','-y','-i',f,'-b:a','160k',os.path.join(OUT,nom+'.mp3')],check=True);print(nom,round(len(x)/SR,2),'rms',round(20*np.log10(np.sqrt((x**2).mean())),1))
def ritmo(nom,q,seed):
    dr=bus(n,np.float64);pc=bus(n,np.float64);kt=[]
    for v3 in range(3):
        rng=np.random.default_rng(seed) # el mismo compás en cada vuelta: el bucle cierra exacto
        for b8 in range(8):
            b=v3*8+b8;c=b*BAR;v=(b8*3+b8//4)%4
            for j,s in enumerate(KP[v]):
                if j and rng.random()>.3+.75*q:continue
                g=(.62 if j else .8)*(.75+.25*q);place(dr,k808(.26 if j else .55)*g,c+s*S)
                if v3==1:kt.append([round(b8*BAR+s*S,3),round(g,2)])
            for s in SN[v]:
                if s!=8 and q<.5:continue
                place(dr,seco(205 if s==8 else 262,.09 if s==8 else .05)*(.56 if s==8 else .26),c+s*S,.03)
            for i in range(16):
                k=(b8*16+i)%13
                if k in(0,3,5,8,10,11) and rng.random()<.3+.65*q:place(pc,clic([1250,1500,1680,1100][k%4])*(.13+.06*(k==0)),c+(i+(.17 if i%2 else 0))*S,.7*np.sin(k*1.9))
                if q>.6 and i%2==0 and rng.random()<.85:place(pc,hat(.05 if i==14 else .016)*(.05+.025*(i%4==2)),c+(i+(.17 if i%4 else 0))*S,.25)
            if q>.6:
                for s in(4.5,12) if b8%2 else(5.5,14.5):place(pc,placa([146.8,174.6,220][b8%3])*.075,c+s*S,-.5+.3*(b8%4))
            if b8 in((3,7) if q>.6 else (7,)):
                m=9 if q>.6 else 6
                for r in range(m):place(dr,k808(.09,0,P*(1.5+.06*r))*(.22+.03*r),c+3*B+r*B/m)
    bat=dr*.66+pc*1.5
    if q>.6:
        for v3 in range(3):
            a0=int(((v3*8+7)*BAR+2*B)*SR);seg=bat[a0:a0+int(2*B*SR)].copy();s_=int(S*SR)
            for i,j in enumerate([0,1,1,1,4,4,2,3]):
                y=seg[j*s_:(j+1)*s_].copy();y=y[::-1] if i==5 else y;w=np.minimum(1,np.minimum(np.arange(len(y)),np.arange(len(y))[::-1])/70)[:,None];bat[a0+i*s_:a0+i*s_+len(y)]=y*w
    golpes[nom]=kt;x=bat+verb(bat,IS,.17,240)[:n];guarda(lp(np.tanh(x*1.2),9000,1),nom,.86)
ritmo('ritmo_1',.35,3);ritmo('ritmo_2',1.,8)
# bajo troceado
bn=[0,0,0,1,0,-2,0,3]*4;ntc=np.zeros(n);G=np.zeros(n);PT=['1001001010110100','1011010011001011','1001101100101101','1010011010010111']
for b in range(R):
    ntc[int(b*BAR*SR):int((b+1)*BAR*SR)]=bn[b%8]
    for s in range(16):G[int((b*16+s)*S*SR):int((b*16+s+1)*S*SR)]=int(PT[((b%8)*3+(b%8)//2)%4][s])
f=2*P*2**(ntc/12);re=sum(signal.sawtooth(2*np.pi*np.cumsum(f*(1+c))/SR+j) for j,c in enumerate((-.006,.0055,.0012)))/3
mx=.35+.3*np.sin(2*np.pi*t/(8*BAR));re=np.tanh((lp(re,190)*(1-mx)+lp(re,950)*mx)*1.8);G=signal.lfilter(np.ones(150)/150,[1],G);re=np.stack([re,np.roll(re,300)],1)*G[:,None];re=re+verb(re,IL,.2,150)[:n]
# las fases de las sierras no cierran solas: fundido de un compás entre el final y el principio
a=int(7*BAR*SR);L=int(8*BAR*SR);x=re[a:a+int(10*BAR*SR)].copy();m=int(BAR*SR);w=np.linspace(0,1,m)[:,None];x[L:L+m]=x[L:L+m]*(1-w)+x[:m]*w;x[L+m:]=x[m:m+len(x)-L-m];escribe(x,'bajo',.7)
q=4.5;tt=T(q);g=np.zeros((len(tt),2));h=k808(1.6,-7);g[:len(h)]+=h[:len(g),None]*.9;pl=placa(73.4,1.3)[:len(g)];g[:len(pl)]+=pl[:,None]*.22;g=g+verb(g,IL,.6,120)[:len(g)];g*=np.minimum(1,(q-tt)/.8)[:,None];escribe(np.tanh(g*1.2),'golpe',.9)
open(os.path.join(OUT,'golpes.js'),'w').write('// lo genera tools/audio/stems.py: bombos de cada bucle (segundo dentro de 8 compases, fuerza)\nexport const GOLPES = '+json.dumps(golpes)+';\n')
