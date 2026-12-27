# Ejecutar desde out-of-true/: python3 tools/trim.py
import threading,http.server,json,math
from playwright.sync_api import sync_playwright
class H(http.server.SimpleHTTPRequestHandler):
    def log_message(s,*a):pass
srv=http.server.ThreadingHTTPServer(('127.0.0.1',8126),H);threading.Thread(target=srv.serve_forever,daemon=True).start()
JS="""async()=>{const out={};const probe=new OfflineAudioContext(2,44100,44100);const bank=await loadBank(probe,'../sounds.json');
const jobs=[];for(const d of DEF)for(const s of new Set(BANK[d.id]))jobs.push([d.id,s]);
for(let q=0;q<jobs.length;q+=8)await Promise.all(jobs.slice(q,q+8).map(async([id,snd])=>{const sec=id=='drone'?8:4,c=new OfflineAudioContext(1,44100*sec,44100),e=new Engine(c,bank,1);const v=e.V[IX[id]];v.snd=snd;v.D={pad:2,fx:2,bass:6,synth:3}[id]||4;e.bpm=100;e.root=0;e.scale=SCALES[1];
 e.master.disconnect();const hp=c.createBiquadFilter();hp.type='highpass';hp.frequency.value=70;const sh=c.createBiquadFilter();sh.type='highshelf';sh.frequency.value=1700;sh.gain.value=4;e.master.connect(hp).connect(sh).connect(c.destination);
 if(id=='drone'){e.dg.gain.value=.85;e.dB.gain.value=1;e.startDrone(0)}else if(v.kit=[snd,snd,snd],snd.startsWith('brk'))for(let k=0;k<12;k++)e.voice(v,0,{g:1,k:k*3,n:k*3,sl:k*3,nx:20},.01+k*.3);else for(let r=0;r<(id=='synth'?4:1);r++)(v.kit=[snd,snd,snd],e.voice(v,r,{g:1,k:0,n:0,nx:{bass:10,synth:20,pad:60,fx:60}[id]||16},.01));
 const x=(await c.startRendering()).getChannelData(0);const w=id=='drone'?44100*2:id=='pad'||id=='fx'?17640:id=='bass'||id=='synth'?8820:3528;let m=0;for(let i=0;i<x.length-w;i+=w>>1){let s=0;for(let j=i;j<i+w;j++)s+=x[j]*x[j];m=Math.max(m,s/w)}out[id+':'+snd]=10*Math.log10(m+1e-12)}));return out}"""
with sync_playwright() as p:
    b=p.chromium.launch(executable_path=__import__('os').environ.get('CHROME','/usr/bin/google-chrome'));pg=b.new_page();pg.on('pageerror',lambda e:print('E',e));pg.goto('http://127.0.0.1:8126/tools/off.html');r=pg.evaluate(JS)
T={'kick':-11,'snare':-14.5,'hat':-25,'cut':-21,'metal':-21,'bass':-17,'synth':-20,'pad':-24,'drone':-26,'fx':-24}
out={}
from collections import defaultdict
g=defaultdict(list)
for k,v in r.items():
    i=k.split(':')[0];g[i].append(round(v));out[k]=round(max(.15,min(4,10**((T[i]-v)/20))),2)
print(dict(g));open('trim.js','w').write("/* level of each sound, measured through the real chain (trim.py) */\nObject.assign(TRIM, "+json.dumps(out)+");\n")
