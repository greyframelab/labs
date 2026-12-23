# Saca de audio3.py los sonidos sueltos: el directo los toca segun la partitura de cada compas.
import re,json
src=open('/home/claude/na/audio3.py').read(); src=src[:src.index("drv,crk,crw,low,hits,lux,brk,gl=")]; exec(src)
from bankplay import load
OUT='/home/claude/labs/no-architect/audio/'; K={}; S_=[]; pos=0
def add(g,x,**m):
    global pos
    x=np.asarray(x,np.float32); x=np.stack([x,x],1) if x.ndim==1 else x; K.setdefault(g,[]).append(dict(o=round(pos/SR,6),d=round(len(x)/SR,6),**m)); S_.append(x); S_.append(np.zeros((1920,2),np.float32)); pos+=len(x)+1920
HV=[.9,1.6,2.4,3.6,5.5]
for h in HV:
    for j in range(8):
        q=Az(f'kd{h}{j}'); n=int((.05+.035*h)*SR); T_=np.arange(n)/SR; f1=max(62,190-22*h)*q.c([.84,.94,1,1.12,1.26]); fr=f1*(1+1.6*np.exp(-T_/.009)); ph=2*np.pi*np.cumsum(fr)/SR
        z=np.sin(ph+q.c([1.2,2.4,4.2])*np.exp(-T_/.010)*np.sin(ph*q.c([1.41,1.73,2.31])))*np.exp(-T_/(.018+.016*h)); z+=.6*np.sin(2*np.pi*q.c([900,1150,1500])*T_+3*np.sin(2*np.pi*710*T_))*np.exp(-T_/.0035)
        add('drv',np.tanh(2.3*z)*np.minimum(1,T_/.0004)*np.minimum(1,(n-np.arange(n))/200)*.62,h=h)
sat=lambda x,a,b,k:(np.tanh(lp(hp(x,a),b)*k)/k).astype(np.float32)
for h in HV[2:]:
    for j in range(12): q=Az(f'kc{h}{j}'); add('crk',sat(q.c([B1,B4,B2]).cut(int(q.u()*16)*2,.10+.05*h,q.c([.5,.6,.749]))*1.2,70,5500,3),h=h)
for h in HV[:2]:
    for j in range(18): q=Az(f'km{h}{j}'); add('crm',sat(q.c([B2,B3,B5]).cut(int(q.u()*32),.04+.05*h,q.c([.749,.891,1,1.33]),q.u()<.3)*.85,70,5500,3),h=h)
for i in ('metal0','metal3','metal5','metal1','metal4','grind0','grind2','timp1'):
    for r in (.36,.55): z=zz() if 'zz' in dir() else np.zeros((N,2),np.float32); play(z,i,0,rate=r,gain=.42,lpf=1700,dur=.9,fout=.6); add('crw',z[:int(.92*SR)])
for h in (.35,.6):
    for f_ in (0,2,3,7,10,12): n=int((.009+.02*h)*SR); T_=np.arange(n)/SR; f=330*2**(f_/12); add('gl',np.sin(2*np.pi*f*T_+3.2*np.exp(-T_/.004)*np.sin(2*np.pi*f*1.41*T_))*np.exp(-T_/.006)*np.minimum(1,T_/.0007)*np.minimum(1,(n-np.arange(n))/60)*.42)
def k808(tail,f=36.7,v=1,gl=0):
    tt=np.arange(int(min(3,tail*4)*SR))/SR; fr=f*(1+2.2*np.exp(-tt/.026))*2**(gl/12*np.minimum(1,tt/1.2)); ph=2*np.pi*np.cumsum(fr)/SR
    x=(np.sin(ph)+.35*np.sin(2*ph)+.22*np.sin(3*ph)+.10*np.sin(5*ph))*np.exp(-tt/tail)*(1-np.exp(-tt/.0008)); x=np.tanh(1.7*x)*v; x[-400:]*=np.linspace(1,0,400); return x
for g,a in (('low0',(.22,36.7,.72,0)),('low1',(.5,36.7,.72,-2)),('low1',(.5,36.7,.72,0)),('low2',(1.5,36.7,.95,-5)),('low2',(1.3,36.7,.95,0)),('low2',(1.5,36.7,.95,-3))): add(g,k808(*a))
for i,r in (('imp3',.62),('imp1',.6),('imp6',.7)): z=np.zeros((N,2),np.float32); play(z,i,0,rate=r,gain=.95,lpf=1800,fout=1.5,dur=4.); add('imp',z[:int(4*SR)])
for i,s in enumerate([0,7,12,15,19,22,26]):
    L=int(3.4*SR); T_=np.arange(L)/SR; f=73.416*2**(s/12); en=np.clip(T_/.02,0,1)*np.exp(-T_/(1.2-.1*i))*np.minimum(1,(L-np.arange(L))/4800)
    add('lux',lp(np.stack([((np.sin(2*np.pi*f*T_+1.1*np.sin(2*np.pi*f*.5*T_))+.4*np.sin(2*np.pi*f*1.004*T_))*en/(1+i*.5)).astype(np.float32)]*2,1),1900)*.22)
for b in (B1,B2,B3,B4): x=(np.tanh(lp(hp(b.x,85),5200)*5)/5).astype(np.float32); add('brk',x,off=[round(o,5) for o in b.off],len=[round(l,5) for l in b.len],hit=b.hit)
def mk(d,da,p,s): I=ir(d,da,p,s); return I/np.sqrt((I**2).sum(0)).max()
add('irl',mk(6.2,1700,.03,5)); add('irs',mk(1.2,3200,.008,9))
x=np.concatenate(S_); pk=np.abs(x).max(); K['pico']=float(pk/.98); sf.write(OUT+'golpes.flac',x/K['pico'],SR,subtype='PCM_16'); print('golpes',round(len(x)/SR,1),'s pico',pk)
# aire: camas largas y graves, a 8 kHz (no hay nada por encima de 2 kHz)
A=[];pos=0; K['aire']={}
def aire(n,x,g=1):
    global pos
    x=lp(np.asarray(x,np.float32),2600)[::1]; y=signal.resample_poly(x,1,6,axis=0).astype(np.float32); K['aire'][n]=dict(o=round(pos/8000,6),d=round(len(y)/8000,6)); A.append(y*g); A.append(np.zeros((400,2),np.float32)); pos+=len(y)+400
aire('dr',dr); aire('d1',D1); aire('d2',lp(D2*.5+D3*.6,1900))
from glob import glob
import os
for p,f in (('pad4m_38',520),('pad7b2_38',900),('pad1m_38',1000),('pad10sus_38',800)):
    z=lp(load(p).copy(),f); z=nrm(z[:int(14*SR)],.5)*.72; aire(p.split('_')[0],z)
y=np.concatenate(A); m=float(np.abs(y).max()/.98); K['picoAire']=m; sf.write(OUT+'aire.flac',y/m,8000,subtype='PCM_16'); print('aire',round(len(y)/8000,1),'s'); json.dump(K,open(OUT+'kit.json','w'),separators=(',',':'))
