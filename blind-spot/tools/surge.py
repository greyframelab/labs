"""Surge XT (GPL-3) por VST3: carga un preset de fábrica y toca notas."""
import pedalboard,struct,re,glob,os
from mido import Message
R=os.environ.get('SURGE','dl');AB='.ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+';SR=48000
PL=None
def b64(d):
    v=int.from_bytes(d,'little');n=(len(d)*8+5)//6;o=[]
    b=bytearray(d)+b'\0\0'
    for i in range(n):
        p=i*6;w=b[p>>3]|(b[(p>>3)+1]<<8);o.append(AB[(w>>(p&7))&63])
    return f'{len(d)}.'+''.join(o)
IDX={}
for f in glob.glob(R+'/share/surge-xt/patches_*/**/*.fxp',recursive=True):IDX.setdefault('/'.join(f.split('patches_')[1].split('/')[1:])[:-4],f)
def load(name):
    global PL
    if PL is None:PL=pedalboard.load_plugin(glob.glob(R+'/lib/vst3/*XT.vst3')[0]);load.base=PL.raw_state
    d=open(IDX[name],'rb').read();c=d[60:];x=load.base[8:].rstrip(b'\0').decode()
    x=re.sub(r'<IComponent>[^<]*</IComponent>','<IComponent>'+b64(c)+'</IComponent>',x).encode()
    PL.raw_state=b'VC2!'+struct.pack('<I',len(x))+x+b'\0'
    PL.process([],.3,SR,reset=True);return PL
def play(notes,dur,reset=True):
    """notes=[(t,midi,dur,vel)]"""
    m=[]
    for t,n,d,v in notes:m+=[(t+.0,1,n,v),(t+d,0,n,0)]
    m.sort(key=lambda a:(a[0],a[1]))
    return PL.process([Message('note_on' if k else 'note_off',note=n,velocity=v,time=t) for t,k,n,v in m],dur,SR,num_channels=2,reset=reset).T
