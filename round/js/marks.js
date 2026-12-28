// 눌러 볼 곳 표시. 아이보리 작은 고리 = 읽거나 집는 것, 하늘빛 고리 = 만져서 푸는 장치, 바깥 고리 = 다음에 갈 곳
import * as T from 'three';const V=`attribute vec4 q;uniform float vh,far;varying vec3 m;void main(){vec4 v=modelViewMatrix*vec4(position,1.);float d=length(v.xyz);v.xyz*=max(.2,1.-(q.w+.05)/max(d,.3));float z=max(-v.z,.2);gl_Position=projectionMatrix*v;
bool dv=q.x>.5,bg=q.z>.5;float px=(bg?(dv?.25:.22):(dv?.15:.11))*projectionMatrix[1][1]*vh*.5/z;gl_PointSize=clamp(px,vh*(bg?(dv?.058:.050):(dv?.036:.028)),vh*(bg?.075:.05));m=vec3(q.x,q.y*smoothstep(far,far*.72,d)*smoothstep(.45,1.1,d),q.z);}`;
// 고리와 가운데 점. 어두운 테를 둘러 밝은 벽에서도 보인다. 움직임 없음
const F=`uniform float k;varying vec3 m;
float band(float d,float w,float s){return 1.-smoothstep(w,w+s,abs(d));}
void main(){float r=length(gl_PointCoord-.5)*2.;float big=step(.5,m.z),dev=step(.5,m.x);float s=.07;
float R=mix(.74,.46,big),W=mix(.095,.065,big);vec3 col=mix(vec3(.93,.86,.66),vec3(.68,.82,.86),dev);
float ring=band(r-R,W,s),dotc=(1.-smoothstep(R*.27,R*.27+s,r))*(1.-dev*.35),halo=big*band(r-.80,.045,s);
float ink=max(ring,max(dotc,halo));float edge=max(band(r-R,W+.10,.10),max((1.-smoothstep(R*.27+.06,R*.27+.18,r))*(1.-dev*.35),big*band(r-.80,.12,.08)));
float A=max(ink,edge*.62);vec3 o=mix(vec3(.05,.035,.015),col,ink/max(A,.001))*A;
float e=m.y*(1.-smoothstep(.96,1.,r));gl_FragColor=vec4(o*e*k,A*e);}`;
export class Marks{
  constructor(G){this.G=G;this.g=new T.Group();const N=64;const mk=(dt,o)=>{const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(new Float32Array(N*3),3));g.setAttribute('q',new T.BufferAttribute(new Float32Array(N*4),4));const p=new T.Points(g,new T.ShaderMaterial({uniforms:{vh:G.E.vh??={value:800},k:this.k??={value:1},far:{value:9}},vertexShader:V,fragmentShader:F,transparent:true,depthWrite:false,depthTest:dt,blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneMinusSrcAlphaFactor}));p.frustumCulled=false;p.renderOrder=o;p.raycast=()=>{};this.g.add(p);return p};this.a=mk(true,7);this.b=mk(false,8);this.list=[];this.lab=null}
  // L: [{id, kind 0|1, big}]
  set(L,lv){const X=this.G.X,A=[],B=[];this.list=L;for(const m of L){const b=X.box[m.id];if(!b)continue;const flat=m.kind==0,up=flat?Math.min(b.h.y,.07)+.05:0;const y=b.c.y+up;m.p=new T.Vector3(b.c.x,y,b.c.z);const pull=flat?.04:Math.min(.7,Math.max(b.h.x*Math.abs(Math.cos(b.r)),b.h.z*Math.abs(Math.cos(b.r)),b.h.x*Math.abs(Math.sin(b.r)),b.h.z*Math.abs(Math.sin(b.r)))+.05);(m.big&&lv<1?B:A).push([m.p,m.kind,lv==0?1:lv==1?.95:.62,m.big?1:0,pull])}
    for(const[o,l]of[[this.a,A],[this.b,B]]){const p=o.geometry.attributes.position,q=o.geometry.attributes.q,n=Math.min(64,l.length);for(let i=0;i<n;i++){const[c,k,a,b,u]=l[i];p.setXYZ(i,c.x,c.y,c.z);q.setXYZW(i,k,a,b,u)}o.geometry.setDrawRange(0,n);p.needsUpdate=q.needsUpdate=true;o.visible=n>0;o.material.uniforms.far.value=lv==2?3.4:14}
    this.k.value=this.G.E.lite?1:1/((this.G.E.exp||1.15)*1.15);if(this.g.parent!=this.G.E.scene)this.G.E.scene.add(this.g)}
}
