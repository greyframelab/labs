# NEAR MISS · NM-2 0X5C · M1SS — sonido de la película (20 s) y del Reel (25,5 s con cierre propio). Ficha: Access to Arasaka.
import re,sys
s=open('audio.py').read()
a=s.index("X=["); b=s.index("HIT=46.627"); 
import peli
X=[(t,g,v) for t,(g,_,_),v in zip(peli.tc,peli.R,[15.106,11.071,9.396,.082,14.123,8.061,7.573,13.914,5.236,8.539,13.812,13.865,3.036,8.523,6.963,6.712,14.347,11.894,13.765,13.707,9.056,11.188,9.596,12.807,9.926])]
s=s[:a]+"X=XX\n"+s[b:]
s=s.replace("D=57.0","D=25.5").replace("HIT=46.627","HIT=15.5").replace("t0=HIT-17*bar","t0=HIT-5*bar").replace("range(17)","range(5)")
s=s.replace("[0,30,46,46.6,47,57],[0,60,520,520,40,0]","[0,6,15,15.5,15.9,25],[0,60,520,520,40,0]").replace("[0,18,30,46.5,47,57],[0,.4,1,1.6,.2,0]","[0,5,10,15.4,15.9,25],[.2,.5,1,1.7,.15,0]").replace("[0,28,42,46.5,47,57],[.2,.3,1,1.4,.3,.3]","[0,5,12,15.4,15.9,25],[.3,.4,1,1.4,.2,.2]")
s=s.replace("[(t0,6*bar,(54,57,61)),(t0+6*bar,4*bar,(50,57,62)),(t0+10*bar,7*bar,(54,55,61)),(HIT+.02,9.6,(54,57,61,66))]","[(0,t0+2*bar,(54,57,61)),(t0+2*bar,3*bar,(50,57,62)),(HIT+.02,3.4,(54,57,61,66)),(18.92,1.1,(50,54,57,62,66))]")
s=s.replace("/SR/2.4)*np.minimum(1,(len(s)-np.arange(len(s)))/SR/1.2)","/SR/(1.2 if d>2 else .01))*np.minimum(1,(len(s)-np.arange(len(s)))/SR/(1. if d>2 else .05))")
s=s.replace("[0,14,17,28,31,45,46.5,47,57],[0,.15,.6,.7,.15,.9,1,.55,.1]","[0,5,8,12,15.4,15.9,18.8,18.93,25],[.1,.3,.6,.7,1,.45,.2,1,.6]").replace("6<=bb<10","2<=bb<4")
s=s.replace("dens=0 if q<2 else 1 if q<6 else 1.25 if q<10 else .0 if q<12 else .8 if q<15 else 0","dens=[.8,1.05,1.25,1.25,.9][q]").replace("if q in (0,1):","if q==0:").replace("if q in (5,9,14):","if q in (1,3):").replace("if 12<=q<15:","if q==4:")
s=s.replace("X[:-2]+X[-1:]","X[:23]+X[24:]").replace("near=(5.2-dist)/5","near=(5.4-dist)/5").replace("w=.18+1.6/vel*1.1","w=.16+1.2/max(vel,4)")
s=s.replace(".05+.20*near),tc,","(.05+.20*near)*1.35),tc,").replace("R=7.6;","R=5.2;")
s=s.replace("(((0,int(4*SR)),(0,0)))","(((0,int(4*SR)),(0,0)))")
# golpe propio de cada cruce y vuelta del campo
s=s.replace("sc=sidechain(","""for (tc,dist,vel) in X[:23]+X[24:]:
    place(drum,k808(.42+.35*(5-dist)/5,.10+.05*(5-dist)),tc); kt.append(tc)
    for i in range(3): place(drum,clic(.10,r.choice([1110,1480,1760])),tc+.03+i*.041,(-1)**i*.6)
B2=18.92
place(drum,k808(1.25,.55,-4),B2); place(drum,seco(.95),B2); kt.append(B2); place(pas,plate(F*2,1.2,.6),B2); place(pas,plate(F*4.24,.9,.30),B2,-.6); place(pas,plate(F*5.33,.9,.26),B2+.02,.6)
for i,sx in enumerate((.163,.326,.408,.571,.652,.815)): place(drum,k808(.7,.07) if i%2 else seco(.4),B2+sx); place(drum,clic(.16,1300+90*i),B2+sx+.04,(-1)**i*.7)
sc=sidechain(""")
i=s.index("mix=(pre*"); s=s[:i]+'''mix=(pre*np.interp(t,[0,HIT,HIT+.3,18.1,18.3,D],[1,1,.42,.42,1,1])[:,None]+imp*.9+verb(imp,IR1,.75,70)*.9)*hold
mix*=np.interp(t,[0,.02,19.83,19.845,D],[0,1,1,0,0])[:,None]
# cierre: dos tonos que se cruzan, se rozan y siguen; la linea que los separa se encoge hasta una chispa
f0=20.0; q=T(1.5); 
for sd in (-1,1):
    x=(q-.75)/.12; f=(F*4 if sd<0 else F*4*2**(1/12))*(1-.16*np.tanh(x*sd)); ph=2*np.pi*np.cumsum(f)/SR; e=1/(1+(x*.55)**2); z=lp(np.tanh(1.6*(np.sin(ph)+.4*np.sin(2*ph)))*e,1500)*.34*np.hanning(len(q))**.3
    pn=np.clip(sd*np.tanh(x*.5),-1,1)*.9; aa=(pn+1)*np.pi/4; place(mix,np.stack([z*np.cos(aa),z*np.sin(aa)],1),f0)
st5=bus(n,np.float64); place(st5,k808(.95,.5),f0+.75); place(st5,plate(F*4,1.8,.26),f0+.75)
q=T(1.1); f=F*4*2**(3*(q/1.1)**2); ph=2*np.pi*np.cumsum(f)/SR; place(st5,lp(np.sin(ph)*np.linspace(.05,.5,len(q))**2*np.minimum(1,(q[-1]-q)/.004),1900),f0+1.05)
place(st5,plate(F*12,.8,.16),f0+2.15); place(st5,k808(.7,.9,-5),f0+2.15)
tk=1.5
for k in range(12): place(st5,clic(.16,1000+110*(k*5%7)),f0+tk,((k*3)%5-2)/2.5); tk+=.055+.010*k
for i in range(2): place(st5,plate(F*(3,3.56)[i],2.4,.12),f0+3.0+.09*i,(-.4,.4)[i])
mix+=st5+verb(st5,IR1,.5,90); mix*=np.interp(t,[0,24.5,D],[1,1,0])[:,None]
mix=mix+hp(mix,420,2)*1.5; mix=lp(mix,9000,1); out=master(mix.astype(np.float64)); print(json.dumps(verify(out,[(0,5),(5,10),(10,15),(15.5,18.2),(18.3,19.8),(20,25)],'spec.png'),default=str))
sf.write('reel.wav',out,SR,subtype='PCM_24'); w=out[:20*SR]; sf.write('peli.wav',w,SR,subtype='PCM_24')
'''
exec(compile(s,'a2','exec'),{'XX':X})
