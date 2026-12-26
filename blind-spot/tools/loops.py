"""24 loops de 9 s (4 compases a 106,67 BPM). Se renderizan 8 compases y se guarda la 2ª vuelta: las colas dan la vuelta solas."""
import synthlib as L;from synthlib import *;import subprocess
rng=np.random.default_rng(5)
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
    x=lp(V['kick'],lpf);k=int(18*SR);a=int(9*SR);y=x[a:a+int(9*SR)]
    y=y*10**((db-20*np.log10(np.sqrt((y**2).mean())+1e-9))/20);p=np.abs(y).max()
    if p>.95:y=np.tanh(y/p*1.4)/np.tanh(1.4)*.9
    f=int(.004*SR);h=y[:f].copy()                                       # costura
    z=np.vstack([y[-int(.1*SR):],y,y[:int(.3*SR)]])
    sf.write('t.wav',z,SR);subprocess.run(['ffmpeg','-v','error','-y','-i','t.wav','-b:a','160k',f'pub/snd/{n}.mp3'],check=True)
    H[n]=sorted({round((t%9),3) for t in hits});print(n,'rms',round(20*np.log10(np.sqrt((y**2).mean())),1),'pico',round(float(np.abs(y).max()),2),len(H[n]))
    V['kick'][:]=0;sf.write(f'raw_{n}.wav',y,SR)
