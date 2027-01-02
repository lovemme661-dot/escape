import * as T from 'three';import {U} from './engine.js';
const V=`attribute vec4 q;uniform float t,vh,far;varying vec3 m;varying float ph;void main(){vec4 v=modelViewMatrix*vec4(position,1.);float d=length(v.xyz);v.xyz*=max(.2,1.-(q.w+.05)/max(d,.3));float z=max(-v.z,.2);gl_Position=projectionMatrix*v;
ph=t*1.9+position.x*3.+position.z*2.;float px=(q.z>.5?.36:.21)*projectionMatrix[1][1]*vh*.5/z;gl_PointSize=clamp(px,vh*(q.z>.5?.062:.036),vh*(q.z>.5?.20:.11));m=vec3(q.x,q.y*smoothstep(far,far*.72,d)*smoothstep(.45,1.1,d),q.z);}`;
const F=`uniform float k,t;varying vec3 m;varying float ph;
float line(float d,float w){return smoothstep(w,w*.35,abs(d));}
void main(){vec2 p=(gl_PointCoord-.5)*2.;float big=m.z,r=length(p),s=.5+.5*sin(ph);vec2 u=p*(big>.5?1.75:1.12);float l=length(u);vec3 c=vec3(0.);float a=0.;
float glow=pow(max(0.,1.-l),2.);
if(m.x<.5){vec2 q=abs(u);float st=pow(pow(q.x+.0001,.52)+pow(q.y+.0001,.52),1./.52);float core=smoothstep(.86,.62,st*(1.02-.08*s));vec2 w=abs(vec2(u.x+u.y,u.x-u.y))*.7071;float s2=pow(pow(w.x+.0001,.5)+pow(w.y+.0001,.5),2.);core=max(core,smoothstep(.52,.36,s2));float ed=smoothstep(1.02,.82,st*(1.02-.08*s));
 c=mix(vec3(1.,.74,.22),vec3(1.,.97,.82),core*smoothstep(.55,.0,l));a=max(core,ed*.55);c=mix(vec3(.30,.16,.02),c,smoothstep(.2,.9,core));}
else{float R=.58+.035*s;float ring=line(l-R,.13),dotc=smoothstep(.20,.13,l);float ed=max(line(l-R,.22),smoothstep(.28,.2,l));c=mix(vec3(.02,.13,.20),mix(vec3(.45,.93,1.),vec3(1.),.35),max(ring,dotc));a=max(max(ring,dotc),ed*.6);}
vec3 g=m.x<.5?vec3(1.,.68,.22):vec3(.35,.82,1.);float ga=glow*(.42+.18*s);vec3 o=c*a+g*ga*(1.-a);float A=max(a,ga*.55);
if(big>.5){for(int i=0;i<2;i++){float f=fract(t*.45+float(i)*.5);float w=line(r-(.48+.5*f),.05)*(1.-f)*.95;o+=(m.x<.5?vec3(1.,.82,.4):vec3(.6,.94,1.))*w;A=max(A,w);}}
float e=m.y*smoothstep(1.,.96,r);gl_FragColor=vec4(o*e*k,A*e);}`;
export class Marks{
  constructor(G){this.G=G;this.g=new T.Group();const N=64;const mk=(dt,o)=>{const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(new Float32Array(N*3),3));g.setAttribute('q',new T.BufferAttribute(new Float32Array(N*4),4));const p=new T.Points(g,new T.ShaderMaterial({uniforms:{t:U.t,vh:G.E.vh??={value:800},k:this.k??={value:1},far:{value:9}},vertexShader:V,fragmentShader:F,transparent:true,depthWrite:false,depthTest:dt,blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneMinusSrcAlphaFactor}));p.frustumCulled=false;p.renderOrder=o;p.raycast=()=>{};this.g.add(p);return p};this.a=mk(true,7);this.b=mk(false,8);this.list=[];this.lab=null}
  // L: [{id, kind 0|1, big}]
  set(L,lv){const X=this.G.X,A=[],B=[];this.list=L;for(const m of L){const b=X.box[m.id];if(!b)continue;const flat=m.kind==0,up=flat?Math.min(b.h.y,.07)+.05:0;const y=m.id=='treestand'?b.c.y+.1:b.c.y+up;m.p=new T.Vector3(b.c.x,y,b.c.z);const pull=flat?.04:Math.min(.7,Math.max(b.h.x*Math.abs(Math.cos(b.r)),b.h.z*Math.abs(Math.cos(b.r)),b.h.x*Math.abs(Math.sin(b.r)),b.h.z*Math.abs(Math.sin(b.r)))+.05);(m.big&&lv<1?B:A).push([m.p,m.kind,lv==0?1:lv==1?.95:.62,m.big?1:0,pull])}
    for(const[o,l]of[[this.a,A],[this.b,B]]){const p=o.geometry.attributes.position,q=o.geometry.attributes.q,n=Math.min(64,l.length);for(let i=0;i<n;i++){const[c,k,a,b,u]=l[i];p.setXYZ(i,c.x,c.y,c.z);q.setXYZW(i,k,a,b,u)}o.geometry.setDrawRange(0,n);p.needsUpdate=q.needsUpdate=true;o.visible=n>0;o.material.uniforms.far.value=lv==2?3.4:14}
    this.k.value=this.G.E.lite?1:1/((this.G.E.exp||1.15)*1.15);if(this.g.parent!=this.G.E.scene)this.G.E.scene.add(this.g)}
}
