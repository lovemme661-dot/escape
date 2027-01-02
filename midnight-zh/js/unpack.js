let ix;const index=()=>ix??=fetch('data/index.json').then(r=>{if(!r.ok)throw Error('缺少清单');return r.json()});
export async function unpackHere(name,m,base,onp){const got=Array(m.n).fill(0);const parts=await Promise.all(Array.from({length:m.n},async(_,i)=>{const r=await fetch(`${base}data/${name}.${i}.json`);if(!r.ok)throw Error('资料下载失败');const ch=[],rd=r.body.getReader(),td=new TextDecoder();let s='';for(;;){const{done,value}=await rd.read();if(done)break;got[i]+=value.length;s+=td.decode(value,{stream:true});onp?.(got.reduce((a,b)=>a+b,0),m.t)}
  const a=s.indexOf(':"')+2,b=s.lastIndexOf('"');const t=s.slice(a,b);if(Uint8Array.fromBase64)return Uint8Array.fromBase64(t);const q=atob(t),u=new Uint8Array(q.length);for(let k=0;k<u.length;k++)u[k]=q.charCodeAt(k);return u}));
  const bl=new Blob(parts);return m.z?new Response(bl.stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer():bl.arrayBuffer()}
let wk,id=0;const wait=new Map();
export async function unpack(name,onp){const m=(await index())[name],base=new URL('.',document.baseURI).href;
  if(wk===undefined){try{wk=new Worker(new URL('./unpack-worker.js',import.meta.url),{type:'module'});wk.onmessage=e=>{const w=wait.get(e.data.id);if(!w)return;if(e.data.p)return w.onp?.(...e.data.p);wait.delete(e.data.id);e.data.err?w.no(Error(e.data.err)):w.ok(e.data.buf)};wk.onerror=()=>{wk=null;for(const w of wait.values())w.no(Error('worker'));wait.clear()}}catch{wk=null}}
  if(wk)try{return await new Promise((ok,no)=>{const k=++id;wait.set(k,{ok,no,onp});wk.postMessage({id:k,name,m,base})})}catch{}
  return unpackHere(name,m,base,onp)}
