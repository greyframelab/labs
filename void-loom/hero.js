// VØID_LOOM · portada. La obra arriba, el nombre abajo sobre negro, y unos pocos hilos finos que los unen. Las obras se funden despacio: manda la imagen, no el efecto.
// VLHero(cabecera, contenedor, obras, alCambiar, alAvanzar) -> { go(i) }. alAvanzar(0–1): cuánto falta para la obra siguiente. obras: [{src, f:[x,y]}] (f = centro de interés, 0–1).
// El nombre se dibuja en el lienzo con la posición del SVG del <h1>. Sin WebGL o con movimiento reducido: imagen fija y SVG.
function VLHero(host,box,works,onChange,onTick=()=>{}){
  const REDUCED=matchMedia('(prefers-reduced-motion:reduce)').matches, HOLD=7000, TIME=3600, n=works.length;
  let cur=0,next=-1,t0=0,held=0,raf=0,visible=true,intro=1;
  new IntersectionObserver(([e])=>document.body.classList.toggle('at-top',e.intersectionRatio>.25),{threshold:[0,.25,.5]}).observe(host);
  const plain=()=>{ host.classList.remove('woven'); box.innerHTML=works.map((w,i)=>`<figure${i===cur?' class="on"':''}><img src="${w.src}" alt=""${i?' loading="lazy"':''} style="object-position:${w.f[0]*100}% ${w.f[1]*100}%"></figure>`).join('');
    const f=[...box.children], go=i=>{ f[cur].classList.remove('on'); cur=i; f[i].classList.add('on'); onChange(i); }; let t=performance.now(); const pick=i=>{ if(i===cur) return; t=performance.now(); go(i); }; if(!REDUCED) setInterval(()=>{ const k=(performance.now()-t)/HOLD; if(k>=1) pick((cur+1)%n); else onTick(k); },100); return {go:pick}; };
  if(REDUCED) return plain();
  const cv=document.createElement('canvas'), gl=cv.getContext('webgl',{alpha:false,antialias:false,powerPreference:'low-power'}); if(!gl) return plain();
  const FS=`precision highp float;uniform sampler2D A,B,G;uniform vec2 R,sA,sB,M,O;uniform vec4 F;uniform float P,T,K,S,H,E,C,N,I;uniform vec4 X;uniform sampler2D D;uniform vec2 sD;   // X: error de la obra que se ve, de la que entra, semilla, bloques
  const vec3 INK=vec3(.949,.941,.918);
  float h(float x){return fract(sin(x*91.7+.37)*43758.5);}
  float ns(float x){float i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(h(i),h(i+1.),f);}
  vec2 cover(vec2 u,vec2 s,vec2 f){float r=R.x/E,q=s.x/s.y;vec2 k=r>q?vec2(1.,q/r):vec2(r/q,1.);k*=.94;return vec2(clamp(f.x-k.x*.5,0.,1.-k.x)+u.x*k.x,clamp(f.y-k.y*.5,0.,1.-k.y)+u.y*k.y);}
  vec3 shot(sampler2D t,vec2 u,vec2 s,vec2 f,float z){vec2 c=cover(u,s,f);vec2 e=vec2(.006,.010);   // relieve: lo claro flota sobre lo oscuro
   vec3 a=texture2D(t,c+e).rgb+texture2D(t,c-e).rgb+texture2D(t,c+vec2(e.x,-e.y)).rgb+texture2D(t,c-vec2(e.x,-e.y)).rgb;float l=dot(a,vec3(.0833));
   vec2 v=vec2(sin(T*.31+z)*.010+(M.x-.5)*.020*K,cos(T*.23+z)*.007+(M.y-.5)*.014*K);return texture2D(t,c+v*(l-.22)).rgb;}
  // UNHANDLED se rompe como cuando suena: tiras que se van, tiras que se estiran, bloques fuera de sitio y las tres planchas sin coincidir
  vec3 bad(sampler2D t,vec2 u,vec2 s,vec2 f,float z,float e){float sd=X.z,sp=.0010+.013*e,cut=0.;vec2 v=u;
   if(X.w>0.){vec2 b=floor(u*vec2(R.x/E*6.,11.));float r=h(b.x*7.1+b.y*13.7+sd);if(r<X.w*e){v+=(vec2(h(r*91.+sd),h(r*57.+sd))-.5)*vec2(.5,.34);sp*=2.;if(h(r*33.+sd)>.62)cut=1.;}}
   for(int i=0;i<9;i++){float k=float(i),c=h(k*3.7+sd),w=.004+.10*pow(h(k*5.1+sd),2.6);
    if(h(k*9.3+sd)<e&&abs(u.y-c)<w){float q=h(k*2.3+sd);if(i<7){v.x+=(q-.5)*.42;sp*=1.6;cut=q>.60?1.:0.;}else if(u.x>q*.7+.1){v.x=q*.7+.1+(u.x-q*.7-.1)*.03;sp*=3.;cut=0.;}}}
   if(cut>.5){vec2 a=vec2(sp*1.4,0.);return vec3(texture2D(D,cover(v+a,sD,vec2(.5,.45))).r,texture2D(D,cover(v,sD,vec2(.5,.45))).g,texture2D(D,cover(v-a,sD,vec2(.5,.45))).b);}
   vec2 m=vec2(sin(T*.31+z)*.004+(M.x-.5)*.012*K,cos(T*.23+z)*.003+(M.y-.5)*.009*K);   // sin relieve: con tanto contraste hace escalera en los bordes
   return vec3(texture2D(t,cover(v+vec2(sp,0.),s,f)+m).r,texture2D(t,cover(v,s,f)+m).g,texture2D(t,cover(v-vec2(sp*1.15,0.),s,f)+m).b);}
  void main(){vec2 p=vec2(gl_FragCoord.x,R.y-gl_FragCoord.y);float w=C/N;
   float id=floor((p.x-O.x)/w),fx=fract((p.x-O.x)/w),cx=O.x+(id+.5)*w;
   float q=clamp(P*1.35-.35*ns(p.x/R.x*5.+3.),0.,1.);q=q*q*(3.-2.*q);                    // fundido lento, apenas desigual a lo ancho
   vec2 u=vec2(p.x/R.x,min(p.y,E)/E);vec3 o=X.x>=0.?bad(A,u,sA,F.xy,0.,X.x):shot(A,u,sA,F.xy,0.);if(P>0.)o=mix(o,X.y>=0.?bad(B,u,sB,F.zw,2.,X.y):shot(B,u,sB,F.zw,2.),q);
   vec3 col=o*mix(1.,.30,smoothstep(H*.60,H,p.y))*(1.-smoothstep(mix(H,E,.30),E,p.y));      // la imagen sigue por detrás del nombre, a media luz, y se apaga con él
   // unos pocos hilos finos bajan hasta el nombre con el color de la obra
   vec4 m=texture2D(G,(vec2(floor((cx-O.x)/C),0.)+.5)/64.);
   if(cx>O.x&&cx<O.x+64.*C&&m.g>0.&&h(id*3.1)>.72){float top=O.y+(m.g*255.-1.)*C,y0=H*(.66+.16*h(id*5.));
    if(p.y>y0&&p.y<top){vec2 v=vec2(cx/R.x,y0/E);vec3 t=texture2D(A,cover(v,sA,F.xy)).rgb;if(P>0.)t=mix(t,texture2D(B,cover(v,sB,F.zw)).rgb,q);
     float thin=clamp(1.-abs(fx-.5)*w,0.,1.),run=fract(T*(.05+.05*h(id*2.))+h(id*7.)-p.y/R.y);
     col+=(t*.55+INK*.045)*thin*smoothstep(y0,y0+H*.12,p.y)*(.55+.9*pow(run,14.))*(I>0.?q:1.);}}
   col*=1.-.75*S;
   vec2 g=vec2((p.x-O.x)/C,(p.y-O.y)/C); float js=max(X.x,X.y*step(.5,q));if(js>.85){float l=h(floor(g.y)*1.7+X.z);if(l>.55)g.x+=floor((l-.55)*12.)-2.;}   // en el golpe fuerte, el nombre también pierde el sitio
   if(g.x>=0.&&g.x<64.&&g.y>=0.&&g.y<32.){vec4 mm=texture2D(G,(floor(g)+.5)/64.);float px=1./C;vec2 d=smoothstep(vec2(.42+px*.5),vec2(.42-px*.5),abs(fract(g)-.5));
    float born=I>0.?smoothstep(0.,.35,P*1.4-floor(g.x)*.011-.25*h(floor(g.x)*3.+floor(g.y))):1.;col=mix(col,INK,d.x*d.y*mm.r*born);}
   col*=mix(.45,1.,smoothstep(0.,R.y*.10,p.y));gl_FragColor=vec4(col,1.);}`;
  const sh=(t,s)=>{ const o=gl.createShader(t); gl.shaderSource(o,s); gl.compileShader(o); return o; }, p=gl.createProgram();
  gl.attachShader(p,sh(gl.VERTEX_SHADER,'attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}')); const fs=sh(gl.FRAGMENT_SHADER,FS); gl.attachShader(p,fs); gl.linkProgram(p);
  if(!gl.getProgramParameter(p,gl.LINK_STATUS)){ console.error(gl.getShaderInfoLog(fs)||gl.getProgramInfoLog(p)); return plain(); }
  gl.useProgram(p); gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW); const la=gl.getAttribLocation(p,'a'); gl.enableVertexAttribArray(la); gl.vertexAttribPointer(la,2,gl.FLOAT,false,0,0);
  const U={}; for(const k of ['A','B','G','R','sA','sB','F','M','O','P','T','K','S','H','E','C','N','I','X','D','sD']) U[k]=gl.getUniformLocation(p,k);
  ['A','B','G'].forEach((k,i)=>gl.uniform1i(U[k],i));
  const mk=f=>{ const t=gl.createTexture(); gl.activeTexture(gl.TEXTURE3); gl.bindTexture(gl.TEXTURE_2D,t); for(const [k,v] of [[gl.TEXTURE_MIN_FILTER,f],[gl.TEXTURE_MAG_FILTER,f],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D,k,v); return t; };
  const black={ok:true,t:mk(gl.NEAREST),s:[16,9]}; gl.texImage2D(gl.TEXTURE_2D,0,gl.RGB,1,1,0,gl.RGB,gl.UNSIGNED_BYTE,new Uint8Array(3));
  const tex=[]; function load(i){ if(tex[i]) return tex[i]; const o=tex[i]={ok:false,s:[16,9]}, im=new Image(); im.decoding='async';
    im.onload=()=>{ o.t=mk(gl.LINEAR); gl.texImage2D(gl.TEXTURE_2D,0,gl.RGB,gl.RGB,gl.UNSIGNED_BYTE,im); o.s=[im.naturalWidth,im.naturalHeight]; o.ok=true; }; im.src=works[i].src; return o; }
  load(0); load(1%n);
  // rejilla del nombre: se lee del SVG visible (una línea en ancho, dos en móvil)
  const grid=mk(gl.NEAREST); let Q=1,last=0,slow=0,cnt=0,L={O:[0,0],C:10,N:4,H:10,E:20,ok:false};
  function size(){ const r=host.getBoundingClientRect(); let d=Math.min(devicePixelRatio||1,2,Math.sqrt(3.2e6/Math.max(1,r.width*r.height)))*Q; d=Math.max(d,.7); const W=Math.max(2,Math.round(r.width*d)), Hh=Math.max(2,Math.round(r.height*d)); if(cv.width!==W||cv.height!==Hh){ cv.width=W; cv.height=Hh; } gl.viewport(0,0,W,Hh);
    const sv=[...host.querySelectorAll('.word svg')].filter(s=>s.getBoundingClientRect().width>0); if(!sv.length){ L.ok=false; return; }
    const b0=sv[0].getBoundingClientRect(), c=b0.width/sv[0].viewBox.baseVal.width, px=new Uint8Array(64*64*4), tp=new Array(64).fill(0), bt=new Array(64).fill(0);
    for(const s of sv){ const b=s.getBoundingClientRect(), dy=Math.round((b.top-b0.top)/c); for(const q of s.querySelectorAll('rect')){ const x=Math.floor(+q.getAttribute('x')), y=Math.floor(+q.getAttribute('y'))-2+dy; if(x<0||y<0||x>63||y>63) continue; px[(y*64+x)*4]=255; if(!tp[x]||y+1<tp[x]) tp[x]=y+1; if(y+1>bt[x]) bt[x]=y+1; } }
    for(let y=0;y<64;y++) for(let x=0;x<64;x++){ const i=(y*64+x)*4; px[i+1]=tp[x]; px[i+2]=bt[x]; px[i+3]=255; }
    gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D,grid); gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,64,64,0,gl.RGBA,gl.UNSIGNED_BYTE,px);
    const oy=(b0.top-r.top+2*c)*d; L={O:[(b0.left-r.left)*d,oy],C:c*d,N:Math.max(1,Math.min(Math.round(c/4.4),Math.floor(c*d/3))),H:oy-Math.max(c*2.2,r.height*.035)*d,E:oy+(Math.max(...bt)+1)*c*d,ok:true}; }
  host.prepend(cv); cv.className='loom'; host.classList.add('woven'); size(); addEventListener('resize',size); if(window.ResizeObserver) new ResizeObserver(size).observe(host.querySelector('.bar'));   // si cambia el alto de la barra, el nombre se recoloca new MutationObserver(size).observe(host.querySelector('.word'),{childList:true,subtree:true});
  const m={x:.5,y:.4,to:0,k:0}; let mx=.5,my=.4;
  host.addEventListener('pointermove',e=>{ const r=host.getBoundingClientRect(); m.x=(e.clientX-r.left)/r.width; m.y=(e.clientY-r.top)/r.height; m.to=1; });
  const off=()=>m.to=0; host.addEventListener('pointerleave',off); host.addEventListener('pointercancel',off); host.addEventListener('pointerup',e=>{ if(e.pointerType!=='mouse') off(); });
  function start(i,now){ if(next>=0||i===cur) return; if(!load(i).ok){ setTimeout(()=>start(i,performance.now()),150); return; } next=i; t0=now; setTimeout(()=>onChange(i),TIME*.35); }
  let want=-1;
  // compases de errores, a 155 BPM como ST4RVE: [dieciseisavo, duración, fuerza, bloques]. Cuatro compases: se queja, se queja más, respira y se rompe
  const other=works.flatMap(w=>w.err||[]).map(src=>{ const o={ok:false,s:[16,9]}, im=new Image(); im.onload=()=>{ o.t=mk(gl.LINEAR); gl.texImage2D(gl.TEXTURE_2D,0,gl.RGB,gl.RGB,gl.UNSIGNED_BYTE,im); o.s=[im.naturalWidth,im.naturalHeight]; o.ok=true; }; im.src=src; return o; });
  const BAR=1548, ERR=[[[3,.5,.45,0],[10,1,.6,.1],[14,2,.8,.25]],[[6,1,.5,0],[12,4,.9,.4]],[[7,.5,.4,0]],[[2,1,.6,.1],[6,1,.7,0],[8,8,1,.45]]];
  const fail=now=>{ const b=Math.floor(now/BAR), s=(now%BAR)/BAR*16, e=ERR[b&3].find(e=>s>=e[0]&&s<e[0]+e[1]); return e?{f:e[2],w:e[3],z:(b%64)*17+Math.floor(s*.5)*3.1}:{f:0,w:0,z:0}; };
  function frame(now){ raf=0; if(!visible||document.hidden) return; if(!L.ok) size(); if(!tex[0].ok||!L.ok){ raf=requestAnimationFrame(frame); return; }
    if(last&&now-last<250){ slow+=now-last; if(++cnt>=45){ if(slow/cnt>25&&Q>.4&&!window.VL_FULL){ Q*=.82; size(); } slow=cnt=0; } } last=now;   // equipo justo: menos píxeles
    if(intro===1){ intro=2; t0=now; }
    let pr=0, a=tex[cur], b=a, fa=works[cur].f, fb=fa;
    if(intro===2){ pr=Math.max(.0001,(now-t0)/TIME); a=black; if(pr>=1){ intro=0; pr=0; a=tex[cur]; held=now; } }
    else if(next>=0){ pr=Math.max(.0001,(now-t0)/TIME); b=tex[next]; fb=works[next].f; if(pr>=1){ cur=next; next=-1; pr=0; a=b; fa=fb; held=now; load((cur+1)%n); } }
    else if(want>=0){ const i=want; if(i===cur) want=-1; else if(load(i).ok){ want=-1; start(i,now); } held=now; }
    else if(now-held>(works[cur].err?HOLD*1.9:HOLD)) start((cur+1)%n,now);
    onTick(next>=0?(pr<.35?1:0):intro?0:Math.min(1,(now-held)/(works[cur].err?HOLD*1.9:HOLD)));
    m.k+=(m.to-m.k)*.06; mx+=(m.x-mx)*.10; my+=(m.y-my)*.10; const S=Math.min(1,Math.max(0,scrollY/(host.offsetHeight*.75)));
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D,a.t); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D,b.t); gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D,grid);
    gl.uniform2f(U.R,cv.width,cv.height); gl.uniform2fv(U.sA,a.s); gl.uniform2fv(U.sB,b.s); gl.uniform4f(U.F,fa[0],fa[1],fb[0],fb[1]); gl.uniform2f(U.M,mx,my); gl.uniform2fv(U.O,L.O);
    gl.uniform1f(U.P,pr); gl.uniform1f(U.T,(now/1000)%2000); gl.uniform1f(U.K,m.k); gl.uniform1f(U.S,S); gl.uniform1f(U.H,L.H); gl.uniform1f(U.E,L.E); gl.uniform1f(U.C,L.C); gl.uniform1f(U.N,L.N); gl.uniform1f(U.I,intro?1:0);
    { const e=fail(now), ia=intro===2?-1:cur, ib=intro===2?cur:next>=0?next:cur; gl.uniform4f(U.X,ia>=0&&works[ia].err?e.f:-1,works[ib].err?e.f:-1,e.z,e.w); const d=other.length?other[Math.floor(now/BAR)%other.length]:black, k=d.ok?d:black; gl.activeTexture(gl.TEXTURE4); gl.bindTexture(gl.TEXTURE_2D,k.t); gl.uniform1i(U.D,4); gl.uniform2fv(U.sD,k.s); }
    gl.drawArrays(gl.TRIANGLES,0,3); raf=requestAnimationFrame(frame); }
  const wake=()=>{ if(!raf){ const now=performance.now(); held=now; last=0; if(next>=0) t0=now-TIME*.5; raf=requestAnimationFrame(frame); } };
  new IntersectionObserver(([e])=>{ visible=e.isIntersecting; if(visible) wake(); }).observe(host); document.addEventListener('visibilitychange',()=>{ if(!document.hidden) wake(); });
  cv.addEventListener('webglcontextlost',()=>{ visible=false; cv.remove(); plain(); });
  return {go:i=>{ want=i; wake(); }}; // si está en plena transición, el clic se guarda y va después
}
