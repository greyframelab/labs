# VØID_LOOM · WAS — sonido del Reel (30 s, mismas marcas que pelicula.html), cierre propio de la firma y pieza suelta para la sección AUDIO.
import sys;ST,OUT=sys.argv[1],sys.argv[2];sys.argv=["x",ST]   # python3 reel.py carpeta_de_stems salida
_O=OUT
from stems import *
OUT=_O
rd=lambda n:sf.read(f'{ST}/{n}.wav',dtype='float64')[0]
bed_,fue_,lle_=rd('bed'),rd('fue'),rd('llega')
def firma(): # un latido · 0,75 el «was» cae un semitono con el 808 · letras = clics · el latido no vuelve
    n=int(5.5*SR);x=bus(n);s=bus(n);place(x,heart(P*4,.5),.02);tt=T(4.2);f=P*4*2**(-(1/12)*np.clip((tt-.35)/.5,0,1));place(s,(np.sin(2*np.pi*np.cumsum(f)/SR)+.3*np.sin(4*np.pi*np.cumsum(f)/SR))*np.minimum(1,tt/.02)*np.exp(-tt/1.5)*np.minimum(1,(4.2-tt)/1)*.22,.75)
    place(x,k808(1.5,.85,-1),.75);place(s,lpf(acorde((-1,2,6),4.4,.03),1200),.8)
    for k in range(9):place(x,click(700+110*k,.10),1.5+k*.12,(k%3-1)*.5)
    y=x+s+verb(x*.4+s,IRL,.9,90);return y*np.minimum(1,(5.5-T(5.5))/1.2)[:,None]
D=30;n=int(D*SR);m=bus(n,np.float64);t=np.arange(n)/SR
place(m,fue_[int(1.0*SR):],0,0,1.0)                                   # el cambio cae en 2,2 s
m[:int(2.1*SR)]*=2.1
b=bed_[int(16.7*SR):int(16.7*SR)+int(13*SR)];g=np.interp(np.arange(len(b))/SR,[0,3.4,9.2,13],[0,.95,.95,.35])[:,None];place(m,b*g,11.2)
for k in range(3):
    h=rd(f'latido_{[0,2,3][k]}');place(m,h,13.4+k*1.6+.35,0,.9);e=rd(f'glitch_{k}');place(m,e,13.4+k*1.6,0,.55)
place(m,lle_[:int(8*SR)]*np.minimum(1,(8-T(8))/2.6)[:,None],18.7,0,1.0)
m*=np.interp(t,[0,24,24.6,30],[1,1,0,0])[:,None];place(m,firma(),24.5)
m=master(m,-14,-1.2,lp=9000);m*=np.interp(t,[0,.01,29.7,30],[0,1,1,0])[:,None];sf.write(f'{OUT}/was_reel.wav',m,SR,subtype='PCM_24');print(verify(m,[(0,2.1),(2.2,8),(13,18),(18.7,24),(24.5,30)]))
# pieza suelta: lecho 0–38 · «was» 38 · vuelve 52 · llega 66 · 84 fin
D=86;n=int(D*SR);t=np.arange(n)/SR;q=np.tile(bed_,(2,1))[:n]*np.interp(t,[0,4,35.5,37.6,49,60,65.5,67,75,80,86],[0,1,1,0,0,1,1,.35,.7,.6,0])[:,None];q=q.copy();place(q,fue_,37.8);place(q,lle_,65.6)
q=master(q,-14,-1.2,lp=9000);sf.write(f'{OUT}/w4-s-086.wav',q,SR,subtype='PCM_24');print(verify(q,[(0,37),(41,52),(66,80)])['LUFS'])
p=np.sqrt(np.mean(q[:len(q)//180*180].reshape(180,-1,2)**2,axis=(1,2)));p=np.round((p/p.max())**.7*40).astype(int);print(''.join(chr(48+v) for v in p),len(q)/SR)
