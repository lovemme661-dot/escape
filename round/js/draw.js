// 캔버스 그림: 종이, 표시, 필름, 눈금
export const F='"GB",sans-serif',FT='"SM","GB",serif',FP='"NP","GB",cursive';
export function cv(w,h,f){const c=document.createElement('canvas');c.width=w;c.height=h;f(c.getContext('2d',{willReadFrequently:true}),w,h);return c}
let sd=7;const rnd=()=>(sd=(sd*16807)%2147483647)/2147483647;
function old(g,w,h,c1='#e4dcc4',c2='#bfb08c'){const q=g.createRadialGradient(w/2,h/2,w*.1,w/2,h/2,Math.hypot(w,h)*.6);q.addColorStop(0,c1);q.addColorStop(1,c2);g.fillStyle=q;g.fillRect(0,0,w,h);for(let i=0;i<200;i++){g.fillStyle=`rgba(80,60,30,${rnd()*.05})`;const r=rnd()*w*.03;g.beginPath();g.arc(rnd()*w,rnd()*h,r,0,7);g.fill()}}
export const paperBG=old;
export const COL={R:'#b5382e',B:'#3473b8',G:'#2f8557',Y:'#c9a02c'};
// 도형: 빨강 동그라미, 파랑 네모, 초록 마름모, 노랑 세모
export function sym(g,k,x,y,r){g.fillStyle=COL[k];g.beginPath();if(k=='R')g.arc(x,y,r,0,7);if(k=='B')g.rect(x-r*.86,y-r*.86,r*1.72,r*1.72);const P=k=='Y'?[[0,-r],[r*1.05,r*.8],[-r*1.05,r*.8]]:k=='G'?[[0,-r*1.12],[r*1.12,0],[0,r*1.12],[-r*1.12,0]]:[];P.forEach((p,i)=>g[i?'lineTo':'moveTo'](x+p[0],y+p[1]));g.closePath();g.fill()}
export function rr(g,x,y,w,h,r=10){g.beginPath();g.roundRect(x,y,w,h,r)}
export function text(g,t,x,y,s,o={}){g.font=`${o.b===0?'':'bold '}${s}px ${o.f||F}`;g.textAlign=o.a||'center';g.textBaseline='middle';g.fillStyle=o.c||'#17150f';const L=String(t).split('\n');L.forEach((l,i)=>{let k=s;if(o.w){const m=g.measureText(l).width;if(m>o.w){k=s*o.w/m;g.font=`${o.b===0?'':'bold '}${k}px ${o.f||F}`}}g.fillText(l,x,y+s*.04+(i-(L.length-1)/2)*s*1.25)})}
// 낡은 자국: 자리마다 씨앗을 고정해 다시 그려도 같은 모양
const seed=(...a)=>{let n=a.reduce((p,v)=>(p*131+Math.round(v))%2147483647,97)||1;return()=>(n=(n*16807)%2147483647)/2147483647};
const grad=(g,y0,y1,...c)=>{const q=g.createLinearGradient(0,y0,0,y1);c.forEach((v,i)=>q.addColorStop(i/(c.length-1),v));return q};
const dot=(g,x,y,r,c)=>{g.fillStyle=c;g.beginPath();g.arc(x,y,r,0,7);g.fill()};
// 일자 나사
export function screw(g,x,y,r,a=.7){dot(g,x,y+r*.18,r*1.12,'rgba(0,0,0,.35)');dot(g,x,y,r,grad(g,y-r,y+r,'#a7aba3','#4a4e4b'));g.save();g.translate(x,y);g.rotate(a);g.fillStyle='#1d1f1d';g.fillRect(-r*.86,-r*.17,r*1.72,r*.34);g.fillStyle='rgba(230,230,210,.35)';g.fillRect(-r*.8,r*.17,r*1.6,r*.09);g.restore()}
// 칠한 철판 바탕: 붓 자국, 모서리 녹
export function metal(g,w,h,c1='#59625f',c2='#3a413f'){const R=seed(w,h,7);g.fillStyle=grad(g,0,h,c1,c2);g.fillRect(0,0,w,h);for(let i=0;i<900;i++){g.fillStyle=`rgba(${R()<.5?'18,14,8':'216,207,180'},${R()*.045})`;g.fillRect(R()*w-w*.05,R()*h,w*(.03+R()*.16),1+R()*2)}
  for(const[cx,cy]of[[0,0],[1,0],[0,1],[1,1],[.5,1]])for(let i=0;i<70;i++){const d=R()*R()*w*.11,a=R()*6.3;dot(g,cx*w+Math.cos(a)*d,cy*h+Math.sin(a)*d,1+R()*R()*w*.008,`rgba(${R()<.6?'92,50,26':'50,30,18'},${.12+R()*.3})`)}
  const b=w*.008;g.strokeStyle='rgba(12,9,6,.5)';g.lineWidth=b*1.6;g.strokeRect(b,b,w-2*b,h-2*b);g.strokeStyle='rgba(230,222,196,.22)';g.lineWidth=b*.4;g.strokeRect(b*2.2,b*2.2,w-4.4*b,h-4.4*b);
  for(const[x,y]of[[0,0],[1,0],[0,1],[1,1]])screw(g,x?w-w*.032:w*.032,y?h-w*.032:w*.032,w*.012,R()*3)}
