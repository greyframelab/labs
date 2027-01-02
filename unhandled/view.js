/* VØID_LOOM · UNHANDLED · view
   The picture keeps every past state and is read at the same point as the sound: when the audio repeats, the machine repeats.
   Colour only exists where the three plates fail to meet. */
'use strict';
const VIEW = (() => {
const VS = '#version 300 es\nin vec2 q;void main(){gl_Position=vec4(q,0.,1.);}';
const HEAD = '#version 300 es\nprecision highp float;out vec4 O;uniform vec2 R;uniform float T;\nfloat h1(float n){return fract(sin(n*91.345)*47453.5453);}float h2(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}\n';
const MAIN = HEAD + `
uniform sampler2D A,P,X;uniform vec4 cam;uniform float rot,fr,par,split,ink,dith,mosh,scat,drop,wave,bend,neg,sq,hold,seed;uniform vec4 tr[14];uniform float tk[14];uniform vec4 fin;uniform vec2 ctr;uniform float txA,clean,front,px,slit,mode,pap,one;uniform vec2 grid;
const float C=576.;
vec3 cell(vec2 u,float f){ if(u.x<.004||u.y<.004||u.x>.996||u.y>.996)return vec3(0.,0.,.5); if(one>.5)return textureLod(A,vec2(u.x,1.-u.y),0.).rgb; vec2 c=vec2(mod(f,6.),floor(f/6.)); vec2 g=(c+vec2(u.x,1.-u.y))/vec2(6.,4.); return textureLod(A,g,0.).rgb; }
vec3 mac(vec2 p){ float fo=slit*p.y; if(grid.x>1.||grid.y>1.){ vec2 g=(p*.5+.5)*grid,i=floor(g); p=(fract(g)*2.-1.)*vec2(grid.y>grid.x?grid.y/grid.x:1.,grid.x>grid.y?grid.x/grid.y:1.)*(grid.x==grid.y?1.:.5)*1.02; fo+=mod(i.x*3.+i.y*5.,13.)-6.; } p=p/cam.z+cam.xy; float s=sin(rot),c=cos(rot); p=mat2(c,-s,s,c)*p; vec2 u=p*.5+.5; float f=floor(clamp(abs(23.-abs(23.-abs(fr+fo))),0.,23.)); float d=cell(u,f).z; u+=(d-.5)*vec2(par,par*.25)+vec2((fract(fr)-.5)*(.5-d)*.03,0.); return cell(u,f); }
float txt(vec2 p){ vec2 u=vec2(p.x,-p.y)*.5+.5; if(u.x<0.||u.y<0.||u.x>1.||u.y>1.)return 0.; return texture(X,u).r; }
vec2 dmg(vec2 p,out float e){ e=0.;
  if(scat>0.){ vec2 b=floor(p*vec2(3.5,7.)); float r=h2(b+seed); if(r<scat){ p+=(vec2(h2(b+seed+3.1),h2(b+seed+7.7))-.5)*vec2(1.1,.7); e+=.6; } }
  for(int i=0;i<14;i++){ float a=abs(p.y-tr[i].x); if(tr[i].y<=0.)continue;
    if(tk[i]<.5){ if(a<tr[i].y){ p.x+=tr[i].z; e+=.5; } }
    else if(tk[i]<1.5){ if(a<tr[i].y&&p.x>tr[i].w){ p.x=tr[i].w+(p.x-tr[i].w)*.035+h1(floor(p.y*90.))*.02; e+=1.; } }
    else { if(abs(p.x-tr[i].x)<tr[i].y&&p.y<tr[i].w){ p.y=tr[i].w+(p.y-tr[i].w)*.03; p.x+=tr[i].z*.3; e+=1.; } } }
  p.x+=wave*(sin(p.y*7.+T*3.)*.5+sin(p.y*23.-T*5.)*.18)*.35; p.y+=bend*p.x*p.x*.5;
  return p; }
vec3 plate(vec2 p,vec2 o,int k){ vec2 a=p+o; vec3 m=mac(a); float t=txt(a/vec2(txA,1.))*ink; float paper=pap*(1.-t*.965); float v=m.x*.97;
  if(mode>.5&&mode<1.5){ vec2 h=vec2(.0052,0.); vec3 m1=mac(a+h),m2=mac(a-h),m3=mac(a+h.yx),m4=mac(a-h.yx); float e=length(vec2(m1.x-m2.x,m3.x-m4.x))*1.1+length(vec2(m1.y-m2.y,m3.y-m4.y))*1.3; e=smoothstep(.16,.5,e); v=pap*(1.-e*.97)*m.y; }
  else if(mode>1.5&&mode<2.5){ vec2 c=mat2(.866,.5,-.5,.866)*a*46.; float d=length(fract(c)-.5); float L=paper*(1.-m.y)+v; return vec3(mix(.03,pap,smoothstep(-.06,.06,d-sqrt(max(0.,1.-L*1.03))*.72)),m.y,m.z); }
  else if(mode>2.5){ v=(step(.16,m.x)*.34+step(.42,m.x)*.33+step(.7,m.x)*.3)*m.y; }
  return vec3(paper*(1.-m.y)+v,m.y,m.z); }
void main(){
  vec2 fc=gl_FragCoord.xy; if(sq>0.){ fc=(floor(fc/sq)+.5)*sq; } vec2 p=(fc-ctr)/px*2.; float e; vec2 q=dmg(p,e);
  float gr=exp(-dot(p-fin.xy,p-fin.xy)*5.)*fin.w; q.x-=fin.z*gr*.5;
  float sp=split*(1.+e*3.)+abs(fin.z)*gr*.16; vec2 ax=vec2(1.,.12); vec3 a=plate(q,ax*sp,0),b=plate(q,vec2(0.),1),c=plate(q,-ax*sp*1.15,2);
  vec3 col=vec3(a.x,b.x,c.x);
  if(front>0.){ vec2 z=vec2(0.); vec3 t=vec3(txt((q+ax*sp)/vec2(txA,1.)),txt(q/vec2(txA,1.)),txt((q-ax*sp)/vec2(txA,1.))); t=step(.5,t)*front; col=mix(col,1.-col,t); }
  if(neg>.5)col=1.-col*vec3(1.,1.,1.);
  /* moshing: blocks that kept the last picture and only move it */
  if(mosh>0.||gr>.02){ vec2 uv=gl_FragCoord.xy/R; float bs=floor(min(R.x,R.y)/38.); vec2 bl=floor(gl_FragCoord.xy/bs); float r=h2(bl+floor(T*6.)*.37); float m=step(r,mosh*(.35+.9*b.y)+gr*.85); if(m>.5){ vec2 mv=vec2((b.z-.5)*.012*hold+fin.z*gr*.05,(r-.5)*.006*hold); vec3 pv=texture(P,uv-mv).rgb; vec3 p2=texture(P,uv-mv*1.9).rgb; col=mix(col,vec3(pv.r,mix(pv.g,p2.g,.5),p2.b),.965); } }
  if(dith>0.){ ivec2 i=ivec2(gl_FragCoord.xy/max(1.,sq>0.?sq*.5:2.)); int x=i.x&3,y=i.y&3; int B[16]=int[16](0,8,2,10,12,4,14,6,3,11,1,9,15,7,13,5); float th=(float(B[y*4+x])+.5)/16.; col=mix(col,step(vec3(th),col*1.02),dith); }
  if(drop>0.){ float l=step(.5,fract(gl_FragCoord.y/R.y*drop)); float bg=neg>.5?1.-pap:pap; col=mix(col,vec3(bg),l); }
  O=vec4(col,1.); }`;
const POST = HEAD + `uniform sampler2D P;uniform float neg;void main(){ vec2 u=gl_FragCoord.xy/R; vec3 c=texture(P,u).rgb; float g=h2(gl_FragCoord.xy+fract(T)*61.)-.5; c+=g*.018; vec2 v=u-.5; c*=1.-dot(v,v)*(neg>.5?.5:.1); O=vec4(c,1.); }`;
let raw = 0, off0 = 0, still = ''; let gl, cv, prog, post, fb = [], cur = 0, W = 0, H = 0, tex = {}, txTex, qual = 1, slow = 0, lastT = 0, ok = false;
const MACH = ['drive', 'spine', 'iris', 'knot', 'hand', 'turbine', 'reel', 'shell', 'skull', 'insect', 'phone', 'heart', 'jaw', 'ear', 'rack', 'chair'], U = new Map();
function mk(fs) { const p = gl.createProgram(); for (const [t, s] of [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, fs]]) { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(o)); gl.attachShader(p, o); } gl.bindAttribLocation(p, 0, 'q'); gl.linkProgram(p); const u = {}; const n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); for (let i = 0; i < n; i++) { const a = gl.getActiveUniform(p, i), k = a.name.replace('[0]', ''); u[k] = gl.getUniformLocation(p, a.name); } U.set(p, u); return p; }
function texI(src, lin = gl.LINEAR) { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB8, gl.RGB, gl.UNSIGNED_BYTE, src); for (const [a, b] of [[gl.TEXTURE_MIN_FILTER, lin], [gl.TEXTURE_MAG_FILTER, lin], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, a, b); return t; }
function size() { const O = window.OUT, d = Math.min(window.devicePixelRatio || 1, 1.75) * qual, w = Math.round(O ? O.w * qual : cv.clientWidth * d), h = Math.round(O ? O.h * qual : cv.clientHeight * d); if (w === W && h === H || !w) return; W = cv.width = w; H = cv.height = h; for (const f of fb) { gl.deleteTexture(f.t); gl.deleteFramebuffer(f.f); } fb = [0, 1].map(() => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, W, H, 0, gl.RGBA, gl.UNSIGNED_BYTE, null); for (const [a, b] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, a, b); const f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); return { t, f }; }); }
const tc = document.createElement('canvas'); tc.width = 1024; tc.height = 1024; const tx = tc.getContext('2d'); let word = '';
const FONT = z => `900 ${z}px "Big Shoulders Display","Archivo Narrow",Impact,sans-serif`;
function put(c, w, x, y, W0, H0) { c.font = FONT(400); const m = c.measureText(w).width; c.save(); c.translate(x, y); c.scale(W0 / m, H0 / 296); c.fillText(w, -m / 2, 148); c.restore(); } /* the word fills the box it is given */
function title(w, sub, lay = 0) { if (w + sub + lay === word || !gl) return; word = w + sub + lay; const c = tx, tail = sub.split(' · ')[1] || w; c.fillStyle = '#000'; c.fillRect(0, 0, 1024, 1024); c.fillStyle = '#fff'; c.textAlign = 'left'; c.textBaseline = 'alphabetic';
  if (lay === 1) for (let i = 0; i < 4; i++) put(c, w, 512, 150 + i * 241, 940, 215); else if (lay === 2) { c.save(); c.translate(512, 512); c.rotate(-Math.PI / 2); put(c, w, 0, -250, 960, 420); put(c, w, 0, 250, 960, 420); c.restore(); } else if (lay === 3) { put(c, w, 512, 250, 940, 400); put(c, tail, 512, 760, 940, 460); } else if (lay === 4) put(c, w, 512, 190, 940, 250); else put(c, w, 512, 512, 940, 760);
  if (txTex) gl.deleteTexture(txTex); txTex = texI(tc); }
