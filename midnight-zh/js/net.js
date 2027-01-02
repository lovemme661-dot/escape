// 联机连接：MQTT 3.1.1 over WSS（只用 QoS0）。同时连三个公共服务器，每条消息三处都发，按编号去重。
const HUBS=['wss://broker-cn.emqx.io:8084/mqtt','wss://broker.emqx.io:8084/mqtt','wss://broker.hivemq.com:8884/mqtt'];
export const ABC='ABCDEFGHJKMNPQRSTUVWXYZ23456789',CODE=/^[ABCDEFGHJKMNPQRSTUVWXYZ2-9]{10}$/,MAX=65536;
export const rand=(n,a='abcdefghijklmnopqrstuvwxyz0123456789')=>{let s='';while(s.length<n){const b=crypto.getRandomValues(new Uint8Array(1))[0];if(b<256-256%a.length)s+=a[b%a.length]}return s};
export const newCode=()=>rand(10,ABC);
const te=new TextEncoder,td=new TextDecoder;
const str=s=>{const b=te.encode(s);return[b.length>>8,b.length&255,...b]};
const packet=(type,body)=>{const h=[type];let n=body.length;do{let d=n%128;n=n/128|0;if(n)d|=128;h.push(d)}while(n);const u=new Uint8Array(h.length+body.length);u.set(h);u.set(body,h.length);return u};
export async function keys(code){
  const k=await crypto.subtle.importKey('raw',te.encode(code),'PBKDF2',false,['deriveBits']);
  const b=new Uint8Array(await crypto.subtle.deriveBits({name:'PBKDF2',hash:'SHA-256',salt:te.encode('shuangling-coop-v1'),iterations:100000},k,384));
  return{topic:[...b.slice(0,16)].map(x=>x.toString(16).padStart(2,'0')).join(''),key:await crypto.subtle.importKey('raw',b.slice(16),'AES-GCM',false,['encrypt','decrypt'])}}
export async function seal(key,obj){const iv=crypto.getRandomValues(new Uint8Array(12)),c=new Uint8Array(await crypto.subtle.encrypt({name:'AES-GCM',iv},key,te.encode(JSON.stringify(obj))));const u=new Uint8Array(12+c.length);u.set(iv);u.set(c,12);return u}
export async function unseal(key,u){try{if(u.length<29||u.length>MAX)return null;const o=JSON.parse(td.decode(await crypto.subtle.decrypt({name:'AES-GCM',iv:u.subarray(0,12)},key,u.subarray(12))));return o&&typeof o=='object'&&!Array.isArray(o)?o:null}catch(e){return null}}
// 只有在本机测试时才允许用 ?hub=ws://… 换掉服务器
export function testHub(){try{if(!['localhost','127.0.0.1'].includes(location.hostname))return null;const h=new URLSearchParams(location.search).get('hub');return h&&/^ws:\/\/(localhost|127\.0\.0\.1):\d+/.test(h)?h:null}catch(e){return null}}

function link(url,net){
  let ws,ping,wait,retry,last=0,back=1000,ready=false,dead=false;
  const drop=()=>{if(!ws)return;const w=ws;ws=null;clearInterval(ping);clearTimeout(wait);w.onopen=w.onmessage=w.onclose=null;w.onerror=()=>{};try{w.close()}catch(e){}if(ready){ready=false;net.changed()}};
  const again=()=>{drop();if(dead)return;clearTimeout(retry);retry=setTimeout(open,back);back=Math.min(20000,back*1.7)};
  const open=()=>{if(dead||ws)return;clearTimeout(retry);let buf=new Uint8Array(0);
    try{ws=new WebSocket(url,'mqtt')}catch(e){return again()}
    ws.binaryType='arraybuffer';wait=setTimeout(again,9000);
    ws.onopen=()=>ws.send(packet(0x10,[...str('MQTT'),4,2,0,40,...str('sl'+rand(16))]));
    ws.onclose=again;ws.onerror=()=>{};
    ws.onmessage=ev=>{last=Date.now();const d=new Uint8Array(ev.data),u=new Uint8Array(buf.length+d.length);u.set(buf);u.set(d,buf.length);buf=u;
      for(;;){if(buf.length<2)return;let len=0,mul=1,i=1,c;do{if(i>=buf.length)return;if(i>4)return again();c=buf[i++];len+=(c&127)*mul;mul*=128}while(c&128);
        if(len>MAX*4)return again();if(buf.length<i+len)return;const type=buf[0],body=buf.slice(i,i+len);buf=buf.slice(i+len);
        if(type==0x20){if(body[1])return again();ws.send(packet(0x82,[0,1,...str(net.topic),0]))}
        else if(type==0x90){clearTimeout(wait);ready=true;back=1000;ping=setInterval(()=>{if(Date.now()-last>60000)return again();try{ws.send(new Uint8Array([0xc0,0]))}catch(e){}},20000);net.changed(true)}
        else if((type&0xf0)==0x30){const n=2+(body[0]<<8|body[1])+((type&6)?2:0);if(body.length-n<=MAX)net.got(body.subarray(n))}
        if(!ws)return}}};
  open();
  return{get up(){return ready},
    send(p){if(ready&&ws.readyState==1)try{ws.send(packet(0x30,[...str(net.topic),...p]))}catch(e){}},
    kick(){if(dead)return;back=1000;if(!ready){drop();open()}else try{ws.send(new Uint8Array([0xc0,0]))}catch(e){again()}},
    cut(){back=1000;again()},
    close(){dead=true;clearTimeout(retry);drop()}}}

export class Net{
  // onmsg(对象)，onstate(连上的个数, 是否刚刚连上)
  constructor(code,{onmsg,onstate,hub}={}){
    this.onmsg=onmsg;this.onstate=onstate;this.queue=[];this.links=[];this.closed=false;this.chain=Promise.resolve();
    this.ready=keys(code).then(k=>{if(this.closed)return;this.topic=k.topic;this.key=k.key;const h=hub||testHub();this.links=(h?[h]:HUBS).map(u=>link(u,this))});
    if(typeof addEventListener=='function'&&typeof document=='object'){
      this.wake=()=>{if(document.visibilityState=='hidden')return;this.links.forEach(l=>l.kick());if(this.up)this.onstate?.(this.up,true)};
      this.off=()=>this.links.forEach(l=>l.cut());
      document.addEventListener('visibilitychange',this.wake);addEventListener('online',this.wake);addEventListener('offline',this.off)}}
  get up(){return this.links.filter(l=>l.up).length}
  changed(fresh){if(!this.closed)this.onstate?.(this.up,!!fresh)}
  got(bytes){if(this.closed)return;const copy=bytes.slice();this.chain=this.chain.then(async()=>{const o=await unseal(this.key,copy);if(o&&!this.closed)this.onmsg?.(o)}).catch(e=>console.warn('net',e))}
  async pack(obj){await this.ready;return this.key?seal(this.key,obj):null}
  raw(p){if(p&&p.length<=MAX)this.links.forEach(l=>l.send(p))}
  send(obj){return this.out=(this.out||Promise.resolve()).then(async()=>{if(!this.closed)this.raw(await this.pack(obj))}).catch(e=>console.warn('net',e))}
  close(){const done=()=>{this.closed=true;this.links.forEach(l=>l.close());this.links=[];if(this.wake){document.removeEventListener('visibilitychange',this.wake);removeEventListener('online',this.wake);removeEventListener('offline',this.off)}};(this.out||Promise.resolve()).then(done,done)}
}