// 누런 법랑, 종이 명찰
export function plate(g,x,y,w,h,o={}){const R=seed(x,y,w,h),r=o.r??8;g.save();rr(g,x,y,w,h,r);g.fillStyle=grad(g,y,y+h,o.c1||'#ddd6c0',o.c2||'#c2b99b');g.fill();g.clip();for(let i=0;i<40;i++)dot(g,x+R()*w,y+R()*h,.6+R()*R()*5,`rgba(110,80,40,${.05+R()*.13})`);for(let i=0;i<5;i++){const e=R()<.5;dot(g,x+(e?R()*w:(R()<.5?0:w)),y+(e?(R()<.5?0:h):R()*h),2+R()*5,'rgba(50,34,20,.4)')}g.restore();
  rr(g,x,y,w,h,r);g.lineWidth=o.lw||3;g.strokeStyle=o.s||'#4a4334';g.stroke();rr(g,x+4,y+4,w-8,h-8,Math.max(2,r-3));g.lineWidth=1.5;g.strokeStyle='rgba(255,250,228,.35)';g.stroke()}
// 실물 누름쇠: 베이클라이트(bake), 법랑(enam), 쇠(steel), 놋쇠(brass)
const CAP={bake:{rim:['#4a362a','#120b07'],cap:['#3a281e','#2a1c14','#1a110c'],ink:'#d8cfb4'},enam:{rim:['#8d938f','#3f4442'],cap:['#d9d2bd','#cfc7ae','#b9b196'],ink:'#26221a'},steel:{rim:['#4a4f4d','#232624'],cap:['#a3a8a2','#8d938f','#6c7270'],ink:'#1c1a14'},brass:{rim:['#5e4a26','#2c2211'],cap:['#b59a5c','#a0834a','#7d6434'],ink:'#1f190c'}};
export function btn(g,x,y,w,h,t,s,o={}){const k=o.k||'bake',C=CAP[k],R=seed(x,y,w,h),r=o.r??Math.min(w,h)*.26,b=Math.max(5,Math.min(w,h)*.07);g.save();g.globalAlpha=o.off?.55:1;
  g.shadowColor='rgba(0,0,0,.55)';g.shadowBlur=b*1.6;g.shadowOffsetY=b*.8;rr(g,x,y,w,h,r);g.fillStyle=grad(g,y,y+h,...C.rim);g.fill();g.shadowColor='transparent';
  if(o.ring){rr(g,x,y,w,h,r);g.fillStyle=grad(g,y,y+h,'#a9aea7','#5f6562','#3c413f');g.fill()}
  const X=x+b,Y=y+b*.8,W=w-2*b,H=h-2*b,cr=Math.max(3,r-b*.6);rr(g,X-2,Y-2,W+4,H+4,cr+2);g.fillStyle='rgba(8,5,3,.65)';g.fill();rr(g,X,Y,W,H,cr);g.fillStyle=grad(g,Y,Y+H,...C.cap);g.fill();g.save();g.clip();
  for(let i=0;i<26;i++){const e=R(),px=X+R()*W,py=e<.5?Y+R()*5:Y+H-R()*5;dot(g,px,py,.8+R()*2.6,k=='enam'?`rgba(48,34,22,${.25+R()*.4})`:`rgba(216,207,180,${.06+R()*.16})`)}
  g.fillStyle=grad(g,Y+H*.62,Y+H,'rgba(0,0,0,0)','rgba(0,0,0,.32)');g.fillRect(X,Y+H*.62,W,H*.38);g.restore();
  g.beginPath();g.moveTo(X+cr,Y+3);g.lineTo(X+W-cr,Y+3);g.lineWidth=2.5;g.strokeStyle=k=='bake'?'rgba(216,200,170,.34)':'rgba(255,250,232,.55)';g.stroke();
  if(k=='steel'){text(g,t,x+w/2,y+h/2+2,s,{w:W*.9,c:'rgba(232,232,214,.55)'});text(g,t,x+w/2,y+h/2,s,{w:W*.9,c:o.ink||C.ink})}else text(g,t,x+w/2,y+h/2,s,{w:W*.9,c:o.ink||C.ink});g.restore()}
