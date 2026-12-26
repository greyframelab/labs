"""24 loops de 9 s (4 compases a 106,67 BPM). Se renderizan 8 compases y se guarda la 2ª vuelta: las colas dan la vuelta solas."""
import synthlib as L;from synthlib import *;import subprocess,os
# FRASE=0,1,2: mismo timbre, otras notas y otro ritmo. La 0 es la original; las otras salen como kickA2, kickA3...
K=int(os.environ.get('FRASE','0'));SFX=['','2','3'][K]
rng=np.random.default_rng(5+K)
cyc=lambda k,n,rot,s:euclid(k,n,rot)[s%n]
q=lambda t:int(round(t/ST))
free={c:{} for c in EV}
for c,l in EV.items():
    for t,x,pk,w in l:free[c].setdefault(q(t)%64,(x,pk,t-q(t)*ST))
R=hz(38);SC=[0,2,3,7,10,12,14,15];H={}
IR=load('ir_plate')[:int(1.3*SR)];IR=IR/np.sqrt((IR**2).sum(0,keepdims=True))
HALL=load('ir_hall')[:int(3*SR)];HALL=HALL/np.sqrt((HALL**2).sum(0,keepdims=True))
wet=lambda x,a,I=IR:np.stack([signal.oaconvolve(hp(x,300)[:,c],I[:,c])[:len(x)] for c in(0,1)],1).astype(np.float32)*a
def out(n,db,hits,lpf=11000):
    n+=SFX
    x=lp(V['kick'],lpf);k=int(18*SR);a=int(9*SR);y=x[a:a+int(9*SR)]
    y=y*10**((db-20*np.log10(np.sqrt((y**2).mean())+1e-9))/20);p=np.abs(y).max()
    if p>.95:y=np.tanh(y/p*1.4)/np.tanh(1.4)*.9
    if K:                                                               # mismo nivel que la frase original
        y0=sf.read(f'raw_{n[:-1]}.wav',dtype='float32')[0];y=y*min(np.sqrt((y0**2).mean()/(y**2).mean()),.95/np.abs(y).max())
    f=int(.004*SR);h=y[:f].copy()                                       # costura
    z=np.vstack([y[-int(.1*SR):],y,y[:int(.3*SR)]])
    sf.write(f't{K}.wav',z,SR);subprocess.run(['ffmpeg','-v','error','-y','-i',f't{K}.wav','-b:a','160k',f'pub/snd/{n}.mp3'],check=True)
    H[n]=sorted({round((t%9),3) for t in hits});print(n,'rms',round(20*np.log10(np.sqrt((y**2).mean())),1),'pico',round(float(np.abs(y).max()),2),len(H[n]))
    V['kick'][:]=0;sf.write(f'raw_{n}.wav',y,SR)
