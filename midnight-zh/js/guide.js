import {flow,PIPE,pipeWay} from './logic.js';
import {NEED,SAY} from './site.js';
export {pipeWay};
export const PLAN=[['p_tree',2],['p_armor',3],['p_clock',3],['p_libdoor',1],['p_shelf',3],['p_drum',4],['p_herbdoor',1],['p_melt',5],['p_obsdoor',1],['p_mirror',3],['p_star',6],['p_theatre',4],['p_tower',1],['p_gears',3],['p_tongue',2],['p_lift',2],['p_solder',1],['p_accuse',5]];
export const TOTAL=60*60;
const DEVS={p_armor:'armor',p_shelf:'shelf',p_drum:'drum',p_star:'star',p_theatre:'theatre',p_gears:'gears'};
export class Guide{
  constructor(G){this.G=G}
  get S(){return this.G.L.S}
  name(r,o){return this.G.B.objects[r]?.[o]?.[0]||''}
  step(p){const L=this.G.L,S=this.S,f=S.f,d=S.dev,A=L.A,O=this.G.B.objects;if(f[p]&&p!='p_solder'&&p!='p_lift'&&p!='p_accuse'||p=='p_accuse'&&f.p_accuse&&S.ends.true)return null;
    const N=this.name.bind(this);
    const s=(room,ob,verb,text)=>({p,room,ob,label:verb.replace('{}',N(room,ob)),text});
    const get=(room,ob)=>L.got(ob)?null:s(room,ob,'拿起{}',`把${N(room,ob)}拿起来放进背包。马上就会用到。`);
    const read=(room,ob)=>{const x=O[room]?.[ob]?.[2]||{},k=x.doc||x.doc1,n=N(room,ob);return !L.visible(room,ob)||S.docs.includes(k)?null:s(room,ob,'阅读{}',`先读一读${n}。里面有解开这道题的线索。`)};
    const look=(room,ob,t)=>S.seen[room+'.'+ob]?null:s(room,ob,'查看{}',t||`查看一下${N(room,ob)}。`);
    const more=()=>{for(const[r,o]of NEED[p]||[]){const q=read(r,o);if(q)return q}return null};
    const items=(list,room,door)=>{for(const[flag,r,o]of list){if(!f[flag])return null;const g=get(r,o);if(g)return g}return s(room,door,'打开{}',`需要的东西都齐了。点一下${N(room,door)}就能打开。`)};
    switch(p){
    case'p_tree':if(!f.drawer)return s('hall','console','拉开{}',`拉开${N('hall','console')}看看。里面有东西。`);return get('hall','windkey')||s('hall','treestand','把钥匙装到{}上',`把拿到的钥匙插进${N('hall','treestand')}。点一下就行。`);
    case'p_armor':return read('hall','armorpic')||more()||s('hall','armor','调整{}','对照图画和文字，点铠甲的头、两只手臂和面罩。每点一次，样子就变一次。');
    case'p_clock':return read('hall','candlenote')||(S.clues.includes('candle')?null:look('hall','candleclock','数一数粗蜡烛上还剩几格刻度。')||s('hall','candleclock','查看{}','数一数粗蜡烛上还剩几格刻度。'))||read('hall','clocknote')||s('hall','gclock','调整{}',SAY.clock);
    case'p_libdoor':return items([['p_stock','hall','sun'],['p_armor','hall','moon'],['p_clock','hall','libkey']],'hall','libdoor')||this.pick([['p_stock','sun'],['p_armor','moon'],['p_clock','libkey']],get);
    case'p_shelf':return f.p_libdoor?s('library','shelf','整理{}','让书脊上的画和旁边那本连起来。依次点两本书，它们就会互换位置。'):null;
    case'p_drum':if(!f.p_shelf)return null;return get('library','codecard')||read('library','flowerbook')||s('library','drum','转动{}','照着卡片上的数字到书里找字，再转动四个转轮。');
    case'p_herbdoor':if(!f.p_libdoor)return null;return items([['p_drum','library','leaf'],['p_cards','library','herbkey']],'hall','herbdoor')||this.pick([['p_drum','leaf'],['p_cards','herbkey']],o=>null,'library',get);
    case'p_melt':{if(!f.p_herbdoor)return null;const q=read('herb','recipe');if(q)return q;if(!S.g?.moss){for(let i=0;i<3;i++)if(d.lamps[i])return s('herb','lamp'+(i+1),'熄灭{}','把三盏灯全部熄灭。有些东西要在暗处才看得见。');return s('herb','moss','观察{}',`屋里暗下来了。把${N('herb','moss')}上出现的箭头方向按顺序记进笔记本的便签里。一个点的是第一个。`)}return s('herb','pot','用{}熬药','点“选材料”读一读说明，按药书依次放入三样合适的材料。然后调好火力，照墙上看到的方向搅三下。忘了方向就熄灯再看一次墙。')}
    case'p_obsdoor':if(!L.got('melt'))return null;return f.melted?get('herb','starkey')||s('hall','obsdoor','打开{}','用蓝色钥匙打开门厅楼梯上面的门。'):s('herb','ice','给{}解冻','把熬好的融冰药用在冻住的柜子上。点一下就行。');
    case'p_mirror':return f.p_obsdoor?s('obs','mirrors','转动{}','让月光经过六面镜子，一直照到尽头的水晶上。点一下镜子就会转动。'):null;
    case'p_star':{if(!f.p_mirror)return null;const q=S.items.mask?null:get('obs','mask');if(q)return q;if(!f.hasmask)return s('obs','plani','把盖子放到{}上','把盖子放到星盘上。点一下就行。');const r=read('obs','doorpoem')||more()||read('obs','telenote');if(r)return r;if(d.plani!=A.plani)return s('obs','plani','调整{}','按星门上的文字说的时刻，对准今天的日期。小窗里会显示星座、方位和高度。');if(d.tele[0]!=A.tele[0]||d.tele[1]!=A.tele[1])return s('obs','tele','转动{}','按星盘上显示的方位和高度转动望远镜。看到的图像是颠倒的，别忘了挂牌上的话。');return s('obs','stardoor','转动{}上的圆环',SAY.star)}
    case'p_theatre':{if(!f.p_obsdoor)return null;const q=read('obs','theatrenote');if(q)return q;for(const[r,o]of[['obs','floorlog'],['hall','st_winter'],['library','lamplog'],['herb','eyelog'],...(NEED.p_theatre||[])]){const q=read(r,o);if(q){q.text=`还要再看几份证词和记录。读一读${N(r,o)}。`;return q}}return s('obs','theatre','摆放{}','前三个时刻已经摆好了，只剩七点那一排。把五个人偶放到各自当时所在的地方。说法和记录不一致时，以记录为准。笔记本里可以重读。')}
    case'p_tower':return f.p_star&&f.p_theatre?get('obs','bellkey')||s('obs','stardoor','打开{}','用拿到的钥匙打开星门。点一下就行。'):f.p_theatre?get('obs','bellkey'):null;
    case'p_gears':return f.p_tower?get('tower','gearA')||get('tower','gearB')||s('tower','gears','装配{}','两根轴之间的数字，是两边齿轮齿数之和。先点齿轮，再点要装的位置。'):null;
    case'p_tongue':if(!f.p_tower)return null;return get('obs','pole')||read('library','historyA')||s('hall','heavy','用长杆取下{}',`用长杆把${N('hall','heavy')}挑下来。点一下就行。`);
    case'p_lift':if(f.tonguein)return null;if(L.is('gottongue')&&!f.liftup)return f.p_map?s('library','lift','把钟舌放上{}',`重东西得搭${N('library','lift')}上去。点一下就装上了。`):null;if(f.liftup&&!f.tongue2)return f.p_gears?s('tower','liftdoor','打开{}','把送上来的东西从这里取出来。'):null;return f.tongue2?s('tower','bell','把钟舌挂到{}上','把取出来的东西挂回原位。点一下就行。'):null;
    case'p_solder':if(!f.p_tower||f.soldered)return null;if(L.has('solder'))return s('tower','bell','修补{}',SAY.mend);return f.p_gears?read('tower','historyB'):null;
    case'p_accuse':{if(!f.p_tower||!f.tonguein)return null;const q=read('tower','bookhow')||read('tower','strips')||read('tower','shaftnote')||read('library','weights')||read('herb','potionlog')||read('library','blankcards');if(q)return q;if(!f.soldered&&this.step('p_solder'))return null;if(S.g?.tried==JSON.stringify([d.accuse,d.ev,!!f.soldered]))return s('tower','bookbell','重新翻开{}','上次的答案里有不对的地方。看看笔记本，换一换答案或证据。');if(d.ev.some(e=>!e)||!S.g?.book)return s('tower','bookbell','翻开{}','选出是谁、为什么、怎么做的、是谁发的邀请函，再放上三条证据。笔记本里可以按人物查看线索。');return s('tower','bellrope','拉动{}','答案都选好了就拉绳吧。故事的结局会揭晓。')}
    }return null}
  pick(L,g,room='hall',g2){for(const[flag,o]of L)if(this.S.f[flag]&&!this.G.L.got(o))return (g2||g)(room,o);return null}
  todo(){const k=this.S,R=k.room,a=[];for(const[p]of PLAN){const s=this.step(p);if(s)a.push(s)}
    const u=[],seen=new Set();for(const s of a){const q=s.room+s.ob;if(seen.has(q))continue;seen.add(q);u.push(s)}
    const first=u[0];if(first&&first.room!=R){const here=u.find(s=>s.room==R&&!['p_theatre'].includes(s.p));if(here&&PLAN.findIndex(q=>q[0]==here.p)-PLAN.findIndex(q=>q[0]==first.p)<8){u.splice(u.indexOf(here),1);u.unshift(here)}}return u}
  door(from,to){if(from==to)return null;if(from=='hall')return{library:'libdoor',herb:'herbdoor',obs:'obsdoor',tower:'obsdoor'}[to];if(from=='obs'&&to=='tower')return'stardoor';return'back'}
  due(){let t=0;for(const[p,m]of PLAN)if(this.S.f[p])t+=m*60;return t}
  left(){return TOTAL-(this.S.t-(this.S.off||0))}
  spent(p){const S=this.S,m=(PLAN.find(q=>q[0]==p)?.[1]||0)*60,rest=TOTAL-this.due();if(!m)return 0;const k=Math.max(.2,Math.min(1.1,(this.left()-600*rest/TOTAL)/Math.max(60,rest)));return(S.pt?.[p]||0)/(m*k)}
  needs(p){const T={p_tree:'hall.console hall.windkey',p_armor:'hall.armorpic',p_clock:'hall.candlenote hall.candleclock hall.clocknote',p_libdoor:'hall.sun hall.moon hall.libkey',p_drum:'library.codecard library.flowerbook',p_herbdoor:'library.leaf library.herbkey',p_melt:'herb.recipe herb.moss',p_obsdoor:'herb.starkey',p_star:'obs.mask obs.doorpoem obs.telenote',p_theatre:'obs.theatrenote hall.st_winter library.lamplog herb.eyelog obs.floorlog',p_tower:'obs.bellkey',p_gears:'tower.gearA tower.gearB',p_tongue:'library.historyA obs.pole',p_solder:'tower.historyB',p_accuse:'tower.bookhow tower.strips tower.shaftnote library.weights herb.potionlog library.blankcards'}[p];return[...(T||'').split(' ').filter(Boolean).map(q=>q.split('.')),...(NEED[p]||[])]}
  done(r,o){const x=this.G.B.objects[r]?.[o]?.[2]||{},S=this.S,L=this.G.L;if(o=='moss')return!!S.g?.moss;if(o=='frost')return!!S.items.dew;if(o=='console')return!!S.f.drawer;return x.item?L.got(x.item):x.doc?S.docs.includes(x.doc):x.clue?S.clues.includes(x.clue):!!S.seen[r+'.'+o]}
  remain(r){const O=this.G.B.objects[r],L=this.G.L,k=new Set(),a=[];for(const o in O){const x=O[o][2]||{};if(!(x.item||x.doc||x.clue&&!x.dev)||!L.visible(r,o)||this.done(r,o))continue;const q=x.item||x.doc||x.clue;if(k.has(q))continue;k.add(q);a.push(o)}return a}
  found(r){const O=this.G.B.objects[r],k=new Set();for(const o in O){const x=O[o][2]||{};if((x.item||x.doc||x.clue&&!x.dev)&&this.done(r,o))k.add(x.item||x.doc||x.clue)}return k.size}
  solve_(r){return this.todo().filter(s=>s.room==r&&!this.remain(r).includes(s.ob))}
  open_(r){const f=this.S.f;return r=='hall'||!!{library:f.p_libdoor,herb:f.p_herbdoor,obs:f.p_obsdoor,tower:f.p_tower}[r]}
  one(id){const G=this.G,d=this.S.dev,A=G.L.A,a=d[id],b=A[id];if(!a||!b)return;if(id=='theatre'){for(let i=0;i<4;i++)for(let j=0;j<5;j++)if(a[i][j]!=b[i][j])return G.act(id,[i,j],b[i][j]);return}const i=a.findIndex((v,k)=>v!==b[k]);if(i<0)return;
    if(id=='stock'||id=='shelf'||id=='cards'){const j=a.indexOf(b[i]);if(j<0)return G.ui.say('还缺东西。得先找到补齐。');return G.act(id,i,j)}
    if(id=='armor'){for(let n=0;n<4&&d.armor[i]!=b[i];n++)G.act(id,i);return}
    if(id=='gears'){if(b[i]==0&&!G.L.got('gearA')||b[i]==3&&!G.L.got('gearB'))return G.ui.say('得先找到缺的齿轮。');return G.act(id,i,b[i])}
    if(id=='orrery'){d.orrery[i]=(b[i]+7)%8;return G.act(id,i)}if(id=='labels'){d.labels[i]=(b[i]+5)%6;return G.act(id,i,1)}d[id][i]=(b[i]+7)%8;return G.act(id,i,1)}
  right(id){const p=Object.keys(DEVS).find(k=>DEVS[k]==id),S=this.S;if(!p||S.f[p])return null;if(S.lv===2)return null;const a=S.dev[id].flat(),b=this.G.L.A[id].flat();return[a.filter((v,i)=>v===b[i]).length,a.length]}
  can(p){return p in DEVS||['p_clock','p_melt','p_mirror'].includes(p)}
  solve(p){const G=this.G,S=this.S,d=S.dev,A=G.L.A,cp=v=>JSON.parse(JSON.stringify(v)),sw=(a)=>{[a[0],a[1]]=[a[1],a[0]];return a};
    switch(p){
    case'p_armor':d.armor=cp(A.armor);d.armor[1]=(A.armor[1]+2)%3;return G.act('armor',1);
    case'p_clock':d.clock=A.clock;return G.act('clockset');
    case'p_shelf':d.shelf=sw(cp(A.shelf));return G.act('shelf',0,1);
    case'p_drum':d.drum=cp(A.drum);d.drum[0]=(A.drum[0]+7)%8;return G.act('drum',0,1);
    case'p_melt':{const m=A.melt;d.pot={ing:cp(m[0]),heat:m[1],stir:m[2].slice(0,2)};return G.act('pot','stir',m[2][2])}
    case'p_mirror':d.mirror=cp(A.mirror);d.mirror[5]=(A.mirror[5]+3)%4;return G.act('mirror',5);
    case'p_star':if(S.items.mask!==2)S.items.mask=2;S.f.hasmask=true;d.plani=A.plani;d.tele=cp(A.tele);d.star=cp(A.star);d.star[0]=(A.star[0]+7)%8;return G.act('star',0,1);
    case'p_theatre':d.theatre=cp(A.theatre);d.theatre[0][0]=0;return G.act('theatre',[0,0],A.theatre[0][0]);
    case'p_gears':S.items.gearA=S.items.gearA||1;S.items.gearB=S.items.gearB||1;d.gears=cp(A.gears);d.gears[0]=-1;return G.act('gears',0,A.gears[0])}}
}
