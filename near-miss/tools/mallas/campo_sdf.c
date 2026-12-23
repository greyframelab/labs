#include "formas.c"
// campo_sdf tipo x0 x1 y0 y1 z0 z1 h > float32 | modo puntos: campo_sdf tipo - < xyz > mt,nx,ny,nz
int main(int c,char**a){int ty=atoi(a[1]),m;
 if(c<5){float p[3];while(fread(p,4,3,stdin)==3){float e=c>3?atof(a[3]):.004,o[4];V q={p[0],p[1],p[2]};obj(ty,q,&m);o[0]=m;for(int k=0;k<3;k++){V u=q,w=q;(&u.x)[k]+=e;(&w.x)[k]-=e;int t;o[k+1]=obj(ty,u,&t)-obj(ty,w,&t);}fwrite(o,4,4,stdout);}return 0;}
 float b[6],h=atof(a[8]);for(int i=0;i<6;i++)b[i]=atof(a[i+2]);int nx=(b[1]-b[0])/h+1,ny=(b[3]-b[2])/h+1,nz=(b[5]-b[4])/h+1;float*F=malloc((size_t)4*nx*ny*nz);
 #pragma omp parallel for schedule(dynamic)
 for(int i=0;i<nx;i++)for(int j=0;j<ny;j++)for(int k=0;k<nz;k++){int t;V p={b[0]+i*h,b[2]+j*h,b[4]+k*h};F[((size_t)i*ny+j)*nz+k]=obj(ty,p,&t);}
 int n[3]={nx,ny,nz};fwrite(n,4,3,stdout);fwrite(F,4,(size_t)nx*ny*nz,stdout);}
