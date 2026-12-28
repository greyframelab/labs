# STILL SEEN · hornea las capas de cada placa (webp). python3 hornea.py [ids]
# Necesita los .npz de aves.py / otros.py y, para el tilacino, carne2.npy y hueso2.npy de proy.py + tilacino.py, en la carpeta de trabajo ($SS)
import os,sys,json,numpy as np,cv2,cairocffi as cairo
O=os.path.abspath(os.path.dirname(__file__))+'/../tx/';os.chdir(os.environ.get('SS','.'))
W,H,K,E,SC=2560,1440,1.5,.985,2000;W2,H2=int(W*K),int(H*K);PX0,PX1,PY0,PY1=196,W-196,92,H-92
IDS=['thylacinus','ectopistes','raphus','ecnomiohyla','pinguinus','equus','conuropsis','hydrodamalis','chelonoidis','neomonachus','moho','incilius']
u8=lambda x:(np.clip(x,0,1)*255+.5).astype(np.uint8);ss=lambda a,b,x:np.clip((x-a)/(b-a),0,1)**2*(3-2*np.clip((x-a)/(b-a),0,1))
def no(sx,sy,seed,o=4,w=W2,h=H2,k=K):
    r=np.random.default_rng(seed);z=np.zeros((h,w),np.float32);a=.5
    for q in range(o):z+=a*cv2.resize(r.random((max(3,int(h/k/sy*2**q)+3),max(3,int(w/k/sx*2**q)+3))).astype(np.float32),(w,h),interpolation=cv2.INTER_CUBIC);a*=.5
    return z/(1-.5**o)
def capa(fn,k=K):
    w,h=int(W*k),int(H*k);su=cairo.ImageSurface(cairo.FORMAT_ARGB32,w,h);c=cairo.Context(su);c.scale(k,k);c.set_line_join(cairo.LINE_JOIN_ROUND);c.set_line_cap(cairo.LINE_CAP_ROUND);fn(c);return np.frombuffer(su.get_data(),np.uint8).reshape(h,w,4).copy()
def recto(a):al=np.maximum(a[...,3:4],1)/255;a[...,:3]=np.clip(a[...,:3]/al,0,255);return a
def caja(c,x,y,w,h,hl=.20,r=3):
    r=min(r,w/2,h/2);c.new_sub_path();[c.arc(px,py,r,a0,a0+np.pi/2) for px,py,a0 in((x+w-r,y+r,-np.pi/2),(x+w-r,y+h-r,0),(x+r,y+h-r,np.pi/2),(x+r,y+r,np.pi))];c.close_path();g=cairo.LinearGradient(0,y,0,y+h);g.add_color_stop_rgb(0,.10,.115,.13);g.add_color_stop_rgb(.12,.045,.05,.06);g.add_color_stop_rgb(1,.018,.02,.025);c.set_source(g);c.fill()
    c.set_line_width(1.2);c.set_source_rgba(.75,.88,.95,hl);c.move_to(x+r,y+.8);c.line_to(x+w-r,y+.8);c.stroke();c.set_source_rgba(.6,.75,.85,hl*.45);c.move_to(x+.8,y+r);c.line_to(x+.8,y+h-r);c.stroke()
def torn(c,x,y,r=4.2):c.arc(x,y,r,0,7);c.set_source_rgb(.30,.34,.38);c.fill();c.arc(x,y,r*.52,0,7);c.set_source_rgb(.03,.035,.04);c.fill()
def metal(c,x,y,w,h):
    g=cairo.LinearGradient(x,y,x+w,y+h);[g.add_color_stop_rgb(p,*v) for p,v in((0,(.62,.72,.77)),(.35,(.36,.44,.49)),(.55,(.72,.82,.87)),(1,(.30,.37,.42)))];c.rectangle(x,y,w,h);c.set_source(g);c.fill();c.set_line_width(1);c.set_source_rgba(1,1,1,.5);c.rectangle(x+.5,y+.5,w-1,h-1);c.stroke()
def fondo(c):
    r=np.random.default_rng(12)
    for x,y,w,h in((250,300,250,64),(330,240,40,420),(520,980,420,46),(1010,190,60,330),(1070,240,330,50),(1480,960,380,56),(1980,240,54,560),(2050,820,190,70),(1740,200,150,30),(1330,1010,50,190)):caja(c,x,y,w,h)
    for _ in range(40):caja(c,r.uniform(230,2280),r.uniform(170,1180),r.choice([8,14,26,90]),r.choice([6,10,18,60]))
