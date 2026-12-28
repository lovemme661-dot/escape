// fx.js (수도고 새 엔진 v1: 고가 위에는 낙엽 없음) — JRD.FX: 차와 거리가 서로 주고받는 것. 드로콜 최대 3(모두 로딩 때 만들어 두고 자리만 바꾼다, 달리는 동안 새로 만들지 않는다).
//   ① 바닥(1): 차마다 닿는 그늘 + 해 그림자(차 모양 상자를 해 쪽으로 훑어 구한다. 건물 그늘 속에서는 사라진다) + 브레이크등·깜빡이·전조등이 길에 번진 빛 + 등 둘레 빛무리. 예전 동그란 그림자(차마다 1콜)를 대신한다.
//   ② 알갱이(1): 낙엽(차가 지나가면 떠올라 뒤쪽 두 소용돌이에 말린다) · 타이어 연기 · 눈가루 · 불꽃.
//   ③ 바퀴 자국(1): 급제동 자국, 눈길 자국.
//   카메라는 건드리지 않는다. 빛은 켜지고 꺼질 때 0.1초쯤 걸려 번쩍이지 않는다.
(function () {
  'use strict';
  var F = JRD.FX = { on: false }, T, Q, night = false, city = null, scene = null, G = null, GA, GB, GC, nG = 0, time = 0, list = [], tmp = {};
  var NG = 48;
  // ───────── ① 바닥 ─────────
  function ground() {
    var g = new THREE.InstancedBufferGeometry(), p = [], id = [], i, k, C = [[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]]; for (i = 0; i < 5; i++) for (k = 0; k < 6; k++) { p.push(C[k][0], C[k][1], 0); id.push(i); }
    g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('id', new THREE.Float32BufferAttribute(id, 1));
    var at = function (n, s) { var a = new THREE.InstancedBufferAttribute(new Float32Array(NG * s), s); a.setUsage(THREE.DynamicDrawUsage); g.setAttribute(n, a); return a; }; GA = at('gA', 4); GB = at('gB', 4); GC = at('gC', 4); g.instanceCount = 0;
    var U = JRD.CARP.uni, B = JRD.BAKE.uni, m = new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4, side: THREE.DoubleSide,
      uniforms: { sun: U.sun, sunC: U.sunC, ambC: U.ambC, bkT: B.bkT, bkM: B.bkM },
      // gA 자리·방향 / gB 반길이·반폭·키·물매 / gC 브레이크·왼·오른 깜빡이·전조등(음수 = 내 차: 길 빛은 도시 셰이더가 그린다)
      vertexShader: ['uniform vec3 sun; in vec4 gA, gB, gC; in float id; out vec2 vl, vq; flat out vec4 vB, vC; flat out vec3 vS; out vec3 vW; flat out float vI;', 'void main() { float c = cos(gA.w), s = sin(gA.w); vec3 p; vl = vq = position.xy; vB = gB; vC = gC; vI = id; vS = vec3(0.); vec2 fw = vec2(-s, -c);',
        ' if (id < .5) { vec2 e = -sun.xz / max(sun.y, .3); vS = vec3(e.x * c - e.y * s, e.x * s + e.y * c, 1.); vec2 S = vS.xy * gB.z, lo = -vec2(gB.y, gB.x) - .55 + min(S, 0.), hi = vec2(gB.y, gB.x) + .55 + max(S, 0.);', '#ifdef NIGHT', '  lo = -vec2(gB.y, gB.x) - vec2(1.7, .55); hi = -lo; hi.y += 4.2; if (gC.w > 0.) { lo.y -= 15.; lo.x -= 2.; hi.x += 2.; }', '#endif',
        '  if (gC.x > .01) { hi.y = max(hi.y, gB.x + 5.5); lo.x -= 1.2; hi.x += 1.2; } if (gC.y + gC.z > .01) { lo -= vec2(1.6, 1.); hi += vec2(1.6, 1.); }',
        '  vl = mix(lo, hi, position.xy * .5 + .5); p = vec3(vl.x, .008 + .001 * abs(vl.y) - vl.y * gB.w, vl.y); }',
        ' else { float bk = id < 2.5 ? 1. : -1., sd = mod(id, 2.) < .5 ? 1. : -1.; p = vec3(sd * (gB.y - .16), min(.78, gB.z * .5) - bk * gB.x * gB.w, bk * (gB.x + .02)); }',
        ' vec3 w = gA.xyz + vec3(p.x * c + p.z * s, p.y, -p.x * s + p.z * c); vW = w; vec4 v = viewMatrix * vec4(w, 1.); if (id < .5) v.xyz *= 1. - .03 / max(1., length(v.xyz));',   // 눈 쪽으로 3cm 당겨 그린다(보이는 자리는 같다): 물매가 바뀌는 길에서 그림자가 길 밑으로 파고들지 않게
        ' if (id > .5) { vec3 e = normalize(cameraPosition - w); float bk = id < 2.5 ? 1. : -1., f = smoothstep(.05, .5, -bk * dot(vec2(e.x, e.z), fw)), I, sg = mod(id, 2.) < .5 ? gC.z : gC.y; vec3 col = bk > 0. ? vec3(1., .10, .05) : vec3(1., .93, .80);', '#ifdef NIGHT', '  I = bk > 0. ? .30 + .55 * gC.x : (abs(gC.w) > .01 ? .85 : 0.);', '#else', '  I = bk > 0. ? .42 * gC.x : 0.;', '#endif',
        '  if (sg > I) { col = vec3(1., .52, .08); I = sg * .8; } vS = col * I * f; float r = (.26 + .010 * -v.z) * step(.004, I * f); v.xyz += normalize(-v.xyz) * .5; v.xy += position.xy * r; }', ' gl_Position = projectionMatrix * v; }'].join('\n'),
      fragmentShader: ['precision highp float; uniform sampler2D bkT; uniform vec4 bkM; uniform vec3 sunC, ambC; in vec2 vl, vq; flat in vec4 vB, vC; flat in vec3 vS; in vec3 vW; flat in float vI; out vec4 o;',
        'float ov(vec2 p, vec2 d, vec2 h, float y0, float y1) { vec2 iv = 1. / (d + vec2(1e-4)), a = (-h - p) * iv, b = (h - p) * iv, n = min(a, b), f = max(a, b); return smoothstep(-.03, .26, min(min(f.x, f.y), y1) - max(max(n.x, n.y), y0)); }',
        'void main() { if (vI > .5) { float r = dot(vl, vl), g = max(0., 1. - r); g *= g; o = vec4(vS * (g * g * .55 + smoothstep(.06, .0, r) * .5), 0.); return; }',
        // v5: 차 밑은 중간(.5), 차 폭 +20 cm 안에서 사라지고, 타이어가 닿는 자리만 좁고 진하게
        ' vec2 hb = vB.yx; vec2 d = max(abs(vl) - hb + vec2(.14, .24), 0.); float ao = .50 * (1. - smoothstep(0., .34, length(d))); vec2 wp = vec2((abs(vl.x) - hb.x + .15) / .15, (abs(vl.y) - hb.y * .59) / .24); float tr = max(0., 1. - dot(wp, wp)); ao = max(ao, .90 * min(1., tr * 1.8));',
        ' vec3 L = vec3(0.); float al = min(ao, .90);', '#ifdef NIGHT', ' al *= .72;', '#endif',
        '#ifndef NIGHT', ' float sv = SUNV; float ss = max(ov(vl, -vS.xy, hb * vec2(.97, .97), .28, vB.z * .56), ov(vl + vec2(0., 0.), -vS.xy, hb * vec2(.80, .62), vB.z * .5, vB.z * .97)); float dk = 1. - sqrt(dot(ambC, vec3(.33)) / dot(ambC + sunC * .72, vec3(.33))); al = 1. - (1. - al) * (1. - ss * sv * dk * .55);', '#endif',
        '#ifndef NIGHT', ' if (vC.x + vC.y + vC.z < .01) { o = vec4(0., 0., 0., al); return; }', '#endif', ' float z = vl.y - hb.y, bx = abs(vl.x) - hb.x + .2, lx = vl.x / (hb.x + .5), tail = smoothstep(-.4, 1.9, z + .35 * (1. - lx * lx)) * exp(-z * z * .13) * exp(-lx * lx * lx * lx * .5) * exp(-max(bx, 0.) * max(bx, 0.) * .8);',
        '#ifdef NIGHT', ' L += vec3(.62, .045, .025) * tail * (.09 + .20 * vC.x); float K = .9;', '#else', ' L += vec3(.50, .035, .02) * tail * vC.x * .09; float K = .5;', '#endif',
        ' { vec2 q = vec2(vl.x + hb.x, abs(vl.y) - hb.y), r = vec2(vl.x - hb.x, q.y); L += vec3(.72, .34, .04) * K * (vC.y * exp(-dot(q, q) * .75) + vC.z * exp(-dot(r, r) * .75)); }',
        '#ifdef NIGHT', ' if (vC.w > 0.) { float f = -vl.y - hb.y, u = f + 1.6; vec2 b = vec2(abs(vl.x) - .55, 0.); float w = b.x / (u * .30 + .15); L += vec3(.58, .55, .46) * smoothstep(-.1, 2.2, f) * exp(-f * .17) * exp(-w * w * 1.4) * smoothstep(15., 10., f) * vC.w; }', '#endif',
        ' vec2 ed = smoothstep(vec2(1.), vec2(.55), abs(vq)); o = vec4(L * ed.x * smoothstep(1., .8, abs(vq.y)) * (1. - al * .6), al); }'].join('\n'), defines: night ? { NIGHT: 1 } : {} });
    var CL = JRD.SHUTO && JRD.SHUTO.carLight; if (CL && CL.t.value) { m.uniforms.dkW = CL.t; m.uniforms.dkWM = CL.m; m.fragmentShader = m.fragmentShader.replace('SUNV', 'texture(dkW, (vW.xz - dkWM.xy) * dkWM.zw).r').replace('uniform sampler2D bkT;', 'uniform sampler2D bkT, dkW; uniform vec4 dkWM;'); } else m.fragmentShader = m.fragmentShader.replace('SUNV', 'texture(bkT, (vW.xz - bkM.xy) * bkM.zw).r');
    G = new THREE.Mesh(g, m); G.frustumCulled = false; G.matrixAutoUpdate = false; G.renderOrder = .5; scene.add(G);
  }
  function car(x, y, z, yaw, D, slope, st, brake, bl, br, head, dt) {
    var ce = JRD.main.get().camera, cw = ce.matrixWorld.elements, cp = ce.position; if (nG >= NG || (cp.x - x) * -cw[8] + (cp.z - z) * -cw[10] > D.length / 2 + (night ? 14 : 1.5)) return;   /* 화면 뒤에 있는 차는 건너뛴다 */
    var i = nG++ * 4, k = Math.min(1, dt * 14), w = JRD.GAME && JRD.GAME.x;
    st.b = (st.b || 0) + ((brake ? 1 : 0) - (st.b || 0)) * k; st.l = (st.l || 0) + ((bl ? 1 : 0) - (st.l || 0)) * k; st.r = (st.r || 0) + ((br ? 1 : 0) - (st.r || 0)) * k;
    GA.array[i] = x; GA.array[i + 1] = y; GA.array[i + 2] = z; GA.array[i + 3] = yaw; GB.array[i] = D.length / 2; GB.array[i + 1] = D.width / 2; GB.array[i + 2] = D.height || 1.6; GB.array[i + 3] = Math.tan(slope || 0); GC.array[i] = st.b < .01 ? 0 : st.b; GC.array[i + 1] = st.l < .01 ? 0 : st.l; GC.array[i + 2] = st.r < .01 ? 0 : st.r; GC.array[i + 3] = head;
  }

  // ───────── ② 알갱이 ─────────
  var PM = null, PA, PB, NL = 0, NP = 0, L = [], PF = [], pi = 0, emitT = 0, snowT = 0, prevV = 0, dec = 0, hardOn = 0, R = null;
  var LEAF = { tokyo: 'vec3(.30, .39, .14), vec3(.56, .55, .26), vec3(.40, .33, .17)', osaka: 'vec3(.80, .62, .12), vec3(.72, .52, .10), vec3(.66, .62, .22)' };
  function particles() {
    var leaf = city === 'sapporo' || !city || JRD.SHUTO ? 0 : 1, lo = Q.name === 'low', mi = Q.name === 'mid', i; NL = leaf ? lo ? 220 : mi ? 420 : 640 : 0; NP = lo ? 44 : mi ? 84 : 120; var N = NL + NP, g = new THREE.InstancedBufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute([-.5, -.5, 0, .5, -.5, 0, .5, .5, 0, -.5, .5, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); PA = new THREE.InstancedBufferAttribute(new Float32Array(N * 4), 4); PB = new THREE.InstancedBufferAttribute(new Float32Array(N * 4), 4); PA.setUsage(THREE.DynamicDrawUsage); PB.setUsage(THREE.DynamicDrawUsage); g.setAttribute('iA', PA); g.setAttribute('iB', PB); g.instanceCount = N;
    var U = JRD.CARP.uni, B = JRD.BAKE.uni;
    // iA 자리·크기 / iB 도는 각·뒤집힌 각·종류(0 잎 1 연기 2 눈가루 3 불꽃)+색 번호·투명도
    var m = new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, uniforms: { bkT: B.bkT, bkM: B.bkM, nlT: U.nlT, sunC: U.sunC, ambC: U.ambC, hl: U.hl }, defines: night ? { NIGHT: 1 } : {},
      vertexShader: ['uniform sampler2D bkT, nlT; uniform vec4 bkM, hl; uniform vec3 sunC, ambC; in vec4 iA, iB; out vec2 u; flat out float k; flat out vec4 col;', 'void main() { k = floor(iB.z); float f = fract(iB.z) * 4.; u = position.xy * 2.; vec3 w = iA.xyz, l; vec2 uv = (w.xz - bkM.xy) * bkM.zw;',
        '#ifdef NIGHT', ' vec3 n = textureLod(nlT, uv, 0.).rgb; l = n * n * 1.5 + ambC * .5; { vec2 cr = w.xz - hl.xy; float cf = dot(cr, hl.zw), cs = abs(dot(cr, vec2(-hl.w, hl.z))); l += vec3(1.6, 1.5, 1.2) * smoothstep(1.5, 6., cf) * exp(-cf * .05) * smoothstep(.5, .1, cs / (abs(cf) + 2.5)); }', '#else', ' vec4 b = textureLod(bkT, uv, 0.); l = ambC * (.3 + .7 * b.b) + sunC * b.r * .75;', '#endif',
        ' vec3 a = vec3(1.); float al = iB.w;', ' if (k < .5) { ' + (leaf ? 'vec3 pal[3] = vec3[3](' + LEAF[city] + '); a = pal[int(f)];' : '') + ' a *= a * (.9 + .5 * fract(f)); float c = cos(iB.x), s = sin(iB.x), d = cos(iB.y), e = sin(iB.y); vec3 p = vec3(position.x * d, position.x * e, position.y) * iA.w * vec3(1., 1., 1.25); w += vec3(p.x * c + p.z * s, p.y + abs(e) * iA.w * .5, -p.x * s + p.z * c); l *= .8 + .4 * abs(d); gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.); }',
        ' else { vec4 v = viewMatrix * vec4(w, 1.); float c = cos(iB.x), s = sin(iB.x); v.xy += mat2(c, s, -s, c) * position.xy * iA.w; gl_Position = projectionMatrix * v; a = k < 1.5 ? vec3(1.05, 1.05, 1.08) : k < 2.5 ? vec3(.92, .95, 1.) : vec3(3., 2.2, 1.); if (k > 2.5) l = vec3(1.); }',
        ' if (al < .004) gl_Position = vec4(2., 2., 2., 1.); vec3 c0 = a * l; col = vec4(sqrt(min(c0 / (1. + .2 * c0), 1.)), al); }'].join('\n'),
      fragmentShader: ['precision highp float; in vec2 u; flat in float k; flat in vec4 col; out vec4 o;', 'void main() { float a; vec3 c = col.rgb; if (k < .5) {', city === 'osaka' ? ' float y = u.y * .5 + .5, r = length(vec2(u.x, u.y + .9)); a = step(abs(u.x), y * 1.15 + .06) * step(r, 1.75) * step(.06 * step(.35, y), abs(u.x) + .02); c *= .85 + .25 * step(.5, fract(u.x / (y + .3) * 4.));' : ' float w = .62 * (1. - u.y * u.y) * (1. - .25 * u.y); a = step(abs(u.x), w + .02); c *= .82 + .3 * smoothstep(.0, .12, abs(u.x)); ',
        ' if (a < .5) discard; } else { float r = dot(u, u), n = sin(u.x * 5. + col.a * 9.) * sin(u.y * 4.3 + 1.7) * .22; a = max(0., 1. - r - n * r) * smoothstep(1., .45, r); a *= a; } a *= col.a; o = vec4(c * a, a); }'].join('\n') });
    PM = new THREE.Mesh(g, m); PM.frustumCulled = false; PM.matrixAutoUpdate = false; PM.renderOrder = 3; scene.add(PM);
    R = JRD.rng(515); L = []; PF = []; for (i = 0; i < NL; i++) L.push({ x: 0, y: 0, z: 0, gy: 0, vx: 0, vy: 0, vz: 0, a: 0, b: 0, wa: 0, wb: 0, s: 1e9, air: false, sz: .055 + R() * .04, c: R() }); for (i = 0; i < NP; i++) PF.push({ t: 9, life: 1, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, s0: 0, s1: 0, al: 0, k: 1, r: 0, w: 0 });
  }
  // 잎 자리: 길가 배수구 쪽에 뭉치고, 일부는 차로 사이 줄에 남는다(바퀴가 다니는 자리는 비어 있다)
  // 절반은 24m 마다 모인 낙엽 더미(대개 내가 달리는 차로): 밟고 지나가면 와르르 흩어진다
  function hash(a) { a = Math.sin(a * 127.1) * 43758.5; return a - Math.floor(a); }
  function lay(o, s) { var len = T.length, w, q = R(), pile = q > .5, pk = Math.round(s / 24), g = function () { return (R() + R() + R() - 1.5) * 1.35; }; if (pile) s = pk * 24 + (hash(pk) - .5) * 9 + g() * 1.5; var clump = .55 + .45 * Math.sin(s * .21) * Math.sin(s * .067 + 1.); s = ((s % len) + len) % len; T.sample(s, tmp); w = tmp.width || 7; var n = T.lanesAt ? T.lanesAt(w) : 2, l; if (q < .38) l = (w / 2 - .12 - Math.pow(R(), 2.2) * .9) * (R() < .72 ? 1 : -1); else l = -w / 2 + w * (1 + (R() * (n - 1) | 0)) / n + (R() - .5) * .8; if (q > .42) l = (R() - .5) * (w - .6); if (pile) l = JRD.clamp(hash(pk + .3) < .7 ? JRD.car.state.lat + (hash(pk + .7) - .5) * 1.4 : T.laneAt ? T.laneAt(w, hash(pk + .5) * n | 0) : 0, -w / 2 + 1, w / 2 - 1) + g();
    o.s = s; o.x = tmp.x + tmp.nx * l; o.z = tmp.z + tmp.nz * l; o.gy = o.y = tmp.y + .075; o.vx = o.vy = o.vz = o.wa = o.wb = 0; o.a = R() * 6.28; o.b = (R() - .5) * .5; o.air = false; o.hide = !pile && R() > clump + .35 || city === 'tokyo' && q > .3 && q < .62 || cross(s); }
  // 네거리 가운데에는 잎이 쌓이지 않는다(차가 늘 쓸고 지나간다)
  function cross(s) { var X = JRD.CITY.ixs(), i, d, len = T.length; for (i = 0; i < X.length; i++) { d = s - X[i].s; d -= Math.round(d / len) * len; if (Math.abs(d) < X[i].z + 3) return true; } return false; }
  function blow(o, c, dt) { // c: 차 {x,z,vx,vz,sin,cos,hl,hw,v}
    var dx = o.x - c.x, dz = o.z - c.z, f = -dx * c.sn - dz * c.cs, r = dx * c.cs - dz * c.sn; if (f > c.hl + 1.2 || f < -c.hl - 6.5) return false; var ar = Math.abs(r); if (ar > c.hw + 2.1) return false;
    var v = Math.min(1.5, c.v / 11), h = Math.exp(-Math.max(0, o.y - o.gy) * .7), sd = r < 0 ? -1 : 1, ax, up, al;
    if (f > -c.hl) { var e = Math.exp(-Math.pow(Math.max(0, ar - c.hw * .8), 2) * 1.5); ax = sd * 15 * e; up = 26 * e * (.45 + o.c); al = Math.max(0, c.v * .6 - (-o.vx * c.sn - o.vz * c.cs)) * 5 * e / Math.max(.3, v * h); }   // 앞머리와 옆: 밀려 나가며 뜬다
    else { var bk = (-f - c.hl) / 6.5, e2 = Math.exp(-ar * .5) * (1 - bk), top = o.y - o.gy > .75; ax = sd * (top ? 9 : -16) * e2; up = (ar < c.hw * .7 ? 30 : -3) * e2 * (.5 + o.c); al = Math.max(0, c.v * .78 * (.55 + .45 * o.c) - (-o.vx * c.sn - o.vz * c.cs)) * 6.5 * e2 / Math.max(.3, v * h); }   // 뒤: 아래에서 빨려 들어와 가운데로 솟고 위에서 벌어지는 두 소용돌이
    ax *= v * h; up *= v * h; al *= v * h; if (Math.abs(ax) + up < .5) return false; o.vx += (ax * c.cs - al * c.sn) * dt; o.vz += (-ax * c.sn - al * c.cs) * dt; o.vy += up * dt; o.wa += (o.c - .5) * 60 * v * dt; o.wb += (6 + 16 * o.c) * v * dt * 3; if (!o.air && o.vy > .25) { o.air = true; o.wb = 5 + 7 * o.c; } return true; }
  var CV = [], cn = 0; for (var q0 = 0; q0 < 8; q0++) CV.push({});
  function gust(x, y, z, yaw, v, D) { if (cn >= CV.length || Math.abs(v) < 2.2) return; var c = CV[cn++]; c.x = x; c.y = y; c.z = z; c.sn = Math.sin(yaw); c.cs = Math.cos(yaw); c.v = Math.abs(v); c.hl = D.length / 2; c.hw = D.width / 2; c.D = D; }
  function leaves(dt, S) {
    var i, j, o, d, len = T.length, k, wx = .35 * Math.sin(time * .7), wz = .3 * Math.cos(time * .53);
    for (i = 0; i < NL; i++) { o = L[i]; d = o.s - S.s; d -= Math.round(d / len) * len;
      if (o.s > 1e8) { lay(o, S.s - 13 + 76 * i / NL); } else if (d < -14 && !(o.air && d > -30)) lay(o, S.s + 58 + R() * 9); else if (d > 78) lay(o, S.s - 8 - R() * 5);
      if (!o.hide) { for (j = 0; j < cn; j++) blow(o, CV[j], dt);
        if (o.air) { k = Math.exp(-1.35 * dt); o.vx = wx + (o.vx - wx) * k; o.vz = wz + (o.vz - wz) * k; o.vy += (-2.9 - o.vy * 2.4) * dt; o.x += (o.vx + Math.sin(o.b) * .5) * dt; o.z += (o.vz + Math.cos(o.a) * .3) * dt; o.y += o.vy * dt; o.a += o.wa * dt; o.b += o.wb * dt; o.wa *= 1 - dt; if (o.y < o.gy) { o.y = o.gy; o.vy = 0; if (Math.abs(o.vx) + Math.abs(o.vz) < 1.2) o.air = false; else { o.vx *= .9; o.vz *= .9; } } }
        else if (o.vx || o.vz) { k = Math.exp(-5 * dt); o.vx *= k; o.vz *= k; o.x += o.vx * dt; o.z += o.vz * dt; o.vy = 0; var bb = Math.round(o.b / Math.PI) * Math.PI + (o.c - .5) * .5; o.b += (bb - o.b) * Math.min(1, dt * 7); if (Math.abs(o.vx) + Math.abs(o.vz) < .03) o.vx = o.vz = 0; } }
      j = i * 4; PA.array[j] = o.x; PA.array[j + 1] = o.y; PA.array[j + 2] = o.z; PA.array[j + 3] = o.sz; PB.array[j] = o.a; PB.array[j + 1] = o.b; PB.array[j + 2] = o.c * .7; PB.array[j + 3] = o.hide ? 0 : 1; }
  }
  function puff(x, y, z, vx, vy, vz, s0, s1, al, life, k) { if (!NP) return; var o = PF[pi = (pi + 1) % NP]; o.t = 0; o.life = life; o.x = x; o.y = y; o.z = z; o.vx = vx; o.vy = vy; o.vz = vz; o.s0 = s0; o.s1 = s1; o.al = al; o.k = k; o.r = R() * 6.28; o.w = (R() - .5) * 1.6; }
  F.puff = puff; F.flying = function () { return L.filter(function (o) { return o.air && !o.hide; }).length; };
  function puffs(dt) { var i, o, j, u, k = Math.exp(-2.2 * dt); for (i = 0; i < NP; i++) { o = PF[i]; j = (NL + i) * 4; if (o.t >= o.life) { if (PB.array[j + 3]) PB.array[j + 3] = 0; continue; } o.t += dt; u = Math.min(1, o.t / o.life); o.vx *= k; o.vz *= k; o.vy = o.k === 3 ? o.vy - 7 * dt : o.vy * k; o.x += o.vx * dt; o.y += o.vy * dt; o.z += o.vz * dt; o.r += o.w * dt;
      PA.array[j] = o.x; PA.array[j + 1] = o.y; PA.array[j + 2] = o.z; PA.array[j + 3] = o.s0 + (o.s1 - o.s0) * Math.sqrt(u); PB.array[j] = o.r; PB.array[j + 1] = 0; PB.array[j + 2] = o.k; PB.array[j + 3] = o.al * Math.min(1, o.t * 14) * (1 - u) * (1 - u * .3); } }

  // ───────── ③ 바퀴 자국 ─────────
  var TM = null, TP, TA, NT = 0, ti = 0, last = [null, null], lastA = 0, trailT = 0;
  function trails() { NT = Q.name === 'low' ? 90 : Q.name === 'mid' ? 160 : 260; var g = new THREE.BufferGeometry(); TP = new THREE.BufferAttribute(new Float32Array(NT * 18), 3); TA = new THREE.BufferAttribute(new Float32Array(NT * 18), 3); TP.setUsage(THREE.DynamicDrawUsage); TA.setUsage(THREE.DynamicDrawUsage); TP.array.fill(-900); g.setAttribute('position', TP); g.setAttribute('ta', TA);
    var U = JRD.CARP.uni, B = JRD.BAKE.uni, sn = city === 'sapporo'; TM = new THREE.Mesh(g, new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2, side: THREE.DoubleSide, uniforms: { uT: { value: 0 } },
      vertexShader: 'uniform float uT; in vec3 ta; out vec3 v; out vec3 w; void main() { v = vec3(ta.xy, ta.y * (1. - smoothstep(' + (sn ? '9., 16.' : '25., 60.') + ', uT - ta.z))); w = position; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.); }',
      fragmentShader: 'precision highp float; in vec3 v; in vec3 w; out vec4 o; void main() { float e = 1. - v.x * v.x, tr = .72 + .28 * step(.0, sin((v.x + 1.) * 9.42)); float n = fract(sin(dot(floor(w.xz * 34.), vec2(12.99, 78.23))) * 437.58); o = vec4(vec3(' + (sn ? night ? '.10, .105, .12' : '.27, .28, .30' : '.035, .035, .04') + '), smoothstep(0., .35, e) * tr * (.7 + .3 * n) * v.z); }' }));
    TM.frustumCulled = false; TM.matrixAutoUpdate = false; TM.renderOrder = .4; scene.add(TM); ti = 0; last = [null, null]; }
  function seg(k, x, y, z, nx, nz, w, a) { var p = last[k], q = { x: x, y: y, z: z, nx: nx * w, nz: nz * w, a: a }; if (p) { trailT = time + (city === 'sapporo' ? 16 : 60); var i = ti * 18, P = TP.array, A = TA.array, V = [[p, -1], [p, 1], [q, 1], [p, -1], [q, 1], [q, -1]], j; for (j = 0; j < 6; j++) { var e = V[j][0], s = V[j][1]; P[i + j * 3] = e.x + e.nx * s; P[i + j * 3 + 1] = e.y; P[i + j * 3 + 2] = e.z + e.nz * s; A[i + j * 3] = s; A[i + j * 3 + 1] = e.a; A[i + j * 3 + 2] = time; }
      TP.updateRange.offset = 0; TP.updateRange.count = -1; TP.needsUpdate = TA.needsUpdate = true; ti = (ti + 1) % NT; } last[k] = q; }

  F.build = function (sc, q) { F.on = false; if (window.__NOFX || window.__PVSX) return; T = JRD.track; Q = q; scene = sc; city = T.baked || null; night = !!(city && JRD.CITY.night); L = []; time = 0; ground(); if (city) { particles(); trails(); } F.on = true; F.hideBlobs(); scene.traverse(function (o) { if (o.isMesh && o.material && o.material.isShaderMaterial && o.material.uniforms.uBr && !o.material.transparent) o.renderOrder = -2; });   /* 차를 도시보다 먼저 그린다: 차에 가려질 도시를 칠하지 않게 */ JRD.input.on('teleport', function () { last = [null, null]; for (var i = 0; i < NL; i++) L[i].s = 1e9; for (i = 0; i < NP; i++) PF[i].t = 9; prevV = JRD.car.state.speed; dec = 0; }); F.update(0); };
  F.hideBlobs = function () { scene.traverse(function (o) { if (o.userData && o.userData.blob) { var b = o.userData.blob; if (b.parent) b.parent.remove(b); } }); };
  // 가까운 등불 4개를 차 재질에 알려 준다(앞차 브레이크등 → 내 보닛, 뒤차 전조등 → 내 뒤창)
  var LT = []; function light(x, y, z, r, g, b, d) { LT.push([d, x, y, z, r, g, b]); }
  function tint() { LT.sort(function (a, b) { return a[0] - b[0]; }); var A = JRD.CARP.uni.uBr.value, C = JRD.CARP.uni.uBc.value; for (var i = 0; i < 4; i++) { var l = LT[i]; if (l) { A[i].set(l[1], l[2], l[3], 1); C[i].set(l[4], l[5], l[6]); } else C[i].set(0, 0, 0); } LT.length = 0; }
  function lamps(x, y, z, yaw, D, st, head, P) { var dx = x - P.x, dz = z - P.z, d = dx * dx + dz * dz; if (d > 900) return; var s = Math.sin(yaw), c = Math.cos(yaw), h = D.length / 2 + .35, k = night ? 1.5 : .8; if (st.b > .02) light(x + s * h, y + .75, z + c * h, k * st.b, .07 * k * st.b, .04 * k * st.b, d); var tn = (st.l || 0) + (st.r || 0); if (tn > .02) { var sd = st.l > st.r ? -1 : 1; light(x + s * h + c * sd * D.width * .5, y + .7, z + c * h - s * sd * D.width * .5, k * tn * .8, k * tn * .36, .03, d + 1); } if (night && head) light(x - s * (h + .6), y + .7, z - c * (h + .6), 1.3, 1.2, 1., d + 2); }
  function brakes(S) { return S.braking || JRD.input.hand; }
  var stP = {};
  F.update = function (dt) {
    if (!F.on) return; time += dt; var S = JRD.car.state, P = JRD.car.R, D = JRD.car.group.userData.dims, Tr = JRD.traffic, i, c, g, U, bl = (Tr.bt * 1.5) % 1 < .5, u; nG = 0; cn = 0;
    car(P.x, P.y, P.z, P.yaw, D, S.slope, stP, brakes(S), 0, 0, night ? -1 : 0, dt); lamps(P.x, P.y, P.z, P.yaw, D, stP, 0, P); gust(P.x, P.y, P.z, P.yaw, S.speed, D);
    for (i = 0; i < Tr.cars.length; i++) { c = Tr.cars[i]; if (c.on === false) continue; g = c.g; U = g.userData; g = g.position; u = Math.abs(g.x - P.x) + Math.abs(g.z - P.z); if (u > (night ? Q.name === 'low' ? 120 : 160 : 100)) continue; car(g.x, g.y - (JRD.SHUTO ? c.g.userData.lift || 0 : .06), g.z, c.g.rotation.y, U.dims, c.g.rotation.x, c, c.braking, bl && (c.blink > 0 || c.hz > 0), bl && (c.blink < 0 || c.hz > 0), night ? 1 : 0, dt); lamps(g.x, g.y, g.z, c.g.rotation.y, U.dims, c, 1, P); if (u < 60) gust(g.x, g.y, g.z, c.g.rotation.y, c.v, U.dims); }
    for (var k = 0; k < 2; k++) { var A = k ? Tr.xs : Tr.os; for (i = 0; A && i < A.length; i++) { c = A[i]; if (!c.on) continue; g = c.g.position; u = Math.abs(g.x - P.x) + Math.abs(g.z - P.z); if (u > (night ? Q.name === 'low' ? 120 : 160 : 100)) continue; car(g.x, g.y - (c.tram ? 0 : .06), g.z, c.g.rotation.y, c.g.userData.dims, 0, c, false, 0, 0, night ? 1 : 0, dt); if (u < 45) gust(g.x, g.y, g.z, c.g.rotation.y, c.v || 0, c.g.userData.dims); } }
    G.geometry.instanceCount = nG; GA.needsUpdate = GB.needsUpdate = GC.needsUpdate = true; tint(); if (!PM) return;
    if (NL) leaves(dt, S);
    // 급제동: 감속이 6m/s² 를 넘으면 타이어가 탄다
    if (dt > 0) { var a = (prevV - S.speed) / dt; dec += (a - dec) * Math.min(1, dt * 14); prevV = S.speed; } var v = Math.abs(S.speed), hot = city !== 'sapporo' && brakes(S) && v > 2.5 && dec > 6 && !S.offroad || JRD.input.hand && v > 4; hardOn += ((hot ? 1 : 0) - hardOn) * Math.min(1, dt * 9); F.hot = hardOn;
    var sn = Math.sin(P.yaw), cs = Math.cos(P.yaw), xw = D.track / 2, ax = D.wheelbase / 2, lo = Q.name === 'low', side, zz, px, pz, fx = -sn * S.speed, fz = -cs * S.speed;
    if (hardOn > .25 && city !== 'sapporo') { emitT += dt * (lo ? 26 : 54); while (emitT > 1) { emitT--; side = R() < .5 ? -1 : 1; zz = R() < .7 ? ax : -ax; px = P.x + cs * side * xw + sn * zz; pz = P.z - sn * side * xw + cs * zz; puff(px + (R() - .5) * .2, P.y + .16, pz + (R() - .5) * .2, fx * .28 + cs * side * .9 + (R() - .5) * .6, .7 + R() * .7, fz * .28 - sn * side * .9 + (R() - .5) * .6, .28, lo ? 2.3 : 1.9, (lo ? .46 : .36) * hardOn, .9 + R() * .6, 1); } }
    if (city === 'sapporo') for (i = 0; i < cn; i++) { c = CV[i]; if (c.v < 4 || i > (lo ? 2 : 4)) continue; c.t = (c.t || 0) + dt * Math.min(1, c.v / 12) * (i ? 12 : lo ? 16 : 30); while (c.t > 1) { c.t--; side = R() < .5 ? -1 : 1; zz = c.hl * .62; var x1 = side * (c.hw - .12); puff(c.x + c.cs * x1 + c.sn * zz, c.y + .14, c.z - c.sn * x1 + c.cs * zz, -c.sn * c.v * .45 + c.cs * side * .6, .5 + R() * .9, -c.cs * c.v * .45 - c.sn * side * .6, .2, 1.0 + R() * .7, lo ? .30 : .24, .6 + R() * .5, 2); } }
    puffs(dt); PA.needsUpdate = PB.needsUpdate = true;
    var mk = city === 'sapporo' ? v > .5 && !S.offroad ? .42 : 0 : hardOn > .3 ? Math.min(.62, hardOn * .7) : 0, sp = last[0] ? Math.hypot(P.x - lastA.x, P.z - lastA.z) : 9; if (!mk) last[0] = last[1] = null; else if (sp > (city === 'sapporo' ? .7 : .35)) { if (sp > 4) last[0] = last[1] = null; lastA = { x: P.x, z: P.z }; for (side = -1; side <= 1; side += 2) seg((side + 1) / 2, P.x + cs * side * xw + sn * ax, P.y + .03 - ax * Math.tan(S.slope), P.z - sn * side * xw + cs * ax, cs, -sn, .095, mk); }
    TM.material.uniforms.uT.value = time; TM.visible = time < trailT;
  };
})();
