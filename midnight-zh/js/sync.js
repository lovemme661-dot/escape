// 联机时的进度对齐：不重放点击，只按“格子”合并状态。每个格子带一个印章 [兰波特序号, 玩家编号]，大的算数。
// 只增不减的格子（解开、拿到、读过）直接取较大值。这个文件不碰页面和网络，测试可以直接用。
import {flow,pipeWay,traceBeam,fresh,Logic} from './logic.js';
const FLAGS=['drawer','treelit','toybox','melted','hasmask','in_plate1','in_plate2','liftup','tongue2','tonguein','soldered','gottongue',
 'p_tree','p_stock','p_armor','p_clock','p_libdoor','p_shelf','p_drum','p_cards','p_herbdoor','p_pipes','p_labels','p_melt','p_obsdoor','p_orrery','p_mirror','p_star','p_theatre','p_tower','p_gears','p_tongue','p_lift','p_solder','p_accuse','p_map'];
const BOTHWAYS=new Set(['f.liftup','f.tongue2','i.tongue']);
const J=JSON.stringify,clone=v=>v===undefined?v:JSON.parse(J(v));
const int=(a,b)=>v=>Number.isInteger(v)&&v>=a&&v<=b;
const perm=(n,a,b)=>v=>Array.isArray(v)&&v.length==n&&v.every(int(a,b));
const ARR={armor:[4,0,3],star:[3,0,7],tele:[2,0,7],drum:[4,0,7],lamps:[3,0,1],mirror:[6,0,3],orrery:[5,0,7],pipes:[15,0,3],labels:[4,-1,5],accuse:[4,0,4]};
const WHOLE={stock:perm(5,0,4),shelf:perm(7,-2,6),cards:perm(5,0,5),gears:perm(5,-1,4),
  pot:v=>!!v&&typeof v=='object'&&Object.keys(v).length==3&&Array.isArray(v.ing)&&v.ing.length<=3&&v.ing.every(x=>int(0,11)(x)||x=='dew'||x=='meteor')&&int(1,3)(v.heat)&&Array.isArray(v.stir)&&v.stir.length<=3&&v.stir.every(int(0,1))};

