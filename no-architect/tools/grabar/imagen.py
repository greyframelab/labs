# python3 imagen.py numeros.json carpeta [ancho alto alto_cuadro fps parte partes]   -> fotogramas JPG
# Para ir mas rapido, lanzar a la vez parte 0 y parte 1 de 2.
import asyncio,base64,json,os,sys
from playwright.async_api import async_playwright
from comun import abre
fn,out=sys.argv[1:3]; W,H,A,FPS,K,N=(list(map(int,sys.argv[3:]))+[1080,1920,1200,30,0,1][len(sys.argv)-3:])
async def m():
    num=json.load(open(fn)); NF=len(num['rand'])*3*FPS; os.makedirs(out,exist_ok=True)
    async with async_playwright() as p:
        b,g=await abre(p,num,W,H,A); n0,n1=K*NF//N,(K+1)*NF//N
        # se revisan antes todos los planos, como hace la obra en directo
        await g.evaluate(f"for(let n=0;n<{len(num['rand'])};n++)NA.revisa(n)")
        for f in range(max(0,n0-2),n1):   # dos de mas: el color llega con retraso
            d=await g.evaluate(f"NA.frame({(f+.5)/FPS});document.getElementById('c').toDataURL('image/jpeg',.95)")
            if f>=n0: open(f'{out}/{f:04d}.jpg','wb').write(base64.b64decode(d.split(',')[1]))
        await b.close()
asyncio.run(m())
