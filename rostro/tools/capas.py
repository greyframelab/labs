"""ROSTRO · graba el lecho de sonido en bucles: python3 capas.py <raíz del repo> [capa…]. Necesita playwright, Chrome y ffmpeg."""
import asyncio,base64,sys,os,subprocess,threading,functools,http.server,numpy as np
from playwright.async_api import async_playwright
R=sys.argv[1]; OUT=R+'/rostro/snd'; SR=48000; N=16*SR; X=4*SR
class H(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*a): pass
H.extensions_map['.js']='text/javascript'
s=http.server.ThreadingHTTPServer(('127.0.0.1',8961),functools.partial(H,directory=R)); threading.Thread(target=s.serve_forever,daemon=True).start()
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path=os.environ.get('CHROME','/usr/bin/google-chrome')); g=await b.new_page(); g.on('pageerror',lambda e:print('FALLO',e))
        await g.goto('http://127.0.0.1:8961/rostro/tools/hornear.html'); await g.wait_for_function('window.listo')
        for n in sys.argv[2:] or ['base0','base1','base2','dronA','dronB','dronC','retumbo','aliento','polvo']:
            x=np.frombuffer(base64.b64decode(await g.evaluate(f"capa('{n}')")),np.float32).reshape(-1,2)[int(9.5*SR):int(9.5*SR)+N+X].astype(float)   # ya con la reverb llena
            r=np.linspace(0,1,X)[:,None]*np.pi/2; y=x[:N].copy(); y[:X]=y[:X]*np.sin(r)+x[N:]*np.cos(r)
            y*={'dronA':.2,'dronB':.5,'dronC':.5,'polvo':3}.get(n,1)   # margen; sonido.js lo devuelve (NIVEL_C)
            z=np.vstack([y[-int(.1*SR):],y,y[:int(.3*SR)]]).astype(np.float32)
            subprocess.run(['ffmpeg','-v','error','-y','-f','f32le','-ar',str(SR),'-ac','2','-i','-','-b:a','160k',f'{OUT}/c_{n}.mp3'],input=z.tobytes(),check=True)
            print(f'{n:8} rms {20*np.log10(np.sqrt((y**2).mean())+1e-9):6.1f} dB pico {np.abs(y).max():.2f}',flush=True)
        await b.close()
asyncio.run(main())
