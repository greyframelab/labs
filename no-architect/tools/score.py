import json,numpy as np
from gen import Az
ST=.1875; HS=[.35,.6,.9,1.6,2.4,3.6,5.5]
N=[8,12,20,15,30,38,20]; SPAN=[2.7,2.6,2.75,2.82,2.65,2.85,2.7]; CUR=[1,.8,1.25,.48,1.75,1,.75]
CUT=[(0,'K'),(1.55,'G'),(3,'D'),(4.1,'Q'),(5.1,'N'),(6,'C'),(6.75,'J'),(7.5,'I'),(8.2,'E'),(9,'O'),(10.7,'F'),(11.45,'K'),(12,'B'),(13.6,'D'),(15,'G'),(15.38,'N'),(15.75,'E'),(16.13,'K'),(16.5,'I'),(16.9,'C'),(17.25,'F'),(17.63,'D'),(18,'L'),(19.1,'M'),(20.1,'R'),(21,'E'),(22.3,'C'),(23,'D')]
H=[]
for b in range(7):
    a=Az(f'golpes{b}'); u=np.sort([ (i+a.r(-.35,.35))/N[b] for i in range(N[b])]); u=np.clip(u,0,1); u[0]=0; t=SPAN[b]*u**CUR[b]
    if b==5: t=np.concatenate([g+np.sort([a.u()**1.6 for _ in range(N[b]//4+1)])*.62 for g in (0,.75,1.5,2.25)])
    if b in(2,4): t=np.where([a.u()<.6 for _ in t],np.round(t/(ST/2))*(ST/2),t)
    for x in np.sort(t): H.append([3*b+float(x),a.c(HS),a.r(-1,1)])
for t,_ in CUT:
    if t<21: 
        j=[i for i,h in enumerate(H) if abs(h[0]-t)<.09]
        for i in j[1:][::-1]: H.pop(i)
        if j: H[j[0]]=[t,5.5,H[j[0]][2]]
        else: H.append([t,5.5,0.])
H.sort(); O=[]
for h in H:
    if not O or h[0]-O[-1][0]>.028: O.append(h)
    elif h[1]>O[-1][1]: O[-1][1]=h[1]
H=O+[[36-t-.02,h,x] for t,h,x in O[::-1] if 12.05<t<14.98]           # compas 7 = compas 4 al reves
WARP=[['repeat',7.875,.375,.125],['tape',11.3,.52,0],['repeat',13.125,.375,.125],['repeat',15.75,.375,.0833333],['rev',16.5,.4,0],['repeat',17.25,.375,.125],['repeat',19.875,.225,.075]]
DARK=[[2.93,3],[5.93,6],[8.93,9],[11.82,12],[14.93,15],[16.05,16.125],[17.92,18],[20.9,21]]
END=23.9
json.dump(dict(H=H,CUT=CUT,WARP=WARP,DARK=DARK,END=END),open('score.json','w')); 
if __name__=='__main__': print(len(H),'golpes',len(CUT),'cortes'); print([sum(3*b<=h[0]<3*b+3 for h in H) for b in range(8)])
