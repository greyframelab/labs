// VØID_LOOM · portada: un telar. Cada obra se pliega hilo a hilo hasta ser una onda, y de esa onda se despliega la siguiente.
// VLHero(cabecera, contenedor, imágenes, alCambiar) -> { go(i) }. Sin WebGL o con movimiento reducido: imagen fija con fundido.
function VLHero(host,box,urls,onChange){
  const REDUCED=matchMedia('(prefers-reduced-motion:reduce)').matches, HOLD=5200, TIME=2600;
  let cur=0,next=-1,t0=0,held=performance.now(),raf=0,visible=true,gl=null,cv=null;
  const figs=()=>{ box.innerHTML=urls.map((s,i)=>`<figure${i===cur?' class="on"':''}><img src="${s}" alt=""${i?' loading="lazy"':''}></figure>`).join(''); };
  const plain=()=>{ figs(); const f=[...box.children]; const go=i=>{ f[cur].classList.remove('on'); cur=i; f[i].classList.add('on'); onChange(i); }; if(!REDUCED) setInterval(()=>go((cur+1)%urls.length),7000); return {go}; };
  if(REDUCED) return plain();
  cv=document.createElement('canvas'); gl=cv.getContext('webgl',{alpha:false,antialias:false,powerPreference:'low-power'}); if(!gl) return plain();
  figs(); cv.className='loom'; box.appendChild(cv);
  const FS=`precision highp float;uniform sampler2D A,B;uniform vec2 R,sA,sB,M;uniform float P,T,K,S;
  float h(float x){return fract(sin(x*91.7)*43758.5);}
  float n(float x){float i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(h(i),h(i+1.),f);}
  vec2 cover(vec2 u,vec2 s,float z){float r=R.x/R.y,q=s.x/s.y;vec2 k=r>q?vec2(1.,q/r):vec2(r/q,1.);return (u-.5)*k*z+.5;}
  void main(){vec2 u=gl_FragCoord.xy/R;u.y=1.-u.y;float w=max(3.,floor(R.x/420.));float id=floor(gl_FragCoord.x/w),x=(id+.5)*w/R.x;
   float c=abs(x-.5)*2.;                                   // del centro hacia fuera, con cada hilo a su aire
   float d=c*.34+h(id)*.16;float t=clamp((P-d)/.50,0.,1.);float q=smoothstep(0.,.5,t)-smoothstep(.5,1.,t);
   float wave=.018+.40*pow(n(id*.045+T*1.3),3.)*(1.1-c*.7)+.13*pow(n(id*.9+T*5.),4.)+.05*h(id+floor(T*14.));
   float dm=(x-M.x)*R.x/R.y;float near=exp(-dm*dm*90.)*K;     // el puntero pellizca los hilos
   float amp=mix(1.,wave,pow(q,.75));amp*=1.-near*(.30+.30*h(id*3.));amp*=mix(1.,.004+wave*.25,smoothstep(.05,.95,S));
   float y=(u.y-.5)*2./amp;float ins=smoothstep(1.,1.-3./(amp*R.y*.5),abs(y));
   vec2 v=vec2(mix(u.x,x,clamp(q*1.6+near,0.,1.)),.5+y*.5);v.y+=near*(h(id*7.)-.5)*.10;
   vec3 a=texture2D(A,cover(v,sA,.965-.03*sin(T*.11))).rgb,b=texture2D(B,cover(v,sB,.965-.03*sin(T*.11+1.))).rgb;
   vec3 o=mix(a,b,step(.5,t));float l=max(o.r,max(o.g,o.b));
   o+=(vec3(.93,.92,.88)*.10+o*1.1)*q*(.4+.6*l);float gap=mix(1.,.35+.65*step(1.,mod(gl_FragCoord.x,w)),clamp(q*1.5+near+S*2.,0.,1.));
   float ed=smoothstep(3.,0.,abs(abs(u.y-.5)*2.-amp)*R.y*.5)*clamp(q*1.4+near*.6+S,0.,1.);
   gl_FragColor=vec4((o*ins+vec3(.93,.92,.88)*ed*.55)*gap,1.);}`;
  const sh=(t,s)=>{ const o=gl.createShader(t); gl.shaderSource(o,s); gl.compileShader(o); return o; };
  const p=gl.createProgram(); gl.attachShader(p,sh(gl.VERTEX_SHADER,'attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}')); gl.attachShader(p,sh(gl.FRAGMENT_SHADER,FS)); gl.linkProgram(p);
  if(!gl.getProgramParameter(p,gl.LINK_STATUS)){ console.warn(gl.getProgramInfoLog(p)); cv.remove(); return plain(); }
  gl.useProgram(p); const bf=gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER,bf); gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW); const la=gl.getAttribLocation(p,'a'); gl.enableVertexAttribArray(la); gl.vertexAttribPointer(la,2,gl.FLOAT,false,0,0);
  const U={}; for(const k of ['A','B','R','sA','sB','M','P','T','K','S']) U[k]=gl.getUniformLocation(p,k);
  const tex=[]; function load(i){ if(tex[i]) return tex[i]; const o=tex[i]={ok:false,s:[16,9]}, im=new Image(); im.decoding='async';
    im.onload=()=>{ o.t=gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D,o.t); gl.texImage2D(gl.TEXTURE_2D,0,gl.RGB,gl.RGB,gl.UNSIGNED_BYTE,im); for(const [k,v] of [[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D,k,v); o.s=[im.naturalWidth,im.naturalHeight]; o.ok=true; };
    im.src=urls[i]; return o; }
  load(0); load(1%urls.length);
  const m={x:.5,k:0,to:0}; host.addEventListener('pointermove',e=>{ const r=host.getBoundingClientRect(); m.x=(e.clientX-r.left)/r.width; m.to=1; }); host.addEventListener('pointerleave',()=>m.to=0); host.addEventListener('pointerup',e=>{ if(e.pointerType!=='mouse') m.to=0; }); host.addEventListener('pointercancel',()=>m.to=0);
  const size=()=>{ const d=Math.min(devicePixelRatio||1,1.5), r=box.getBoundingClientRect(); cv.width=Math.max(2,r.width*d|0); cv.height=Math.max(2,r.height*d|0); gl.viewport(0,0,cv.width,cv.height); }; size(); addEventListener('resize',size);
  let mx=.5;
  function start(i,now){ if(next>=0||i===cur) return; if(!load(i).ok){ setTimeout(()=>start(i,performance.now()),150); return; } next=i; t0=now; setTimeout(()=>onChange(i),TIME*.5); }
  function frame(now){ raf=0; if(!visible||document.hidden) return; if(!tex[cur].ok){ raf=requestAnimationFrame(frame); return; } cv.classList.add('on');
    let pr=0; if(next>=0){ pr=(now-t0)/TIME; if(pr>=1){ cur=next; next=-1; pr=0; held=now; load((cur+1)%urls.length); } } else if(now-held>HOLD) start((cur+1)%urls.length,now);
    m.k+=(m.to-m.k)*.06; mx+=(m.x-mx)*.12; const b=next>=0?tex[next]:tex[cur], S=Math.min(1,Math.max(0,scrollY/(host.offsetHeight*.8)));
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D,tex[cur].t); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D,b.t); gl.uniform1i(U.A,0); gl.uniform1i(U.B,1);
    gl.uniform2f(U.R,cv.width,cv.height); gl.uniform2fv(U.sA,tex[cur].s); gl.uniform2fv(U.sB,b.s); gl.uniform2f(U.M,mx,0); gl.uniform1f(U.P,pr); gl.uniform1f(U.T,(now/1000)%1000); gl.uniform1f(U.K,m.k); gl.uniform1f(U.S,S);
    gl.drawArrays(gl.TRIANGLES,0,3); raf=requestAnimationFrame(frame); }
  const wake=()=>{ if(!raf){ held=performance.now(); if(next>=0) t0=performance.now()-TIME*.5; raf=requestAnimationFrame(frame); } };
  new IntersectionObserver(([e])=>{ visible=e.isIntersecting; if(visible) wake(); }).observe(host); document.addEventListener('visibilitychange',()=>{ if(!document.hidden) wake(); });
  cv.addEventListener('webglcontextlost',()=>cv.remove());
  return {go:i=>start(i,performance.now())};
}
