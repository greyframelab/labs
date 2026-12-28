# VØID_LOOM · NOBODY · Reel 9:16: python3 reel.py audio | video | todo   (recreacion con el motor de la sala, fotograma a fotograma)
import sys,base64,subprocess,numpy as np,soundfile as sf;sys.path.insert(0,'/home/claude/wet')
from playwright.sync_api import sync_playwright
from fotos import abre
OUT='/home/claude/wet/out/';FPS=30;SR=48000
def audio():
    from voidlib import master,ir,verb
    from scipy import signal
    with sync_playwright() as pw:
        g=abre('reel&w=64&h=114&lado=64',pw);x=np.frombuffer(base64.b64decode(g.evaluate('audio(0,39.2)')),np.float32).reshape(-1,2).copy();p=g.evaluate('plan')
    n=int(p['dur']*SR);x=x[:n];t=np.arange(n)/SR;x*=np.interp(t,[p['fin'],p['fin']+.5,p['fin']+1.7,p['dur']],[1,.55,0,0])[:,None].astype(np.float32);x*=np.interp(t,[0,.02],[0,1])[:,None].astype(np.float32)
    # firma propia: una sola neurona. Un disparo golpea el cuenco mas grave y se queda cantando, partido en dos por un batido lento
    m=np.zeros((n,2));i=int((p['fin']+1.75)*SR);k=np.arange(n-i)/SR;rg=np.random.default_rng(3);c=rg.normal(0,1,len(k))*np.exp(-k/.0012)*.35
    for f,a,d,q in((51.91,.62,1.9,.0),(103.83,.46,1.6,-.35),(104.55,.40,1.7,.35),(155.6,.16,1.1,.5),(287.,.09,.7,-.6),(418.,.05,.5,.4)):
        y=a*np.sin(2*np.pi*f*k)*np.exp(-k/d)*np.minimum(1,k/.002);m[i:,0]+=y*np.sqrt((1-q)/2)*1.2;m[i:,1]+=y*np.sqrt((1+q)/2)*1.2
    m[i:]+=c[:,None];m=m+verb(m.astype(np.float32)*.4,ir(6.,1700,.02,9),.8)[:n];m*=np.interp(t,[p['dur']-.7,p['dur']-.02],[1,0])[:,None]
    y=master((x+m*.50).astype(np.float64),-14.,-1.2,lp=9500);sf.write(OUT+'reel.wav',y,SR,subtype='PCM_24');print({k:p[k] for k in('s1','v0','pide','resp','fin','dur')},len(y)/SR)
    for a,b in((0,6),(6,12.4),(12.4,21),(21,27.8),(29,31.1),(31.3,34),(34.8,35.7),(35.8,38)):z=y[int(a*SR):int(b*SR)];print(a,b,round(20*np.log10(np.sqrt((z**2).mean())+1e-9),1),round(np.abs(z).max(),2))
def video():
    with sync_playwright() as pw:
        g=abre('reel&w=1080&h=1920',pw);n=int(round(g.evaluate('plan.dur')*FPS));p=subprocess.Popen(f'ffmpeg -y -v error -f image2pipe -c:v mjpeg -r {FPS} -i - -i {OUT}reel.wav -vf scale=in_range=full:out_range=tv,format=yuv420p -c:v libx264 -preset medium -b:v 14M -maxrate 24M -bufsize 36M -c:a aac -b:a 320k -movflags +faststart -shortest {OUT}NOBODY_reel.mp4'.split(),stdin=subprocess.PIPE)
        for f in range(n):p.stdin.write(base64.b64decode(g.evaluate(f'foto({f/FPS},.97)').split(',')[1]))
        p.stdin.close();p.wait();print('ok',n)
if __name__=='__main__':
    if sys.argv[1]!='video':audio()
    if sys.argv[1]!='audio':video()
