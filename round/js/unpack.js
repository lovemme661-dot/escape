// 방 자료(모양·목록)와 그림을 받아 푼다. 방 자료는 화면이 멈추지 않게 일꾼(worker)에게 맡기고, 안 되면 직접 한다.
export const NET='자료를 받지 못했습니다';
// 받기에 실패하면 0.6초, 1.5초 뒤에 두 번 더. 다시 받을 때는 저장해 둔 낡은 응답을 쓰지 않는다
export async function retry(f){for(const ms of[600,1500,0]){try{return await f(ms==600?undefined:{cache:'reload'})}catch(e){if(!ms)throw Error(NET);await new Promise(q=>setTimeout(q,ms))}}}
const get=async(url,o)=>{const r=await fetch(url,o);if(!r.ok)throw Error(NET);return r};
let ix;const index=()=>ix??=retry(async o=>(await get('data/index.json',o)).json()).catch(e=>{ix=null;throw e});
// 그림은 방들이 함께 쓴다. 한 번만 받고, 한꺼번에 8개까지
const tx=new Map(),que=[];let act=0;
const slot=()=>act<8?(act++,Promise.resolve()):new Promise(q=>que.push(q)),free=()=>{const q=que.shift();q?q():act--};
export function texBlob(name){let p=tx.get(name);if(!p){p=retry(async o=>{await slot();try{return new Blob([await(await get(`tex/${name}.webp`,o)).arrayBuffer()],{type:'image/webp'})}finally{free()}}).catch(e=>{tx.delete(name);throw e});tx.set(name,p)}return p}
export const texDrop=name=>tx.delete(name);
export async function unpackHere(name,m,base,onp){const got=Array(m.n).fill(0);const parts=await Promise.all(Array.from({length:m.n},(_,i)=>retry(async o=>{got[i]=0;const r=await get(`${base}data/${name}.${i}.json`,o);const rd=r.body.getReader(),td=new TextDecoder();let s='';for(;;){const{done,value}=await rd.read();if(done)break;got[i]+=value.length;s+=td.decode(value,{stream:true});onp?.(got.reduce((a,b)=>a+b,0),m.t)}
  const a=s.indexOf('"',s.indexOf(':'))+1,b=s.lastIndexOf('"');const t=s.slice(a,b);if(Uint8Array.fromBase64)return Uint8Array.fromBase64(t);const q=atob(t),u=new Uint8Array(q.length);for(let k=0;k<u.length;k++)u[k]=q.charCodeAt(k);return u})));
  const bl=new Blob(parts);return m.z?new Response(bl.stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer():bl.arrayBuffer()}
let wk,id=0;const wait=new Map();
// 방 자료와 그 방의 그림을 같이 받기 시작한다. onp(받은 바이트, 모두). 돌려주는 것은 방 자료
export async function unpack(name,onp){const m=(await index())[name],base=new URL('.',document.baseURI).href;
  let a=0,b=0;const all=(m.x||[]).reduce((s,[,n])=>s+n,m.t),tell=()=>onp?.(a+b,all),room=n=>{a=n;tell()};
  for(const[t,n]of m.x||[])texBlob(t).then(()=>{b+=n;tell()},()=>{});
  if(wk===undefined){try{wk=new Worker(new URL('./unpack-worker.js',import.meta.url),{type:'module'});wk.onmessage=e=>{const w=wait.get(e.data.id);if(!w)return;if(e.data.p)return w.onp(...e.data.p);wait.delete(e.data.id);e.data.err?w.no(Error(e.data.err)):w.ok(e.data.buf)};wk.onerror=()=>{wk=null;for(const w of wait.values())w.no(Error('일꾼'));wait.clear()}}catch{wk=null}}
  if(wk)try{return await new Promise((ok,no)=>{const k=++id;wait.set(k,{ok,no,onp:room});wk.postMessage({id:k,name,m,base})})}catch(e){if(e.message==NET)throw e}
  return unpackHere(name,m,base,room)}
