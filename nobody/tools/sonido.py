# rinde el sonido en directo a un wav: python3 sonido.py salida.wav "query" a b
import sys,base64,numpy as np,soundfile as sf
from playwright.sync_api import sync_playwright
from fotos import abre
with sync_playwright() as pw:
    g=abre(sys.argv[2]+'&w=64&h=36&lado=64',pw);x=np.frombuffer(base64.b64decode(g.evaluate(f'audio({sys.argv[3]},{sys.argv[4]})')),np.float32).reshape(-1,2);p=g.evaluate('({s1:plan.s1,v0:plan.v0,v1:plan.v1,pide:plan.pide,resp:plan.resp,fin:plan.fin,dur:plan.dur})')
sf.write(sys.argv[1],x,48000,subtype='PCM_24');print({k:round(v,1) for k,v in p.items()})
def f(a,b):
    y=x[int(max(a,0)*48000):int(b*48000)];S=np.abs(np.fft.rfft(y.mean(1)*np.hanning(len(y))))**2;q=np.fft.rfftfreq(len(y),1/48000);e=lambda l,h:round(10*np.log10(S[(q>=l)&(q<h)].sum()+1e-9)-10*np.log10(S.sum()+1e-9),1)
    return round(20*np.log10(np.sqrt((y**2).mean())+1e-9),1),round(float(np.abs(y).max()),2),'<60',e(20,60),'60-250',e(60,250),'250-2k',e(250,2000),'2k+',e(2000,16000)
for n,a,b in(('calma',2,p['s1']-5),('tormenta',p['s1'],p['v0']),('muro',p['v0'],p['v1']),('silencio',p['pide']+.3,p['resp']-.05),('responde',p['resp'],p['fin']),('negro',p['fin']+1,p['dur'])):print(n,f(a,b))
