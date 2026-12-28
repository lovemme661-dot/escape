// 저장: 저절로 하는 저장, 이름 붙은 저장 파일, 다른 기기로 옮기는 저장 번호
import {KEY} from './site.js';
export let broken=false;const SK=KEY+'.slots';
// 기기가 저장을 막으면 창이 열려 있는 동안만이라도 기억해 둔다
const mem=new Map();
export const LS={get(k){try{if(mem.has(k))return JSON.parse(mem.get(k));return JSON.parse(localStorage.getItem(k))}catch(e){return null}},set(k,v){const t=JSON.stringify(v);try{localStorage.setItem(k,t);mem.delete(k);return true}catch(e){broken=true;if(k!=SK)mem.set(k,t);return false}},del(k){mem.delete(k);try{localStorage.removeItem(k)}catch(e){}}};
export const good=s=>!!(!(s?.g_&&s.g_!=KEY)&&s&&typeof s=='object'&&s.v==1&&['lobby','ward','lab','base'].includes(s.room)&&Array.isArray(s.docs)&&Array.isArray(s.clues)&&s.f&&typeof s.f=='object'&&s.items&&typeof s.items=='object'&&s.dev&&typeof s.dev=='object');
// 하던 것: 망가졌으면 하나 앞의 것을 쓴다
export const last=()=>{const a=LS.get(KEY);if(good(a))return a;const b=LS.get(KEY+'.b');return good(b)?b:null};
export const slots=()=>{const a=LS.get(SK);return Array.isArray(a)?a.filter(x=>good(x?.s)):[]};
// auto: 놀이가 스스로 남긴 것. 셋까지만 두고, 내가 저장한 것은 밀어내지 않는다. 돌려주는 값: 됨 true, 자리 없음 'full', 막힘 false
export function keep(s,name,auto){const L=slots(),t=JSON.stringify([s.f,s.items,s.docs,s.dev,s.memo,s.room]);let k=L.filter(x=>JSON.stringify([x.s.f,x.s.items,x.s.docs,x.s.dev,x.s.memo,x.s.room])!=t||(auto&&!x.auto));if(auto&&k.some(x=>JSON.stringify([x.s.f,x.s.items,x.s.docs,x.s.dev,x.s.memo,x.s.room])==t))return true;if(!auto&&k.filter(x=>!x.auto).length>=12)return'full';k.unshift({id:Date.now().toString(36)+Math.random().toString(36).slice(2,5),name,at:Date.now(),auto:auto?1:0,s:JSON.parse(JSON.stringify(s))});let n=0;k=k.filter(x=>!x.auto||++n<=3);return LS.set(SK,k)}
export const drop=id=>LS.set(SK,slots().filter(x=>x.id!=id));
const b64=u=>{let s='';for(const c of u)s+=String.fromCharCode(c);return btoa(s).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'')},un=t=>Uint8Array.from(atob(t.replace(/-/g,'+').replace(/_/g,'/')),c=>c.charCodeAt(0));
const pipe=async(b,S)=>new Uint8Array(await new Response(new Blob([b]).stream().pipeThrough(S)).arrayBuffer());
export async function code(s){return b64(await pipe(new TextEncoder().encode(JSON.stringify(s)),new CompressionStream('deflate-raw')))}
export async function open(t){t=String(t).trim();try{if(t[0]=='{'){const s=JSON.parse(t);return good(s)?s:null}t=t.replace(/^.*#s=/s,'').replace(/\s+/g,'');if(t.length>60000||!/^[\w-]+$/.test(t))return null;const s=JSON.parse(new TextDecoder().decode(await pipe(un(t),new DecompressionStream('deflate-raw'))));return good(s)?s:null}catch(e){return null}}
export function stay(){try{navigator.storage?.persist?.().catch?.(()=>{})}catch(e){}}
