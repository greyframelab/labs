// EARTH en directo: SeedLink 4 sobre WebSocket (EarthScope, público, sin clave). Una sola conexión, siete estaciones.
const EarthLive=(()=>{
  const ST=[['IU_PAB','San Pablo, España'],['IU_ANMO','Albuquerque, EE. UU.'],['IU_KONO','Kongsberg, Noruega'],['IU_MAJO','Matsushiro, Japón'],['IU_CTAO','Charters Towers, Australia'],['IU_SNZO','Wellington, Nueva Zelanda'],['IU_COLA','College, Alaska']];
  const S={on:false,st:{},names:Object.fromEntries(ST),lead:null,packets:0,onQuake:null,err:''};let ws,tries=0,timer;
  // --- miniSEED 2 y 3 con Steim 1/2, enteros y reales
  function steim(dv,off,len,n,ver,le=false){const out=new Int32Array(n);let k=0,x0=0,last=0;
    for(let f=0;f*64<len&&k<n;f++){const b=off+f*64,c=dv.getUint32(b,le);for(let w=1;w<16&&k<n;w++){if(f===0&&w===1){x0=dv.getInt32(b+4,le);continue}if(f===0&&w===2)continue;const q=(c>>>(30-2*w))&3,p=b+w*4;let d=[];
        if(q===1)d=[dv.getInt8(p),dv.getInt8(p+1),dv.getInt8(p+2),dv.getInt8(p+3)];
        else if(q>1&&ver===1)d=q===2?[dv.getInt16(p,le),dv.getInt16(p+2,le)]:[dv.getInt32(p,le)];
        else if(q>1){const v=dv.getInt32(p,le),m=v>>>30,u=(bits,num)=>{const r=[];for(let i=num-1;i>=0;i--)r.push((v<<(32-bits*(i+1)))>>(32-bits));return r};
          d=q===2?(m===1?u(30,1):m===2?u(15,2):u(10,3)):(m===0?u(6,5):m===1?u(5,6):u(4,7))}
        for(const e of d){if(k>=n)break;last=k===0?x0:last+e;out[k++]=last}}}
    return out}
  function data(dv,off,len,n,enc,le){if(enc===10||enc===11)return steim(dv,off,len,n,enc-9);const o=new Float64Array(n);for(let i=0;i<n;i++)o[i]=enc===1?dv.getInt16(off+i*2,le):enc===3?dv.getInt32(off+i*4,le):enc===4?dv.getFloat32(off+i*4,le):dv.getFloat64(off+i*8,le);return o}
  function rec(dv,fmt){
    if(fmt===51){const n=dv.getUint32(24,true),y=dv.getUint16(8,true),doy=dv.getUint16(10,true);let sr=dv.getFloat64(16,true);if(sr<0)sr=-1/sr;const enc=dv.getUint8(15),L=dv.getUint8(33),X=dv.getUint16(34,true),pl=dv.getUint32(36,true);
      return{t:Date.UTC(y,0,doy,dv.getUint8(12),dv.getUint8(13),dv.getUint8(14))+dv.getUint32(4,true)/1e6,sr,x:data(dv,40+L+X,pl,n,enc,true)}}
    const n=dv.getUint16(30),f=dv.getInt16(32),m=dv.getInt16(34),sr=(f>0?f:-1/f)*(m>0?m:-1/m),o=dv.getUint16(44);let enc=11,b=dv.getUint16(46),le=false;for(let g=0;b&&g<9;g++){if(dv.getUint16(b)===1000){enc=dv.getUint8(b+4);le=dv.getUint8(b+5)===0}b=dv.getUint16(b+2)}
    return{t:Date.UTC(dv.getUint16(20),0,dv.getUint16(22),dv.getUint8(24),dv.getUint8(25),dv.getUint8(26))+dv.getUint16(28)/10,sr,x:data(dv,o,dv.byteLength-o,n,enc,le)}}
  function add(id,r){if(!r.x.length||!(r.sr>0))return;let s=S.st[id];if(!s||s.sr!==r.sr)s=S.st[id]={id,sr:r.sr,x:new Float32Array(r.sr*1200|0),n:0,end:0,sta:0,lta:0,m:0,hot:0};
    if(r.t<s.end-500)return;if(s.end&&r.t-s.end>30000){s.lta=0;s.n=0}
    const N=s.x.length,k=Math.min(r.x.length,N);s.x.copyWithin(0,k);for(let i=0;i<k;i++)s.x[N-k+i]=r.x[r.x.length-k+i];s.n=Math.min(N,s.n+k);s.end=r.t+r.x.length/r.sr*1000;
    let pk=0;for(const v of r.x){s.m=s.lta?s.m+(v-s.m)/(r.sr*20):v;const e=Math.abs(v-s.m);s.sta+=(e-s.sta)/(r.sr*1.5);s.lta=s.lta?s.lta+(e-s.lta)/(r.sr*90):e+1;if(s.n>r.sr*240)pk=Math.max(pk,s.sta/s.lta)}
    s.ratio=pk;const now=Date.now();if(pk>5&&now-s.hot>45000&&now-s.end<120000){s.hot=now;S.lead=id;S.onQuake&&S.onQuake(id,pk)}
    if(!S.lead&&s.n>r.sr*60)S.lead=id;S.on=true}
  function connect(){clearTimeout(timer);let step=0;const back=new Date(Date.now()-15*60000).toISOString().slice(0,19)+'Z',cmd=['SLPROTO 4.0','USERAGENT voidloom-blindspot/1.0'];for(const[id]of ST)cmd.push('STATION '+id,'SELECT 00_B_H_Z',`DATA ALL ${back}`);
    try{ws=new WebSocket('wss://rtserve.earthscope.org/seedlink','SeedLink4.0')}catch(e){S.err=e.message;return}
    ws.binaryType='arraybuffer';const go=()=>{if(step<cmd.length)ws.send(cmd[step++]+'\r\n');else{step=1e9;ws.send('END\r\n')}};
    ws.onopen=()=>{tries=0;ws.send('HELLO\r\n')};
    ws.onmessage=e=>{const u=new Uint8Array(e.data);if(u[0]===83&&u[1]===69&&u.length>17){const h=new DataView(e.data),L=h.getUint8(16),id=String.fromCharCode(...u.subarray(17,17+L));if(u[2]===50||u[2]===51)try{add(id,rec(new DataView(e.data,17+L),u[2]));S.packets++}catch(x){S.err=x.message}return}
      if(step<1e9)go()};     // OK o ERROR (estación sin datos): se sigue con la siguiente
    ws.onerror=()=>{S.err='sin conexión'};ws.onclose=()=>{S.on=false;if(++tries<6||S.packets)timer=setTimeout(connect,Math.min(120000,4000*2**Math.min(tries,5)))}}
  S.connect=connect;S.close=()=>{tries=99;S.packets=0;ws&&ws.close();clearTimeout(timer)};S._rec=rec;
  // últimos `sec` segundos, sin deriva, para sonar o dibujar
  S.last=(id,sec)=>{const s=S.st[id];if(!s||s.n<s.sr*60)return null;const n=Math.min(s.n,sec*s.sr|0),y=s.x.slice(s.x.length-n);let m=y[0],a=1/(s.sr*12),e=0;for(let i=0;i<n;i++){m+=(y[i]-m)*a;y[i]-=m;e+=Math.abs(y[i])}e=e/n+1e-9;for(let i=0;i<n;i++)y[i]/=e;return y};
  return S})();
if(typeof module!=='undefined')module.exports=EarthLive;