// 쇠판에 새긴 홈과 ▲▼ (숫자 바퀴 위아래). lite: 어두운 판 위
export function notch(g,x,y,w,h,up,lite){rr(g,x,y,w,h,12);g.fillStyle=grad(g,y,y+h,'rgba(14,11,6,.24)','rgba(14,11,6,.06)');g.fill();g.beginPath();g.moveTo(x+10,y+1.5);g.lineTo(x+w-10,y+1.5);g.lineWidth=3;g.strokeStyle='rgba(16,12,6,.5)';g.stroke();g.beginPath();g.moveTo(x+10,y+h);g.lineTo(x+w-10,y+h);g.strokeStyle='rgba(235,228,204,.38)';g.stroke();
  const cx=x+w/2,cy=y+h/2,a=h*.29,d=up?1:-1,tri=(o,c)=>{g.beginPath();g.moveTo(cx,cy-a*d+o);g.lineTo(cx+a*1.25,cy+a*.8*d+o);g.lineTo(cx-a*1.25,cy+a*.8*d+o);g.closePath();g.fillStyle=c;g.fill()};if(lite){tri(-3,'rgba(10,7,3,.8)');tri(0,'#c4b58c')}else{tri(3,'rgba(240,234,212,.6)');tri(0,'#2a251a')}}
// 장면 속 종이: 글을 줄여 그린다
export function paperTex(d){const st=d.st,W=512,H=st=='news'?700:680;return cv(W,H,g=>{
  if(st=='photo'){g.fillStyle='#e9e6dc';g.fillRect(0,0,W,H);g.drawImage(gaugePic(),30,40,W-60,(W-60)*.62);text(g,'8   4   6',W/2,H-90,60,{f:FP,b:0,c:'#333'});return}
  if(st=='burnt'){old(g,W,H,'#cbb88f','#6d5432');g.globalCompositeOperation='destination-out';g.beginPath();g.moveTo(0,H);for(let i=0;i<=20;i++)g.lineTo(W*i/20,H*(.80+.10*rnd()-(i<9?.12:0)));g.lineTo(W,H);g.fill();g.globalCompositeOperation='source-atop';g.strokeStyle='#120a04cc';g.lineWidth=40;g.stroke();g.globalCompositeOperation='source-over'}else st=='news'?old(g,W,H,'#d6d1c2','#aaa38f'):st=='letter'?old(g,W,H,'#ece6d6','#cfc4a8'):old(g,W,H);
  const hand=st=='letter'||st=='memo'||st=='burnt',ft=hand?FP:st=='type'?'"TY",monospace':F;text(g,d.t,W/2,62,hand?50:38,{f:ft,b:hand?0:1,w:W-60,c:'#231d13'});g.strokeStyle='#5a4c33';g.lineWidth=2;g.beginPath();g.moveTo(40,98);g.lineTo(W-40,98);g.stroke();let y=130;
  if(d.tbl){const n=d.tbl[0].length,cw=(W-70)/n,hh=36;for(const r of d.tbl){r.forEach((c,i)=>{g.strokeRect(35+i*cw,y,cw,hh);text(g,c,35+(i+.5)*cw,y+hh/2,21,{w:cw-8,b:0})});y+=hh}y+=20}
  if(d.pic=='anat'){g.drawImage(anatPic(),W/2-150,y,300,390);y+=400}
  g.font=`${hand?31:23}px ${ft}`;g.fillStyle='#2a2419';g.textAlign='left';g.textBaseline='top';const lh=hand?36:33;for(const p of d.x.split('\n')){let l='';for(const ch of p){if(g.measureText(l+ch).width>W-84){g.fillText(l,42,y);y+=lh;l=''}l+=ch}g.fillText(l,42,y);y+=lh;if(y>H-46)break}})}