def jaula(c):
    for x in(58,84,112,150,W-150,W-112,W-84,W-58):c.set_line_width(2.4);c.set_source_rgb(.20,.27,.33);c.move_to(x,0);c.line_to(x,H);c.stroke()
    for y in np.arange(38,H,118):
        for a,b in((44,164),(W-164,W-44)):
            c.set_line_width(2.);c.set_source_rgb(.30,.39,.46);c.move_to(a,y);c.line_to(b,y);c.stroke()
            for x in((58,84,112,150) if a<W/2 else(W-150,W-112,W-84,W-58)):c.arc(x,y,3.2,0,7);c.set_source_rgb(.62,.74,.82);c.fill()
    for y in(22,46,70):c.set_line_width(2.2);c.set_source_rgb(.18,.25,.31);c.move_to(0,y);c.line_to(W,y);c.stroke()
    c.set_line_width(1.6);c.set_source_rgba(.60,.85,.95,.55);c.rectangle(PX0,PY0,PX1-PX0,PY1-PY0);c.stroke()
    for x in(PX0-16,PX1-58):
        for y in(PY0-34,PY1-66):metal(c,x,y,34,100);metal(c,x+42,y+8,32,84);[torn(c,x+17,y+v,5) for v in(18,50,82)];torn(c,x+58,y+28,4);torn(c,x+58,y+72,4)
def armazon(cols,b0,b1,seed):
    r=np.random.default_rng(seed);an=b1-b0;n=5 if an>1200 else 4 if an>800 else 3;xs=[]
    for i in range(n):
        x=b0+an*(.13+.74*i/(n-1));q=[(abs(j-x),j) for j in range(int(x-60),int(x+60)) if 0<=j<W and cols[j]>210]
        if q:xs.append(min(q)[1])
    cx=(xs[0]+xs[-1])/2;m0=cx-150+r.uniform(-60,60);m1=m0+270+r.uniform(-20,30)
    def f(c):
        caja(c,min(xs)-62,150,max(xs)-min(xs)+124,14);yb=1150;caja(c,470,yb,1650,15);caja(c,520,yb+22,560,9);caja(c,1380,yb+22,640,9)
        for x in(560,905,1290,1690,2040):caja(c,x-26,yb-9,52,34);torn(c,x-14,yb+8);torn(c,x+14,yb+8)
        for x in xs:y=cols[x];caja(c,x-4,150,8,y-150);caja(c,x-15,y-12,30,22);torn(c,x-7,y-1,3);torn(c,x+7,y-1,3);metal(c,x-10,min(300+(int(x)%5)*14,150+(y-150)*.45),20,min(42,(y-150)*.3))
        top=min(cols[x] for x in xs);h0=min(120,max(40,(top-190)*.5));caja(c,m0-60,150,470,26);caja(c,m0,176,44,h0);caja(c,m1,176,30,h0*1.15);caja(c,m0-20,170+h0,86,30);[torn(c,m0-45+q*54,163,3.6) for q in range(9)]
        for x0,y0,w0,h1 in((m0-14,190,72,h0*.8),(m1-6,186,42,h0),(m0+76,176,150,56)):
            for _ in range(9):a,b=r.uniform(x0,x0+w0-10),r.uniform(y0,y0+h1-8);(metal if r.random()<.22 else caja)(c,a,b,r.uniform(6,30),r.uniform(3,11))
        for q in range(6):x=m0+76+24*q;c.set_line_width(1.6);c.set_source_rgb(.34,.42,.47);c.move_to(x,180);c.line_to(x,228);c.stroke()
        for (xa,ya,xt,k) in((m0+22,200+h0,b0+an*.30,11),(m1+15,176+h0*1.15,b0+an*.66,8),(m0+40,200+h0,b0+an*.18,6)):
            q=[(abs(j-xt),j) for j in range(int(xt-80),int(xt+80)) if 0<=j<W and cols[j]>210]
            if not q:continue
            xx=min(q)[1];yy=cols[xx]+6
            for _ in range(k):
                j=lambda s:r.normal(0,s);d=max(30,yy-ya);A=(xa+j(16),ya+j(3));B=(xx+j(13),yy+j(6));C1=(xa+j(26),ya+d*.35+abs(j(d*.2)));C2=(xx+j(34),yy-d*.42-abs(j(d*.2)));c.set_line_width(r.uniform(1.6,4.6));c.set_source_rgb(.022,.026,.032);c.move_to(*A);c.curve_to(*C1,*C2,*B);c.stroke();c.set_line_width(.8);c.set_source_rgba(.55,.72,.8,.30);c.move_to(A[0]-1,A[1]-1);c.curve_to(C1[0]-1,C1[1]-1,C2[0]-1,C2[1]-1,B[0]-1,B[1]-1);c.stroke()
    return f
