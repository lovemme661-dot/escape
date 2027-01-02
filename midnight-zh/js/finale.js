import {T,D} from './things.js';import {PLAN} from './guide.js';import {KEY} from './site.js';
const $=s=>document.querySelector(s),el=h=>{const t=document.createElement('template');t.innerHTML=h.trim();return t.content.firstChild};
const NUM=['一','二','三','四','五','六','七','八','九','十','十一','十二'],W5=['winter','book','herb','star','bell'];
const SW=2.3,HIT=n=>Math.PI*(n+.5)/SW;
export const won=()=>{try{return JSON.parse(localStorage.getItem(KEY+'.won'))}catch(e){return null}};
const wait=ms=>new Promise(q=>setTimeout(q,ms));
export async function finale(G,e){
  const F=G.B.endings[e.end],S=G.L.S,X=G.X,ok=e.end=='true',run=G.fr=(G.fr||0)+1,on=()=>G.fr==run&&G.mode=='play';
  G.save();G.paused=true;G.unlock();G.unfocus(true);G.fin=true;G.frz=0;G.dawn=0;G.marks.g.visible=false;
  const p=new T.Vector3(-3.05,1.5,.1),m=new T.Matrix4().lookAt(p,new T.Vector3(2,2.35,-.05),new T.Vector3(0,1,0));
  G.fo={id:'end',d:{h:new T.Group()},p,q:new T.Quaternion().setFromRotationMatrix(m),f:innerWidth<innerHeight?80:62};$('#hud').style.visibility='hidden';
  const pics=ok?['night','dawn'].map(n=>{const i=new Image();i.src=`img/${n}.jpg`;return i}):[];
  if(ok)try{localStorage.setItem(KEY+'.won',JSON.stringify({t:Math.round(S.t),d:Date.now()}))}catch(q){}
  X.ring=true;X.ringT=0;X.sync();
  const root=el(`<div id="fin" class="${e.end}" role="dialog"><b class="cnt" aria-live="polite"></b><small class="sk" hidden>点一下跳过</small></div>`);document.body.append(root);
  const n=ok?12:e.end=='half'?5:1;let skip=false;root.onclick=()=>{if(!root.querySelector('.sk').hidden)skip=true};const c=root.querySelector('.cnt');
  for(let i=0;i<n&&!skip;i++){while(on()&&!skip&&X.ringT<HIT(i))await wait(16);if(!on())return root.remove();if(skip)break;G.snd('bell');if(ok){c.textContent=NUM[i];c.getAnimations?.().forEach(a=>a.cancel());c.animate?.([{opacity:0,transform:'scale(1.25)'},{opacity:1,transform:'scale(1)',offset:.2},{opacity:0,transform:'scale(1)'}],{duration:1300,easing:'ease-out',fill:'forwards'});G.tw.to(G.E,'gB',(i+1)/n,2.2)}else if(e.end=='half')G.tw.to(G.E,'gB',.3,.3);if(i==2)root.querySelector('.sk').hidden=false}
  root.onclick=null;c.remove();root.querySelector('.sk').remove();if(ok){G.dawn=1;G.tw.to(G.E,'gB',1,2.5)}
  await wait(skip?900:1500);if(!on())return root.remove();G.frz=1;
  const face={},L=F.c;await new Promise(done=>{let i=0;const box=el('<div class="talk"><div class="who"></div><p></p><div class="nv"><button class="q">上一页</button><span></span><button>下一页</button></div></div>');root.append(box);const[bk,nx]=box.querySelectorAll('button'),w=box.querySelector('.who'),t=box.querySelector('p');
    const show=()=>{const[k,x]=L[i];w.textContent='';w.hidden=!k;if(k){const q=G.B.people[k];w.append(face[k]||=D.portrait(W5.indexOf(k),q.n,q.r),el(`<b>${q.n}<small>${q.r}</small></b>`))}t.textContent=x;box.classList.toggle('say',!!k);box.querySelector('span').textContent=`${i+1} / ${L.length}`;bk.style.visibility=i?'':'hidden'};
    const go=d=>{const j=i+d;if(j<0)return;if(j>=L.length){box.remove();removeEventListener('keydown',key);return done()}i=j;G.snd('paper');show()};const key=q=>{if(q.key=='ArrowLeft')go(-1);else if(q.key=='ArrowRight'||q.key==' '){q.preventDefault();go(1)}};addEventListener('keydown',key);
    bk.onclick=q=>{q.stopPropagation();go(-1)};nx.onclick=q=>{q.stopPropagation();go(1)};root.onclick=()=>go(1);show()});root.onclick=null;
  if(!on())return root.remove();
  if(ok){await Promise.all(pics.map(i=>i.decode?.().catch(()=>{})));const v=el(`<div class="ba"><div class="a"></div><i></i><h2>你到来之前</h2><ul>${F.now.map(q=>`<li>${q}</li>`).join('')}</ul><input type="range" min="0" max="100" value="0" aria-label="对比前后"><button hidden>看看我做到的事</button></div>`);
    v.prepend(pics[0]);v.querySelector('.a').append(pics[1]);root.append(v);const r=v.querySelector('input'),h=v.querySelector('h2'),set=x=>{v.style.setProperty('--x',x+'%');h.textContent=x>50?'现在':'你到来之前'};
    await wait(1300);if(!on())return root.remove();G.snd('solved');let hold=false;r.oninput=()=>{hold=true;set(+r.value)};const t0=performance.now();await new Promise(q=>{const f=()=>{if(hold)return q();const k=Math.min(1,(performance.now()-t0)/2600),x=100*k*k*(3-2*k);set(x);r.value=x;k<1&&on()?requestAnimationFrame(f):q()};f()});
    v.classList.add('on');await wait(1500);const b=v.querySelector('button');b.hidden=false;await new Promise(q=>b.onclick=q);if(!on())return root.remove();v.classList.add('bg')}
  const d=el(`<div class="ly end ${e.end}" id="st" role="dialog"></div>`),mn=Math.round(S.t/60),hn=Object.values(S.hints).reduce((a,b)=>a+b,0);d.append(el(`<h2>${F.t}</h2>`),el(`<p class="sub">${F.s}</p>`));
  if(ok){const pz=PLAN.filter(q=>S.f[q[0]]).length;d.append(el('<b class="seal">真相<br>大白</b>'),el(`<ol class="did">${F.did.map(q=>`<li>${q}</li>`).join('')}</ol>`),el(`<div class="num"><span><b>${pz}</b>解开的谜题</span><span><b>${S.clues.length}</b>收集的线索</span><span><b>${mn>=60?Math.floor(mn/60)+'小时':''}${mn%60}分钟</b>所用时间</span><span><b>${hn}</b>看过的提示</span></div>`));setTimeout(()=>G.snd('wood'),650)}
  else if(e.end=='half'){const M=G.B.miss,w=[];['who','why','how','inv'].forEach((k,i)=>{if(!e.q[i])w.push(M[k])});e.e.forEach((q,i)=>{if(!q)w.push(M['e'+i])});if(!e.s)w.push(M.sol);d.append(el(`<div class="miss"><p>还没补上的地方</p><ul>${w.map(q=>`<li>${q}</li>`).join('')}</ul></div>`))}
  const r=el('<div class="bt"></div>'),b=el(`<button>${ok?F.more:'再想一想'}</button>`),q=el('<button class="q">回首页</button>');
  const off=()=>{d.remove();root.remove();$('#hud').style.visibility='';G.frz=0;G.unfocus();G.fin=false;X.ring=false;G.marks.g.visible=true;G.tw.to(X.bell,'rotation.x',0,2);if(!G.dawn)G.tw.to(G.E,'gB',0,1)};
  b.onclick=()=>{off();G.paused=false;G.tryLock()};q.onclick=()=>{off();G.save();G.title()};r.append(b,q);d.append(r);if(ok)root.append(d);else{document.body.append(d);root.remove()}}
