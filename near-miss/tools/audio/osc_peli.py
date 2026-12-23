from osc import *; import peli
D=25.5; n=int(D*SR); t=np.arange(n)/SR; HIT=15.5; t0=HIT-5*bar; B2=18.92; A=lambda p:np.interp(t,*zip(*p))[:,None]
km=[x[0] for x in peli.R]; TC=peli.tc
atm=dron(D)*.12*A([(0,.75),(9,1),(15,1.25),(15.1,1),(25,1)])
atm+=dron(D,F*2**(1/12)*2)*.020*A([(0,.2),(7,.9),(15,2),(15.6,.3),(25,.2)])+dron(D,F*2**.5*2)*.018*A([(0,0),(9,.6),(15,2.2),(15.6,.2),(25,.1)])
C=bus(n,np.float64); place(C,coro(7.5,(51,58,63),1.6,2.2)*.28,0); place(C,coro(6,(52,57,64),1.8,1.6)*.32,5.6); place(C,coro(5.6,(51,54,57,64),2.2,.05)*.50,HIT-.45-5.6)
M=bus(n,np.float64)
for i in range(13): x=chapa(F*r.choice([3,4,4.24,5.66]),2.6,.15); x=x[::-1] if i%2 else x; place(M,st2(x,r.uniform(-.8,.8)),.4+i*1.08+r.uniform(-.2,.2))
G=bus(n,np.float64); K=bus(n,np.float64); kt=[]
for i,(tc,d) in enumerate(zip(TC,km)):
    if i==23: continue
    c=(5.2-d)/4.4; sig=min([x for x in TC if x>tc+.01] or [tc+2])-tc; rotura(G,tc,c,min(.30+.45*c+.15,max(.10,sig*.92))); place(K,k808(.40+.35*c,.16+.22*c,-3),tc); place(M,st2(chapa(F*r.choice([4,4.24,5.66]),2.2,.14+.20*c),r.uniform(-.6,.6)),tc); kt.append(tc)