W_=lambda n,im,q:cv2.imwrite(O+n+'.webp',im,[cv2.IMWRITE_WEBP_QUALITY,q])
def comunes():
    k=.5;w,h=1280,720;f=no(420,520,31,5,w,h,k);a=(1-np.abs(2*no(260,420,32,4,w,h,k)-1))**9;b=(1-np.abs(2*no(150,700,33,3,w,h,k)-1))**16;W_('film',np.stack([u8(b),u8(a),u8(f)],2),96)
    g=lambda fn,s:cv2.GaussianBlur(capa(fn,.5)[...,3].astype(np.float32)/255,(0,0),s*.5);a2=g(lambda c:[caja(c,x,y,w,h) for x,y,w,h in((1000,430,16,560),(230,560,600,12),(1760,600,520,10),(1560,220,12,420))],3.5);W_('atras',np.stack([u8(a2*0),u8(a2),u8(g(fondo,15))],2),92);W_('jaula',recto(capa(jaula)),88)
def animal(n,i):
    if n=='thylacinus':C=np.load('carne2.npy');R=np.load('hueso2.npy')
    else:z=np.load(n+'.npz');C=z['C'].astype(np.float32);R=z['R'].astype(np.float32)
    C,R=C[::-1].astype(np.float32),R[::-1].astype(np.float32);bh,bw=C.shape;m=(C>.004)|(R>.0015);c_=np.where(m.any(0))[0];f_=np.where(m.any(1))[0];b0,b1,t0,t1=c_[0],c_[-1],f_[0],f_[-1];k=E*1000/SC;OX=1286-(b0+b1)/2*k;alto=(t1-t0)*k;suelo=min(1088,652+alto/2);OY=suelo-t1*k
    M=np.float32([[k*K,0,OX*K],[0,k*K,OY*K]]);c2=np.maximum(cv2.warpAffine(C,M,(W2,H2),flags=cv2.INTER_LINEAR),0);h2=np.maximum(cv2.warpAffine(R,M,(W2,H2),flags=cv2.INTER_LINEAR),0)
    gx=(np.arange(W2)/K-OX)/k/SC-1.16-.06;mx=np.repeat(gx[None].astype(np.float32),H2,0);my=((bh-(np.arange(H2)/K-OY)/k)/SC)[:,None].astype(np.float32);st=np.zeros((H2,W2),np.float32)
    if n=='thylacinus':sx=(mx+.66)/.62;st=ss(.42,.70,.5+.5*np.cos(6.2832*(sx*15+(no(160,120,9,3)-.5)*1.1+(.62-my)*1.1)))*ss(0,.04,sx)*ss(1,.95,sx)*ss(.36+.10*sx,.53,my)
    if n=='equus':st=ss(.45,.70,.5+.5*np.cos(6.2832*(mx*13+my*3.4*ss(.25,.45,mx)+(no(200,160,9,3)-.5)*1.4)))*ss(-.10,.22,mx)*ss(.36,.48,my)*.9
    g=np.random.default_rng(2).random((H2,W2)).astype(np.float32);g=cv2.GaussianBlur(g,(0,0),1.1);g=(g-g.mean())/g.std();pelo=cv2.resize(np.random.default_rng(6).random((H2//2,W2//14)).astype(np.float32),(W2,H2),interpolation=cv2.INTER_CUBIC)
    q=np.percentile(C[C>.02],97);c2*=min(1.7,max(.75,.20/q));c2*=(.80+.40*no(120,120,4,4))*(.90+.20*no(10,34,3,2))*(.92+.16*pelo);T=np.exp(-c2*(17+15*st))
    d=.019 if n=='thylacinus' else float(np.clip(np.percentile(R[R>.004],88),.012,.034));n2=np.clip(h2/d,0,1.7);dd=n2-cv2.GaussianBlur(n2,(0,0),7);n2=np.clip(n2+dd*.95,0,1.8)*np.clip(1+.045*g,.8,1.2);b2=np.exp(-((c2-.004)/.0045)**2)*(c2>.0006)
    W_(n+'-cuerpo',np.stack([u8(b2),u8(n2/1.8),u8(np.sqrt(T))],2),93)
    hb=cv2.resize(h2,(W,H),interpolation=cv2.INTER_AREA)>.0035;cols=[int(np.argmax(hb[:,x])) if hb[:,x].any() else -1 for x in range(W)];B0,B1=b0*k+OX,b1*k+OX
    W_(n+'-delante',recto(capa(armazon(cols,B0,B1,i+3))),88);json.dump({'b':[round(float(v),1) for v in(B0,B1,t0*k+OY,suelo)],'k':round(float(k*SC),2),'ox':round(float(OX+(.06+1.16)*k*SC),1),'oy':round(float(OY+(bh-.005*SC)*k),1),'col':cols[::4]},open(O+n+'.json','w'),separators=(',',':'));print(n,round(float(q),3),round(d,4),flush=True)
if __name__=='__main__':
    if len(sys.argv)<2:comunes()
    for i,n in enumerate(IDS):
        if len(sys.argv)<2 or n in sys.argv[1:]:animal(n,i)
