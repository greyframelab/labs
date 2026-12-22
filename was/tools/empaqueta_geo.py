# Une las diez figuras exportadas (<i>.json + <i>.bin, ver tools/figuras/) en geo/gente.bin: [uint32 largo][json][datos]
import json,struct,sys
src,dst=sys.argv[1],sys.argv[2];M=[];B=b''
for i in range(10):
    m=json.load(open(f'{src}/{i}.json'));b=open(f'{src}/{i}.bin','rb').read();b+=b'\0'*(-len(b)%4);m['off']=len(B);M.append({k:(round(v,4) if isinstance(v,float) else v) for k,v in m.items()});B+=b
j=json.dumps(M,separators=(',',':')).encode();j+=b' '*(-len(j)%4);open(dst,'wb').write(struct.pack('<I',len(j))+j+B);print(len(B))
