# NEAR MISS · NM-4 0X00 · DR1FT — drones oscuros, sin pulso. Ficha: Access to Arasaka (Evasion, Detection, Intrusion): pedal en Re#, sombra a Mi y La, peso en 40–80 Hz, nada por encima de 2 kHz.
# Dos bucles de largos que no encajan (31 y 43 s): la mezcla nunca se repite igual. Uso: python3 osc_drones.py ../../audio/
from osc import *; import subprocess
O=sys.argv[1] if len(sys.argv)>1 else '../../audio/'
def suave(n,puntos,sem): q=np.random.default_rng(sem); from scipy.interpolate import CubicSpline; y=q.uniform(0,1,puntos); y[-1]=y[0]; return np.clip(CubicSpline(np.linspace(0,1,puntos),y,bc_type='periodic')(np.linspace(0,1,n)),0,1)
def bucle(x,D,f=5.): n=int(D*SR); k=int(f*SR); y=x[:n].copy(); w=np.linspace(0,1,k)[:,None]; y[:k]=x[:k]*np.sqrt(w)+x[n:n+k]*np.sqrt(1-w); g=2*SR; return np.concatenate([y[-g:],y,y[:g]])   # 2 s de guarda a cada lado
def saca(nom,x,rms,lar=False):
    x=lp(x,5200,1); x=x*10**(rms/20)/np.sqrt(np.mean(x[:int(2.2*SR)]**2) if not lar else np.mean(x**2)); p=np.abs(x).max(); x=x if p<.8 else np.tanh(x/p*1.25)/np.tanh(1.25)*.8; sf.write('_s.wav',x,SR,subtype='PCM_24'); subprocess.run(['ffmpeg','-loglevel','error','-y','-i','_s.wav','-b:a','192k',O+nom+'.mp3'],check=True)
    X=np.abs(np.fft.rfft(x.mean(1)))**2; f=np.fft.rfftfreq(len(x),1/SR); e=lambda a,c:round(10*np.log10(X[(f>=a)&(f<c)].sum()/X.sum()+1e-12),1); print(nom,round(len(x)/SR,1),'s rms',round(20*np.log10(np.sqrt((x**2).mean())),1),'pico',round(20*np.log10(np.abs(x).max()),1),'| 20-60',e(20,60),'60-120',e(60,120),'120-500',e(120,500),'500-2k',e(500,2000),'2-6k',e(2000,6000))
def reese(D,m,cents=11,fc=(150,420),sem=1):   # sierras que baten entre sí, muy cerradas
    n=int(D*SR); t=np.arange(n)/SR; o=np.zeros((n,2)); q=np.random.default_rng(sem)
    for v in range(6): f=hz(m)*2**((q.random()-.5)*2*cents/1200); p=(f*t+q.random()+.0018*np.sin(2*np.pi*.11*t+v)); x=2*(p%1)-1; o[:,v%2]+=x; o[:,1-v%2]+=.4*x
    a=lp(o,fc[0],3); c=lp(o,fc[1],2); w=suave(n,9,sem+5)[:,None]; return a*(1-w)+c*w
def arco(f,D,sem):   # metal frotado: parciales que entran y salen
    n=int(D*SR); t=np.arange(n)/SR; o=np.zeros((n,2)); q=np.random.default_rng(sem)
    for k,a in zip((1,1.51,2.32,3.17,4.61,5.93),(1,.8,.7,.45,.25,.12)): e=suave(n,int(D/3.2)+4,int(q.integers(1e6)))**2.2; th=q.uniform(-.8,.8)+.4*np.sin(2*np.pi*t*q.uniform(.02,.05)); s=a*np.sin(2*np.pi*f*k*t+q.random()*6+.5*np.sin(2*np.pi*f*.503*t))*e; o+=np.stack([s*np.cos((th+1)*np.pi/4),s*np.sin((th+1)*np.pi/4)],1)
    return lp(o,1700)
