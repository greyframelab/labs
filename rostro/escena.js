// VØID_LOOM · ROSTRO — escena: una cabeza de laca negra en el vacío, luz que no se ve, un solo acento.
// La cara (ICT Face Model) se deforma en la gráfica: 53 expresiones mezcladas como morph targets, y encima
// el giro sobre el cuello, el temblor y lo que empuja bajo la piel. La piel lleva poros y arrugas
// procedurales que nacen con cada expresión (frente, entrecejo, patas de gallo, surco nasolabial).
import {
  WebGLRenderer, WebGLRenderTarget, HalfFloatType, Scene, Color, Mesh, PlaneGeometry, MeshBasicMaterial, DoubleSide, FrontSide, PMREMGenerator,
  PerspectiveCamera, SpotLight, MeshPhysicalMaterial, MeshStandardMaterial, MeshDepthMaterial, RGBADepthPacking, Vector2, Vector3, Vector4, Matrix3, Euler, Matrix4,
  AgXToneMapping, PCFSoftShadowMap,
  UnrealBloomPass, DataTexture, RGFormat, UnsignedByteType, NearestFilter, LinearFilter, LinearMipmapLinearFilter,
  ConeGeometry, ShaderMaterial, OrthographicCamera, CanvasTexture, LineSegments, LineBasicMaterial, AdditiveBlending, BufferGeometry, Float32BufferAttribute, Points, Object3D, DepthTexture,
} from './vendor/three-rostro.js';
import { cargarCara } from './cara.js';
import { ARKIT } from './rig.js';
import { ACENTOS } from './partitura.js';

export const SHOTS = {
  medio:  { pos: [0.5, 1.4, 12.0], look: [0, 1.2, 0], fov: 26, drift: 0.22 },
  macro:  { pos: [1.9, 1.75, 6.6], look: [0.25, 1.35, 1.6], fov: 24, drift: 0.12, follow: 0.9 },
  ojo:    { pos: [-1.6, 1.85, 6.4], look: [-0.45, 1.6, 1.7], fov: 22, drift: 0.1, follow: 0.9 },
  contra: { pos: [-2.4, -2.4, 10.5], look: [0, 1.5, 0], fov: 30, drift: 0.18 },
  perfil: { pos: [11.0, 1.2, 3.6], look: [0, 1.3, 0.8], fov: 25, drift: 0.2 },
  boca:   { pos: [1.2, 0.35, 7.6], look: [0, 0.45, 1.9], fov: 26, drift: 0.1, follow: 0.95 },
  lejos:  { pos: [0, 1.2, 15.0], look: [0, 1.1, 0], fov: 26, drift: -0.25 },
  // planos con movimiento propio: orb = giro alrededor de la cabeza (rad/s), sube = altura (u/s), zoom = el fondo se acerca y la cara no
  orbita: { pos: [-6.2, 1.7, 9.6], look: [0, 1.2, 0.4], fov: 25, drift: 0.1, orb: 0.2 },
  cenital:{ pos: [0.7, 9.4, 7.2], look: [0, 1.35, 0.5], fov: 26, drift: 0.3, orb: -0.07 },
  suelo:  { pos: [1.5, -4.2, 8.4], look: [0, 1.25, 0.5], fov: 28, drift: 0.12, sube: 0.45 },
  nuca:   { pos: [7.8, 2.6, -5.6], look: [0, 1.5, 0], fov: 27, drift: 0.12, orb: -0.24 },
  vertigo:{ pos: [0.3, 1.45, 13.0], look: [0, 1.3, 0.6], fov: 22, drift: 2.6, zoom: true },
  // cara a cara: a la altura de los ojos y acercándose despacio. Es el plano en el que te mira
  frente: { pos: [0.15, 1.5, 9.8], look: [0, 1.32, 1.2], fov: 28, drift: 0.34, follow: 0.75 },
  ojos:   { pos: [0.25, 1.72, 8.4], look: [0, 1.58, 1.5], fov: 15.5, drift: 0.2, follow: 0.95 },
};
// LUCES: cada familia de emociones tiene la suya. key: posición e intensidad de la principal · g: segunda luz · col: color de la segunda
const LUCES = {
  neutra:  { key: [-8.5, 7.5, 4.5, 80],  g: [6.5, 1.0, 8.5, 26],  col: 0xe9eef6 },
  abajo:   { key: [-8.5, 5.0, 2.0, 34],  g: [0.8, -5.2, 7.0, 95], col: 0xdfe9ff },   // miedo: la luz viene del suelo
  cenital: { key: [-2.5, 9.5, 7.5, 130], g: [4.5, -0.6, 9.5, 46], col: 0xbfd0ff },   // pena: cae de arriba y deja los ojos en sombra
  dura:    { key: [-8.0, 3.2, 7.4, 135], g: [6.5, 0.6, 7.6, 85],  col: null },        // rabia: dura, de lado, y el acento muerde el otro
  calida:  { key: [-5.0, 4.6, 8.5, 70],  g: [5.0, 2.0, 9.0, 50],  col: 0xffd2a0 },   // ternura: de frente, blanda y cálida
};
const LUZ_DE = {}; for (const [k, l] of Object.entries({
  abajo: 'MIEDO PÁNICO HORROR LOCURA NÁUSEA VÉRTIGO GRITO', cenital: 'TRISTEZA LLANTO ANGUSTIA AGOTAMIENTO VERGÜENZA DESESPERACIÓN SÚPLICA AGONÍA', dura: 'FURIA ODIO DOLOR ASCO DESPRECIO BURLA ARROGANCIA SOSPECHA',
  calida: 'ALEGRÍA EUFORIA TERNURA AMOR SERENIDAD ALIVIO ESPERANZA MARAVILLA ORGULLO GRATITUD DIVERSIÓN SATISFACCIÓN INSPIRACIÓN COMPLICIDAD ÉXTASIS RISA' })) for (const e of l.split(' ')) LUZ_DE[e] = k;
// MIRADA: cuánto te sostiene la mirada cada emoción (0 = la evita, 1 = no te suelta), pupila (0,2 cerrada – 0,65 abierta) y llanto
const MIRA = { FURIA: 1, ODIO: 1, 'SÚPLICA': 1, GRITO: 0.9, MIEDO: 0.8, HORROR: 0.9, 'PÁNICO': 0.45, LOCURA: 1, AMOR: 1, TERNURA: 1, COMPLICIDAD: 1, 'ALEGRÍA': 0.9, SORPRESA: 1, DESPRECIO: 0.9, ARROGANCIA: 1, SOSPECHA: 0.8, BURLA: 1, LLANTO: 0.7, TRISTEZA: 0.55, 'DESESPERACIÓN': 0.8, 'AGONÍA': 0.6, DOLOR: 0.5, GRATITUD: 1, ESPERANZA: 0.6, MARAVILLA: 0.7, CURIOSIDAD: 1, 'DIVERSIÓN': 1, RISA: 0.7, EUFORIA: 0.8, ORGULLO: 0.7, SERENIDAD: 0.8, 'SATISFACCIÓN': 0.7, 'VERGÜENZA': 0.25, 'ÉXTASIS': 0, 'VÉRTIGO': 0, AGOTAMIENTO: 0.4, ANGUSTIA: 0.5, REPOSO: 0.6 };
const PUPILA = { MIEDO: 0.62, HORROR: 0.64, 'PÁNICO': 0.62, AMOR: 0.6, TERNURA: 0.58, 'ÉXTASIS': 0.64, MARAVILLA: 0.6, SORPRESA: 0.58, 'SÚPLICA': 0.55, LLANTO: 0.5, TRISTEZA: 0.48, FURIA: 0.22, ODIO: 0.2, ASCO: 0.24, LOCURA: 0.2, DESPRECIO: 0.28, DOLOR: 0.3, GRITO: 0.3 };
const LLORA = { LLANTO: 1, TRISTEZA: 0.8, 'DESESPERACIÓN': 0.9, 'AGONÍA': 0.7, 'SÚPLICA': 0.7, ANGUSTIA: 0.45, GRATITUD: 0.4, ALIVIO: 0.35, DOLOR: 0.4 };
const NOSE = 4841, PIVOT = new Vector3(0, -1.5, -0.2);
const VS = 'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}';
const VSM = 'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}';

