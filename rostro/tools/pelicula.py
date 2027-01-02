"""ROSTRO · película: renderiza la pasada entera por trozos (en GitHub Actions, uno por máquina) con tools/pelicula.html.
  python3 pelicula.py trozo K N salida.mp4     un trozo de N, en calidad máster
  python3 pelicula.py audio salida.wav         el sonido completo
Variables: CODE (pieza), W, H, SS (resolución interna), MAXF (solo los primeros fotogramas, para probar). Necesita playwright, Chrome y ffmpeg."""
import asyncio,base64,functools,http.server,json,os,subprocess,sys,threading,time
from pathlib import Path
from playwright.async_api import async_playwright
R=str(Path(__file__).resolve().parents[2]); E=os.environ.get; CODE,W,H,SS=E('CODE','GOLPE7'),E('W','1920'),E('H','1080'),E('SS','1.35')
class Srv(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*a): pass
Srv.extensions_map['.js']='text/javascript'
s=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Srv,directory=R)); threading.Thread(target=s.serve_forever,daemon=True).start(); U=f'http://127.0.0.1:{s.server_port}/rostro/tools/'
ARGS=['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']
def fallo(e): print('FALLO',e,flush=True); os._exit(1)   # mejor parar que entregar un trozo roto
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path=E('CHROME','/usr/bin/google-chrome'),args=ARGS); g=await b.new_page(); g.set_default_timeout(3600000)
        g.on('pageerror',fallo); g.on('console',lambda m:fallo(m.text[:800]) if m.type=='error' and 'favicon' not in m.text and '404' not in m.text else None); g.on('crash',lambda *_:fallo('la página se ha caído'))
        if sys.argv[1]=='audio':
            await g.goto(U+f'render-audio.html?code={CODE}&continuo=1'); await g.wait_for_function('window.result'); open(sys.argv[2],'wb').write(base64.b64decode(await g.evaluate('window.result.b64'))); print('audio',await g.evaluate('window.result.P.dur')); return
        k,n,out=int(sys.argv[2]),int(sys.argv[3]),sys.argv[4]
        await g.goto(U+f'pelicula.html?code={CODE}&continuo=1&w={W}&h={H}&fps=60&ss={SS}'); await g.wait_for_function('window.done')
        T=await g.evaluate(f'window.trozos({n})'); assert len(T)==n,len(T); a,z=T[k]; z=min(z,a+int(E('MAXF','999999'))); print('trozo',k,a,z,flush=True)
        t0=time.time(); await g.evaluate(f'window.empezar({a})'); print('preparado',round(time.time()-t0),'s',flush=True)
        ff=subprocess.Popen(['ffmpeg','-v','error','-y','-f','image2pipe','-c:v','png','-framerate','60','-i','-','-vf','scale=out_color_matrix=bt709:out_range=tv,format=yuv420p','-color_primaries','bt709','-color_trc','bt709','-colorspace','bt709','-c:v','libx264','-preset','medium','-crf','12','-profile:v','high','-g','60',out],stdin=subprocess.PIPE)
        for i in range(a,z):
            ff.stdin.write(base64.b64decode((await g.evaluate(f'window.frame({i})')).split(',')[1]))
            if (i-a)%30==0: print(i,round((time.time()-t0)/(i-a+1),1),'s/fotograma',flush=True)
        ff.stdin.close(); assert ff.wait()==0; json.dump([a,z],open(out+'.json','w')); await b.close()
asyncio.run(main())
