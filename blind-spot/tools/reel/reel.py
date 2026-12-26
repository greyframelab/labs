import sys,time,threading,http.server,functools,base64,os
from playwright.sync_api import sync_playwright
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(s,*a):pass
sv=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Q,directory='site'));threading.Thread(target=sv.serve_forever,daemon=True).start()
os.makedirs('fr',exist_ok=True);step=int(sys.argv[1])
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--autoplay-policy=no-user-gesture-required','--no-sandbox','--js-flags=--max-old-space-size=6000'])
    g=b.new_context(viewport={'width':540,'height':960},device_scale_factor=2).new_page();g.on('pageerror',lambda e:print('E',str(e)[:500],flush=True));g.set_default_timeout(0)
    g.goto(f'http://127.0.0.1:{sv.server_port}/');g.wait_for_function("!document.getElementById('go').disabled");g.click('#go');g.wait_for_function("document.getElementById('on').classList.contains('off')");time.sleep(2)
    g.add_style_tag(content='canvas{display:none!important}');r=g.evaluate(open('perf.js').read());open('a.pcm','wb').write(base64.b64decode(r.pop('b')));print(r,flush=True)
    g.evaluate(f"window.TT={r['T']}");g.evaluate("()=>{[...document.querySelectorAll('style')].pop().remove();window.CC=document.createElement('canvas');CC.width=1080;CC.height=1920;window.CX=CC.getContext('2d');const n0=SN[0].now;window.GR=(i,e)=>{const s=SN[i];s.now=n0+i/60;s.AT=TT+i/60;s.pos=(i/60)%9;BS.put(s);if(!e)return 0;CX.drawImage(document.getElementById('gl'),0,0,1080,1920);CX.drawImage(document.getElementById('ui'),0,0,1080,1920);return CC.toDataURL('image/jpeg',.94)}}")
    for _ in range(20):g.evaluate('GR(0,0)')
    t=time.time();n=r['frames']
    for i in range(0,n,step):
        d=g.evaluate(f'GR({i},1)');open(f'fr/{i:05d}.jpg','wb').write(base64.b64decode(d.split(',')[1]))
        if i%(step*50)==0:print(i,round(time.time()-t,1),flush=True)
    b.close();print('FIN',flush=True)