async function init(canvas) {
  cv = canvas; gl = cv.getContext('webgl2', { antialias: false, alpha: false, powerPreference: 'high-performance' }); if (!gl) return false;
  const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0); prog = mk(MAIN); post = mk(POST); size(); title('UNHANDLED', '');
  await load(4); ok = true; return true;
}
async function load(k) { const n = MACH[k]; const im = new Image(); im.src = n + '.jpg' + (window.VER || ''); await im.decode(); const max = gl.getParameter(gl.MAX_TEXTURE_SIZE); let s = im; if (im.naturalWidth > max) { s = document.createElement('canvas'); s.width = max; s.height = max * 2 / 3; s.getContext('2d').drawImage(im, 0, 0, s.width, s.height); } tex[n] = texI(s); }
const busyT = new Set(); let cast = [4];
/* a song has three machines; only those stay in memory */
function castOf(song) { const a = []; let h = song.seed >>> 0; while (a.length < 3) { h = Math.imul(h ^ h >>> 15, 2246822519) >>> 0; const k = h % MACH.length; if (!a.includes(k)) a.push(k); } return a; }
function ready(song) { const c = castOf(song); for (const k of c) if (!tex[MACH[k]] && !busyT.has(k)) { busyT.add(k); load(k).catch(() => {}).finally(() => busyT.delete(k)); } }
function own(song) { cast = castOf(song); ready(song); setTimeout(() => { for (let k = 0; k < MACH.length; k++) if (!cast.includes(k) && k !== st.m && tex[MACH[k]] && !busyT.has(k)) { gl.deleteTexture(tex[MACH[k]]); delete tex[MACH[k]]; } }, 9500); }

