// carskin_make.js — 새 차체를 게임의 JRD.makeCar 계약에 잇는다: 등화 1메쉬(색 5칸), 바퀴 4개 1메쉬(인스턴스), 유리, 번호판, 접지 그림자.
// 등화는 차체에 합쳤다. 계약은 그대로: userData { wheels[4]{steer,spin}, body, blob, lights{head,brake,reverse,blinkL,blinkR}.color, blinkMesh, dims, type, detail }
(function () {
  'use strict';
  var PI = Math.PI, CS = JRD.CarSkin, M = CS.M, rgb = CS.rgb, SK = JRD.carSkins = JRD.carSkins || {}, cache = {}, oldMake = JRD.makeCar, CP = JRD.CSP && JRD.CSP.on ? JRD.CSP : null;   // CP: carpaint.js 재질을 쓰는 판

  // ── 바퀴 ── 바깥 = +X. 홈이 진 타이어, 옆면, 림 테, 살, 브레이크 원판까지
  function wheel(S, d, still) {
    var m = new M(), R = S.wr, h = S.tw / 2, Rr = S.rr || R * .67, N = d < 0 ? 6 : [8, 12, 20][d], rim = S.rim || 0xc9cdd1, i; m.mir = false;
    function rev(pr, n) { for (var j = 1; j < pr.length; j++) { var p = pr[j - 1], q = pr[j]; if (q[3]) continue; for (var i = 0; i < n; i++) { var a = i * 2 * PI / n, b = (i + 1) * 2 * PI / n;
      var f = function (p, a, nn) { return [[p[0], p[1] * Math.cos(a), p[1] * Math.sin(a)], [nn[0], nn[1] * Math.cos(a), nn[1] * Math.sin(a)]]; }, na = nr(pr, j - 1, j), nb = nr(pr, j, j), A = f(p, a, na), B = f(p, b, na), C = f(q, b, nb), D = f(q, a, nb); m.quad(A[0], B[0], C[0], D[0], q[2], null, [A[1], B[1], C[1], D[1]]); } } }
    function sn(p, q) { var L = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1; return [-(q[1] - p[1]) / L, (q[0] - p[0]) / L]; }
    function nr(pr, k, j) { var s = sn(pr[j - 1], pr[j]), o = k === j ? pr[j + 1] && !pr[j + 1][3] && pr[j + 1][2] === pr[j][2] ? sn(pr[j], pr[j + 1]) : s : j > 1 && !pr[j - 1][3] && pr[j - 1][2] === pr[j][2] ? sn(pr[j - 2], pr[j - 1]) : s, x = s[0] + o[0], y = s[1] + o[1], L = Math.hypot(x, y) || 1; return [x / L, y / L]; }
    var T = 0x1b1b1d, W = 0x26272a, W2 = 0x313236, BR = 0x3a3d41, DK = 0x101113, dk = JRD.shade(rim, .62);
    if (d === 2) rev([[-h, R * .86], [-h * .8, R * .985, T], [-h * .3, R, T], [-h * .18, R * .996, DK], [h * .3, R, T], [h * .8, R * .985, T], [h + .003, R * .87, W2], [h - .004, Rr, W]], N);
    else if (d < 1) { if (still) rev([[h * .2, R * .98], [h, R * .97, T], [h - .002, Rr, W]], 7); else rev([[-h, R], [h * .8, R, T], [h, R * .9, T], [h, Rr, W]].filter(function (_, i) { return d === 0 || i !== 2; }), N); rev([[h - .002, Rr], [h - .02, Rr * .3, JRD.shade(rim, .74)], [h - .012, 0, S.cap || 0x43474c]].slice(0, still || d < 0 ? 2 : 3).map(function (p, i, A) { return i === 1 && A.length === 2 ? [h - .02, 0, JRD.shade(rim, .8)] : p; }), still ? 7 : N); }
    else rev([[-h, R * .9], [-h * .85, R, T], [h * .7, R, T], [h + .002, R * .88, T], [h - .004, Rr, W]].slice(1), N);
    if (d < 1 || still === 2) return m;
    rev([[h - .004, Rr * 1.01], [h + .004, Rr * .985, rim], [h - .004, Rr * .93, rim], [h - .068, Rr * .84, DK], [h - .07, Rr * .73, DK], [h - .068, Rr * .2, 0x7d8286]].filter(function (_, i) { return d === 2 || i !== 4; }), N);
    if (S.steel) { rev([[h - .03, Rr * .86], [h - .022, Rr * .66, rim], [h - .012, Rr * .34, rim], [h - .004, Rr * .30, S.cap], [h, 0, S.cap]], d > 1 ? N : 8); for (i = 0; i < 8; i++) { var q = i * PI / 4, r0 = Rr * .70, r1 = Rr * .84, w0 = Rr * .085, C0 = Math.cos(q), S0 = Math.sin(q), P = function (r, w) { return [h - .020, r * C0 - w * S0, r * S0 + w * C0]; }; m.quad(P(r0, -w0), P(r0, w0), P(r1, w0), P(r1, -w0), 0x1b1c1e, null, [[1, 0, 0], [1, 0, 0], [1, 0, 0], [1, 0, 0]]); } return m; }
    var n = S.spokes || 5, tw = S.twin === undefined ? .17 : S.twin, xh = h - .016, xo = h - .012, b0 = Rr * (S.sw0 || .11), b1 = Rr * (S.sw1 || .085), ri = Rr * .16, ro = Rr * .975, dp = .028;
    function spoke(a, k0, k1, da) { var c = Math.cos(a), s = Math.sin(a), c1 = Math.cos(a + da), s1 = Math.sin(a + da), f = function (x, r, w, C, Sg) { return [x, r * C - w * Sg, r * Sg + w * C]; }, A = f(xh, ri, -k0, c, s), B = f(xh, ri, k0, c, s), C = f(xo, ro, k1, c1, s1), D = f(xo, ro, -k1, c1, s1), t = [0, -s, c], q = [0, s, -c], F1 = CS.nrm([1, t[1] * .35, t[2] * .35]), F0 = CS.nrm([1, q[1] * .35, q[2] * .35]);
      m.quad(A, B, C, D, rim, null, [F0, F1, F1, F0]); if (d > 1) { var bk = function (p) { return [p[0] - dp, p[1], p[2]]; }; m.quad(B, C, bk(C), bk(B), dk, t); m.quad(A, D, bk(D), bk(A), dk, q); } }
    if (d) { for (i = 0; i < n; i++) { var a = i * 2 * PI / n + .3; if (tw) { spoke(a, b0, b1, tw); spoke(a, b0, b1, -tw); } else spoke(a, b0, b1, 0); }
      var hb = d === 2 ? 10 : 6; rev([[h - .016, Rr * .28], [h - .010, Rr * .15, rim], [h - .004, 0, S.cap || 0x5a5e63]], hb);
    }
    return m;
  }

  // ── 차 재질 하나로 차체·유리·등을 같이 그린다 ── 길 위 물건과 같은 빛(SURF·BAKE)에 등만 덧붙였다. 셰이더는 모든 차가 하나를 같이 쓴다
  // 등 칸(surf 음수): -1 전조등 -2 미등·브레이크 -3 후진등 -4 왼 깜빡이 -5 오른 깜빡이 -6 늘 그대로. 색은 차마다 uL 로
  var lampEnv = { value: 1 };
  function carMat(L) { var m = new THREE.MeshLambertMaterial({ vertexColors: true }); m.onBeforeCompile = carPatch; m.customProgramCacheKey = function () { return 'jrdCar'; }; m.userData.L = L; return m; }
  function dimSky(f) { return f.replace(/float f = vSurf\.z > 40\.5 \? [\d.]+ \+ [\d.]+ \* vRef\.w : /, 'env = mix(vec3(.05, .055, .07), env, max(uEnv, .10)); sp *= max(uEnv, .15) * (vSurf.z > 40.5 ? .15 : 1.); if (vSurf.z > 40.5) env *= mix(.34, 1., smoothstep(.12, .75, rd.y)); float f = vSurf.z > 40.5 ? .07 + .20 * vRef.w : '); }
  function carPatch(sh) { JRD.SURF.patch(sh); JRD.BAKE.patch(sh); sh.uniforms.uL = { value: this.userData.L }; sh.uniforms.uCam = JRD.SURF.uni.uCam; sh.uniforms.uEnv = lampEnv; if (!JRD.SURF.uni.uCam.value) JRD.SURF.uni.uCam.value = new THREE.Vector3();
    var v = sh.vertexShader, pre = ''; if (v.indexOf('attribute float surf') < 0) pre += 'attribute float surf;\n'; if (v.indexOf('uniform vec3 uCam') < 0) pre += 'uniform vec3 uCam;\n';
    sh.vertexShader = pre + 'uniform vec3 uL[6];\nvarying vec4 vEn;\nvarying vec4 vLm;\n' + v.replace('#include <project_vertex>', ['vEn = vec4(0., 1., 0., 0.); vLm = vec4(0.); if (surf < -.5) { int k = int(.5 - surf); vec3 lc = color, wq = (modelMatrix * vec4(position, 1.)).xyz, wm = normalize(mat3(modelMatrix) * normal), ve = normalize(wq - uCam); float bn = step(.95, uL[1].r);',
      ' if (k == 1) lc *= uL[0]; else if (k == 2) lc = mix(lc * uL[1] * .82, mix(vec3(.94, .09, .05), vec3(1., .56, .46), smoothstep(.62, 1.15, color.r)), bn); else if (k == 3) lc = mix(lc * uL[2] * .66, vec3(1.), step(.97, uL[2].r)); else if (k == 4) lc = mix(lc * uL[3] * .8, vec3(1.25, .80, .22), step(.95, uL[3].r)); else if (k == 5) lc = mix(lc * uL[4] * .8, vec3(1.25, .80, .22), step(.95, uL[4].r));',
      ' vLm = vec4(lc, 1.); vEn = vec4(reflect(ve, wm), .05 + .24 * pow(1. - clamp(abs(dot(ve, wm)), 0., 1.), 3.)); }', '#include <project_vertex>'].join('\n'));
    // 칠과 유리에 비친 하늘: 밤에는 어둡게(뒷면이 회색으로 뜨지 않게), 칠은 둥근 모서리의 지평선 비침을 눌러 범퍼 끝이 희게 뜨지 않게
    var f1 = dimSky(sh.fragmentShader);
    sh.fragmentShader = 'uniform float uEnv;\nvarying vec4 vEn;\nvarying vec4 vLm;\n' + f1.replace('#include <fog_fragment>', 'if (vLm.a > .5) { vec3 r = normalize(vEn.xyz); vec3 sk = mix(vec3(.18), mix(vec3(.86, .89, .90), vec3(.45, .60, .78), smoothstep(.05, .75, r.y)), smoothstep(-.03, .05, r.y)); gl_FragColor.rgb = mix(vLm.rgb, sk, vEn.w * uEnv) + uEnv * .5 * pow(max(dot(r, vec3(-.52, .64, .56)), 0.), 60.); }\n#include <fog_fragment>'); }
  var glassM = null, blobM = null, wmat = null;
  function glassMat() { if (!glassM) { glassM = new THREE.MeshLambertMaterial({ vertexColors: true, transparent: true, opacity: .74, depthWrite: false }); glassM.onBeforeCompile = function (sh) { JRD.SURF.patch(sh); JRD.BAKE.patch(sh); sh.uniforms.uEnv = lampEnv; sh.fragmentShader = 'uniform float uEnv;\n' + dimSky(sh.fragmentShader); }; glassM.customProgramCacheKey = function () { return 'jrdCarGlass'; }; } return glassM; }
  // 접지 그림자: 차 밑은 짙고 가장자리로 부드럽게, 바퀴 자리는 더 짙게(그림 1장을 모든 차가 같이 쓴다)
  function blobMat() { if (blobM) return blobM; var c = document.createElement('canvas'), x = c.getContext('2d'); c.width = 64; c.height = 128; var im = x.createImageData(64, 128); for (var j = 0; j < 128; j++) for (var i = 0; i < 64; i++) { var u = Math.abs(i - 31.5) / 32 * 1.42, w = Math.abs(j - 63.5) / 64 * 1.26, dx = Math.max(0, u - .82), dy = Math.max(0, w - .9), e = Math.sqrt(dx * dx * 2.2 + dy * dy * 5), a = .80 * Math.pow(Math.max(0, 1 - e / .62), 2.0); im.data[(j * 64 + i) * 4 + 3] = a * 255; } x.putImageData(im, 0, 0);
    var t = new THREE.CanvasTexture(c); blobM = new THREE.MeshBasicMaterial({ map: t, color: 0x000000, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }); return blobM; }

  // 멀리 있는 차: 바퀴까지 한 덩어리에 넣는다
  function addWheels(B, S, w, out, turn) { var xw = xW(S) + (out || 0), g = w.p.length / 3; AX(S).forEach(function (z) { [1, -1].forEach(function (k) { for (var i = 0; i < g; i++) { var j = i * 3; B.p.push((w.p[j] + xw) * k, w.p[j + 1] + S.wr, z + w.p[j + 2] * k); B.n.push(w.n[j] * k, w.n[j + 1], w.n[j + 2] * k); B.c.push(w.c[j], w.c[j + 1], w.c[j + 2]); B.s.push(CP && turn ? Math.round(S.wr * 1000) * 10 + z + 5 : 0); } }); }); }
  function dot4(S) { var m = new M(), h = S.tw / 2, R = S.wr, i, P = function (i) { var a = i * PI / 3; return [h, R * Math.cos(a), R * Math.sin(a)]; }; m.mir = false; for (i = 1; i < 5; i++) m.tri(P(0), P(i), P(i + 1), 0x3c3d40, [[1, 0, 0], [1, 0, 0], [1, 0, 0]]); return m; }
  function AX(S) { return S.axsW || S.axs || [S.axF, S.axR]; }
  function xW(S) { return S.W / 2 - (S.wi || .018) - S.tw / 2; }
  // 카메라가 차의 어느 쪽에 얼마나 떨어져 있나 → 그릴 범위. 그리기 직전에 정한다(차마다 모양을 나눠 써도 된다)
  var dT = { d: 0, s: 0, o: false };
  function eye(o, cam) { var e = o.matrixWorld.elements, c = cam.matrixWorld.elements, x = c[12] - e[12], y = c[13] - e[13], z = c[14] - e[14], lz = x * e[8] + y * e[9] + z * e[10], lx = x * e[0] + y * e[1] + z * e[2], h = Math.sqrt(x * x + z * z) || 1; dT.d = Math.sqrt(h * h + y * y); dT.o = Math.abs(lx) < 1.1 && y > 2.1;
    dT.s = h > 3.4 && Math.abs(y) < h * 1.1 ? lz > 4.9 && Math.abs(lx) < .55 && y > 1.3 && y < 4.8 ? 3 : lz / h > .56 ? 2 : lz / h < -.56 ? 1 : 0 : 0; return dT; }   // 3 바로 뒤(놀이 카메라) 2 뒤쪽 1 앞쪽 0 옆·가까이
  function pick(U, d) { var L = U.sk, i = 0; while (i < L.length - 1 && d > L[i].far) i++; return i; }
  function bodyDraw(r, sc, cam, g) { var U = this.userData.U, e = eye(this, cam), l = U.sk[pick(U, e.d)], x = l.o, a = e.s === 3 ? x[1] : e.s === 2 ? x[0] : 0, b = e.s === 3 ? x[3] : e.s === 1 ? x[2] : x[4]; g.setDrawRange(l.at + a, b - a); if (CP) CP.send(this, U); }
  // 바퀴 묶음: [내 차 바퀴][보통 바퀴][접지면만]. 바로 뒤에서는 림이 안 보이므로 접지면만 둘 그린다
  function wheelDraw(r, sc, cam, g) { var U = this.userData.U, e = eye(this, cam), back = e.s === 3 && !U.wheels[0].steer.rotation.y; this.count = back ? 2 : U.wheels.length; if (e.o && !U.wheels[0].steer.rotation.y) back = true; if (!U.sk[pick(U, e.d)].w) g.setDrawRange(0, 0); else if (back) g.setDrawRange(g.n2, Infinity); else if (g.n1 && e.d > 9) g.setDrawRange(g.n1, g.n2 - g.n1); else g.setDrawRange(0, g.n1 || g.n2); }
  function plateDraw(r, sc, cam, g) { g.setDrawRange(0, eye(this, cam).d < 38 ? Infinity : 0); }

  function wheelsMesh(S, d, ws, U) {
    var k = S.key + '|w|' + d, g = cache[k], n = ws.length; if (!g) { var w0 = wheel(S, d), n1 = 0; if (d > 1) { n1 = w0.p.length / 3; var w1 = wheel(S, 1); ['p', 'n', 'c', 's'].forEach(function (q) { w0[q] = w0[q].concat(w1[q]); }); } var n2 = w0.p.length / 3, w2 = wheel(S, 1, 2); ['p', 'n', 'c', 's'].forEach(function (q) { w0[q] = w0[q].concat(w2[q]); }); g = cache[k] = w0.geo(); g.n1 = n1; g.n2 = n2; g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, S.wr, 0), S.L * .55); }
    var me = new THREE.InstancedMesh(g, JRD.mat.vc, n), m4 = new THREE.Matrix4(), e = new THREE.Euler(0, 0, 0, 'YXZ'), q = new THREE.Quaternion(), one = new THREE.Vector3(1, 1, 1), last = [9, 9]; me.name = 'wheels'; me.userData.U = U; me.onBeforeRender = wheelDraw;
    me.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    var base = me.updateMatrixWorld; me.updateMatrixWorld = function (f) { var st = ws[0].steer.rotation.y, sp = ws[0].spin.rotation.x; if (st !== last[0] || sp !== last[1]) { last[0] = st; last[1] = sp; for (var i = 0; i < n; i++) { var w = ws[n - 1 - i], L = !((n - 1 - i) & 1); e.set(L ? -w.spin.rotation.x : w.spin.rotation.x, w.steer.rotation.y + (L ? PI : 0), 0, 'YXZ'); q.setFromEuler(e); m4.compose(w.steer.position, q, one); me.setMatrixAt(i, m4); } me.instanceMatrix.needsUpdate = true; } tick(me); base.call(me, f); };
    return me;
  }
  // 내 차: 모퉁이에서 천천히 크게 꺾으면 깜빡이(0.36초 간격), 밤에는 전조등·미등이 켜져 있다
  var OFF = 0xb8781f, ON = 0xffb52e;
  function tick(me) { var U = me.parent && me.parent.userData; if (!U || !U.isPlayer || !JRD.car || !JRD.car.state) return; var S = JRD.car.state, t = performance.now() / 1000, nt = !!(JRD.track.baked && JRD.CITY && JRD.CITY.night), L = U.lights; if (window.__JRD_MANUAL) t = S.lapTime;
    if (U.nt !== nt) { U.nt = nt; lampEnv.value = nt ? .16 : 1; L.head.color.setHex(nt ? 0xffffff : 0xe4e6dc); }
    var w = Math.abs(S.steer) > .45 && Math.abs(S.speed) < 10 ? (S.steer > 0 ? 1 : -1) : 0; if (w) { if (U.bw !== w) U.bt = t; U.bw = w; U.be = t + 1.1; } else if (U.bw && (t > U.be || t < U.bt)) U.bw = 0;
    var on = U.bw && ((t - U.bt) / .36 | 0) % 2 === 0 ? U.bw : 0; if (on !== U.bo) { U.bo = on; L.blinkL.color.setHex(on > 0 ? ON : OFF); L.blinkR.color.setHex(on < 0 ? ON : OFF); } }
  function plateMesh(S, list) { if (!JRD.TexBuilder || !JRD.mat.tex || !list.length) return null; var t = new JRD.TexBuilder(); list.forEach(function (p) { t.quad(p.name, p.w, p.h, 0, p.y, p.z, p.sg < 0 ? PI : 0); }); return t.build(); }

  // 모양 단계: 내 차는 한 단계(카메라가 늘 가깝다), 다른 차는 가까이·중간·멀리
  function levels(d, q, me) { return me ? [{ k: 0, far: 1e9, w: 1, me: 1 }] : d >= 1 ? [{ k: d, far: 1e9, w: 1, player: 1 }] : q >= 1 ? [{ k: 1, far: q > 1 ? 13 : 10, w: 1 }, { k: 0, far: q > 1 ? 30 : 24 }, { k: -1, far: q > 1 ? 46 : 38 }, { k: -2, far: 1e9 }] : [{ k: 0, far: 22 }, { k: -1, far: 46 }, { k: -2, far: 1e9 }]; }
  // 늘이는 정도가 꺾이는 자리(S.cuts: [축, 값, 이 높이 위만])에서 면을 미리 자른다: 이웃한 면의 꼭짓점이 어긋나 생기는 실틈을 막는다
  function cut(m, ax, v, lo) { var o = { p: [], n: [], c: [], s: [] }, i, j;
    function V(a, b) { var d = m.p[a * 3 + ax] - v, e = m.p[b * 3 + ax] - v, t = d / (d - e), g = function (k) { return [0, 1, 2].map(function (q) { return m[k][a * 3 + q] + (m[k][b * 3 + q] - m[k][a * 3 + q]) * t; }); }; return { p: g('p'), n: g('n'), c: g('c'), s: m.s[a] }; }
    function A(a) { return { p: m.p.slice(a * 3, a * 3 + 3), n: m.n.slice(a * 3, a * 3 + 3), c: m.c.slice(a * 3, a * 3 + 3), s: m.s[a] }; }
    function T(a, b, c) { [a, b, c].forEach(function (q) { o.p.push(q.p[0], q.p[1], q.p[2]); o.n.push(q.n[0], q.n[1], q.n[2]); o.c.push(q.c[0], q.c[1], q.c[2]); o.s.push(q.s); }); }
    for (i = 0; i < m.p.length / 3; i += 3) { var h = [0, 1, 2].map(function (q) { var d = m.p[(i + q) * 3 + ax] - v; return d > 1e-5 ? 1 : d < -1e-5 ? -1 : 0; }), y = Math.max(m.p[i * 3 + 1], m.p[i * 3 + 4], m.p[i * 3 + 7]); if (Math.min(h[0], h[1], h[2]) >= 0 || Math.max(h[0], h[1], h[2]) <= 0 || lo !== undefined && y < lo) { T(A(i), A(i + 1), A(i + 2)); continue; }
      j = h.indexOf(0); if (j >= 0) { var a = i + j, b = i + (j + 1) % 3, c = i + (j + 2) % 3, x = V(b, c); T(A(a), A(b), x); T(A(a), x, A(c)); continue; }
      j = h[0] === h[1] ? 2 : h[0] === h[2] ? 1 : 0; a = i + j; b = i + (j + 1) % 3; c = i + (j + 2) % 3; x = V(a, b); y = V(a, c); T(A(a), x, y); T(x, A(b), A(c)); T(x, A(c), y); }
    m.p = o.p; m.n = o.n; m.c = o.c; m.s = o.s; }
  // 다른 차를 늘여 만든 차종(S.base + S.map): 겉면을 다 만든 뒤 꼭짓점을 옮긴다
  function skin(S, col, o) { if (!S.map) return JRD.CarSkin(S, col, o); var r = JRD.CarSkin(S.base, col, o); [r.B, r.G, r.LM].forEach(function (m) { if (!m || m.md) return; m.md = 1; (S.cuts || []).forEach(function (k) { if (!o.tiny && !o.far) cut(m, k[0], k[1], k[2]); }); for (var i = 0, p = m.p, q = [0, 0, 0]; i < p.length; i += 3) { q[0] = p[i]; q[1] = p[i + 1]; q[2] = p[i + 2]; S.map(q); p[i] = q[0]; p[i + 1] = q[1]; p[i + 2] = q[2]; } }); r.plates.forEach(function (p) { var q = [0, p.y, p.z]; S.map(q); p.y = q[1]; p.z = q[2]; }); return r; }
  function shape(S, col, L) {
    var B = new M(), out = { lod: [], G: null, plates: null, h: null, b: null }, at = 0;
    L.forEach(function (l) { var r = skin(S, col, { d: Math.max(0, l.k), far: l.k < 0, tiny: l.k < -1, solid: !l.player, player: !!l.player, still: !!l.still }), b; if (l.player && S.door && l.k > 0) { var dr = doorCut(S, r, col); out.door = { B: dr.B.geo(), G: dr.G.geo(), x: dr.x, z: S.door.z }; } b = r.B; if (!out.h) { out.h = mid(r.LM, 1); out.b = mid(r.LM, 2); } b.addLamps(r.LM); if (CP) { CP.windows(b, S); b.allW = l.player || l.me; } if (CP || !l.w) addWheels(b, S, l.k < -1 ? dot4(S) : wheel(S, l.k), l.k < 0 ? .024 : 0, true);
      var o = b.order(); if (l.player) out.G = r.G.geo(); if (!out.plates) out.plates = r.plates; out.lod.push({ far: l.far, at: at, o: o, w: !!l.w }); ['p', 'n', 'c', 's'].forEach(function (k) { var A = B[k], Z = b[k]; for (var i = 0; i < Z.length; i++) A.push(Z[i]); }); at += o[4]; });
    out.B = B.geo(); return out; }
  // 택시 뒷문(왼쪽): 겉면에서 문 자리의 삼각형을 떼어 앞 모서리에서 도는 한 짝으로 만든다. 안쪽 판과 옆 두께(7cm)를 붙여 진짜 문처럼 두껍다
  function doorCut(S, r, col) { var D = S.door, TH = .07, out = { B: new M(), G: new M() }, zR = function (y) { var R = D.R, i = 0; while (i < R.length - 2 && y > R[i + 1][1]) i++; var t = Math.max(0, Math.min(1, (y - R[i][1]) / (R[i + 1][1] - R[i][1]))); return R[i][0] + (R[i + 1][0] - R[i][0]) * t; }, x0 = -S.W / 2, tr = 0x3a3d43;
    [['B', out.B], ['G', out.G]].forEach(function (e) { var m = r[e[0]], n = new M(), o = e[1], hd = m.hid; o.mir = false; for (var i = 0; i < m.p.length; i += 9) { if (hd && i === hd[0]) n.hid = [n.p.length, 0]; var p = m.p, cx = (p[i] + p[i + 3] + p[i + 6]) / 3, cy = (p[i + 1] + p[i + 4] + p[i + 7]) / 3, cz = (p[i + 2] + p[i + 5] + p[i + 8]) / 3, nx = m.n[i], isD = cx < -.56 && nx < -.3 && cy > D.y0 && cy < D.y1 + .01 && cz > D.z && cz < zR(cy); if (cx < -.70 && nx > .9) continue; var T = isD ? o : n, k; for (k = 0; k < 9; k++) { T.p.push(p[i + k] - (isD ? k % 3 === 0 ? x0 : k % 3 === 2 ? D.z : 0 : 0)); T.n.push(m.n[i + k]); T.c.push(m.c[i + k]); } for (k = 0; k < 3; k++) T.s.push(m.s[i / 3 + k]); if (hd && i + 9 === hd[1]) n.hid[1] = n.p.length; } r[e[0]] = n; });
    var B = out.B, sk = B.p.length, i, L = function (z, y) { var q = r.at('s', z, y, 0, 0, 3).p; return [-q[0] - x0, q[1], q[2] - D.z]; }, Y = [.22, .42, .62, .82, 1.02, 1.09, 1.35, 1.59], F = Y.map(function (y) { return L(D.z + .004, y); }), R = Y.map(function (y) { return L(zR(y) - .004, y); }), inn = function (p) { return [p[0] + TH, p[1], p[2]]; };
    for (i = 0; i < Y.length - 1; i++) { var c = Y[i] < 1.08 ? col : 0x17181b; B.quad(F[i], F[i + 1], inn(F[i + 1]), inn(F[i]), c, [0, 0, -1]); B.quad(R[i], R[i + 1], inn(R[i + 1]), inn(R[i]), c, [0, 0, 1]); if (Y[i] < 1.08) B.quad(inn(F[i]), inn(R[i]), inn(R[i + 1]), inn(F[i + 1]), i === 3 ? 0x5a5e65 : tr, [1, 0, 0]); else { [[F, 1], [R, -1]].forEach(function (s) { var a = inn(s[0][i]), b = inn(s[0][i + 1]), g = .05 * s[1]; B.quad(a, b, [b[0], b[1], b[2] + g], [a[0], a[1], a[2] + g], 0x17181b, [1, 0, 0]); }); } }
    var n = Y.length - 1; B.quad(F[0], R[0], inn(R[0]), inn(F[0]), col, [0, -1, 0]); B.quad(F[n], R[n], inn(R[n]), inn(F[n]), 0x17181b, [0, 1, 0]); B.quad(inn(F[5]), inn(R[5]), R[5], F[5], 0x26282c, [0, 1, 0]); var a = inn(F[n]), b = inn(R[n]); B.quad(a, b, [b[0], b[1] - .04, b[2]], [a[0], a[1] - .04, a[2]], 0x17181b, [1, 0, 0]);
    B.box(TH + .035, .80, (zR(.8) - D.z) * .52, .06, .05, .42, 0x24262a); B.box(TH + .012, .90, .80, .02, .03, .11, 0xa4a9ad);                                                                                     // 팔걸이·안쪽 손잡이
    out.x = x0; return out; }
  function mid(m, k) { var x = 0, y = 0, z = 0, n = 0; for (var i = 0; i < m.s.length; i++) if (m.s[i] === k && !(k === 2 && Math.abs(m.p[i * 3]) < .3)) { x += Math.abs(m.p[i * 3]); y += m.p[i * 3 + 1]; z += m.p[i * 3 + 2]; n++; } return n ? [x / n, y / n, z / n] : null; }
  function flag(c) { var on = false; return { get visible() { return on; }, set visible(v) { on = v; c.setHex(v ? ON : OFF); } }; }

  JRD.makeCar = function (opts) {
    opts = opts || {}; var type = opts.type || 'hatch', S = SK[type], d = opts.detail | 0; if (!S || JRD.__noNew) return oldMake(opts);
    if (!JRD.mat.vc) JRD.initMaterials(); S.key = type;
    if (opts.still || !d && opts.plate === undefined && !opts.mergeWheels && !opts.lite) return stillCar(S, opts); var q = JRD.Q ? JRD.Q.carDetail | 0 : 2, col = opts.color != null ? opts.color : 0xd8d8d8, tp = opts.plate === undefined ? d >= 1 : !!opts.plate, me = !d && !!opts.plate && !opts.mergeWheels, key = type + '|' + d + '|' + col + '|' + q + (me ? '|me' : ''),   // me: 낮은 품질의 내 차(바퀴가 꺾이고 돈다)
      ge = cache[key], grp = new THREE.Group(), body = new THREE.Group(), U = grp.userData;
    if (!ge) ge = cache[key] = shape(S, col, levels(d, q, me)); if (tp && ge.P === undefined) ge.P = plateMesh(S, ge.plates && ge.plates.length ? ge.plates : skin(S, col, { d: 1, solid: true }).plates);
    function C(h) { return new THREE.Color(h); }
    var L = { head: { color: C(0xe4e6dc) }, brake: { color: C(0x9a2018) }, reverse: { color: C(0xd8d8d2) }, blinkL: { color: C(OFF) }, blinkR: { color: C(OFF) } };
    var bm = new THREE.Mesh(ge.B, CP ? CP.body() : carMat([L.head.color, L.brake.color, L.reverse.color, L.blinkL.color, L.blinkR.color, C(0xffffff)])); bm.name = 'body'; bm.castShadow = true; bm.userData.U = U; bm.onBeforeRender = bodyDraw; body.add(bm); U.sk = ge.lod;
    if (ge.G) { var gm = new THREE.Mesh(ge.G, CP ? CP.glass() : glassMat()); gm.renderOrder = 2; gm.name = 'glass'; body.add(gm); }
    if (tp && ge.P) { var pm = new THREE.Mesh(ge.P, night() ? plateNight() : JRD.mat.tex); pm.name = 'plate'; if (!d) pm.scale.z = 1.012; pm.onBeforeRender = plateDraw; body.add(pm); }
    if (ge.door) { var pv = new THREE.Group(), d1 = new THREE.Mesh(ge.door.B, bm.material), d2 = new THREE.Mesh(ge.door.G, CP ? CP.glass() : glassMat()); d1.castShadow = true; d2.renderOrder = 2; pv.position.set(ge.door.x, 0, ge.door.z); d1.name = 'door'; pv.add(d1); pv.add(d2); body.add(pv); U.door = { g: new THREE.Object3D(), piv: pv, k: 0, to: 0 }; }
    grp.add(body);
    var xw = xW(S), ws = []; AX(S).forEach(function (z) { [-xw, xw].forEach(function (x) { var st = new THREE.Object3D(), sp = new THREE.Object3D(); st.position.set(x, S.wr, z); st.add(sp); grp.add(st); ws.push({ steer: st, spin: sp }); }); });
    if (CP) { CP.ready(bm); U.xw = xw; U.spin = U.turn = U.level = 0; U.geos = [0]; U.lod = function () {}; bm.updateMatrixWorld = function (f) { tick(bm.parent); THREE.Object3D.prototype.updateMatrixWorld.call(this, f); }; }   // geos·lod·level·spin: traffic.js 와의 약속(거리별 모양은 여기서 스스로 고른다)
    else if (ge.lod[0].w) { var wm = wheelsMesh(S, me ? 0 : d ? d : 1, ws, U); wm.castShadow = true; grp.add(wm); }
    if (opts.blob !== false) { var blob = new THREE.Mesh(blobGeo(S), blobMat()); blob.rotation.x = -PI / 2; blob.position.y = .03; blob.renderOrder = 1; grp.add(blob); U.blob = blob; }
    U.wheels = ws; U.body = body; U.lights = L; U.blinkMesh = { L: flag(L.blinkL.color), R: flag(L.blinkR.color) }; U.dims = { length: S.L, width: S.W, height: S.H, wheelbase: S.axR - S.axF, track: xw * 2, wheelR: S.wr }; U.type = type; U.detail = d; U.glow = ge.h && ge.b ? { h: ge.h, b: ge.b } : null; return grp;
  };
  // 세워 둔 차(다른 물건과 한 덩어리로 굽는다): 바퀴까지 한 메쉬, 등은 보통 색으로
  function stillCar(S, opts) { var col = opts.color != null ? opts.color : 0xd8d8d8, k = S.key + '|still|' + col, g = cache[k], grp = new THREE.Group(), U = grp.userData; if (!g) { var r = skin(S, col, { d: 0, solid: true, still: true }), l = r.LM, b = r.B, K = { 1: rgb(0xdfe1d8), 2: rgb(0xb02a20), 3: rgb(0xc4c4be), 4: rgb(0xc08226), 5: rgb(0xc08226) }, i; for (i = 0; i < l.s.length; i++) if (K[l.s[i]]) for (var j = 0; j < 3; j++) l.c[i * 3 + j] = Math.min(1, l.c[i * 3 + j] * K[l.s[i]][j]); l.s = l.s.map(function () { return 0; }); ['p', 'n', 'c', 's'].forEach(function (q) { b[q] = b[q].concat(l[q]); }); addWheels(b, S, wheel(S, 0, 1), .024); b.order(); g = cache[k] = b.geo(); }
    var m = new THREE.Mesh(g, JRD.mat.vc); m.name = 'body'; grp.add(m); U.body = m; U.wheels = []; U.lights = {}; U.blinkMesh = {}; U.dims = { length: S.L, width: S.W, height: S.H, wheelbase: S.axR - S.axF, track: xW(S) * 2, wheelR: S.wr }; U.type = S.key; U.detail = 0; return grp; }
  function night() { return !!(JRD.track && JRD.track.baked && JRD.CITY && JRD.CITY.night); }
  // 밤 번호판: 번호판 등이 비추므로 스스로 밝다
  var pn = null; function plateNight() { if (!pn || pn.map !== JRD.mat.tex.map) pn = new THREE.MeshBasicMaterial({ map: JRD.mat.tex.map, color: 0xd2ccc0 }); return pn; }
  function blobGeo(S) { var k = S.key + '|blob'; return cache[k] || (cache[k] = new THREE.PlaneGeometry(S.W * 1.42, S.L * 1.26)); }
})();
