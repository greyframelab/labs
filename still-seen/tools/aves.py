import sys,numpy as np
from rx import *
import craneos
V=lambda *a:np.array(a,float)
def ave(n,H,S,cuello,K,rc,pico,quilla,ala,pata,cola,carne_t,plumas,nc=13,pies=1.,ob=.13,rh=1.,anis=0,palm=0,alaf=1.):
    s=Placa(ob);H,S,K=V(*H),V(*S),V(*K);D=S-H;L=np.linalg.norm(D);d=D/L;N=V(-d[1],d[0]);q=lambda a,b:H+d*a*L+N*b*L   # a: a lo largo del tronco, b: hacia el lomo
    r0=.030*L*rh
    # tronco
    s.columna([q(-.36,.02),q(-.12,.115),q(.18,.150)],9,lambda t:r0*(.75+.35*t),lambda t:.020*L,lambda t:-.3,dens=1.1);th=s.columna([q(.18,.150),q(.55,.150),q(.94,.085)],6,lambda t:r0*1.02,lambda t:.062*L*(1-.4*t),lambda t:-.15)
    s.columna([q(-.36,.02),q(-.50,-.035),q(-.60,-.06)],6,lambda t:r0*(.72-.25*t),lambda t:.018*L,tr=lambda t:.02*L);s.lamina([q(-.60,-.03),q(-.70,.03),q(-.73,-.06),q(-.66,-.11),q(-.60,-.08)],.010*L*2,0,6)
    for z in(-1,1):
        s.lamina([q(-.34,.05),q(-.10,.17),q(.20,.19),q(.30,.14),q(.10,.075),q(-.08,.02),q(-.26,-.05),q(-.38,-.06)],.020*L,z*.05*L,8)
        s.tubo([q(-.02,.0),q(-.22,-.10),q(-.44,-.155),q(-.56,-.15)],[.012*L,.008*L,.006*L,.004*L],.3,.9);s.anillo(q(0,0),.042*L,.042*L,.010*L,.9,z*.05*L);s.tubo([(*q(-.04,.02),z*.05*L),(*q(-.30,-.02),z*.05*L)],[.020*L,.012*L],.5,.8)
    # esternon, coracoides, horquilla, escapula
    qd,qa,qb=quilla
    s.tubo([q(.86,-.22),q(.60,-.33),q(.25,-.36),q(-.05,-.30)],[.018*L,.013*L,.011*L,.007*L],.4,.9)
    if qd>0:s.lamina([q(.84,-.23),q(.92,-.23-qd*.75),q(.78,-.25-qd),q(.48,-.34-qd*.72),q(.10,-.37-qd*.16),q(.0,-.32),q(.45,-.33)],.011*L,0,10);s.tubo([q(.90,-.25),q(.88,-.25-qd*.85),q(.62,-.30-qd*.86),q(.20,-.37-qd*.25)],[.008*L,.010*L,.008*L,.005*L],.2,.8)
    for z in(-1,1):
        s.largo((*q(.84,-.20),z*.05*L),(*q(1.0,.02),z*.13*L),.019*L*rh,1.6,1.7);s.tubo([(*q(1.0,.04),z*.12*L),(*q(.72,.13),z*.13*L),(*q(.36,.12),z*.12*L)],[.017*L,.013*L,.007*L],.4,.9);s.tubo([(*q(1.01,.05),z*.11*L),(*q(1.10,-.10),z*.07*L),(*q(.98,-.26),0)],[.009*L,.0085*L,.0075*L],.4,.9)
    for k,(m,dd,NN,l) in enumerate(th):
        for z in(-1,1):
            a=(m[0],m[1]);u=k/5;e=q(.05+.72*u,-.345+.09*u);c=(V(*a)+e)/2+d*(-.10*L)*(1-.3*u);s.costilla(a,c,e,z*.17*L,.0085*L*rh,1.5);w=(V(*a)*.45+e*.55)+d*(-.035*L)
            if 0<k<5:s.tubo([(*w,z*.17*L),(*(w-d*.085*L+N*.045*L),z*.17*L)],[.007*L,.004*L],.2,1.)
    # cuello y craneo
    cu=[q(.94,.085)]+[V(*c) for c in cuello]+[K+V(-rc*.80,-rc*.35)];s.columna(cu,nc,lambda t:r0*(1.02-.34*t),lambda t:.012*L*(1+1.*(t<.2)),lambda t:-.4,lambda t:.012*L,lado=1)
    g=lambda a,b:K+V(a*np.cos(anis)-b*np.sin(anis),a*np.sin(anis)+b*np.cos(anis))*rc
    if n=='raphus':craneos.dodo(s,g,rc)
    else:
        s.lamina([g(-1.,.02),g(-.80,.62),g(-.2,.93),(g(.45,.80)),g(.95,.36),g(.98,-.05),g(.5,-.42),g(-.2,-.62),g(-.80,-.52)],.085*rc,0,9);s.tubo([g(-1,.0),g(-.80,.64),g(-.2,.95),g(.48,.80),g(1.0,.34)],[.045*rc]*4,.2,1.1)
        s.anillo(g(.28,.12),.47*rc,.47*rc,.032*rc,1.);[s.tubo([g(.28+.33*np.cos(t),.12+.33*np.sin(t)),g(.28+.33*np.cos(t+.36),.12+.33*np.sin(t+.36))],[.055*rc]*2,.2,.55) for t in np.linspace(0,2*np.pi,15)[:-1]];s.lamina([g(-.62,-.1),g(-.75,.28),g(-.45,.62),g(-.12,.55),g(-.1,.1),g(-.3,-.2)],.05*rc,0,8)
        s.tubo([g(-.42,-.50),g(-.36,-.78)],[.10*rc,.085*rc],.4);s.tubo([g(-.36,-.74),g(.35,-.62),g(1.05,-.34)],[.028*rc,.024*rc,.030*rc],.2,1.)
        pl,ph,pg,man=pico   # largo, alto, gancho, mandibula
        sup=[g(.86,.34),g(1.+pl*.35,.34*ph+.10+.05*ph),g(1.+pl*.78,.18*ph+.03),g(1.+pl,-.12-pg*.55),g(1.+pl*.97,-.30-pg),g(1.+pl*.80,-.17-pg*.22),g(1.+pl*.4,-.14),g(.90,-.22)];s.lamina(sup,.080*rc,0,9);s.tubo(sup[:5],[.055*rc,.050*rc,.045*rc,.050*rc,.018*rc],.2,1.1);s.anillo(g(1.+pl*.22,.05+.06*ph),pl*.13*rc,.075*rc,.018*rc,.9,0,-.1)
        inf=[g(-.42,-.80),g(.30,-.92),g(1.+pl*.35,-.44-man*.30),g(1.+pl*.86,-.38-pg*.35),g(1.+pl*.84,-.30-pg*.2),g(1.+pl*.3,-.30),g(.3,-.72)];s.lamina(inf,.070*rc,0,8);s.tubo([g(-.48,-.78),g(.3,-.90),g(1.+pl*.4,-.42-man*.24),g(1.+pl*.86,-.36-pg*.3)],[.085*rc,.060*rc,.055*rc,.022*rc],.4,1.)
    pl,ph,pg,man=pico
    # ala plegada
    hl,ul,cl,rw=ala;sh=q(1.0,.05)
    for z in(-1,1):
        zz=z*.17*L;e=q(1.0-hl*.98,.05-hl*.10+z*.012);w=e+(d*.80-N*.42)*ul*L;s.largo((*sh,zz),(*e,zz),rw*L,1.55,1.45,.010*L);s.largo((*e,zz),(*w,zz),rw*.82*L,1.5,1.5,-.035*L*ul*2);s.largo((*(e+N*.034*L),zz),(*w,zz),rw*.50*L,1.4,1.5,.012*L)
        c=w-(d*.95-N*(-.10))*cl*L;s.largo((*w,zz),(*c,zz),rw*.66*L,1.8,1.4);s.tubo([(*(w-N*.02*L),zz),(*((w+c)/2-N*.032*L),zz),(*(c-N*.012*L),zz)],[rw*.34*L]*3,.3,.9);f=c-(d*.96+N*.12)*cl*.62*L;s.largo((*c,zz),(*((c+f)/2),zz),rw*.52*L,1.4,1.2);s.largo((*((c+f)/2),zz),(*f,zz),rw*.38*L,1.4,.5);s.tubo([(*w,zz),(*(w-d*.10*L+N*.03*L),zz)],[rw*.40*L,rw*.2*L],.3)
        for k in range(plumas[0]):
            u=k/max(1,plumas[0]-1);b=c+(w-c)*u if u<.5 else e+(w-e)*(1-u)*1.;t=b-(d*(1.-.45*u)+N*(.16+.30*u))*plumas[1]*L*(1-.35*u);s.tubo([(*b,zz),(*((b+t)/2-N*.02*L),zz),(*t,zz)],[.0056*L,.0042*L,.0014*L],.1,.8);s.carne([(*b,zz),(*((b+t)/2-N*.02*L),zz),(*t,zz)],[.010*L,.020*L,.008*L],.30*alaf)
    # cola
    ct,na,cw=cola;ct=V(*ct);b=q(-.70,-.03)
    for k in range(na):o=(k-(na-1)/2)/na;t=ct+N*o*cw*2.6*L+d*abs(o)*.10*L;m_=(b+t)/2+N*o*cw*1.0*L;s.tubo([b,m_,t],[.0075*L,.0052*L,.0016*L],.1,.95);s.carne([b,m_,t],[.022*L,.034*L,.024*L],.42)
    # patas
    fl,tl,ml,rp,dedos,sep=pata;y0=.012
    for z,o in((1,sep),(-1,-sep)):
        zz=z*.10*L;h=q(0,0);A_=V(H[0]+o*.35,0);tm=V(H[0]+o+.02*L*pies,y0+.030*L*pies);an=tm+V(-.16*ml,np.sqrt(max(0,1-.16**2))*ml);k_=None
        a,b=h,an;dd=np.linalg.norm(b-a);f_=min(fl,.98*dd) if fl+tl>dd else fl;D_=min(dd,(fl+tl)*.995);u=(b-a)/dd;x=(fl*fl-tl*tl+D_*D_)/(2*D_);y=np.sqrt(max(0,fl*fl-x*x));kn=a+u*x+V(-u[1],u[0])*y
        s.tubo([(*h,zz*.8),(*(h+V(.004,-.004)),zz*.8)],[rp*1.6,rp*1.5],.5);s.largo((*h,zz),(*kn,zz),rp*1.05,1.45,1.5,.012*L);s.tubo([(*(kn+V(.35,.3)*rp*3),zz),(*(kn+V(.45,-.1)*rp*3),zz)],[rp*.75]*2,.4,.8);s.largo((*kn,zz),(*an,zz),rp*.98,1.6,1.35,.006*L);s.tubo([(*(kn+V(-1.2,-1.8)*rp),zz),(*((kn*.42+an*.58)+V(-.8,0)*rp),zz)],[rp*.55,rp*.16],.4,.9);s.largo((*an,zz),(*tm,zz),rp*.92,1.45,1.6)
        for ang,ls in dedos:s.falanges(tm,ang,[v*L for v in ls],rp*.62,-.10 if np.cos(ang)>0 else .12,zz,.045*L*pies,1.)
        if palm:s.lamina([tm,tm+V(.30,-.05)*L,tm+V(.36,-.075)*L,tm+V(.10,-.09)*L],.012,zz,6,True)
        s.carne([(*h,zz),(*((h+kn)/2),zz),(*kn,zz)],[.17*L,.15*L,.09*L],.85);s.carne([(*kn,zz),(*(kn*.6+an*.4),zz),(*an,zz)],[.095*L,.075*L,rp*2.0],.9);s.carne([(*an,zz),(*tm,zz)],[rp*1.9,rp*2.1]);[s.carne([(*tm,zz),(*(tm+V(np.cos(a_),np.sin(a_)-.10)*sum(l_)*L*1.02),zz)],[rp*1.6,rp*.9]) for a_,l_ in dedos]
    for ps,rs in carne_t(q,cu,g,L,rc):s.carne(ps,rs,.92)
    s.carne([g(.6,.05),g(1.+pl*.5,-.02),g(1.+pl*.95,-.12-pg*.5)],[.42*rc*max(.6,ph*.55),.24*rc*ph,.09*rc],.5);s.fin(n)
