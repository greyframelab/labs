# tomas de la sala: dos bucles de 8 compases a 86 BPM (con un compás de guarda a cada lado) y golpes sueltos
from osc import *; import subprocess,os,sys
O=sys.argv[1] if len(sys.argv)>1 else '../../audio/'; D=10*bar; n=int(D*SR); t=np.arange(n)/SR
def costura(x): i0,i1,f=int(bar*SR),int(9*bar*SR),int(.6*SR); k=np.linspace(0,1,f)[:,None]; x=x.copy(); x[i1-f:i1]=x[i1-f:i1]*np.sqrt(1-k)+x[i0-f:i0]*np.sqrt(k); x[:i0]=x[i1-i0:i1]; q=len(x)-i1; x[i1:]=x[i0:i0+q]; return x
def saca(nom,x,rms,pico=-2):
    x=acaba(x); x=x*10**(rms/20)/np.sqrt(np.mean(x[:int(min(len(x),1.2*SR))]**2) if len(x)<10*SR else np.mean(x**2)); p=np.abs(x).max(); x=x*min(1,10**(pico/20)/p); sf.write('_s.wav',x,SR,subtype='PCM_24'); subprocess.run(['ffmpeg','-loglevel','error','-y','-i','_s.wav','-b:a','192k',O+nom+'.mp3'],check=True); print(nom,round(len(x)/SR,2),'s',round(20*np.log10(np.sqrt(np.mean(x**2))),1),'rms',round(20*np.log10(np.abs(x).max()),1),'pico')
C=bus(n,np.float64)
for i,c in enumerate(((51,58,63),(52,57,64),(51,54,58),(50,57,63),(51,58,66))): place(C,coro(2*bar+2.4,c,2.4,2.4)*.32,i*2*bar-.0)
M=bus(n,np.float64)
for i in range(22): x=chapa(F*r.choice([3,4,4.24,5.66]),2.8,.14); place(M,st2(x[::-1] if i%2 else x,r.uniform(-.8,.8)),max(0,i*1.22+r.uniform(-.3,.3)))
a=dron(D)*.12+dron(D,F*2**(1/12)*2)*.016*(.5+.5*np.sin(2*np.pi*t/19))[:,None]+dron(D,F*2**.5*2)*.013*(.5+.5*np.sin(2*np.pi*t/13+2))[:,None]
saca('dron',costura(a+C+M*.8+verb(C+M,IR1,.62,130)),-19)
K=bus(n,np.float64); G=bus(n,np.float64)
for q in range(10): pulso(K,G,q*bar,(q-1)%8,1.1)
for q in range(10):   # cortes de materia en plantillas que cambian cada compás
    z=np.random.default_rng(90+(q-1)%8); 
    for s in z.choice(16,5 if q%2 else 3,replace=False): place(G,trozo(st*z.choice([.5,.9,.25]),z.choice([.5,.75,1,1.5]),z.random()<.4,z.uniform(0,9))*.5,q*bar+s*st)
    if (q-1)%4==3: rotura(G,q*bar+12*st,.5,.6)
saca('ritmo',costura(K*1.7+hp(np.tanh(3*K),170)*.2+G*.8+verb(G,IR1,.22,250)),-21)
for i in range(3):
    B=bus(int(3.6*SR),np.float64); rotura(B,0,(.35,.6,.9)[i],(.62,.5,.4)[i]); place(B,k808(.8,.22+.08*i,-3)*1.4,0); place(B,st2(chapa(F*(4,4.24,5.66)[i],2.4,.30),(-.3,.2,.3)[i]),0); saca('cruce_%d'%(i+1),B+verb(B,IR1,.32,150),-14)
B=bus(int(9*SR),np.float64); place(B,k808(1.3,2.4,-7)*1.5,0); place(B,st2(chapa(F*2,7,.40)),0); place(B,st2(chapa(F*2.12,6,.22),-.5),.02); place(B,st2(chapa(F*2.83,5,.18),.5),.04); place(B,st2(seco(.8)),0); place(B,coro(5.6,(39,51,57,58),.004,4)*.8,0); tk=.22
for k in range(16): place(B,trozo(.05-.002*k,.5+.04*k,k%2==1,3.3)*(.5*.88**k),tk); tk+=.05+.022*k
B=B+verb(B,IR1,.7,60); B*=np.minimum(1,(len(B)-np.arange(len(B)))/SR/2.5)[:,None]; saca('chispa',B,-10.5)
B=bus(int(3.6*SR),np.float64); place(B,k808(1.2,.5,-5)*1.4,0); place(B,st2(seco(.8)),0); place(B,coro(.95,(51,52,57,63),.004,.05),0); x=0.
for k,q in enumerate((2,1,1,.5,.5,1,.5,.5,.25,.25,.25,.25,1,.5,.5)): place(B,trozo(q*st*.92,(1,.75,1.5,.5)[k%4],k%4==3)*.8,x); x+=q*st
saca('vuelta',B+verb(B,IRs,.25,150),-12)
