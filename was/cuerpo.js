// VØID_LOOM · WAS — EL CUERPO. Cada persona llega esculpida e iluminada desde el taller en una sola imagen con tres luces, una por canal:
//   R contraluz frío · G la palabra «is» encendida bajo la prenda · B la palabra «was».
// En directo solo se mueve luz y se corta la imagen fila a fila: un pase de pantalla, un resplandor y nada más (por eso va fluida).
//   corte 0..1 desgarro: alguien edita su página ahora        mez  0..1 relevo: la persona A deja paso a la B, bloque a bloque
//   arr   0..1 arrastre: el cuerpo se estira en horizontal     ida  0..1 las filas se marchan y dejan negro     pal 0..1 «is» → «was»
// La cara está siempre borrada por el propio corte: la obra no enseña a nadie.
export const FS = `#version 300 es
precision highp float; in vec2 u; out vec4 o;
uniform sampler2D uA,uB; uniform float uT,uAsp,uCorte,uArr,uIda,uPal,uLuz,uFrio,uSem,uMez,uDir; uniform vec2 uRes; uniform vec3 uTinta; uniform vec4 uCa,uCb,uHa,uHb; // caja: x centro, y centro, alto
float h(float n){return fract(sin(n*12.9898+4.1414)*43758.5453);} float h2(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float n1(float x){float i=floor(x),f=fract(x);return mix(h(i),h(i+1.),f*f*(3.-2.*f));}
void main(){
  vec2 p=vec2(u.x*uAsp,u.y); float yb=u.y;
  float b1=floor(yb*(9.+6.*h(uSem))),b2=floor(yb*46.+3.*n1(yb*7.)),b3=floor(yb*270.);   // bandas gruesas, medias y de una línea
  float r1=h(b1+uSem*7.),r2=h(b2*1.7+uSem*3.),r3=h(b3*2.3+uSem);
  // relevo: cada bloque decide cuándo deja de ser una persona y pasa a ser otra
  bool esB=uMez>.001&&h2(vec2(floor(p.x*9.+r1*4.),b2*.5+b1*3.)+uSem)*.75+r3*.25<uMez*1.02; vec4 C=esB?uCb:uCa; float ancho=C.z*2./3.;
  p.x+=.0012*sin(uT*.9+u.y*3.)*C.z; p.y-=.0018*C.z*sin(uT*1.15)*smoothstep(-.12,.30,(u.y-C.y)/C.z);   // respira
  // arrastre: la fila se detiene en una columna y su color se estira hacia un lado; después, se marcha
  float orden=.55*r2+.30*r1+.15*r3+.21*(1.-u.y), k=smoothstep(orden*.72,orden*.72+.30,uArr*1.12);
  float fuga=smoothstep(0.,.62,uIda*1.5-.5*r2);
  float x0=C.x+uDir*ancho*(mix(-.16,.15,n1(b2*.37+uSem*5.))*(1.-.35*k)+.02*(r3-.5)-.42*fuga);
  float largo=k*k*(.25+1.9*r2*r2+.5*r1)*max(1.,uAsp*.62)+k*.05*r3, s=(p.x-x0)*uDir; vec2 q=p; float est=0.;
  if(k>0.&&s>0.){ q.x=x0+uDir*s/(1.+largo*7.); est=smoothstep(0.,.06,s)*k; }
  q.x+=est*.004*sin(uT*.7+b2)+k*.010*(r3-.5)*step(.55,r2);
  // desgarro: bloques rectangulares que se van y vuelven
  float c=uCorte,tq=floor(uT*17.); vec2 bl=vec2(floor(p.x*7.+h(tq+b1)*3.),floor(u.y*22.+h(tq)*9.)); float hb=h2(bl+tq*.37),cae=step(1.-.42*c,hb)*step(.001,c);
  q.x-=cae*(h2(bl+3.1+tq)-.5)*.34*c; q.x-=step(1.-.5*c,h(b3+tq))*step(.001,c)*(h(b3*3.+tq)-.5)*.10*c;
  vec2 Q=vec2((q.x-C.x)/ancho+.5,(q.y-C.y)/C.z+.5);
  // la cara: filas que nunca terminan de estar en su sitio
  vec2 cy=esB?uHb.xy:uHa.xy; float cara=smoothstep(cy.x-.004,cy.x+.004,Q.y)*smoothstep(cy.y+.004,cy.y-.004,Q.y)*smoothstep(.125,.095,abs(Q.x-.5)), bc=floor(Q.y*118.),lc=floor(Q.y*430.),tc=floor(uT*1.3+h(bc)*7.);
  float rc=h(bc*3.7+tc*.71+C.w),rd=h(bc*1.9+tc*1.3+C.w*5.); Q.x=mix(Q.x,.5+(Q.x-.5)*(.10+.55*rd)+(rd-.5)*.075,cara*step(.30,rc))+cara*(h(lc)-.5)*.010;
  float D=.0016+.010*c*(.3+cae)+.0035*est+.0015*cara; vec3 t0=vec3(0.),t1=t0,t2=t0;
  if(Q.x>.004&&Q.x<.996&&Q.y>0.&&Q.y<1.){ vec2 dx=dFdx(p)/C.z,dy=dFdy(p)/C.z; dx.x*=1.5; dy.x*=1.5;
    if(esB){t0=textureGrad(uB,Q-vec2(D,0),dx,dy).rgb;t1=textureGrad(uB,Q,dx,dy).rgb;t2=textureGrad(uB,Q+vec2(D,0),dx,dy).rgb;}
    else{t0=textureGrad(uA,Q-vec2(D,0),dx,dy).rgb;t1=textureGrad(uA,Q,dx,dy).rgb;t2=textureGrad(uA,Q+vec2(D,0),dx,dy).rgb;} }
  // contraluz
  float paso=.72+.5*n1(Q.y*2.3-uT*.16+C.w*3.); vec3 K=vec3(t0.r,t1.r,t2.r); K*=K*2.4; K=mix(vec3(dot(K,vec3(.3,.45,.25))),K,.34*(1.-.85*est))*vec3(.80,.90,1.08)*paso*uFrio;
  // la palabra: halo que tiñe la prenda + letra al rojo blanco
  float w=esB?0.:step(1.-uPal,r2*.6+r3*.4+.0001)*step(.001,uPal); vec2 l2=mix(vec2(t0.g,t1.g),vec2(t0.b,t1.b),w); l2*=l2; l2*=l2*200.; float l=mix(l2.y,l2.x,.35);
  float ha=.66*l/(1.+.56*l),le=smoothstep(38.,105.,l); vec3 Lz=(uTinta*ha*mix(1.,.45,le)+mix(uTinta,vec3(1.,.66,.40),.75)*le*1.45)*uLuz;
  float d=max(s,0.),ap=mix(1.,exp(-d/(.10+largo*.9)),est),v=uT*(.05+.30*r2)*uDir;
  float hebra=mix(1.,(.35+1.25*r3*r3+.5*r2)*(.80+.20*sin((p.x-v)*900.*(.4+r3)+b3))*(.62+.75*n1((p.x*uDir-v*uDir)*(3.+5.*r3)+b3*1.7)),est);
  vec3 col=(K*mix(1.,1.25,est)+Lz)*ap*hebra; float lum=max(K.r,max(K.g,K.b)),wt=smoothstep(0.,1.,uPal); col+=mix(vec3(.75,.80,.95)*.35,uTinta*.75,wt)*lum*est*ap*hebra;
  // paquetes de luz que recorren la fila mientras se estira
  float fz=fract(r3*3.+uT*(.10+.12*r2)); col+=(mix(vec3(.8,.85,1.)*.5,uTinta*.8,wt)+.25)*min(1.,(lum+Lz.r)*5.)*est*smoothstep(.012,0.,abs(d-largo*.9*fz))*step(.80,r3)*(1.-fz)*1.2;
  col*=mix(1.,step(.16,h(b3*1.31+uSem)),est*.9);
  // se marcha: la fila se vacía desde el cuerpo hacia fuera
  float fr=uIda*(1.+.9*r2)*(uAsp*.62+.55)-.12*r3; col*=mix(1.,smoothstep(fr-.30,fr+.04,s+.42*ancho),step(.001,uIda))*(1.-smoothstep(.86,1.,uIda));
  col*=(1.+cae*.7*c)*smoothstep(0.,.17,Q.y); o=vec4(col,1.);
}`;
export const FS_FIN = `#version 300 es
precision highp float; in vec2 u; out vec4 o; uniform sampler2D a,g; uniform float uT; float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
void main(){ vec3 c=texture(a,u).rgb*.94+texture(g,u).rgb*.80; float L=max(c.r,max(c.g,c.b)),t=1.-exp(-L*1.55); c=c/max(L,1e-5)*t; c+=pow(t,5.)*.24*(1.-c); c=pow(max(c,0.),vec3(1./2.2)); c=mix(c,c*c*(3.-2.*c),.45); vec2 q=u-.5; c*=1.-.5*dot(q,q); c+=(h(gl_FragCoord.xy+fract(uT)*61.)-.5)*.012; o=vec4(c,1.); }`;
const VS = `#version 300 es
layout(location=0) in vec2 q; out vec2 u; void main(){u=q*.5+.5;gl_Position=vec4(q,0.,1.);}`;
const FS_B = `#version 300 es
precision highp float; in vec2 u; out vec4 o; uniform sampler2D a; uniform vec2 d; uniform float k; void main(){ vec3 c=texture(a,u).rgb*.227; c+=(texture(a,u+d*1.385).rgb+texture(a,u-d*1.385).rgb)*.316; c+=(texture(a,u+d*3.231).rgb+texture(a,u-d*3.231).rgb)*.0703; o=vec4(c*k,1.); }`;
// por persona, en fracción de la imagen: altura del pecho (la palabra), principio y final de la cara
export const FIG = /*FIG*/[[0.4449, 0.6581, 0.7229], [0.4815, 0.6905, 0.7526], [0.3573, 0.5603, 0.615], [0.5233, 0.7466, 0.8106], [0.4049, 0.6079, 0.6732], [0.4098, 0.6131, 0.6769], [0.4341, 0.6435, 0.7109], [0.4918, 0.7073, 0.7684]]/**/;
export const PERSONAS = 8, TINTA = [1, 0.30, 0.045];
export const cargaGente = (base = './gente/', alPaso) => { let k = 0; return Promise.all(Array.from({ length: PERSONAS }, async (_, i) => { const r = await fetch(`${base}${i}.png`); if (!r.ok) throw new Error('falta la persona ' + i); const b = await createImageBitmap(await r.blob(), { imageOrientation: 'flipY', premultiplyAlpha: 'none', colorSpaceConversion: 'none' }); alPaso && alPaso(++k); return b; })); };
export function crearCuerpo({ canvas, w, h, gente, guarda = false }) {
  const gl = canvas.getContext('webgl2', { antialias: false, alpha: false, depth: false, stencil: false, preserveDrawingBuffer: guarda, powerPreference: 'high-performance' }); if (!gl) throw new Error('sin WebGL2');
  gl.getExtension('EXT_color_buffer_float'); gl.getExtension('EXT_color_buffer_half_float');
  const prog = (fs) => { const p = gl.createProgram(); for (const [t, s] of [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, fs]]) { const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(x)); gl.attachShader(p, x); } gl.linkProgram(p); const u = {}, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); for (let i = 0; i < n; i++) { const a = gl.getActiveUniform(p, i).name; u[a] = gl.getUniformLocation(p, a); } return { p, u }; };
  const P = { c: prog(FS), b: prog(FS_B), f: prog(FS_FIN) }; gl.bindVertexArray(gl.createVertexArray()); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  const par = (l, f = gl.LINEAR) => { for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, f], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v); };
  // todas las personas se suben a la gráfica al empezar: ningún relevo provoca un tirón
  const TX = gente.map((b) => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, b); gl.generateMipmap(gl.TEXTURE_2D); par(0, gl.LINEAR_MIPMAP_LINEAR); return t; });
  const T = (W, H) => { W = Math.max(1, W); H = Math.max(1, H); const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.R11F_G11F_B10F, W, H); par(); const f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); return { t, f, W, H }; };
  let R = null; const resize = (W, H) => { if (R) Object.values(R).forEach((r) => { gl.deleteTexture(r.t); gl.deleteFramebuffer(r.f); }); canvas.width = W; canvas.height = H; R = { e: T(W, H), a: T(W >> 2, H >> 2), b: T(W >> 2, H >> 2), c: T(W >> 4, H >> 4), d: T(W >> 4, H >> 4) }; };
  const tx = (p, n, i, t) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, t); gl.uniform1i(p.u[n], i); }, pasa = (p, d, f) => { gl.bindFramebuffer(gl.FRAMEBUFFER, d ? d.f : null); gl.viewport(0, 0, d ? d.W : canvas.width, d ? d.H : canvas.height); gl.useProgram(p.p); f(p); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); };
  const borra = (d, s, x, y, k) => pasa(P.b, d, (p) => { tx(p, 'a', 0, s.t); gl.uniform2f(p.u.d, x, y); gl.uniform1f(p.u.k, k); });
  // caja de la figura: x en fracción de pantalla; el punto Y_ANCLA de la figura (el pecho) cae en y; z = alto en pantallas
  const caja = (e, asp) => [e.x * asp, e.y + (0.5 - FIG[e.p][0]) * e.z, e.z, e.p];
  resize(w, h);
  return { gl, resize, canvas,
    frame(e) { const W = canvas.width, H = canvas.height, asp = W / H;
      pasa(P.c, R.e, (p) => { tx(p, 'uA', 0, TX[e.a.p]); tx(p, 'uB', 1, TX[(e.b || e.a).p]); const f = { uT: e.t % 4096, uAsp: asp, uCorte: e.corte || 0, uArr: e.arr || 0, uIda: e.ida || 0, uPal: e.pal || 0, uLuz: e.luz ?? 1, uFrio: e.frio ?? 1, uSem: e.sem || 0, uMez: e.b ? e.mez : 0, uDir: e.dir || 1 }; for (const k in f) gl.uniform1f(p.u[k], f[k]); gl.uniform3fv(p.u.uTinta, TINTA); gl.uniform4fv(p.u.uCa, caja(e.a, asp)); { const c = (q) => [FIG[q][1], FIG[q][2], 0, 0]; gl.uniform4fv(p.u.uHa, c(e.a.p)); gl.uniform4fv(p.u.uHb, c((e.b || e.a).p)); } gl.uniform4fv(p.u.uCb, caja(e.b || e.a, asp)); });
      borra(R.a, R.e, 1.6 / R.a.W, 0, 1); borra(R.b, R.a, 0, 1.6 / R.a.H, 1); borra(R.c, R.b, 2 / R.c.W, 0, 1); borra(R.d, R.c, 0, 2 / R.c.H, 0.5);
      gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.CONSTANT_COLOR); gl.blendColor(0.18, 0.18, 0.18, 1); borra(R.b, R.d, 1 / R.d.W, 0, 0.6); gl.disable(gl.BLEND);
      pasa(P.f, null, (p) => { tx(p, 'a', 0, R.e.t); tx(p, 'g', 1, R.b.t); gl.uniform1f(p.u.uT, e.t % 997); }); } };
}
