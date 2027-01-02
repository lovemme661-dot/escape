import * as T from 'three';
const C=.16;
export class Nav{
  constructor(G){this.G=G;this.goal=null;const g=new T.RingGeometry(.17,.21,40);g.rotateX(-Math.PI/2);this.ring=new T.Mesh(g,new T.MeshBasicMaterial({color:0xffd27a,transparent:true,opacity:0,depthWrite:false}));this.ring.renderOrder=6;this.ring.visible=false;this.ring.raycast=()=>{}}
  flood(){const G=this.G,rk=G.R.name+G.X.col.map(c=>c.on()?1:0).join('');if(this.rk!=rk){this.rk=rk;this.ok_=new Map();this.ed_=new Map()}const key=rk+'|'+Math.round(G.pos.x/C)+','+Math.round(G.pos.z/C);if(this.key==key)return this.M;this.key=key;
    const M=new Map(),ok=(x,z)=>{const k=Math.round(x/C)*1000+Math.round(z/C);let v=this.ok_.get(k);if(v===undefined){const q=G.solve(x,z);this.ok_.set(k,v=Math.hypot(q[0]-x,q[1]-z)<.015)}return v},K=(i,j)=>i*1000+j;const o=G.pos,si=Math.round(o.x/C),sj=Math.round(o.z/C);const q=[];
    const add=(i,j,d,from,h)=>{const n={i,j,x:i*C,z:j*C,d,from,h};M.set(K(i,j),n);q.push(n)};
    for(let r=0;r<5&&!q.length;r++)for(let a=-r;a<=r&&!q.length;a++)for(let b=-r;b<=r;b++){const x=(si+a)*C,z=(sj+b)*C;if(ok(x,z)&&Math.abs(G.fh(x,z)-G.floor)<.3){add(si+a,sj+b,0,null,G.fh(x,z));break}}
    const D=[[1,0,1],[-1,0,1],[0,1,1],[0,-1,1],[1,1,1.41],[1,-1,1.41],[-1,1,1.41],[-1,-1,1.41]],bad=new Set();
    for(let k=0;k<q.length;k++){const n=q[k];for(const[a,b,w]of D){const i=n.i+a,j=n.j+b,key=K(i,j),m=M.get(key);if(m){if(n.d+w*C<m.d-1e-6&&this.edge(n,m.x,m.z,m.h)){m.d=n.d+w*C;m.from=n;q.push(m)}continue}if(bad.has(key))continue;const x=i*C,z=j*C;if(!ok(x,z)){bad.add(key);continue}const h=G.fh(x,z);if(!this.edge(n,x,z,h))continue;add(i,j,n.d+w*C,n,h)}if(q.length>60000)break}
    return this.M=M}
  edge(n,x,z,h){if(Math.abs(h-n.h)>.2)return false;const mx=(n.x+x)/2,mz=(n.z+z)/2,k=Math.round(mx/C*2)*1000+Math.round(mz/C*2);let v=this.ed_.get(k);if(v===undefined){const q=this.G.solve(mx,mz);this.ed_.set(k,v=Math.hypot(q[0]-mx,q[1]-mz)<.03)}return v}
  clear(a,b){const G=this.G,d=Math.hypot(b.x-a.x,b.z-a.z),n=Math.ceil(d/.07);let h=G.fh(a.x,a.z);for(let i=1;i<=n;i++){const x=a.x+(b.x-a.x)*i/n,z=a.z+(b.z-a.z)*i/n,q=G.solve(x,z);if(Math.hypot(q[0]-x,q[1]-z)>.02)return false;const k=G.fh(x,z);if(Math.abs(k-h)>.2)return false;h=k}return true}
  path(n){const P=[];for(let q=n;q;q=q.from)P.unshift({x:q.x,z:q.z});const s={x:this.G.pos.x,z:this.G.pos.z},o=[];let a=s;P.unshift(s);let i=0;while(i<P.length-1){let k=Math.min(P.length-1,i+60);while(k>i+1&&!this.clear(P[i],P[k]))k--;o.push(P[k]);i=k}return o}
  spot(id){const G=this.G,b=G.X.box[id];if(!b)return null;const M=this.flood(),C_=Math.cos(b.r),S=Math.sin(b.r),L=[];const far=b.c.y>3.1?9:3;
    for(const n of M.values()){const x=n.x-b.c.x,z=n.z-b.c.z,lx=Math.abs(C_*x-S*z)-b.h.x,lz=Math.abs(S*x+C_*z)-b.h.z;const d=Math.hypot(Math.max(0,lx),Math.max(0,lz));const dy=Math.max(0,Math.abs(n.h+1.6-b.c.y)-b.h.y);const e=Math.hypot(d,dy);if(e>far)continue;const w=b.c.y>2.6?2.4:Math.max(.55,Math.min(1.5,.5+b.h.x+b.h.y*.6));L.push([Math.abs(d-w)*2.2+n.d*.22+dy*.4+e*.15,n])}
    L.sort((a,b)=>a[0]-b[0]);const O=new T.Vector3(),D=new T.Vector3();let first=null;
    for(const[,n]of L.slice(0,70)){first??=n;O.set(n.x,n.h+1.6,n.z);D.copy(b.c).sub(O).normalize();if(G.ray(O,D)==id)return n}
    if(first)return first;let best=null,bd=1e9;for(const n of M.values()){const d=Math.hypot(n.x-b.c.x,n.z-b.c.z);if(d<bd){bd=d;best=n}}return best}
  to(id,done){const n=this.spot(id);if(!n){done?.();return false}const b=this.G.X.box[id];return this.start(n,{look:b.c.clone(),id,done})}
  floor(x,z){const M=this.flood();let best=null,bd=1e9;for(const n of M.values()){const d=Math.hypot(n.x-x,n.z-z);if(d<bd){bd=d;best=n}}if(!best||bd>1.6)return false;return this.start(best,{})}
  start(n,o){const G=this.G;const P=this.path(n);let l=0,a=G.pos;for(const p of P){l+=Math.hypot(p.x-a.x,p.z-a.z);a=p}
    const y=G.fh(n.x,n.z);this.ring.position.set(n.x,y+.015,n.z);this.ring.visible=l>.25;this.rt=0;if(this.ring.parent!=G.E.scene)G.E.scene.add(this.ring);
    if(G.opt.jump&&l>.5){G.hold_=true;G.fade(0,.16).then(()=>{G.hold_=false;if(this.goal!=g){if(!this.goal?.jp&&!G.busy)G.fade(1,.15);return}G.pos.x=n.x;G.pos.z=n.z;G.floor=G.fh(n.x,n.z);G.eye=G.floor+1.6;g.P=[];g.i=0;if(o.look){const[y,p]=this.aim(o.look);G.ty=G.yaw=y;G.tp=G.pitch=p}G.fade(1,.22)})}
    const g=this.goal={jp:G.opt.jump&&l>.5?1:0,P:G.opt.jump&&l>.5?null:P,i:0,l,t:0,w:0,...o};return true}
  stop(){this.goal=null;this.av=null;this.ring.visible=false}
  aim(t){const G=this.G,x=t.x-G.pos.x,z=t.z-G.pos.z,y=t.y-(G.floor+1.6);return[Math.atan2(-x,-z),Math.max(-1.2,Math.min(1.2,Math.atan2(y,Math.hypot(x,z))))]}
  off(q){const G=this.G,x=q.x-G.pos.x,z=q.z-G.pos.z;if(Math.hypot(x,z)<.3)return 0;const d=Math.atan2(-x,-z)-G.ty;return Math.min(1,Math.abs(Math.atan2(Math.sin(d),Math.cos(d)))/1.4)}
  aimed(id){const G=this.G,b=G.X.box[id];if(!b)return true;const y=this.aim(b.c)[0];return Math.abs(Math.atan2(Math.sin(y-G.ty),Math.cos(y-G.ty)))<.7}
  face(id){const b=this.G.X.box[id];if(!b)return this.G.use(id);this.goal={P:[],i:0,l:0,t:0,w:0,look:b.c.clone(),id}}
  turn(yaw,pitch,dt,k){const G=this.G;let d=(yaw-G.ty)%(2*Math.PI);if(d>Math.PI)d-=2*Math.PI;if(d<-Math.PI)d+=2*Math.PI;const c=(v,m)=>Math.max(-m,Math.min(m,v)),v=this.av||=[0,0],e=1-Math.exp(-dt*9),D=pitch-G.tp;v[0]+=(c(d*k,2.4)-v[0])*e;v[1]+=(c(D*k,1.8)-v[1])*e;G.ty+=v[0]*dt;G.tp+=v[1]*dt;return Math.abs(d)+Math.abs(D)}
  ahead(g,m){let x=this.G.pos.x,z=this.G.pos.z;for(let i=g.i;i<g.P.length;i++){const q=g.P[i],d=Math.hypot(q.x-x,q.z-z);if(d>=m)return{x:x+(q.x-x)*m/d,z:z+(q.z-z)*m/d};m-=d;x=q.x;z=q.z}return{x,z}}
  step(dt){const G=this.G,g=this.goal;if(this.ring.visible){this.rt+=dt;this.ring.material.opacity=.75*Math.min(1,this.rt*5)*(.75+.25*Math.sin(this.rt*5));this.ring.scale.setScalar(1+.08*Math.sin(this.rt*5))}
    if(!g||!g.P)return;g.t+=dt;const p=g.P[g.i];
    if(p){let left=0,a=G.pos;for(let i=g.i;i<g.P.length;i++){left+=Math.hypot(g.P[i].x-a.x,g.P[i].z-a.z);a=g.P[i]}
      const sp=(g.sp=Math.min(2.0*(G.opt.walk||1),(g.sp||0)+dt*3.2))*Math.min(1,.3+left*1.1)*(g.i==0&&!g.hand?Math.max(.15,1-this.off(p)*.9):1);let m=sp*dt;while(m>0&&g.i<g.P.length){const q=g.P[g.i],x=q.x-G.pos.x,z=q.z-G.pos.z,d=Math.hypot(x,z);if(d<=m){G.pos.x=q.x;G.pos.z=q.z;m-=d;g.i++}else{G.pos.x+=x/d*m;G.pos.z+=z/d*m;m=0}}
      G.floor=G.fh(G.pos.x,G.pos.z);G.vel.set(0,0,0);G.stepd=(G.stepd||0)+sp*dt*.85;G.footstep();G.bobv=Math.min(1,sp/1.6);
      if(g.look&&left<1.7){const[y,p]=this.aim(g.look);this.turn(y,p,dt,4)}else{const q=this.ahead(g,1.1);if(Math.hypot(q.x-G.pos.x,q.z-G.pos.z)>.2&&!g.hand)this.turn(Math.atan2(-(q.x-G.pos.x),-(q.z-G.pos.z)),g.look?-.06:G.tp*.98,dt,4)}
      return}
    this.ring.visible=false;let r=0;if(g.look){const[y,p]=this.aim(g.look);r=this.turn(y,p,dt,7);g.w+=dt}
    if(r<.06||g.w>1.2){this.av=null;this.goal=null;if(g.id&&!g.noUse)G.use(g.id);g.done?.()}}
}
