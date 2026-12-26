async()=>{const B=BS,ac=B.ac,by=B.by;B.fix=1;B.mute=1;document.body.classList.add('sala');B.size();B.setMode('live');
 await ac.audioWorklet.addModule('rec.js');const rn=new AudioWorkletNode(ac,'rec'),pcm=[];rn.port.onmessage=e=>pcm.push(e.data);B.OUT.end.connect(rn);
 const sv=(o)=>{for(const k in o)B.setVar(by[k],'ABCDEF'.indexOf(o[k]),1)},cut=(keep=[])=>B.V.forEach(v=>{if(!keep.includes(v.id))[...v.out.keys()].forEach(d=>B.unplug(v,d))}),P=(a,d='out')=>B.plug(by[a],d),U=(a,d)=>B.unplug(by[a],d),all=()=>B.V.forEach(v=>P(v.id));
 sv({kick:'D',synth:'B',perc:'A',bass:'A',pad:'C',earth:'A',fx:'C'});all();
 const t0=B.$t0(),BAR=B.BAR,n=Math.ceil((ac.currentTime-t0+6)/B.LOOP),T=t0+n*B.LOOP,ev=[],at=(b,f)=>ev.push([T+b*BAR-.07,f]);
 at(0,()=>{sv({kick:'B',synth:'A',perc:'B',bass:'C',pad:'A',earth:'A',fx:'B'});B.shot('hit',T,.75);B.boomAt(T);cut();all();P('kick','pad')});
 at(1.5,()=>P('perc','fold'));
 at(2,()=>{cut(['earth']);sv({pad:'B',synth:'B'})});at(2.25,()=>P('pad'));at(2.5,()=>P('earth','pad'));
 at(3,()=>{sv({kick:'A'});P('kick')});at(3.5,()=>{sv({perc:'A',bass:'B'});P('perc')});at(4,()=>P('bass'));at(4.5,()=>P('synth'));
 at(5,()=>{sv({synth:'C',kick:'D'});P('fx')});at(5.5,()=>P('synth','reso'));
 at(6,()=>{sv({earth:'C',perc:'E',pad:'C'});P('earth','void')});at(6.5,()=>{B.eq()});
 at(7,()=>{sv({synth:'E',bass:'E',kick:'E'});U('synth','reso');P('perc','fold')});at(7.5,()=>B.shot('rise',T+9*BAR-2.668,.75));
 for(let i=0;i<16;i++)at(8+i/32,()=>B.strike(by.perc,T+(8+i/32)*BAR,.06,1+i*.03,.5+i*.03));
 at(8.5,()=>{cut();P('earth','void')});
 at(9,()=>{cut();sv({kick:'C',synth:'D',perc:'E',bass:'E',pad:'C',earth:'E',fx:'A'});all();P('earth','synth');B.shot('hit',T+9*BAR,.85);B.boomAt(T+9*BAR)});
 at(10,()=>{sv({synth:'A',perc:'C',kick:'F'});P('perc','reso')});at(10.5,()=>P('perc','fold'));
 at(11,()=>cut());
 ev.sort((a,b)=>a[0]-b[0]);const S=window.SN=[],FPS=60,DUR=11*BAR;let e=0,f=0;
 await new Promise(ok=>{const L=()=>{const t=ac.currentTime;while(e<ev.length&&t>=ev[e][0])ev[e++][1]();let c=0;B.fqN();while(f<DUR*FPS&&t>=T+f/FPS){S.push(B.snap());f++;c++}if(c>1)window.MU=(window.MU||0)+c-1;if(t>T+DUR+4.5)return ok();requestAnimationFrame(L)};requestAnimationFrame(L)});
 const f0=pcm[0][0],N=pcm.length*128,o=new Int16Array(((DUR+4)*ac.sampleRate|0)*2),s0=Math.round(T*ac.sampleRate);let gaps=0,last=f0-128;for(const[p,x]of pcm){if(p!==last+128&&p>=s0)gaps++;last=p;for(let i=0;i<128;i++){const k=p+i-s0;if(k>=0&&k*2<o.length){o[k*2]=x[i*2]*32767;o[k*2+1]=x[i*2+1]*32767}}}
 const u=new Uint8Array(o.buffer);let s='';for(let i=0;i<u.length;i+=32768)s+=String.fromCharCode(...u.subarray(i,i+32768));return{sr:ac.sampleRate,gaps,frames:S.length,rep:window.MU||0,T,b:btoa(s)}}
