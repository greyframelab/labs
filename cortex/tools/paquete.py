"""Une archivos en paquetes: [uint32 largo cabecera][JSON nombre:[inicio,largo]][datos]"""
import os,json,struct
def une(out,L):
    I={};o=0;D=[]
    for n,p in L:b=open(p,'rb').read();I[n]=[o,len(b)];o+=len(b);D.append(b)
    h=json.dumps(I,separators=(',',':')).encode();h+=b' '*(-(len(h)+4)%8);open(out,'wb').write(struct.pack('<I',len(h))+h+b''.join(D))
if __name__=='__main__':
    B='/home/claude/c2/';ini=lambda f:f[0]=='n' or f in('hit.mp3','rise.mp3','on.mp3','off.mp3','dream.mp3') or f[1:]=='4.mp3'
    F=sorted(os.listdir(B+'fuente/snd'));une(B+'app/snd/1.bin',[(f[:-4],B+'fuente/snd/'+f) for f in F if ini(f)]);une(B+'app/snd/2.bin',[(f[:-4],B+'fuente/snd/'+f) for f in F if not ini(f)])
    for k in os.listdir(B+'fuente/luz'):une(B+f'app/luz/{k}.bin',[(f,B+f'fuente/luz/{k}/{f}') for f in sorted(os.listdir(B+f'fuente/luz/{k}'))])
    print(os.popen(f'ls -la {B}app/snd {B}app/luz | awk \'{{print $5,$9}}\'').read())
    