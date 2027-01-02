export const MIR={W:7,H:5,m:[[4,2],[4,0],[1,2],[3,3],[1,3],[3,2]],blk:[[1,4],[5,2],[5,4]],tgt:[2,0],src:[-1,2]};
export function traceBeam(st){
  let [x,y]=MIR.src,dx=1,dy=0;const path=[[x,y]],seen=new Set();
  for(;;){
    x+=dx;y+=dy;path.push([x,y]);
    if(x<0||y<0||x>=MIR.W||y>=MIR.H||MIR.blk.some(b=>b[0]==x&&b[1]==y))return{ok:false,path};
    if(x==MIR.tgt[0]&&y==MIR.tgt[1])return{ok:true,path};
    const i=MIR.m.findIndex(b=>b[0]==x&&b[1]==y);
    if(i>=0){const s=st[i];
      if(s==0)[dx,dy]=[-dy,-dx];else if(s==2)[dx,dy]=[dy,dx];
      else return{ok:false,path}}
    const k=[x,y,dx,dy].join();if(seen.has(k))return{ok:false,path};seen.add(k);
  }
}
export const PIPE={W:5,H:3,k:'LILTLLTILLILLIL'.split(''),in:[0,1],out:[4,1]};
const ends={I:[1,3],L:[1,2],T:[1,2,3]};
export function flow(rot){
  const c=i=>ends[PIPE.k[i]].map(d=>(d+rot[i])%4),on=new Set(),q=[];
  const s=PIPE.in[1]*PIPE.W+PIPE.in[0];
  if(c(s).includes(3)){on.add(s);q.push(s)}
  const D=[[0,-1],[1,0],[0,1],[-1,0]];
  while(q.length){const i=q.pop(),x=i%PIPE.W,y=i/PIPE.W|0;
    for(const d of c(i)){const X=x+D[d][0],Y=y+D[d][1];if(X<0||Y<0||X>=PIPE.W||Y>=PIPE.H)continue;
      const j=Y*PIPE.W+X;if(!on.has(j)&&c(j).includes((d+2)%4)){on.add(j);q.push(j)}}}
  const o=PIPE.out[1]*PIPE.W+PIPE.out[0];
  return{on,ok:on.has(o)&&c(o).includes(1)};
}
const eq=(a,b)=>a.length==b.length&&a.every((v,i)=>v===b[i]);
export function pipeWay(rot){const D=[[0,-1],[1,0],[0,1],[-1,0]],{W,H,k}=PIPE;const go=(x,y,from,r,used)=>{if(x<0||y<0||x>=W||y>=H)return null;const i=y*W+x;if(used.has(i))return null;for(let q=0;q<4;q++){const o=ends[k[i]].map(e=>(e+q)%4);if(!o.includes(from))continue;const n=[...r];n[i]=q;if(x==PIPE.out[0]&&y==PIPE.out[1]&&o.includes(1)&&flow(n).ok)return n;for(const e of o){if(e==from)continue;const z=go(x+D[e][0],y+D[e][1],(e+2)%4,n,new Set([...used,i]));if(z)return z}}return null};return go(PIPE.in[0],PIPE.in[1],3,[...rot],new Set())}
export function fresh(){return{v:1,room:'hall',f:{},items:{},clues:[],docs:[],seen:{},hints:{},memo:'',t:0,ends:{},
  dev:{stock:[3,4,0,2,1],armor:[0,1,0,0],clock:140,shelf:[4,-1,2,0,6,-2,5],drum:[0,0,0,0],cards:[1,2,3,0,0],
  pipes:[0,1,0,1,2,0,1,3,1,1,2,0,3,1,0],lamps:[1,1,1],labels:[-1,-1,-1,-1],pot:{ing:[],heat:2,stir:[]},
  orrery:[0,2,4,6,1],mirror:[1,1,3,3,1,3],plani:9,tele:[0,2],star:[0,0,0],
  theatre:[[0,0,0,0,0],[0,0,0,0,0],[0,0,0,0,0],[0,0,0,0,0]],gears:[-1,-1,-1,-1,-1],map:1,accuse:[0,0,0,0],ev:[null,null,null]}}}
