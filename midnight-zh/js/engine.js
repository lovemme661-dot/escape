import {unpack} from './unpack.js';
import * as T from 'three';
import {mats} from './things.js';
import {EffectComposer} from './pp/EffectComposer.js';import {RenderPass} from './pp/RenderPass.js';import {UnrealBloomPass} from './pp/UnrealBloomPass.js';import {ShaderPass} from './pp/ShaderPass.js';
export const U={kA:{value:1},kB:{value:0},t:{value:0},flick:{value:1},kp:{value:Array.from({length:6},()=>new T.Vector3(0,-99,0))},kc:{value:Array.from({length:6},()=>new T.Vector3())},lA:{value:null},lB:{value:null},avg:{value:.35},hp:{value:new T.Vector3()},hc:{value:new T.Vector3()}};
const PARS=`uniform float kA,kB,flick,avgL;uniform vec3 kp[6];uniform vec3 kc[6];uniform vec3 hp,hc;varying vec3 vWp;
#if defined(LM_TEX)
uniform sampler2D lA,lB;varying vec2 vLm;
#elif defined(LM_VERT)
varying vec3 vCa,vCb;
#endif
`;
const MAPS=`
vec3 LW=vec3(0.);float occ=1.;
#if defined(LM_TEX)||defined(LM_VERT)
 #ifdef LM_TEX
 vec3 a_=texture2D(lA,vLm).rgb,b_=texture2D(lB,vLm).rgb;
 #else
 vec3 a_=vCa,b_=vCb;
 #endif
 a_*=a_*8.;b_*=b_*8.;
 float warm=clamp((a_.r-a_.b)/(a_.r+.001),0.,1.);
 LW=a_*kA*mix(1.,flick,warm)+b_*kB+avgL*vec3(.125,.115,.115)*(kA*.85+.15);
 {float q_=max(LW.r,max(LW.g,LW.b));LW*=1./(1.+.28*max(0.,q_-1.1));}
#endif
vec3 wn=inverseTransformDirection(geometryNormal,viewMatrix);
vec3 gn=inverseTransformDirection(nonPerturbedNormal,viewMatrix);
#if defined(LM_TEX)||defined(LM_VERT)
 float s1=.35,s2=.35;vec3 V=normalize(cameraPosition-vWp);vec3 sp=vec3(0.);
#ifdef LITE
 vec3 Ld=vec3(0.),Lc=vec3(0.);for(int i=0;i<4;i++){vec3 d=kp[i]-vWp;float r2=dot(d,d)+.15;vec3 l=d*inversesqrt(r2);float w=(kc[i].r+kc[i].g+kc[i].b)/r2,g=max(dot(gn,l),0.);s2+=w*g;s1+=w*max(dot(wn,l),0.);Ld+=l*w*g;Lc+=kc[i]/r2*g;}
 {vec3 h=normalize(normalize(Ld+gn*.0001)+V);float nh=max(dot(wn,h),0.),al=max(material.roughness*material.roughness,.02),a2=al*al,dn=nh*nh*(a2-1.)+1.;sp=Lc*min(a2/(3.14*dn*dn),6.)*.8;}
#else
 for(int i=0;i<6;i++){vec3 d=kp[i]-vWp;float r2=dot(d,d)+.15;vec3 l=d/sqrt(r2);float w=(kc[i].r+kc[i].g+kc[i].b)/r2;float g=max(dot(gn,l),0.);s2+=w*g;s1+=w*max(dot(wn,l),0.);
  vec3 h=normalize(l+V);float nh=max(dot(wn,h),0.),al=max(material.roughness*material.roughness,.02),a2=al*al,dn=nh*nh*(a2-1.)+1.;sp+=kc[i]/r2*g*step(.001,g)*min(a2/(3.14*dn*dn),6.);}
#endif
 float rel=clamp(s1/s2,.25,1.7);
 float lum=dot(LW,vec3(.3,.5,.2));occ=clamp(lum/avgL,.03,1.3);
 irradiance+=LW*rel*3.14159;
 #ifdef USE_ENVMAP
 radiance+=getIBLRadiance(geometryViewDir,geometryNormal,material.roughness)*occ;
 #ifdef LEAF
 irradiance+=getIBLIrradiance(geometryNormal)*.8+getIBLIrradiance(-geometryNormal)*.5;
 #endif
 #endif
 reflectedLight.directSpecular+=sp*material.specularColor*.22*min(occ,1.);
#else
 #if defined(USE_ENVMAP)
 irradiance+=getIBLIrradiance(geometryNormal);
 radiance+=getIBLRadiance(geometryViewDir,geometryNormal,material.roughness);
 #endif
#ifdef LITE
 for(int i=0;i<4;i++){
#else
 for(int i=0;i<6;i++){
#endif
 vec3 d=kp[i]-vWp;float r2=dot(d,d)+.3;vec3 l=d/sqrt(r2);float nl=max(dot(wn,l),0.);vec3 h=normalize(l+normalize(cameraPosition-vWp));float nh=max(dot(wn,h),0.),al=max(material.roughness*material.roughness,.03),a2=al*al,dn=nh*nh*(a2-1.)+1.;
  irradiance+=kc[i]/r2*nl*.9;reflectedLight.directSpecular+=kc[i]/r2*nl*min(a2/(3.14*dn*dn),6.)*material.specularColor*.2;}
#endif
#if defined(LITE)&&(defined(LM_TEX)||defined(LM_VERT))
{vec3 d=hp-vWp;float r2=dot(d,d)+.25;irradiance+=hc*max(dot(wn,d),0.)*inversesqrt(r2)/r2;}
#else
{vec3 d=hp-vWp;float r2=dot(d,d)+.25;vec3 l=d/sqrt(r2);float nl=max(dot(wn,l),0.);irradiance+=hc*nl/r2;vec3 h=normalize(l+normalize(cameraPosition-vWp));float nh=max(dot(wn,h),0.),al=max(material.roughness*material.roughness,.05),a2=al*al,dn=nh*nh*(a2-1.)+1.;reflectedLight.directSpecular+=hc/r2*nl*min(a2/(3.14*dn*dn),4.)*material.specularColor*.3;}
#endif
`;
const GAIN={hall:1.14,library:1.36,herb:1.12,obs:1.16,tower:1.12};
export const LT={on:false};
function liteTone(){T.ShaderChunk.tonemapping_pars_fragment=T.ShaderChunk.tonemapping_pars_fragment.replace('vec3 CustomToneMapping( vec3 color ) { return color; }',`vec3 CustomToneMapping(vec3 x){const mat3 a=mat3(.59719,.076,.0284,.35458,.90834,.13383,.04823,.01566,.83777),b=mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602);x=a*(x*toneMappingExposure);x=(x*(x+.0245786)-.000090537)/(x*(.983729*x+.4329510)+.238081);vec3 c=pow(clamp(b*x,0.,1.),vec3(1./2.2));c=mix(c,c*c*(3.-2.*c),.12);c+=vec3(.008,.001,.002)*(1.-c);c+=(fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453)-.5)/170.;return max(c,vec3(0.));}`)}
export function patch(m,mode){
  m.defines={...(m.defines||{}),...(LT.on?{LITE:1}:{}),...(mode=='tex'?{LM_TEX:1}:mode=='vert'?{LM_VERT:1}:{})};if(!m.isMeshPhysicalMaterial)m.defines.STANDARD='';
  m.onBeforeCompile=s=>{Object.assign(s.uniforms,{kA:U.kA,kB:U.kB,flick:U.flick,avgL:U.avg,kp:U.kp,kc:U.kc,hp:U.hp,hc:U.hc,lA:U.lA,lB:U.lB});
    s.vertexShader=s.vertexShader.replace('#include <common>',`#include <common>\nvarying vec3 vWp;\n${mode=='tex'?'attribute vec2 lu;varying vec2 vLm;':mode=='vert'?'attribute vec3 ca,cb;varying vec3 vCa,vCb;':''}`).replace('#include <project_vertex>',`#include <project_vertex>\nvec4 wp_=vec4(transformed,1.);
#ifdef USE_INSTANCING
wp_=instanceMatrix*wp_;
#endif
vWp=(modelMatrix*wp_).xyz;${mode=='tex'?'vLm=lu;':mode=='vert'?'vCa=ca;vCb=cb;':''}`);
    s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\n'+PARS).replace('#include <lights_fragment_maps>',MAPS).replace('#include <opaque_fragment>','outgoingLight=min(outgoingLight,vec3(5.));\n#include <opaque_fragment>')};
  m.customProgramCacheKey=()=>'p'+mode+(m.defines.LEAF?'l':'');return m}
function near(E){const b=new T.Box3(),s=new T.Vector3();const key=i=>{const o=i.object,u=o.userData;if(i.sf===E.sf)return i.sk;i.sf=E.sf;if(!u.sc){const g=o.geometry;g.boundingBox||g.computeBoundingBox();b.copy(g.boundingBox).applyMatrix4(o.matrixWorld);u.sc=b.getCenter(new T.Vector3());u.sr=b.getSize(s).length()*.6;if(o.matrixAutoUpdate){u.sc.sub(s.setFromMatrixPosition(o.matrixWorld));u.sm=1}}const c=E.cam.position;let x=u.sc.x-c.x,y=u.sc.y-c.y,z=u.sc.z-c.z;if(u.sm){const e=o.matrixWorld.elements;x+=e[12];y+=e[13];z+=e[14]}return i.sk=Math.sqrt(x*x+y*y+z*z)+u.sr};
  return(a,b)=>a.renderOrder-b.renderOrder||key(a)-key(b)||a.id-b.id}
export class Engine{
  constructor(canvas,q,lite){this.lite=LT.on=!!lite;if(lite)liteTone();
    this.r=new T.WebGLRenderer({canvas,antialias:!!lite,powerPreference:'high-performance',stencil:false});this.r.toneMapping=lite?T.CustomToneMapping:T.NoToneMapping;this.r.outputColorSpace=lite?T.LinearSRGBColorSpace:T.SRGBColorSpace;if(lite)this.r.setOpaqueSort(near(this));this.r.info.autoReset=false;
    this.scene=new T.Scene();this.scene.background=new T.Color(0x05070d);this.cam=new T.PerspectiveCamera(72,1,.04,80);this.cam.rotation.order='YXZ';this.scene.add(this.cam);
    this.pm=new T.PMREMGenerator(this.r);this.aniso=Math.min(lite?4:8,this.r.capabilities.getMaxAnisotropy());this.room=null;this.clones=new Map();this.setQ(q)}
  setQ(q){this.q=q;if(this.lite){const d=Math.max(1,Math.min(2,devicePixelRatio||1));let s=Math.min(d,{low:1.35,mid:1.75,high:2}[q]);if(Math.min(innerWidth,innerHeight)<=520)s=Math.max(1,Math.min(devicePixelRatio||1,3,Math.sqrt({low:1.2e6,mid:2.4e6,high:3.3e6}[q]/(innerWidth*innerHeight))));this.scale=this.top=s;this.ms=4;this.bl=0;return this.build()}const L={low:[.7,0,0],mid:[1,4,1],high:[1.5,4,1]}[q];this.scale=L[0];this.ms=L[1];this.bl=L[2];this.build()}
  build(){if(this.lite){const w=innerWidth,h=innerHeight;this.pr=this.scale;this.r.setPixelRatio(this.pr);(this.vh??={value:0}).value=h*this.pr;this.r.setSize(w,h,true);this.out??={uniforms:{ex:{value:1.15},fade:{value:0},t:{value:0}}};this.out.uniforms.ex.value=(this.exp||1.15)*(this.bri||1);this.out.uniforms.fade.value=this.fadeV??this.out.uniforms.fade.value;this.cam.aspect=w/h;this.cam.updateProjectionMatrix();return}
    this.comp?.dispose();const w=innerWidth,h=innerHeight,pr=this.scale<=1?this.scale:Math.max(1,Math.min(devicePixelRatio,this.scale));this.pr=pr;this.r.setPixelRatio(pr);this.r.setSize(w,h,true);
    const rt=new T.WebGLRenderTarget(w*pr,h*pr,{type:T.HalfFloatType,samples:this.ms});const c=this.comp=new EffectComposer(this.r,rt);c.setPixelRatio(1);c.setSize(Math.round(w*pr),Math.round(h*pr));
    c.addPass(new RenderPass(this.scene,this.cam));
    if(this.bl){const b=new UnrealBloomPass(new T.Vector2(w*pr/2,h*pr/2),.32,.55,1.05);c.addPass(b)}
    this.out=new ShaderPass({uniforms:{tDiffuse:{value:null},ex:{value:(this.exp||1.15)*(this.bri||1)},fade:{value:this.fadeV??0},dim:{value:0},t:{value:0}},vertexShader:'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}',
      fragmentShader:`uniform sampler2D tDiffuse;uniform float ex,fade,dim,t;varying vec2 u;
vec3 aces(vec3 x){const mat3 a=mat3(.59719,.076,.0284,.35458,.90834,.13383,.04823,.01566,.83777),b=mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602);x=a*x;x=(x*(x+.0245786)-.000090537)/(x*(.983729*x+.4329510)+.238081);return clamp(b*x,0.,1.);}
void main(){vec3 c=texture2D(tDiffuse,u).rgb*ex;c=aces(c);c=pow(c,vec3(1./2.2));vec2 d=u-.5;c*=1.-dot(d,d)*.55;c=mix(c,c*c*(3.-2.*c),.12);c+=vec3(.006,.004,.012)*(1.-c);
float n=fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453);c+=(n-.5)/200.;c*=mix(1.,.38,dim);gl_FragColor=vec4(c*fade,1.);}`});c.addPass(this.out);this.cam.aspect=w/h;this.cam.updateProjectionMatrix()}
  async load(name,onp){
    const pre=this.pre?.[name];if(pre)delete this.pre[name];let buf=pre?await pre.catch(()=>null):null;
    if(!buf)buf=await unpack(name,onp);
    const hl=new DataView(buf).getUint32(4,true),j=JSON.parse(new TextDecoder().decode(new Uint8Array(buf,8,hl))),base=8+hl,geo=base+j.geo[0];
    const R={j,name,group:new T.Group(),dyn:{},disp:[],mats:{},tex:new Map(),buf};
    let run=0;const qu=[],turn=()=>run<2?(run++,Promise.resolve()):new Promise(q=>qu.push(q)),done=()=>{const q=qu.shift();q?q():run--},put=async(t,ref,cap)=>{await turn();try{const b=await bmp(ref,cap);t.image=b;t.needsUpdate=true;this.r.initTexture(t);b.close?.()}finally{done()}};
    const texp=[],bmp=(ref,cap)=>{const o={imageOrientation:'flipY',premultiplyAlpha:'none',colorSpaceConversion:'none'},u=new Uint8Array(buf,base+ref[0],ref[1]),bl=new Blob([u],{type:'image/webp'});return createImageBitmap(bl,o).then(async b=>{if(!cap||b.width<=cap)return b;try{const c=await createImageBitmap(bl,{...o,resizeWidth:cap,resizeHeight:Math.round(b.height*cap/b.width),resizeQuality:'medium'});b.close();return c}catch{return b}})};const tex=(ref,srgb,wrap=true,cap=0)=>{if(!ref)return null;const k=ref[0]+(srgb?'s':'l');if(R.tex.has(k))return R.tex.get(k);const t=new T.Texture();t.colorSpace=srgb?T.SRGBColorSpace:T.NoColorSpace;t.wrapS=t.wrapT=wrap?T.RepeatWrapping:T.ClampToEdgeWrapping;t.anisotropy=this.lite&&!srgb?1:this.aniso;t.flipY=false;
      texp.push(put(t,ref,this.lite?cap:0));R.tex.set(k,t);R.disp.push(t);return t};
    const lm=ref=>{const t=new T.Texture();t.flipY=false;t.generateMipmaps=false;t.minFilter=T.LinearFilter;t.colorSpace=T.NoColorSpace;texp.push(put(t,ref,0));R.disp.push(t);return t};
    R.lA=lm(j.lmA);R.lB=lm(j.lmB);
    R.mat=(n,mode)=>{const k=n+'|'+mode;if(R.mats[k])return R.mats[k];const d=j.mats[n]||{color:[.4,.4,.4],rough:.8,metal:0};let m;
      if(d.sky)m=new T.MeshBasicMaterial({map:tex(d.diff,true),side:T.DoubleSide,color:new T.Color(.42,.46,.58)}),name=='tower'&&(m.onBeforeCompile=s=>{s.uniforms.dw=U.kB;s.fragmentShader='uniform float dw;\n'+s.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
{float L=dot(diffuseColor.rgb,vec3(.3,.6,.4));vec3 d=mix(vec3(1.9,.86,.34),vec3(.55,.55,.95),smoothstep(.38,.95,vMapUv.y));diffuseColor.rgb=mix(diffuseColor.rgb,d*(.30+1.75*L),clamp(dw,0.,1.));}`)});
      else if(d.emit){m=new T.MeshBasicMaterial({color:new T.Color(...(n=='ember'?[.24,.030,.003]:n=='glow_B'&&name=='hall'&&this.lite?[.72,.34,.10]:d.emit))});if(d.gB)R.gB=[...(R.gB||[]),{m,c:m.color.clone()}]}
      else{m=new T.MeshStandardMaterial({color:new T.Color(...(d.tint||d.color||[1,1,1])),map:tex(d.diff,true),normalMap:tex(d.nor,false,true,512),roughnessMap:tex(d.arm,false,true,256),metalnessMap:d.metal>0?tex(d.arm,false,true,256):null,roughness:d.rough??1,metalness:d.metal||0});
        if(d.color&&d.metal>=1&&!d.gltf)m.metalnessMap=null;
        if(m.normalMap)m.normalScale.setScalar((d.ns??1)*.9);if(d.alpha){if(d.blend){m.transparent=true;m.opacity=Math.min(1,d.blend);m.depthWrite=false}else{m.alphaTest=.42;m.alphaToCoverage=this.ms>0;m.side=T.DoubleSide}}
        if(d.leaf||d.alpha&&!d.blend){m.side=T.DoubleSide;m.defines={...(m.defines||{}),LEAF:1};if(d.leaf)m.alphaTest=.35}patch(m,mode)}
      if(/oil_lamp_glass/.test(n)){m.map=m.metalnessMap=m.roughnessMap=null;m.color.setRGB(1,.95,.85);m.metalness=0;m.roughness=.1;m.opacity=.16;m.transparent=true}
      if(n=='ember')m=new T.ShaderMaterial({uniforms:{t:U.t},vertexShader:'varying vec3 w,n;void main(){w=position;n=normal;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:`uniform float t;varying vec3 w,n;float h(vec3 q){return fract(sin(dot(q,vec3(127.1,311.7,74.7)))*43758.5);}float f(vec3 p){vec3 i=floor(p),u=fract(p);u=u*u*(3.-2.*u);return mix(mix(mix(h(i),h(i+vec3(1,0,0)),u.x),mix(h(i+vec3(0,1,0)),h(i+vec3(1,1,0)),u.x),u.y),mix(mix(h(i+vec3(0,0,1)),h(i+vec3(1,0,1)),u.x),mix(h(i+vec3(0,1,1)),h(i+vec3(1,1,1)),u.x),u.y),u.z);}
void main(){float a=f(w*38.)*.6+f(w*95.)*.4,b=.5+.5*sin(t*.9+f(w*7.)*9.);float g=smoothstep(.40,.78,a+.12*b);vec3 c=mix(vec3(.010,.007,.006)*(.6+.8*max(n.y,0.)),mix(vec3(.05,.0025,.0),vec3(.20,.030,.002),g),g*(.75+.25*b));gl_FragColor=vec4(c,1.);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}`});
      R.disp.push(m);return R.mats[k]=m};
    const geoOf=g=>{const G=new T.BufferGeometry(),F=(o,n)=>new Float32Array(buf,geo+o,n);G.setAttribute('position',new T.BufferAttribute(F(g.p,g.nv*3),3));G.setAttribute('normal',new T.BufferAttribute(new Int8Array(buf,geo+g.n,g.nv*4),4,true));G.setAttribute('uv',new T.BufferAttribute(F(g.u,g.nv*2),2));
      if(g.l!=null)G.setAttribute('lu',new T.BufferAttribute(new Uint16Array(buf,geo+g.l,g.nv*2),2,true));if(g.ca!=null){G.setAttribute('ca',new T.BufferAttribute(new Uint8Array(buf,geo+g.ca,g.nv*4),4,true));G.setAttribute('cb',new T.BufferAttribute(new Uint8Array(buf,geo+g.cb,g.nv*4),4,true))}
      G.setIndex(new T.BufferAttribute(new Uint32Array(buf,geo+g.i,g.ni),1));G.boundingBox=new T.Box3(new T.Vector3(...g.lo),new T.Vector3(...g.hi));G.boundingSphere=G.boundingBox.getBoundingSphere(new T.Sphere());R.disp.push(G);return G};
    for(const g of j.mesh){if(name=='tower'&&j.mats[g.m]?.sky){if(!R.sky)R.group.add(R.sky=this.round(R,R.mat(g.m,g.k)));continue}const m=new T.Mesh(geoOf(g),R.mat(g.m,g.k));m.matrixAutoUpdate=false;if(j.mats[g.m]?.blend)m.renderOrder=3;R.group.add(m)}
    for(const id in j.dyn){const d=j.dyn[id],G=new T.Group();G.position.set(...d.p);G.rotation.y=d.r;for(const g of d.mesh)G.add(new T.Mesh(geoOf(g),R.mat(g.m,'dyn')));R.dyn[id]=G;G.userData.r0=d.r;G.userData.p0=G.position.clone();R.group.add(G)}
    if(name=='obs')this.vault(R);
    await Promise.all(texp);R.flames=this.mkFlames(j);R.group.add(R.flames);for(const f of j.info.fire||[])R.group.add(this.mkFire(f));
    if(this.lite){const L=[...j.flames.map(f=>({p:f.p,s:f.s*.6,g:f.g,k:.34})),...(j.info.fire||[]).map(f=>({p:[f.p[0],f.p[1]+.18,f.p[2]],s:2.6*f.s,g:f.g,k:.42}))];
      for(const g of j.mesh){const d=j.mats[g.m];if(!d?.emit||d.sky||/^(star|gl\d|sky|snowm)/.test(g.m))continue;const a=new Float32Array(buf,geo+g.p,g.nv*3),M=new Map();for(let i=0;i<a.length&&M.size<500;i+=3){const k=[a[i]/.06|0,a[i+1]/.06|0,a[i+2]/.06|0].join();if(!M.has(k))M.set(k,[a[i],a[i+1],a[i+2]])}const C=[];if(M.size<500)for(const q of M.values()){let c=C.find(c=>Math.hypot(c.p[0]/c.n-q[0],c.p[1]/c.n-q[1],c.p[2]/c.n-q[2])<.3);if(c){c.n++;for(let i=0;i<3;i++)c.p[i]+=q[i]}else C.push({p:[...q],n:1})}for(const c of C)L.push({p:c.p.map(v=>v/c.n),s:.42,g:d.gB?'B':'A',k:g.m=='ember'?.08:.34})}
      R.group.add(this.halo(L))}
    this.mkAir(R);
    return R}
  round(R,m){const g=new T.CylinderGeometry(15,15,24,48,1,true);g.translate(0,5.5,0);g.scale(-1,1,1);const u=g.attributes.uv;for(let i=0;i<u.count;i++)u.setX(i,u.getX(i)*6);R.disp.push(g);const old=m.onBeforeCompile;m.side=T.DoubleSide;
    m.onBeforeCompile=s=>{old(s);s.fragmentShader=s.fragmentShader.replace('#include <map_fragment>',`vec4 sk=texture2D(map,vMapUv);{float n=floor(vMapUv.x);vec2 d=vec2(fract(vMapUv.x)-0.68,(vMapUv.y-0.8)*1.5);float w=(1.-smoothstep(.13,.30,length(d)))*step(.5,abs(n-2.));sk=mix(sk,texture2D(map,vec2(vMapUv.x+.5,vMapUv.y)),w);}diffuseColor*=sk;`)};
    const o=new T.Mesh(g,m);o.matrixAutoUpdate=false;return o}
  vault(R){R.group.traverse(o=>{const p=o.geometry?.attributes.position;if(o.isMesh&&o.material.isMeshBasicMaterial&&p&&o.geometry.boundingBox?.max.y>10)for(let i=0;i<p.count;i++)if(p.getY(i)>10)p.setXYZ(i,0,20,0)});
    const g=new T.SphereGeometry(13,48,20,0,Math.PI*2,0,Math.PI*.5),m=new T.ShaderMaterial({side:T.BackSide,transparent:true,depthWrite:false,vertexShader:'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader:`varying vec3 d;float h(vec3 p){return fract(sin(dot(p,vec3(127.1,311.7,74.7)))*43758.5453);}
void main(){vec3 n=normalize(d),q=n*34.,i=floor(q),o=fract(q)-.5;float r=h(i),s=step(.90,r)*smoothstep(.20*(.4+h(i+7.)),.0,length(o-(vec3(h(i+1.),h(i+2.),h(i+3.))-.5)*.5));float b=exp(-pow(dot(n,normalize(vec3(.75,.25,-.6)))*3.2,2.));gl_FragColor=vec4(mix(vec3(.022,.045,.12),vec3(.005,.010,.036),n.y)+vec3(.012,.017,.034)*b+vec3(.8,.9,1.)*s*(.35+h(i+5.)),1.);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}`});const o=new T.Mesh(g,m);o.raycast=()=>{};o.renderOrder=-1;
    const c=new T.CylinderGeometry(4.98,4.98,.8,72,1,true),e=new T.Mesh(c,new T.MeshBasicMaterial({color:0x0d0805,side:T.BackSide}));e.position.y=3.53;R.disp.push(g,c,m,e.material);R.group.add(o,e)}
  prefetch(n){this.pre??={};this.pre[n]??=unpack(n)}
  enter(R){if(this.room)this.scene.remove(this.room.group);this.room=R;this.scene.add(R.group);U.lA.value=R.lA;U.lB.value=R.lB;const K=R.j.info.key||[];R.keys=K.slice(0,6);this.exp=(R.j.info.exp||1.15)*(GAIN[R.name]||1);this.out.uniforms.ex.value=this.exp*(this.bri||1);U.avg.value=R.j.info.avg||.3;this.keys()}
  keys(){const R=this.room;for(let i=0;i<6;i++){const k=R.keys[i];if(k){U.kp.value[i].set(...k.p);const s=k.g=='B'?U.kB.value:U.kA.value;U.kc.value[i].set(...k.c).multiplyScalar(s)}else{U.kc.value[i].set(0,0,0);U.kp.value[i].set(0,-99,0)}}
    for(const e of R.gB||[])e.m.color.copy(e.c).multiplyScalar(.02+U.kB.value)}
  plain(){const L=[],C=this.pc??=new Map();this.room.group.traverse(o=>{if(!o.material)return;const s=o.userData.m0||o.material;if(!o.isMesh||o.isInstancedMesh||!s.color||s.blending==T.AdditiveBlending||s.transparent&&!s.alphaTest){L.push([o,null,o.visible]);o.visible=false;return}
      const k=s.defines?.LM_TEX?'T':s.defines?.LM_VERT?'V':s.isMeshBasicMaterial?'B':'D';let m=C.get(s);if(!m){const c=s.color.clone();if(k=='D')c.multiplyScalar(.03);m=new T.ShaderMaterial({side:s.side,uniforms:{c:{value:c},map:{value:s.map},kA:U.kA,kB:U.kB,lA:U.lA,lB:U.lB},defines:{['K_'+k]:1,...(s.map?{HM:1}:{}),...(s.alphaTest?{AT:1}:{})},
        vertexShader:'varying vec2 u;varying vec3 a,b;\n#ifdef K_T\nattribute vec2 lu;varying vec2 l;\n#endif\n#ifdef K_V\nattribute vec3 ca,cb;\n#endif\nvoid main(){u=uv;a=b=vec3(0.);\n#ifdef K_T\nl=lu;\n#endif\n#ifdef K_V\na=ca;b=cb;\n#endif\ngl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
        fragmentShader:'uniform vec3 c;uniform sampler2D map,lA,lB;uniform float kA,kB;varying vec2 u;varying vec3 a,b;\n#ifdef K_T\nvarying vec2 l;\n#endif\nvoid main(){vec4 q=vec4(c,1.);\n#ifdef HM\nq*=texture2D(map,u);\n#endif\n#ifdef AT\nif(q.a<.4)discard;\n#endif\n#ifdef K_T\nvec3 x=texture2D(lA,l).rgb,y=texture2D(lB,l).rgb;q.rgb*=x*x*8.*kA+y*y*8.*kB;\n#endif\n#ifdef K_V\nq.rgb*=a*a*8.*kA+b*b*8.*kB;\n#endif\ngl_FragColor=vec4(min(q.rgb*2.5,vec3(12.)),1.);}'});C.set(s,m)}else if(s.isMeshBasicMaterial)m.uniforms.c.value.copy(s.color);
      L.push([o,o.material,o.visible]);o.material=m});return()=>{for(const[o,m,v]of L){if(m)o.material=m;o.visible=v}}}
  hold(){for(const p of this.r.info.programs)if(!p.kept&&p.type!='ShaderMaterial'){p.kept=1;p.usedTimes++}}
  probes(hide=[]){const R=this.room;R.pr?.forEach(p=>p.rt.dispose());R.pr=[];const vis=hide.map(h=>h.visible);hide.forEach(h=>h.visible=false);
    const crt=new T.WebGLCubeRenderTarget(this.q=='low'&&!this.lite?32:64,{type:T.HalfFloatType,generateMipmaps:false}),cc=new T.CubeCamera(.05,60,crt),back=this.lite?this.plain():null;
    for(const p of R.j.probes){cc.position.set(...p);cc.updateMatrixWorld(true);cc.update(this.r,this.scene);const rt=this.pm.fromCubemap(crt.texture);R.pr.push({p:new T.Vector3(...p),rt,t:rt.texture})}
    crt.dispose();back?.();hide.forEach((h,i)=>h.visible=vis[i]);const c=R.pr[0]?.t;for(const k in R.mats){const m=R.mats[k];if(m.isMeshStandardMaterial&&!k.endsWith('|dyn')){m.envMap=c;m.envMapIntensity=1;m.needsUpdate=true}}
    for(const m of this.clones.values())m.dispose();this.clones.clear();clearInterval(this.dt);this.dk=1;this.lit(R.group,true)}
  dimTo(k){clearInterval(this.dt);let n=0,a=this.dk||1;this.dt=setInterval(()=>{const q=Math.min(1,++n/24),v=a+(k-a)*q;this.dk=v;for(const m of this.clones.values())m.envMapIntensity=(m.userData.e0??=m.envMapIntensity)*v;if(q>=1)clearInterval(this.dt)},50)}
  lit(o,dynOnly){const R=this.room;if(!R?.pr?.length)return;const w=new T.Vector3();
    const go=x=>{if(x.isMesh&&x.material?.isMeshStandardMaterial&&!x.userData.nolit){const src=x.userData.m0||x.material;if(src.defines?.LM_TEX||src.defines?.LM_VERT)return;x.userData.m0=src;x.userData.lp?w.copy(x.userData.lp):x.getWorldPosition(w);let b=0,bd=1e9;R.pr.forEach((p,i)=>{const d=p.p.distanceToSquared(w);if(d<bd){bd=d;b=i}});
      const k=src.uuid+b;let m=this.clones.get(k);if(!m){m=src.clone();if(!src.defines||!('P_' in src.defines)){}patch(m,'dyn');m.envMap=R.pr[b].t;m.envMapIntensity=src.envMapIntensity??1;m.userData={...m.userData,e0:m.envMapIntensity};m.envMapIntensity*=this.dk||1;this.clones.set(k,m)}x.material=m}x.children?.forEach(go)};go(o)}
  halo(L,U2){const n=Math.max(1,L.length),g=new T.BufferGeometry(),p=new Float32Array(n*3),d=new Float32Array(n*3);L.forEach((f,i)=>{p.set(f.p,i*3);d.set([f.s,f.k,f.g=='B'?1:0],i*3)});if(!L.length)p[1]=-90;g.setAttribute('position',new T.BufferAttribute(p,3));g.setAttribute('d',new T.BufferAttribute(d,3));
    const m=new T.Points(g,new T.ShaderMaterial({uniforms:{t:U.t,kA:U.kA,kB:U.kB,on:U2||{value:1}},transparent:true,depthWrite:false,blending:T.AdditiveBlending,vertexShader:'attribute vec3 d;uniform float vh,t,kA,kB,on;varying float a;void main(){vec4 v=modelViewMatrix*vec4(position,1.);v.z+=.12;gl_Position=projectionMatrix*v;float z=max(-v.z,.25);gl_PointSize=min(d.x*projectionMatrix[1][1]*vh*.5/z,420.);a=d.y*on*mix(kA,kB,d.z)*(1.+.06*sin(t*7.+position.x*31.))*smoothstep(.25,.9,z);}',fragmentShader:'varying float a;void main(){float r=length(gl_PointCoord-.5)*2.;float h=max(0.,1.-r);gl_FragColor=vec4(vec3(1.,.62,.26)*a*(h*h*.75+h*h*h*h*.6),1.);}'}));m.material.uniforms.vh=this.vh??={value:800};m.frustumCulled=false;m.renderOrder=6;m.raycast=()=>{};return m}
  mkFlames(j){const F=j.flames,g=new T.PlaneGeometry(1,1),n=Math.max(1,F.length),m=new T.InstancedMesh(g,new T.ShaderMaterial({uniforms:{t:U.t,kA:U.kA,kB:U.kB},transparent:true,depthWrite:false,blending:T.AdditiveBlending,
      vertexShader:`attribute vec4 fd;uniform float kA,kB;varying vec2 u;varying float s,k;void main(){u=uv;s=fd.x;k=mix(kA,kB,fd.z);vec3 c=(modelMatrix*instanceMatrix*vec4(0.,0.,0.,1.)).xyz;vec3 r=normalize(vec3(viewMatrix[0][0],viewMatrix[1][0],viewMatrix[2][0])),up=normalize(vec3(viewMatrix[0][1],viewMatrix[1][1],viewMatrix[2][1]));vec3 p=c+r*position.x*.17*fd.y+up*position.y*.17*fd.y;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
      fragmentShader:`uniform float t;varying vec2 u;varying float s,k;void main(){vec2 p=(u-.5)*vec2(1.,1.);float f=sin(t*7.+s*17.)*.5+sin(t*11.3+s*31.)*.3+sin(t*3.1+s*7.)*.4;p.x+=f*.012*smoothstep(-.1,.25,p.y);float y=p.y+.11;float w=.052*(1.-smoothstep(.0,.30+.02*f,y))*smoothstep(-.03,.05,y);float b=smoothstep(w,w*.35,abs(p.x))*step(.0001,w);float core=smoothstep(w*.62,0.,abs(p.x))*smoothstep(-.02,.05,y)*(1.-smoothstep(.05,.2,y));
vec3 c=mix(vec3(1.,.35,.06),vec3(1.,.72,.3),smoothstep(.22,.0,y))*b*2.2+vec3(1.,.9,.65)*core*2.6+vec3(.1,.25,1.)*b*smoothstep(.03,-.02,y)*.6;float h=exp(-dot(p,p)*26.)*.10+exp(-dot(p,p)*110.)*.14;float e=smoothstep(.5,.35,length(p));c+=vec3(1.,.5,.18)*h*e*(1.+.08*f);gl_FragColor=vec4(c*k,1.);}`}),n);
    const fd=new Float32Array(n*4),M=new T.Matrix4();F.forEach((f,i)=>{M.setPosition(...f.p);m.setMatrixAt(i,M);fd[i*4]=(i*.618)%1;fd[i*4+1]=f.s;fd[i*4+2]=f.g=='B'?1:0});if(!F.length)M.setPosition(0,-50,0),m.setMatrixAt(0,M);g.setAttribute('fd',new T.InstancedBufferAttribute(fd,4));m.frustumCulled=false;m.renderOrder=5;return m}
  mkFire(f){const G=new T.Group();const mt=new T.ShaderMaterial({uniforms:{t:U.t,k:f.g=='B'?U.kB:U.kA},transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending,vertexShader:'varying vec2 u;varying float o;void main(){u=uv;vec4 w=modelMatrix*vec4(position,1.);o=modelMatrix[3].z*3.+modelMatrix[3].x;gl_Position=projectionMatrix*viewMatrix*w;}',
      fragmentShader:`uniform float t,k;varying vec2 u;varying float o;float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
void main(){vec2 p=u;p.x=(p.x-.5)*2.;float a=n(vec2(p.x*2.6+o,p.y*2.4-t*1.5))*.6+n(vec2(p.x*5.5-o,p.y*5.-t*2.6))*.3+n(vec2(p.x*11.,p.y*9.-t*4.))*.14;float s=a*1.25-(p.y*1.15)-abs(p.x)*abs(p.x)*.75+.12;float f=smoothstep(.05,.42,s)*smoothstep(0.,.07,p.y)*smoothstep(1.,.8,abs(p.x));vec3 c=mix(vec3(.9,.16,.02),vec3(1.,.62,.18),smoothstep(.1,.5,s));c=mix(c,vec3(1.,.88,.55),smoothstep(.45,.8,s));gl_FragColor=vec4(c*f*1.5*k,1.);}`});
    for(const[z,w,h]of[[-.08,.95,.62],[.03,.8,.5],[.12,.62,.36]]){const m=new T.Mesh(new T.PlaneGeometry(w*f.s,h*f.s),mt);m.position.set(0,h*f.s/2-.1,z);G.add(m)}G.position.set(...f.p);G.rotation.y=f.r+Math.PI;G.traverse(o=>o.renderOrder=4);return G}
  mkAir(R){const j=R.j,s=j.info.size||[10,10,5],n=260,p=new Float32Array(n*3),q=new Float32Array(n);for(let i=0;i<n;i++){p[i*3]=(Math.random()-.5)*s[0]*.95;p[i*3+1]=Math.random()*Math.min(4,s[2]);p[i*3+2]=(Math.random()-.5)*s[1]*.95;q[i]=Math.random()}
    const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(p,3));g.setAttribute('q',new T.BufferAttribute(q,1));const col=j.info.dust||[1,.75,.5];
    const m=new T.Points(g,new T.ShaderMaterial({uniforms:{t:U.t,c:{value:new T.Color(...col)},h:{value:1}},transparent:true,depthWrite:false,blending:T.AdditiveBlending,vertexShader:'attribute float q;uniform float t;varying float a;void main(){vec3 p=position;p.x+=sin(t*.11+q*40.)*.3;p.y+=sin(t*.07+q*90.)*.25;p.z+=cos(t*.09+q*70.)*.3;vec4 v=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*v;gl_PointSize=clamp('+(this.lite?'16.':'9.')+'/-v.z*(.6+q),1.,'+(this.lite?'11.':'7.')+');a=(.5+.5*sin(t*.6+q*60.))*smoothstep(.5,1.6,-v.z)*'+(this.lite?'.8':'.34')+';}',fragmentShader:'uniform vec3 c;varying float a;void main(){float d=length(gl_PointCoord-.5);gl_FragColor=vec4(c*a*smoothstep(.5,.1,d),1.);}'}));m.frustumCulled=false;R.group.add(m);
    for(const w of j.info.win||[]){const k=70,a=new Float32Array(k*3);for(let i=0;i<k;i++){a[i*3]=(Math.random()-.5)*w.w*1.3;a[i*3+1]=Math.random()*w.h;a[i*3+2]=Math.random()*.28}
      const G=new T.BufferGeometry();G.setAttribute('position',new T.BufferAttribute(a,3));const S=new T.Points(G,new T.ShaderMaterial({uniforms:{t:U.t,H:{value:w.h}},transparent:true,depthWrite:false,vertexShader:'uniform float t,H;varying float a;void main(){vec3 p=position;float s=fract(p.x*43.7+p.z*9.);p.y=mod(p.y-t*(.10+.12*s),H)-H*.5;p.x+=sin(t*.5+s*30.)*.05;vec4 v=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*v;gl_PointSize=clamp(16./-v.z*(.5+s),1.,9.);a=.75;}',fragmentShader:'varying float a;void main(){float d=length(gl_PointCoord-.5);gl_FragColor=vec4(vec3(.75,.85,1.)*.9,a*smoothstep(.5,.15,d));}'}));S.position.set(...w.p);S.rotation.y=w.r;S.frustumCulled=false;R.group.add(S);
      const L=3.4,gg=new T.PlaneGeometry(1,1,1,1);const sm=new T.ShaderMaterial({uniforms:{t:U.t,k:U.kA},transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending,vertexShader:'varying vec2 u;varying float d,e;void main(){u=uv;vec4 v=modelViewMatrix*vec4(position,1.);d=-v.z;e=abs(dot(normalize(normalMatrix*vec3(0.,0.,1.)),normalize(v.xyz)));gl_Position=projectionMatrix*v;}',fragmentShader:'uniform float k;varying vec2 u;varying float d,e;void main(){float a=smoothstep(.12,.6,e)*smoothstep(0.,.45,u.x)*smoothstep(1.,.55,u.x)*pow(u.y,1.6)*smoothstep(1.,.62,u.y)*.075*smoothstep(.3,1.8,d);gl_FragColor=vec4(vec3(.45,.62,1.)*a*k,1.);}'});
      if(!j.info.nobeam)for(let i=0;i<4;i++){const m=new T.Mesh(gg,sm),b=new T.Object3D();m.scale.set(w.w*.85,L,1);b.position.set(...w.p);b.rotation.y=w.r+Math.PI;b.rotation.order='YXZ';m.rotation.x=-(.95);m.position.set((i-1.5)*.04,w.h*.12+i*.16-L*.32,.5+L*.38+i*.02);b.add(m);m.renderOrder=6;R.group.add(b)}}}
  warm(){const R=this.room,L=[],add=this.keep||[];R.group.traverse(o=>{L.push([o,o.visible,o.frustumCulled]);o.visible=true;o.frustumCulled=false});
    if(!this.keep){for(const n of['brass','glass']){const m=mats[n].clone();patch(m,'dyn');m.envMap=R.pr?.[0]?.t;m.transparent=true;add.push(m)}{let q;R.group.traverse(o=>{if(!q&&o.material?.isMeshStandardMaterial&&o.material.map?.isCanvasTexture)q=o.material});if(q)for(const e of[0,1]){const m=q.clone();patch(m,'dyn');m.envMap=R.pr?.[0]?.t;m.transparent=true;if(e){m.emissiveMap=m.map;m.emissive=new T.Color(1,1,1)}add.push(m)}}this.keep=add}
    const g=new T.SphereGeometry(.01,8,6),M=add.map((m,i)=>{const o=new T.Mesh(g,m);o.position.set(i*.03,0,-.5);this.cam.add(o);return o});
    this.r.setViewport(0,0,8,8);this.frame(0);this.r.setViewport(0,0,innerWidth,innerHeight);const gl=this.r.getContext();gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array(4));this.hold();M.forEach(o=>this.cam.remove(o));g.dispose();for(const[o,v,f]of L){o.visible=v;o.frustumCulled=f}}
  bin(m){if(this.lite&&m.isShaderMaterial){const P=this.pool??=new Map(),k=m.vertexShader+m.fragmentShader+JSON.stringify(m.defines||{})+m.side+m.blending;if(!P.has(k)){P.set(k,m);if(m.uniforms.map)m.uniforms.map.value=null;return}if(P.get(k)==m)return}m.dispose()}
  drop(R){this.pc?.forEach(m=>this.bin(m));this.pc?.clear();R.pr?.forEach(p=>p.rt.dispose());R.disp.forEach(d=>{d.dispose();if(d.isTexture&&d.image?.close)d.image.close()});const own=new Set(Object.values(mats));R.group.traverse(o=>{if(o.isInstancedMesh)o.dispose();o.geometry?.dispose();for(const m of[o.material,o.userData.m0].flat()){if(!m?.isMaterial)continue;for(const k of['map','emissiveMap','alphaMap'])if(m[k]?.isCanvasTexture)m[k].dispose();if(!own.has(m))this.bin(m)}})}
  frame(dt){U.t.value+=dt;const t=U.t.value;U.flick.value=1+.035*Math.sin(t*6.3)+.03*Math.sin(t*9.7+1.)+.025*Math.sin(t*2.1);this.sf=(this.sf||0)+1;this.r.info.reset();this.out.uniforms.t.value=t%100;if(this.lite){const o=this.out.uniforms,v=1-o.fade.value;this.r.toneMappingExposure=o.ex.value;if(v!==this.fdv){this.fdv=v;(this.fdel??=document.getElementById('fd')).style.opacity=v;this.fdel.style.display=v>.001?'':'none'}this.r.render(this.scene,this.cam)}else this.comp.render(dt)}
}