def normal(gord=1.,cu_=1.,vent=0.):
    def f(q,cu,g,L,rc):
        c=[tuple(x) for x in cu];return[([q(-.70,-.04),q(-.40,-.08),q(.10,-.13-vent),q(.60,-.13-vent*.6),q(1.0,-.02),cu[1]],[.06*L,.17*L*gord,.33*L*gord,.36*L*gord,.23*L*gord,.13*L*cu_]),([q(.9,.0)]+c[1:]+[g(0,.05)],[.24*L*gord]+[.125*L*cu_]*(len(c)-2)+[.105*L*cu_,rc*1.10]),([g(-.2,.05),g(.6,.02)],[1.12*rc,.80*rc])]
    return f
P3=[(.04,[.13,.10,.075]),(-.10,[.15,.11,.08]),(-.30,[.10,.08,.05]),(np.pi+.10,[.10,.05])]
R={}
R['ectopistes']=lambda:ave('ectopistes',(-.03,.42),(.32,.555),[(.415,.655),(.40,.735),(.445,.795)],(.515,.825),.052,(1.35,.55,.10,.4),(.20,0,0),(.50,.62,.42,.030),(.135,.205,.115,.0078,P3,.035),((-1.02,.225),10,.10),normal(.98,.90,.03),(13,1.20))
R['conuropsis']=lambda:ave('conuropsis',(-.02,.40),(.27,.585),[(.36,.67),(.375,.725)],(.445,.785),.070,(.80,1.50,.40,1.),(.17,0,0),(.48,.58,.40,.031),(.12,.185,.075,.0088,[(.05,[.12,.10,.08]),(-.22,[.14,.10,.08]),(np.pi+.05,[.10,.07]),(np.pi+.32,[.13,.09,.06])],.03),((-1.00,.10),10,.14),normal(1.0,1.15,.02),(13,1.10),nc=11)
R['moho']=lambda:ave('moho',(-.02,.40),(.26,.545),[(.35,.64),(.35,.71),(.395,.765)],(.465,.795),.052,(2.0,.18,.34,.15),(.14,0,0),(.44,.56,.38,.028),(.12,.215,.170,.0068,P3,.035),((-1.02,.20),9,.16),normal(.92,.85,.01),(12,1.05),nc=13)
R['pinguinus']=lambda:ave('pinguinus',(-.085,.20),(-.005,.565),[(.045,.665),(.02,.735),(.055,.785)],(.13,.810),.050,(2.15,1.50,.30,1.1),(.115,0,0),(.33,.24,.16,.024),(.085,.150,.052,.0098,[(.0,[.13,.10,.07]),(-.16,[.14,.10,.07]),(-.42,[.10,.07,.05])],.035),((-.235,.045),8,.10),normal(.82,.85,.0),(9,.30),nc=13,palm=1,rh=1.1)
R['raphus']=lambda:ave('raphus',(-.09,.405),(.255,.465),[(.375,.50),(.405,.60),(.375,.69)],(.440,.765),.074,(2.10,1.40,.62,1.2),(.05,0,0),(.26,.21,.12,.020),(.165,.225,.135,.0150,[(.06,[.15,.11,.08]),(-.10,[.17,.12,.09]),(-.30,[.13,.09,.06]),(np.pi+.05,[.12,.06])],.055),((-.46,.52),7,.16),normal(1.28,1.25,.05),(8,.26),nc=13,rh=1.25,pies=1.1)
if __name__=='__main__':
    for k in sys.argv[1:] or R:R[k]();print(k)
