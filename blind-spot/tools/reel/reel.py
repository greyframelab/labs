import sys,time,threading,http.server,functools,base64,os
from playwright.sync_api import sync_playwright
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(s,*a):pass
sv=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Q,directory='site'));threading.Thread(target=sv.serve_forever,daemon=True).start()
os.makedirs('fr',exist_ok=True);step=int(sys.argv[1])
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--autoplay-policy=no-user-gesture-required','--no-sandbox','--js-flags=--max-old-space-size=6000'])
    g=b.new_context(viewport={'width':540,'height':960},device_scale_factor=float(sys.argv[2])).new_page();g.on('console',lambda m:print('C',m.text[:200],flush=True) if m.type=='error' and 'WebSocket' not in m.text and 'load' not in m.text else 0);g.on('pageerror',lambda e:print('E',str(e)[:500],flush=True));g.set_default_timeout(0)
    g.goto(f'http://127.0.0.1:{sv.server_port}/');g.wait_for_function("!document.getElementById('go').disabled");g.click('#go');g.wait_for_function("document.getElementById('on').classList.contains('off')");g.wait_for_function('Object.keys(BS.enc).length>=126')
    g.add_style_tag(content='canvas{display:none!important}');g.evaluate(f'window.AO={int(step==0)}');r=g.evaluate(open('perf.js').read());open('a.pcm','wb').write(base64.b64decode(r.pop('b')));print(r,flush=True)
    if step and os.path.exists('old/a_v5.pcm'):                          # la toma tiene que ser la del audio aprobado
        import numpy as np;from scipy import signal
        e=lambda f:np.sqrt(np.convolve(signal.sosfilt(signal.butter(3,120,fs=44100,output='sos'),np.fromfile(f,np.int16).reshape(-1,2).mean(1)[:1080450])**2,np.ones(441)/441,'same'))[::441]
        A,B=e('a.pcm'),e('old/a_v5.pcm');c=[float(np.corrcoef(A[k*225:(k+1)*225],B[k*225:(k+1)*225])[0,1]) for k in(0,1,2,3,4,5,6,7,9,10)];print('coincide',[round(q,2) for q in c],flush=True)
        if min(c)<.93:print('TOMA MALA',flush=True);os._exit(3)
    if step==0:os._exit(0)
    g.evaluate(f"window.TT={r['T']}");g.evaluate("()=>{[...document.querySelectorAll('style')].pop().remove();window.CC=document.createElement('canvas');CC.width=1080;CC.height=1920;window.CX=CC.getContext('2d');const n0=SN[0].now;const KF=[[0,1.16,.5,.47,1,.5,.5],[1,1.7,.27,.84,1.55,.3,.8],[2,1.75,.75,.19,1.55,.7,.24],[3,1.06,.5,.5,1,.5,.5],[4,1.5,.5,.4,1.7,.5,.42],[5,1,.5,.5,1.12,.5,.5],[6,1.8,.74,.18,1.95,.75,.17],[6.375,1.6,.5,.42,1.75,.5,.43],[6.75,1.75,.26,.72,1.9,.26,.75],[7,2.1,.25,.17,2.2,.25,.17],[7.25,2.1,.75,.17,2.2,.75,.17],[7.4375,1.9,.5,.4,2,.5,.4],[7.625,1.35,.5,.52,1.9,.5,.53],[7.8125,1,.5,.5,1.0001,.5,.5],[8,2,.76,.9,1.8,.74,.88],[8.5,1.3,.5,.72,1.08,.5,.6],[9,1.14,.5,.5,1,.5,.5],[10,1.35,.5,.42,1.5,.5,.44],[10.75,1.9,.5,.5,2.2,.5,.52]];window.CAM=i=>{const u=i/60/2.25;let k=0;while(k<KF.length-1&&u>=KF[k+1][0]-1e-6)k++;const a=KF[k],n=k<KF.length-1?KF[k+1][0]:11;let t=Math.min(1,(u-a[0])/(n-a[0]));t=a[0]===0||a[0]===9?1-Math.pow(1-t,4):t*t*(3-2*t)*.6+t*.4;const z=a[1]+(a[4]-a[1])*t,h=.5/z,c=(x)=>Math.min(1-h,Math.max(h,x));return[z,c(a[2]+(a[5]-a[2])*t),c(a[3]+(a[6]-a[3])*t)]};const ST=[[6.4375,6.5,3],[7.25,7.375,3],[7.625,7.8125,4],[10.75,11,5]],W=i=>{const u=i/135;for(const[a,b,n]of ST)if(u>=a-1e-6&&u<b-1e-6){const f=Math.ceil(a*135-1e-6);return f+(i-f)%n}return i};window.DM=i=>{const u=i/135;return u<7.8125||u>=8.4?0:u<8?.9*Math.min(1,(u-7.8125)*135/2):.9*Math.pow(1-(u-8)/.4,2)};window.GR=(i,e)=>{const j=W(i),s=SN[j];window.SL=j>=1215?['H','H']:['G','G'];s.now=n0+j/60;s.AT=TT+j/60;s.pos=(j/60)%9;BS.put(s);if(!e)return 0;const[z,cx,cy]=CAM(i);CX.imageSmoothingQuality='high';for(const q of['gl','ui']){const e=document.getElementById(q),w=e.width/z,h=e.height/z;CX.drawImage(e,cx*e.width-w/2,cy*e.height-h/2,w,h,0,0,1080,1920)}const dm=DM(i);if(dm>0){CX.globalAlpha=dm;CX.fillStyle='#030303';CX.fillRect(0,0,1080,1920);CX.globalAlpha=1}return CC.toDataURL('image/jpeg',.94)}}")
    for _ in range(20):g.evaluate('GR(0,0)')
    t=time.time();n=r['frames']
    for i in (range(0,n,step) if step<900 else [int(x*135) for x in(.1,1.5,2.5,4.7,6.2,6.6,6.9,7.1,7.3,7.5,7.75,7.9,8.12,8.4,8.8,9.05,10.5,10.95)]):
        d=g.evaluate(f'GR({i},1)');open(f'fr/{i:05d}.jpg','wb').write(base64.b64decode(d.split(',')[1]))
        if i%(step*50)==0:print(i,round(time.time()-t,1),flush=True)
    b.close();print('FIN',flush=True)
