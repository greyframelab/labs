import numpy as np,sys
R=[(3.678,1,8),(2.228,13,0),(3.378,1,0),(4.588,12,7),(3.472,6,11),(2.229,0,4),(4.275,0,0),(4.364,12,0),(3.517,1,5),(4.464,10,7),(1.571,6,0),(4.569,0,0),(4.361,6,4),(2.029,8,0),(4.643,12,5),(2.770,0,6),(3.384,12,1),(3.415,2,0),(4.377,9,0),(2.553,0,6),(1.009,7,3),(2.986,8,12),(2.550,7,0),(.196,2,0),(3.233,9,11)]
SC={0:.52,1:.50,2:.75,3:.80,4:.80,5:.62,6:.62,7:.72,8:.72,9:.70,10:.75,11:.80,12:.62,13:.68}

TC=[4.553,9.973,15.743,19.186,27.029,39.957,42.836,61.416,64.199,67.330,69.236,69.390,69.676,70.222,71.908,82.559,82.978,83.095,84.783,94.733,95.138,103.937,106.299,110.627,112.648]
HIT=15.5; FIN=18.3; K=(HIT-.35)/(TC[23]-TC[0]); tc=[.35+(x-TC[0])*K for x in TC]; tc[24]=FIN; tc[0]=.10
def escena(vert,seed,fov,zc):
    r=np.random.default_rng(seed); th=np.tan(np.radians(fov/2)); N=25
    z=np.empty(N); z[:]=9.5*(70/9.5)**(r.permutation(N)/(N-1))**.85 if False else 9.5*(66/9.5)**((r.permutation(N)/(N-1))**.85)
    def pon(i,v):
        j=int(np.argmin(abs(z-v))); z[i],z[j]=z[j],z[i]
    pon(0,11.5); pon(24,10.5 if not vert else 13); pon(20,14); pon(12,18); z[23]=8.8 if not vert else 10.5
    X,Y=(.52,.86) if vert else (1.5,.80)
    P=np.zeros((N,2)); rad=2.6/(z*th); order=list(np.argsort(z)); fij={23:(0,0),0:((-.05,.42) if vert else (-.45,.12)),24:((.2,-.45) if vert else (.85,-.25))}
    for i in fij: P[i]=fij[i]
    J=[0,24]
    for i in order:
        if i in fij: continue
        c=r.uniform([-X,-Y],[X,Y],(900,2)); d=np.min(np.hypot(c[:,None,0]-P[J,0],c[:,None,1]-P[J,1])-.80*(rad[J]+rad[i]),1)-.06*np.hypot(c[:,0],c[:,1]); P[i]=c[np.argmax(d)]; J.append(i)
    L=[f'{N} 23 {fov} {HIT} {FIN} {zc}']
    for i in range(N):
        g,a,b=R[i]; x,y=P[i]*z[i]*th; an=r.uniform(-.75,.75)+(np.pi if r.random()<.5 else 0)
        if vert: an+=np.pi/2*(r.random()<.6)
        dr=(np.cos(an),np.sin(an),r.uniform(-.35,.35)); q=r.uniform(-2.6,2.6,6); s=1.0
        if i==23: dr=(1,.10,.02); q=np.array([.35,2.6,.5,-1.12,.3,-.8])
        L.append(' '.join(str(v) if isinstance(v,int) else f'{float(v):.4f}' for v in (g,a,SC[a]*s,*q[:3],b,SC[b]*s,*q[3:],*dr,x,y,-z[i],tc[i])))
    return '\n'.join(L)
if __name__=='__main__':
    open('esc_h.txt','w').write(escena(False,int(sys.argv[1]),52,-3.4)); open('esc_v.txt','w').write(escena(True,int(sys.argv[2]),66,-3.0)); print([round(x,2) for x in tc])