for q in range(5): pulso(K,G,t0+q*bar,q+1,1.)
kt+=[t0+q*bar for q in range(5)]
sc=sidechain(n,kt,.45,.22); cama=(atm+C+M*.8)*sc; cama=cama*np.array(1.)+verb(C+M,IR1,.62,130)
# puerta: la atmósfera se corta en trozos desde el segundo 9
P=[[1,1,0,1,0,1,1,0,1,0,0,1,0,1,1,0],[1,0,0,1,1,0,1,0,0,1,0,1,1,0,0,1]]; g=np.ones(n); s2=st/1
for i in range(int((HIT-.5-8.6)/s2)):
    if not P[(i//16)%2][i%16]: a=int((8.6+i*s2)*SR); g[a:a+int(s2*SR)]=.22
g=np.convolve(g,np.hanning(241)/np.hanning(241).sum(),'same'); cama*=g[:,None]
pre=cama*1.0+G*1.15+verb(G,IRs,.22,250)+verb(G,IR1,.16,250)+K*1.75+hp(np.tanh(3*K),170)*.20+verb(K,IR1,.10,150)
# subida: la propia chapa al revés y un Reese que se cierra
R=5.; tt=T(R); p=2*np.pi*np.cumsum(F*2*2**(tt/R*1.0))/SR; x=np.tanh(2*(signal.sawtooth(p)+signal.sawtooth(p*1.009)+signal.sawtooth(p*.5)))*(tt/R)**2.6*.30; x*=1-.8*(signal.square(2*np.pi*np.cumsum(2+26*(tt/R)**2)/SR)>0); place(pre,st2(lp(x,700)),HIT-.45-R)
# la mezcla se atasca y se frena
atasco(pre,4.72,st/2,6); atasco(pre,7.55,st/4,10,.95,True); atasco(pre,10.62,st/2,5); atasco(pre,12.4,st/8,18,.96); atasco(pre,13.92,st/4,9,.97,True); atasco(pre,14.62,.021,18,.985); freno(pre,HIT-.45-.33,.33)
pre*=1.3*A([(0,0),(.02,1),(HIT-.46,1.0),(HIT-.44,.016),(HIT-.003,.02),(HIT,1),(HIT+.02,.34),(18.1,.42),(18.3,.9),(B2,1),(25.5,1)])
# 196 m: una caída muy larga, el coro congelado y los restos del glitch que se van espaciando
I=bus(n,np.float64); place(I,k808(1.3,2.4,-7),HIT); place(I,st2(chapa(F*2,7,.40)),HIT); place(I,st2(chapa(F*2.12,6,.22),-.5),HIT+.02); place(I,st2(chapa(F*2.83,5,.18),.5),HIT+.04); place(I,st2(seco(.8)),HIT); place(I,coro(3.6,(39,51,57,58),.004,2.4)*1.1,HIT)
tk=.22
for k in range(13): place(I,trozo(.05-.0025*k,.5+.04*k,k%2==1,3.3)*(.55*.87**k),HIT+tk); tk+=.05+.022*k
rv=verb(np.pad(st2(chapa(F*2,1.2)),((0,4*SR),(0,0))),IR1,1,60)[::-1][-4*SR:]; 
# vuelta: todo troceado
V=bus(n,np.float64); place(V,k808(1.2,.5,-5),B2); place(V,st2(seco(.8)),B2); place(V,coro(.95,(51,52,57,63),.004,.02)*1.0,B2); x=0.
for k,q in enumerate((2,1,1,.5,.5,1,.5,.5,.25,.25,.25,.25,1,.5,.5)): 
    if B2+x<19.83: place(V,trozo(q*st*.92,(1,.75,1.5,.5)[k%4],k%4==3)*.8,B2+x); (k%4==0) and place(V,k808(.7,.09),B2+x)
    x+=q*st
RV=bus(n,np.float64); place(RV,rv*np.linspace(0,1,len(rv))[:,None]**2.4*.55,HIT-.45-4); f_=int(.03*SR); e_=int((HIT-.45)*SR); RV[e_-f_:e_]*=np.linspace(1,0,f_)[:,None]; RV[e_:]=0
I*=np.where(np.arange(n)[:,None]>=0,.62,1); I+=0; place(I,k808(.75,2.4,-7),HIT)
mix=pre+RV+(I+verb(I,IR1,.7,60))*A([(0,1),(18.0,1),(18.9,.5),(19.8,.3),(25,.3)])+(V+verb(V,IRs,.2,200))*1.7
mix*=A([(0,1),(19.83,1),(19.845,0),(25.5,0)])
# cierre: dos masas graves que se rozan, un atasco que se cierra hasta un punto y el coro que se queda
S=bus(n,np.float64); f0=20.; q=T(1.5)
for sd in (-1,1): u=(q-.75)/.14; f=F*(2 if sd<0 else 2*2**(1/12))*(1-.14*np.tanh(u*sd)); ph=2*np.pi*np.cumsum(f)/SR; z=lp(np.tanh(2.2*(np.sin(ph)+.5*np.sin(2*ph)+.3*np.sin(3*ph)))/(1+(u*.5)**2),900)*.42*np.hanning(len(q))**.3; pn=sd*np.tanh(u*.5)*.9; a=(pn+1)*np.pi/4; place(S,np.stack([z*np.cos(a),z*np.sin(a)],1),f0)
place(S,k808(1.,.8,-5),f0+.75); place(S,st2(chapa(F*2.83,3,.30)),f0+.75); x=.0; g_=.11
while x<1.05: place(S,trozo(g_*.9,1.,False,5.1)*.45*(1-.4*x),f0+1.05+x); x+=g_; g_=max(.009,g_*.86)
place(S,st2(seco(.5)),f0+2.12); place(S,coro(3.2,(39,51,58,64),.05,2.8)*.75,f0+2.12)
for k in range(9): place(S,st2(clic(.13,620+90*(k*5%7)),((k*3)%5-2)/2.5),f0+1.5+.075*k+.006*k*k)
mix+=(S+verb(S,IR1,.7,70))*.58; mix*=A([(0,1),(24.4,1),(25.5,0)])
out=master(acaba(mix)); print(json.dumps(verify(out,[(0,5),(5,10),(10,15),(15.5,18.2),(18.3,19.8),(20,25)],'spec2.png'),default=str)); sf.write('reel_v2.wav',out,SR,subtype='PCM_24'); sf.write('peli_v2.wav',out[:20*SR],SR,subtype='PCM_24')
