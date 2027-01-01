"""Genera index.html, es/index.html, radio.js, manifest y sitemap de MITSAKE RADIO.
BASE=https://dominio/ GC=codigo-de-goatcounter python3 mk.py"""
import re,json,os,sys
d=os.path.dirname(os.path.abspath(__file__))+'/';src=open(d+'base.html').read();BASE=os.environ.get('BASE','https://greyframelab.github.io/labs/mitsake-radio/')
js=open(d+'base.js').read()
def R(s,a,b):
    assert s.count(a)==1,(s.count(a),a[:80]);return s.replace(a,b)
js=R(js,"ES = /^es/i.test(navigator.language || '')","ES = document.documentElement.lang === 'es'")
js=R(js,"const HR","const HR") if "const HR" in js else js
js=R(js,"if (cur !== e) { cur = e; sec = -1;","if (cur !== e) { if (m.at === 0 && e.id % 100 % 3 === 0) { send({ shots: [IDENT(e.song)] }); send({ hit: 0, gain: .8 }); } cur = e; sec = -1;")
js=R(js,"if (e.cut && b.i === e.n - 1) b.fade = true;","if (e.cut && b.i === e.n - 1) b.fade = true; const gap = b.i === e.n - 1 ? Math.round((next(e).t - e.end) * CORE.SR) : 0; if (gap > 0) { b.stems = b.stems.map(x => { const y = new Float32Array(x.length + gap); y.set(x); return y; }); b.len += gap; } /* wait for the hour, so nobody runs ahead */")
js=R(js,"/* ---------- what you read ---------- */","""/* ---------- counting, without cookies or anything about who listens: visits, plays and how long they stay. Off until there is a code in the page ---------- */
const CODE = (document.querySelector('meta[name=goatcounter]') || {}).content, count = (path, title) => { if (CODE && window.goatcounter && goatcounter.count) goatcounter.count({ path, title, event: true }); };
if (CODE) { const s = document.createElement('script'); s.async = true; s.dataset.goatcounter = `https://${CODE}.goatcounter.com/count`; s.src = 'https://gc.zgo.at/count.js'; document.head.append(s); }
let mins = 0, t0 = 0; setInterval(() => { const n = Date.now(); if (on && cur && t0) { const a = Math.floor(mins), b = Math.floor(mins += Math.min(2, (n - t0) / 6e4)); for (const m of [1, 5, 15, 30, 60, 120]) if (a < m && b >= m) count(`radio-${m}-min`, `Listened ${m} min`); } t0 = n; }, 15e3);
/* ---------- what you read ---------- */""")
js=R(js,"async function play() { on = true; paint();","async function play() { on = true; paint(); count('radio-play', 'Play');")
js=R(js,"$('bl').onclick =","""$('sh').textContent = T('COMPARTIR', 'SHARE'); $('sh').onclick = async () => { count('radio-share', 'Share'); const u = (document.querySelector('link[rel=canonical]') || location).href; try { if (navigator.share) return await navigator.share({ title: 'MITSAKE RADIO', url: u }); await navigator.clipboard.writeText(u); $('sh').textContent = T('COPIADO', 'COPIED'); } catch (e) { if (e.name !== 'AbortError') $('sh').textContent = u.replace(/^https?:\\/\\//, ''); return; } setTimeout(() => { $('sh').textContent = T('COMPARTIR', 'SHARE'); }, 2200); };
$('dn').onclick = () => $('about').scrollIntoView({ behavior: CALM ? 'auto' : 'smooth' });
$('bl').onclick =""")
js=R(js,"let neg = null, dk = 0;","const CALM = matchMedia('(prefers-reduced-motion:reduce)').matches; let neg = null, dk = 0;")
js=R(js,"VIEW.hit(b.o[hitI++], w ? w.sec.energy : .5);","{ const h = b.o[hitI++]; if (!CALM) VIEW.hit(h, w ? w.sec.energy : .5); }")
js=R(js,"op: on && at >= 0 ? S.op : -1","op: on && at >= 0 && !CALM ? S.op : -1")
js=R(js,"window.DOCK = $('dock').offsetHeight / innerHeight;","window.DOCK = 0;")
js=R(js,"if (e.key === ' ' && e.target === document.body)","if (e.key === ' ' && e.target === document.body && scrollY < 80)")
js=R(js,"const r = VIEW.frame(n / 1000,","if (scrollY > innerHeight) return; const r = VIEW.frame(n / 1000,")
open(d+'../radio.js','w').write(open(d+'ident.js').read()+js.replace("'use strict';\n","",1))
css=re.search(r'<style>(.*?)</style>',src,re.S).group(1)
css=css.replace("html,body{margin:0;height:100%;overflow:hidden;background:#0a0a0a}","html,body{margin:0;background:#0a0a0a}").replace("#app{position:fixed;inset:0;","#app{position:relative;height:calc(100svh - 46px);min-height:440px;").replace("#cv{position:fixed;inset:0;","#cv{position:absolute;inset:0;").replace("#st{flex:1;min-height:0}","#st{flex:1;min-height:0;position:relative;overflow:hidden}")
css+="""
.btn{display:flex;gap:6px;flex:none}#dn{display:block;width:100%;height:46px;background:var(--ink);color:var(--bg);font-weight:600;text-align:left;padding:0 14px}
main{background:#ece9e1;color:#0b0b0b;padding:44px 18px 56px}main>*{max-width:680px;margin-left:auto;margin-right:auto}main h2{line-height:1;font-size:clamp(34px,8vw,54px);margin-top:44px;margin-bottom:12px}main h2:first-child{margin-top:0}main p{font-size:15px;line-height:1.65;margin-top:0;margin-bottom:14px}main a{color:inherit;text-underline-offset:3px}main dl{margin-top:0;margin-bottom:0}main dt{font-weight:600;font-size:15px;border-top:1px solid rgba(11,11,11,.25);padding-top:14px}main dd{margin:4px 0 16px;font-size:15px;line-height:1.65}
#in{grid-template-columns:92px 1fr 48px}#bar,#ft{grid-column:1/4}.hb{width:48px;height:48px;display:grid;place-items:center;flex:none}.hb path{fill:none;stroke:currentColor;stroke-width:2}.hb[aria-pressed=true] path{fill:var(--red);stroke:var(--red)}
#li li{grid-template-columns:64px 1fr auto 48px;align-items:center;padding:4px 0}.tb{display:flex;gap:8px}.sh .tb button[aria-pressed=true]{background:var(--ink);color:var(--bg)}#no{max-width:44ch;margin:26px 0 0;font-size:15px}#no[hidden],#cp[hidden]{display:none}#cp{height:52px;margin-top:12px;background:var(--ink);color:var(--bg);font-weight:600;max-width:760px;width:100%}@media(max-width:380px){.sh button{padding:0 9px}}@media(max-height:520px){#in{grid-template-columns:64px 1fr 48px}}
footer{background:#0a0a0a;color:#eeebe4;padding:22px 18px calc(26px + env(safe-area-inset-bottom));display:flex;flex-wrap:wrap;align-items:center;gap:4px 24px}footer a{color:inherit;padding:10px 0}a:focus-visible{outline:2px solid #e5101c;outline-offset:2px}"""
TX=dict(
en=dict(t='MITSAKE RADIO · Errorcore and glitch radio, 24 hours a day',d='Online radio of errorcore, glitch and IDM. Every song is written while it plays, and everyone hears the same one at the same second. Free, no sign-up.',
 dn='What is MITSAKE RADIO?',other=('es/','Español','es'),
 body='''<h2>A radio that writes its own music</h2>
<p>MITSAKE RADIO is an online station of errorcore, glitch and IDM. It plays day and night, and it has no archive: about twenty-four new songs are written every hour, heard once and gone.</p>
<p>There is no server sending you the sound. The clock decides which song is on, and your browser composes and plays it. Everyone who is listening gets the same song at the same second, wherever they are.</p>
<h2>What is errorcore?</h2>
<p>Errorcore is music where the digital error is the instrument. The disc skips, the file freezes, the tape stops, the beat is read backwards. It comes from glitch, IDM and breakcore, and it keeps what those have in common: detailed rhythm, deep bass and sound pushed until it breaks.</p>
<p>Here the errors add no noise of their own. They are the same song, read from the wrong place.</p>
<h2>Who makes it</h2>
<p>MITSAKE is a record label devoted to beautiful mistakes. Its first artist is <a href="https://greyframelab.github.io/labs/void-loom/">VØID_LOOM</a>, who made <a href="https://greyframelab.github.io/labs/unhandled/">UNHANDLED</a>, the instrument that writes what you hear. You can play it too.</p>
<h2>Questions</h2>
<dl><dt>Is it free?</dt><dd>Yes. There are no adverts and nothing to sign up for.</dd>
<dt>The sound cuts out. Is that normal?</dt><dd>Short cuts, repeats and stops are part of the music. If it stays silent for more than five seconds, press stop and play again.</dd>
<dt>Is the music made by AI?</dt><dd>The songs are written by a program with its own rules for rhythm, harmony and form. It has not been trained on other people's music, and it was programmed with the help of an AI. The sounds are synthesised, plus notes and drum hits recorded from Surge XT, the VSCO 2 CE orchestra and free Freesound recordings.</dd>
<dt>Can I hear a song again?</dt><dd>PROGRAMME shows what has played and what comes next. The ones worth keeping will be released on MITSAKE.</dd>
<dt>Does the picture flash?</dt><dd>Yes, it contains flashes of light. If your device is set to reduce motion, they are turned off.</dd></dl>'''),
es=dict(t='MITSAKE RADIO · Radio online de errorcore, glitch e IDM, 24 horas',d='Radio online de errorcore, glitch e IDM. Cada canción se escribe mientras suena y todo el mundo oye la misma en el mismo segundo. Gratis y sin registro.',
 dn='¿Qué es MITSAKE RADIO?',other=('','English','en'),
 body='''<h2>Una radio que escribe su propia música</h2>
<p>MITSAKE RADIO es una emisora online de errorcore, glitch e IDM. Suena día y noche y no tiene archivo: cada hora se escriben unas veinticuatro canciones nuevas, que se oyen una vez y desaparecen.</p>
<p>Ningún servidor te envía el sonido. El reloj decide qué canción toca, y tu navegador la compone y la reproduce. Todo el que escucha oye la misma canción en el mismo segundo, esté donde esté.</p>
<h2>¿Qué es el errorcore?</h2>
<p>El errorcore es música en la que el error digital es el instrumento. El disco salta, el archivo se congela, la cinta se para, el ritmo se lee al revés. Viene del glitch, el IDM y el breakcore, y conserva lo que tienen en común: ritmo muy detallado, graves profundos y un sonido llevado hasta que se rompe.</p>
<p>Aquí los errores no añaden ruido. Son la misma canción, leída desde donde no toca.</p>
<h2>Quién la hace</h2>
<p>MITSAKE es un sello discográfico dedicado a los errores bonitos. Su primer artista es <a href="https://greyframelab.github.io/labs/void-loom/">VØID_LOOM</a>, autor de <a href="https://greyframelab.github.io/labs/unhandled/">UNHANDLED</a>, el instrumento que escribe lo que oyes. También puedes tocarlo tú.</p>
<h2>Preguntas</h2>
<dl><dt>¿Es gratis?</dt><dd>Sí. No hay anuncios ni hace falta registrarse.</dd>
<dt>El sonido se corta. ¿Es normal?</dt><dd>Los cortes breves, las repeticiones y las paradas son parte de la música. Si pasa más de cinco segundos en silencio, para y vuelve a darle a escuchar.</dd>
<dt>¿La música la hace una IA?</dt><dd>Las canciones las escribe un programa con sus propias reglas de ritmo, armonía y forma. No se ha entrenado con música de otros, y se ha programado con ayuda de una IA. Los sonidos son síntesis, más notas y golpes de batería grabados de Surge XT, de la orquesta VSCO 2 CE y de grabaciones libres de Freesound.</dd>
<dt>¿Puedo volver a oír una canción?</dt><dd>En PROGRAMA ves lo que ha sonado y lo que viene. Las que merezcan quedarse saldrán publicadas en MITSAKE.</dd>
<dt>¿La imagen tiene destellos?</dt><dd>Sí, contiene destellos de luz. Si tu dispositivo está configurado para reducir el movimiento, se desactivan.</dd></dl>'''))
for l,x in TX.items():
    url=BASE+('es/' if l=='es' else '')
    ld={"@context":"https://schema.org","@graph":[{"@type":"Organization","@id":BASE+"#label","name":"MITSAKE","description":"Errorcore record label","url":BASE,"logo":BASE+"icon-512.png"},{"@type":"WebSite","@id":BASE+"#site","name":"MITSAKE RADIO","alternateName":["MITSAKE","MTSK"],"url":BASE,"inLanguage":["en","es"],"publisher":{"@id":BASE+"#label"}},{"@type":"RadioBroadcastService","name":"MITSAKE RADIO","broadcastDisplayName":"MITSAKE RADIO","description":x['d'],"url":url,"inLanguage":l,"isAccessibleForFree":True,"broadcaster":{"@id":BASE+"#label"}}]}
    h=f'''<!DOCTYPE html>
<html lang="{l}"><head><meta charset="utf-8">{'<base href="../">' if l=='es' else ''}<title>{x['t']}</title>
<meta name="description" content="{x['d']}">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><meta name="theme-color" content="#0a0a0a">
<meta name="goatcounter" content="{os.environ.get('GC','')}"><link rel="canonical" href="{url}"><link rel="alternate" hreflang="en" href="{BASE}"><link rel="alternate" hreflang="es" href="{BASE}es/"><link rel="alternate" hreflang="x-default" href="{BASE}">
<meta property="og:type" content="website"><meta property="og:site_name" content="MITSAKE RADIO"><meta property="og:title" content="{x['t']}"><meta property="og:description" content="{x['d']}"><meta property="og:url" content="{url}"><meta property="og:image" content="{BASE}share.jpg"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta property="og:image:alt" content="MITSAKE RADIO"><meta property="og:locale" content="{'es_ES' if l=='es' else 'en_GB'}"><meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="icon-192.png" type="image/png"><link rel="apple-touch-icon" href="icon-180.png"><link rel="manifest" href="manifest.webmanifest"><link rel="preload" href="shoulders.woff2" as="font" type="font/woff2" crossorigin>
<script type="application/ld+json">{json.dumps(ld,ensure_ascii=False)}</script>
<style>{css}</style></head><body>
<div id="app"><div id="st"><canvas id="cv" aria-hidden="true"></canvas><header><h1>MITSAKE RADIO</h1><div id="air"><i></i><span id="ck"></span></div></header></div>
<div id="dock"><div id="in"><button id="pl" disabled aria-label="Play"><s></s></button><div style="min-width:0"><p id="nm">MITSAKE</p><p id="mt"></p></div><button id="lk" class="hb"></button><div id="bar"><i></i></div><div id="ft"><p id="nx"></p><div class="btn"><button id="sh"></button><button id="bl"></button></div></div></div></div></div>
<button id="dn">{x['dn']}</button>
<main id="about">{x['body']}</main>
<footer><span>MITSAKE</span><a href="{'' if l=='en' else './'}{x['other'][0]}" hreflang="{x['other'][2]}" lang="{x['other'][2]}">{x['other'][1]}</a><a href="https://greyframelab.github.io/labs/unhandled/">UNHANDLED</a><a href="https://greyframelab.github.io/labs/void-loom/">VØID_LOOM</a></footer>
<div id="ls" hidden><div class="sh"><div class="tb"><button id="tp"></button><button id="tl"></button></div><button id="lc"></button></div><p id="no" hidden></p><ol id="li"></ol><button id="cp" hidden></button></div>
<script>window.VER="?v=24";window.SALA=false</script><script src="view.js?v=24" defer></script><script src="radio.js?v=24" defer></script></body></html>
'''
    h=h.replace('#nm{font-size:','#nm{margin:0;font-family:"Big Shoulders Display",Impact,sans-serif;font-weight:900;line-height:.92;font-size:')
    os.makedirs(d+'../es',exist_ok=True);open(d+('../es/index.html' if l=='es' else '../index.html'),'w').write(h)
