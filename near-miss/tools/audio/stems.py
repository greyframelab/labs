# tomas del motor de sala: bucles de 8 compases a 92 BPM (con un compás de guarda a cada lado) y golpes sueltos
s=open('audio.py').read(); a=s.index("X=["); b=s.index("HIT=46.627"); c=s.index("# --- cruces reales")
s=s[:a]+"X=[]\n"+s[b:c].replace("HIT=46.627","HIT=400.")
s=s.replace("D=57.0","D=26.1") if "D=57.0" in s else s
s=s.replace("D=57.0; ","D=26.0869565; ").replace("t0=HIT-17*bar","t0=0.").replace("range(17)","range(10)")
import re
s=s.replace("[0,30,46,46.6,47,57],[0,60,520,520,40,0]","[0,30],[90,90]").replace("[0,18,30,46.5,47,57],[0,.4,1,1.6,.2,0]","[0,30],[.8,.8]").replace("[0,28,42,46.5,47,57],[.2,.3,1,1.4,.3,.3]","[0,30],[.6,.6]")
i=s.index("for a,d,ch in ["); j=s.index("]:",i); s=s[:i]+"for a,d,ch in [(-0.0,5*bar,(54,57,61)),(4*bar,5*bar,(50,57,62)),(8*bar,2*bar,(54,57,61))"+s[j:]
s=s.replace("[0,14,17,28,31,45,46.5,47,57],[0,.15,.6,.7,.15,.9,1,.55,.1]","[0,30],[.4,.4]").replace("6<=bb<10","bb%8 in (5,6)").replace("dens=0 if q<2 else 1 if q<6 else 1.25 if q<10 else .0 if q<12 else .8 if q<15 else 0","dens=[1,.75,1,0,1.1,1.1,1.25,.6][(q-1)%8]").replace("if q in (0,1):","if False:").replace("if q in (5,9,14):","if (q-1)%8 in (2,6):").replace("if 12<=q<15:","if (q-1)%8==3:").replace("q%4==1","(q-1)%4==1").replace("K[(q*3+1)%4]","K[((q-1)%8*3+1)%4]").replace("C[q%3]","C[(q-1)%8%3]")
exec(compile(s,'s','exec'))
import subprocess,os
O='../../audio/'
def costura(x):   # el bucle va del compas 1 al 9: se funde su final con lo que habia antes del principio
    i0,i1,f=int(bar*SR),int(9*bar*SR),int(.25*SR); k=np.linspace(0,1,f)[:,None]; x[i1-f:i1]=x[i1-f:i1]*np.sqrt(1-k)+x[i0-f:i0]*np.sqrt(k); x[:i0]=x[i1-i0:i1]; r=len(x)-i1; x[i1:]=x[i0:i0+r]; return x
def saca(n,x,db):
    x=lp(x+hp(x,420,2)*1.4,9000,1); x=x/np.abs(x).max()*10**(db/20); sf.write('_s.wav',x,SR,subtype='PCM_24'); subprocess.run(['ffmpeg','-loglevel','error','-y','-i','_s.wav','-b:a','192k',O+n+'.mp3'],check=True); print(n,round(len(x)/SR,2),os.path.getsize(O+n+'.mp3')//1024,'KB',round(20*np.log10(np.sqrt(np.mean(x**2))),1))
IR1=ir(6,1700,.02,3); IRs=ir(1.2,3000,.006,5); sc=sidechain(n,kt,.4,.16)
saca('dron',costura(dro*1.0+pad*1.0+verb(pad*.8+dro*.12,IR1,.5,120)),-3)
saca('ritmo',costura(drum*.95+verb(drum,IRs,.18,250)+hp(np.tanh(3*drum),180)*.16),-3)
def plate(f,d,v):
    tt=T(d); o=0
    for k,a in zip((1,2.32,3.17,4.61,5.93,7.21),(1,.7,.55,.35,.25,.15)): o=o+a*np.sin(2*np.pi*f*k*tt+r.random()*6+.6*np.sin(2*np.pi*f*.5*tt))*np.exp(-tt*k**.6/(d*.22))
    return lp(o*(1-np.exp(-tt/.0015)),2100)*v
for i,m in enumerate((1,1.122,1.335)):
    B=bus(int(3.2*SR),np.float64); place(B,k808(.6,.16),0); place(B,plate(F*4*m,1.8,.34),0,-.2+.2*i); place(B,plate(F*6*m,.9,.12),.03,.4)
    for j in range(4): place(B,clic(.12,(1110,1480,1760)[(i+j)%3]),.03+j*.043*(1+.2*i),(-1)**j*.6)
    saca('cruce_%d'%(i+1),B+verb(B,IR1,.35,120),-3)
B=bus(int(9*SR),np.float64); I=plate(F*2,7,1.0); place(B,k808(1.25,2.1,-5),0); place(B,I*.42,0); place(B,plate(F*2.67,5,.22),.03,-.5); place(B,plate(F*3.56,4,.16),.055,.5); place(B,seco(.9),0)
for i in range(9): place(B,plate(F*6*r.uniform(.8,1.5),.7,.12*.8**i),.35+.19*i**1.25,r.uniform(-.9,.9))
B=B+verb(B,IR1,.75,70); B*=np.minimum(1,(len(B)-np.arange(len(B)))/SR/2)[:,None]; saca('chispa',B,-2)
B=bus(int(3.5*SR),np.float64); place(B,k808(1.25,.55,-4),0); place(B,seco(.95),0); place(B,plate(F*2,1.2,.6),0); place(B,plate(F*4.24,.9,.3),0,-.6); place(B,plate(F*5.33,.9,.26),.02,.6)
for i,x in enumerate((.163,.326,.408,.571,.652,.815)): place(B,k808(.7,.07) if i%2 else seco(.4),x); place(B,clic(.16,1300+90*i),x+.04,(-1)**i*.7)
saca('vuelta',B+verb(B,IRs,.3,120),-2)
