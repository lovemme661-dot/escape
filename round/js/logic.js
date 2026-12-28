// 놀이 규칙. 화면과 떨어져 있어 node 에서도 시험할 수 있다.
const eq=(a,b)=>a.length==b.length&&a.every((v,i)=>v===b[i]);
export const WATT=[['전등',800],['전화',300],['열쇠함',1200]];
export const ORG=['organ_heart','organ_lung','organ_liver','organ_stomach','organ_kidney'];
export function fresh(){return{v:1,room:'lobby',f:{},items:{},clues:[],docs:[],pins:[],seen:{},hints:{},memo:'',t:0,ends:{},
  dev:{fuse:[0,0,0],dials:[0,0,0,0],plates:[0,0,0,0,0,0],call:[],film:[1,3,2],cab:[0,0,0,0],light:1,safe:{n:0,d:0,seq:[]},sig:[0,0,0,0,0,0,0],rep:[0,0,0],ev:[null,null,null]}}}
// v1 저장을 이어 할 때: 없어진 물건과 글을 덜고, 금고를 연 사람에게는 열쇠를 준다
export function carry(S,B){for(const k in S.items)if(!B.items[k])delete S.items[k];for(const k of['docs','pins'])S[k]=(S[k]||[]).filter(d=>B.docs[d]);S.clues=(S.clues||[]).filter(c=>B.clues[c]);delete S.f.p_torso;if(S.f.p_safe&&!S.items.basekey)S.items.basekey=1;return S}
export class Logic{
  constructor(A,clues,S){this.A=A;this.C=clues;this.S=S||fresh()}
  has(i){return this.S.items[i]===1} got(i){return !!this.S.items[i]} f(k){return !!this.S.f[k]}
  is(k){const S=this.S;if(!k)return true;if(k.startsWith('h_'))return S.docs.includes(k.slice(2));if(k=='dark')return !S.dev.light;if(k=='uv')return !!S.f.uvin&&!S.dev.light;if(k in S.f)return !!S.f[k];return this.got(k)}
  visible(r,id){const f=k=>this.f(k),g=k=>this.got(k);const v={
    lobby:{fuse5:()=>f('drawer')&&!g('fuse5'),fuse15:()=>!g('fuse15')},
    ward:{callrec:()=>f('p_charts'),labkey:()=>f('p_call')&&!g('labkey'),seora1:()=>f('p_call')},
    lab:{uvtube:()=>f('p_cab')&&!g('uvtube'),certs:()=>f('p_cab')},
    base:{hrcard:()=>f('p_valve'),codebook:()=>f('p_valve')}}[r]?.[id];return v?v():true}
  clue(id,ev){for(const k of [].concat(id||[]))if(!this.S.clues.includes(k)&&this.C[k]){this.S.clues.push(k);ev.push({clue:k})}}
  solve(id,msg,ev){if(this.S.f[id])return;this.S.f[id]=true;ev.push({solved:id,msg})}
  take(id,ev,q){if(this.got(id))return;this.S.items[id]=1;ev.push({item:id,snd:'pick',q})}
  read(doc,clue){const ev=[];if(!this.S.docs.includes(doc))this.S.docs.push(doc);ev.push({doc});this.clue(clue,ev);return ev}
  drop(i){this.S.items[i]=2}
  // 목소리: 아직 듣지 않은 전화
  call(){const f=this.S.f,h=k=>this.S.docs.includes(k),r=this.S.room;if(r=='ward'&&f.p_warddoor&&!h('call2'))return'call2';if(r=='lab'&&!h('call3'))return'call3';if(r=='lab'&&f.p_uv&&h('certs')&&!h('call4'))return'call4';if(f.p_safe&&h('ledger')&&!h('call5'))return'call5';return null}
  dev(id,p,v){const S=this.S,d=S.dev,A=this.A,f=S.f,ev=[];const say=(msg,snd)=>ev.push({msg,snd});
    switch(id){
    case'drawer':if(!f.drawer){f.drawer=true;say('서랍이 뻑뻑하게 열렸다. 안쪽에서 유리관 하나가 굴러 나온다.','drawer')}break;
    // 퓨즈: p 자리, v 암페어(0 빼기)
    case'fuse':{if(f.p_fuse)break;if(v&&!this.fuses().includes(v))break;const o=d.fuse.indexOf(v);if(v&&o>=0)d.fuse[o]=0;d.fuse[p]=v;ev.push({snd:'glass'});
      if(eq(d.fuse,A.fuse)){this.solve('p_fuse','스위치가 올라가고 형광등에 불이 들어왔다. 접수창구에서 전화벨이 울린다.',ev);this.drop('fuse5');this.drop('fuse15');ev.push({snd:'power'},{ring:1})}
      else if(d.fuse.every(Boolean))say('세 자리를 다 채웠지만 스위치가 도로 내려갔다. 와트를 100으로 나눈 수보다 큰 것 가운데 가장 작은 퓨즈여야 한다.','no');break}
    case'phone':if(!f.p_fuse){say('수화기를 들어도 아무 소리가 없다. 전기가 들어와야 한다.');break}ev.push(...this.read('call1','c_voice'));break;
    case'dials':if(f.p_keybox)break;d.dials[p]=(d.dials[p]+v+10)%10;ev.push({snd:'tick'});if(!f.p_fuse){say('다이얼은 돌아가지만 잠금 등이 꺼져 있다. 전기가 먼저다.');break}
      if(eq(d.dials,A.dials)){this.solve('p_keybox','짧은 버저가 울리고 열쇠함이 열렸다. 고리에 걸린 열쇠는 하나뿐이다.',ev);this.take('wardkey',ev)}break;
    case'warddoor':if(f.p_warddoor){ev.push({go:'ward'});break}if(this.has('wardkey')){this.drop('wardkey');this.solve('p_warddoor','열쇠가 두 번 돌고 병동 문이 열렸다.',ev)}else say('잠겨 있다. 문패에 3이라고 적혀 있다.','no');break;
    case'labdoor':if(f.p_labdoor){ev.push({go:'lab'});break}if(this.has('labkey')){this.drop('labkey');this.solve('p_labdoor','처치실 문이 열렸다. 약 냄새가 아직 남아 있다.',ev)}else say('잠겨 있다. 문패에 6이라고 적혀 있다.','no');break;
    case'basedoor':if(f.p_basedoor){ev.push({go:'base'});break}if(this.has('basekey')){this.drop('basekey');this.solve('p_basedoor','무거운 철문이 열렸다. 계단 아래에서 더운 공기가 올라온다.',ev)}else say('두꺼운 철문이다. 잠겨 있다. 문패에 0이라고 적혀 있다.','no');break;
    // 이름표: p 침대 자리(0~5), v 사람(1~6)
    case'plates':{if(f.p_charts)break;const o=d.plates.indexOf(v);if(v&&o>=0)d.plates[o]=d.plates[p];d.plates[p]=v;ev.push({snd:'wood'});
      if(eq(d.plates,A.plates)){this.solve('p_charts','이름표 여섯 장이 모두 제자리를 찾자 판 아래 서랍이 스르르 밀려 나왔다.',ev);ev.push({snd:'drawer'},{beat:'curtain'})}
      else if(d.plates.every(Boolean))say('판은 꿈쩍도 하지 않는다. 자리가 바뀐 사람이 있다.','no');break}
    case'call':{if(f.p_call)break;if(p=='clear'){d.call=[];ev.push({snd:'click'});break}if(d.call.includes(p))break;d.call.push(p);ev.push({snd:'bellpush'});
      if(eq(d.call,A.call)){this.solve('p_call','다섯 번째 불이 들어오자 린넨실에서 잠금쇠 풀리는 소리가 났다.',ev);ev.push({snd:'lock'})}
      else if(d.call.length>=A.call.length){d.call=[];say('불이 한꺼번에 꺼졌다. 부른 차례가 다르다.','no')}break}
    case'film':if(f.p_film)break;d.film[p]=(d.film[p]+1)%4;ev.push({snd:'film'});if(d.film.every(q=>!q)){this.solve('p_film','필름 세 장이 꼭 맞게 겹치자 숫자 네 개가 떠올랐다.',ev);this.clue('c_film',ev)}break;
    case'cab':if(f.p_cab)break;d.cab[p]=(d.cab[p]+v+10)%10;ev.push({snd:'tick'});if(eq(d.cab,A.cab)){this.solve('p_cab','자물쇠가 풀리고 약장의 유리문이 열렸다.',ev);ev.push({snd:'lock'})}break;
    case'light':d.light^=1;ev.push({snd:'switch'});if(!d.light)say(f.uvin?'형광등을 끄자 벽에서 푸른 글씨가 떠올랐다.':'형광등을 껐다. 창으로 들어오는 빛만 남았다.');this.uv(ev);break;
    case'uvlamp':if(f.uvin){say(d.light?'자외선등이 켜져 있지만 방이 밝아서 보이는 것이 없다. 형광등을 꺼 보자.':'보랏빛이 맞은편 벽을 비춘다.');break}if(this.has('uvtube')){this.drop('uvtube');f.uvin=true;say(d.light?'등을 끼우자 보랏빛이 켜졌다. 그런데 형광등이 너무 밝다.':'등을 끼우자 맞은편 벽에서 푸른 글씨가 떠올랐다.','glass');this.uv(ev)}else say('등을 끼우는 자리가 비어 있다. 맞은편 벽을 향해 서 있다.');break;
    case'uvwall':if(this.is('uv')){ev.push(...this.read('uvtext','c_uv'));this.solve('p_uv','',ev)}else say(f.uvin?'빛이 닿는 벽이다. 방이 밝아서 아무것도 보이지 않는다.':'타일이 유난히 깨끗하다. 누군가 이 벽만 닦았거나, 무언가를 적었거나.');break;
    // 금고: p 'turn' v 칸 수(+ 오른쪽), 'set' 정하기, 'clear'
    case'safe':{if(f.p_safe)break;const s=d.safe;if(p=='turn'){s.n=(s.n+v+400)%40;s.d=v>0?1:-1;ev.push({snd:'tick'});break}if(p=='clear'){s.seq=[];s.d=0;ev.push({snd:'click'});break}
      if(p=='set'){if(!s.d){say('다이얼을 먼저 돌리자.');break}s.seq.push([s.d,s.n]);s.d=0;ev.push({snd:'click'});if(s.seq.length==3){if(JSON.stringify(s.seq)==JSON.stringify(A.safe)){this.solve('p_safe','묵직한 소리와 함께 금고가 열렸다. 낡은 장부와 녹음테이프, 열쇠 하나가 들어 있다.',ev);ev.push({snd:'safe'});this.take('tape',ev,1);this.take('ledger',ev,1);this.take('basekey',ev,1);ev.push(...this.read('ledger',['c_ledger','c_false'].concat(this.S.docs.includes('call4')?'c_slip':[])),{beat:'shutter'})}else{s.seq=[];say('걸리는 느낌이 없다. 처음부터 다시 돌려야 한다.','no')}}}break}
    case'tape':if(f.p_tape){say('테이프는 끝까지 돌아갔다. 수첩에서 다시 읽을 수 있다.');break}if(!this.has('tape')){say('테이프가 없는 녹음기다. 전원 등은 켜져 있다.');break}this.drop('tape');this.solve('p_tape','지직거리는 소리 사이로 사람의 말이 또렷해졌다.',ev);ev.push({snd:'static'},...this.read('tapedoc','c_tape'));break;
    case'valve':if(f.p_valve){say('바늘 셋이 가만히 멈춰 있다. 보일러가 잘 돌고 있다.');break}this.solve('p_valve','밸브 네 개를 차례로 열자 관이 부르르 떨리고 보일러에 불이 붙었다. 사물함 문도 덜컥 열렸다.',ev);ev.push({snd:'valve'},{snd:'steam'});break;
    case'sig':if(f.p_signal)break;d.sig[p]^=1;ev.push({snd:'lever'});break;
    case'send':if(f.p_signal)break;if(!f.p_valve){say('등이 켜지지 않는다. 보일러가 돌아야 한다.','no');break}if(eq(d.sig,A.sig)){this.solve('p_signal','신호등 일곱 개가 차례로 켜졌다 꺼졌다. 어둠 저쪽에서 쇠창살이 천천히 올라간다.',ev);this.clue('c_signal',ev);ev.push({snd:'gate'})}else say('등이 켜졌다 꺼졌다. 굴 문은 그대로다. 그날 밤의 신호가 아니다.','no');break;
    case'rep':if(p=='ev')d.ev[v[0]]=v[1];else{const n=A.repn[p];d.rep[p]=(d.rep[p]+v+n)%n}ev.push({snd:'paper'});break;
    case'gate':if(!f.p_signal){say('쇠창살이 내려와 있다. 안쪽으로 굴이 길게 이어진다. 바다 냄새가 난다.');break}if(d.rep.some(q=>!q)||d.ev.some(q=>!q)){say('이대로 나가면 아무것도 밝혀지지 않는다. 책상 위의 보고서를 먼저 마저 쓰자.');break}if(v!='sure'){ev.push({confirm:'보고서와 장부를 들고 굴로 나갑니다. 이대로 나갈까요?',yes:'굴로 나간다',dev:'gate'});break}{const e=this.judge();S.ends[e.end]=1;f.p_accuse=true;if(e.end!='true')(S.g??={}).tried=JSON.stringify([d.rep,d.ev]);ev.push({end:e})}break;
    case'maindoor':if(!f.p_safe){say('철제 셔터가 바닥까지 내려와 있다. 안에서는 꿈쩍도 하지 않는다.');break}if(v!='sure'){ev.push({confirm:'셔터가 허리 높이까지 올라가 있다. 전화 속 목소리가 말한 대로, 장부를 들고 앞문으로 나갈까요?',yes:'앞문으로 나간다',dev:'maindoor'});break}S.ends.bad=1;ev.push({end:{end:'bad'}});break;
    }return ev}
  uv(ev){if(this.is('uv')&&!this.S.f.uvseen){this.S.f.uvseen=true;ev.push({snd:'hum'})}}
  // 지금 쓸 수 있는 퓨즈
  fuses(){return[10,30].concat(this.got('fuse5')?5:[],this.got('fuse15')?15:[]).sort((a,b)=>a-b)}
  judge(){const d=this.S.dev,A=this.A,q=d.rep.map((v,i)=>v==A.rep[i]),e=d.ev.map((c,i)=>A.ev[i].includes(c));return{end:!q[0]?'lost':q.every(Boolean)&&e.every(Boolean)?'true':'half',q,e}}
}