// --- deformación extra en la gráfica (después de las expresiones)
const VERT_HEAD = `
uniform mat3 uHeadR; uniform vec3 uPivot; uniform float uThrust, uTremor, uTime;
uniform float uStretch, uTwist, uMelt, uBulge;
float twistA(vec3 p){ return uTwist * 0.75 * smoothstep(-1.3, 3.6, p.y) * smoothstep(-1.95, -0.85, p.y); }
uniform vec4 uBump[6]; uniform float uBumpA[6];
varying vec3 vObj; varying vec3 vRest; varying float vDef;
float headW(vec3 p){ return smoothstep(-1.95, -0.85, p.y); }
float hash3(vec3 p){ return fract(sin(dot(p, vec3(12.9898, 78.233, 37.719))) * 43758.5453); }
`;
const VERT_NORMAL = `
#include <morphnormal_vertex>
{ float hw = headW(position); float tw = twistA(position); float c0 = cos(tw), s0 = sin(tw);
  objectNormal = vec3(objectNormal.x * c0 + objectNormal.z * s0, objectNormal.y, -objectNormal.x * s0 + objectNormal.z * c0);
  objectNormal = normalize(mix(objectNormal, uHeadR * objectNormal, hw)); }
`;
const VERT_POS = `
#include <morphtarget_vertex>
vObj = transformed; vRest = position;
{
  vec3 nn = normalize(normal);
  for (int b = 0; b < 6; b++) { vec3 d = transformed - uBump[b].xyz; transformed += nn * uBumpA[b] * exp(-dot(d, d) / (uBump[b].w * uBump[b].w)); }
  float fr = smoothstep(0.4, 1.6, position.z) * step(position.y, 3.0);
  transformed += nn * (hash3(floor(position * 9.0)) - 0.5) * sin(uTime * 53.0 + hash3(position) * 40.0) * uTremor * 0.012 * fr;
  // PLÁSTICA: el cráneo se estira, la cara se derrite, la materia se hincha y la cabeza se retuerce sobre su eje
  float hwP = headW(position), frP = smoothstep(-0.2, 1.2, position.z);
  transformed.y += (transformed.y - 1.9) * uStretch * 0.42 * smoothstep(1.5, 2.8, position.y);
  transformed.y += (transformed.y - 0.45) * uStretch * 0.14 * smoothstep(0.9, -0.6, position.y) * hwP;
  float mw = uMelt * smoothstep(2.1, -0.8, position.y) * frP * hwP;
  transformed.y -= mw * 0.75 * (0.75 + 0.25 * sin(position.x * 3.1 + 1.7)); transformed.z -= mw * 0.12;
  float bn = sin(position.x * 2.3 + uTime * 1.7) * sin(position.y * 1.9 - uTime * 1.3) * sin(position.z * 2.1 + uTime * 1.1);
  transformed += nn * uBulge * 0.22 * (0.4 + 0.6 * bn) * hwP;
  { float tw = twistA(position); float c1 = cos(tw), s1 = sin(tw); vec2 xz = vec2(transformed.x, transformed.z - 0.3);
    transformed.x = xz.x * c1 + xz.y * s1; transformed.z = 0.3 - xz.x * s1 + xz.y * c1; }
  vDef = length(transformed - position);   // cuánto se ha movido este punto de piel (expresión + plástica)
  float hw = headW(position);
  vec3 rp = uPivot + uHeadR * (transformed - uPivot) + vec3(0.0, 0.0, uThrust);
  transformed = mix(transformed, rp, hw);
}
`;
// --- piel: poros + arrugas que nacen con la expresión (bump procedural con derivadas de pantalla)
const COLS = 243, ROWS = 72;   // rejilla del código sobre la piel
const FRAG_SKIN_HEAD = `
#define COLS ${COLS}.0
#define ROWS ${ROWS}.0
varying vec3 vObj; uniform vec4 uWrk; uniform vec4 uWrk2; uniform float uPore; uniform float uScan, uScanK; uniform vec3 uScanCol; varying vec3 vRest; varying float vDef; uniform sampler2D tGl, tCar; uniform float uFino, uCode, uVec;
float h31(vec3 p){ p = fract(p * 0.1031); p += dot(p, p.zyx + 31.32); return fract((p.x + p.y) * p.z); }
float vnoise(vec3 p){ vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(h31(i), h31(i + vec3(1,0,0)), f.x), mix(h31(i + vec3(0,1,0)), h31(i + vec3(1,1,0)), f.x), f.y),
             mix(mix(h31(i + vec3(0,0,1)), h31(i + vec3(1,0,1)), f.x), mix(h31(i + vec3(0,1,1)), h31(i + vec3(1,1,1)), f.x), f.y), f.z); }
float g2(vec2 d, vec2 r){ return exp(-dot(d / r, d / r)); }
float segD(vec2 p, vec2 a, vec2 b){ vec2 pa = p - a, ba = b - a; return length(pa - ba * clamp(dot(pa, ba) / dot(ba, ba), 0.0, 1.0)); }
float skinM(vec3 p, out float det){   // devuelve las arrugas; en 'det', los poros. Se evalúa una vez y sirve para la piel y para el barniz
  float ax = abs(p.x), front = smoothstep(0.6, 1.8, p.z);
  float h = 0.0;
  // poros y textura fina (en la cara, más suave en el cráneo)
  det = (vnoise(p * 14.0) - 0.5) * 0.0015;
  if (uFino > 0.5) det += (vnoise(p * 60.0) - 0.5) * 0.0012 * uPore + (vnoise(p * 130.0) - 0.5) * 0.0005 * uPore;
  // frente: líneas horizontales al subir las cejas
  float fw = g2(vec2(p.x, p.y - 2.62), vec2(1.05, 0.42)) * front;
  h -= fw * uWrk.x * 0.017 * pow(abs(sin(p.y * 24.0 + vnoise(p * 3.0) * 2.5)), 6.0);
  // entrecejo: surcos verticales al fruncir
  // dos surcos cortos a ambos lados del centro
  float bw = g2(vec2(ax - 0.11, p.y - 1.98), vec2(0.05, 0.2)) * front;
  h -= bw * uWrk.y * 0.022;
  // rabillo del ojo: un pliegue suave y horizontal al apretar los ojos (sin líneas dibujadas)
  float cw = g2(vec2(ax - 1.02, p.y - 1.6), vec2(0.16, 0.08)) * smoothstep(0.9, 1.0, ax);
  h -= cw * uWrk.z * 0.012;
  // surco nasolabial: del ala de la nariz a la comisura
  float nd = segD(vec2(ax, p.y), vec2(0.36, 1.02), vec2(0.66, 0.22));
  h -= exp(-nd * nd / 0.0035) * uWrk.w * 0.022 * front;
  // arrugas de la nariz (asco, furia) y barbilla que se arruga
  h -= g2(vec2(p.x, p.y - 1.42), vec2(0.22, 0.1)) * uWrk2.x * 0.006 * pow(abs(sin(p.y * 26.0 + 0.8)), 3.0) * front;
  h -= g2(vec2(p.x, p.y + 0.35), vec2(0.35, 0.22)) * uWrk2.y * 0.012 * vnoise(p * 30.0) * front;
  // tendones del cuello en tensión
  h += g2(vec2(ax - 0.55, p.y + 1.35), vec2(0.12, 0.9)) * uWrk2.z * 0.028 * smoothstep(-0.5, 0.8, p.z);
  return h;
}
// CINE: pendiente exacta del relieve. dFdx trabaja en bloques de 2 × 2 píxeles y en la laca se ven como escalones
void skinG(vec3 p, float m, float d, out vec2 gm, out vec2 gd){
  const float e = 0.0015; float dx, dy, dz; float mx = skinM(p + vec3(e, 0.0, 0.0), dx), my = skinM(p + vec3(0.0, e, 0.0), dy), mz = skinM(p + vec3(0.0, 0.0, e), dz);
  vec3 Gm = vec3(mx, my, mz) - m, Gd = vec3(dx, dy, dz) - d, u = dFdx(p) / e, w = dFdy(p) / e; gm = vec2(dot(Gm, u), dot(Gm, w)); gd = vec2(dot(Gd, u), dot(Gd, w)); }
vec3 perturb(vec3 pos, vec3 n, vec2 dh){
  vec3 dx = dFdx(pos), dy = dFdy(pos);
  vec3 r1 = cross(dy, n), r2 = cross(n, dx); float det = dot(dx, r1) * (gl_FrontFacing ? 1.0 : -1.0);
  vec3 g = sign(det) * (dh.x * r1 + dh.y * r2); return normalize(abs(det) * n - g);
}
`;

// el busto se disuelve en el negro: cuello, hombros y pecho se apagan y se deshacen en grano (sin borde de corte)
const FRAG_BUSTO = `
float bustoFade(vec3 p){
  float y = smoothstep(-2.45, -0.95, p.y);                                   // de abajo hacia el cuello
  float lado = 1.0 - smoothstep(1.15, 2.4, abs(p.x)) * smoothstep(-0.55, -1.6, p.y); // hombros por los lados
  float atras = 1.0 - smoothstep(-0.2, -1.6, p.z) * smoothstep(-0.4, -1.8, p.y);   // espalda
  return clamp(y * lado * atras, 0.0, 1.0);
}
float ign(vec2 c){ return fract(52.9829189 * fract(dot(c, vec2(0.06711056, 0.00583715)))); }
`;
const DISOLVER = 'float bF = bustoFade(vObj); if (bF < ign(gl_FragCoord.xy) * 0.9) discard;';