def P(x,t,g=1,pan=0):put('kick',x,t,g,pan)
def B(i,t,**k):play(V['kick'],i,t,**k)
S=[(s,s//16,s%16,s*ST,(s//16)%4) for s in range(8*16)]
# KICK ---------------------------------------------------------
# 4 compases de 16: A fuerte, a medio
KP={'A':[None,'A..a..a.A.....a.|A..a....A..a.a..|A..a..a.A.....a.|A.a..a..A..a..aa','A.....a.A..a....|A.a...a.A.......|A.....a.A..a..a.|A..a..a.A..a.aa.'],
'B':[None,'A..a......a.....|A......a..a...a.|A..a......a.....|A..a..a...a.a.a.','A.....a....a....|A..a..a.........|A.....a....a..a.|A..a.....a.aa...'],
'C':[None,'A...a..a...a....|A..a..a....a..a.|A...a..a...a....|A..a.a..a..a.aa.','A.a.......a..a..|A.a....a..a.....|A.a.......a..a..|A.aa...a.aa..a.a'],
'D':[None,'A...............|A.........a.....|A...............|A.....a.......a.','A.......a.......|A...............|A.......a.....a.|A...............'],
'E':[None,'A....a...a..a...|A..a.....a......|A....a...a..a...|A..a.a...a.a..a.','A.a....a...a....|A......a..a..a..|A.a....a...a....|A.aa...a..a.aa..'],
'F':[None,'A.......a..a....|A.....a....a....|A.......a..a....|A..a..a...a.....','A....a....a.....|A....a.......a..|A....a....a.....|A..a.a....a..a..']}
for n in 'ABCDEF':
    h=[]
    for s,bar,p,t,b in S:
        ph=s%64
        if n=='A':on,v=(p in(0,8),1) if p in(0,8) else (cyc(4,11,b//2,ph),.6)
        elif n=='B':on,v=(p in(0,10) or (b==3 and p in(13,14)) or (b==1 and p==7)),1 if p==0 else .75
        elif n=='C':on,v=(p in(0,6,10) or (b%2 and p==15)),1 if p==0 else .8
        elif n=='D':on,v=(p==0 or (b in(1,3) and p==11)),1
        elif n=='E':on,v=(p in(0,3,10) or (b==2 and p in(5,12,15))),1 if p==0 else .7
        else:on,v=(p in(0,9) or (b%2 and p in(12,))),1 if p==0 else .75
        if K:c=KP[n][K].split('|')[b][p];on,v=c!='.',{'A':1,'a':.72,'.':0}[c]
        if on:
            h.append(t)
            if n=='A':P(bd(.36,v=v),t);B('k_tight',t,gain=.3*v,dur=.1)
            if n=='B':P(bd(.55,170,41,2.4,v),t);B('k_fm',t,gain=.4*v,lpf=2400,dur=.18)
            if n=='C':P(bd(.26,250,52,3,v),t);B('k_crush',t,gain=.4*v,lpf=3500,dur=.12)
            if n=='E':P(bd(.2,320,58,4,v),t);B('k_dist',t,gain=.3*v,lpf=2600,dur=.12)
            if n=='F':
                P(bd(.45,150,44,1.4,v),t);B('k_muted',t,gain=.4*v)
                if p==[9,11,10][K]:
                    for k in(1,2):P(bd(.2,140,48,1.4,.5-.12*k),t+k*ST*2/3);h.append(t+k*ST*2/3)
            if n=='D':P(bd(1.1,140,36,1.8,v),t);B('k_boom',t,gain=.5,lpf=1500)
    if n=='C':
        for k in range(12):t=([3,1,3][K]*16+[12,12,8][K]+16*4)*ST+k*ST/3;P(bd(.09,200-9*k,60,2,.35+.03*k),t);h.append(t)
    out('kick'+n,-15.5,h,5000)
# 909 / PERCUSIÓN ----------------------------------------------
cy=lambda k,n,rot,s:cyc(max(2,min(n-1,k+[0,1,-1][K])) if n>5 else k,n,rot+K*2,s)
FB=[3,1,2][K]                                                             # compás del redoble
def bk(p,b,a=4,c=12):                                                     # contratiempo: fijo, con el segundo golpe movido, o adelantado
    if K==1 and b%2:return p in(a,c+2)
    if K==2 and b==2:return p in(a-1,c)
    return p in(a,c)
for n in 'ABCDEF':
    h=[]
    for s,bar,p,t,b in S:
        ph=s%64;sw=ST*.09*(s%2);rot=b//2
        def X(f,t=t,g=1,pan=0):P(f,t,g,pan);h.append(t)
        if n=='A':                                                        # 909 pura
            if bk(p,b):X(clap(v=.6))
            if cy(3,5,rot,ph):
                for k in range(1+(s%3==0)):X(hat(.04,.3-.06*k),t+sw+k*ST/2,1,-.6+1.2*((ph*3)%11)/10)
            if p%4==2 and not(K==2 and p==6):X(hat(.24,.26),t,1,.25)
            if b==FB and p==12:
                for k in range(16):X(hat(.03,.08+.015*k,1.3-.03*k),t+k*ST/4,1,np.sin(k)*.7)
            if b==[1,3,0][K] and p in[(11,13,14),(5,6,10),(13,14,15)][K]:X(tom([164,123,92][p%3],v=.5),t,1,[-.5,0,.5][p%3])
            if cy(2,7,rot,ph) and p%4:X(rim(.25),t,1,-.4)
        if n=='B':                                                        # quirúrgico
            if bk(p,b):X(sd(v=.6));B('s_gate',t,gain=.4,lpf=4000)
            if cy(2,7,rot+1,ph) and p not in(0,8):B('s_fmlo',t,gain=.6,dur=.09,lpf=3200,pan=.2);h.append(t)
            if cy(3,5,rot,ph):
                for k in range(1+(s%3==0)):B('h_fmlo',t+k*ST/2,gain=.5-.1*k,dur=.04,rate=1+.05*(ph%3),pan=-.7+1.4*((ph*3)%11)/10,lpf=6000)
                h.append(t)
            if cy(5,13,rot+2,ph):B('mic1',t+ST/2,gain=.4,dur=.03,lpf=5000,rate=.75+.1*(ph%4),pan=.6-1.2*((ph*5)%13)/12);h.append(t+ST/2)
            if b==FB and p==8:
                for k in range(24):B('h_fm',t+k*ST/3,gain=.1+.012*k,rate=1.3-.03*k,dur=.03,lpf=5000,pan=np.cos(k*.8)*.8);h.append(t+k*ST/3)
        if n=='C':                                                        # metal y madera
            if bk(p,b,4,13):X(sd(.12,240,.55))
            if cy(5,16,b,ph):B(['p_congo','p_bongo','p_tumba'][ph%3],t,gain=.5,lpf=5000,pan=[-.6,.6,0][ph%3],rate=[1,1.12,.84][b%3]);h.append(t)
            if cy(4,9,rot,ph):B('metal'+str(ph%6),t+sw,gain=.32,dur=.16,lpf=5000,rate=1.2-.1*(ph%4),pan=.8-1.6*((ph*7)%9)/8);h.append(t)
            if p%2==0:X(hat(.03,.16,1.2),t+sw,1,.4*(-1)**(p//2))
            if b%2 and p==14:
                for k in range(6):X(rim(.3-.04*k),t+ST*2*(1-.72**k)/(1-.72)*.28,1,.6-.2*k)
        if n=='D':                                                        # medio tiempo, enorme
            if p==[8,8,10][K] or (K==1 and b==3 and p==15):X(sd(.35,150,.7));B('s_fat',t,gain=.6,lpf=4500);X(clap(.35,.4),t+.012)
            if p in[(3,6,14),(2,5,11),(6,7,13)][K] and b%2==K%2:B('taiko'+str(p%6),t,gain=.35,lpf=2500,pan=.4*(1-p%3));h.append(t)
            if cy(3,8,b,ph):B('grind'+str(ph%3),t,gain=.16,dur=.12,lpf=5000,pan=.7*(-1)**ph,rate=1.4);h.append(t)
            for tr in((p*2)%3,):
                if p%2==0:X(hat(.03,.2),t+(p//2%3)*ST/3,1,-.5+p/16)
        if n=='E':                                                        # roto, caja viva con fantasmas
            if bk(p,b) or (b%2 and p in[(7,9),(6,15),(10,)][K]):v=1 if bk(p,b) else .5;B('sn1'+str(ph%3),t,gain=.7*v,lpf=8000,rate=1.15);X(sd(.12,210,.35*v))
            elif cy(4,11,rot,ph):B('sn1'+str(ph%3),t+sw,gain=.16,dur=.1,rate=1.3);h.append(t)
            if p%2==0 or cy(3,7,b,ph):X(hat(.035,.12+.12*(p%4==2)),t+sw,1,-.3)
            if b==FB and p==13:
                for k in range(9):B('sn11',t+k*ST/3,gain=.14+.05*k,rate=1.4-.04*k,dur=.09);h.append(t+k*ST/3)
        if n=='F':                                                        # polvo: solo microeventos
            for k in range(2):
                if cy(5,13,rot,ph*2+k):B('dm'+str((ph*3+k)%9),t+k*ST/2,gain=.4,dur=.05,lpf=7000,rate=.8+.13*(ph%5),pan=np.sin(ph*1.9+k)*.95);h.append(t+k*ST/2)
            if p in[(6,),(10,),(3,)][K] or (b==2 and p==13):
                for k in range(14):B('mic1',t+.42*(1-.8**k),gain=.4*.9**k,rate=1+.07*k,dur=.025,lpf=8000,pan=-.9+k*.13);h.append(t+.42*(1-.8**k))
            if p==[12,4,10][K]:X(rim(.4),t,1,.5);B('s_metal',t,gain=.25,dur=.1,lpf=5000)
    V['kick']+=wet(V['kick'],[.04,.03,.08,.2,.06,.14][ord(n)-65]);out('perc'+n,-20,h)
# BAJO ---------------------------------------------------------
for n in 'ABCDEF':
    h=[];pr=R;W=lambda *a:a[K]
    for s,bar,p,t,b in S:
        ph=s%64;deg=[0,3,5,7,10,12][W((ph*5+b*2)%6,(ph*3+b)%5,(ph*7+b*3)%6)]
        if n=='A' and euclid(W(7,6,9),16,W(3,1,5))[(p+b*W(1,2,3))%16]:f=R*2**(deg/12);P(fmb(pr,f,ST*(1.7 if p%4==3 else .85)),t);pr=f;h.append(t)
        if n=='B' and p in W((0,3,6,11,14),(0,2,7,10,12),(0,5,8,11)):d=W([0,0,3,-2,5],[0,3,0,5,7],[0,7,3,-2])[W((0,3,6,11,14),(0,2,7,10,12),(0,5,8,11)).index(p)]+(b==W(3,2,1))*W(-4,-5,-2);B('bass7_38',t,rate=2**(d/12),gain=.6,dur=ST*2.4,fout=.05,lpf=1800);P(fmb(R*2**(d/12),R/2*2**(d/12),ST*2,1.2,.35),t);h.append(t)
        if n=='C' and (euclid(W(11,9,13),16,b*W(1,3,2))[p]):f=R*2**(W([0,0,12,3,0,10,7,0],[0,7,0,0,10,12,0,5],[0,12,0,15,0,3,12,-2])[(ph*W(3,5,1))%8]/12);P(acid(f,ST*(1.6 if ph%5==0 else .8),500+3200*(.5-.5*np.cos(ph/64*2*np.pi))),t);h.append(t)
        if n=='D' and p==0:d=W([0,-4,-2,-5],[0,3,-2,-4],[0,-5,-4,-2])[b];B('bass10_38',t,rate=2**(d/12)/2,gain=.8,dur=15*ST,fin=.05,fout=.2,lpf=900);P(fmb(R*2**(d/12)*2,R*2**(d/12)/1,ST*14,.8,.4),t);h.append(t)
        if n=='E' and p in W((0,6,12),(0,8,11),(0,4,10)):                                       # reese: dos sierras que se pelean
            d=W([0,3,-2,5],[0,-4,0,-2],[0,5,3,-2])[b]+(12 if p==W(12,11,10) and b%2 else 0);f=R*2**(d/12);L_=ST*5.6;tt=T(L_);x=sum(2*((f*q*tt)%1)-1 for q in(1,1.011,.5))
            y=np.zeros_like(x);zi=np.zeros((2,2));bl=256
            for i in range(0,len(x),bl):c=260+1500*(.5+.5*np.sin(2*np.pi*tt[i]/(ST*[4,2,4/3][(p//6+b+K)%3])))**2;so=signal.butter(4,c,fs=SR,output='sos');y[i:i+bl],zi=signal.sosfilt(so,x[i:i+bl],zi=zi)
            P(np.tanh(y*1.4)*np.minimum(1,tt/.004)*np.minimum(1,(L_-tt)/.02)*.4,t);h.append(t)
        if n=='F' and p in W((0,7,10),(0,5,12),(0,6,9,14)):P(fmb(R*2**([12,0,7][(p+K)%3]/12),R/2*2**(W([0,3,5,-2],[0,-2,-4,3],[0,7,5,3])[b]/12)*(2 if p in(9,10,12) else 1),ST*(5 if p==0 else 2),1.1,.6,1.5),t);h.append(t)
    out('bass'+n,-18.5,h,6000)
# SYNTH: las notas son los vehículos del vídeo --------------------
for n in 'ABCDEF':
    h=[];cam={'A':'AFB','B':'CGA','C':'BAC','D':'FBA','E':'ACF','F':'GDE'}[n][K]
    for s,bar,p,t,b in S:
        ph=s%64;e=free[cam].get(ph)
        if n=='F' and ph%3:continue
        if not e:continue
        x,pk,dt=e;f=R*4*2**(SC[x]/12);h.append(t);pan=x/3.5-1
        if n=='A':P(pluck(f,.6,2.4*pk),t,.7+pk*.5,pan);P(pluck(f*2,.3,1,3.01,.12),t+ST*[1.5,3,.75][K],1,-pan)
        if n=='B':B('poly2_38',t,rate=2**(SC[x]/12),gain=.5,dur=.7,fout=.3,lpf=3800,pan=pan);B('poly3_38',t+ST*[2,3,1][K],rate=2**(SC[x]/12-1),gain=.3,dur=.4,fout=.2,lpf=2600,pan=-pan)
        if n=='C':
            for k in range(5):P(pluck(f*[[1,1.5,2,1.2,.75],[2,1.5,1.2,1,.75],[1,.75,1.5,1,2]][K][k],.16,3.5,2.01,.3-.04*k),t+k*ST*[.75,.5,1][K],1,pan*(-1)**k)
        if n=='D':P(acid(f/2,ST*5,2600,.3),t,1,pan);B('strfive_38',t,rate=2**(SC[x]/12),gain=.3,dur=1.6,fin=.02,fout=.9,lpf=3600,pan=-pan)
        if n=='E':                                                        # acordes cortados
            for q,d in enumerate([(0,7,10 if b%2 else 8),(0,3,7 if b%2 else 10),(0,5,12 if b%2 else 7)][K]):B('poly4_38',t,rate=2**((SC[x]%12+d)/12),gain=.3,dur=ST*1.6,fout=.05,lpf=4200,pan=[-.7,0,.7][q]);B('poly4_38',t+ST*[3,2,5][K],rate=2**((SC[x]%12+d)/12),gain=.15,dur=ST*.7,fout=.03,lpf=2600,pan=[.7,0,-.7][q])
        if n=='F':                                                        # granos de cuerda
            src=load('strm_38')
            for k in range(18):gl=int((.05+.05*(k%3))*SR);a=int((1+((ph*.37+k*.21)%8))*SR);w=src[a:a+int(gl*2.2)];rt=2**([[0,7,12,15],[0,3,7,12],[12,10,7,0]][K][k%4]/12);m=int(len(w)/rt);y=np.stack([np.interp(np.arange(m)*rt,np.arange(len(w)),w[:,c]) for c in(0,1)],1)*np.hanning(m)[:,None];P(y.astype(np.float32),t+k*ST*[.37,.5,.25][K],.6*(1-k/20),np.sin(k*1.7)*.9)
    V['kick']+=wet(V['kick'],[.25,.2,.18,.4,.12,.4][ord(n)-65],HALL if n in'ADF' else IR);out('synth'+n,-23,h,9000)
# PAD / DRONE ---------------------------------------------------
def pd(i,semi,g,lpf,pan=0,off=0,t0=0,d=18.6):
    x=0
    while x<d:B(i,t0+x,rate=2**((semi+(0 if i[:3]=='tex' else [(0,0),(0,5),(-5,0)][K][int(x/4.5)%2]))/12),gain=g,lpf=lpf,dur=min(7.5,d-x+1),off=off+1,fin=1.6,fout=1.6,pan=pan);x+=4.5
pd('pad8five_38',-12,.5,900);pd('pad2sus_38',0,.3,2200,-.9);pd('pad2sus_38',.07,.3,2200,.9,.7);out('padA',-23,[0],6000)
pd('pad10sus_38',0,.4,3000,-.7);pd('pad4m_38',-12,.45,1000,.5);pd('strm_38',0,.3,2400,.8);out('padB',-23,[0],7000)
pd('trem_38',-12,.5,1600,-.6);pd('pad6five_38',0,.4,3400,.7);V['kick'][:]=flanger(V['kick'].copy(),rate=1/9,amt=.6);out('padC',-23,[0],7000)
pd('pad9m_38',-12,.5,1200,.4);pd('troll0' if 0 else 'pad7b2_38',0,.25,2000,-.8);pd('tex2',0,.25,1500,.8)
V['kick']+=wet(V['kick'],.6,HALL);out('padD',-22,[0],5000)
pd('strb2_38',0,.35,2600,-.6);pd('pad3b2_38',-12,.5,900,.5);pd('tex5',0,.18,1800,.9);out('padE',-23,[0],7000)
pd('pad0m_38',0,.45,4000,-.5);pd('pad0five_38',.06,.45,3600,.5)
e=np.zeros(len(V['kick']),np.float32);hh=[]
for s in range(int(len(e)/SR/ST)):
    if (cyc(7,16,(s//32)%5,s) or s%13==0) if K==0 else (cyc([0,5,9][K],16,(s%64)//16*K,s) or s%64%11==0):a=int(s*ST*SR);m=int(ST*SR*(.9 if s%5 else 1.8));m=min(m,len(e)-a);e[a:a+m]=np.maximum(e[a:a+m],np.minimum(1,np.arange(m)/150)*np.minimum(1,(m-np.arange(m))/900));hh.append(s*ST)
V['kick']*=(.08+.92*e)[:,None];V['kick']+=wet(V['kick'],.25,HALL);out('padF',-22.5,hh,8000)
# FX --------------------------------------------------------------
for n in 'ABCDEF':
    h=[]
    for v in(0,9):
        def F(i,t,**k):B(i,v+t,**k);h.append(v+t)
        if n=='A':F('sub1',0,gain=.6,dur=4,fout=1.5);F(['metal2','metal4','mt1'][K],[0,2.25,1.125][K],gain=.4,rate=[.6,.75,.5][K],lpf=3500);F(['grind1','grind2','grind0'][K],[4.5,3.375,5.625][K],gain=.35,lpf=4000);F('rsr0',9-2.668,gain=.7,lpf=6000)
        if n=='B':
            F('mt6',0,gain=.7,rate=.85,lpf=3500,dur=2.6,fout=1);F('mic3',[4.5,2.25,6.75][K],gain=.5,dur=1.6,fout=.6,lpf=5000)
            for k in range(20):a=(k*.53+K*3.1)%11;g=load('tex12')[int(a*SR):int(a*SR)+int(.03*SR)]*np.hanning(int(.03*SR))[:,None];place(V['kick'],g.astype(np.float32),v+[2.25,0,4.5][K]+k*ST*[1.5,2.5,1][K],gain=.5);h.append(v+[2.25,0,4.5][K]+k*ST*[1.5,2.5,1][K])
        if n=='C':
            for k in range([9,12,7][K]):F('metal'+str((k+K*2)%6),k*ST*[7,5,9][K],gain=.45,rate=2**((-12+(k*[5,7,3][K])%12)/12),lpf=4000,pan=np.sin(k*2)*.9)
            F('fx7',[6.75,4.5,2.25][K],gain=.4,lpf=6000)
        if n=='E':
            
            for q in[(0,),(0,3.375,3.656),(0,1.125,5.625)][K]:F('taiko0',q,gain=.7,lpf=3000,rate=[.7,.8,.6][K])
            F('braam2_38',[0,4.5,5.625][K],gain=.35,lpf=1800,rate=2**([0,-5,3][K]/12),dur=4,fout=1.5);F('rsr3',[4.5,0,2.25][K],gain=.45,rate=[1,1.2,1.4][K],dur=4.4/[1,1.2,1.4][K]*.98,fout=.05,lpf=5000)
            for k in range(7):F('timp'+str(k%3),[2.25,6.75,3.375][K]+.9*(1-.75**k),gain=.3*.85**k,rate=1.2,lpf=2500)
        if n=='F':
            for k in range(26):F('tex'+str(43+k%3),((k*[7,11,5][K])%26)*ST*2.4,gain=.5,off=(k*.41+K*2.3)%10,dur=.05+.09*(k%4==0),fout=.01,rate=[1,.5,2,.75][(k+K)%4],lpf=6000,pan=np.sin(k*2.6)*.95)
            F('mt5',[6.75,2.25,4.5][K],gain=.4,lpf=4000)
        if n=='D':F('gong0',0,gain=.6,rate=[.7,.525,.79][K],lpf=2600,dur=6,fout=3);F('imp1',0,gain=.6,lpf=2200,dur=3,fout=1.5);F('mt3',[4.5,6.75,2.25][K],gain=.4,lpf=3000);F('snrs1',[6.75,3.375,5.625][K],gain=.2,rate=.5,lpf=3000)
    V['kick']+=wet(V['kick'],[.1,.12,.25,.35,.2,.1][ord(n)-65],HALL);out('fx'+n,-22.5,h,9000)
o=json.load(open('pub/hits.json')) if K else {};o.update(H);json.dump(o,open('pub/hits.json','w'))
if K:raise SystemExit

def shot(n,g=.9):
    x=lp(V['kick'],9000);e=np.where(np.abs(x).max(1)>1e-4)[0][-1];x=x[:e];x=x/np.abs(x).max()*g;x[-4800:]*=np.linspace(1,0,4800)[:,None];sf.write(f't{K}.wav',x,SR);subprocess.run(['ffmpeg','-v','error','-y','-i',f't{K}.wav','-b:a','160k',f'pub/snd/{n}.mp3'],check=True);V['kick'][:]=0
P(bd(1.6,260,34,2.4),0,1.2);B('mt6',0,gain=.6,rate=.8,lpf=4000);B('imp1',0,gain=.5,lpf=2500,dur=5,fout=2)
for k,i in enumerate(('metal1','metal3','metal5','mt1','metal2')):B(i,.011*k,gain=.35,rate=2**((-14+4*k)/12),lpf=5000,pan=-.9+.45*k)
V['kick']+=wet(V['kick'],.4,HALL);shot('hit')
B('rsr0',0,gain=.8,lpf=7000)
for k in range(40):P(hat(.03,.05+.006*k,1+.02*k),2.668*(1-(1-k/40)**1.7),1,np.sin(k*.9)*.9)
shot('rise',.7)
