"""ROSTRO · une los trozos de la película (tNN.mp4 + .json) y el sonido: python3 montar.py <carpeta>. Para si falta un solo fotograma."""
import glob,json,subprocess,sys
D=sys.argv[1]; run=lambda *a:subprocess.run(a,check=True); out=lambda *a:subprocess.run(a,check=True,capture_output=True,text=True).stdout
fs=sorted(glob.glob(D+'/t*.mp4')); pos=0
for f in fs:
    a,z=json.load(open(f+'.json')); n=int(out('ffprobe','-v','error','-count_packets','-show_entries','stream=nb_read_packets','-of','csv=p=0',f).strip().strip(',')); assert a==pos and n==z-a,(f,a,z,n,pos); pos=z
print(len(fs),'trozos',pos,'fotogramas'); DUR=pos/60
open('lista.txt','w').write(''.join(f"file '{f}'\n" for f in fs)); run('ffmpeg','-v','error','-y','-f','concat','-safe','0','-i','lista.txt','-c','copy','video.mp4')
# el sonido empieza 0,1 s dentro del archivo; entra y se va con la imagen, que funde a negro para que el bucle respire
af=f'atrim=start=0.1,asetpts=PTS-STARTPTS,afade=t=in:d=0.8,afade=t=out:st={DUR-1.9:.3f}:d=1.8,apad,atrim=end={DUR:.4f}'
run('ffmpeg','-v','error','-y','-i','video.mp4','-i',D+'/audio.wav','-map','0:v','-map','1:a','-c:v','copy','-af',af,'-c:a','aac','-b:a','320k','-movflags','+faststart','master.mp4')
COL=['-color_primaries','bt709','-color_trc','bt709','-colorspace','bt709','-pix_fmt','yuv420p']
for n,br,mx,ab in (('sala','24M','40M','320k'),('ligera','2600k','6M','160k')):
    for p in ('1','2'):
        run('ffmpeg','-v','error','-y','-i','master.mp4',*COL,'-c:v','libx264','-preset','slow','-b:v',br,'-maxrate',mx,'-bufsize',mx,'-profile:v','high','-level','4.2','-g','120','-pass',p,'-passlogfile',n,*(['-an','-f','null','/dev/null'] if p=='1' else ['-c:a','aac','-b:a',ab,'-movflags','+faststart',f'ROSTRO_pelicula_{n}.mp4']))
run('ffmpeg','-v','error','-y','-i','master.mp4','-vf',"select='not(mod(n,287))',scale=384:-1,tile=6x8",'-frames:v','1','-q:v','3','revision.jpg')
# uniones: el salto en cada empalme frente a los de al lado
raw=subprocess.run(['ffmpeg','-v','error','-i','video.mp4','-vf','scale=160:90,format=gray','-f','rawvideo','-'],check=True,capture_output=True).stdout; B=160*90
dif=lambda i:sum(abs(x-y) for x,y in zip(raw[(i-1)*B:i*B],raw[i*B:(i+1)*B]))/B
t=[f'fotogramas {len(raw)//B} de {pos}']; p=0
for f in fs[1:]:
    p=json.load(open(f+'.json'))[0]; v=[dif(i) for i in range(p-4,p+5)]; m=sorted(v[:4]+v[5:])[4]; t.append(f'{p} empalme {v[4]:.2f} vecinos {m:.2f} {"REVISAR" if v[4]>m*2.5+0.5 else "ok"}')
rep=[i for i in range(80,pos-90) if raw[(i-1)*B:i*B]==raw[i*B:(i+1)*B]]; t.append(f'repetidos {len(rep)} {rep[:10]}'); open('uniones.txt','w').write('\n'.join(t)); print('\n'.join(t))
print(out('ffprobe','-v','error','-show_entries','format=size,duration,bit_rate','-of','compact','ROSTRO_pelicula_sala.mp4'))
