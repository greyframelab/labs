# Abre la obra en Chromium con una lista fija de numeros publicos: la misma lista da siempre el mismo video y el mismo sonido.
import json,os,re
AQUI=os.path.dirname(os.path.abspath(__file__)); OBRA=os.path.normpath(os.path.join(AQUI,'..','..')); URL=os.environ.get('OBRA_URL','http://localhost:8123/no-architect/')
def motor(num):
    m=open(os.path.join(OBRA,'motor.js')).read(); q=[dict(round=num['ronda']+i,h=h) for i,h in enumerate(num['rand'])]
    for a,b in (("const COLA = [];","const COLA = "+json.dumps(q)+".map(q => ({ round: q.round, rand: hexb(q.h), live: true }));"),("BASE = Q.has('t') ? 0 : ",f"BASE = Q.has('t') ? {num['compas']} : ")):
        assert m.count(a)==1,a; m=m.replace(a,b)
    return m
async def abre(p,num,w,h,alto):
    b=await p.chromium.launch(args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']); g=await b.new_page(viewport=dict(width=w,height=h)); g.on('pageerror',lambda e:print('ERROR',e))
    await g.route('**/motor.js',lambda r:r.fulfill(body=motor(num),content_type='text/javascript')); await g.goto(f'{URL}?archivo&{os.environ.get("OBRA_Q","")}&alto={alto}&t=0.5'); await g.wait_for_function("document.title==='listo'",timeout=180000); return b,g
