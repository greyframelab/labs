async()=>{const B=BS,ac=B.ac,by=B.by;B.fix=1;B.mute=1;document.body.classList.add('sala');B.size();B.setMode('live');
 await ac.audioWorklet.addModule('rec.js');const rn=new AudioWorkletNode(ac,'rec'),pcm=[];rn.port.onmessage=e=>pcm.push(e.data);B.OUT.end.connect(rn);
 const sv=(o)=>{for(const k in o)B.setVar(by[k],'ABCDEF'.indexOf(o[k]),1)},cut=(keep=[])=>B.V.forEach(v=>{if(!keep.includes(v.id))[...v.out.keys()].forEach(d=>B.unplug(v,d))}),P=(a,d='out')=>B.plug(by[a],d),U=(a,d)=>B.unplug(by[a],d),all=()=>B.V.forEach(v=>P(v.id));
 window.NOCHOP=1;await new Promise(k=>setTimeout(k,2500));for(const[a,i,n]of[['kick',0,1],['bass',4,0],['pad',0,0],['perc',3,0],['synth',0,0],['synth',4,0],['earth',0,0],['fx',0,0]]){if(by[a].ph[i]===n&&!by[a].busy)continue;let ok=0;for(let k=0;k<200&&!(ok=await B.phrase(by[a],i,n));k++)await new Promise(q=>setTimeout(q,150));if(!ok)console.error('frase',a,i)}
 await new Promise(k=>setTimeout(k,2600));
 sv({kick:'A',synth:'A',perc:'D',bass:'E',pad:'A',earth:'A',fx:'A'});cut();P('pad');
 const t0=B.$t0(),BAR=B.BAR,n=Math.ceil((ac.currentTime-t0+4)/B.LOOP),T=t0+n*B.LOOP,ev=[],at=(b,f)=>ev.push([T+b*BAR-.07,f]);
 at(0,()=>{P('kick');P('bass');B.shot('hit',T,.6);B.boomAt(T)});
 at(2,()=>P('perc'));
 at(4,()=>P('synth'));
 window.COLOR=1;B.prepara();at(4.4,()=>B.cambia(T+9*BAR).then(()=>window.CAM_OK=B.col));      // el golpe del compás 9 cae en Fa frigio
 at(6,()=>P('synth','reso'));
 at(7,()=>B.shot('rise',T+9*BAR-2.668,.6));
 at(8,()=>{cut(['pad']);P('earth')});
 at(9,()=>{sv({synth:'E'});['kick','bass','perc','synth'].forEach(a=>P(a));B.shot('hit',T+9*BAR,.8);B.boomAt(T+9*BAR)});
 at(11,()=>cut());
 // DECONSTRUCCIÓN escrita. [largo, paso de origen, repeticiones, tono por repetición, al revés], compás de origen
 window.SB=Math.round((T-t0)/BAR);window.SCORE={
  6:{perc:[[[2,0],[1,4,4],[2,4],[1,0,8,.05],[2,8],[1,-1],[3,4,3,-.12],[1,12,16,-.03],[2,0,0,0,1],[1,12,6,.1]],0],
     synth:[[[3,0],[1,-1],[2,4,8,-.08],[2,8,0,0,0,.5],[1,-1],[3,0,12,.05],[2,12,0,0,1],[2,8,16,-.045]],1],
     bass:[[[6,0],[2,0,4,-.12],[5,4],[3,0,6,-.1]],0]},
  7:{perc:[[[1,0],[1,4,8,-.07],[1,-1],[1,0,2],[2,4,32,-.02],[1,12],[1,-1],[1,4,0,0,0,.5],[1,0,6,.12],[1,12,0,0,1],[2,8,24,.03],[1,-1],[2,-1]],1],
     synth:[[[1,0],[1,-1],[2,0,16,-.05],[1,8,0,0,1],[1,-1],[1,4,4,.2],[2,8,24,-.03],[1,-1],[1,0,0,0,0,.5],[2,12,32,.03],[3,-1]],1],
     bass:[[[2,0],[1,-1],[2,0,8,-.09],[1,4],[1,-1],[3,0,3,0,0,.75],[3,0,12,-.06],[3,-1]],0],
     kick:[[[2,0],[1,0,2],[1,-1],[1,0],[1,0,4,-.1],[1,-1],[2,0,3],[1,0],[3,0,24,-.028],[3,-1]],0],
     pad:[[[2,0],[1,-1],[2,4,8],[2,8,0,0,1],[1,-1],[2,0,16],[3,8,6,-.1],[3,-1]],2]},
  10:{perc:[[[6,0],[2,4,4,-.08],[1,-1],[3,4,3],[2,12,16,-.05],[2,0,32,.03]],2],
     synth:[[[6,0],[2,0,8,-.08],[1,-1],[3,0,0,0,1],[4,0,32,-.026]],1],
     bass:[[[8,0],[1,-1],[3,0,3],[4,0,16,-.05]],0]}};
 ev.sort((a,b)=>a[0]-b[0]);const S=window.SN=[],FPS=60,DUR=11*BAR;let e=0,f=0;
 await new Promise(ok=>{const L=()=>{const t=ac.currentTime;while(e<ev.length&&t>=ev[e][0])ev[e++][1]();let c=0;B.fqN();while(f<DUR*FPS&&t>=T+f/FPS){if(!window.AO)S.push(B.snap());f++;c++}if(c>1)window.MU=(window.MU||0)+c-1;if(t>T+DUR+4.5)return ok();requestAnimationFrame(L)};requestAnimationFrame(L)});
 const f0=pcm[0][0],N=pcm.length*128,o=new Int16Array(((DUR+4)*ac.sampleRate|0)*2),s0=Math.round(T*ac.sampleRate);let gaps=0,last=f0-128;for(const[p,x]of pcm){if(p!==last+128&&p>=s0)gaps++;last=p;for(let i=0;i<128;i++){const k=p+i-s0;if(k>=0&&k*2<o.length){o[k*2]=x[i*2]*32767;o[k*2+1]=x[i*2+1]*32767}}}
 const u=new Uint8Array(o.buffer);let s='';for(let i=0;i<u.length;i+=32768)s+=String.fromCharCode(...u.subarray(i,i+32768));return{col:window.CAM_OK,ph:B.V.map(v=>v.ph.join('')).join(' '),sr:ac.sampleRate,gaps,frames:S.length,rep:window.MU||0,T,b:btoa(s)}}
