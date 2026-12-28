# un ciclo completo de la sala en video: python3 ciclo.py n salida.mp4
import sys,base64,subprocess,numpy as np,soundfile as sf;sys.path.insert(0,'/home/claude/wet')
from playwright.sync_api import sync_playwright
from fotos import abre
FPS=24
with sync_playwright() as pw:
    g=abre(f'w=64&h=36&lado=64&n={sys.argv[1]}',pw);d=g.evaluate('plan.dur');x=np.frombuffer(base64.b64decode(g.evaluate(f'audio(0,{d})')),np.float32).reshape(-1,2);g.close()
    from voidlib import master
    t=np.arange(len(x))/48000;y=master((x*np.interp(t,[0,1,d-1.2,d],[0,1,1,0])[:,None]).astype(np.float64),-15.,-1.2,lp=9500);sf.write('/tmp/ciclo.wav',y,48000)
    g=abre(f'w=1920&h=1080&n={sys.argv[1]}',pw);p=subprocess.Popen(f'ffmpeg -y -v error -f image2pipe -c:v mjpeg -r {FPS} -i - -i /tmp/ciclo.wav -vf scale=in_range=full:out_range=tv,format=yuv420p -c:v libx264 -preset medium -b:v 12M -maxrate 22M -bufsize 34M -c:a aac -b:a 320k -movflags +faststart -shortest {sys.argv[2]}'.split(),stdin=subprocess.PIPE)
    for f in range(int(d*FPS)):p.stdin.write(base64.b64decode(g.evaluate(f'foto({f/FPS},.96)').split(',')[1]))
    p.stdin.close();p.wait();print('ok',d)
