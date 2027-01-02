# STILL SEEN · la mecanica, modelada como relieve (altura por pixel) y guardada como normales + reflectancia.
# RGBA: normal x, normal y, raiz(reflectancia x oclusion), alfa. La luz la pone el motor: el metal refleja la placa que tiene detras.
import numpy as np,cv2,cairocffi as cairo
W,H=2560,1440
ACERO,ALU,NEGRO,GOMA,LATON=.58,.40,.050,.022,.46
class Rel:
    def __init__(s,K,seed=1):s.K=K;s.w,s.h=int(W*K),int(H*K);s.Z=np.full((s.h,s.w),-1.,np.float32);s.V=np.zeros((s.h,s.w),np.float32);s.r=np.random.default_rng(seed);s.B=np.zeros((s.h,s.w),np.float32)
    def vent(s,x0,y0,x1,y1):
        K=s.K;a,b,c,d=max(0,int(x0*K)-2),max(0,int(y0*K)-2),min(s.w,int(x1*K)+3),min(s.h,int(y1*K)+3)
        if c<=a or d<=b:return None
        X=((np.arange(a,c)+.5)/K).astype(np.float32)[None];Y=((np.arange(b,d)+.5)/K).astype(np.float32)[:,None];return(slice(b,d),slice(a,c)),X,Y
    def pon(s,sl,z,m,v,br=0):   # gana lo que esta mas cerca
        Z=s.Z[sl];g=m&(z>Z);Z[g]=z[g];s.V[sl][g]=np.broadcast_to(np.float32(v),z.shape)[g];s.B[sl][g]=br
    def caja(s,x,y,w,h,z0=0,alt=8,bis=2.,r=3,v=NEGRO,br=0):
        q=s.vent(x,y,x+w,y+h)
        if not q:return
        sl,X,Y=q;r=min(r,w/2,h/2);qx=np.abs(X-x-w/2)-w/2+r;qy=np.abs(Y-y-h/2)-h/2+r;d=-(np.hypot(np.maximum(qx,0),np.maximum(qy,0))+np.minimum(np.maximum(qx,qy),0)-r);e=np.clip(1-d/bis,0,1);s.pon(sl,z0+alt-bis*(1-np.sqrt(1-e*e*.96)),d>0,v,br)
    def resta(s,x,y,w,h,p,bis=1.,r=1.5,v=None):   # rebaje
        q=s.vent(x,y,x+w,y+h)
        if not q:return
        sl,X,Y=q;r=min(r,w/2,h/2);qx=np.abs(X-x-w/2)-w/2+r;qy=np.abs(Y-y-h/2)-h/2+r;d=-(np.hypot(np.maximum(qx,0),np.maximum(qy,0))+np.minimum(np.maximum(qx,qy),0)-r);Z=s.Z[sl];g=(d>0)&(Z>=0);Z[g]-=(p*np.clip(d/bis,0,1))[g]
        if v is not None:s.V[sl][g&(d>bis)]=v
    def torno(s,x,perfil,z0=0,v=ACERO,rosca=None,br=2):   # pieza torneada vertical: perfil [(y,radio),...]; rosca (y0,y1,paso)
        ys=[p[0] for p in perfil];R=max(p[1] for p in perfil);q=s.vent(x-R,ys[0],x+R,ys[-1])
        if not q:return
        sl,X,Y=q;rr=np.interp(Y[:,0],ys,[p[1] for p in perfil]).astype(np.float32)[:,None]
        if rosca:
            a,b,p=rosca;f=((Y+(X-x)*.12)/p)%1;rr=np.where((Y>a)&(Y<b),rr-np.abs(f-.5)*p*.42,rr)
        h2=rr*rr-(X-x)**2;s.pon(sl,z0+np.sqrt(np.maximum(h2,0)),(h2>0)&(Y>=ys[0])&(Y<=ys[-1]),v,br)
    def hexa(s,x,y,w,h,z0=0,v=ACERO):   # tuerca vista de canto: tres caras y chaflan torneado
        q=s.vent(x-w/2,y,x+w/2,y+h)
        if not q:return
        sl,X,Y=q;R=w/2;u=np.abs(X-x);z=np.where(u<R*.5,R*.866,(R-u)*1.732);ch=np.minimum(Y-y,y+h-Y);rc=R*.80+ch*1.5;z=np.minimum(z,np.sqrt(np.maximum(rc*rc-(X-x)**2,0)));s.pon(sl,z0+z,(u<R)&(ch>0)&(rc>u),v,2)
    def tornillo(s,x,y,R,z0,v=ACERO,alt=None):   # cabeza allen
        q=s.vent(x-R*1.5,y-R*1.5,x+R*1.5,y+R*1.5)
        if not q:return
        sl,X,Y=q;alt=alt or R*.55;d=np.hypot(X-x,Y-y);Z=s.Z[sl];g=(d<R*1.28)&(Z>=0);Z[g]=np.minimum(Z[g],z0-R*.25);s.V[sl][g]*=.6
        e=np.clip(1-(R-d)/(R*.32),0,1);z=z0+alt-R*.32*(1-np.sqrt(1-e*e*.96));a=s.r.uniform(0,1.05);px,py=(X-x)*np.cos(a)+(Y-y)*np.sin(a),-(X-x)*np.sin(a)+(Y-y)*np.cos(a);hx=np.maximum(np.abs(px)*.866+np.abs(py)*.5,np.abs(py));z=z-np.clip((R*.47-hx)/(R*.08),0,1)*R*.7;s.pon(sl,np.maximum(z,z0-.1),d<R,np.where(hx<R*.45,v*.25,v),0)
    def cable(s,P,R,z0,v=GOMA,malla=0):
        K=s.K;P=np.asarray(P,np.float32);L=np.concatenate([[0],np.cumsum(np.hypot(*np.diff(P,axis=0).T))]);n=max(2,int(L[-1]*K/1.0));t=np.linspace(0,L[-1],n);xs=np.interp(t,L,P[:,0]);ys=np.interp(t,L,P[:,1]);zs=np.interp(t,L,np.broadcast_to(z0,L.shape))
        for x,y,z,l in zip(xs,ys,zs,t):
            q=s.vent(x-R,y-R,x+R,y+R)
            if not q:continue
            sl,X,Y=q;h2=R*R-(X-x)**2-(Y-y)**2;rz=malla*np.sin(l*2.2) if malla else 0;s.pon(sl,z+np.sqrt(np.maximum(h2,0))+rz,h2>0,v,0)
    def texto(s,t,x,y,c,p,v=None,fam='Geist Mono',cen=False):
        K=s.K;su=cairo.ImageSurface(cairo.FORMAT_A8,s.w,int(c*2*K)+4);g=cairo.Context(su);g.select_font_face(fam);g.set_font_size(c*K);w=g.text_extents(t)[4];x0=(x*K-w/2) if cen else x*K;g.move_to(x0,c*1.4*K);g.show_text(t);a=np.frombuffer(su.get_data(),np.uint8).reshape(su.get_height(),su.get_stride())[:,:s.w].astype(np.float32)/255;y0=int((y-c*1.4)*K)
        if y0<0 or y0+a.shape[0]>s.h:return
        sl=(slice(y0,y0+a.shape[0]),slice(0,s.w));g=s.Z[sl]>=0;s.Z[sl][g]-=(a*p)[g]
        if v is not None:s.V[sl][g]=(s.V[sl]*(1-a)+v*a)[g]
    def guarda(s,fn,luz=True):
        K=s.K;Z,V,B=s.Z,s.V,s.B;a=(Z>=0);P=np.where(a,Z,0)*K;N=s.r
        # mecanizado: rayas finas a lo largo del corte, y algun aranazo
        def ru(w,h):return cv2.resize(N.random((max(2,h),max(2,w))).astype(np.float32),(s.w,s.h),interpolation=cv2.INTER_LINEAR)-.5
        hor=ru(s.w//90,s.h)+.6*ru(s.w//30,s.h//2);ver=ru(s.w,s.h//60);fin=ru(s.w//2,s.h//2);gr=ru(s.w//70,s.h//70)+.6*ru(s.w//24,s.h//24)
        met=np.clip((V-.12)/.2,0,1);P=P+met*np.where(B==2,hor*.05,np.where(B==1,hor*.085,ver*.05))+(1-met)*fin*.13
        gx=cv2.Sobel(P,cv2.CV_32F,1,0,ksize=3)/8;gy=cv2.Sobel(P,cv2.CV_32F,0,1,ksize=3)/8
        # en el borde de la silueta la pendiente es la de la pieza, no la del salto al vacio
        bo=a&(cv2.erode(a.astype(np.uint8),np.ones((3,3),np.uint8))==0);lim=np.where(bo,2.2,6);m=np.hypot(gx,gy);f=np.minimum(1,lim/np.maximum(m,1e-6));gx*=f;gy*=f;sv=.8;gx=cv2.GaussianBlur(gx,(0,0),sv);gy=cv2.GaussianBlur(gy,(0,0),sv);nz=1/np.sqrt(1+gx*gx+gy*gy);nx,ny=-gx*nz,-gy*nz
        oc=np.ones_like(P)
        for q,k in((3,.30),(9,.34),(26,.30)):
            b=cv2.GaussianBlur(np.where(a,P,0),(0,0),q*K/2);w=cv2.GaussianBlur(a.astype(np.float32),(0,0),q*K/2);oc*=1-k*np.clip((b/np.maximum(w,.05)-P)/(q*K*.55),0,1)
        if luz:   # sombra arrojada entre piezas, luz alta por la izquierda
            sh=np.zeros_like(P)
            for k in range(1,13):
                d=k*1.6*K;Q=cv2.warpAffine(np.where(a,P,-99),np.float32([[1,0,d*.55],[0,1,d]]),(s.w,s.h),borderValue=-99);sh=np.maximum(sh,np.clip((Q-P-d*.62)/(2.5*K),0,1))
            oc*=1-.62*cv2.GaussianBlur(sh,(0,0),1.1*K)
        cu=np.clip((P-cv2.GaussianBlur(np.where(a,P,0),(0,0),1.6*K)/np.maximum(cv2.GaussianBlur(a.astype(np.float32),(0,0),1.6*K),.2))/K-.10,0,1)      # cantos gastados
        V2=V*(1+gr*.34*met)*(1+hor*.07*met);V2=V2+(1-met)*(V>.035)*np.clip(cu*1.5,0,1)*np.clip(.35+gr*2.2,0,1)*.20;V2=np.sqrt(np.clip(V2*oc,0,1))
        im=np.dstack([V2,ny*.5+.5,nx*.5+.5]);al=cv2.GaussianBlur(a.astype(np.float32),(0,0),.55)
        # el color se extiende fuera del recorte para que al reducir no salgan halos
        I=im*a[...,None];w=a.astype(np.float32)
        for q in(1.5,4,10):
            b=cv2.GaussianBlur(I,(0,0),q);bw=cv2.GaussianBlur(w,(0,0),q);g=(w==0)&(bw>1e-3);I[g]=b[g]/bw[g,None];w[g]=1
        I[w==0]=(0,.5,.5);u=np.dstack([I,al]);cv2.imwrite(fn,(np.clip(u,0,1)*255+.5).astype(np.uint8),[cv2.IMWRITE_WEBP_QUALITY,101] if False else [cv2.IMWRITE_WEBP_QUALITY,97])
def bez(A,C1,C2,B,n=60):t=np.linspace(0,1,n)[:,None];A,C1,C2,B=map(np.array,(A,C1,C2,B));return A*(1-t)**3+3*C1*t*(1-t)**2+3*C2*t*t*(1-t)+B*t**3
def perfil(R,x,y,w,h,z=0):   # perfil de aluminio con ranura
    R.caja(x,y,w,h,z,9,1.6,2,ALU*.5,1);R.resta(x+5,y+h*.36,w-10,h*.28,6,1.2,1,.02);R.caja(x-5,y-1.5,9,h+3,z,11,1.6,1.5,NEGRO);R.caja(x+w-4,y-1.5,9,h+3,z,11,1.6,1.5,NEGRO)
def armazon(R,cols,b0,b1,rot):
    r=R.r;an=b1-b0;n=5 if an>1200 else 4 if an>800 else 3;xs=[]
    for i in range(n):
        x=b0+an*(.13+.74*i/(n-1));q=[(abs(j-x),j) for j in range(int(x-60),int(x+60)) if 0<=j<W and cols[j]>210]
        if q:xs.append(min(q)[1])
    if rot.startswith(('Raphus','Pinguinus')):xs[-1]-=80 if rot[0]=='R' else 105   # la pinza, sobre el craneo y no sobre la cara
    cx=(xs[0]+xs[-1])/2;m0=cx-150+r.uniform(-60,60);m1=m0+270+r.uniform(-20,30);L0,L1=min(xs)-70,max(xs)+70
    # carril de arriba y de abajo
    perfil(R,L0,146,L1-L0,20);perfil(R,470,1150,1650,16);perfil(R,520,1176,560,10);perfil(R,1380,1176,640,10)
    for x in(560,905,1290,1690,2040):
        R.caja(x-30,1139,60,40,4,12,2.6,4,NEGRO);R.caja(x-18,1146,36,26,8,11,1.4,2,ALU,1);[R.tornillo(x+k,1159,4.6,19) for k in(-10,10)]
    for x in xs:
        y=float(cols[x]);lg=y-150
        # carro sobre el carril
        R.caja(x-21,139,42,34,5,13,2.4,4,NEGRO);R.caja(x-13,143,26,8,10,11,1.2,1.5,ALU,1);[R.tornillo(x+k,161,4.,18) for k in(-12,12)]
        # varilla roscada, tensor y contratuercas
        R.torno(x,[(168,4.1),(y-6,4.1)],6,ACERO*.62,(172,y-14,2.3))
        R.hexa(x,174,17,9,6);R.hexa(x,y-34 if lg>150 else y-24,15,8,6,ACERO)
        ty=min(300+(int(x)%5)*14,150+lg*.45);tl=min(62,lg*.34)
        if tl>24:
            R.hexa(x,ty-9,16,8.5,6,LATON);R.torno(x,[(ty,6.5),(ty+2,8.6),(ty+6,8.6),(ty+8,7.6),(ty+tl-8,7.6),(ty+tl-6,8.6),(ty+tl-2,8.6),(ty+tl,6.5)],7,ACERO*.9)
            R.resta(x-2.6,ty+13,5.2,tl-26,9,1.,2.6,.05);R.hexa(x,ty+tl+1,16,8.5,6,LATON)
        # pinza de dos mordazas sobre el hueso
        R.caja(x-20,y-17,40,21,5,15,3.,5,NEGRO);R.resta(x-.9,y-16,1.8,20,7,.6,.5,.01);[R.tornillo(x+k,y-7.5,4.6,20) for k in(-10.5,10.5)];R.caja(x-15,y+3,11,13,3,10,2.4,3,ALU,1);R.caja(x+4,y+3,11,13,3,10,2.4,3,ALU,1);R.caja(x-13.5,y+12,8,7,2,8,2.5,3,GOMA);R.caja(x+5.5,y+12,8,7,2,8,2.5,3,GOMA)
    # modulo: chasis, disipador, conectores y la etiqueta grabada con el nombre
    top=min(cols[x] for x in xs);h0=min(120,max(44,(top-190)*.5))
    R.caja(m0-62,140,474,34,8,13,2.4,4,NEGRO);[R.tornillo(m0+k,157,4.4,21) for k in(-52,402)];R.caja(m0-36,145,250,24,14,10,1.1,2,ALU*.8,1);R.caja(m0-20,147.5,218,19,15,10.5,.8,1.5,.035);R.texto(rot,m0+89,161.3,13.,0,.95,cen=True)
    [R.tornillo(m0+k,157,2.7,24) for k in(-28.5,206.5)]
    for q in range(14):R.caja(m0+232+q*11,143,6.2,28,12,13,1.4,1,NEGRO*1.2)
    sal=[]
    for x0,w0,h1,nc in((m0-16,92,h0*.86,3),(m0+98,128,h0*.52,0),(m1-10,62,h0 if an>700 else 20,2)):   # en el alca, corto: la cabeza queda justo debajo
        R.caja(x0,172,w0,h1,5,12,2.6,4,NEGRO);R.caja(x0+5,177,w0-10,max(8,h1*.34),9,11,1.2,2,ALU*.72,1);[R.tornillo(x0+k,177+max(8,h1*.34)/2,3.,20) for k in(12,w0-12)]
        for q in range(int((h1*.66-16)/6)):R.resta(x0+10,172+h1*.42+q*6,w0-20,2.6,5,.9,1.2,.02)
        for q in range(nc):
            xx=x0+w0*(q+.5)/nc;yy=172+h1;R.torno(xx,[(yy-3,9),(yy+3,9),(yy+4,7.6),(yy+15,7.6),(yy+16,8.6),(yy+22,8.6),(yy+24,5.5),(yy+32,4.6)],8,LATON if q%2 else ACERO*.8,(yy+5,yy+14,2.4));sal.append((xx,yy+30))
    # mazos de cable, cada uno hasta una regleta sobre el hueso
    for xt,k,ids in((b0+an*.30,9,(0,1)),(b0+an*.66,7,(3,4)),(b0+an*.18,5,(2,1))):
        if an<700 and xt>b0+an*.5:continue   # en el alca caeria sobre la cara
        q=[(abs(j-xt),j) for j in range(int(xt-80),int(xt+80)) if 0<=j<W and cols[j]>210]
        if not q:continue
        xx=min(q)[1]
        if min(abs(xx-x) for x in xs)<54:
            o=min(xs,key=lambda x:abs(xx-x));xx=int(np.clip(o+(58 if xx>=o else -58),0,W-1))
            if cols[xx]<=210:continue
        yy=float(cols[xx]);an2=k*6.4+12;R.caja(xx-an2/2,yy-22,an2,15,5,13,2.4,3,NEGRO);R.caja(xx-an2/2+4,yy-10,an2-8,11,4,9,2.,2.5,ALU*.8,1);[R.tornillo(xx+u*(an2/2-4.5),yy-14.5,2.5,18) for u in(-1,1)]
        for j in range(k):
            A=sal[ids[j%2]];A=(A[0]+r.normal(0,1.6),A[1]-4);B=(xx+(j-(k-1)/2)*6.4,yy-24);d=max(40,B[1]-A[1]);js=lambda s:r.normal(0,s);R_=r.choice([2.,2.6,3.3]);P=bez(A,(A[0]+js(12),A[1]+d*.42+abs(js(d*.10))),(B[0]+js(16),B[1]-d*.46-abs(js(d*.12))),B)
            R.cable(P,R_,np.interp(np.linspace(0,1,60),[0,.5,1],[6,r.uniform(4,22),7]),GOMA if r.random()<.72 else NEGRO*1.6,.35 if r.random()<.3 else 0);R.torno(B[0],[(B[1]-8,R_+.9),(B[1]+6,R_+.9)],7,ACERO*.7)
def jaula(R,PX0,PX1,PY0,PY1):
    for lado in(0,1):
        f=(lambda x:x) if not lado else(lambda x:W-x)
        for x,q,z in((40,9,0),(112,6.5,0),(158,4.2,2)):R.torno(f(x),[(-4,q),(H+4,q)],z,ACERO*(.55 if q>5 else .42))
        for i,y in enumerate(np.arange(60,H,164)):
            a,b=sorted((f(22),f(174)));R.caja(a,y-5,b-a,10,4,9,2.2,3,NEGRO)
            for x,q in((40,9),(112,6.5)):
                R.caja(f(x)-q-8,y-15,2*q+16,30,6,q+9,3.,4,NEGRO);R.caja(f(x)-q-3,y-10,2*q+6,20,8,q+9,1.3,2,ALU*.6,1);[R.tornillo(f(x)+k*(q-1),y,3.6,q+17) for k in(-1,1)]
            # diagonales de cable tensado
            if y+164<H+60:R.cable([(f(40),y+14),(f(112),y+150)] if i%2 else [(f(112),y+14),(f(40),y+150)],1.5,3,ACERO*.6)
    for x0 in(PX0,PX1):
        for y0 in(PY0,PY1):   # garras de esquina que sujetan el vidrio
            sx,sy=(1 if x0<W/2 else -1),(1 if y0<H/2 else -1);c=lambda a,b,w,h:(x0+(a if sx>0 else -a-w),y0+(b if sy>0 else -b-h),w,h)
            R.caja(*c(-30,-34,92,46),6,14,3.,5,NEGRO);R.caja(*c(-30,-34,42,108),6,14,3.,5,NEGRO);R.caja(*c(-22,-26,74,28),12,11,1.4,3,ALU*.8,1);R.caja(*c(-22,8,26,56),12,11,1.4,3,ALU*.8,1)
            for a,b in((-9,-12),(18,-12),(42,-12),(-9,22),(-9,50)):R.tornillo(x0+a*sx,y0+b*sy,5.6,23)
    for y in(24,64):R.torno_h(y,5.5 if y==24 else 3.4,ACERO*.5)
def _th(s,y,q,v):
    sl,X,Y=s.vent(0,y-q,W,y+q);h2=np.broadcast_to(q*q-(Y-y)**2,s.Z[sl].shape);s.pon(sl,np.sqrt(np.maximum(h2,0)),h2>0,v,1)
Rel.torno_h=_th