const FAIL=['锅里冒出一股紫烟，打了个哈欠就散了。','泡沫鼓成一只猫的模样，“喵”地一声破了。','药水自己爬出锅，钻进下水道走了。','闻着甜甜的。尝起来是袜子味。','锅打了个喷嚏，东西全喷了出去。','药水睡着了，还打起了呼噜。','颜色看着像那么回事，它却唱起歌来。跑调了。','雪花倒着往上飘。好看，但是没用。'];
export class Logic{
  constructor(A,clues,S){this.A=A;this.C=clues;this.S=S||this.short(fresh())}
  short(S){const A=this.A,d=S.dev,f=S.f;f.p_cards=f.p_pipes=f.p_labels=f.p_orrery=true;d.cards=[...A.cards];d.labels=[...A.labels];d.orrery=[...A.orrery];d.pipes=pipeWay(d.pipes);d.shelf=[4,3,2,0,6,1,5];d.theatre=A.theatre.map((r,i)=>i==2?r.map(()=>0):[...r]);
    for(const k of['volA','volB','cardA','cardB','plate1','plate2','meteor'])S.items[k]=2;return S}
  has(i){return this.S.items[i]===1&&!(i=='tongue'&&(this.S.room=='tower')!=!!this.S.f.tongue2)} got(i){return !!this.S.items[i]} f(k){return !!this.S.f[k]}
  is(k){const S=this.S,d=S.dev;
    if(!k)return true;
    if(k[0]=='h'&&k[1]=='_')return S.docs.includes(k.slice(2));
    if(k=='dark')return d.lamps.every(v=>!v);
    if(k in S.f)return S.f[k];return this.got(k)}
  visible(r,id){if({hall:'stockcard',library:'stampnote',herb:'chart',obs:'planets'}[r]==id)return false;const f=k=>this.f(k),g=k=>this.got(k);
    const v={hall:{windkey:()=>f('drawer')&&!g('windkey'),sun:()=>f('p_stock')&&!g('sun'),moon:()=>f('p_armor')&&!g('moon'),libkey:()=>f('p_clock')&&!g('libkey'),stockcard:()=>true},
     library:{herbkey:()=>f('p_cards')&&!g('herbkey'),stamplog:()=>f('p_cards'),cardA:()=>!g('cardA'),cardB:()=>!g('cardB'),volA:()=>!g('volA'),volB:()=>!g('volB'),historyA:()=>f('p_shelf'),codecard:()=>f('p_shelf')&&!g('codecard'),knot:()=>f('p_drum'),leaf:()=>f('p_drum')&&!g('leaf'),plate1:()=>!g('plate1'),lift:()=>f('p_map'),weights:()=>f('p_map'),case3:()=>!f('p_map')},
     herb:{starkey:()=>f('melted')&&!g('starkey'),medicine:()=>f('melted')},
     obs:{mask:()=>f('p_mirror')&&!g('mask'),plate2:()=>f('p_mirror')&&!g('plate2'),bellkey:()=>f('p_theatre')&&!g('bellkey'),pole:()=>!g('pole'),meteor:()=>!g('meteor')},
     tower:{gearA:()=>!g('gearA'),gearB:()=>!g('gearB'),shaftnote:()=>f('p_gears'),historyB:()=>f('p_gears')}}[r]?.[id];
    return v?v():true}
  clue(id,ev){if(id&&!this.S.clues.includes(id)&&this.C[id]){this.S.clues.push(id);ev.push({clue:id})}}
  solve(id,msg,ev){if(this.S.f[id])return;this.S.f[id]=true;ev.push({solved:id,msg})}
  take(id,ev){if(this.got(id))return;this.S.items[id]=1;ev.push({item:id,snd:'pick'})}
  read(doc,clue){const ev=[];if(!this.S.docs.includes(doc))this.S.docs.push(doc);ev.push({doc});this.clue(clue,ev);
    if(doc=='card3')this.clue('cardherb',ev);if(doc=='historyB')this.take('solder',ev);return ev}
  drop(i){this.S.items[i]=2}
  todo(){const f=k=>this.f(k),h=k=>this.S.items[k]===1,w={tree:h('windkey')&&!f('p_tree'),libdoor:h('sun')&&h('moon')&&h('libkey')&&!f('p_libdoor'),herbdoor:h('leaf')&&h('herbkey')&&!f('p_herbdoor'),
    melt:f('p_herbdoor')&&!f('p_melt'),ice:h('melt')&&!f('melted'),obsdoor:h('starkey')&&!f('p_obsdoor'),mirror:f('p_obsdoor')&&!f('p_mirror'),star:(h('mask')||f('hasmask'))&&!f('p_star'),tower:f('p_star')&&h('bellkey')&&!f('p_tower'),
    high:f('p_tower')&&h('pole')&&!f('gottongue'),solder:h('solder')&&!f('soldered'),lift:f('p_map')&&!f('p_lift'),up:f('liftup')&&!f('tonguein')};return Object.keys(w).filter(k=>w[k])}
  dev(id,p,v){const S=this.S,d=S.dev,A=this.A,ev=[],f=S.f;const done=k=>f[k];
    const say=(msg,snd)=>ev.push({msg,snd});
    switch(id){
    case'drawer':if(!f.drawer){f.drawer=true;ev.push({snd:'drawer'})}break;
    case'tree':if(f.treelit){if(p=='heavy')return this.heavy();say('八音盒轻轻地转着。');break}
      if(p=='heavy')return this.heavy();
      if(this.has('windkey')){this.drop('windkey');f.treelit=f.toybox=true;f.p_stock=true;d.stock=[...A.stock];this.solve('p_tree','圣诞树亮了！听见乐声，玩具箱掀开了盖子。袜子飞到各自的挂钩上挂好，石头抽屉也打开了。',ev);ev.push({snd:'music'})}
      else say('蝴蝶形状的小孔空着。得找个东西来上发条。');break;
    case'stock':if(!f.toybox){say('只有挂钩。袜子一定收在什么地方。');break}if(done('p_stock'))break;
      this.swap(d.stock,p,v);ev.push({snd:'cloth'});if(eq(d.stock,A.stock))this.solve('p_stock','挂钩一齐往下一沉，架子下面的石头抽屉打开了。',ev);break;
    case'armor':if(done('p_armor'))break;d.armor[p]=p?(d.armor[p]+1)%(p<2?3:4):d.armor[0]==2?0:2;ev.push({snd:'metal'});
      if(eq(d.armor,A.armor))this.solve('p_armor','铠甲满意似的点了点头，胸甲打开了。',ev);break;
    case'clock':if(done('p_clock'))break;d.clock=(d.clock+v+144)%144;ev.push({snd:'tick'});
      break;
    case'clockset':if(done('p_clock'))break;if(d.clock==A.clock){this.solve('p_clock','大钟敲了一声，钟身上的小门开了。',ev);this.clue('lasttime',ev)}else say('钟摆像摇头似的晃了晃，又停住了。不是这个时刻。','no');break;
    case'libdoor':if(done('p_libdoor')){ev.push({go:'library'});break}
      if(['sun','moon','libkey'].every(i=>this.has(i))){['sun','moon','libkey'].forEach(i=>this.drop(i));this.solve('p_libdoor','太阳和月亮扣在一起，钥匙转动了。图书馆的门开了。',ev)}
      else{const m=[['sun','太阳'],['moon','月亮'],['libkey','钥匙']].filter(q=>!this.has(q[0])).map(q=>q[1]);say('门打不开。还缺：'+m.join('、')+'。','no')}break;
    case'herbdoor':if(done('p_herbdoor')){ev.push({go:'herb'});break}
      if(this.has('leaf')&&this.has('herbkey')){this.drop('leaf');this.drop('herbkey');this.solve('p_herbdoor','铜叶子染成了绿色，门开了。',ev)}
      else{const m=[['leaf','叶子徽记'],['herbkey','钥匙']].filter(q=>!this.has(q[0])).map(q=>q[1]);say('门打不开。还缺：'+m.join('、')+'。','no')}break;
    case'obsdoor':if(done('p_obsdoor')){ev.push({go:'obs'});break}
      if(this.has('starkey')){this.drop('starkey');this.solve('p_obsdoor','星形钥匙顺滑地转了过去。一股冷风从上面吹下来。',ev)}else say('这是个星形锁孔。还没有配得上的钥匙。','no');break;
    case'shelf':if(done('p_shelf'))break;
      for(const[k,s]of[['volA',-1],['volB',-2]])if(this.has(k)){const i=d.shelf.indexOf(s);d.shelf[i]=s==-1?3:1;this.drop(k);say(d.shelf.some(q=>q<0)?'插回了一本书。还空着一个位置。':'缺的书都插回去了。书架侧面有一行小字：“从日出之处，到月升之处。”','book')}
      if(p!=null&&v!=null&&p!=v){this.swap(d.shelf,p,v);ev.push({snd:'book'})}
      if(d.shelf.some(q=>q<0)){if(p==null)say(d.shelf.filter(q=>q<0).length==2?'缺了两本书。':'缺了一本书。')}
      else if(eq(d.shelf,A.shelf))this.solve('p_shelf','山脉连成一线，旁边的木板悄悄滑开了。',ev);else if(p!=null)say('山脉还有几处是断开的。');else if(!ev.length)say('书架侧面的小字：“从日出之处，到月升之处。”');break;
    case'drum':if(done('p_drum'))break;d.drum[p]=(d.drum[p]+v+8)%8;ev.push({snd:'tick'});
      if(eq(d.drum,A.drum))this.solve('p_drum','四个字咬合到位，装订匣打开了。',ev),this.drop('codecard');break;
    case'cards':if(done('p_cards')){say('卡片早就排好了，盒子一直开着。');break}
      for(const[k,s]of[['cardA',4],['cardB',5]])if(this.has(k)){d.cards[d.cards.indexOf(0)]=s;this.drop(k);say('把找到的卡片插进了盒子。','paper')}
      if(p!=null&&v!=null&&p!=v){this.swap(d.cards,p,v);ev.push({snd:'paper'})}
      if(d.cards.includes(0)){if(p==null)say(d.cards.filter(q=>!q).length>1?'有两个空槽。应该还有卡片。':'有一个空槽。应该还有一张卡片。')}
      else if(eq(d.cards,A.cards)){this.solve('p_cards','印章钟咔哒一动，盒底打开了，露出钥匙和一长条记录纸。',ev);this.clue('cardherb',ev)}else if(p!=null)say('印章钟纹丝不动。顺序还不对。');break;
    case'pipes':if(done('p_pipes'))break;d.pipes[p]=(d.pipes[p]+1)%4;ev.push({snd:'valve'});if(flow(d.pipes).ok)this.solve('p_pipes','蒸汽嗤地一声冲过去，锅底下的火燃起来了。',ev);break;
    case'lamps':{const on=d.lamps[p]^=1,n=d.lamps.filter(q=>q).length;ev.push({snd:'click'});say(on?'把灯重新点亮了。':n?`熄了一盏灯。还有${n==1?'一':'两'}盏亮着。`:'熄掉了最后一盏灯。黑暗里有什么开始发光。');break}
    case'moss':say(this.is('dark')?'三个弯弯的箭头。点的个数好像代表顺序。':'潮湿的墙上，青苔长成了某种形状。屋里太亮，看不清。');break;
    case'labels':if(done('p_labels')){say('瓶子早就贴好标签了。');break}d.labels[p]=d.labels[p]<0?(v<0?5:0):(d.labels[p]+v+6)%6;ev.push({snd:'paper'});
      if(eq(d.labels,A.labels))this.solve('p_labels','四张标签啪地贴到了瓶子上。现在这些材料可以用了。',ev);break;
    case'ice':if(f.melted){break}if(this.has('melt')){this.drop('melt');f.melted=true;ev.push({snd:'ice',msg:'冰无声无息地化开了。够得到蓝色的钥匙了。'})}else say('冰很厚。得想办法把它化开。','no');break;
    case'frost':say(this.is('dark')?'霜花在黑暗里张开花瓣，泛着淡淡的蓝光。':'花苞合得紧紧的。大概是屋里太亮了。');break;
    case'pot':{const P=d.pot;
      if(p=='heat'){P.heat=P.heat%3+1;ev.push({snd:'valve'});break}
      if(p=='clear'){P.ing=[];P.stir=[];ev.push({snd:'water',msg:'把锅倒空了。'});break}
      if(p=='add'){
        if(!f.p_pipes){say('锅是凉的。得先把蒸汽接通。','no');break}
        if(P.ing.length>=3){say('三样材料就够了。现在调好火，搅一搅。');break}
        if([0,3,6,7].includes(v)&&!f.p_labels){say('不知道是什么的材料可不能下锅。先弄清它的名字。','no');break}
        if(P.ing.includes(v)){say('这个已经放进去了。');break}
        if(typeof v=='string'&&!this.got(v)){break}
        P.ing.push(v);P.stir=[];ev.push({snd:'plop'});break}
      if(p=='stir'){if(P.ing.length<3){say('放够三样材料再搅吧。');break}
        P.stir.push(v);ev.push({snd:'stir'});if(P.stir.length<3)break;
        const m=r=>eq(P.ing,r[0])&&P.heat==r[1]&&eq(P.stir,r[2]);
        const n=(P.ing.reduce((a,b)=>a*7+(typeof b=='string'?b.length:b),1)+P.heat)%FAIL.length;
        if(m(A.melt)){if(this.got('melt'))say('又熬出了一份融冰药。已经够用了。');else{this.take('melt',ev);this.solve('p_melt','药水变成了春日阳光般的颜色。融冰药熬好了！',ev)}}
        else say(FAIL[n]+'锅空了。','fail');
        P.ing=[];P.stir=[]}break}
    case'orrery':if(done('p_orrery'))break;d.orrery[p]=(d.orrery[p]+1)%8;ev.push({snd:'metal'});if(eq(d.orrery,A.orrery))this.solve('p_orrery','齿轮咬合，圆屋顶缓缓分开，月光照了进来。',ev);break;
    case'mirror':if(!f.p_orrery){say('镜子是暗的。没有光可以反射。');break}if(done('p_mirror'))break;d.mirror[p]=(d.mirror[p]+1)%4;ev.push({snd:'glass'});
      if(traceBeam(d.mirror).ok)this.solve('p_mirror','月光射中了水晶眼，玻璃柜打开了。',ev);break;
    case'plani':if(this.has('mask')){this.drop('mask');f.hasmask=true;say('把盖子扣在了星盘上。','metal');break}if(!f.hasmask){say('没有盖子。这样看不出是哪个星座。');break}
      if(v)d.plani=(d.plani+v+24)%24;ev.push({snd:'tick'});break;
    case'tele':d.tele[p]=(d.tele[p]+v+8)%8;ev.push({snd:'tick'});break;
    case'star':if(done('p_tower')){if(this.has('tongue')&&!f.tongue2)say(A.M.stardoor);ev.push({go:'tower'});break}
      if(p==null||p=='key'){if(f.p_star&&this.has('bellkey')){this.drop('bellkey');{f.p_map=f.in_plate1=f.in_plate2=true;d.map=0;this.solve('p_tower','敲钟人的钥匙轻轻转动，通往钟楼的门开了。楼下的图书馆传来书架滚动的声音。',ev);this.clue('lift',ev)}}
        else if(this.has('bellkey'))say('钥匙是对的，可圆环还锁着。','no');else if(f.p_star)say('圆环解开了。还需要钥匙。','no');break}
      if(done('p_star'))break;d.star[p]=(d.star[p]+v+8)%8;ev.push({snd:'metal'});if(eq(d.star,A.star))this.solve('p_star','三个圆环排成一线，解开了。',ev);break;
    case'theatre':if(done('p_theatre'))break;d.theatre[p[0]][p[1]]=v;ev.push({snd:'wood'});
      if(d.theatre.every((r,i)=>eq(r,A.theatre[i]))){this.solve('p_theatre',A.M.theatre,ev);this.clue('theatre',ev)}break;
    case'gears':if(done('p_gears'))break;{
      if(v>=0&&((v==0&&!this.got('gearA'))||(v==3&&!this.got('gearB'))))break;
      const o=d.gears.indexOf(v);if(v>=0&&o>=0)d.gears[o]=d.gears[p];d.gears[p]=v;ev.push({snd:'metal'});
      if(eq(d.gears,A.gears))this.solve('p_gears','齿轮咬合，发条上紧了。升降机的上层闸门升了起来。',ev),this.drop('gearA'),this.drop('gearB');break}
    case'map':if(done('p_map')||this.got('plate1')){say('画框已经不用再动了。');break}{let put=false;for(const k of['plate1','plate2'])if(this.has(k)){this.drop(k);f['in_'+k]=put=true}
      if(put){ev.push({snd:'glass',msg:f.in_plate1&&f.in_plate2?'两块玻璃板叠着嵌好了。后面那块可以转动。':'嵌好了一块玻璃板。还剩一层槽。'});break}
      if(f.in_plate1&&f.in_plate2){d.map=(d.map+1)%4;ev.push({snd:'glass'})}else say(f.in_plate1||f.in_plate2?'里面嵌着一块玻璃板，还剩一层槽。得有另一块才行。':'这是嵌玻璃板用的画框，有两层槽。');break}
    case'case':if(done('p_map'))break;if(!(f.in_plate1&&f.in_plate2)){ev.push({plain:1});break}
      if(p==A.knob&&d.map==0){this.solve('p_map',A.M.map,ev);this.clue('lift',ev)}else if(p==A.knob)say('书架晃了一下。两张平面图的北方还没对齐。');else say('书架纹丝不动。不是这里。','no');break;
    case'lift':if(!f.p_map)break;if(this.has('tongue')){this.drop('tongue');f.liftup=true;f.tongue2=false;this.solve('p_lift',A.M.lift,ev);ev.push({snd:'gear'})}
      else say(f.liftup?'轿厢已经升到钟楼去了。':'配重早就调好了，只是还没有要运的东西。');break;
    case'liftup':if(!f.p_gears){say('铁闸门落着。因为钟的发条机关停了。','no');break}
      if(f.liftup&&!f.tongue2&&!f.tonguein){f.tongue2=true;S.items.tongue=1;ev.push({item:'tongue',snd:'metal'})}else say(f.tongue2?'轿厢是空的。':'一条很深的井道通向下面。轿厢停在图书馆那一头。');break;
    case'bell':{let did=false;this.clue('crack',ev);
      if(this.has('tongue')){this.drop('tongue');f.tonguein=did=true;ev.push({snd:'metal',msg:'把钟舌挂回了原位。大钟低低地吐了一口气。'})}
      if(this.has('solder')){this.drop('solder');f.soldered=did=true;ev.push({snd:'solder',msg:'把星焊料灌进裂纹。一道银线把裂缝封得严严实实。'})}
      {const m=ev.filter(e=>e.msg);if(m.length>1){m[0].msg+=m[1].msg;delete m[1].msg}}
      if(f.soldered&&!f.p_solder&&did){const m=ev.find(e=>e.msg),t=m.msg;delete m.msg;this.solve('p_solder',t,ev)}
      if(!did)ev.push({plain:1});break}
    case'accuse':if(p=='ev')d.ev[v[0]]=v[1];else d.accuse[p]=(d.accuse[p]+v+5)%5;ev.push({snd:'wood'});break;
    case'ring':if(!f.tonguein){say('大钟晃了晃，却没有声音。得有钟舌才行。','no');break}
      if(d.ev.some(e=>!e)){say('得先在《钟之书》里选好答案，放上三条证据。','no');break}
      if(v!='sure'){ev.push({confirm:f.soldered?'将按书上选定的答案敲响大钟。要拉绳吗？':'钟上还有裂纹。它撑得住十二下吗？即使这样也要拉绳吗？'});break}
      {const e=this.judge();S.ends[e.end]=1;if(e.end!='true')(S.g??={}).tried=JSON.stringify([d.accuse,d.ev,!!f.soldered]);f.p_accuse=true;ev.push({end:e})}break;
    }return ev}
  heavy(){const ev=[];this.clue('heavy',ev);if(this.got('tongue')||this.f('gottongue'))return ev.concat({msg:'空下来的树枝微微向上抬了抬。'});
    if(this.has('pole')){this.take('tongue',ev);this.S.f.gottongue=true;this.clue('tongue',ev);this.solve('p_tongue',this.A.M.tongue,ev);this.drop('pole')}
    else ev.push({plain:1});return ev}
  swap(a,i,j){[a[i],a[j]]=[a[j],a[i]]}
  judge(){const d=this.S.dev,A=this.A,q=d.accuse.map((v,i)=>v==A.accuse[i]);
    const e=[A.ev.who.includes(d.ev[0]),A.ev.why.includes(d.ev[1]),A.ev.how.includes(d.ev[2])],s=!!this.S.f.soldered;
    const all=q[0]&&q[1]&&q[2]&&e.every(Boolean)&&s;
    return{end:!q[0]?'bad':all?'true':'half',q,e,s}}
}