// 인체 해부도: 옛 의학 괘도. 얼굴 없는 몸통
export function anatPic(){return cv(600,780,(g,w,h)=>{old(g,w,h,'#e4dabd','#b7a57c');const R=seed(600,780),ink='#4a3c29';g.lineCap=g.lineJoin='round';
  for(let i=0;i<1400;i++){g.fillStyle=`rgba(96,74,44,${R()*.09})`;g.fillRect(R()*w,R()*h,1+R()*14,1)}
  g.strokeStyle='rgba(74,60,41,.45)';g.lineWidth=1.5;g.strokeRect(16,26,w-32,h-52);for(const y of[0,h-18]){g.fillStyle=grad(g,y,y+18,'#7a5c38','#3d2c1a');g.fillRect(0,y,w,18)}
  const P=(d,fill,lw=2,st=ink)=>{const p=new Path2D(d);if(fill){g.fillStyle=fill;g.fill(p)}g.lineWidth=lw;g.strokeStyle=st;g.stroke(p);return p};
  // 몸 윤곽: 목, 어깨, 팔 윗부분, 허리, 골반
  P('M272 52 C272 82 270 100 262 112 C236 128 196 132 170 146 C142 160 132 196 128 240 L112 372 L102 468 M168 262 C168 300 180 340 190 380 C196 410 192 440 182 478 C170 522 168 560 180 604 M328 52 C328 82 330 100 338 112 C364 128 404 132 430 146 C458 160 468 196 472 240 L488 372 L498 468 M432 262 C432 300 420 340 410 380 C404 410 408 440 418 478 C430 522 432 560 420 604','',2.4);
  P('M136 470 L150 366 L168 262 M464 470 L450 366 L432 262','',1.8);P('M262 556 C280 584 292 592 300 606 C308 592 320 584 338 556','',1.6);
  // 옅은 갈비뼈와 빗장뼈
  const faint='rgba(74,60,41,.28)';P('M296 138 C260 130 220 146 196 152 M304 138 C340 130 380 146 404 152 M300 140 L300 318','',1.4,faint);for(let i=0;i<6;i++){const y=170+i*27;P(`M296 ${y} C250 ${y-20} 200 ${y-4} 184 ${y+34} M304 ${y} C350 ${y-20} 400 ${y-4} 416 ${y+34}`,'',1.2,faint)}
  const O=(d,c)=>{const p=P(d,c,2);g.save();g.clip(p);g.strokeStyle='rgba(60,40,24,.22)';g.lineWidth=1;for(let i=-w;i<w;i+=7){g.beginPath();g.moveTo(i,100);g.lineTo(i+260,600);g.stroke()}const q=g.createRadialGradient(270,300,20,300,330,240);q.addColorStop(0,'rgba(240,230,200,.28)');q.addColorStop(1,'rgba(240,230,200,0)');g.fillStyle=q;g.fillRect(0,0,w,h);g.restore();g.lineWidth=2;g.strokeStyle=ink;g.stroke(p)};
  // 콩팥(등 쪽)
  O('M238 420 C262 418 272 444 264 470 C258 492 232 496 224 478 C218 466 236 462 236 452 C236 444 218 442 224 430 C228 422 232 420 238 420 Z','#8e5a47');O('M362 408 C338 406 328 432 336 458 C342 480 368 484 376 466 C382 454 364 450 364 440 C364 432 382 430 376 418 C372 410 368 408 362 408 Z','#8e5a47');P('M262 468 C282 490 294 520 296 552 M338 456 C320 482 306 520 304 552 M282 552 C282 578 318 578 318 552 C310 540 290 540 282 552','',1.4,faint);
  // 폐
  O('M286 158 C262 150 224 186 208 236 C196 274 192 312 200 336 C222 318 256 314 288 322 C292 280 292 200 286 158 Z','#b9877a');O('M314 158 C338 150 376 186 392 236 C404 274 408 312 400 336 C382 322 362 318 346 322 C344 300 326 292 316 268 C310 236 310 188 314 158 Z','#b9877a');
  P('M300 110 L300 196 L272 228 M300 196 L328 228 M272 228 L246 246 M272 228 L262 268 M328 228 L354 246 M328 228 L340 262','',3);P('M204 270 C232 262 262 270 288 250 M206 300 C234 290 256 290 270 268 M394 276 C370 282 344 260 324 240','',1.2);
  // 가로막, 간, 위
  P('M190 344 C226 314 272 318 300 336 C328 318 374 314 410 344','',1.6);
  O('M192 350 C220 328 280 332 340 356 C344 362 336 370 322 372 C300 378 286 392 260 404 C232 418 196 420 190 402 C184 386 186 362 192 350 Z','#875040');P('M296 342 C292 362 296 376 304 382','',1.3);
  O('M316 338 C324 352 320 362 328 366 C346 342 390 346 394 380 C398 416 370 440 336 440 C312 440 296 428 286 422 L290 406 C308 414 326 412 338 402 C352 390 340 380 328 384 C312 384 310 360 306 340 Z','#c19a72');P('M344 370 C368 374 378 390 372 408','',1.2);
  // 심장
  O('M292 236 C306 226 318 232 322 242 C340 240 356 256 354 280 C352 304 340 320 334 336 C308 330 282 306 276 282 C272 262 280 244 292 236 Z','#94473c');P('M298 236 C292 212 300 200 316 204 C330 208 330 224 328 244 M286 244 L280 214','',3);P('M300 252 C314 276 320 304 334 334','',1.3);
  // 번호와 지시선
  for(const[n,x,y,X,Y]of[[1,338,276,548,212],[2,222,240,54,190],[3,222,382,54,366],[4,376,396,548,372],[5,236,462,54,494]]){g.strokeStyle=ink;g.lineWidth=1.4;g.beginPath();g.moveTo(x,y);g.lineTo(X+(X<300?22:-22),Y);g.stroke();dot(g,x,y,3.5,ink);dot(g,X,Y,23,'#e9e0c4');g.beginPath();g.arc(X,Y,23,0,7);g.stroke();text(g,n,X,Y,30,{c:'#2a2115',f:FT})}
  text(g,'1 심장  2 폐  3 간',300,664,36,{c:'#2a2115',f:FT});text(g,'4 위  5 콩팥',300,718,36,{c:'#2a2115',f:FT})})}
