// 规则与向导的测试：node tools/test_logic.mjs [book_zh.json]
import fs from 'fs';import {fileURLToPath} from 'url';
import {Logic,fresh,flow} from '../js/logic.js';import {Guide,PLAN} from '../js/guide.js';
const B=JSON.parse(fs.readFileSync(process.argv[2]||fileURLToPath(new URL('../../book_zh.json',import.meta.url)),'utf8'));
const A=B.A,O=B.objects;let bad=0;const ok=(c,m)=>{if(!c){bad++;console.log('失败:',m)}};
const eq=(a,b)=>JSON.stringify(a)==JSON.stringify(b);
const game=()=>{const L=new Logic(A,B.clues),G={L,B,ui:{say(){}},act:(id,p,v)=>L.dev(id,p,v)};return{L,S:L.S,g:new Guide(G),G}};

// 1. 时间表与文字表
ok(PLAN.reduce((a,p)=>a+p[1],0)==50,'PLAN 合计不是50');ok(PLAN.length==18,'谜题数不是18');
ok(eq(B.puzzles.map(p=>p[0]),PLAN.map(p=>p[0])),'book.puzzles 与 PLAN 不一致');
for(const r in O)for(const[id,o]of Object.entries(O[r])){const x=o[2]||{};for(const d of[x.doc,x.doc1])if(d)ok(B.docs[d],'缺文字 '+d);if(x.item)ok(B.items[x.item],'缺物品 '+x.item);if(x.clue)ok(B.clues[x.clue],'缺线索 '+x.clue)}
{const{g}=game();for(const[p]of PLAN)for(const[r,o]of g.needs(p))ok(O[r]?.[o],`needs(${p}) 指向不存在的 ${r}.${o}`)}

// 2. 开局时已经解开的装置
{const{L,S,g}=game(),d=S.dev;
 ok(flow(d.pipes).ok,'管道没有接通');ok(eq(d.labels,A.labels),'标签');ok(eq(d.orrery,A.orrery),'天象仪');ok(eq(d.cards,A.cards),'卡片盒');
 ok([0,1,3].every(i=>eq(d.theatre[i],A.theatre[i]))&&d.theatre[2].every(v=>v==0),'剧场');
 ok(eq([...d.shelf].sort(),[0,1,2,3,4,5,6])&&!eq(d.shelf,A.shelf),'书架');
 for(const[r,o]of[['library','volA'],['library','volB'],['library','cardA'],['library','cardB'],['library','plate1'],['obs','meteor']])ok(!L.visible(r,o),`${r}.${o} 开局不该看得见`);
 ok(L.visible('library','herbkey')&&L.visible('library','stamplog')&&L.visible('library','case3'),'图书馆开局物品');
 for(const id of['meteor','volA','plate1'])ok(!L.has(id),'背包里不该有 '+id);
 ok(g.todo().every(s=>s.room=='hall'),'开局向导指向了别的房间: '+g.todo().map(s=>s.room+'.'+s.ob));}

// 走到某个物品前点它（与 main.js 的 use 相同的规则部分）
function use(L,r,id){const S=L.S,x=O[r][id][2]||{};S.seen[r+'.'+id]=1;if(id=='moss'&&L.is('dark'))(S.g??={}).moss=1;
  if(x.item&&!L.got(x.item)){if(x.doc&&!S.docs.includes(x.doc))S.docs.push(x.doc);L.take(x.item,[]);L.clue(x.clue,[]);return}
  if(id=='heavy'){L.dev('tree','heavy');return}
  if(x.doc){L.read(x.doc,x.clue);return}
  if(x.doc1&&!S.docs.includes(x.doc1)){L.read(x.doc1);return}
  if(x.clue&&!x.dev)L.clue(x.clue,[])}

// 3. 只照向导做，从头到三种结局
function follow(want){const{L,S,g}=game();
  for(let n=0;n<600;n++){
    const s=g.todo()[0];if(!s){ok(0,`${want}: 向导没有下一步了，未解 ${PLAN.filter(p=>!S.f[p[0]]).map(p=>p[0])}`);return}
    const where=`${want}: ${s.p} ${s.room}.${s.ob}`;
    if(!g.open_(s.room)){ok(0,where+' 房间还锁着');return}if(!O[s.room][s.ob]){ok(0,where+' 物品不存在');return}
    if(!L.visible(s.room,s.ob)){ok(0,where+' 物品看不见');return}
    ok(s.label&&s.text&&!/undefined|\{\}/.test(s.label+s.text),where+' 文字');
    S.room=s.room;const before=JSON.stringify([S.f,S.items,S.docs,S.dev,S.seen,S.g,S.clues]);
    const x=O[s.room][s.ob][2]||{};
    use(L,s.room,s.ob);
    const moved=()=>JSON.stringify([S.f,S.items,S.docs,S.dev,S.seen,S.g,S.clues])!=before;
    switch(s.ob){
      case'console':L.dev('drawer');break;case'treestand':L.dev('tree');break;
      case'libdoor':case'herbdoor':case'obsdoor':case'ice':case'lift':case'bell':L.dev(x.dev);break;
      case'liftdoor':L.dev('liftup');break;
      case'lamp1':case'lamp2':case'lamp3':L.dev('lamps',x.n);break;
      case'armor':case'gclock':case'shelf':case'drum':case'pot':case'mirrors':case'theatre':case'gears':ok(g.solve(s.p),where+' 解不开');break;
      case'plani':if(!S.f.hasmask)L.dev('plani');else L.dev('plani',0,A.plani-S.dev.plani);break;
      case'tele':A.tele.forEach((v,i)=>L.dev('tele',i,v-S.dev.tele[i]));break;
      case'stardoor':if(S.f.p_star)L.dev('star','key');else A.star.forEach((v,i)=>L.dev('star',i,v-S.dev.star[i]));break;
      case'bookbell':{(S.g??={}).book=1;const a=[...A.accuse];if(want=='bad')a[0]=(a[0]+1)%5;
        a.forEach((v,i)=>L.dev('accuse',i,v-S.dev.accuse[i]));
        const e=[A.ev.who,A.ev.why,A.ev.how].map(l=>l.find(c=>S.clues.includes(c)));
        if(want=='half')e[1]=S.clues.find(c=>!A.ev.why.includes(c));
        ok(e.every(Boolean),where+' 手里没有够用的证据');e.forEach((c,i)=>L.dev('accuse','ev',[i,c]));break}
      case'bellrope':{const end=L.dev('ring',0,'sure').find(q=>q.end)?.end;ok(end?.end==want,`${want}: 结局是 ${end?.end}`);
        ok(PLAN.every(p=>S.f[p[0]]),`${want}: 结束时还有未解 ${PLAN.filter(p=>!S.f[p[0]]).map(p=>p[0])}`);
        for(const[p]of PLAN)for(const[r,o]of g.needs(p))ok(O[r][o]&&(g.done(r,o)||L.visible(r,o)),`needs ${p} ${r}.${o} 最后仍看不见`);
        for(const k of L.todo())ok(B.todo[k],'缺 todo 文字 '+k);
        console.log(`结局 ${want}: ${n+1} 步`);return}
    }
    for(const k of L.todo())ok(B.todo[k],'缺 todo 文字 '+k);
    if(!moved()){ok(0,where+' 做了以后没有任何变化');return}
  }
  ok(0,want+': 步数超限')}
