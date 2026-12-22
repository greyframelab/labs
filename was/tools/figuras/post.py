import sys,numpy as np,cv2,OpenEXR
s=sys.argv[1]
f=OpenEXR.File(f'out/{s}.exr',separate_channels=True);ch=f.channels();k=list(ch)
g=lambda e:next(np.array(ch[c].pixels) for c in k if c.split('.')[-1]==e)
im=np.stack([g(c) for c in'RGB'],-1).astype(np.float32)
h,w=im.shape[:2];im=np.minimum(im,40)
ex={'A':2.0,'B':1.6,'C':2.1,'D':1.6}[s];im*=ex
q=cv2.resize(im,(w//4,h//4),interpolation=cv2.INTER_AREA);bl=0
for sg,a in((1.2*w/1920,.12),(5*w/1920,.07),(18*w/1920,.05),(60*w/1920,.045)):bl=bl+cv2.GaussianBlur(np.minimum(q,12),(0,0),sg)*a
im=im*.86+cv2.resize(bl,(w,h),interpolation=cv2.INTER_CUBIC)
# curva filmica suave, sin quemar: conserva el tono del acento
L=im.max(-1,keepdims=True);t=1-np.exp(-L*1.25);im=im/np.maximum(L,1e-6)*t;im=im+(t**6)*.35*(1-im)
im=np.clip(im,0,1)**(1/2.2)
yy,xx=np.mgrid[0:h,0:w];r=((xx/w-.5)**2*1.1+(yy/h-.5)**2)[...,None];im*=1-.55*r
n=np.random.default_rng(1).normal(0,1,(h,w)).astype(np.float32);im+=(cv2.GaussianBlur(n,(0,0),.7)*.009)[...,None]
cv2.imwrite(f'out/{s}.png',(np.clip(im,0,1)[...,::-1]*255).astype(np.uint8))
