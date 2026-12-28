import json,os
from paquete import une
B='/home/claude/c2/';SN=B+'fuente/snd3/';M={k:json.load(open(B+f'fuente/banco_{k}.json')) for k in 'ABCD'};json.dump(M,open(B+'app3/banco3.json','w'),separators=(',',':'))
une(B+'app3/snd/0.bin',[(n,B+f'fuente/snd/{n}.mp3') for n in('hit','rise','on','off','dream')])
F=sorted(os.listdir(SN))
for k in 'ABCD':
    a=[f for f in F if f[0]==k];p=[f for f in a if f[1]=='n' or f[2:-4] in('4','8','12')];q=[f for f in a if f not in p];une(B+f'app3/snd/{k}1.bin',[(f[:-4],SN+f) for f in p]);une(B+f'app3/snd/{k}2.bin',[(f[:-4],SN+f) for f in q]);print(k,len(p),len(q),os.path.getsize(B+f'app3/snd/{k}1.bin')>>10,os.path.getsize(B+f'app3/snd/{k}2.bin')>>10)