E=5.
# 1 · suelo: pedal, sub que respira y Reese casi cerrado
D=31.; n=int((D+E)*SR); t=np.arange(n)/SR; w=lambda s,k=8:suave(n,k,s)[:,None]
S=dron(D+E,F,0,37)*.115; sub=np.sin(2*np.pi*F*t+.5*np.sin(2*np.pi*.031*t))[:,None]*(.55+.45*w(3))*.62; R=reese(D+E,27,13,(120,330),4)*.085*(.35+.65*w(6)); So=dron(D+E,F*2**(1/12)*2,0,29)*.018*w(9)**2; x=S+sub+R+So; x=x-.72*lp(x,50,2)+1.9*bp(x,72,480); x+=verb(hp(x,90),IR1,.35,120); saca('dron',bucle(x,D),-18,True)
# 2 · abismo: acordes que llegan y se van, metal frotado y roces de glitch sin compás
D=43.; n=int((D+E)*SR); B=bus(n,np.float64)
for i,(c,at) in enumerate((((51,58,63,66),0.),((52,57,64),11.5),((46,51,58,61),21.),((50,57,63),32.5))): L_=15.5; place(B,coro(L_,c,6.,7.)*.30,at); place(B,reese(L_,c[0],16,(260,620),20+i)*.05*np.sin(np.pi*np.linspace(0,1,int(L_*SR)))[:,None]**1.6,at)
for i,f in enumerate((F*3,F*2**.5*2,F*4.24)): B[:n]+=arco(f,D+E,40+i)[:n]*(.075,.06,.05)[i]
for i,s in enumerate((3.7,9.1,15.8,19.3,27.6,36.4,40.2)):   # un grano congelado que se estira: una sola vez, sin repetir
    g=trozo(1.5+.5*(i%3),(.25,.35,.5)[i%3],i%2==1,(i*1.7)%9); place(B,g*np.hanning(len(g))[:,None]*.42,s)
B=B[:n]; B=np.tanh(1.1*B); B=hp(B,70); B+=verb(B,IR1,.75,130); saca('abismo',bucle(B,D),-19,True)
# 3 · cuerpo: lo que se abre. Un golpe hondo y una masa que se queda suspendida (14 s), sin tartamudeo
D=14.; n=int(D*SR); t=np.arange(n)/SR; B=bus(n,np.float64); place(B,k808(1.5,3.2,-7)*1.7,0); place(B,st2(seco(.7)),0); place(B,st2(chapa(F*2,9,.42)),0); place(B,st2(chapa(F*2.12,8,.24),-.5),.013); place(B,st2(chapa(F*2.83,7,.22),.5),.027); place(B,st2(chapa(F*5.66,4,.10),.2),.02)
m=coro(12.5,(39,51,57,58,64),.02,7.)*.9; place(B,m,0); rz=reese(13,27,22,(170,700),71)*.20; rz*=(np.exp(-np.arange(len(rz))/SR/5.5)*np.minimum(1,np.arange(len(rz))/SR/.02))[:,None]; place(B,rz,0); ar=arco(F*4.24,12,77)*.22; ar*=np.sin(np.pi*np.linspace(0,1,len(ar))**.6)[:,None]; place(B,ar,.6)
for i in range(9): g=trozo(.9+.25*i,.5*.93**i,i%2==1,2.1+.4*i); place(B,g*np.hanning(len(g))[:,None]*(.55*.86**i),.35+.95*i+.21*(i%3))
B=B[:n]; B=np.tanh(1.05*B); B+=verb(B,IR1,.8,55); B*=((.62+1.5*np.exp(-t/.42))*np.minimum(1,(D-t)/4.5))[:,None]; saca('cuerpo',B[:n],-10.5)
# 4 · lejos: los demás cruces. Un tono hondo que asoma y se pierde en la sala; cinco alturas del mismo acorde
for i,(k,p) in enumerate(((4,.5),(4.24,-.5),(5.66,.2),(6,-.3),(8,0))):
    D=5.; n=int(D*SR); t=np.arange(n)/SR; x=lp(chapa(F*k,4,.5),900+150*i); B=bus(n,np.float64); place(B,st2(x*np.minimum(1,np.arange(len(x))/SR/.012),p),0); g=trozo(1.4,.35,i%2==1,1.3*i); place(B,g*np.hanning(len(g))[:,None]*.5,.05); B=B[:n]; B=hp(B,90); B=B*.35+verb(B,IR1,1.3,130)[:n]; B*=np.minimum(1,(D-t)/2)[:,None]; saca('lejos_%d'%(i+1),B,-19)
