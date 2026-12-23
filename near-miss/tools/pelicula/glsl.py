import re
s=open('peli.c').read(); a=s.index("static float obj(int ty"); b=s.index("I V tol("); o=s[a:b]
o=re.sub(r'//[^\n]*','',o)
o=o[o.index('if(ty==0'):o.rindex('return d;')]
# partir por ramas
br={}; i=0
def cierra(t,i):
    n=0
    while True:
        if t[i]=='{': n+=1
        if t[i]=='}':
            n-=1
            if n==0: return i
        i+=1
rest=o
while rest.strip():
    m=re.match(r'\s*(?:else\s*)?(?:if\(([^)]*)\))?\{',rest)
    j=m.end()-1; k=cierra(rest,j); body=rest[j+1:k]; c=m.group(1); ids=[int(x) for x in re.findall(r'ty==(\d+)',c)] if c else [6]
    for q in ids: br[q]=body
    rest=rest[k+1:]
def conv(t):
    # proteger el material de U(e,k)
    out='';i=0
    while i<len(t):
        if t.startswith('U(',i) and (i==0 or not t[i-1].isalnum()):
            n=0;j=i+1
            last=None
            while True:
                if t[j]=='(':n+=1
                if t[j]==')':
                    n-=1
                    if n==0:break
                if t[j]==',' and n==1:last=j
                j+=1
            inner=conv(t[i+2:last]); k=t[last+1:j]
            k=re.sub(r'\b(\d+)\b',r'§\1§',k).replace('>§0§','>0.')
            out+='U('+inner+','+k+')'; i=j+1
        else: out+=t[i]; i+=1
    return out
def num(t):
    t=re.sub(r'(\d*\.\d+|\d+\.)f',r'\1',t)
    t=re.sub(r'for\(int ',r'for(float ',t)
    t=re.sub(r'(?<![\w.§])(\d+)(?![\w.§])',r'\1.',t)
    return t.replace('§','')
def fin(t):
    t=conv(t); t=num(t); t=t.replace('&k','k').replace('*mt','mt')
    for x,y in (('fabsf','abs'),('sqrtf','sqrt'),('floorf','floor'),('roundf','round'),('atan2f','atan'),('powf','pow'),('expf','exp'),('sinf','sin'),('cosf','cos'),('atanf','atan')): t=t.replace(x+'(',y+'(')
    t=re.sub(r'\bV\b','vec3',t); t=re.sub(r'\bv\(','vec3(',t)
    return t
F={}
for q in range(14):
    t=br[q].replace('ty==0','TY==0') if q<2 else br[q]
    if q<2:
        t=t.replace('TY==0','TIPO_CERO')
    f=fin(t).replace('TIPO_CERO','TY==0').replace('int k;','')
    # alas: el numero de tramos es entero
    f=re.sub(r'ala\(((?:[^()]|\((?:[^()]|\([^()]*\))*\))*)\)',lambda m:'ala('+m.group(1)+')',f)
    F[q]=f
base='''
float len2(float a,float b){return length(vec2(a,b));}
float cl(float x){return clamp(x,0.,1.);} float mx(float a,float b){return max(a,b);} float mn(float a,float b){return min(a,b);}
vec3 mul(vec3 a,float s){return a*s;} vec3 sub(vec3 a,vec3 b){return a-b;} vec3 add(vec3 a,vec3 b){return a+b;}
uniform highp sampler3D N3;
float n3(vec3 p){vec3 i=floor(p),f=p-i;f=f*f*(3.-2.*f);return texture(N3,(i+f+.5)/32.).r;}
float bx(vec3 p,float x,float y,float z){vec3 q=abs(p)-vec3(x,y,z);return length(max(q,0.))+min(max(q.x,max(q.y,q.z)),0.);}
float rb(vec3 p,float x,float y,float z,float r){return bx(p,x-r,y-r,z-r)-r;}
float cyx(vec3 p,float h,float r){float a=len2(p.y,p.z)-r,b=abs(p.x)-h;return min(max(a,b),0.)+len2(max(a,0.),max(b,0.));}
float cyy(vec3 p,float h,float r){return cyx(p.yxz,h,r);} float cyz(vec3 p,float h,float r){return cyx(p.zyx,h,r);}
float seg(vec3 p,vec3 a,vec3 b,float r){vec3 q=p-a,u=b-a;return length(q-u*cl(dot(q,u)/dot(u,u)))-r;}
vec3 T(vec3 p,float x,float y,float z){return p-vec3(x,y,z);}
vec3 rx(vec3 p,float a){float c=cos(a),s=sin(a);return vec3(p.x,c*p.y+s*p.z,-s*p.y+c*p.z);}
vec3 rz(vec3 p,float a){float c=cos(a),s=sin(a);return vec3(c*p.x+s*p.y,-s*p.x+c*p.y,p.z);}
#define U(e,k) {float _e=(e);if(_e<d){d=_e;mt=k;}}
float ala(vec3 p,float x0,float n,float w,float hz,float zg,out int mt){mt=0;float d=1e9,L=n*w,x=p.x-x0,dd=bx(T(p,x0+L*.5,0.,0.),L*.5+.1,zg+.06,hz+.06);if(dd>.5)return dd;
 float i=clamp(floor(x/w),0.,n-1.);for(float j=i-1.;j<=i+1.;j++){if(j<0.||j>=n)continue;float s=mod(j,2.)>.5?-1.:1.;vec3 q=rz(T(p,x0+(j+.5)*w,0.,0.),s*atan(zg/w));U(bx(q,w*.5-.012,.008,hz),0)U(bx(T(q,0.,-.014,0.),w*.5-.03,.006,.02),2)U(bx(vec3(q.x,q.y+.014,abs(q.z)-hz*.62),w*.5-.03,.006,.014),2)}
 float xe=x-round(x/w)*w;U(cyz(vec3(xe,p.y,p.z),hz+.015,.016),2)return max(d,x-L-.03);}
'''
js='// VØID_LOOM · NEAR MISS — las FORMAS. Cada objeto es una fórmula (SDF), una por tipo. Interpretación de cada tipo, no un plano real.\n// Generado desde tools/pelicula/peli.c con tools/pelicula/glsl.py: la película y la sala dibujan lo mismo.\nexport const BASE = `'+base+'`;\nexport const OBJ = [\n'
for q in range(14): js+='`float obj(vec3 p,out int mt){float d=1e9;int k;mt=2;'+F[q].replace('\n','\n')+'return d;}`,\n'
js+='];\n'
open('../labs/near-miss/formas.js','w').write(js); print(len(js))