// el ojo: esclera ahumada con venas, iris castaño de fibras, anillo oscuro y una pupila que se abre o se cierra con lo que siente
const OJO = `
float oh(vec2 p){ return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5453); }
float on(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(oh(i), oh(i + vec2(1, 0)), f.x), mix(oh(i + vec2(0, 1)), oh(i + vec2(1, 1)), f.x), f.y); }
vec3 ojoC(vec3 p, out vec3 e){
  vec3 c = vec3(sign(p.x) * 0.605, 1.66, 1.55), d = normalize(p - c); float r = acos(clamp(d.z, -1.0, 1.0)), a = atan(d.y, d.x);
  float R = 0.47, x = r / R, pu = uPupil; float dentro = smoothstep(1.06, 0.86, x);
  // fibras: finas y radiales, con pliegues; el ámbar rodea la pupila
  float ra = a * 22.0 + on(vec2(a * 5.0, x * 2.0)) * 2.4, fib = pow(on(vec2(ra, x * 1.6)), 1.6) * 0.6 + pow(on(vec2(ra * 2.7, x * 2.6 + 3.0)), 2.0) * 0.6;
  float cor = smoothstep(pu - 0.01, pu + 0.07, x), colla = 0.5 + 0.02 * sin(a * 13.0);
  vec3 ac = vec3(0.20, 0.135, 0.085) + uIris * 0.03;   // iris humano, castaño oscuro: lo único natural de la cara. El acento ya está en la luz
  vec3 ir = mix(vec3(0.135, 0.070, 0.030), ac * 0.20 + 0.003, smoothstep(colla - 0.12, colla + 0.16, x)) * (0.45 + 1.05 * fib) * smoothstep(1.0, 0.72, x) * cor;
  float v = smoothstep(0.62, 0.72, on(vec2(a * 7.0 + on(d.xy * 11.0) * 3.0, r * 5.0))) * smoothstep(0.6, 1.3, r);
  // la esclera nunca es blanca: ahumada, enrojecida hacia los lagrimales, y con la sombra del párpado encima
  float som = smoothstep(0.42, -0.05, d.y) * smoothstep(1.35, 0.55, r) * smoothstep(-0.75, -0.2, d.y);
  vec3 es = mix(vec3(0.155, 0.148, 0.140), vec3(0.15, 0.040, 0.032), clamp(v * 0.55 + smoothstep(0.75, 1.25, r) * (0.35 + 0.5 * uAgua), 0.0, 1.0)) * (0.18 + 0.95 * som) * mix(0.25, 1.0, smoothstep(0.92, 1.16, x));
  ir *= 0.35 + 0.75 * smoothstep(0.36, -0.12, d.y);
  e = mix(es * 0.20, ir * 0.18, dentro); return mix(es, ir, dentro);
}
`;
function inyectar(mat, U, piel, ojo = false, cine = false) {
  mat.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, U);
    s.vertexShader = VERT_HEAD + s.vertexShader
      .replace('#include <morphnormal_vertex>', VERT_NORMAL)
      .replace('#include <morphtarget_vertex>', VERT_POS);
    const pre = (cine ? '#define CINE\n' : '') + (piel ? FRAG_SKIN_HEAD : 'varying vec3 vObj;\n') + FRAG_BUSTO;
    let fs = pre + s.fragmentShader.replace('void main() {', 'void main() {\n' + DISOLVER);
    if (piel) fs = fs.replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nvec3 nLisa = normal; float hDet, hMac = skinM(vObj, hDet); \n#ifdef CINE\nvec2 gMac, gDet; skinG(vObj, hMac, hDet, gMac, gDet);\n#else\nvec2 gMac = vec2(dFdx(hMac), dFdy(hMac)), gDet = vec2(dFdx(hDet), dFdy(hDet));\n#endif\nnormal = perturb(-vViewPosition, normal, gMac + gDet);')
      // el barniz también se arruga con la cara (antes era liso y se comía la expresión); el brillo tiene huellas y zonas más mates
      .replace('#include <clearcoat_normal_fragment_maps>', '#include <clearcoat_normal_fragment_maps>\n#ifdef USE_CLEARCOAT\nclearcoatNormal = normalize(mix(nLisa, perturb(-vViewPosition, nLisa, gMac + 0.22 * gDet), 0.85));\n#endif')
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = clamp(roughnessFactor * (0.72 + 0.62 * vnoise(vObj * 3.1) + 0.3 * vnoise(vObj * 21.0)), 0.12, 0.7);');
    if (ojo) fs = 'varying vec3 vRest; uniform vec3 uIris; uniform float uPupil, uAgua, uTime;\n' + OJO + fs
      .replace('#include <color_fragment>', '#include <color_fragment>\nvec3 oE; diffuseColor.rgb = ojoC(vRest, oE);')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += oE;');
    // además del grano, la luz se apaga hacia abajo: un fundido, no un corte
    if (fs.includes('#include <dithering_fragment>')) fs = fs.replace('#include <dithering_fragment>', '#include <dithering_fragment>\ngl_FragColor.rgb *= bF * bF;');
    // FX · LÁSER: una línea de luz del acento recorre la piel de arriba abajo (y deja una estela tenue encima)
    if (piel) fs = fs.replace('gl_FragColor.rgb *= bF * bF;', 'gl_FragColor.rgb *= bF * bF;\n{ float dS = (vObj.y - uScan) / 0.016; float tr = vObj.y > uScan ? exp(-(vObj.y - uScan) / 0.3) * 0.08 : 0.0; gl_FragColor.rgb += uScanCol * uScanK * (2.2 * exp(-dS * dS) + tr) * bF; }\n'
      // VISTA CÓDIGO: la piel es el código que la mueve. Proyección cilíndrica en reposo: el texto va pegado a la piel y se estira, se retuerce y se derrite con ella
      + '{ gl_FragColor.rgb *= 1.0 - 0.55 * uVec; if (uCode > 0.002) { float ang = atan(vRest.x, vRest.z - 0.3); vec2 cu = vec2(ang / 6.2831853 + 0.5, (vRest.y + 1.0) / 4.8);'
      + ` float ox = abs(vRest.x) - 0.605, cara = smoothstep(0.9, 1.3, vRest.z) * max(exp(-(ox * ox * 5.0 + (vRest.y - 1.66) * (vRest.y - 1.66) * 9.0)), exp(-(vRest.x * vRest.x * 2.6 + (vRest.y - 0.38) * (vRest.y - 0.38) * 7.0)));  // ojos y boca, casi limpios: la expresión se lee por encima del código
 vec2 qc = vec2(cu.x * COLS, (1.0 - cu.y) * ROWS); float gc = 0.0;
 if (qc.y > 0.0 && qc.y < ROWS) { vec2 info = texelFetch(tCar, ivec2(min(qc, vec2(COLS, ROWS) - 0.5)), 0).rg; float id = floor(info.r * 255.0 + 0.5); vec2 GR = vec2(16.0, 8.0);
 vec2 gx = dFdx(cu) * vec2(COLS, -ROWS), gy = dFdy(cu) * vec2(COLS, -ROWS); gx *= min(1.0, 0.6 / max(length(gx), 1e-4)); gy *= min(1.0, 0.6 / max(length(gy), 1e-4));
 gc = textureGrad(tGl, (vec2(mod(id, 16.0), floor(id / 16.0)) + fract(qc)) / GR, gx / GR, gy / GR).r * info.g; } float act = smoothstep(0.004, 0.11, vDef); vec3 ink = mix(vec3(0.82, 0.86, 0.9), uScanCol * 1.4, 0.35 + 0.65 * act);`
      + ' gl_FragColor.rgb = gl_FragColor.rgb * (1.0 - 0.3 * uCode) + ink * gc * (0.05 + 0.42 * act * act + 0.26 * act) * uCode * (1.0 - 0.75 * cara) * bF * bF; } }');
    s.fragmentShader = fs;
  };
  mat.customProgramCacheKey = () => (cine ? 'cine-' : '') + 'rostro-' + (piel ? 'piel' : ojo ? 'ojo' : 'otro');
}