const UC={};export const url=k=>UC[k]??=(k=='anat'?anatPic():gaugePic()).toDataURL('image/jpeg',.85);
export function gaugeFace(g,x,y,r,v,name){g.save();g.translate(x,y);g.fillStyle='#22211e';g.beginPath();g.arc(0,0,r*1.1,0,7);g.fill();g.fillStyle='#ece6d2';g.beginPath();g.arc(0,0,r,0,7);g.fill();for(let i=0;i<=9;i++){const a=-2.25+i*.5;g.strokeStyle='#1b1a16';g.lineWidth=r*.04;g.beginPath();g.moveTo(Math.sin(a)*r*.93,-Math.cos(a)*r*.93);g.lineTo(Math.sin(a)*r*.78,-Math.cos(a)*r*.78);g.stroke();text(g,i,Math.sin(a)*r*.60,-Math.cos(a)*r*.60,r*.26)}if(name)text(g,name,0,r*.66,r*.36);if(v!=null){g.rotate(-2.25+v*.5);g.fillStyle='#a5281e';g.beginPath();g.moveTo(-r*.05,r*.18);g.lineTo(0,-r*.82);g.lineTo(r*.05,r*.18);g.fill();g.fillStyle='#22211e';g.beginPath();g.arc(0,0,r*.09,0,7);g.fill()}g.restore()}
export function gaugePic(){return cv(900,560,(g,w,h)=>{g.fillStyle='#4a4843';g.fillRect(0,0,w,h);for(let i=0;i<9;i++){g.fillStyle=i%2?'#3d3b37':'#524f49';g.fillRect(0,i*66,w,60)}g.fillStyle='#2a2926';g.fillRect(0,400,w,60);[['난방',8],['온수',4],['굴',6]].forEach(([n,v],i)=>gaugeFace(g,165+i*285,250,122,v,n));g.fillStyle='rgba(120,96,52,.22)';g.fillRect(0,0,w,h)})}
// 필름: 숫자 4172 의 획을 세 장에 나누어 둔다
const SEG={4:[[0,0,0,.5],[0,.5,1,.5],[1,0,1,1]],1:[[.5,0,.5,1],[.2,.2,.5,0]],7:[[0,0,1,0],[1,0,.35,1]],2:[[0,0,1,0],[1,0,1,.5],[1,.5,0,.5],[0,.5,0,1],[0,1,1,1]]};
const STROKE=(()=>{const L=[[],[],[]];let k=0;[4,1,7,2].forEach((n,i)=>SEG[n].forEach(([a,b,c,d])=>{const X=.185+i*.17,W=.115,Y=.37,H=.27;const p=[X+a*W,Y+b*H],q=[X+c*W,Y+d*H],m=[(p[0]+q[0])/2,(p[1]+q[1])/2];for(const s of[[p,m],[m,q]])L[k++*2%3|0].push(s)}));return L})();
export function film(g,x,y,s,r,i,o={}){g.save();g.translate(x+s/2,y+s/2);g.rotate(r*Math.PI/2);g.translate(-s/2,-s/2);
  if(!o.over){g.fillStyle='#0b1a22';g.globalAlpha=o.a??1;g.fillRect(0,0,s,s);g.globalAlpha=1}
  g.strokeStyle='#8fb4bd';g.globalAlpha=.16;g.lineCap='round';for(let q=0;q<6;q++)for(const k of[-1,1]){g.lineWidth=s*.022;g.beginPath();g.moveTo(s*(.5+k*.05),s*(.17+q*.115));g.quadraticCurveTo(s*(.5+k*.38),s*(.12+q*.12),s*(.5+k*.40),s*(.27+q*.115));g.stroke()}g.lineWidth=s*.05;g.beginPath();g.moveTo(s*.5,s*.08);g.lineTo(s*.5,s*.92);g.stroke();g.globalAlpha=1;
  g.strokeStyle='#e8ece4';g.shadowColor='#9fb9b8';g.shadowBlur=s*.012;g.lineWidth=s*.019;for(const[a,b]of STROKE[i]){g.beginPath();g.moveTo(a[0]*s,a[1]*s);g.lineTo(b[0]*s,b[1]*s);g.stroke()}g.shadowBlur=0;
  text(g,'R',s*(.075+i*.075),s*.085,s*.095,{c:['#c9ac72','#88a9ae','#bd8275'][i]});g.strokeStyle='#5d7e88';g.lineWidth=s*.006;g.strokeRect(0,0,s,s);g.restore()}
export const hits=(L,u,v,W,H)=>{const x=u*W,y=(1-v)*H;let b=null,bd=1e9;for(const h of L){const[X,Y,w,q]=h;if(x>=X-6&&x<=X+w+6&&y>=Y-6&&y<=Y+q+6){const d=Math.hypot(x-X-w/2,y-Y-q/2);if(d<bd){bd=d;b=h}}}return b};