/* ---------- state ---------- */
const hist = []; let st = { m: 4, mode: 0, pap: .925, slit: 0, gx: 1, gy: 1, fr: 12, x: 0, y: 0, z: 1.1, rot: 0, tears: [], neg: 1, split: .004, ink: 1 }, goal = { x: 0, y: 0, z: 1.1, rot: 0 }, dir = 1, punch = 0, spl = 0, dist = 0;
const rnd = (a, b) => a + Math.random() * (b - a), POSE = [[0, 0, .98], [0, 0, 1.12], [.05, .03, 1.05], [.08, .2, 1.45], [-.16, -.12, 1.55], [0, .05, 1.2], [-.1, .2, 1.85], [.18, -.05, 1.35]];
function cut(E, hard) { const p = POSE[E < .35 ? Math.random() * 3 | 0 : Math.random() * 8 | 0]; goal = { x: p[0], y: p[1], z: p[2], rot: rnd(-.12, .12) * (E > .6 ? 2 : 1) }; if (hard) { st.x = goal.x; st.y = goal.y; st.z = goal.z * 1.12; st.rot = goal.rot; } }
const hs = (a, b, c) => { let h = (a ^ b * 374761393 ^ c * 668265263) >>> 0; h = Math.imul(h ^ h >>> 13, 1274126177) >>> 0; return ((h ^ h >>> 16) >>> 0) / 4294967296; };
/* how a section is framed: written in the song's seed, so a song always looks like itself */
function section(name, E, song, k) { const H = c => hs(song.seed, k + 1, c), dark = ['FAULT', 'BOOT', 'HALT', 'DRIFT', 'STALL'].includes(name), flip = hs(song.seed, 0, 9) < .25; st.neg = dark !== flip ? 1 : 0; let m = cast[(k + (H(1) * 2 | 0)) % 3]; if (!tex[MACH[m]]) { const o = Object.keys(tex); m = MACH.indexOf(o[0] || 'hand'); } st.m = m; st.word = lastT + 120 / song.bpm; cut(E, true); frameUp(E, song, k, 0); title(name, song.name, H(5) < .45 ? 0 : 1 + (H(6) * 4 | 0)); }
function frameUp(E, song, k, q) { const H = c => hs(song.seed + q * 31, k + 1, c), x = H(2), y = H(3); st.mode = x < .6 ? 0 : x < .74 ? 1 : x < .88 ? 2 : 3; st.pap = y < .72 ? .925 : .84; st.slit = 0; st.gx = st.gy = 1; const z = H(4); if (q || z > .45) { if (z < .6) st.slit = 9 + 8 * H(7); else if (z < .72) { st.gx = 3; } else if (z < .82) { st.gx = st.gy = 2 + (H(8) * 2 | 0); } else if (z < .9) st.gy = 3; } if (st.gx > 1 || st.gy > 1) { goal = { x: 0, y: 0, z: 1, rot: 0 }; st.x = st.y = st.rot = 0; st.z = 1; } }
function tear(y, h, dx, w, k, life) { st.tears.push({ y, h, dx, w, k, life, t: 0 }); if (st.tears.length > 14) st.tears.shift(); }
function hit(e, E) { /* one note of the score, as it sounds */
  const g = e.g || .8;
  switch (e.v) {
    case 0: st.fr += dir * 1.1 * g; punch = Math.max(punch, .09 * g); spl = Math.max(spl, .02 * g); break;
    case 1: if (g > .4) { st.fr += dir * .6; for (let i = 0; i < 2; i++) tear(rnd(-.8, .8), rnd(.015, .12), rnd(-.35, .35), 0, 0, .16); if (E > .6) tear(rnd(-.7, .7), rnd(.03, .1), 0, rnd(-.3, .4), 1, .2); } break;
    case 2: tear(rnd(-.95, .95), .004 + .006 * g, rnd(-.5, .5), 0, 0, .07); break;
    case 3: if (e.s % 2 === 0) tear((e.slice % 16) / 8 - .95, .05, (e.pan || .2) * .35, 0, 0, .1); break;
    case 4: spl = Math.max(spl, .03 * (.5 + (e.b || 0))); st.rot += rnd(-.01, .01); break;
    case 5: tear(((e.n || 60) % 24) / 12 - 1, .03 + .02 * g, rnd(-.1, .1), rnd(-.2, .5), 2, .3); break;
  }
}
const OPV = { split: [.03, .02, .03, .03, .03, .012, .012, .035, .02] };
function frame(now, a) { /* a: {op, hand, lag, a, age, E, finger:{x,y,vx,on}, play} */
  if (!ok) return; if (a.frozen) { off0 += now - raw; raw = now; size(); if (still === W + 'x' + H) return; still = W + 'x' + H; } else { still = ''; raw = now; } now -= off0; const dt = a.frozen ? 0 : Math.min(.05, (now - lastT) || .016); lastT = now; size();
  slow = slow * .96 + dt * .04; if (a.play && slow > .034 && qual > .5) { qual *= .85; slow = .02; size(); }
  st.fr += dir * dt * (a.play ? .7 : 1.6); if (st.fr >= 23) { st.fr = 23; dir = -1; } if (st.fr <= 0) { st.fr = 0; dir = 1; }
  const k = 1 - Math.exp(-dt * 1.6); st.x += (goal.x - st.x) * k; st.y += (goal.y - st.y) * k; st.z += (goal.z * (1 + .03 * Math.sin(now * .4)) - st.z) * k; st.rot += (goal.rot - st.rot) * k; punch *= Math.exp(-dt * 11); spl *= Math.exp(-dt * 9); for (const t of st.tears) t.t += dt; st.tears = st.tears.filter(t => t.t < t.life);
  hist.push({ at: now, m: st.m, fr: st.fr, x: st.x, y: st.y, z: st.z * (1 + punch), rot: st.rot, mode: st.mode, pap: st.pap, slit: st.slit, gx: st.gx, gy: st.gy, neg: st.neg, front: now < st.word ? 1 : 0, split: .0035 + spl * .8, tears: st.tears.map(t => [t.y, t.h, t.dx * (1 - t.t / t.life * .5), t.w, t.k]) }); while (hist.length > 2 && hist[0].at < now - 9) hist.shift();
  /* read at the same place as the sound */
  let h = hist[hist.length - 1]; if (a.op >= 0 && a.lag > .004) { const want = now - a.lag; let lo = 0, hi = hist.length - 1; while (lo < hi) { const m = lo + hi >> 1; hist[m].at < want ? lo = m + 1 : hi = m; } h = hist[lo]; }
  const op = a.op, on = op >= 0, F = a.finger, land = W > H * 1.05, CL = window.SALA || window.OUT, dk = CL ? 0 : window.DOCK || 0, px = CL ? Math.min(W, H) * .96 : land ? H * (1 - dk) * 1.12 : Math.min(W, H * (1 - dk) * .98), cy = H * (dk + (1 - dk) * (land ? .5 : .47)), cx = W * .5, u = U.get(prog); dist += ((on ? 1 : 0) - dist) * .3;
  const fx = F && F.on ? [(F.x * W - cx) / px * 2, ((1 - F.y) * H - cy) / px * 2, Math.max(-1, Math.min(1, F.vx)), 1] : [0, 0, 0, 0];
  const nx = cur ^ 1; gl.bindFramebuffer(gl.FRAMEBUFFER, fb[nx].f); gl.viewport(0, 0, W, H); gl.useProgram(prog);
  const f = (n, v) => gl.uniform1f(u[n], v); gl.uniform2f(u.R, W, H); f('T', now % 1000); gl.uniform2f(u.ctr, cx, cy); gl.uniform4f(u.cam, h.x, h.y, h.z, 0); f('rot', h.rot); f('fr', h.fr); f('par', .035 * Math.sin(now * .5)); f('split', h.split + (on ? OPV.split[op] * (.6 + .4 * Math.random()) : 0)); f('ink', 1); f('txA', land ? Math.min(2.4, W / px * .97) : W / px); f('px', px); f('slit', h.slit || 0); f('mode', h.mode || 0); f('pap', h.pap || .925); f('one', 0); gl.uniform2f(u.grid, h.gx || 1, h.gy || 1);
  f('dith', op === 5 ? 1 : 0); f('sq', op === 5 ? Math.max(2, Math.round(px / 420)) * (1 + Math.round((a.a || .5) * 2)) : 0); f('mosh', op === 1 ? .8 : op === 0 ? .28 : op === 2 ? .45 : op === 3 ? .55 : op === 7 ? .06 : op === 8 ? .3 : 0); f('hold', op === 1 ? 1.6 : 1);
  f('scat', op === 7 ? .6 : op === 0 ? .1 : 0); f('seed', op === 7 || op === 0 ? Math.floor((a.age || 0) / Math.max(.03, (a.a || .5) * .12)) * 3.7 + 1 : 0); f('drop', op === 6 ? 9 + Math.round(6 / (a.a || .5)) : 0); f('wave', op === 4 ? .9 : op === 3 ? Math.min(1, a.age * 1.6) : 0); f('bend', op === 3 ? -Math.min(.9, a.age) : 0); f('neg', h.neg); f('clean', 0); f('front', h.front || 0);
  const tr = new Float32Array(56), tk = new Float32Array(14); h.tears.forEach((t, i) => { tr.set(t.slice(0, 4), i * 4); tk[i] = t[4]; }); let n = h.tears.length; if (op === 0 || op === 2 || op === 4) for (; n < 14; n++) { tr.set([rnd(-1, 1), rnd(.004, .05), rnd(-.3, .3), rnd(-.5, .3)], n * 4); tk[n] = op === 2 ? 1 : n % 3 === 0 ? 1 : 0; }
  gl.uniform4fv(u.tr, tr); gl.uniform1fv(u.tk, tk); gl.uniform4f(u.fin, ...fx);
  gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tex[MACH[h.m]] || Object.values(tex)[0]); gl.uniform1i(u.A, 0); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, fb[cur].t); gl.uniform1i(u.P, 1); gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, txTex); gl.uniform1i(u.X, 2); gl.activeTexture(gl.TEXTURE0); gl.drawArrays(gl.TRIANGLES, 0, 3);
  cur = nx; gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.useProgram(post); const v = U.get(post); gl.uniform2f(v.R, W, H); gl.uniform1f(v.T, now % 100); gl.uniform1f(v.neg, h.neg); gl.bindTexture(gl.TEXTURE_2D, fb[cur].t); gl.uniform1i(v.P, 0); gl.drawArrays(gl.TRIANGLES, 0, 3);
  return h.neg;
}
const total2 = s => s.sections.reduce((a, x) => a + x.bars, 0) * s.bar / 44100;
/* ---------- the sleeve: one still of the song, at print size ---------- */
async function cover(song) {
  const LAY = [0, 1, 2, 3, 4, 1, 2, 4][hs(song.seed, 7, 41) * 8 | 0], S = 3000, G = Math.min(2400, gl.getParameter(gl.MAX_TEXTURE_SIZE)), H = (c, k = 99) => hs(song.seed, k, c), m = castOf(song)[H(1) * 3 | 0]; const im = new Image(); im.src = MACH[m] + '_xl.jpg' + (window.VER || ''); let xl = true; await im.decode().catch(() => { xl = false; }); let A = xl ? texI(im) : tex[MACH[m]]; if (!A) { await load(m); A = tex[MACH[m]]; }
  const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, G, G, 0, gl.RGBA, gl.UNSIGNED_BYTE, null); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); const fbo = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, fbo); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0);
  const keep = word, tail = song.name.split(' · ')[1]; const old = txTex; txTex = null; title(tail, song.name, [0, 0, 1, 2, 4][H(2) * 5 | 0]); const mine = txTex; txTex = old; word = keep;
  const u = U.get(prog), f = (n, v) => gl.uniform1f(u[n], v), neg = H(3) < .42 ? 1 : 0, md = H(4) * (LAY ? .8 : 1); gl.useProgram(prog); gl.viewport(0, 0, G, G); gl.uniform2f(u.R, G, G); f('T', H(5) * 90); gl.uniform2f(u.ctr, G / 2, G / 2); gl.uniform4f(u.cam, (H(6) - .5) * .2, (H(7) - .5) * .15, (LAY === 2 || LAY === 3 ? 1.25 + H(8) * .9 : LAY === 4 ? .84 : .96 + H(8) ** 2 * .7), 0); f('rot', (H(9) - .5) * .4); f('fr', 12); f('par', (H(10) - .5) * .06); f('split', .003 + H(11) ** 3 * .045); f('ink', LAY ? 0 : 1); f('txA', 1); f('px', G); f('slit', 0); f('mode', md < .66 ? 0 : md < .8 ? 1 : md < .92 ? 2 : 3); f('pap', LAY || H(12) < .8 ? .925 : .66); f('one', xl ? 1 : 0); f('dith', 0); f('sq', 0); f('mosh', 0); f('hold', 1); f('scat', H(13) < .2 ? .12 + H(14) * .25 : 0); f('seed', H(15) * 40); f('drop', 0); f('wave', H(16) < .15 ? .5 : 0); f('bend', 0); f('neg', neg); f('clean', 0); f('front', !LAY && H(17) < .4 ? 1 : 0); gl.uniform2f(u.grid, 1, 1);
  const tr = new Float32Array(56), tk = new Float32Array(14), nT = 2 + H(18) * 6 | 0; for (let i = 0; i < nT; i++) { const q = c => hs(song.seed, 200 + i, c), kd = q(1), main = i === 0; /* one wound that matters, the rest are hairlines */ tk[i] = main ? (kd < .45 ? 0 : kd < .75 ? 1 : 2) : kd < .6 ? 0 : 1; const h = main ? .08 + q(3) * .2 : .003 + q(3) ** 3 * .03; tr.set(tk[i] === 2 ? [q(2) * 1.2 - .6, h * .6, (q(4) - .5) * .2, q(5) * .7 - .2] : [q(2) * 1.5 - .75, h, (q(4) < .5 ? -1 : 1) * (.12 + q(4) * .3), q(5) * .8 - .5], i * 4); } gl.uniform4fv(u.tr, tr); gl.uniform1fv(u.tk, tk); gl.uniform4f(u.fin, 0, 0, 0, 0);
  gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, A); gl.uniform1i(u.A, 0); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, fb[cur].t); gl.uniform1i(u.P, 1); gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, mine); gl.uniform1i(u.X, 2); gl.activeTexture(gl.TEXTURE0); gl.drawArrays(gl.TRIANGLES, 0, 3);
  const px = new Uint8ClampedArray(G * G * 4); gl.readPixels(0, 0, G, G, gl.RGBA, gl.UNSIGNED_BYTE, px); gl.deleteFramebuffer(fbo); gl.deleteTexture(t); gl.deleteTexture(mine); if (xl) gl.deleteTexture(A);
  const a = document.createElement('canvas'); a.width = a.height = G; a.getContext('2d').putImageData(new ImageData(px, G, G), 0, 0); const fl = document.createElement('canvas'); fl.width = fl.height = G; { const q = fl.getContext('2d'); q.translate(0, G); q.scale(1, -1); q.drawImage(a, 0, 0); }
  const c = document.createElement('canvas'); c.width = c.height = S; const x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; const ink = neg ? '#eeebe4' : '#0b0b0b', bg = neg ? '#131313' : '#ececec', M = 110, code = song.name.split(' · ')[0]; x.fillStyle = bg; x.fillRect(0, 0, S, S); x.textBaseline = 'alphabetic'; x.fillStyle = ink;
  const pic = (X, Y, W, Hh) => { const r = W / Hh, w = r > 1 ? G : G * r, h = r > 1 ? G / r : G; x.drawImage(fl, (G - w) / 2, (G - h) * .5, w, h, X, Y, W, Hh); };
  const big = (t, X, Y, W, Hh) => { x.font = `900 1000px "Big Shoulders Display",Impact,sans-serif`; const m = x.measureText(t).width; x.save(); x.translate(X, Y + Hh); x.scale(W / m, Hh / 740); x.fillText(t, 0, 0); x.restore(); };
  const small = (t, X, Y, r, box) => { x.font = '600 46px "Martian Mono",monospace'; const w = x.measureText(t).width; if (box) { x.fillStyle = bg; x.fillRect(r ? X - w - 28 : X - 28, Y - 62, w + 56, 90); x.fillStyle = ink; } x.fillText(t, r ? X - w : X, Y); };
  const LB = 'MITSAKE', secs = total2(song), tm = `${Math.floor(secs / 60)}:${String(Math.round(secs % 60)).padStart(2, '0')}`, info = `${song.bpm} BPM`;
  if (LAY === 0) { pic(0, 0, S, S); small('V\u00d8ID_LOOM', M + 28, M + 62, 0, 1); small(code, S - M - 28, M + 62, 1, 1); small(LB, M + 28, S - M - 28, 0, 1); small(tm, S - M - 28, S - M - 28, 1, 1); }
  else if (LAY === 1) { pic(0, 0, S, S); x.globalCompositeOperation = 'difference'; x.fillStyle = '#fff'; big(tail, M, S - M - 760, S - M * 2, 760); x.globalCompositeOperation = 'source-over'; x.fillStyle = ink; small(LB, M + 28, M + 152, 0, 1); small('V\u00d8ID_LOOM', M + 28, M + 62, 0, 1); small(code, S - M - 28, M + 62, 1, 1); }
  else if (LAY === 2) { big(tail, M, M, S - M * 2, 820); pic(0, 1080, S, 1560); small('V\u00d8ID_LOOM', M, S - M - 60); small(LB, S / 2 - 120, S - M - 60); small(code, S - M, S - M - 60, 1); }
  else if (LAY === 3) { pic(1150, 0, S - 1150, S); x.save(); x.translate(M, S - M); x.rotate(-Math.PI / 2); big(tail, 0, 0, S - M * 2, 780); x.restore(); small('V\u00d8ID_LOOM', S - M - 28, M + 62, 1, 1); small(code, S - M - 28, S - M - 28, 1, 1); small(LB, S - M - 28, S - M - 118, 1, 1); }
  else { const q = 1900; pic(S - q - M, M, q, q); big(tail, M, S - M - 640, S - M * 2, 640); small('V\u00d8ID_LOOM', M, M + 46); small(code, M, M + 126); small(info + ', ' + tm, M, M + 206); small(LB, M, M + 286); }
  return new Promise(r => c.toBlob(r, 'image/jpeg', .93));
}
return { init, frame, hit, cut, section, frameUp, own, ready, cover, title, redraw: () => { const w = word; word = ''; return w; }, get st() { return st; } };
})();