export async function crearEscena(canvas, accentHex, base = './assets/', { msaa = 4, preservar = true, cine = false } = {}) {
  // cine: para tools/pelicula.html. Nada de lo que hace cabe en directo: relieve exacto, óptica a resolución completa y varias exposiciones por fotograma
  // preservar: la consola lo necesita para CAPTURA; la salida no (y le ahorra una copia a pantalla completa por frame)
  const r = new WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance', preserveDrawingBuffer: preservar });
  r.toneMapping = AgXToneMapping; r.toneMappingExposure = 1.15; r.shadowMap.enabled = true; r.shadowMap.type = PCFSoftShadowMap;
  const sc = new Scene(); sc.background = new Color(0);
  const accent = new Color(accentHex);

  // entorno: estudio negro con tiras de luz (reflejos en líneas, nunca un gris general)
  const envS = new Scene(); envS.background = new Color(0);
  // cada panel tiene el centro caliente y cae hacia los bordes, como una ventana de luz de plató: plano se reflejaba como una pegatina gris
  const strip = (w, h, x, y, z, col, k) => { const m = new Mesh(new PlaneGeometry(w, h), new ShaderMaterial({ side: DoubleSide, uniforms: { uC: { value: new Color(col).multiplyScalar(k) } }, vertexShader: VSM, fragmentShader: 'uniform vec3 uC; varying vec2 v; void main(){ vec2 e = smoothstep(0.0, 0.22, v) * smoothstep(1.0, 0.78, v); vec2 c = (v - vec2(0.5, 0.62)) * vec2(3.6, 2.5); gl_FragColor = vec4(uC * e.x * e.y * (0.1 + 1.15 * exp(-dot(c, c))), 1.0); }' })); m.position.set(x, y, z); m.lookAt(0, 0, 0); envS.add(m); return m; };
  strip(3.2, 7, -6.5, 3, 6, 0xffffff, 2.2);
  strip(0.22, 9, -4, 2, 7, 0xffffff, 4);
  strip(9, 0.5, 0, 7, 3, 0xffffff, 2);
  strip(1.1, 5.5, 5.6, 1.4, 7.2, 0xe9eef6, 1.1);   // brillo largo por el lado oscuro: dibuja el labio, la nariz y el ojo
  const accStrip = strip(0.25, 8, 7, 1, -4, accent, 5);
  const pm = new PMREMGenerator(r);
  const envCache = new Map();
  const bakeEnv = () => { const k = accent.getHexString(); let tex = envCache.get(k); if (!tex) { tex = pm.fromScene(envS, 0.02).texture; envCache.set(k, tex); } sc.environment = tex; };
  bakeEnv();

  const cam = new PerspectiveCamera(26, 16 / 9, 0.1, 100);
  const key = new SpotLight(0xf2efe9, 80, 40, 0.3, 0.95, 1.6);
  key.position.set(-8.5, 7.5, 4.5); key.target.position.set(0, 1.4, 0); key.castShadow = true;
  key.shadow.mapSize.set(cine ? 4096 : 2048, cine ? 4096 : 2048); key.shadow.bias = -0.0003; key.shadow.normalBias = 0.015; key.shadow.camera.near = 4; key.shadow.camera.far = 22;
  const rimA = new SpotLight(accent, 160, 40, 0.5, 0.8, 1.5); rimA.position.set(7.5, 4.5, -7); rimA.target.position.set(0, 1.2, 0.5);
  const rimB = new SpotLight(accent, 60, 40, 0.5, 0.8, 1.5); rimB.position.set(-8, 1.5, -6); rimB.target.position.set(0, 1.0, 0.5);
  const sweep = new SpotLight(0xffffff, 0, 30, 0.16, 0.6, 1.4); sweep.position.set(0, 1.5, 9); sweep.target.position.set(0, 1.4, 1.5);
  const gesto = new SpotLight(0xffffff, 0, 40, 0.42, 1, 1.5); sc.add(gesto, gesto.target);   // luz de la emoción (ver LUCES)
  sc.add(key, key.target, rimA, rimA.target, rimB, rimB.target, sweep, sweep.target);

  // FX · ATMÓSFERA: conos de luz (niebla iluminada) y polvo flotando en el haz
  // la niebla va en su propia escena, a media resolución y sin antialias: con él, en una gráfica integrada se comía medio fotograma
  const atmos = new Object3D(); sc.add(atmos); const scHaz = new Scene(), uZ = { value: null };
  const coneMat = (col, k) => new ShaderMaterial({
    uniforms: { uCol: { value: new Color(col) }, uK: { value: k }, uT: { value: 0 }, uLen: { value: 1 }, tZ: uZ },
    vertexShader: 'varying vec3 vP; varying vec3 vN; varying vec3 vV; void main(){ vP = position; vec4 mv = modelViewMatrix * vec4(position, 1.0); vN = normalize(normalMatrix * normal); vV = normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }',
    fragmentShader: `uniform vec3 uCol; uniform float uK, uT, uLen; uniform sampler2D tZ; varying vec3 vP; varying vec3 vN; varying vec3 vV;
      void main(){
        if (texelFetch(tZ, min(ivec2(gl_FragCoord.xy * 2.0), textureSize(tZ, 0) - 1), 0).r < gl_FragCoord.z) discard;   // detrás de la cabeza
        float a = clamp(0.5 - vP.y / uLen, 0.0, 1.0);          // 0 en el foco, 1 al final del cono
        float edge = pow(abs(dot(vN, vV)), 2.6);                 // bordes muy suaves: el haz no tiene silueta
        vec3 q = vP * 1.7 + vec3(0.0, -uT * 0.32, uT * 0.13); float fog = 0.775 + 0.225 * sin(q.x + 1.3 * sin(q.y * 0.8)) * sin(q.y + 1.1 * sin(q.z * 1.1 + 2.0));   // niebla en ondas: sin ruido por píxel
        gl_FragColor = vec4(uCol * uK * edge * fog * smoothstep(0.0, 0.15, a) * (1.0 - a * 0.6) * smoothstep(1.0, 0.45, a), 1.0); // se apaga antes de acabar: sin borde circular al final
      }`,
    transparent: true, depthWrite: false, depthTest: false, blending: AdditiveBlending, side: DoubleSide,
  });
  const haz = (from, to, radio, col, k) => {
    const L = from.distanceTo(to); const g = new ConeGeometry(radio, L, 48, 1, true); const m = coneMat(col, k); m.uniforms.uLen.value = L;
    const c = new Mesh(g, m); c.position.copy(from).add(to).multiplyScalar(0.5); c.lookAt(to); c.rotateX(-Math.PI / 2); c.renderOrder = 2; scHaz.add(c); return c; // la punta del cono, en el foco
  };
  const hazKey = haz(new Vector3(-8.5, 7.5, 4.5), new Vector3(1.5, -1.5, -1), 3.4, 0xf2efe9, 0.038);
  const hazRim = haz(new Vector3(7.5, 4.5, -7), new Vector3(-1.2, 0.2, 1.8), 3.0, accent, 0.075);
  const NP = 900, pp = new Float32Array(NP * 3), ps = new Float32Array(NP);
  for (let i = 0; i < NP; i++) { pp[i * 3] = (Math.random() - 0.5) * 12; pp[i * 3 + 1] = (Math.random() - 0.3) * 9; pp[i * 3 + 2] = (Math.random() - 0.5) * 10; ps[i] = Math.random(); }
  const pg = new BufferGeometry(); pg.setAttribute('position', new Float32BufferAttribute(pp, 3)); pg.setAttribute('aS', new Float32BufferAttribute(ps, 1));
  const polvoMat = new ShaderMaterial({
    uniforms: { uT: { value: 0 }, uCol: { value: new Color(0xf2efe9) }, uPx: { value: 1 } },
    vertexShader: `attribute float aS; uniform float uT, uPx; varying float vA;
      void main(){ vec3 p = position; p.y += mod(uT * (0.05 + aS * 0.08) + aS * 9.0, 9.0) - 4.5; p.x += sin(uT * 0.3 + aS * 30.0) * 0.3;
        // solo brilla dentro del haz de la clave (de arriba a la izquierda hacia el centro)
        vec3 d = normalize(vec3(10.0, -9.0, -5.5)); vec3 o = vec3(-8.5, 7.5, 4.5); vec3 q = p - o; float along = dot(q, d); float dist = length(q - d * along);
        vA = smoothstep(along * 0.34 + 0.2, along * 0.12, dist) * (0.35 + 0.65 * aS);
        vec4 mv = modelViewMatrix * vec4(p, 1.0); gl_Position = projectionMatrix * mv; gl_PointSize = uPx * (1.2 + aS * 2.2) * (6.0 / -mv.z); }`,
    fragmentShader: 'uniform vec3 uCol; varying float vA; void main(){ vec2 c = gl_PointCoord - 0.5; float a = smoothstep(0.5, 0.0, length(c)) * vA; gl_FragColor = vec4(uCol * a * 0.75, 1.0); }',
    transparent: true, depthWrite: false, blending: AdditiveBlending,
  });
  const polvo = new Points(pg, polvoMat); polvo.renderOrder = 3; atmos.add(polvo);

  const NE = 1100, eo = new Float32Array(NE * 3), ev = new Float32Array(NE * 4); let sm0 = 7; const ar = () => { sm0 = (sm0 * 16807) % 2147483647; return sm0 / 2147483647; };
  for (let i = 0; i < NE; i++) { const a = ar() * 6.283, y = ar() * 2 - 1, q = Math.sqrt(1 - y * y); const d = [Math.cos(a) * q, y, -0.25 - Math.abs(Math.sin(a) * q) * 0.75]; eo.set([d[0] * 1.35, 1.5 + d[1] * 1.7, d[2] * 1.3], i * 3); const v = 0.6 + 3.4 * ar() ** 3; ev.set([d[0] * v, d[1] * v + 0.4, d[2] * v * 0.6 + 0.5 * (ar() - 0.3), ar()], i * 4); }
  const eg = new BufferGeometry(); eg.setAttribute('position', new Float32BufferAttribute(eo, 3)); eg.setAttribute('aV', new Float32BufferAttribute(ev, 4));
  const esqMat = new ShaderMaterial({ uniforms: { uE: { value: 99 }, uK: { value: 0 }, uCol: { value: accent }, uPx: { value: 1 }, uT: { value: 0 } },
    vertexShader: `attribute vec4 aV; uniform float uE, uK, uPx, uT; varying float vA; varying float vB; void main(){ float e = uE - aV.w * 0.06, fr = (1.0 - exp(-max(e, 0.0) * 2.6)) / 2.6; vec3 p = position + aV.xyz * fr * 1.7; p.y -= 0.35 * e * e; p += 0.10 * vec3(sin(uT * 1.3 + aV.w * 90.0), cos(uT * 1.1 + aV.w * 70.0), 0.0) * fr;
      vA = step(0.0, e) * exp(-e / (0.35 + 0.9 * aV.w)) * uK * (0.55 + 0.45 * sin(uT * (14.0 + 30.0 * aV.w) + aV.w * 50.0)); vB = aV.w; vec4 mv = modelViewMatrix * vec4(p, 1.0); gl_Position = projectionMatrix * mv; gl_PointSize = uPx * (1.1 + 3.2 * aV.w * aV.w) * 9.0 / -mv.z; }`,
    fragmentShader: 'uniform vec3 uCol; varying float vA; varying float vB; void main(){ float a = smoothstep(0.5, 0.1, length(gl_PointCoord - 0.5)); gl_FragColor = vec4(mix(uCol, vec3(1.0), 0.25 + 0.4 * vB) * a * vA * 2.2, 1.0); }', transparent: true, depthWrite: false, blending: AdditiveBlending });
  const esquirlas = new Points(eg, esqMat); esquirlas.frustumCulled = false; esquirlas.renderOrder = 3; sc.add(esquirlas);

  const cara = await cargarCara(base);
  const U = { tGl: { value: null }, tCar: { value: null }, uFino: { value: 1 }, uCode: { value: 0 }, uVec: { value: 0 }, uScan: { value: -9 }, uScanK: { value: 0 }, uScanCol: { value: new Color(accentHex) }, uStretch: { value: 0 }, uTwist: { value: 0 }, uMelt: { value: 0 }, uBulge: { value: 0 }, uHeadR: { value: new Matrix3() }, uPivot: { value: PIVOT.clone() }, uThrust: { value: 0 }, uTremor: { value: 0 }, uTime: { value: 0 },
    uBump: { value: Array.from({ length: 6 }, () => new Vector4(0, 0, -99, 0.3)) }, uBumpA: { value: new Array(6).fill(0) },
    uWrk: { value: new Vector4() }, uWrk2: { value: new Vector4() }, uPore: { value: 1 },
    uIris: { value: new Color(accentHex) }, uPupil: { value: 0.38 }, uAgua: { value: 0 } };
  const piel = new MeshPhysicalMaterial({ color: 0x030303, roughness: 0.34, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.12, specularIntensity: 1, envMapIntensity: 1 });
  const interior = new MeshStandardMaterial({ color: 0x000000, roughness: 1, metalness: 0, envMapIntensity: 0 });
  const dientes = new MeshPhysicalMaterial({ color: 0x0b0a0a, roughness: 0.3, clearcoat: 0.6, clearcoatRoughness: 0.15, envMapIntensity: 0.3, specularIntensity: 0.5 });
  const ojos = new MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.35, specularIntensity: 0.4, clearcoat: 1, clearcoatRoughness: 0.02, envMapIntensity: 1.2 });
  inyectar(piel, U, true, false, cine); [interior, dientes].forEach(m => inyectar(m, U, false)); inyectar(ojos, U, false, true);
  interior.onBeforeCompile = ((prev) => (s) => { prev(s); s.fragmentShader = s.fragmentShader.replace('#include <dithering_fragment>', '#include <dithering_fragment>\ngl_FragColor.rgb *= 0.15;'); })(interior.onBeforeCompile);
  interior.customProgramCacheKey = () => 'rostro-interior';
  const mesh = new Mesh(cara.geometry, [piel, interior, dientes, ojos]);
  mesh.castShadow = mesh.receiveShadow = true;
  const depth = new MeshDepthMaterial({ depthPacking: RGBADepthPacking }); inyectar(depth, U, false); mesh.customDepthMaterial = depth;
  mesh.morphTargetInfluences = new Array(cara.nTargets).fill(0);
  mesh.frustumCulled = false;
  sc.add(mesh);
  const idx = ARKIT.map(n => cara.names[n]);

  // ---------------------------------------------------------------- VISTA CÓDIGO
  // Un lienzo de 72 renglones que envuelve la cabeza: cada altura lleva el código de lo que mueve esa zona
  // (cejas arriba, ojos, mejillas y nariz, boca, mandíbula; el cuello lleva el giro; el cráneo, la emoción y la plástica).
  // La cabeza lleva una rejilla de letras (un índice por casilla) y un alfabeto dibujado una sola vez: en cada cambio
  // solo viajan 35 KB a la gráfica. Antes se redibujaba y se subía un lienzo de 2048 × 1152, y se notaba el tirón.
  const ALFABETO = Array.from({ length: 95 }, (_, i) => String.fromCharCode(32 + i)).join('') + 'ØΔΣÁÉÍÓÚÑáéíóúñ·';
  const IDX = Object.fromEntries([...ALFABETO].map((c, i) => [c, i]));
  try { await Promise.race([document.fonts.load('500 55px "JetBrains Mono"', 'Mx0'), new Promise((k) => setTimeout(k, 2500))]); } catch (e) { /* sin la tipografía, la del sistema */ }
  { const GW = 34, GH = 64, lz = document.createElement('canvas'); lz.width = GW * 16; lz.height = GH * 8; const cx = lz.getContext('2d');
    cx.fillStyle = '#000'; cx.fillRect(0, 0, lz.width, lz.height); cx.fillStyle = '#fff'; cx.font = '500 55px "JetBrains Mono", "DejaVu Sans Mono", monospace'; cx.textBaseline = 'alphabetic';
    [...ALFABETO].forEach((c, i) => cx.fillText(c, (i % 16) * GW, ((i >> 4) + 0.82) * GH));
    const tg = new CanvasTexture(lz); tg.flipY = false; tg.minFilter = LinearMipmapLinearFilter; tg.anisotropy = Math.min(8, r.capabilities.getMaxAnisotropy()); U.tGl.value = tg; }
  const letras = new Uint8Array(COLS * ROWS * 2), codeTex = new DataTexture(letras, COLS, ROWS, RGFormat, UnsignedByteType); codeTex.minFilter = codeTex.magFilter = NearestFilter; U.tCar.value = codeTex;
  const zona = (y) => y > 2.45 ? 'craneo' : y > 1.86 ? 'ceja' : y > 1.3 ? 'ojo' : y > 0.64 ? 'mejilla' : y > 0.2 ? 'boca' : y > -0.25 ? 'mandibula' : 'cuello';
  const DE = {
    ceja: ARKIT.filter(n => /^brow/.test(n)), ojo: ARKIT.filter(n => /^eye|^Pupil/.test(n)), mejilla: ARKIT.filter(n => /^cheek|^nose/.test(n)),
    boca: ARKIT.filter(n => /^mouth/.test(n) && !/Close|ShrugLower|LowerDown/.test(n)), mandibula: ARKIT.filter(n => /^jaw|mouthClose|mouthShrugLower|mouthLowerDown/.test(n)),
    cuello: ['pitch', 'yaw', 'roll', 'thrust', 'tremor'], craneo: ['stretch', 'twist', 'melt', 'bulge'],
  };
  const rowY = (i) => 3.8 - 4.8 * (i + 0.5) / ROWS;
  const filas = new Array(ROWS).fill(null), GLIFOS = '01{}[]();=+-*/<>#ØΔΣ%&|^~$@:._';
  let codeC = {}, codeEmo = '', codeTick = -1, codeOn = false;
  const fmt = (v) => (v < 0 ? '' : ' ') + (+v || 0).toFixed(2);
  function fila(i, t) {
    const z = zona(rowY(i)), lista = DE[z], segs = []; let n = 0, k = i * 3;
    const push = (s, bright) => { segs.push([n, s, bright]); n += s.length; };
    while (n < COLS) {
      if (z === 'craneo' && k % 5 === 0) { push('emocion = ', 0); push('"' + codeEmo + '"', 1); push(';  ', 0); }
      else if (z === 'craneo' && k % 5 === 2) { push('t = ', 0); push(t.toFixed(3), 1); push(';  ', 0); }
      else { const nm = lista[k % lista.length]; push(nm + ' =', 0); push(fmt(codeC[nm]), 1); push(';  ', 0); }
      k++;
    }
    return segs;
  }
  function basura(i) { let s = ''; for (let j = 0; j < COLS; j++) s += GLIFOS[(Math.random() * GLIFOS.length) | 0]; return [[0, s, 1]]; }
  function pintarCodigo(t, mAge) {
    letras.fill(0);
    const sc = U.uScan.value, rees = mAge < 0.9;
    for (let i = 0; i < ROWS; i++) {
      const y = rowY(i);
      // en cada cambio de expresión el código se reescribe con el láser: arriba ya nuevo, en la línea basura, debajo el de antes
      if (!rees || y > sc + 0.14 || !filas[i]) filas[i] = fila(i, t); else if (y > sc - 0.14) filas[i] = basura(i);
      for (const [x, s, b] of filas[i]) for (let j = 0; j < s.length && x + j < COLS; j++) { const o = (i * COLS + x + j) * 2; letras[o] = IDX[s[j]] || 0; letras[o + 1] = b ? 255 : 108; }
    }
    codeTex.needsUpdate = true;
  }

  // ---------------------------------------------------------------- VISTA VECTORES
  // Cada punto de piel traza una línea de luz desde donde estaría en reposo hasta donde está (amplificado):
  // la emoción se ve como un campo de fuerzas que sale de la cara.
  const vecMesh = (() => {
    const g0 = cara.geometry, P0 = g0.attributes.position.array, N0 = g0.attributes.normal.array, I0 = g0.index.array;
    const piel0 = g0.groups.find(gr => gr.materialIndex === 0), usado = new Uint8Array(cara.N);
    for (let j = piel0.start; j < piel0.start + piel0.count; j++) usado[I0[j]] = 1;
    const sel = []; for (let i = 0; i < cara.N; i += 5) if (usado[i] && P0[i * 3 + 1] > -0.9) sel.push(i);
    const n = sel.length, pos = new Float32Array(n * 6), nor = new Float32Array(n * 6), end = new Float32Array(n * 2);
    sel.forEach((v, j) => { for (let e = 0; e < 2; e++) { for (let c = 0; c < 3; c++) { pos[(j * 2 + e) * 3 + c] = P0[v * 3 + c]; nor[(j * 2 + e) * 3 + c] = N0[v * 3 + c]; } end[j * 2 + e] = e; } });
    const g = new BufferGeometry(); g.setAttribute('position', new Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new Float32BufferAttribute(nor, 3)); g.setAttribute('aEnd', new Float32BufferAttribute(end, 1));
    g.morphAttributes.position = g0.morphAttributes.position.map(a => { const d = new Float32Array(n * 6); sel.forEach((v, j) => { for (let e = 0; e < 2; e++) for (let c = 0; c < 3; c++) d[(j * 2 + e) * 3 + c] = a.array[v * 3 + c]; }); return new Float32BufferAttribute(d, 3); });
    g.morphTargetsRelative = true; g.computeBoundingSphere(); g.boundingSphere.radius *= 3;
    const m = new LineBasicMaterial({ color: 0xffffff, transparent: true, depthWrite: false, blending: AdditiveBlending });
    m.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, U, { uAmp: { value: 3.2 }, uVcol: { value: accent } });
      s.vertexShader = VERT_HEAD + 'attribute float aEnd; uniform float uAmp; varying float vL; varying float vE;\n' + s.vertexShader.replace('#include <morphtarget_vertex>', VERT_POS + `
{ vec3 r0 = position + normalize(normal) * 0.012; float hw0 = headW(position);
  vec3 rr = mix(r0, uPivot + uHeadR * (r0 - uPivot) + vec3(0.0, 0.0, uThrust), hw0);
  vec3 dl = transformed - rr; vL = length(dl); vE = aEnd;
  vec3 nr = normalize(uHeadR * normal); transformed = rr + (dl * uAmp * 0.6 + nr * min(vL, 0.4) * uAmp * 0.55) * aEnd; } // hacia fuera: un campo que sale de la piel`);
      s.fragmentShader = 'varying float vL; varying float vE; uniform float uVec; uniform vec3 uVcol;\n' + s.fragmentShader.replace('#include <opaque_fragment>', `#include <opaque_fragment>
  { float k = smoothstep(0.006, 0.16, vL); vec3 c = mix(vec3(0.75, 0.8, 0.85) * 0.05, uVcol * 3.0 + vec3(0.5), clamp(vE, 0.0, 1.0) * sqrt(clamp(vE, 0.0, 1.0)) * k);
    gl_FragColor = vec4(c * k * mix(0.02, 1.6, vE * vE) * uVec, 1.0); }`);
    };
    m.customProgramCacheKey = () => 'rostro-vectores';
    const L = new LineSegments(g, m); L.morphTargetInfluences = mesh.morphTargetInfluences; L.frustumCulled = false; L.renderOrder = 4; L.visible = false;
    sc.add(L); return L;
  })();
  let suave = 1, vista = 'auto', vCode = 0, vVec = 0, vAuto = 'normal', vAutoKey = null, lastV = -1;

  // ---------------------------------------------------------------- COMPOSICIÓN
  // Cuatro pasadas a pantalla completa (antes eran doce, todas con antialias ×4):
  //  1 escena, con antialias → 2 óptica y recorte → 3 brillos y estela → 4 acabado, ya a la resolución de salida
  // Lo borroso (óptica, destellos, halo) se calcula en pequeño: no se distingue y cuesta una fracción.
  const Q = { k: 1, opt: true, brillo: true, fino: true };
  const RT = (o = {}) => { const t = new WebGLRenderTarget(16, 16, Object.assign({ type: HalfFloatType, depthBuffer: false }, o)); t.texture.generateMipmaps = false; return t; };
  const rtEsc = RT({ depthBuffer: true, samples: msaa }); rtEsc.depthTexture = new DepthTexture(16, 16); uZ.value = rtEsc.depthTexture;
  const rtOpt = RT(), rtA = RT(), rtMed = RT(), rtHaz = RT(), rtDes = RT(), ghostRT = RT(); let rtE = RT(), rtE0 = RT();
  const blitCam = new OrthographicCamera(-1, 1, 1, -1, 0, 1), blitScene = new Scene(), blitQ = new Mesh(new PlaneGeometry(2, 2)); blitQ.frustumCulled = false; blitScene.add(blitQ);
  const paso = (uniforms, fragmentShader) => new ShaderMaterial({ uniforms, vertexShader: VS, fragmentShader, depthTest: false, depthWrite: false });
  const dibujar = (m, dest) => { blitQ.material = m; r.setRenderTarget(dest); r.render(blitScene, blitCam); };
  // ÓPTICA (media resolución): sombra de contacto en a (cuencas, aletas de la nariz, comisuras) y desenfoque de objetivo en rgb. El foco va a los ojos
  const uResI = { value: new Vector2(16, 9) }, uF = { value: 10 }, uAo = { value: 1 }, uP = { value: new Vector2(1, 1) };
  const optU = { uF, uA: uAo, uP };
  const OPTICA = `uniform sampler2D tDiffuse, tZ; uniform vec2 uRes, uP; uniform float uF, uA; varying vec2 v;
      float z(vec2 u){ float d = texture2D(tZ, u).r; return 10.0 / (100.0 - d * 99.9); }                       // cerca 0,1 · lejos 100
      float coc(float zz){ return clamp((abs(zz - uF) - 0.3) / max(zz, 1.0) * 62.0 * uA, 0.0, 9.0) * uRes.y / 1080.0; }
  `;
  const mOpt = paso({ tDiffuse: { value: rtEsc.texture }, tZ: { value: rtEsc.depthTexture }, uRes: uResI, uF, uA: uAo, uP }, OPTICA + `
      float ig(vec2 c){ return fract(52.9829189 * fract(dot(c, vec2(0.06711056, 0.00583715)))); }
      void main(){ float z0 = z(v), g = ig(gl_FragCoord.xy) * 6.2832, c0 = coc(z0); vec3 c = min(texture2D(tDiffuse, v).rgb, vec3(3.0));   // tope: un píxel suelto muy brillante no deja un punto
        float oc = 0.0; if (z0 < 40.0) { vec2 ra = uP * 0.24 / z0; for (int i = 0; i < ${cine ? 20 : 12}; i++) { float k = (float(i) + 0.5) / ${cine ? 20 : 12}.0, a = g + float(i) * 2.39996; float dz = z0 - z(v + vec2(cos(a), sin(a)) * ra * k); oc += smoothstep(0.015, 0.07, dz) * smoothstep(0.5, 0.18, dz); } oc /= ${cine ? 20 : 12}.0; }
        vec3 s = c; float w = 1.0; float R = 9.0 * uRes.y / 1080.0;
        for (int i = 0; i < ${cine ? 32 : 18}; i++) { float k = sqrt((float(i) + 0.5) / ${cine ? 32 : 18}.0) * R, a = g * 0.25 + float(i) * 2.39996; vec2 u = v + vec2(cos(a) * 0.86, sin(a)) * k / uRes; float zi = z(u), ci = coc(zi); if (zi > z0) ci = min(ci, c0 * 1.4); float q = smoothstep(k - 1.2, k + 0.2, ci); s += min(texture2D(tDiffuse, u).rgb, vec3(3.0)) * q; w += q; }
        gl_FragColor = vec4(s / w, oc); }`);
  // une lo nítido con lo desenfocado y recorta los brillos extremos antes del halo
  const mUne = paso({ tDiffuse: { value: rtEsc.texture }, tZ: { value: rtEsc.depthTexture }, tO: { value: rtOpt.texture }, tH: { value: rtHaz.texture }, uH: { value: 1 }, uRes: uResI, uF, uA: uAo, uP, uOn: { value: 1 } }, OPTICA + `uniform sampler2D tO, tH; uniform float uOn, uH;
      void main(){ vec3 c = texture2D(tDiffuse, v).rgb; vec2 p = 1.0 / uRes;
        // un píxel suelto mucho más brillante que sus vecinos es un fallo del pliegue, no un brillo: se iguala
        vec3 q = max(max(texture2D(tDiffuse, v + vec2(p.x, 0.0)).rgb, texture2D(tDiffuse, v - vec2(p.x, 0.0)).rgb), max(texture2D(tDiffuse, v + vec2(0.0, p.y)).rgb, texture2D(tDiffuse, v - vec2(0.0, p.y)).rgb)); c = min(c, q * 1.15 + 0.02);
        if (uOn > 0.5) { vec4 o = texture2D(tO, v); c = mix(c, o.rgb, smoothstep(0.35, 1.5, coc(z(v)) * 1080.0 / uRes.y)) * (1.0 - 0.72 * o.a); }
        if (uH > 0.5) c += texture2D(tH, v).rgb;
        float m = max(c.r, max(c.g, c.b)); gl_FragColor = vec4(c * min(1.0, 1.6 / max(m, 1e-4)), 1.0); }`);
  const mCopia = paso({ tDiffuse: { value: null } }, 'uniform sampler2D tDiffuse; varying vec2 v; void main(){ gl_FragColor = vec4(texture2D(tDiffuse, v).rgb, 1.0); }');
  // FX · DESTELLOS: los brillos de la laca se alargan en horizontal, con un poco del acento (un cuarto de ancho)
  const mDes = paso({ tDiffuse: { value: rtMed.texture }, uAcc: { value: accent } }, `uniform sampler2D tDiffuse; uniform vec3 uAcc; varying vec2 v;
      void main(){ vec3 s = vec3(0.0);
        for (int i = -${cine ? 44 : 24}; i <= ${cine ? 44 : 24}; i++) { float o = float(i) * 4.0 / 1280.0, q = float(i) / ${cine ? 45 : 25}.0; float w = exp(-abs(float(i)) * 1.3333 / 11.0) * 1.3333 * (1.0 - q * q);   // la ventana llega a cero: sin ella el destello acababa en un corte recto

          vec3 t = texture2D(tDiffuse, v + vec2(o, 0.0)).rgb; float l = max(max(t.r, t.g), t.b); s += t * max(0.0, l - 1.25) * w; }
        s *= 0.065; gl_FragColor = vec4(mix(s, uAcc * dot(s, vec3(0.333)), 0.2), 1.0); }`);
  const bloom = new UnrealBloomPass(new Vector2(256, 256), 0.15, 0.6, 0.86);
  // FX · ESTELA: el movimiento deja un eco que se apaga (más largo cuanto más rápido es el gesto). Suma aquí destellos y halo
  const mEst = paso({ tDiffuse: { value: rtA.texture }, tD: { value: rtDes.texture }, tB: { value: bloom.renderTargetsHorizontal[0].texture }, tV: { value: null }, uD: { value: 1 }, uB: { value: 1 }, damp: { value: 0 } },
    `uniform sampler2D tDiffuse, tD, tB, tV; uniform float uD, uB, damp; varying vec2 v;
      void main(){ vec3 c = texture2D(tDiffuse, v).rgb; if (uD > 0.5) c += texture2D(tD, v).rgb; if (uB > 0.5) c += texture2D(tB, v).rgb;
        if (damp > 0.0) { vec3 o = texture2D(tV, v).rgb; c = max(c, o * damp * step(0.1, o)); }
        gl_FragColor = vec4(c, 1.0); }`);
  // ACABADO, todo en una pasada: doble exposición (la cara anterior se queda un instante sobre la nueva), glitch, lente, viñeta, grano y color
  const fin = paso({ tDiffuse: { value: null }, tGhost: { value: ghostRT.texture }, uA: { value: 0 }, uS: { value: 1 }, uG: { value: 0 }, uTg: { value: 0 }, uT: { value: 0 }, uRes: { value: new Vector2(16, 9) }, uPx: { value: new Vector2() }, uNit: { value: 0 }, uFade: { value: 1 }, uLens: { value: 1 }, uLensP: { value: 0 } },
    `uniform sampler2D tDiffuse, tGhost; uniform float uA, uS, uG, uTg, uT, uFade, uLens, uLensP, uNit; uniform vec2 uRes, uPx; varying vec2 v;
      float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233)) + uT) * 43758.5453); }
      float h1(float x){ return fract(sin(x * 91.17 + uTg * 13.0) * 43758.5453); }
      vec3 im(vec2 u){ vec3 c = texture2D(tDiffuse, u).rgb; if (uA > 0.004) { vec3 g = texture2D(tGhost, (u - 0.5) / uS + 0.5).rgb * uA; c = max(c, g) + g * 0.2; } return c; }
      // GLITCH: franjas desplazadas (xy) y separación de color (z) en tirones e impacto
      vec3 gl(vec2 u){ if (uG <= 0.0) return vec3(u, 0.0); float band = floor(u.y * (14.0 + 30.0 * h1(1.0))), on = step(1.0 - uG * 0.55, h1(band)); u.x += (h1(band + 7.0) - 0.5) * 0.16 * uG * on; return vec3(u, 0.009 * uG + 0.004 * uG * on); }
      void main(){ vec2 d = v - 0.5; vec2 off = d * (uLens * 0.05 * dot(d, d) + uLensP * 0.014);   // LENTE: aberración radial y tirón en cada golpe
        vec3 a = gl(v + off), b = gl(v), e = gl(v - off); vec3 c0 = im(b.xy), c = vec3(im(a.xy + vec2(a.z, 0.0)).r, c0.g, im(e.xy - vec2(e.z, 0.0)).b);
        // si la cabeza se dibuja por debajo de la resolución de salida, recupera el filo
        if (uNit > 0.0) { vec3 m = (texture2D(tDiffuse, b.xy + vec2(uPx.x, 0.0)).rgb + texture2D(tDiffuse, b.xy - vec2(uPx.x, 0.0)).rgb + texture2D(tDiffuse, b.xy + vec2(0.0, uPx.y)).rgb + texture2D(tDiffuse, b.xy - vec2(0.0, uPx.y)).rgb) * 0.25;
          float n = dot(c0 - m, vec3(0.3, 0.6, 0.1)); c = max(c + clamp(n, -0.12, 0.12) * uNit, 0.0); }
        d.x *= uRes.x / uRes.y; c *= smoothstep(1.05, 0.25, length(d));
        float l = dot(c, vec3(0.299, 0.587, 0.114)); c += (h(v * uRes) - 0.5) * ${cine ? '0.0055' : '0.016'} * (1.0 - l);
        gl_FragColor = vec4(max(c, 0.0) * uFade, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`);
  let ghostTick = 0, ghostLive = true;
  function reservar() {   // tamaños internos según la calidad
    const w = Math.max(2, Math.round(W * Q.k)), h = Math.max(2, Math.round(H * Q.k)), m = (n, d) => Math.max(2, Math.round(n / d));
    if (rtEsc.width === w && rtEsc.height === h) return;
    rtEsc.setSize(w, h); rtA.setSize(w, h); rtE.setSize(w, h); rtE0.setSize(w, h); rtOpt.setSize(m(w, cine ? 1 : 2), m(h, cine ? 1 : 2)); rtHaz.setSize(m(w, 2), m(h, 2)); rtMed.setSize(m(w, 2), m(h, 2)); ghostRT.setSize(m(w, 2), m(h, 2)); rtDes.setSize(m(w, 4), m(h, 2)); { const b = Math.min(1, 760 / h); bloom.setSize(w * b, h * b); }
    uResI.value.set(w, h); fin.uniforms.uPx.value.set(1 / w, 1 / h); fin.uniforms.uNit.value = Q.k < 0.99 ? Math.min(0.8, (1 - Q.k) * 1.7) : 0; polvoMat.uniforms.uPx.value = esqMat.uniforms.uPx.value = h / 720; corte = true;
  }
  // CINE: suma varias exposiciones del mismo fotograma (desenfoque de movimiento de verdad, en luz lineal)
  const rtSuma = cine ? RT() : null, mSuma = cine ? paso({ tDiffuse: { value: rtA.texture }, uK: { value: 1 } }, 'uniform sampler2D tDiffuse; uniform float uK; varying vec2 v; void main(){ gl_FragColor = vec4(texture2D(tDiffuse, v).rgb, uK); }') : null;
  if (cine) { mSuma.transparent = true; mSuma.blending = AdditiveBlending; }
  let nSuma = 0;
  function exponer(i, n) { tomar(); rtSuma.setSize(rtA.width, rtA.height); mSuma.uniforms.uK.value = 1 / n; r.autoClear = i === 0; dibujar(mSuma, rtSuma); r.autoClear = true; nSuma = n; }
  function componer(damp) {
    if (nSuma) { mCopia.uniforms.tDiffuse.value = rtSuma.texture; dibujar(mCopia, rtA); nSuma = 0; } else tomar();
    acabar(damp);
  }
  function tomar() {
    r.setRenderTarget(rtEsc); r.render(sc, cam);
    if (Q.opt) dibujar(mOpt, rtOpt); mUne.uniforms.uOn.value = Q.opt ? 1 : 0; mUne.uniforms.uH.value = FX.atmos ? 1 : 0;
    if (FX.atmos) { r.setRenderTarget(rtHaz); r.render(scHaz, cam); } dibujar(mUne, rtA);
  }
  function acabar(damp) {
    if (Q.brillo) { mCopia.uniforms.tDiffuse.value = rtA.texture; dibujar(mCopia, rtMed); if (hayDest) dibujar(mDes, rtDes); bloom.render(r, null, rtMed, 0, false); }
    mEst.uniforms.uD.value = hayDest; mEst.uniforms.uB.value = Q.brillo ? 1 : 0; mEst.uniforms.tV.value = rtE0.texture; mEst.uniforms.damp.value = damp; dibujar(mEst, rtE);
    // mientras no hay cambio, guarda la imagen cada pocos fotogramas: al cambiar, queda la cara de antes
    if (ghostLive && ghostTick++ % 3 === 0) { mCopia.uniforms.tDiffuse.value = rtE.texture; dibujar(mCopia, ghostRT); }
    fin.uniforms.tDiffuse.value = rtE.texture; dibujar(fin, null); const x = rtE; rtE = rtE0; rtE0 = x;
  }

  let rimNow = 1, lastR = 0, corte = false, hayDest = 1, lastShot = '', lastSince = 0;
  const v3 = (a) => new Vector3(...a), eul = new Euler(), m4 = new Matrix4(), anchorD = new Vector3(), w = new Float32Array(cara.nTargets);
  const restNose = new Vector3(cara.rest[NOSE * 3], cara.rest[NOSE * 3 + 1], cara.rest[NOSE * 3 + 2]);
  let curAcc = accentHex, W = 0, H = 0;
  // en vertical (reel, pantalla girada) abre el campo para que la cabeza quepa igual que en horizontal
  const vfov = (fv) => { const a = W / H; if (!(a < 1)) return fv; const k = 0.95 / a; return 2 * Math.atan(Math.tan(fv * Math.PI / 360) * k) * 180 / Math.PI; };
  const FX = { glitch: true, estela: true, atmos: true, destellos: true, laser: true, doble: true, lente: true, esquirlas: true };
  const aplicarFx = () => { atmos.visible = FX.atmos; hayDest = FX.destellos && Q.brillo ? 1 : 0; fin.uniforms.uLens.value = FX.lente ? 1 : 0; };
  aplicarFx();
  // --- estado de la emoción: luz, mirada y pupila pasan de una a otra sin saltos
  const L = { key: LUCES.neutra.key.slice(), g: LUCES.neutra.g.slice(), col: new Color(0xe9eef6) }, cT = new Color(), oj = { l: new Vector3(0.605, 1.66, 1.55), r: new Vector3(-0.605, 1.66, 1.55) }, q0 = new Vector3(), m3 = new Matrix3();
  let sentir = {}, sienteW = 0, tS = 0, mira = 0.6, maPrev = 99;
  const DIRS = ['Up', 'Down', 'In', 'Out'];
  // la mirada: los ojos se giran hacia la cámara, que es donde está el espectador, estén donde estén la cabeza y el plano
  function mirar() {
    if (mira < 0.02) return; m3.copy(U.uHeadR.value).transpose();
    for (const s of ['L', 'R']) {
      const c = s === 'L' ? oj.l : oj.r; q0.copy(cam.position); q0.z -= U.uThrust.value; q0.sub(PIVOT).applyMatrix3(m3).add(PIVOT).sub(c).normalize();
      const x = Math.max(-1, Math.min(1, Math.atan2(q0.x, q0.z) / 0.6)), y = Math.max(-1, Math.min(1, Math.asin(q0.y) / 0.5)), fuera = s === 'L' ? x : -x;
      const o = { Up: Math.max(0, y), Down: Math.max(0, -y), Out: Math.max(0, fuera), In: Math.max(0, -fuera) };
      // llorando, el párpado pesa pero deja ver el ojo: solo cierra del todo al parpadear
      const ab = U.uAgua.value * mira, ib = cara.names['eyeBlink_' + s], iq = cara.names['eyeSquint_' + s], b = mesh.morphTargetInfluences[ib], par = Math.max(0, Math.min(1, (b - 0.75) / 0.25));
      mesh.morphTargetInfluences[ib] = b * (1 - 0.8 * ab * (1 - par)); mesh.morphTargetInfluences[iq] *= 1 - 0.6 * ab * (1 - par);
      for (const d of DIRS) { const i = cara.names['eyeLook' + d + '_' + s]; mesh.morphTargetInfluences[i] += (o[d] - mesh.morphTargetInfluences[i]) * mira; }
    }
  }
  function sentirPaso(t) {
    const dt = t > tS && t - tS < 0.25 ? t - tS : 1 / 60; tS = t; let suma = 0, ll = 0, mi = 0, pu = 0, dom = 'neutra', dv = 0;
    for (const k in sentir) { const v = sentir[k]; if (!(v > 0.02)) continue; suma += v; ll += v * (LLORA[k] || 0); mi += v * (MIRA[k] ?? 0.6); pu += v * (PUPILA[k] ?? 0.4); if (v > dv) { dv = v; dom = LUZ_DE[k] || 'neutra'; } }
    const n = Math.max(1, suma), T = LUCES[dom], k = 1 - Math.exp(-dt / 0.22);
    for (let i = 0; i < 4; i++) { L.key[i] += (T.key[i] - L.key[i]) * k; L.g[i] += (T.g[i] - L.g[i]) * k; }
    cT.copy(T.col == null ? accent : cT.set(T.col)); L.col.lerp(cT, k);
    key.position.set(L.key[0], L.key[1], L.key[2]); gesto.position.set(L.g[0], L.g[1], L.g[2]); gesto.target.position.set(0, 1.2, 1.2); gesto.color.copy(L.col);
    // te encuentra un instante después del golpe, no a la vez: primero siente, luego te mira
    const obj = maPrev < 0.28 ? 0.15 : mi / n; mira += (obj - mira) * (1 - Math.exp(-dt / 0.07));
    const pT = suma > 0.05 ? pu / n : 0.38; U.uPupil.value += (pT + 0.012 * Math.sin(t * 5.3) * Math.sin(t * 1.7) - U.uPupil.value) * (1 - Math.exp(-dt / 0.35));
    // al llorar, el ojo se enrojece y se aguanta abierto. Sin lágrimas: Toni las descartó (29 dic 2026)
    const l1 = ll / n; U.uAgua.value += (l1 - U.uAgua.value) * (1 - Math.exp(-dt / 0.8));
  }
  r.debug.onShaderError = (gl, prog, vs, fs) => console.error('material', gl.getShaderInfoLog(fs) || gl.getProgramInfoLog(prog));
  const infoG = r.getContext().getExtension('WEBGL_debug_renderer_info');
  return {
    renderer: r, gpu: infoG ? r.getContext().getParameter(infoG.UNMASKED_RENDERER_WEBGL) : '?',
    // tamaño de la imagen final. La cabeza se dibuja a W·k × H·k y el último paso la lleva a la resolución entera
    tamano(wd, ht) {
      wd = Math.max(2, Math.round(wd)); ht = Math.max(2, Math.round(ht)); if (wd === W && ht === H) return;
      W = wd; H = ht; r.setSize(wd, ht, false); cam.aspect = wd / ht; cam.updateProjectionMatrix(); fin.uniforms.uRes.value.set(wd, ht); reservar();
    },
    acento(hex) {
      if (hex === curAcc) return; curAcc = hex; accent.set(hex);
      rimA.color.copy(accent); rimB.color.copy(accent); hazRim.material.uniforms.uCol.value.copy(accent); U.uScanCol.value.copy(accent); U.uIris.value.copy(accent); accStrip.material.uniforms.uC.value.copy(accent).multiplyScalar(5); bakeEnv();
    },
    // calidad: k (resolución interna 0..1) · opt (sombra de contacto y desenfoque) · brillo (destellos y halo) · fino (poros).
    // Nada de esto recompila materiales: cambiar de nivel no para la imagen
    nivel(o) { Object.assign(Q, { k: 1, opt: true, brillo: true, fino: true }, o); U.uFino.value = Q.fino ? 1 : 0; if (W) reservar(); aplicarFx(); },
    // todo lo que la gráfica prepara la primera vez (materiales, vistas, un entorno por acento) se prepara aquí, antes de empezar
    calentar() {
      const a0 = curAcc; for (const a of ACENTOS) this.acento(a); this.acento(a0);
      U.uCode.value = 1; vecMesh.visible = esquirlas.visible = atmos.visible = true; U.uVec.value = 0.01; r.compile(sc, cam); componer(0); U.uCode.value = U.uVec.value = 0; vecMesh.visible = false; aplicarFx();
    },
    // milisegundos reales por fotograma en el peor caso (primer plano con código), esperando a que la gráfica acabe
    medir(n = 7) {
      const gl = r.getContext(), px = new Uint8Array(4), ts = []; this.camara('macro', 0); U.uCode.value = 1;
      const uno = () => { fin.uniforms.uFade.value = 0; componer(0.1); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); };
      for (let i = 0; i < 3; i++) { const t0 = performance.now(); uno(); const d = performance.now() - t0; if (i && d > 90) { U.uCode.value = vCode; corte = true; return d; } }   // muy lejos de llegar: no hace falta afinar
      for (let i = 0; i < n; i++) { const t0 = performance.now(); uno(); ts.push(performance.now() - t0); }
      U.uCode.value = vCode; corte = true; return ts.sort((a, b) => a - b)[n >> 1];
    },
    // FX: { glitch, estela, atmos, destellos } — cada uno se enciende y se apaga en directo
    fx(o) { Object.assign(FX, o); aplicarFx(); },
    // c: controles (53 expresiones + cabeza); bumps: impulsos bajo la piel
    // VISTA: 'normal' · 'codigo' · 'vectores' · 'auto' (cambia sola en los cambios de expresión)
    vista(v) { vista = v; },
    // DESTELLOS SEGUROS: también contiene los FX que saltan en cada cambio
    seguro(on) { suave = on ? 0.5 : 1; },
    pose(c, t, bumps, emo) {
      codeC = c; sentir = emo || {}; sentirPaso(t); if (emo) { let mx = -1; for (const k in emo) if (emo[k] > mx) { mx = emo[k]; codeEmo = k; } }
      for (let k = 0; k < ARKIT.length; k++) { const v = c[ARKIT[k]] || 0; w[idx[k]] = v; mesh.morphTargetInfluences[idx[k]] = v; }
      eul.set(c.pitch || 0, c.yaw || 0, c.roll || 0, 'XYZ'); m4.makeRotationFromEuler(eul); U.uHeadR.value.setFromMatrix4(m4);
      U.uStretch.value = c.stretch || 0; U.uTwist.value = c.twist || 0; U.uMelt.value = Math.max(0, c.melt || 0); U.uBulge.value = Math.max(0, c.bulge || 0);
      U.uThrust.value = (c.thrust || 0) * 0.9; U.uTremor.value = Math.max(0, c.tremor || 0); U.uTime.value = t % 1000;
      for (let b = 0; b < 6; b++) { const B = bumps && bumps[b]; if (B) { U.uBump.value[b].set(B.x, B.y, B.z, B.r); U.uBumpA.value[b] = B.a; } else U.uBumpA.value[b] = 0; }
      // arrugas: cada una nace de las expresiones que la provocan
      const a = (n) => ((c[n + '_L'] || 0) + (c[n + '_R'] || 0)) / 2, cl = (x) => Math.max(0, Math.min(1.4, x));
      U.uWrk.value.set(cl(a('browInnerUp') * 0.6 + a('browOuterUp') * 0.6), cl(a('browDown') + a('browInnerUp') * 0.3 * a('browDown')),
        cl(a('eyeSquint') * 0.7 + a('cheekSquint') * 0.6 + a('mouthSmile') * 0.4), cl(a('mouthSmile') * 0.8 + a('noseSneer') * 0.6 + a('mouthUpperUp') * 0.5 + a('cheekRaiser') * 0.4));
      U.uWrk2.value.set(cl(a('noseSneer')), cl(a('mouthShrugLower') + a('mouthFrown') * 0.5), cl(a('mouthStretch') * 0.9 + (c.jawOpen || 0) * 0.3 + a('mouthFrown') * 0.4), 0);
      // ancla para que la cámara siga la cara: la punta de la nariz deformada en CPU
      const p = cara.punto(NOSE, w); const hw = 1; const q = new Vector3(...p).sub(PIVOT).applyMatrix4(m4).add(PIVOT); q.z += U.uThrust.value;
      anchorD.copy(q).sub(restNose).multiplyScalar(hw);
    },
    camara(name, since) {
      if (name !== lastShot || since < lastSince) corte = true; lastShot = name; lastSince = since;
      const S = SHOTS[name] || SHOTS.medio; const p = v3(S.pos), l = v3(S.look);
      if (S.sube) p.y += S.sube * since;
      if (S.orb) { const a = S.orb * since, dx = p.x - l.x, dz = p.z - l.z; p.x = l.x + dx * Math.cos(a) + dz * Math.sin(a); p.z = l.z - dx * Math.sin(a) + dz * Math.cos(a); }
      const dir = l.clone().sub(p).normalize(); const fol = S.follow ?? 0.6;
      const d0 = p.distanceTo(l), av = S.zoom ? Math.min(d0 * 0.5, S.drift * since) : S.drift * since;
      p.addScaledVector(anchorD, fol); l.addScaledVector(anchorD, fol);
      const fv = S.zoom ? 2 * Math.atan(Math.tan(S.fov * Math.PI / 360) * d0 / (d0 - av)) * 180 / Math.PI : S.fov;
      cam.position.copy(p.addScaledVector(dir, av)); cam.fov = vfov(fv); cam.updateProjectionMatrix(); cam.lookAt(l);
      // el foco, en los ojos (o en la boca si el plano es de la boca); en los planos lejanos el objetivo se cierra
      q0.set(0, name === 'boca' ? 0.45 : 1.62, 1.75).add(anchorD); m4.copy(cam.matrixWorldInverse); cam.updateMatrixWorld(); optU.uF.value = Math.max(0.5, -q0.applyMatrix4(cam.matrixWorldInverse).z);
      optU.uA.value = Math.min(1.25, 26 / cam.fov) * (name === 'nuca' || name === 'cenital' ? 0 : 1); { const k = 0.5 / Math.tan(cam.fov * Math.PI / 360); optU.uP.value.set(k / cam.aspect, k); }
      mirar();
    },
    luz(rim, sw = 0, swx = 0, bri = 1) {
      rimNow = rim; rimA.intensity = 160 * rim * bri; rimB.intensity = 60 * rim * bri; key.intensity = L.key[3] * bri; gesto.intensity = L.g[3] * bri;
      sweep.intensity = 900 * sw * bri; sweep.position.x = swx * 6; sweep.target.position.x = swx * 1.2;
    },
    // g: golpe de glitch (0..1) · speed: velocidad del gesto (alarga la estela) · mAge: segundos desde el último cambio de expresión
    exponer,   // solo cine: exponer(i, n) antes de render()
    render(t, fade = 1, g = 0, speed = 0, mAge = 99) {
      const mk = Math.max(0, 1 - mAge / 0.9); maPrev = mAge;
      esquirlas.visible = FX.esquirlas && mAge < 3.5; esqMat.uniforms.uE.value = mAge; esqMat.uniforms.uT.value = t % 500; esqMat.uniforms.uK.value = 0.9 * suave;
      U.uScan.value = 3.3 - Math.min(1, mAge / 0.9) * 5.0; U.uScanK.value = FX.laser ? mk * mk * 0.7 * suave : 0;
      ghostLive = mAge > 0.6; fin.uniforms.uA.value = FX.doble && mAge < 1.2 ? 0.45 * suave * Math.exp(-mAge / 0.22) : 0; fin.uniforms.uS.value = 1 + Math.min(1.2, mAge) * 0.14;
      fin.uniforms.uLensP.value = FX.lente ? (Math.exp(-mAge / 0.18) + g * 0.5) * suave : 0;
      // vista: en AUTO elige en cada cambio de expresión, con la hora del cambio como semilla (consola y salida eligen lo mismo)
      if (vista === 'auto' && mAge < 50) { const key = Math.round((t - mAge) * 10); if (key !== vAutoKey) { vAutoKey = key; const h = Math.abs(Math.sin(key * 12.9898) * 43758.5453) % 1; const fam = LUZ_DE[codeEmo]; vAuto = h < 0.62 || fam === 'calida' || fam === 'cenital' ? 'normal' : 'codigo'; } } // VECTORES no entra sola: solo a mano
      const vv = vista === 'auto' ? vAuto : vista, dv = t > lastV && t - lastV < 0.25 ? t - lastV : 1 / 30; lastV = t;
      const kv = 1 - Math.exp(-dv / 0.12); vCode += ((vv === 'codigo' ? 1 : 0) - vCode) * kv; vVec += ((vv === 'vectores' ? 1 : 0) - vVec) * kv;
      U.uCode.value = vCode; U.uVec.value = vVec; vecMesh.visible = vVec > 0.01;
      if (vCode > 0.01 && (t - codeTick > 1 / 20 || t < codeTick)) { codeTick = t; pintarCodigo(t, mAge); }
      fin.uniforms.uT.value = t % 97; fin.uniforms.uFade.value = fade;
      fin.uniforms.uG.value = FX.glitch && g > 0.01 ? Math.min(1, g * suave) : 0; fin.uniforms.uTg.value = Math.floor(t * 24) % 97;
      // la estela dura en segundos, no en fotogramas (igual a 60 que a 30 fps), y se borra en cada corte de plano
      if (t < lastR || t - lastR > 0.25) corte = true;   // salto en el tiempo: sin restos de la imagen anterior
      const dtR = t > lastR && t - lastR < 0.25 ? t - lastR : 1 / 60; lastR = t; // tiempo de la pieza: vale igual en directo y en render
      const tau = 0.05 + 0.09 * Math.min(1.4, speed);
      const damp = corte || !FX.estela ? 0 : Math.exp(-dtR / tau); corte = false;
      hazKey.material.uniforms.uT.value = t; hazRim.material.uniforms.uT.value = t; polvoMat.uniforms.uT.value = t;
      hazRim.material.uniforms.uK.value = 0.075 * Math.min(2, rimNow);
      componer(damp);
    },
  };
}
