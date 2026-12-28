// 길잡이: 지금 할 일, 시간에 맞춘 도움, 대신 풀기
const J=w=>{w=w.replace(/[^가-힣]+$/,'');const c=w.charCodeAt(w.length-1)-44032;return c>=0&&c<11172&&c%28>0};
export const eul=w=>w+(J(w)?'을':'를');
// 문제마다 잡아 둔 시간(분)
export const PLAN=[['p_fuse',4],['p_keybox',4],['p_warddoor',1],['p_charts',5],['p_call',5],['p_labdoor',1],['p_film',3],['p_cab',1],['p_uv',3],['p_safe',8],['p_tape',2],['p_basedoor',1],['p_valve',1],['p_signal',7],['p_accuse',5]];
export const DEV={p_fuse:'fuse',p_keybox:'dials',p_charts:'plates',p_call:'call',p_film:'film',p_cab:'cab',p_safe:'safe',p_signal:'sig',p_accuse:'rep'};
export class Guide{
  constructor(G){this.G=G}
  get S(){return this.G.L.S}
  name(r,o){return this.G.B.objects[r]?.[o]?.[0]||''}
  // 문제 하나의 다음 걸음. null 이면 아직 할 수 없는 문제
  step(p){const L=this.G.L,S=this.S,f=S.f,d=S.dev,O=this.G.B.objects;if(p=='p_accuse'?S.ends.true:f[p])return null;
    const s=(room,ob,verb,text)=>({p,room,ob,label:this.name(room,ob)+' '+verb,text}),x=(room,ob,label,text)=>({p,room,ob,label,text});
    const get=(room,ob)=>L.got(ob)?null:s(room,ob,'집기',`${eul(this.name(room,ob))} 집어 가방에 넣으세요. 곧 써요.`);
    const read=(room,ob)=>{const k=O[room]?.[ob]?.[2]?.doc;return !L.visible(room,ob)||S.docs.includes(k)?null:s(room,ob,'읽기',`먼저 ${eul(this.name(room,ob))} 읽어 보세요. 이 문제의 실마리가 있어요.`)};
    const look=(room,ob,t)=>S.seen[room+'.'+ob]?null:s(room,ob,'살펴보기',t);
    switch(p){
    case'p_fuse':return read('lobby','fusenote')||(f.drawer?null:s('lobby','drawer','열기','남는 퓨즈는 서랍에 둔다고 적혀 있어요. 서랍을 열어 보세요.'))||get('lobby','fuse5')||get('lobby','fuse15')||s('lobby','fusebox','맞추기','퓨즈를 고르고 빈 자리를 누르면 끼워져요. 자리마다 알맞은 퓨즈를 끼우세요.');
    case'p_keybox':if(!f.p_fuse)return null;return (S.docs.includes('call1')?null:s('lobby','phone','받기','전화벨이 울려요. 받아 보세요.'))||look('lobby','lines','바닥에 색 선이 네 줄 있어요. 어디로 가는지 살펴보세요.')||s('lobby','keybox','맞추기','도형마다 선이 있어요. 선이 끝나는 문의 번호를 도형 밑에 맞추세요.');
    case'p_warddoor':return f.p_keybox?s('lobby','warddoor','열기','얻은 열쇠로 3번 문을 여세요. 누르기만 하면 돼요.'):null;
    case'p_charts':{if(!f.p_warddoor)return null;const q=read('ward','nursenote');if(q)return q;for(const o of['janggi','crutch','knit','book4','radio','plant']){const q=look('ward',o,'침대 여섯 곳의 머리맡을 살펴보세요. 누구의 물건인지 생각해 보세요.');if(q)return q}return s('ward','bedboard','맞추기','이름을 고르고 침대 번호를 누르세요. 여섯 사람을 모두 제자리에 걸면 돼요.')}
    case'p_call':return f.p_charts?read('ward','callrec')||s('ward','callbd','누르기','그날 밤 벨을 누른 차례대로 침대 번호를 누르세요. 틀린 시각을 먼저 고쳐야 해요.'):null;
    case'p_labdoor':return f.p_call?get('ward','labkey')||read('ward','seora1')||s('lobby','labdoor','열기','얻은 열쇠로 6번 문을 여세요. 누르기만 하면 돼요.'):null;
    case'p_film':return f.p_labdoor?read('lab','seora2')||s('lab','films','맞추기','필름을 누르면 한 바퀴의 반의반씩 돌아가요. 세 장을 바르게 겹치세요.'):null;
    case'p_cab':return f.p_film?s('lab','labcab','열기','필름에서 본 숫자 네 개를 맞추세요.'):null;
    case'p_uv':if(!f.p_cab)return null;return read('lab','certs')||get('lab','uvtube')||(f.uvin?null:x('lab','uvlamp','받침대에 등 끼우기','보랏빛 등을 받침대에 끼우세요. 누르기만 하면 돼요.'))||(d.light?s('lab','labswitch','끄기','방이 밝으면 보이지 않아요. 문 옆의 스위치를 누르세요.'):null)||s('lab','uvwall','보기','벽에 푸른 글씨가 나타났어요. 가까이 가서 읽어 보세요.');
    case'p_safe':return f.p_uv?s('lab','safe','돌리기','벽 글씨에 돌리는 방법이 있어요. 진단서와 호출 기록에서 거짓 시각 셋을 찾으세요.'):null;
    case'p_tape':return f.p_safe?s('lab','tape','듣기','금고에서 나온 테이프를 들어 보세요. 녹음기를 누르기만 하면 돼요.'):null;
    case'p_basedoor':return f.p_safe?s('lobby','basedoor','열기','금고에서 나온 열쇠로 0번 문을 여세요. 누르기만 하면 돼요.'):null;
    case'p_valve':return f.p_basedoor?s('base','valves','열기','보일러가 꺼져 있어요. 빨간 손잡이를 누르기만 하면 돼요.'):null;
    case'p_signal':return f.p_valve?read('base','hrcard')||read('base','codebook')||read('base','shiplog')||s('base','signal','맞추기','그날 밤의 마지막 신호를 다시 보내세요. 손잡이를 맞추고 보내기를 누르면 돼요.'):null;
    case'p_accuse':{if(!f.p_signal||!f.p_safe)return null;if(!f.p_tape)return null;if(S.g?.tried==JSON.stringify([d.rep,d.ev]))return s('base','report','고치기','지난번 답에 맞지 않는 곳이 있었어요. 수첩을 보고 답이나 증거를 바꿔 보세요.');if(d.rep.some(q=>!q)||d.ev.some(q=>!q))return s('base','report','쓰기','세 가지 물음에 답을 고르고 증거 셋을 붙이세요. 수첩에서 사람마다 단서를 볼 수 있어요.');return x('base','gate','굴로 나가기','보고서를 다 썼다면 굴 문으로 나가세요. 이야기의 끝이 나와요.')}
    }return null}
  todo(){const R=this.S.room,u=[],seen=new Set();for(const[p]of PLAN){const s=this.step(p);if(!s)continue;const q=s.room+s.ob;if(seen.has(q))continue;seen.add(q);u.push(s)}
    const first=u[0];if(first&&first.room!=R){const here=u.find(s=>s.room==R);if(here){u.splice(u.indexOf(here),1);u.unshift(here)}}return u}
  door(from,to){if(from==to)return null;if(from=='lobby')return{ward:'warddoor',lab:'labdoor',base:'basedoor'}[to];return'backdoor'}
  due(){let t=0;for(const[p,m]of PLAN)if(this.S.f[p])t+=m*60;return t}
  left(){return this.total-(this.S.t-(this.S.off||0))}
  spent(p){const S=this.S,m=PLAN.find(q=>q[0]==p)[1]*60,rest=this.total-this.due(),k=Math.max(.25,Math.min(1.1,(this.left()-300*rest/this.total)/Math.max(60,rest)));return(S.pt?.[p]||0)/(m*k)}
  right(id){const p=Object.keys(DEV).find(k=>DEV[k]==id),S=this.S,A=this.G.L.A;if(!p||S.f[p]&&id!='rep'||!['fuse','dials','plates','cab','rep','sig'].includes(id))return null;if(!(S.lv===0||S.lv!==2&&(S.hints[p]||0)>=2))return null;const a=S.dev[id],b=A[id];return[a.filter((v,i)=>v===b[i]).length,a.length]}
  can(p){return p in DEV&&p!='p_accuse'}
  get total(){return (this.G.opt.time||50)*60}
  // 대신 풀기: 마지막 한 손만 남겨 두고 맞춘 뒤 눌러 준다
  solve(p){const G=this.G,S=this.S,d=S.dev,A=G.L.A,cp=v=>JSON.parse(JSON.stringify(v));
    switch(p){
    case'p_fuse':for(const k of['fuse5','fuse15'])S.items[k]=S.items[k]||1;S.f.drawer=true;d.fuse=cp(A.fuse);d.fuse[2]=0;return G.act('fuse',2,15);
    case'p_keybox':d.dials=cp(A.dials);d.dials[0]=2;return G.act('dials',0,1);
    case'p_charts':d.plates=cp(A.plates);d.plates[5]=0;return G.act('plates',5,6);
    case'p_call':d.call=A.call.slice(0,4);return G.act('call',6);
    case'p_film':d.film=[0,0,3];return G.act('film',2);
    case'p_cab':d.cab=cp(A.cab);d.cab[3]=1;return G.act('cab',3,1);
    case'p_safe':d.safe={n:5,d:1,seq:cp(A.safe.slice(0,2))};return G.act('safe','set');
    case'p_tape':S.items.tape=1;return G.act('tape');
    case'p_valve':return G.act('valve');
    case'p_signal':d.sig=cp(A.sig);return G.act('send')}}
}
