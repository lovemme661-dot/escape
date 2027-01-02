// 和朋友一起玩：房间、对齐进度、看见彼此（提灯和名牌）、说话。不进房间时这里什么网络连接都不开。
import {T,mats} from './things.js';import {fresh} from './logic.js';import {$,el,esc,ROOM} from './ui.js';
import {Net,newCode,rand,CODE,testHub} from './net.js';import {Sync,crowded} from './sync.js';import {KEY} from './site.js';import * as SV from './saves.js';
const LS=SV.LS,NK=KEY+'.name';
const PHRASE=['过来看看！','我找到线索了','这个我来','等我一下','你那边看到什么？','一起去敲钟吧！'];
const COL=['#ffb84d','#69c7ff','#ff8fae','#8fdc86'];
const DEV={p_stock:'stock',p_armor:'armor',p_clock:'clock',p_shelf:'shelf',p_drum:'drum',p_cards:'cards',p_labels:'labels',p_orrery:'orrery',p_mirror:'mirror',p_star:'star',p_tower:'star',p_theatre:'theatre',p_gears:'gears',p_accuse:'accuse'};
const NOTE='消息经公共服务器加密转发，请不要发送个人信息。';
const clean=(s,n)=>typeof s=='string'?[...s.replace(/[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u2028-\u202e\u2066-\u2069]/g,'').trim()].slice(0,n).join(''):'';
const num=v=>typeof v=='number'&&Number.isFinite(v)&&Math.abs(v)<1e4;
const stamp=v=>Number.isFinite(v)&&v>0?v:Date.now();
const goodCo=c=>!!c&&CODE.test(c.code)&&/^[a-z0-9]{1,16}$/.test(c.id);
export const readCode=t=>{t=String(t||'');const m=t.match(/(?:#|^)r=([^&\s]+)/);t=(m?m[1]:t).toUpperCase().replace(/[\s\-_]/g,'');return CODE.test(t)?t:''};

export class Coop{
  constructor(G){this.G=G;this.net=null;this.peers=new Map();this.log=[];this.seen=new Set();this.names=new Map();this.sess=rand(6);this.seq=0;
    this.group=new T.Group();this.group.name='coop';this.models=new Map();
    this.pill=el('<button id="copill" class="q" hidden><i></i><b></b></button>');if(!matchMedia('(pointer:coarse)').matches)this.pill.title='和朋友说话（T 键）';
    this.pill.onclick=()=>{if(!G.ui.open)this.friends()};
    this.look=el('<div id="colook" hidden></div>');$('#hud').append(this.pill,this.look);
    addEventListener('pagehide',()=>{if(this.net&&this.byeMsg){this.net.raw(this.byeMsg);this.byeMsg=null;this.packBye()}});
    const b=$('#t_co');if(b)b.onclick=()=>this.menu()}
  get on(){return !!this.net&&this.est}
  get others(){return[...this.peers.entries()].sort((a,b)=>a[1].since-b[1].since||(a[0]<b[0]?-1:1)).slice(0,3)}
  rank(id){const L=[[this.id,this.since],...this.others.map(([i,p])=>[i,p.since])].sort((a,b)=>a[1]-b[1]||(a[0]<b[0]?-1:1));return Math.max(0,L.findIndex(q=>q[0]==id))}
  nameOf(id){return id==this.id?this.name:this.peers.get(id)?.name||this.names.get(id)||'朋友'}
  // ── 连接 ──
  connect(){this.peers.clear();this.byeMsg=null;this.up=0;this.since_=Date.now();this.tFp=this.tPos=0;this.lastPos='';
    this.net=new Net(this.code,{onmsg:m=>{try{this.recv(m)}catch(e){console.warn('联机消息出错',e)}},onstate:(up,fresh)=>{this.up=up;if(fresh){this.hello();this.packBye()}this.drawPill()}});
    this.timer=setInterval(()=>this.tick(),250);document.body.classList.toggle('co',this.est);this.drawPill()}
  msg(t,x){return{v:1,id:`${this.id}.${this.sess}.${++this.seq}`,from:this.id,t,...x}}
  send(t,x){return this.net?.send(this.msg(t,x))}
  async packBye(){const n=this.net;if(!n)return;const p=await n.pack(this.msg('bye'));if(this.net==n)this.byeMsg=p}
  me(){return{name:this.name,since:this.since,est:!!this.est}}
  hello(){this.send('hi',this.me());this.sendPos(true);if(this.est)this.sendFull()}
  sendFull(){if(this.est&&this.sync)this.send('full',{c:this.sync.full(),time:Math.round(this.G.L.S.t||0)})}
  sendPos(force){if(!this.net||!this.up)return;const G=this.G,play=G.mode=='play'&&!!G.R&&!G.busy,fo=G.fo&&!['watch','end'].includes(G.fo.id)?G.fo.id:'';
    const x={room:play?G.R.name:G.L.S.room,p:play?[+G.pos.x.toFixed(2),+G.pos.z.toFixed(2)]:null,yaw:play?+G.yaw.toFixed(2):0,fo,mode:play?'play':'wait'};const k=JSON.stringify(x),now=Date.now();
    if(!force&&k==this.lastPos&&now-this.tPos<5000)return;this.lastPos=k;this.tPos=now;this.send('pos',{...this.me(),...x})}
  flush(){if(!this.on)return;const c=this.sync.flush();if(c){this.send('d',{c})}}
  tick(){if(!this.net)return;const now=Date.now();
    if(this.est){this.flush();if(this.dirty&&!this.G.busy)this.refresh()}
    this.sendPos();
    for(const[id,p]of this.peers){if(now-p.at>60000)this.gone(id);else{const away=now-p.at>15000;if(away!=p.away){p.away=away;this.peopleChanged()}}}
    if(this.est&&this.peers.size&&now-this.tFp>10000){this.tFp=now;this.send('fp',{h:this.sync.print()})}
    if(this.joining)this.joinTick(now);
    this.drawPill();this.drawLook()}
  // ── 收到消息 ──
  recv(m){if(!this.net||m.v!==1||typeof m.id!='string'||m.id.length>60||typeof m.from!='string'||!/^[a-z0-9]{1,16}$/.test(m.from)||m.from==this.id||this.seen.has(m.id))return;
    this.seen.add(m.id);if(this.seen.size>4000)this.seen.delete(this.seen.values().next().value);
    const id=m.from;
    if(m.t=='bye')return this.gone(id);
    if(m.t=='hi'||m.t=='pos'){const p=this.peer(id,m);if(!p)return;
      if(m.t=='pos'){p.room=Object.hasOwn(ROOM,m.room)?m.room:p.room;p.p=Array.isArray(m.p)&&m.p.length==2&&m.p.every(num)?m.p:null;p.yaw=num(m.yaw)?m.yaw:0;p.fo=typeof m.fo=='string'&&/^[a-z]{0,12}$/.test(m.fo)?m.fo:'';p.mode=m.mode=='play'?'play':'wait';this.peopleChanged()}
      else if(this.est){this.sendPos(true);setTimeout(()=>this.sendFull(),Math.random()*200)}
      return}
    const p=this.peers.get(id);if(p)p.at=Date.now();
    if(m.t=='d'||m.t=='full'){const first=!this.est&&!this.got;if(!this.est&&m.t!='full'&&!this.got)return;
      const r=this.sync.merge(m.c);if(r.local&&this.est)this.send('d',{c:r.local});
      if(m.t=='full'){this.time=Math.max(this.time||0,Math.min(1e7,+m.time||0));if(first)this.got=Date.now()}
      if(this.est&&r.changed.length){this.refresh();this.notify(r)}}
    else if(!this.est)return;
    else if(m.t=='fp'){if(typeof m.h=='string'&&m.h!=this.sync.print()&&Date.now()-(this.tFull||0)>2500){this.tFull=Date.now();this.sendFull()}}
    else if(m.t=='say'){const text=clean(m.text,60);if(text)this.heard(id,clean(m.name,12)||this.nameOf(id),text)}
    else if(m.t=='end'){const e=m.e,b=v=>typeof v=='boolean';
      if(typeof m.n!='string'||m.n.length>40||this.seen.has('end'+m.n))return;this.seen.add('end'+m.n);
      if(e&&['true','half','bad'].includes(e.end)&&Array.isArray(e.q)&&e.q.length==4&&e.q.every(b)&&Array.isArray(e.e)&&e.e.length==3&&e.e.every(b)&&b(e.s))this.remoteEnd({end:e.end,q:e.q,e:e.e,s:e.s})}}
  peer(id,m){const name=clean(m.name,12)||'朋友';let p=this.peers.get(id);
    if(!p){if(this.peers.size>=8)return null;p={since:stamp(m.since),at:Date.now(),room:'hall'};this.peers.set(id,p);p.name=name;this.names.set(id,name);
      if(this.est&&Date.now()-this.since_>4000&&m.est!==false)this.toast(`${esc(name)}来了`);else if(this.est&&Date.now()-this.since_>4000)p.hello=1;this.peopleChanged()}
    p.name=name;this.names.set(id,name);p.at=Date.now();p.est=m.est===true;if(p.hello&&p.est){delete p.hello;this.toast(`${esc(name)}来了`)}return p}
  gone(id){const p=this.peers.get(id);if(!p)return;this.peers.delete(id);this.unmodel(id);if(this.est&&p.est)this.toast(`${esc(p.name)}离开了`);this.peopleChanged()}
  toast(h,ms=5200){const p=el(`<p>${h}</p>`),t=$('#tst');t.append(p);while(t.children.length>4)t.firstChild.remove();setTimeout(()=>p.remove(),ms)}
  // ── 收到进度以后 ──
  refresh(){const G=this.G;if(G.mode!='play'){this.persist();return}if(G.busy||!G.X){this.dirty=true;return}this.dirty=false;
    G.X.sync();G.relight();G.glints();G.ui.inv();G.count();G.side.draw();G.side.redraw?.();G.scopeDraw?.();G.td=G.L.todo();G.save()}
  notify(r){const G=this.G,B=G.B,solved=[],item=[],clue=[];
    for(const c of r.changed){const[k,n]=[c.k.slice(0,1),c.k.slice(2)];const who=esc(this.nameOf(c.by));if(c.by==this.id)continue;
      if(k=='f'&&n.startsWith('p_')&&c.v){const q=B.puzzles.find(q=>q[0]==n);if(q)solved.push(`${who}解开了「${esc(q[2])}」`);this.retreat(n)}
      else if(k=='i'&&c.v===1&&!c.old)item.push(`${who}拿到了${esc(B.items[n][0])}`);
      else if(k=='c'&&c.v)clue.push(`${who}记下了一条线索`)}
    for(const s of r.solved){G.ui.say(s.msg,9000);G.snd('solved');this.retreat(s.flag)}
    const L=[...solved,...item,...new Set(clue)].slice(0,2);L.forEach(t=>this.toast(t));if(L.length)G.snd(solved.length?'solved':'clue')}
  retreat(flag){const G=this.G,fo=G.fo;if(fo&&DEV[flag]==fo.id)setTimeout(()=>{if(G.fo==fo&&!G.fin)G.unfocus()},2600)}
  // ── 结局 ──
  ended(e){if(!this.on)return;this.flush();const n=this.id+'.'+rand(6);this.seen.add('end'+n);this.send('end',{n,e:{end:e.end,q:e.q,e:e.e,s:e.s}})}
  async remoteEnd(e){const G=this.G,wait=ms=>new Promise(q=>setTimeout(q,ms));if(G.mode!='play'||G.fin||this.ending)return;this.ending=true;
    try{for(let i=0;i<8&&G.ui.stack.length;i++)G.ui.stack.at(-1).close();
      for(let i=0;i<600&&G.busy;i++)await wait(100);if(G.mode!='play'||G.fin||G.busy)return;
      G.trip=null;G.nav.stop();if(G.R.name!='tower')await G.enter('tower','from_obs');for(let i=0;i<600&&G.busy;i++)await wait(100);
      if(G.mode!='play'||G.fin||G.R?.name!='tower')return;for(let i=0;i<8&&G.ui.stack.length;i++)G.ui.stack.at(-1).close();G.ui.hush();G.ending(e)}finally{this.ending=false}}
  // ── 存档 ──
  pack(){return{code:this.code,name:this.name,id:this.id,since:this.since,st:this.sync.stamps()}}
  persist(){if(!this.on||this.G.gone)return;const S=this.G.L.S;S.co=this.pack();S.at=Date.now();LS.set(KEY,S)}
  live(code){return this.on&&this.code==code}
  fresher(s){return s?.co&&this.live(s.co.code)?this.G.L.S:s}
  resume(co){if(!goodCo(co)){delete this.G.L.S.co;return this.stop()}if(this.live(co.code))return;this.stop();
    this.code=co.code;this.id=co.id;this.name=clean(co.name,12)||'朋友';this.since=stamp(co.since);
    this.sync=new Sync(this.G.L,this.G.B,this.id).init('load',co.st);this.est=true;this.connect()}
  stop(){clearInterval(this.timer);this.joining=null;const n=this.net;if(n){n.send(this.msg('bye'));n.close()}this.net=null;this.sync=null;this.est=false;this.got=0;this.isNew=false;this.dirty=false;this.time=0;
    for(const id of[...this.models.keys()])this.unmodel(id);this.group.removeFromParent();this.peers.clear();this.log=[];this.code='';document.body.classList.remove('co');this.pill.hidden=true;this.look.hidden=true}
  // 回首页时先断开；继续游戏时会自动回到房间
  pause(){if(this.net){this.persist();this.stop()}}
  leave(){const G=this.G,S=G.L.S;this.stop();delete S.co;if(G.mode=='play'){G.save();LS.set(KEY+'.b',S)}else{for(const k of[KEY,KEY+'.b']){const s=LS.get(k);if(s?.co){delete s.co;LS.set(k,s)}}G.titleBtn()}this.toast('已退出房间，现在是单人进度')}
  // ── 开房间 / 进房间 ──
  create(name,own){const G=this.G,old=SV.last();this.stop();
    if(!own){if(old?.docs.length&&SV.keep(old,'重新开始前的进度',1)!==true){G.ui.confirm('存档位已满，现在的进度留不下来。还是要重新开始吗？','丢掉进度重新开始','取消',()=>{for(const k of[KEY,KEY+'.b'])LS.del(k);this.create(name,false)});return false}
      G.L.S=G.L.short(fresh());G.L.S.off=0}
    else if(G.mode!='play'){const f=fresh(),s=JSON.parse(JSON.stringify(old));s.dev={...f.dev,...s.dev};G.L.S={...f,...s}}
    delete G.L.S.co;this.code=newCode();this.id=rand(10);this.name=name;this.since=Date.now();this.sync=new Sync(G.L,G.B,this.id).init('own');this.est=true;this.isNew=!own;this.connect();
    if(G.mode=='play')G.save();else{this.persist();G.titleBtn()}return true}
  begin(s){if(!this.live(s.co.code)){this.G.L.S=s;this.resume(s.co)}this.isNew=true;this.start()}
  start(){const G=this.G;if(G.mode=='play')return;if(!this.isNew)return G.cont();
    G.ui.level(null,v=>{G.ui.how(()=>{this.isNew=false;const S=G.L.S;S.lv=v;G.dawn=false;G.td=null;G.dropAll();G.sound.start();this.persist();G.pages([G.B.intro,'invite',G.B.intro2],()=>G.enter('hall','spawn'))})})}
  join(code,name){const G=this.G,old=SV.last();
    if(old?.co?.code==code){old.co.name=name;LS.set(KEY,old);return G.cont()}
    if(old&&!old.co&&old.docs.length&&SV.keep(old,'加入房间前的进度',1)!==true)return G.ui.confirm('存档位已满，现在的进度留不下来。还是要加入房间吗？','丢掉进度并加入','取消',()=>{for(const k of[KEY,KEY+'.b'])LS.del(k);this.join(code,name)});
    this.stop();G.L.S=G.L.short(fresh());this.code=code;this.id=rand(10);this.name=name;this.since=Date.now();this.sync=new Sync(G.L,G.B,this.id).init('join');this.est=false;this.got=0;this.time=0;this.connect();
    const p=el(`<div class="pn co coc" role="dialog" aria-label="加入房间"><h2>正在进入房间</h2><p class="st" aria-live="polite">正在连接服务器……</p><p class="code">${esc(code)}</p><div class="row"><button class="q">取消</button></div></div>`);
    const x=G.ui.layer(p,{keep:true,onclose:()=>{if(this.joining){this.stop();G.L.S=SV.last()||G.L.short(fresh());G.titleBtn()}}});x.o.hard=false;p.querySelector('button').onclick=()=>x.close();
    this.joining={x,st:p.querySelector('.st'),t:Date.now()}}
  joinTick(now){const J=this.joining,G=this.G;
    if(!this.got){const dt=now-J.t;J.st.textContent=!this.up?(dt>10000?'连接不上服务器。请检查网络，这里会一直重试。':'正在连接服务器……'):dt>12000?'房间里还没有人，正在等朋友……':'已经连上，正在找房间里的人……';
      if(this.up&&now-(J.hi||0)>4000){J.hi=now;this.send('hi',this.me())}return}
    if(now-this.got<1500)return;
    this.joining=null;J.x.close();
    if(crowded(this.peers,this.id)){this.stop();G.L.S=SV.last()||G.L.short(fresh());G.ui.confirm('房间满了（最多4人）。','知道了','关闭',()=>{});return}
    const S=G.L.S;this.est=true;S.lv=1;S.t=this.time||0;S.off=S.t-G.guide.due();S.room='hall';this.since_=Date.now();document.body.classList.add('co');
    this.send('hi',this.me());this.sendPos(true);
    const go=()=>{this.persist();G.titleBtn();G.cont(SV.last())};
    if(!G.opt.how)G.ui.how(go);else go()}
  // ── 面板 ──
  input(label,v,n,ph){return`<label class="fld"><span>${label}</span><input maxlength="${n}" value="${esc(v)}" placeholder="${ph}" aria-label="${label}" autocomplete="off" spellcheck="false"></label>`}
  myName(i){const n=clean(i.value,12)||'玩家'+rand(2,'0123456789');i.value=n;LS.set(NK,n);return n}
  menu(){const G=this.G;if(this.on)return this.room();const s=SV.last(),co=s?.co&&goodCo(s.co)?s.co:null;
    const p=el(`<div class="pn co" role="dialog" aria-label="和朋友一起玩"><div class="top"><h2>和朋友一起玩</h2><button class="q">关闭</button></div>
${co?`<button class="wide back">回到房间 ${esc(co.code)}</button>`:''}${this.input('你的名字',LS.get(NK)||'',12,'最多12个字')}
<div class="row"><button class="mk">创建房间</button></div><div class="or">或者加入朋友的房间</div>${this.input('房间号','',120,'10位房间号或链接')}<div class="row"><button class="jn">加入</button></div><p class="err" aria-live="polite"></p><p class="tip">最多4人。${NOTE}</p></div>`);
    const x=G.ui.layer(p),[name,code]=p.querySelectorAll('input');p.querySelector('.top button').onclick=()=>x.close();
    if(co)p.querySelector('.back').onclick=()=>{x.close();G.cont()};
    p.querySelector('.mk').onclick=()=>{const n=this.myName(name),last=SV.last();x.close();const mk=own=>{if(this.create(n,own))this.room()};
      if(!last?.docs.length)return mk(false);
      const q=el(`<div class="pn co coc" role="dialog" aria-label="创建房间"><h2>房间从哪里开始？</h2><div class="col"><button class="a">用现在的进度</button><button class="q b">新开始</button><button class="q c">取消</button></div><p class="tip">新开始时，现在的进度会留在存档里。</p></div>`),y=G.ui.layer(q);
      q.querySelector('.a').onclick=()=>{y.close();mk(true)};q.querySelector('.b').onclick=()=>{y.close();mk(false)};q.querySelector('.c').onclick=()=>y.close()};
    const jn=()=>{const c=readCode(code.value);if(!c){p.querySelector('.err').textContent='房间号不对。应该是10位字母和数字。';return}const n=this.myName(name);x.close();this.join(c,n)};
    p.querySelector('.jn').onclick=jn;code.onkeydown=e=>{if(e.key=='Enter'&&!e.isComposing)jn()}}
  invite(raw){const G=this.G,code=readCode(raw);try{history.replaceState(null,'',location.pathname+location.search)}catch(e){}
    if(!code)return G.ui.confirm('这个邀请链接不完整。请让朋友再发一次。','知道了','关闭',()=>{});
    if(this.live(code))return this.room();const back=SV.last()?.co?.code==code;
    const p=el(`<div class="pn co coc" role="dialog" aria-label="朋友邀请你一起玩"><h2>${back?'回到刚才的房间':'朋友邀请你一起玩'}</h2>${this.input('你的名字',LS.get(NK)||'',12,'最多12个字')}<div class="row"><button class="a">加入房间</button><button class="q b">先不加入</button></div><p class="tip">房间号 ${esc(code)}<br>${NOTE}</p></div>`),x=G.ui.layer(p),i=p.querySelector('input');
    const go=()=>{const n=this.myName(i);x.close();this.join(code,n)};p.querySelector('.a').onclick=go;i.onkeydown=e=>{if(e.key=='Enter'&&!e.isComposing)go()};p.querySelector('.b').onclick=()=>x.close()}
  url(){return location.origin+location.pathname+(testHub()?location.search:'')+'#r='+this.code}
  copyBtns(box){const u=this.url(),c=el('<button class="q">复制链接</button>');c.onclick=async()=>{try{await navigator.clipboard.writeText(u);c.textContent='已复制'}catch(e){let i=box.parentNode.querySelector('input.url');if(!i){i=el('<input class="url" readonly aria-label="邀请链接">');box.after(i)}i.value=u;i.focus();i.select();c.textContent='请长按或按 Ctrl+C 复制'}};box.append(c);
    if(navigator.share){const s=el('<button class="q">分享</button>');s.onclick=()=>navigator.share({title:'没有午夜的夜晚',text:'来和我一起解谜吧',url:u}).catch(()=>{});box.append(s)}}
  room(){const G=this.G;if(!this.on)return this.menu();const play=G.mode=='play';
    const p=el(`<div class="pn co coc" role="dialog" aria-label="房间"><div class="top"><h2>房间开好了</h2><button class="q">关闭</button></div><p class="code">${esc(this.code)}</p><input class="url" readonly aria-label="邀请链接" value="${esc(this.url())}"><div class="row cp"></div><p>把链接或房间号发给朋友。可以先开始，朋友随时能进来。</p><div class="row"><button class="go">${play?'回到游戏':'开始游戏'}</button></div><p class="tip">${NOTE}</p></div>`),x=G.ui.layer(p);
    this.copyBtns(p.querySelector('.cp'));p.querySelector('.top button').onclick=()=>x.close();p.querySelector('.go').onclick=()=>{x.close();if(!play)this.start()}}
  // 设置里点“邀请朋友”
  fromGame(){if(this.on)return this.friends();const G=this.G;
    const p=el(`<div class="pn co coc" role="dialog" aria-label="邀请朋友一起玩"><div class="top"><h2>邀请朋友一起玩</h2><button class="q">关闭</button></div><p>用现在的进度开一个房间。</p>${this.input('你的名字',LS.get(NK)||'',12,'最多12个字')}<div class="row"><button class="a">创建房间</button></div><p class="tip">最多4人。${NOTE}</p></div>`),x=G.ui.layer(p),i=p.querySelector('input');
    p.querySelector('.top button').onclick=()=>x.close();p.querySelector('.a').onclick=()=>{const n=this.myName(i);x.close();if(this.create(n,true))this.room()}}
  where(p){return p.away?'暂时离开':p.mode!='play'?'准备中':ROOM[p.room]+(p.fo?' · 在看'+this.thing(p.room,p.fo):'')}
  thing(room,fo){const O=this.G.B.objects[room]||{};const q=Object.values(O).find(o=>o[2]&&(o[2].dev==fo||o[2].view==fo));return q?q[0]:'机关'}
  goto(room){const G=this.G;if(G.R?.name!=room&&G.guide.open_(room)){for(let i=0;i<6&&G.ui.stack.length;i++)G.ui.stack.at(-1).close();G.visit(room)}}
  goBtn(p){const G=this.G;if(p.away||p.mode!='play'||G.mode!='play')return null;const here=G.R?.name==p.room;const b=el(`<button class="q">${here?'就在这里':'去找'+esc(p.name)}</button>`);b.disabled=here||!G.guide.open_(p.room);b.onclick=()=>this.goto(p.room);return b}
  friends(){if(!this.on)return;const G=this.G;
    const p=el(`<div class="pn co cof" role="dialog" aria-label="朋友"><div class="top"><h2>一起玩</h2><button class="q">关闭</button></div><p class="net" aria-live="polite"></p><div class="ppl"></div><h3>跟朋友说</h3><div class="ph"></div><div class="say"><input maxlength="60" placeholder="写一句话（最多60个字）" aria-label="写一句话" autocomplete="off"><button>发送</button></div><div class="hist" aria-live="polite"></div><h3>房间号 <span class="cd">${esc(this.code)}</span></h3><div class="row cp"></div><div class="row"><button class="q lv">退出房间</button></div><p class="tip">${NOTE}</p></div>`);
    const x=G.ui.layer(p,{onclose:()=>{this.panel=null}});p.querySelector('.top button').onclick=()=>x.close();
    for(const t of PHRASE){const b=el(`<button class="q">${t}</button>`);b.onclick=()=>this.say(t);p.querySelector('.ph').append(b)}
    const i=p.querySelector('.say input'),go=()=>{if(clean(i.value,60)){this.say(i.value);i.value=''}};p.querySelector('.say button').onclick=go;i.onkeydown=e=>{if(e.key=='Enter'&&!e.isComposing)go()};
    this.copyBtns(p.querySelector('.cp'));const lv=p.querySelector('.lv');lv.onclick=()=>{if(!lv.dataset.s){lv.dataset.s=1;lv.textContent='确定退出？再点一次';return}x.close();this.leave()};
    this.panel=p;this.peopleChanged();this.drawLog();this.drawPill();setTimeout(()=>p.querySelector('.top button').focus({preventScroll:true}),60)}
  peopleChanged(){const p=this.panel;if(!p)return;const L=this.others,key=JSON.stringify([this.G.R?.name,L.map(([id,q])=>[id,q.name,this.where(q),this.rank(id)])]);if(p.dataset.k==key)return;p.dataset.k=key;
    const box=p.querySelector('.ppl');box.innerHTML='';const row=(id,name,where,b)=>{const d=el(`<div><i style="background:${COL[this.rank(id)%4]}"></i><span><b>${esc(name)}</b><small>${esc(where)}</small></span></div>`);if(b)d.append(b);box.append(d)};
    row(this.id,this.name+'（我）',this.G.R?ROOM[this.G.R.name]:'');L.forEach(([id,q])=>row(id,q.name,this.where(q),this.goBtn(q)));if(!L.length)box.append(el('<p>还没有别人。把链接发给朋友吧。</p>'))}
  drawPill(){const on=this.on;this.pill.hidden=!on;if(!on)return;const n=1+this.others.length,s=this.up?`${n}人`:'重连中';if(this.pill.lastChild.textContent!=s){this.pill.lastChild.textContent=s;this.pill.setAttribute('aria-label',`朋友：${s}`)}this.pill.className=this.up?'q':'q off';
    if(this.panel){const t=this.up?'已连接':'连接断了，正在重新连接……';const e=this.panel.querySelector('.net');if(e.textContent!=t)e.textContent=t}}
  drawLook(){const G=this.G,fo=this.on&&G.mode=='play'&&G.fo&&!['watch','end'].includes(G.fo.id)&&G.fo.id;const L=fo?this.others.filter(([,p])=>!p.away&&p.room==G.R.name&&p.fo==fo).map(([,p])=>p.name):[];
    this.look.hidden=!L.length;const s=L.length?`${L.join('、')}也在看`:'';if(this.look.textContent!=s)this.look.textContent=s}
  places(p,x){if(!this.on)return;const names=Object.keys(ROOM),B=p.querySelectorAll('.rms button'),L=this.others;
    names.forEach((r,i)=>{for(const[id,q]of L)if(q.room==r&&q.mode=='play'&&!q.away&&B[i])B[i].append(el(`<span class="fr" style="border-color:${COL[this.rank(id)%4]}">${esc(q.name)}</span>`))});
    const row=el('<div class="row cogo"></div>');for(const[,q]of L){const b=this.goBtn(q);if(b&&!b.disabled)row.append(b)}if(row.children.length)p.querySelector('.bd').prepend(row)}
  // ── 说话 ──
  say(t){const text=clean(t,60);if(!text||!this.on)return;const now=Date.now();if(now-(this.tSay||0)<600)return;this.tSay=now;this.send('say',{name:this.name,text});this.add(this.id,this.name,text)}
  add(id,name,text){this.log.push({id,name,text});if(this.log.length>20)this.log.shift();this.drawLog()}
  heard(id,name,text){this.add(id,name,text);const p=el(`<p class="chat"><b style="color:${COL[this.rank(id)%4]}">${esc(name)}</b>：${esc(text)}</p>`),t=$('#tst');t.append(p);while(t.children.length>4)t.firstChild.remove();setTimeout(()=>p.remove(),6000);this.G.snd('paper')}
  drawLog(){const h=this.panel?.querySelector('.hist');if(!h)return;h.innerHTML='';for(const m of this.log){const p=el('<p><b></b><span></span></p>');p.firstChild.textContent=m.name+'：';p.firstChild.style.color=COL[this.rank(m.id)%4];p.lastChild.textContent=m.text;h.append(p)}h.scrollTop=h.scrollHeight}
  // ── 看见彼此：一盏提灯和一块名牌 ──
  spread(){const G=this.G;if(!this.on)return;const n=this.rank(this.id);if(!n)return;const d=[0,1.15,-1.15,2.3][n%4],q=G.solve(G.pos.x+Math.cos(G.yaw)*d,G.pos.z-Math.sin(G.yaw)*d);G.pos.set(q[0],0,q[1])}
  lantern(color){const g=new T.Group(),m=(geo,mat,y,x=0,z=0)=>{const o=new T.Mesh(geo,mat);o.position.set(x,y,z);o.raycast=()=>{};g.add(o);return o},C=(a,b,h,n=20)=>new T.CylinderGeometry(a,b,h,n);
    m(C(.058,.07,.026),mats.brass,0);m(C(.048,.048,.01),mats.brassd,.018);
    for(let i=0;i<4;i++){const a=i*Math.PI/2+Math.PI/4;m(C(.0055,.0055,.13,8),mats.brass,.085,Math.cos(a)*.05,Math.sin(a)*.05)}
    const flame=m(new T.SphereGeometry(.022,16,12),new T.MeshBasicMaterial({color:new T.Color(1.5,.95,.42)}),.07);flame.scale.y=1.7;
    const glass=m(C(.046,.046,.125),new T.MeshBasicMaterial({color:new T.Color(1,.62,.24),transparent:true,opacity:.22,depthWrite:false}),.085);glass.renderOrder=5;
    m(C(.064,.064,.014),mats.brass,.157);m(C(.016,.058,.045),mats.brass,.186);m(new T.SphereGeometry(.014,12,8),mats.brassd,.214);
    const ring=m(new T.TorusGeometry(.036,.005,8,28),mats.brassd,.252);ring.castShadow=false;
    const band=m(new T.TorusGeometry(.066,.007,8,32),new T.MeshBasicMaterial({color:new T.Color(color)}),.157);band.rotation.x=Math.PI/2;
    const cv=document.createElement('canvas');cv.width=cv.height=64;const c=cv.getContext('2d'),r=c.createRadialGradient(32,32,0,32,32,32);r.addColorStop(0,'rgba(255,186,92,.55)');r.addColorStop(.35,'rgba(255,160,70,.16)');r.addColorStop(1,'rgba(255,150,60,0)');c.fillStyle=r;c.fillRect(0,0,64,64);
    const halo=new T.Sprite(new T.SpriteMaterial({map:new T.CanvasTexture(cv),transparent:true,depthWrite:false,blending:T.AdditiveBlending}));halo.scale.set(.52,.52,1);halo.position.y=.085;halo.raycast=()=>{};halo.renderOrder=6;g.add(halo);return g}
  tag(name,color){const cv=document.createElement('canvas'),c=cv.getContext('2d'),F='bold 44px GB,"Songti SC","Noto Serif CJK SC",serif';c.font=F;const w=Math.ceil(c.measureText(name).width)+56;cv.width=w;cv.height=76;
    c.font=F;c.beginPath();c.roundRect(3,3,w-6,70,22);c.fillStyle='rgba(16,12,9,.86)';c.fill();c.lineWidth=5;c.strokeStyle=color;c.stroke();c.fillStyle='#fff3d4';c.textAlign='center';c.textBaseline='middle';c.fillText(name,w/2,40);
    const t=new T.CanvasTexture(cv);t.colorSpace=T.SRGBColorSpace;const s=new T.Sprite(new T.SpriteMaterial({map:t,transparent:true,depthWrite:false,toneMapped:false}));s.raycast=()=>{};s.renderOrder=8;s.userData.w=w/76;return s}
  model(id,p){const col=COL[this.rank(id)%4],key=col+p.name;let q=this.models.get(id);if(q&&q.key==key)return q;if(q)this.unmodel(id);
    const root=new T.Group(),l=this.lantern(col),t=this.tag(p.name,col);l.scale.setScalar(1.15);root.add(l,t);root.visible=false;this.group.add(root);q={key,root,l,t,pos:null,yaw:p.yaw||0,lit:null};this.models.set(id,q);return q}
  unmodel(id){const q=this.models.get(id);if(!q)return;this.models.delete(id);q.root.removeFromParent();q.root.traverse(o=>{o.geometry&&!o.isSprite&&o.geometry.dispose();const m=o.userData.m0||o.material;if(m&&!Object.values(mats).includes(m)){m.map?.dispose();m.dispose()}})}
  // 每帧：把朋友的提灯平滑地挪过去
  frame(dt){if(!this.on){return}const G=this.G,R=G.R?.name;if(this.group.parent!=G.E.scene)G.E.scene.add(this.group);
    const live=new Set();for(const[id,p]of this.others){if(!p.p||p.room!=R||p.mode!='play')continue;live.add(id);const q=this.model(id,p),x=p.p[0],z=p.p[1];
      if(!q.pos||Math.hypot(x-q.pos.x,z-q.pos.z)>3){q.pos={x,z};q.yaw=p.yaw}
      const k=1-Math.exp(-dt*7);q.pos.x+=(x-q.pos.x)*k;q.pos.z+=(z-q.pos.z)*k;q.yaw+=Math.atan2(Math.sin(p.yaw-q.yaw),Math.cos(p.yaw-q.yaw))*k;
      const y=G.fh(q.pos.x,q.pos.z),d=Math.hypot(q.pos.x-G.pos.x,q.pos.z-G.pos.z),c=Math.cos(q.yaw),s=Math.sin(q.yaw);
      q.root.position.set(q.pos.x,y,q.pos.z);q.l.position.set(c*.22-s*.18,.86,-s*.22-c*.18);q.l.rotation.y=q.yaw;
      const h=Math.max(.1,Math.min(.24,.064*d));q.t.scale.set(h*q.t.userData.w,h,1);q.t.position.set(c*.22-s*.18,1.36,-s*.22-c*.18);q.t.material.opacity=p.away?.5:1;
      q.root.visible=!G.fo&&!G.fin&&d>.9;
      const env=G.R.pr?.[0];if(env&&q.lit!=env){q.lit=env;G.E.lit(q.l)}}
    for(const[id,q]of this.models)if(!live.has(id))q.root.visible=false}
}
