# fotogramas de prueba: python3 fotos.py salida.jpg "query" t1 t2 ...   (o carpeta/ para sueltos)
import sys,base64,http.server,threading,functools,os,time
from playwright.sync_api import sync_playwright
R=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..')
class Hd(http.server.SimpleHTTPRequestHandler):
    def log_message(s,*a):pass
def abre(q,pw):
    s=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Hd,directory=R));threading.Thread(target=s.serve_forever,daemon=True).start()
    b=pw.chromium.launch(args=['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']);g=b.new_page();g.on('console',lambda m:m.type in('error','warning') and 'GL Driver' not in m.text and print('·',m.text[:600]));g.on('pageerror',lambda e:print('!',str(e)[:900]));g.goto(f'http://127.0.0.1:{s.server_port}/pelicula.html?{q}');g.wait_for_function('window.listo',timeout=240000);return g
if __name__=='__main__':
    import numpy as np,cv2
    with sync_playwright() as pw:
        g=abre(sys.argv[2],pw);o=[]
        for t in sys.argv[3:]:
            a=time.time();d=g.evaluate(f'foto({t},.95)');im=cv2.imdecode(np.frombuffer(base64.b64decode(d.split(',')[1]),np.uint8),1);print(t,im.shape,round(time.time()-a,1),'s',flush=True)
            if sys.argv[1].endswith('/'):cv2.imwrite(f'{sys.argv[1]}{t}.jpg',im,[1,95])
            o.append(im)
        if not sys.argv[1].endswith('/'):
            c=2 if o[0].shape[1]>o[0].shape[0] else 6;w=960 if c==2 else 360;o=[cv2.resize(i,(w,i.shape[0]*w//i.shape[1]),interpolation=cv2.INTER_AREA) for i in o];o+=[o[0]*0]*(-len(o)%c);cv2.imwrite(sys.argv[1],np.vstack([np.hstack(o[i:i+c]) for i in range(0,len(o),c)]))
