// VØID_LOOM · portada. La obra se deshace en hilos que caen y tejen el nombre. Al cambiar de obra, la nueva baja hilo a hilo.
// VLHero(cabecera, contenedor, obras, alCambiar) -> { go(i) }. obras: [{src, f:[x,y]}] (f = centro de interés, 0–1).
// El nombre se dibuja en el lienzo con la posición del SVG del <h1>. Sin WebGL o con movimiento reducido: imagen fija y SVG.
function VLHero(host,box,works,onChange){
  const REDUCED=matchMedia('(prefers-reduced-motion:reduce)').matches, HOLD=5600, TIME=2800, n=works.length;
  let cur=0,next=-1,t0=0,held=0,raf=0,visible=true,intro=1;
  new IntersectionObserver(([e])=>document.body.classList.toggle('at-top',e.intersectionRatio>.25),{threshold:[0,.25,.5]}).observe(host);
  const plain=()=>{ host.classList.remove('woven'); box.innerHTML=works.map((w,i)=>`<figure${i===cur?' class="on"':''}><img src="${w.src}" alt=""${i?' loading="lazy"':''} style="object-position:${w.f[0]*100}% ${w.f[1]*100}%"></figure>`).join('');
    const f=[...box.children], go=i=>{ f[cur].classList.remove('on'); cur=i; f[i].classList.add('on'); onChange(i); }; if(!REDUCED) setInterval(()=>go((cur+1)%n),7000); return {go}; };
  if(REDUCED) return plain();
  const cv=document.createElement('canvas'), gl=cv.getContext('webgl',{alpha:false,antialias:false,powerPreference:'low-power'}); if(!gl) return plain();
  const FS=`precision highp float;uniform sampler2D A,B,G;uniform vec2 R,sA,sB,M,O;uniform vec4 F;uniform float P,T,K,S,H,C,N,I;
  const vec3 INK=vec3(.949,.941,.918);
  float h(float x){return fract(sin(x*91.7+.37)*43758.5);}
  float ns(float x){float i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(h(i),h(i+1.),f);}
  vec2 cover(vec2 u,vec2 s,vec2 f){float r=R.x/H,q=s.x/s.y;vec2 k=r>q?vec2(1.,q/r):vec2(r/q,1.);k*=.94;return vec2(clamp(f.x-k.x*.5,0.,1.-k.x)+u.x*k.x,clamp(f.y-k.y*.5,0.,1.-k.y)+u.y*k.y);}
  vec3 shot(sampler2D t,vec2 u,vec2 s,vec2 f,float z){vec2 c=cover(u,s,f);vec2 e=vec2(.006,.010);   // relieve: lo claro flota sobre lo oscuro
   vec3 a=texture2D(t,c+e).rgb+texture2D(t,c-e).rgb+texture2D(t,c+vec2(e.x,-e.y)).rgb+texture2D(t,c-vec2(e.x,-e.y)).rgb;float l=dot(a,vec3(.0833));
   vec2 v=vec2(sin(T*.31+z)*.010+(M.x-.5)*.020*K,cos(T*.23+z)*.007+(M.y-.5)*.014*K);return texture2D(t,c+v*(l-.22)).rgb;}
  void main(){vec2 p=vec2(gl_FragCoord.x,R.y-gl_FragCoord.y);float w=C/N;
   float zone=smoothstep(H*.60,H,p.y)*(1.-smoothstep(H,O.y,p.y));                       // el puntero pulsa los hilos como cuerdas
   float dm=(p.x/R.x-M.x)*R.x/R.y;float near=exp(-dm*dm*60.)*K;
   p.x+=zone*near*w*1.6*sin(p.y*.045-T*17.)+zone*w*.35*sin(p.y*.012+T*.9+p.x*.01);
   float id=floor((p.x-O.x)/w),fx=fract((p.x-O.x)/w),cx=O.x+(id+.5)*w;
   float fray=H*mix(.70+.27*ns(id*.11+T*.10)*ns(id*.9)+.10*h(id),-.02,smoothstep(.02,.85,S+h(id)*.12*step(.001,S)));
   float loose=smoothstep(fray-H*.30,fray,p.y);                                        // de imagen a hilo
   float sx=mix(p.x,cx,smoothstep(.15,.7,loose));float y=min(p.y,fray);
   float q=clamp((P*1.55-h(id)*.30-abs(cx/R.x-.5)*.35)/.9,0.,1.);q=q*q*(3.-2.*q);float front=P<=0.?-1.:q*(O.y+C*9.);   // cortina: la obra nueva baja
   float isB=step(p.y,front);vec2 ua=vec2(sx/R.x,(y-(P>0.?q*H*.10*h(id*3.):0.))/H),ub=vec2(sx/R.x,min(y,max(front,0.))/H);
   vec3 a=shot(A,ua,sA,F.xy,0.),b=a;if(P>0.)b=shot(B,ub,sB,F.zw,2.);vec3 o=mix(a,b,isB);
   float edge=P>0.?exp(-max(front-p.y,0.)/(H*.05))*isB*step(.001,q)*(1.-step(.999,q)):0.;
   float l=max(o.r,max(o.g,o.b));vec3 tint=mix(INK*.55,o/max(l,.08),smoothstep(.03,.22,l));
   float hw=max(.5,w*mix(.55,.15,smoothstep(.35,1.,loose)));float thin=clamp(hw+.5-abs(fx-.5)*w,0.,1.);   // grosor en píxeles: nunca se pierde un hilo
   // hilo suelto por debajo de la imagen
   vec2 g=vec2((cx-O.x)/C,(p.y-O.y)/C);vec4 m=texture2D(G,(floor(g)+.5)/64.);bool inW=g.x>=0.&&g.x<64.;
   float top=inW&&m.g>0.?O.y+(m.g*255.-1.)*C:fray+H*(.04+.16*h(id*5.));float below=max(0.,p.y-fray)/max(1.,top-fray);
   float run=fract(T*(.16+.22*h(id*2.))+h(id*7.)-p.y/(H*.9));float pulse=pow(run,26.);
   vec3 col=o*mix(1.,thin,loose);
   if(p.y>fray){float fall=inW&&m.g>0.?mix(.75,.34,below):.55*pow(1.-clamp(below,0.,1.),1.5);col=(tint*(.22+l*1.1)*fall+tint*pulse*1.9*fall)*thin;if(p.y>top)col*=0.;}
   col+=(tint*.8+INK*.35)*edge*thin*step(p.y,top);
   // el nombre: cada celda es tela, recibe el color de lo que cae
   if(inW&&g.y>=0.&&g.y<32.){vec2 f=fract(vec2((gl_FragCoord.x-O.x)/C,g.y))-.5;vec2 gg=vec2((gl_FragCoord.x-O.x)/C,g.y);vec4 mm=texture2D(G,(floor(gg)+.5)/64.);
    float px=1./C;vec2 d=smoothstep(vec2(.42+px),vec2(.42-px*.5),abs(f));float cell=d.x*d.y*mm.r;
    float born=I>0.?smoothstep(0.,C*2.,front-p.y+C*2.*h(floor(gg.x)*3.+floor(gg.y))):1.;
    float rr=fract(T*.22+h(floor(gg.x)*2.3)-gg.y*.055);float hit=pow(rr,9.)*.85+edge*1.2;
    float weave=1.-.16*smoothstep(.30,.5,abs(fx-.5));vec3 pure=tint/max(tint.r,max(tint.g,max(tint.b,.01)));
    vec3 k=mix(INK,pure,clamp(hit,0.,.92))*weave;
    col=mix(col,k,cell*born);
    if(cell<.01&&p.y>top&&mm.g>0.)col+=tint*thin*.10*step(gg.y,mm.b*255.-1.)*born;}
   float nav=smoothstep(0.,R.y*.10,p.y);col*=mix(.45,1.,nav);
   gl_FragColor=vec4(col,1.);}`;
  const sh=(t,s)=>{ const o=gl.createShader(t); gl.shaderSource(o,s); gl.compileShader(o); return o; }, p=gl.createProgram();
  gl.attachShader(p,sh(gl.VERTEX_SHADER,'attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}')); const fs=sh(gl.FRAGMENT_SHADER,FS); gl.attachShader(p,fs); gl.linkProgram(p);
  if(!gl.getProgramParameter(p,gl.LINK_STATUS)){ console.error(gl.getShaderInfoLog(fs)||gl.getProgramInfoLog(p)); return plain(); }
  gl.useProgram(p); gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW); const la=gl.getAttribLocation(p,'a'); gl.enableVertexAttribArray(la); gl.vertexAttribPointer(la,2,gl.FLOAT,false,0,0);
  const U={}; for(const k of ['A','B','G','R','sA','sB','F','M','O','P','T','K','S','H','C','N','I']) U[k]=gl.getUniformLocation(p,k);
  ['A','B','G'].forEach((k,i)=>gl.uniform1i(U[k],i));
  const mk=f=>{ const t=gl.createTexture(); gl.activeTexture(gl.TEXTURE3); gl.bindTexture(gl.TEXTURE_2D,t); for(const [k,v] of [[gl.TEXTURE_MIN_FILTER,f],[gl.TEXTURE_MAG_FILTER,f],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D,k,v); return t; };
  const black={ok:true,t:mk(gl.NEAREST),s:[16,9]}; gl.texImage2D(gl.TEXTURE_2D,0,gl.RGB,1,1,0,gl.RGB,gl.UNSIGNED_BYTE,new Uint8Array(3));
  const tex=[]; function load(i){ if(tex[i]) return tex[i]; const o=tex[i]={ok:false,s:[16,9]}, im=new Image(); im.decoding='async';
    im.onload=()=>{ o.t=mk(gl.LINEAR); gl.texImage2D(gl.TEXTURE_2D,0,gl.RGB,gl.RGB,gl.UNSIGNED_BYTE,im); o.s=[im.naturalWidth,im.naturalHeight]; o.ok=true; }; im.src=works[i].src; return o; }
  load(0); load(1%n);
  // rejilla del nombre: se lee del SVG visible (una línea en ancho, dos en móvil)
  const grid=mk(gl.NEAREST); let Q=1,last=0,slow=0,cnt=0,L={O:[0,0],C:10,N:4,H:10,ok:false};
  function size(){ const r=host.getBoundingClientRect(); let d=Math.min(devicePixelRatio||1,2,Math.sqrt(3.2e6/Math.max(1,r.width*r.height)))*Q; d=Math.max(d,.7); const W=Math.max(2,Math.round(r.width*d)), Hh=Math.max(2,Math.round(r.height*d)); if(cv.width!==W||cv.height!==Hh){ cv.width=W; cv.height=Hh; } gl.viewport(0,0,W,Hh);
    const sv=[...host.querySelectorAll('.word svg')].filter(s=>s.getBoundingClientRect().width>0); if(!sv.length){ L.ok=false; return; }
    const b0=sv[0].getBoundingClientRect(), c=b0.width/sv[0].viewBox.baseVal.width, px=new Uint8Array(64*64*4), tp=new Array(64).fill(0), bt=new Array(64).fill(0);
    for(const s of sv){ const b=s.getBoundingClientRect(), dy=Math.round((b.top-b0.top)/c); for(const q of s.querySelectorAll('rect')){ const x=Math.floor(+q.getAttribute('x')), y=Math.floor(+q.getAttribute('y'))-2+dy; if(x<0||y<0||x>63||y>63) continue; px[(y*64+x)*4]=255; if(!tp[x]||y+1<tp[x]) tp[x]=y+1; if(y+1>bt[x]) bt[x]=y+1; } }
    for(let y=0;y<64;y++) for(let x=0;x<64;x++){ const i=(y*64+x)*4; px[i+1]=tp[x]; px[i+2]=bt[x]; px[i+3]=255; }
    gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D,grid); gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,64,64,0,gl.RGBA,gl.UNSIGNED_BYTE,px);
    const oy=(b0.top-r.top+2*c)*d; L={O:[(b0.left-r.left)*d,oy],C:c*d,N:Math.max(1,Math.min(Math.round(c/4.4),Math.floor(c*d/3))),H:oy-Math.max(c*2.2,r.height*.035)*d,ok:true}; }
  host.prepend(cv); cv.className='loom'; host.classList.add('woven'); size(); addEventListener('resize',size); new MutationObserver(size).observe(host.querySelector('.word'),{childList:true,subtree:true});
  const m={x:.5,y:.4,to:0,k:0}; let mx=.5,my=.4;
  host.addEventListener('pointermove',e=>{ const r=host.getBoundingClientRect(); m.x=(e.clientX-r.left)/r.width; m.y=(e.clientY-r.top)/r.height; m.to=1; });
  const off=()=>m.to=0; host.addEventListener('pointerleave',off); host.addEventListener('pointercancel',off); host.addEventListener('pointerup',e=>{ if(e.pointerType!=='mouse') off(); });
  function start(i,now){ if(next>=0||i===cur) return; if(!load(i).ok){ setTimeout(()=>start(i,performance.now()),150); return; } next=i; t0=now; setTimeout(()=>onChange(i),TIME*.35); }
  function frame(now){ raf=0; if(!visible||document.hidden) return; if(!L.ok) size(); if(!tex[0].ok||!L.ok){ raf=requestAnimationFrame(frame); return; }
    if(last&&now-last<250){ slow+=now-last; if(++cnt>=45){ if(slow/cnt>25&&Q>.4&&!window.VL_FULL){ Q*=.82; size(); } slow=cnt=0; } } last=now;   // equipo justo: menos píxeles
    if(intro===1){ intro=2; t0=now; }
    let pr=0, a=tex[cur], b=a, fa=works[cur].f, fb=fa;
    if(intro===2){ pr=Math.max(.0001,(now-t0)/TIME); a=black; if(pr>=1){ intro=0; pr=0; a=tex[cur]; held=now; } }
    else if(next>=0){ pr=Math.max(.0001,(now-t0)/TIME); b=tex[next]; fb=works[next].f; if(pr>=1){ cur=next; next=-1; pr=0; a=b; fa=fb; held=now; load((cur+1)%n); } }
    else if(now-held>HOLD) start((cur+1)%n,now);
    m.k+=(m.to-m.k)*.06; mx+=(m.x-mx)*.10; my+=(m.y-my)*.10; const S=Math.min(1,Math.max(0,scrollY/(host.offsetHeight*.75)));
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D,a.t); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D,b.t); gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D,grid);
    gl.uniform2f(U.R,cv.width,cv.height); gl.uniform2fv(U.sA,a.s); gl.uniform2fv(U.sB,b.s); gl.uniform4f(U.F,fa[0],fa[1],fb[0],fb[1]); gl.uniform2f(U.M,mx,my); gl.uniform2fv(U.O,L.O);
    gl.uniform1f(U.P,pr); gl.uniform1f(U.T,(now/1000)%2000); gl.uniform1f(U.K,m.k); gl.uniform1f(U.S,S); gl.uniform1f(U.H,L.H); gl.uniform1f(U.C,L.C); gl.uniform1f(U.N,L.N); gl.uniform1f(U.I,intro?1:0);
    gl.drawArrays(gl.TRIANGLES,0,3); raf=requestAnimationFrame(frame); }
  const wake=()=>{ if(!raf){ const now=performance.now(); held=now; last=0; if(next>=0) t0=now-TIME*.5; raf=requestAnimationFrame(frame); } };
  new IntersectionObserver(([e])=>{ visible=e.isIntersecting; if(visible) wake(); }).observe(host); document.addEventListener('visibilitychange',()=>{ if(!document.hidden) wake(); });
  cv.addEventListener('webglcontextlost',()=>{ visible=false; cv.remove(); plain(); });
  return {go:i=>{ if(!intro) start(i,performance.now()); }};
}
