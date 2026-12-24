# python3 sonido.py numeros.json salida.wav   -> el sonido de esos compases, sin tarjeta de audio
import asyncio,base64,json,sys,numpy as np,soundfile as sf
from playwright.async_api import async_playwright
from comun import abre
JS='''async NB=>{const f=(u,t)=>fetch(u).then(r=>r[t]());const [kit,golpes,aire]=await Promise.all([f('audio/kit.json','json'),f('audio/golpes.flac','arrayBuffer'),f('audio/aire.flac','arrayBuffer')]);const c=new OfflineAudioContext(2,48000*(NB*3+2),48000);const s=await crearSonido(c,{kit,golpes,aire,Az:NA.Az,hacia:NA.hacia});const P=[];for(let n=0;n<NB;n++){const C=NA.CP(n);s.compas(C,.4+3*n);P.push({r:C.r,modo:C.modo+' '+C.verbo,k0:C.k0,H:C.H,CUT:C.CUT.map(x=>[x[0],x[1]]),W:C.W,D:C.D,fin:C.fin})}await new Promise(r=>setTimeout(r,500));const t=performance.now();const o=await c.startRendering();const a=new Int16Array(o.length*2);for(let q=0;q<2;q++){const x=o.getChannelData(q);for(let i=0;i<x.length;i++)a[i*2+q]=Math.max(-1,Math.min(1,x[i]))*32767}let z='';const u=new Uint8Array(a.buffer);for(let i=0;i<u.length;i+=32768)z+=String.fromCharCode(...u.subarray(i,i+32768));return {P,ms:performance.now()-t,a:btoa(z)}}'''
async def m(fn,out):
    num=json.load(open(fn))
    async with async_playwright() as p:
        b,g=await abre(p,num,300,420,100); r=await g.evaluate(JS,len(num['rand'])); await b.close()
    x=np.frombuffer(base64.b64decode(r['a']),np.int16).reshape(-1,2)/32768; sf.write(out,x[int(.403*48000):],48000,subtype='PCM_24')   # .4 s de margen + 3 ms del limitador
    for n,C in enumerate(r['P']): print(n,'papel',C['r'],C['modo'],len(C['H']),'golpes',''.join(c[1] for c in C['CUT']))
asyncio.run(m(*sys.argv[1:3]))