def P(x,t,g=1,pan=0):put('kick',x,t,g,pan)
def B(i,t,**k):play(V['kick'],i,t,**k)
S=[(s,s//16,s%16,s*ST,(s//16)%4) for s in range(8*16)]
# KICK ---------------------------------------------------------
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
        if on:
            h.append(t)
            if n=='A':P(bd(.36,v=v),t);B('k_tight',t,gain=.3*v,dur=.1)
            if n=='B':P(bd(.55,170,41,2.4,v),t);B('k_fm',t,gain=.4*v,lpf=2400,dur=.18)
            if n=='C':P(bd(.26,250,52,3,v),t);B('k_crush',t,gain=.4*v,lpf=3500,dur=.12)
            if n=='E':P(bd(.2,320,58,4,v),t);B('k_dist',t,gain=.3*v,lpf=2600,dur=.12)
            if n=='F':
                P(bd(.45,150,44,1.4,v),t);B('k_muted',t,gain=.4*v)
                if p==9:
                    for k in(1,2):P(bd(.2,140,48,1.4,.5-.12*k),t+k*ST*2/3);h.append(t+k*ST*2/3)
            if n=='D':P(bd(1.1,140,36,1.8,v),t);B('k_boom',t,gain=.5,lpf=1500)
    if n=='C':
        for k in range(12):t=(3*16+12+16*4)*ST+k*ST/3;P(bd(.09,200-9*k,60,2,.35+.03*k),t);h.append(t)
    out('kick'+n,-15.5,h,5000)
# 909 / PERCUSIÓN ----------------------------------------------
for n in 'ABCDEF':
    h=[]
    for s,bar,p,t,b in S:
        ph=s%64;sw=ST*.09*(s%2);rot=b//2
        def X(f,t=t,g=1,pan=0):P(f,t,g,pan);h.append(t)
        if n=='A':                                                        # 909 pura
            if p in(4,12):X(clap(v=.6))
            if cyc(3,5,rot,ph):
                for k in range(1+(s%3==0)):X(hat(.04,.3-.06*k),t+sw+k*ST/2,1,-.6+1.2*((ph*3)%11)/10)
            if p%4==2:X(hat(.24,.26),t,1,.25)
            if b==3 and p==12:
                for k in range(16):X(hat(.03,.08+.015*k,1.3-.03*k),t+k*ST/4,1,np.sin(k)*.7)
            if b==1 and p in(11,13,14):X(tom([164,123,92][p%3],v=.5),t,1,[-.5,0,.5][p%3])
            if cyc(2,7,rot,ph) and p%4:X(rim(.25),t,1,-.4)
        if n=='B':                                                        # quirúrgico
            if p in(4,12):X(sd(v=.6));B('s_gate',t,gain=.4,lpf=4000)
            if cyc(2,7,rot+1,ph) and p not in(0,8):B('s_fmlo',t,gain=.6,dur=.09,lpf=3200,pan=.2);h.append(t)
            if cyc(3,5,rot,ph):
                for k in range(1+(s%3==0)):B('h_fmlo',t+k*ST/2,gain=.5-.1*k,dur=.04,rate=1+.05*(ph%3),pan=-.7+1.4*((ph*3)%11)/10,lpf=6000)
                h.append(t)
            if cyc(5,13,rot+2,ph):B('mic1',t+ST/2,gain=.4,dur=.03,lpf=5000,rate=.75+.1*(ph%4),pan=.6-1.2*((ph*5)%13)/12);h.append(t+ST/2)
            if b==3 and p==8:
                for k in range(24):B('h_fm',t+k*ST/3,gain=.1+.012*k,rate=1.3-.03*k,dur=.03,lpf=5000,pan=np.cos(k*.8)*.8);h.append(t+k*ST/3)
        if n=='C':                                                        # metal y madera
            if p in(4,13):X(sd(.12,240,.55))
            if cyc(5,16,b,ph):B(['p_congo','p_bongo','p_tumba'][ph%3],t,gain=.5,lpf=5000,pan=[-.6,.6,0][ph%3],rate=[1,1.12,.84][b%3]);h.append(t)
            if cyc(4,9,rot,ph):B('metal'+str(ph%6),t+sw,gain=.32,dur=.16,lpf=5000,rate=1.2-.1*(ph%4),pan=.8-1.6*((ph*7)%9)/8);h.append(t)
            if p%2==0:X(hat(.03,.16,1.2),t+sw,1,.4*(-1)**(p//2))
            if b%2 and p==14:
                for k in range(6):X(rim(.3-.04*k),t+ST*2*(1-.72**k)/(1-.72)*.28,1,.6-.2*k)
        if n=='D':                                                        # medio tiempo, enorme
            if p==8:X(sd(.35,150,.7));B('s_fat',t,gain=.6,lpf=4500);X(clap(.35,.4),t+.012)
            if p in(3,6,14) and b%2==0:B('taiko'+str(p%6),t,gain=.35,lpf=2500,pan=.4*(1-p%3));h.append(t)
            if cyc(3,8,b,ph):B('grind'+str(ph%3),t,gain=.16,dur=.12,lpf=5000,pan=.7*(-1)**ph,rate=1.4);h.append(t)
            for tr in((p*2)%3,):
                if p%2==0:X(hat(.03,.2),t+(p//2%3)*ST/3,1,-.5+p/16)
        if n=='E':                                                        # roto, caja viva con fantasmas
            if p in(4,12) or (b%2 and p in(7,9)):v=1 if p in(4,12) else .5;B('sn1'+str(ph%3),t,gain=.7*v,lpf=8000,rate=1.15);X(sd(.12,210,.35*v))
            elif cyc(4,11,rot,ph):B('sn1'+str(ph%3),t+sw,gain=.16,dur=.1,rate=1.3);h.append(t)
            if p%2==0 or cyc(3,7,b,ph):X(hat(.035,.12+.12*(p%4==2)),t+sw,1,-.3)
            if b==3 and p==13:
                for k in range(9):B('sn11',t+k*ST/3,gain=.14+.05*k,rate=1.4-.04*k,dur=.09);h.append(t+k*ST/3)
        if n=='F':                                                        # polvo: solo microeventos
            for k in range(2):
                if cyc(5,13,rot,ph*2+k):B('dm'+str((ph*3+k)%9),t+k*ST/2,gain=.4,dur=.05,lpf=7000,rate=.8+.13*(ph%5),pan=np.sin(ph*1.9+k)*.95);h.append(t+k*ST/2)
            if p in(6,) or (b==2 and p==13):
                for k in range(14):B('mic1',t+.42*(1-.8**k),gain=.4*.9**k,rate=1+.07*k,dur=.025,lpf=8000,pan=-.9+k*.13);h.append(t+.42*(1-.8**k))
            if p==12:X(rim(.4),t,1,.5);B('s_metal',t,gain=.25,dur=.1,lpf=5000)
    V['kick']+=wet(V['kick'],[.04,.03,.08,.2,.06,.14][ord(n)-65]);out('perc'+n,-20,h)
# BAJO ---------------------------------------------------------
for n in 'ABCDEF':
    h=[];pr=R
    for s,bar,p,t,b in S:
        ph=s%64;deg=[0,3,5,7,10,12][(ph*5+b*2)%6]
        if n=='A' and euclid(7,16,3)[(p+b)%16]:f=R*2**(deg/12);P(fmb(pr,f,ST*(1.7 if p%4==3 else .85)),t);pr=f;h.append(t)
        if n=='B' and p in(0,3,6,11,14):d=[0,0,3,-2,5][(0,3,6,11,14).index(p)]+(b==3)*-4;B('bass7_38',t,rate=2**(d/12),gain=.6,dur=ST*2.4,fout=.05,lpf=1800);P(fmb(R*2**(d/12),R/2*2**(d/12),ST*2,1.2,.35),t);h.append(t)
        if n=='C' and (euclid(11,16,b)[p]):f=R*2**([0,0,12,3,0,10,7,0][(ph*3)%8]/12);P(acid(f,ST*(1.6 if ph%5==0 else .8),500+3200*(.5-.5*np.cos(ph/64*2*np.pi))),t);h.append(t)
        if n=='D' and p==0:d=[0,-4,-2,-5][b];B('bass10_38',t,rate=2**(d/12)/2,gain=.8,dur=15*ST,fin=.05,fout=.2,lpf=900);P(fmb(R*2**(d/12)*2,R*2**(d/12)/1,ST*14,.8,.4),t);h.append(t)
        if n=='E' and p in(0,6,12):                                       # reese: dos sierras que se pelean
            d=[0,3,-2,5][b]+(12 if p==12 and b%2 else 0);f=R*2**(d/12);L_=ST*5.6;tt=T(L_);x=sum(2*((f*q*tt)%1)-1 for q in(1,1.011,.5))
            y=np.zeros_like(x);zi=np.zeros((2,2));bl=256
            for i in range(0,len(x),bl):c=260+1500*(.5+.5*np.sin(2*np.pi*tt[i]/(ST*[4,2,4/3][(p//6+b)%3])))**2;so=signal.butter(4,c,fs=SR,output='sos');y[i:i+bl],zi=signal.sosfilt(so,x[i:i+bl],zi=zi)
            P(np.tanh(y*1.4)*np.minimum(1,tt/.004)*np.minimum(1,(L_-tt)/.02)*.4,t);h.append(t)
        if n=='F' and p in(0,7,10):P(fmb(R*2**([12,0,7][p%3]/12),R/2*2**([0,3,5,-2][b]/12)*(2 if p==10 else 1),ST*(5 if p==0 else 2),1.1,.6,1.5),t);h.append(t)
    out('bass'+n,-18.5,h,6000)
# SYNTH: las notas son los vehículos del vídeo --------------------
for n in 'ABCDEF':
    h=[];cam='A' if n=='A' else {'B':'C','C':'B','D':'F','E':'A','F':'G'}[n]
    for s,bar,p,t,b in S:
        ph=s%64;e=free[cam].get(ph)
        if n=='F' and ph%3:continue
        if not e:continue
        x,pk,dt=e;f=R*4*2**(SC[x]/12);h.append(t);pan=x/3.5-1
        if n=='A':P(pluck(f,.6,2.4*pk),t,.7+pk*.5,pan);P(pluck(f*2,.3,1,3.01,.12),t+ST*1.5,1,-pan)
        if n=='B':B('poly2_38',t,rate=2**(SC[x]/12),gain=.5,dur=.7,fout=.3,lpf=3800,pan=pan);B('poly3_38',t+ST*2,rate=2**(SC[x]/12-1),gain=.3,dur=.4,fout=.2,lpf=2600,pan=-pan)
        if n=='C':
            for k in range(5):P(pluck(f*[1,1.5,2,1.2,.75][k],.16,3.5,2.01,.3-.04*k),t+k*ST*.75,1,pan*(-1)**k)
        if n=='D':P(acid(f/2,ST*5,2600,.3),t,1,pan);B('strfive_38',t,rate=2**(SC[x]/12),gain=.3,dur=1.6,fin=.02,fout=.9,lpf=3600,pan=-pan)
        if n=='E':                                                        # acordes cortados
            for q,d in enumerate((0,7,10 if b%2 else 8)):B('poly4_38',t,rate=2**((SC[x]%12+d)/12),gain=.3,dur=ST*1.6,fout=.05,lpf=4200,pan=[-.7,0,.7][q]);B('poly4_38',t+ST*3,rate=2**((SC[x]%12+d)/12),gain=.15,dur=ST*.7,fout=.03,lpf=2600,pan=[.7,0,-.7][q])
        if n=='F':                                                        # granos de cuerda
            src=load('strm_38')
            for k in range(18):gl=int((.05+.05*(k%3))*SR);a=int((1+((ph*.37+k*.21)%8))*SR);w=src[a:a+int(gl*2.2)];rt=2**([0,7,12,15][k%4]/12);m=int(len(w)/rt);y=np.stack([np.interp(np.arange(m)*rt,np.arange(len(w)),w[:,c]) for c in(0,1)],1)*np.hanning(m)[:,None];P(y.astype(np.float32),t+k*ST*.37,.6*(1-k/20),np.sin(k*1.7)*.9)
    V['kick']+=wet(V['kick'],[.25,.2,.18,.4,.12,.4][ord(n)-65],HALL if n in'ADF' else IR);out('synth'+n,-23,h,9000)
# PAD / DRONE ---------------------------------------------------
def pd(i,semi,g,lpf,pan=0,off=0,t0=0,d=18.6):
    x=0
    while x<d:B(i,t0+x,rate=2**(semi/12),gain=g,lpf=lpf,dur=min(7.5,d-x+1),off=off+1,fin=1.6,fout=1.6,pan=pan);x+=4.5
pd('pad8five_38',-12,.5,900);pd('pad2sus_38',0,.3,2200,-.9);pd('pad2sus_38',.07,.3,2200,.9,.7);out('padA',-23,[0],6000)
pd('pad10sus_38',0,.4,3000,-.7);pd('pad4m_38',-12,.45,1000,.5);pd('strm_38',0,.3,2400,.8);out('padB',-23,[0],7000)
pd('trem_38',-12,.5,1600,-.6);pd('pad6five_38',0,.4,3400,.7);V['kick'][:]=flanger(V['kick'].copy(),rate=1/9,amt=.6);out('padC',-23,[0],7000)
pd('pad9m_38',-12,.5,1200,.4);pd('troll0' if 0 else 'pad7b2_38',0,.25,2000,-.8);pd('tex2',0,.25,1500,.8)
V['kick']+=wet(V['kick'],.6,HALL);out('padD',-22,[0],5000)
pd('strb2_38',0,.35,2600,-.6);pd('pad3b2_38',-12,.5,900,.5);pd('tex5',0,.18,1800,.9);out('padE',-23,[0],7000)
pd('pad0m_38',0,.45,4000,-.5);pd('pad0five_38',.06,.45,3600,.5)
e=np.zeros(len(V['kick']),np.float32);hh=[]
for s in range(int(len(e)/SR/ST)):
    if cyc(7,16,(s//32)%5,s) or s%13==0:a=int(s*ST*SR);m=int(ST*SR*(.9 if s%5 else 1.8));m=min(m,len(e)-a);e[a:a+m]=np.maximum(e[a:a+m],np.minimum(1,np.arange(m)/150)*np.minimum(1,(m-np.arange(m))/900));hh.append(s*ST)
V['kick']*=(.08+.92*e)[:,None];V['kick']+=wet(V['kick'],.25,HALL);out('padF',-22.5,hh,8000)
# FX --------------------------------------------------------------
for n in 'ABCDEF':
    h=[]
    for v in(0,9):
        def F(i,t,**k):B(i,v+t,**k);h.append(v+t)
        if n=='A':F('sub1',0,gain=.6,dur=4,fout=1.5);F('metal2',0,gain=.4,rate=.6,lpf=3500);F('grind1',4.5,gain=.35,lpf=4000);F('rsr0',9-2.668,gain=.7,lpf=6000)
        if n=='B':
            F('mt6',0,gain=.7,rate=.85,lpf=3500,dur=2.6,fout=1);F('mic3',4.5,gain=.5,dur=1.6,fout=.6,lpf=5000)
            for k in range(20):a=(k*.53)%11;g=load('tex12')[int(a*SR):int(a*SR)+int(.03*SR)]*np.hanning(int(.03*SR))[:,None];place(V['kick'],g.astype(np.float32),v+2.25+k*ST*1.5,gain=.5);h.append(v+2.25+k*ST*1.5)
        if n=='C':
            for k in range(9):F('metal'+str(k%6),k*ST*7,gain=.45,rate=2**((-12+(k*5)%12)/12),lpf=4000,pan=np.sin(k*2)*.9)
            F('fx7',6.75,gain=.4,lpf=6000)
        if n=='E':
            F('taiko0',0,gain=.7,lpf=3000,rate=.7);F('braam2_38',0,gain=.35,lpf=1800,dur=4,fout=1.5);F('rsr3',4.5,gain=.45,dur=4.4,fout=.05,lpf=5000)
            for k in range(7):F('timp'+str(k%3),2.25+.9*(1-.75**k),gain=.3*.85**k,rate=1.2,lpf=2500)
        if n=='F':
            for k in range(26):F('tex'+str(43+k%3),((k*7)%26)*ST*2.4,gain=.5,off=(k*.41)%10,dur=.05+.09*(k%4==0),fout=.01,rate=[1,.5,2,.75][k%4],lpf=6000,pan=np.sin(k*2.6)*.95)
            F('mt5',6.75,gain=.4,lpf=4000)
        if n=='D':F('gong0',0,gain=.6,rate=.7,lpf=2600,dur=6,fout=3);F('imp1',0,gain=.6,lpf=2200,dur=3,fout=1.5);F('mt3',4.5,gain=.4,lpf=3000);F('snrs1',6.75,gain=.2,rate=.5,lpf=3000)
    V['kick']+=wet(V['kick'],[.1,.12,.25,.35,.2,.1][ord(n)-65],HALL);out('fx'+n,-22.5,h,9000)
json.dump(H,open('pub/hits.json','w'))

def shot(n,g=.9):
    x=lp(V['kick'],9000);e=np.where(np.abs(x).max(1)>1e-4)[0][-1];x=x[:e];x=x/np.abs(x).max()*g;x[-4800:]*=np.linspace(1,0,4800)[:,None];sf.write('t.wav',x,SR);subprocess.run(['ffmpeg','-v','error','-y','-i','t.wav','-b:a','160k',f'pub/snd/{n}.mp3'],check=True);V['kick'][:]=0
P(bd(1.6,260,34,2.4),0,1.2);B('mt6',0,gain=.6,rate=.8,lpf=4000);B('imp1',0,gain=.5,lpf=2500,dur=5,fout=2)
for k,i in enumerate(('metal1','metal3','metal5','mt1','metal2')):B(i,.011*k,gain=.35,rate=2**((-14+4*k)/12),lpf=5000,pan=-.9+.45*k)
V['kick']+=wet(V['kick'],.4,HALL);shot('hit')
B('rsr0',0,gain=.8,lpf=7000)
for k in range(40):P(hat(.03,.05+.006*k,1+.02*k),2.668*(1-(1-k/40)**1.7),1,np.sin(k*.9)*.9)
shot('rise',.7)
