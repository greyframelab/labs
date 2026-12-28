# fotogramas de la pieza: python3 fotos.py salida w h '{"id":[t,...]}'  (t puede ser "vivo","muere","primero","pico","fin")
import sys,json,base64,http.server,threading,os
from playwright.sync_api import sync_playwright
os.chdir(os.path.dirname(os.path.abspath(__file__))+'/..');out,W,H,pl=sys.argv[1],sys.argv[2],sys.argv[3],json.loads(sys.argv[4]);ex=json.loads(sys.argv[5]) if len(sys.argv)>5 else {}
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(s,*a):pass
sv=http.server.ThreadingHTTPServer(('127.0.0.1',0),Q);threading.Thread(target=sv.serve_forever,daemon=True).start()
with sync_playwright() as p:
    b=p.chromium.launch(args=['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']);g=b.new_page();g.on('pageerror',lambda e:print('ERR',str(e)[:600]));g.on('console',lambda m:print(m.type,m.text[:400]) if m.type=='error' else 0)
    g.goto(f'http://127.0.0.1:{sv.server_port}/pelicula.html?w={W}&h={H}');g.wait_for_function('window.listo',timeout=90000)
    for n,ts in pl.items():
        g.evaluate('n=>pon(n)',n);m=g.evaluate('marcas()')
        for t in ts:
            v={'vivo':m['muere']*.62,'muere':m['muere']+1.1,'primero':m['tp']+.35,'pico':(m['pico'][0]+m['pico'][1]*.8) if m['pico'] else m['ini']+4,'fin':m['fin']+3}.get(t,t);open(f'{out}/{n}-{t}.jpg','wb').write(base64.b64decode(g.evaluate('([t,o])=>cuadro(t,o)',[v,ex]).split(',')[1]))
