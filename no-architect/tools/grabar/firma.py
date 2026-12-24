# python3 firma.py carpeta primer_fotograma [acento]   -> los 165 fotogramas de la firma animada (5,5 s a 30 fps)
import asyncio,base64,sys
from playwright.async_api import async_playwright
out,n0,ac=sys.argv[1],int(sys.argv[2]),(sys.argv[3:]+['FF2BD6'])[0]
async def m():
    async with async_playwright() as p:
        b=await p.chromium.launch(); g=await b.new_page(); await g.goto(f'http://localhost:8123/no-architect/tools/grabar/firma.html?acento={ac}'); await g.evaluate("Promise.all([400,700].map(w=>document.fonts.load(w+' 40px \"JetBrains Mono\"')))")
        for f in range(165): open(f'{out}/{f+n0:04d}.jpg','wb').write(base64.b64decode((await g.evaluate(f'R({f})')).split(',')[1]))
        await b.close()
asyncio.run(m())