json.dump({"name":"MITSAKE RADIO","short_name":"MITSAKE","start_url":"./","display":"standalone","background_color":"#0a0a0a","theme_color":"#0a0a0a","icons":[{"src":f"icon-{k}.png","sizes":f"{k}x{k}","type":"image/png"} for k in(192,512)]},open(d+'../manifest.webmanifest','w'))
open(d+'../sitemap.xml','w').write(f'<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"><url><loc>{BASE}</loc></url><url><loc>{BASE}es/</loc></url></urlset>\n')
# now.js: el mismo programa, para que otra página diga qué suena (void-loom). new Worker('…/mitsake-radio/now.js') -> {n, q, t, e, bpm}
_r=open(d+'../radio.js').read();_p=_r[_r.index("const PG = new Map();"):_r.index("/* ---------- sound ---------- */")]
open(d+'../now.js','w').write("/* MITSAKE RADIO · what is on now, for other pages. Generated by tools/mk.py from radio.js */\nimportScripts('core.js?v=24');\nconst HR = 3600, now = () => Date.now() / 1000;\n"+_p+"(function tell() { const e = slot(now()), q = next(e), w = x => x.song.name.split(' · '); postMessage({ n: w(e)[1], c: w(e)[0], bpm: e.song.bpm, t: e.t, e: q.t, q: w(q)[1] }); setTimeout(tell, Math.max(500, (q.t - now()) * 1000 + 60)); })();\n")
