# Saca los sonidos del banco de DAEMON (daemon/bank) y los empaqueta en sounds.json. Desde out-of-true/: python3 tools/prep.py
import json,subprocess,os,re,base64,tempfile
B='../daemon/bank/';S={s['id']:s for s in json.load(open(B+'bank.json'))['sounds']}
BANK=re.search(r"const BANK = \{(.*?)\n\};",open('engine.js').read(),re.S)[1]
MX=dict(bass=4,synth=4,fx=5,hit=5,ir=3.5,metal=1.2)
out={};T=tempfile.mkdtemp()
for role,ids in re.findall(r"(\w+): \[(.*?)\]",BANK,re.S):
    for i in re.findall(r"'([^']+)'",ids):
        if i.startswith('MOD_') or i in out:continue
        d=min(S[i]['dur'],MX.get(role,12));st=role in('drone','pad','ir','fx','hit');f=.15 if d>1 else .01;p=f'{T}/{i}.mp3'
        subprocess.run(['ffmpeg','-y','-v','error','-i',B+S[i]['file'],'-t',str(d),'-af',f'afade=t=out:st={max(0,d-f):.3f}:d={f:.2f}','-ac','2' if st else '1','-ar','48000','-b:a','112k' if st else '80k',p],check=True,stdin=subprocess.DEVNULL)
        out[i]=base64.b64encode(open(p,'rb').read()).decode()
json.dump(out,open('sounds.json','w'),separators=(',\n',':'));print(len(out),'sonidos')