for(const w of['true','half','bad'])follow(w);

// 4. 乱序随机玩 300 盘
function run(seed){let s=seed*7919+1;const R=n=>{s=(s*48271)%2147483647;return s%n};const{L,S,g}=game();
  const D={hall:['drawer','tree','heavy','armor','clock'],library:['shelf','drum','cards','map','case','lift','lamp'],herb:['pipes','labels','lamp','frost','ice','melt','junk'],obs:['mirror','plani','tele','star','theatre','key','orrery'],tower:['gears','liftup','bell']};
  const act={drawer:()=>L.dev('drawer'),tree:()=>L.dev('tree'),heavy:()=>L.dev('tree','heavy'),armor:()=>g.can('p_armor')&&!S.f.p_armor&&g.solve('p_armor'),clock:()=>S.f.p_clock||g.solve('p_clock'),
    shelf:()=>S.f.p_shelf||g.solve('p_shelf'),drum:()=>S.f.p_drum||!S.f.p_shelf||g.solve('p_drum'),cards:()=>L.dev('cards',0,1),map:()=>L.dev('map'),case:()=>L.dev('case',R(8)),lift:()=>L.dev('lift'),
    pipes:()=>L.dev('pipes',R(15)),labels:()=>L.dev('labels',R(4),1),lamp:()=>L.dev('lamps',R(3)),frost:()=>L.dev('frost'),ice:()=>L.dev('ice'),
    melt:()=>S.f.p_melt||g.solve('p_melt'),junk:()=>{for(let i=0;i<3;i++)L.dev('pot','add',R(12));for(let i=0;i<3;i++)L.dev('pot','stir',R(2))},
    mirror:()=>S.f.p_mirror||g.solve('p_mirror'),plani:()=>L.dev('plani',0,1),tele:()=>L.dev('tele',R(2),1),orrery:()=>L.dev('orrery',R(5)),
    star:()=>{if(!S.f.p_mirror||!L.got('mask')||S.f.p_star)return;if(!S.f.hasmask)L.dev('plani');A.star.forEach((v,i)=>L.dev('star',i,v-S.dev.star[i]))},
    theatre:()=>S.f.p_theatre||g.solve('p_theatre'),key:()=>L.dev('star','key'),
    gears:()=>{if(L.got('gearA')&&L.got('gearB'))A.gears.forEach((v,i)=>L.dev('gears',i,v))},liftup:()=>L.dev('liftup'),bell:()=>L.dev('bell')};
  for(let n=0;n<40000;n++){const r=S.room,k=R(3);
    if(k==0){const t=['hall','library','herb','obs','tower'][R(5)];if(g.open_(t))S.room=t}
    else if(k==1){const ids=Object.keys(O[r]),id=ids[R(ids.length)];if(L.visible(r,id))use(L,r,id)}
    else{const id=D[r][R(D[r].length)];act[id]()
      if(r=='hall'&&R(3)==0){const t=['libdoor','herbdoor','obsdoor'][R(3)];L.dev(t)}}
    if(PLAN.every(p=>p[0]=='p_accuse'||S.f[p[0]])&&S.f.tonguein){A.accuse.forEach((v,i)=>L.dev('accuse',i,v-S.dev.accuse[i]));
      const e=[A.ev.who,A.ev.why,A.ev.how].map(l=>l.find(c=>S.clues.includes(c)));if(e.every(Boolean)){e.forEach((c,i)=>L.dev('accuse','ev',[i,c]));const x=L.dev('ring',0,'sure').find(q=>q.end);return[x.end.end,n]}}}
  return['卡住',PLAN.filter(p=>!S.f[p[0]]).map(p=>p[0])+' '+S.room]}
const c={};let mx=0;for(let i=1;i<=300;i++){const[e,n]=run(i);c[e]=(c[e]||0)+1;if(e=='卡住'){if(c[e]<4)console.log('卡住',i,n)}else mx=Math.max(mx,n)}
ok(c.true==300,'随机盘没有全部走到真结局');console.log('随机300盘',c,'最长',mx);
console.log(bad?`${bad} 项失败`:'全部通过');process.exit(bad?1:0);