export class Sync{
  constructor(L,B,id){this.L=L;this.B=B;this.id=id;this.clock=1;this.st=new Map();this.last=new Map();this.keys=this.list()}
  get S(){return this.L.S}
  list(){const B=this.B,K=new Map(),add=(k,ok,get,set,grow)=>K.set(k,{ok,get,set,grow});const S=()=>this.S;
    for(const n of FLAGS)add('f.'+n,v=>typeof v=='boolean',()=>!!S().f[n],v=>S().f[n]=v,!BOTHWAYS.has('f.'+n));
    for(const n in B.items)add('i.'+n,int(0,2),()=>S().items[n]||0,v=>{if(v)S().items[n]=v;else delete S().items[n]},!BOTHWAYS.has('i.'+n));
    const set=(p,ids,arr)=>{for(const n of ids)add(p+n,int(0,1),()=>S()[arr].includes(n)?1:0,v=>{if(v&&!S()[arr].includes(n))S()[arr].push(n)},true)};
    set('d.',Object.keys(B.docs),'docs');set('c.',Object.keys(B.clues),'clues');
    for(const n of['true','half','bad'])add('e.'+n,int(0,1),()=>S().ends?.[n]?1:0,v=>{if(v)(S().ends??={})[n]=1},true);
    for(const[n,[len,a,b]]of Object.entries(ARR))for(let i=0;i<len;i++)add(`v.${n}.${i}`,int(a,b),()=>S().dev[n][i],v=>S().dev[n][i]=v);
    for(let r=0;r<4;r++)for(let i=0;i<5;i++)add(`v.theatre.${r}.${i}`,int(0,5),()=>S().dev.theatre[r][i],v=>S().dev.theatre[r][i]=v);
    for(let i=0;i<3;i++)add('v.ev.'+i,v=>v===null||typeof v=='string'&&Object.hasOwn(B.clues,v),()=>S().dev.ev[i]??null,v=>S().dev.ev[i]=v);
    for(const[n,a,b]of[['clock',0,143],['plani',0,23],['map',0,3]])add('v.'+n,int(a,b),()=>S().dev[n],v=>S().dev[n]=v);
    for(const[n,ok]of Object.entries(WHOLE))add('v.'+n,ok,()=>S().dev[n],v=>S().dev[n]=clone(v));
    add('g.moss',int(0,1),()=>S().g?.moss?1:0,v=>{if(v)(S().g??={}).moss=1},true);
    add('g.tried',v=>typeof v=='string'&&v.length<600,()=>S().g?.tried||'',v=>{if(v)(S().g??={}).tried=v});
    return K}
  snap(){for(const[k,c]of this.keys)this.last.set(k,J(c.get()))}
  // own：用我现在的进度开房间；join：空手进别人的房间；load：刷新后回来
  init(mode,saved){this.st.clear();this.clock=1;
    if(mode=='own')for(const k of this.keys.keys())this.st.set(k,[1,this.id]);
    if(mode=='load'&&saved&&typeof saved=='object')for(const[k,s]of Object.entries(saved))if(this.keys.has(k)&&this.stampOk(s)){this.st.set(k,[s[0],s[1]]);this.clock=Math.max(this.clock,s[0])}
    this.snap();return this}
  stamps(){return Object.fromEntries(this.st)}
  stampOk(s){return Array.isArray(s)&&int(1,1e9)(s[0])&&typeof s[1]=='string'&&/^[a-z0-9]{1,16}$/.test(s[1])}
  // 和上次相比改过的格子 → 盖上新印章，返回要发出去的部分
  flush(){let out=null,n=0;for(const[k,c]of this.keys){const v=J(c.get());if(v===this.last.get(k))continue;this.last.set(k,v);if(!n)n=++this.clock;this.st.set(k,[n,this.id]);(out??={})[k]=[JSON.parse(v),n,this.id]}return out}
  full(){const o={};for(const[k,[l,p]]of this.st)o[k]=[this.keys.get(k).get(),l,p];return o}
  print(){let h=2166136261;const s=J([...this.keys.keys()].filter(k=>this.st.has(k)).map(k=>[k,this.keys.get(k).get(),...this.st.get(k)]));for(let i=0;i<s.length;i++)h=Math.imul(h^s.charCodeAt(i),16777619);return(h>>>0).toString(36)}
  // 收到别人的格子。调用前本地改动会先盖章。返回 {changed:[{k,v,old,by}],solved:[{flag,msg}]}
  merge(cells){const res={changed:[],solved:[],local:this.flush()};
    if(!cells||typeof cells!='object'||Array.isArray(cells))return res;
    for(const[k,a]of Object.entries(cells)){const c=this.keys.get(k);if(!c||!Array.isArray(a)||a.length!=3)continue;const[v,l,p]=a;if(!c.ok(v)||!this.stampOk([l,p]))continue;
      this.clock=Math.max(this.clock,l);const mine=this.st.get(k),newer=!mine||l>mine[0]||l==mine[0]&&p>mine[1],old=c.get();let nv=old;
      if(c.grow){const m=Number(v)>Number(old);if(m)nv=v}else if(newer)nv=v;
      if(newer)this.st.set(k,[l,p]);
      if(J(nv)!==J(old)){c.set(clone(nv));this.last.set(k,J(c.get()));res.changed.push({k,v:nv,old,by:p})}}
    if(res.changed.length)res.solved=this.settle();
    return res}
  // 合并以后把不合理的地方理顺：两个人各拨一半正好拼出答案时补开；解开了的机关保持答案；钟舌不能凭空消失
  settle(){const L=this.L,S=this.S,f=S.f,d=S.dev,A=L.A,out=[],ev=[];
    const eq=(a,b)=>J(a)==J(b),solve=(id,msg)=>{const e=[];L.solve(id,msg,e);if(e.length)out.push({flag:id,msg})};
    if(!f.p_armor&&eq(d.armor,A.armor))solve('p_armor','铠甲满意似的点了点头，胸甲打开了。');
    if(!f.p_drum&&eq(d.drum,A.drum)){solve('p_drum','四个字咬合到位，装订匣打开了。');L.drop('codecard')}
    if(!f.p_stock&&f.toybox&&eq(d.stock,A.stock))solve('p_stock','挂钩一齐往下一沉，架子下面的石头抽屉打开了。');
    if(!f.p_shelf&&eq(d.shelf,A.shelf))solve('p_shelf','山脉连成一线，旁边的木板悄悄滑开了。');
    if(!f.p_mirror&&f.p_orrery&&traceBeam(d.mirror).ok)solve('p_mirror','月光射中了水晶眼，玻璃柜打开了。');
    if(!f.p_star&&eq(d.star,A.star))solve('p_star','三个圆环排成一线，解开了。');
    if(!f.p_theatre&&eq(d.theatre,A.theatre)){solve('p_theatre',A.M.theatre);L.clue('theatre',ev)}
    if(!f.p_gears&&eq(d.gears,A.gears)){solve('p_gears','齿轮咬合，发条上紧了。升降机的上层闸门升了起来。');L.drop('gearA');L.drop('gearB')}
    for(const n of['armor','drum','stock','shelf','star','theatre','gears','orrery','cards','labels','clock'])if(f['p_'+n]&&!eq(d[n],A[n]))d[n]=clone(A[n]);
    if(f.p_mirror&&!traceBeam(d.mirror).ok)d.mirror=clone(A.mirror);
    if(f.p_pipes&&!flow(d.pipes).ok)d.pipes=pipeWay(fresh().dev.pipes);
    const it=S.items;if(f.tonguein){if(it.tongue!==2)it.tongue=2}
    else if(f.gottongue&&it.tongue!==1&&!(it.tongue===2&&f.liftup&&!f.tongue2))it.tongue=1;
    return out}
}
// 房间最多四个人：已经在房里的算数，同时进来的按编号排
export const crowded=(peers,myId)=>[...peers].filter(([id,p])=>p.est||id<myId).length>=4;
