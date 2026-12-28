// shuto.js — 수도고 석양 드라이브: 새 엔진(Japan Drive 구운 도시) 위의 시험 구간 v1
// 首都高 3号渋谷線(시부야 위 고가)을 도쿄 구운 도시(PLATEAU 건물·국도 246) 위에서 달린다.
// 이 파일: 코스 정의, 도시 고리(구운 다리 윗면 빼기·보이는 면 목록·석양 빛·하늘), 고가 모양(노면·방호벽·방음벽·가로등·신축이음·표지).
(function () {
  'use strict';
  var T = JRD.track, D = JRD.SHUTO_DATA, SH = JRD.SHUTO = { ver: 'v1' };
  var DK = D.deck, NT = DK.length;
  // ── 0. 치수(미터). 고가 단면: l = 고가 가운데에서 남쪽(+, 서행 차로의 왼쪽)까지 ──
  var DIM = SH.DIM = {
    half: 8.75,            // 바닥판 반폭(전폭 17.5, 구운 자료에서 잰 값)
    medH: 0.30, medTop: 0.10, medHt: 0.95,   // 가운데 분리대: 밑 반폭, 윗 반폭, 높이
    mark: 0.75, lane: 3.25, lanes: 2,        // 오른쪽 가장자리선 자리, 차로 폭, 차로 수
    curb: 8.05, barTop: 8.42, barH: 1.10,   // 바깥 방호벽: 안쪽 면 시작, 윗면 안쪽, 높이(수도고 1.1 m)
    wallH: 3.0,            // 방음벽 위끝(노면에서)
    girder: 3.3,           // 거더 아래끝(노면에서)
    lampEvery: 40, lampH: 10.0, lampArm: 2.2,
    jointEvery: 40
  };
  SH.lat = D.lat;          // 차로 둘의 가운데(경로 자리)
  // ── 1. 코스 ──
  var DEM = D.dem;
  function demY(x, z) { var u = Math.max(0, Math.min(DEM.w - 1.001, (x - DEM.x0) / DEM.st)), v = Math.max(0, Math.min(DEM.h - 1.001, (z - DEM.z0) / DEM.st)), i = u | 0, j = v | 0, k = j * DEM.w + i; u -= i; v -= j; return (DEM.y[k] * (1 - u) + DEM.y[k + 1] * u) * (1 - v) + (DEM.y[k + DEM.w] * (1 - u) + DEM.y[k + DEM.w + 1] * u) * v; }
  SH.demY = demY;
  T.courses.shuto = { label: '수도고 3호 시부야선' };
  T.defs.shuto = { path: D.path, ZN: ['首都高 3号渋谷線 下り', '首都高 3号渋谷線 上り'], ZWID: [6.5, 6.5], ZLIM: [60, 60], city: true, real: true, baked: 'tokyo', lanes: [2, 2], oneway: true,
    features: function (T, c) {
      var F = T.features; T.baked = 'tokyo'; T.oneway = true; T.lanes = [2, 2];
      F.intersections = []; F.crosswalkS = []; F.stopLines = []; T.opp = null;
      for (var i = 0; i <= c.N; i++) { c.EL[i] = c.W[i] / 2 + .1 + .70; c.ER[i] = c.W[i] / 2 + .1 + .25; }
      T.isElevated = function () { return true; };
    },
    ground: function (T, c) {
      // v5: 경로 y = 고가 노면 y (양방향 모두). 차·카메라가 노면에 붙는다
      for (var i = 0; i < c.N; i++) c.Y[i] = SH.toTL(c.X[i], c.Z[i]).y; c.Y[c.N] = c.Y[0];
      T.groundY = demY; T.deckAt = function (x, z, hint) { var r = T.locate(x, z, hint); return Math.abs(r.lat) <= 9.5 ? r.y : demY(x, z); }; }
  };
  // 서행(하행) 구간 끝: 경로 점 nwest 개. 끝에 닿으면 처음으로 돌아간다(시험 구간)
  SH.endS = function () { return SH._endS; };
  // ── 2. 고가 틀: t(동쪽 +) 에서 가운데선 ──
  // v5: 노면 높이표를 한 번 매끄럽게(2 m 마다 꺾이던 물매를 ±6 m 평균 두 번). 고가·경로·차·카메라가 모두 이 값을 쓴다
  (function () { var p, i, k; for (p = 0; p < 2; p++) { var a = DK.map(function (r) { return r[3]; }); for (i = 0; i < NT; i++) { var w = Math.min(3, i, NT - 1 - i), s = 0; for (k = -w; k <= w; k++) s += a[i + k]; DK[i][3] = s / (2 * w + 1); } } })();
  var Tt = new Float32Array(NT), X = new Float32Array(NT), Z = new Float32Array(NT), Y = new Float32Array(NT), TX = new Float32Array(NT), TZ = new Float32Array(NT);
  DK.forEach(function (r, i) { Tt[i] = r[0]; X[i] = r[1]; Z[i] = r[2]; Y[i] = r[3]; TX[i] = r[4]; TZ[i] = r[5]; });
  var FR = { x: 0, y: 0, z: 0, tx: 1, tz: 0, nx: 0, nz: 1 };
  function frame(t, o) { o = o || FR; var f = (t - Tt[0]) / (Tt[1] - Tt[0]), i = Math.max(0, Math.min(NT - 2, Math.floor(f))), u = Math.max(0, Math.min(1, f - i)); o.x = X[i] + (X[i + 1] - X[i]) * u; o.z = Z[i] + (Z[i + 1] - Z[i]) * u; o.y = Y[i] + (Y[i + 1] - Y[i]) * u; var tx = TX[i] + (TX[i + 1] - TX[i]) * u, tz = TZ[i] + (TZ[i + 1] - TZ[i]) * u, l = Math.sqrt(tx * tx + tz * tz); o.tx = tx / l; o.tz = tz / l; o.nx = -o.tz; o.nz = o.tx; return o; }
  SH.frame = frame;
  function P(t, l, h) { var f = frame(t); return [f.x + f.nx * l, f.y + h, f.z + f.nz * l]; }
  SH.P = P;
  // 점(x,z) → 고가 좌표 {t, l, y}. 가운데선 표를 훑는다(로딩 때만 쓴다)
  var near0 = 0;
  SH.camT = function (x, z) { return SH.toTL(x, z).t; };
  SH.toTL = function (x, z) { var b = 1e18, bi = near0, i, lo = 0, hi = NT - 1, step = 4; for (i = lo; i <= hi; i += step) { var dx = x - X[i], dz = z - Z[i], d = dx * dx + dz * dz; if (d < b) { b = d; bi = i; } } lo = Math.max(0, bi - step); hi = Math.min(NT - 1, bi + step); for (i = lo; i <= hi; i++) { dx = x - X[i]; dz = z - Z[i]; d = dx * dx + dz * dz; if (d < b) { b = d; bi = i; } } near0 = bi;
    var ex = x - X[bi], ez = z - Z[bi], a = ex * TX[bi] + ez * TZ[bi], t = Tt[bi] + a, f = frame(t), l = (x - f.x) * f.nx + (z - f.z) * f.nz; return { t: t, l: l, y: f.y, inside: t >= Tt[0] && t <= Tt[NT - 1] }; };

  // ── 3. 도시 모양 고리: 구운 다리 윗부분 빼기 + 보이는 면 목록 ──
  var CI = JRD.CITY;
  function inflate(b64) { var s = atob(b64), n = s.length, a = new Uint8Array(n); for (var i = 0; i < n; i++) a[i] = s.charCodeAt(i); return new Response(new Blob([a]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer().then(function (r) { return new Uint8Array(r); }); }
  SH.inflate = inflate;
  CI.hookGeo = function (geo, G) {
    softenRoad();
    var lit = loadLight();
    // 3-1. 고가 바닥판 위(노면 -0.3 m ~ +7 m, 가운데에서 10.5 m 안)의 구운 면은 빼고 새 고가로 바꾼다(밑면·기둥은 둔다)
    var t0 = D.t0 - 14, t1 = D.t1 + 14;
    geo.forEach(function (p) {
      var I = p.idx, Pp = p.g.attributes.position.array, cut = new Uint8Array(p.nt), n = 0, tt;
      for (tt = 0; tt < p.nt; tt++) {
        var a = I[tt * 3] * 3, b = I[tt * 3 + 1] * 3, c = I[tt * 3 + 2] * 3;
        var cx = (Pp[a] + Pp[b] + Pp[c]) / 3, cz = (Pp[a + 2] + Pp[b + 2] + Pp[c + 2]) / 3;
        if (cx < -620 || cx > 420 || cz < 100 || cz > 470) continue;
        var q = SH.toTL(cx, cz); if (q.t < t0 || q.t > t1 || Math.abs(q.l) > (q.t < D.t0 + 170 ? 26 : 10.6)) continue;
        if (Math.abs(q.l) > 10.6) { var ya = Math.max(Pp[a + 1], Pp[b + 1], Pp[c + 1]), yb = Math.min(Pp[a + 1], Pp[b + 1], Pp[c + 1]); if (yb > q.y - 1.3 && ya < q.y + 4.5) { cut[tt] = 1; n++; } continue; }
        var ymax = Math.max(Pp[a + 1], Pp[b + 1], Pp[c + 1]), ymin = Math.min(Pp[a + 1], Pp[b + 1], Pp[c + 1]);
        if (ymax > q.y - 0.3 && ymin > q.y - 6.5 && ymin < q.y + 7) { cut[tt] = 1; n++; }
        // v2: 서쪽 끝(램프가 붙는 곳)은 구운 다리가 더 넓다 — 방호벽 밖으로 보이던 넓은 판 윗부분도 뺀다

      }
      p.cut = cut; p.ncut = n;
    });
    SH.geo = geo; SH.G = G;
    // 3-2. 보이는 면 목록(구간별). 없으면(굽는 중) 화면 안의 모든 면
    var V = JRD.SHUTO_VIS, nseg0 = G.seg;
    // 화질별로 쓰는 면 묶음(저화질은 평평한 벽, 중·고는 파낸 벽): 원래 목록을 모든 구간에 걸쳐 합친다
    geo.forEach(function (p) { [['vis', 'setHigh'], ['vis1', 'setMid'], ['vis2', 'setLow']].forEach(function (q) { var A = p[q[0]], o = new Uint8Array(p.row), r, k; for (r = 0; r < nseg0; r++) for (k = 0; k < p.row; k++) o[k] |= A[r * p.row + k]; for (k = 0; k < p.nt; k++) if (p.cut[k]) o[k >> 3] &= ~(1 << (k & 7)); p[q[1]] = o; }); });
    if (!V || window.__SHUTO_NOVIS) { G.seg = 1; geo.forEach(function (p) { p.vis = p.setHigh; p.vis1 = p.setMid; p.vis2 = p.setLow; }); return lit; }
    var vis = Promise.all(V.parts.map(function (b) { return inflate(b); })).then(function (A) {
      G.seg = V.seg; geo.forEach(function (p, k) { var a = A[k]; if (a.length !== V.seg * p.row) { console.warn('shuto vis size', a.length, V.seg * p.row); } p.vis = p.vis1 = p.vis2 = a; });
      if (V.low) return Promise.all(V.low.map(function (b) { return inflate(b); })).then(function (B) { geo.forEach(function (p, k) { p.vis2 = B[k]; }); });
    });
    return Promise.all([vis, lit]);
  };

  // ── 3-3. v4: 노면 그림의 땜질 자국·검은 금을 약하게, 아스팔트 결은 살린다(로딩 때 한 번, 셰이더 비용 0) ──
  //   줄마다 가운데값 = 바퀴 자국만 남은 바탕. 큰 얼룩(땜질)은 42 %, 어두운 잔금은 27 % 만 남기고, 잔결은 60 % + 약한 알갱이(멀리서 지지직이 늘지 않게)
  function softenRoad() {
    var sh = CI.sheets; if (!JRD.SHUTO_TEX || !sh || !sh.length) return;
    var im = sh[sh.length - 1], W = im.width, c = document.createElement('canvas'), x; c.width = W; c.height = im.height; x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(im, 0, 0);
    var sm = document.createElement('canvas'), y = sm.getContext('2d'), bl = document.createElement('canvas'), z = bl.getContext('2d', { willReadFrequently: true }); sm.width = sm.height = 66; bl.width = bl.height = 528; y.imageSmoothingQuality = z.imageSmoothingQuality = 'high';
    var r = JRD.rng(911);
    [[0, 0], [1, 0], [2, 0], [3, 1]].forEach(function (q) {
      var X0 = q[0] * 528, Y0 = q[1] * 528, I = x.getImageData(X0, Y0, 528, 528), d = I.data, i, j, k, row = new Float32Array(528 * 3), a = new Uint8Array(528);
      y.drawImage(c, X0, Y0, 528, 528, 0, 0, 66, 66); z.drawImage(sm, 0, 0, 528, 528); var B = z.getImageData(0, 0, 528, 528).data;
      for (j = 0; j < 528; j++) for (k = 0; k < 3; k++) { for (i = 0; i < 528; i++) a[i] = d[(j * 528 + i) * 4 + k]; a.sort(); row[j * 3 + k] = a[264]; }
      var n = new Float32Array(265 * 265); for (i = 0; i < n.length; i++) n[i] = (r() - .5) * 8 + (r() > .965 ? 5 : 0);
      for (j = 0; j < 528; j++) for (i = 0; i < 528; i++) { var o = (j * 528 + i) * 4, g = n[(j >> 1) * 265 + (i >> 1)];
        for (k = 0; k < 3; k++) { var base = row[j * 3 + k], lo = B[o + k] - base, fine = d[o + k] - B[o + k]; d[o + k] = base + lo * .42 + (fine < 0 ? fine * .27 : fine * .6) + g - .2; } }
      x.putImageData(I, X0, Y0);
    });
    // v5: 방호벽·분리대·바깥 면(층 132~134)의 규칙적인 세로 빗물 줄을 45 % 로
    [[0, 1], [1, 1], [2, 1]].forEach(function (q) {
      var X0 = q[0] * 528, Y0 = q[1] * 528, I = x.getImageData(X0, Y0, 528, 528), d = I.data, i, j, k;
      y.drawImage(c, X0, Y0, 528, 528, 0, 0, 66, 66); z.drawImage(sm, 0, 0, 528, 528); var B = z.getImageData(0, 0, 528, 528).data;
      for (j = 0; j < 528; j++) for (k = 0; k < 3; k++) { var m = 0; for (i = 0; i < 528; i++) m += B[(j * 528 + i) * 4 + k]; m /= 528;
        for (i = 0; i < 528; i++) { var o = (j * 528 + i) * 4; d[o + k] = m + (B[o + k] - m) * .2 + (d[o + k] - B[o + k]) * .45; } }
      x.putImageData(I, X0, Y0);
    });
    sh[sh.length - 1] = c;
  }
  // ── 3-4. v4: 고가 전용 빛 지도(js/shuto_light.js, 만드는 법 tools/deckbake.py). R = 노면 햇빛, G = 노면 +0.9 m 햇빛, B = 하늘 열림 ──
  var LT = { value: null }, LM = { value: null };
  function loadLight() {
    var L = JRD.SHUTO_LIGHT, flat = function () { var t = new THREE.DataTexture(new Uint8Array([255, 255, 160, 255]), 1, 1, THREE.RGBAFormat); t.needsUpdate = true; LT.value = t; LM.value = new THREE.Vector4(0, 0, 0, 0); };
    if (!L) { flat(); return Promise.resolve(); }
    return new Promise(function (ok) { var m = new Image(); m.onload = function () { var t = new THREE.Texture(m); t.flipY = false; t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; t.generateMipmaps = false; t.minFilter = THREE.LinearFilter; t.magFilter = THREE.LinearFilter; t.needsUpdate = true; LT.value = t; LM.value = new THREE.Vector4(L.t0, 1 / (L.w * L.dt), L.l0, 1 / (L.h * L.dl)); ok(); }; m.onerror = function () { console.warn('shuto light'); flat(); ok(); }; m.src = 'data:image/webp;base64,' + L.data; });
  }

  // v5: 차에 비치는 해 — 고가 빛 지도(노면 +0.9 m, G)를 월드 xz 격자(1 m)로 옮겨, 차 도장·차 밑 그림자가 노면과 같은 그늘을 받는다
  var CW = SH.carLight = { t: { value: null }, m: { value: null } };
  function carLight() {
    var L = JRD.SHUTO_LIGHT, img = LT.value && LT.value.image; if (!L || !img || !img.getContext && !img.width || L.w < 2) return;
    var c = document.createElement('canvas'), x = c.getContext('2d', { willReadFrequently: true }); c.width = L.w; c.height = L.h; x.drawImage(img, 0, 0); var S = x.getImageData(0, 0, L.w, L.h).data;
    var x0 = -640, z0 = 80, W = 1088, H = 416, d = new Uint8Array(W * H * 4).fill(255), t, l, f = {};
    for (t = L.t0; t < L.t0 + L.w * L.dt; t += .6) { frame(t, f); var i = Math.min(L.w - 1, (t - L.t0) / L.dt | 0);
      for (l = -8.6; l <= 8.6; l += .6) { var u = Math.round(f.x + f.nx * l - x0), v = Math.round(f.z + f.nz * l - z0), j = Math.max(0, Math.min(L.h - 1, (l - L.l0) / L.dl | 0)); if (u >= 0 && u < W && v >= 0 && v < H) d[(v * W + u) * 4] = S[(j * L.w + i) * 4 + 1]; } }
    var tex = new THREE.DataTexture(d, W, H, THREE.RGBAFormat); tex.magFilter = tex.minFilter = THREE.LinearFilter; tex.needsUpdate = true; CW.t.value = tex; CW.m.value = new THREE.Vector4(x0 - .5, z0 - .5, 1 / W, 1 / H);
    var from = 'float sh = mix(bk.r, q.y, q.x) * (1. - q.w), op';
    [JRD.CARP.body(), JRD.CARP.glass()].forEach(function (m) { if (m.fragmentShader.indexOf(from) < 0) { console.warn('carlight patch'); return; }
      m.fragmentShader = m.fragmentShader.replace(from, 'float sh = texture(dkW, (vP.xz - dkWM.xy) * dkWM.zw).r, op').replace('uniform sampler2D bkT, skT, nlT;', 'uniform sampler2D bkT, skT, nlT, dkW; uniform vec4 dkWM;'); m.uniforms.dkW = CW.t; m.uniforms.dkWM = CW.m; m.needsUpdate = true; });
  }

  // ── 3-5. v4: 고가 전용 가벼운 재질 — city.js 의 낮·석양 경로 중 고가에 필요한 것만(그림 1번 + 빛 지도 1번, 안개·해 번짐은 도시와 같은 식) ──
  var DVS = ['in vec2 cuv; in vec4 ccol; in vec4 cmt; in vec4 cn; in vec4 aTL;', 'uniform vec4 dkM; uniform sampler2D skT;', 'flat out vec3 vSk; flat out vec3 vF; out vec3 vP; out vec2 vU; out vec4 vC; flat out vec2 vM; out vec2 vL; out vec2 vH;',
    'void main() { vP = position; vU = cuv / 1024.; vC = vec4(ccol.rgb * 1.275, ccol.a); vM = vec2(cmt.x, cmt.z / 255.); vF = normalize(cn.xyz); vL = vec2((aTL.x - dkM.x) * dkM.y, (aTL.y - dkM.z) * dkM.w); vH = aTL.zw;',
    // 벽·분리대가 받는 하늘빛은 면 방향만으로 정해진다 — 꼭짓점에서 한 번만 읽는다
    ' vec3 sd = normalize(vec3(vF.x, .30, vF.z) + vec3(1e-5, 0., 0.)); vSk = textureLod(skT, vec2(.5 + .25 * sd.x, clamp(.125 + sd.y * (.557 + .318 * sd.y * sd.y), .003, .997)), 3.5).rgb; vSk *= vSk;',
    // 차선·신축이음(노면 위 8~12 mm): 화면 자리는 그대로, 깊이만 카메라 쪽으로 당겨 멀리서 노면과 다투지 않게
    ' vec3 p = position; if (aTL.z > .004 && aTL.z < .02 && abs(aTL.y) < 8.06) p = cameraPosition + (p - cameraPosition) * (1. - aTL.z * .07);', ' gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.); }'].join('\n');
  function deckFS(low) {
    return [JRD.LITE ? '#define LITE' : '', 'precision highp float; precision highp sampler2DArray;', 'uniform sampler2DArray tx; uniform sampler2D dkT; uniform vec3 sun, sunC, ambC, fogC, skA, skB; uniform vec4 fog; uniform float wet;',
      'flat in vec3 vSk; flat in vec3 vF; in vec3 vP; in vec2 vU; in vec4 vC; flat in vec2 vM; in vec2 vL; in vec2 vH; out vec4 o;',
      'void main() {', ' float ly = vM.x, gz = vM.y, h = vH.x; vec4 t = texture(tx, vec3(vU, ly)' + (JRD.LITE ? ', .35' : '') + '); vec3 lm = texture(dkT, vL).rgb;',
      ' vec3 V = vP - cameraPosition; float dist = length(V); V /= dist; vec3 N = vF;',
      ' float sh = mix(lm.r, lm.g, clamp(h * 1.11, 0., 1.)); sh = mix(sh, 1., smoothstep(2.5, 9., h)) * smoothstep(-.3, -.02, h);',
      ' float op = .3 + .7 * (.56 + .44 * lm.b); if (N.y < -.5) op *= .55;',
      ' vec3 a = t.rgb * vC.rgb; a *= a; float nl = max(0., dot(N, sun));',
      ' float dk = N.y < .5 && N.y > -.5 ? 1. - smoothstep(0., .12, nl * sh) : 0.; op *= 1. + .26 * dk;',
      ' vec3 c = a * (ambC * op * vC.a + sunC * nl * sh);',
      ' if (N.y > .5) {', '  if (ly > 127.5) { float lu = dot(c, vec3(.42, .43, .15)); c = mix(c, vec3(lu) * vec3(1.06, 1., .95), .16); }',
      '  vec3 Rr = reflect(V, N); float sd = max(dot(Rr, sun), 0.), s7 = sd * sd * sd; s7 *= s7 * sd; float gl = (s7 * .15 + pow(sd, 40.) * 1.1) * (.30 + gz * 3.2) * (.65 + .7 * t.g); c += (sunC * vec3(.55, .60, .72) + vec3(.22, .15, .08)) * gl * sh * .46;',
      low ? '' : '  float f = 1. - abs(dot(N, V)); f *= f; f *= f; if (gz > 0.) c += skA * skA * f * (gz * .9 + wet) * op * .5;',
      ' }',
      '#ifdef LITE', ' else if (gz > 0. && dist < 200.) {', '#else', ' else if (gz > 0.) {', '#endif', ' float l = dot(t.rgb, vec3(.33)), f = 1. - abs(dot(N, V)); f *= f; f *= f;',
      low ? '  f = 1. + dot(N, V); f *= f; f *= f; c += mix(vec3(.60, .66, .73), vec3(.19, .33, .57), clamp(V.y * 1.4, 0., 1.)) * ((.08 + .8 * f) * min(1., gz * 4.) * clamp((.60 - t.g) * 3.2, 0., 1.) * op);'
        : '  if (l < .6) { vec3 r = mix(skA, skB, clamp(reflect(V, N).y * 1.5, 0., 1.)); c += r * r * (.08 + .8 * f) * min(1., gz * 4.) * smoothstep(.62, .25, l) * op; }',
      ' }',
      ' if (abs(N.y) < .5) { float bl = 1. - smoothstep(0., .10, nl * sh); c += a * vSk * op * .24 * bl * .55; c += a * vec3(.30, .15, .065) * exp(-max(vH.y, 0.) * .075) * op * (.45 + .55 * bl) * .55; }',
      ' c = max(c, 0.); c /= 1. + .20 * c * c;',
      ' c = sqrt(max(c, 0.)); float fg = clamp((dist - fog.x) * fog.y, 0., 1.); fg = fg * fg * fog.z; float sd2 = max(dot(V, sun), 0.), sg = sd2 * sd2 * sd2 * sd2 * sd2; vec3 fC = mix(fogC, vec3(1.0, .66, .40), sg * .85); fg = min(1., fg * (1. + sg * .7) + sg * smoothstep(80., 600., dist) * .20); c = mix(c, fC, fg); float sg2 = pow(sd2, 60.) * .50 + pow(sd2, 14.) * .14; c = mix(c, vec3(1.08, .84, .58), min(.8, sg2) * smoothstep(12., 200., dist));',
      ' o = vec4(c, 1.); }'].join('\n');
  }
  function deckMat(U) {
    var q = JRD.Q.name;
    var m = new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: DVS, fragmentShader: deckFS(q === 'low') });
    m.uniforms = { tx: { value: CI.tx() }, skT: U.sk, dkT: LT, dkM: LM, sun: U.sun, sunC: U.sunC, ambC: U.ambC, fogC: U.fogC, fog: U.fog, wet: U.wet, skA: U.skA, skB: U.skB }; return m;
  }
  // 꼭짓점마다 고가 좌표 (t, l, 노면에서 높이, 땅에서 높이)
  function addTL(g) { var p = g.attributes.position.array, n = p.length / 3, a = new Float32Array(n * 4), i; for (i = 0; i < n; i++) { var q = SH.toTL(p[i * 3], p[i * 3 + 2]); a[i * 4] = q.t; a[i * 4 + 1] = q.l; a[i * 4 + 2] = p[i * 3 + 1] - q.y; a[i * 4 + 3] = p[i * 3 + 1] - demY(p[i * 3], p[i * 3 + 2]); } g.setAttribute('aTL', new THREE.BufferAttribute(a, 4)); return g; }

  // ── 4. 석양: 하늘 그림(정거원통), 빛 색, 낮은 해 ──
  // 해: 방위 252°(서남서, v2: 고가 방향에 맞춤), 고도 7°. 서쪽으로 달리면 해가 앞에 있다. 구운 빛(city_tokyo_day.js light)도 같은 해로 구웠다
  var AZ = 252 * Math.PI / 180, EL = 7 * Math.PI / 180;
  SH.sun = [Math.sin(AZ) * Math.cos(EL), Math.sin(EL), -Math.cos(AZ) * Math.cos(EL)];
  // v3: 하늘을 다시 그렸다 — 해 쪽 지평선은 진한 주황, 그 위 분홍·자홍 띠, 천정은 보랏빛 남색, 해 둘레는 넓고 부드러운 빛.
  //     해 반대쪽은 지구 그림자(회보라) 위에 분홍 띠(벨트 오브 비너스). 바탕은 1024×512 로 칸마다 계산해 키우고, 구름 줄은 2048 판에 그린다. 고정(움직이지 않음)
  function hx(h) { return [parseInt(h.slice(1, 3), 16) / 255, parseInt(h.slice(3, 5), 16) / 255, parseInt(h.slice(5, 7), 16) / 255]; }
  function ramp(st, e) { var i; if (e <= st[0][0]) return st[0][1]; for (i = 1; i < st.length; i++) if (e <= st[i][0]) { var k = (e - st[i - 1][0]) / (st[i][0] - st[i - 1][0]), A = st[i - 1][1], B = st[i][1]; k = k * k * (3 - 2 * k); return [A[0] + (B[0] - A[0]) * k, A[1] + (B[1] - A[1]) * k, A[2] + (B[2] - A[2]) * k]; } return st[st.length - 1][1]; }
  var SKY_SUN = [[0, '#ff7a2e'], [2.5, '#ff8f3e'], [6, '#fba154'], [11, '#f39a6a'], [17, '#e98479'], [25, '#d46f8c'], [36, '#9d6298'], [50, '#62559a'], [68, '#3a3f80'], [90, '#262b63']].map(function (q) { return [q[0], hx(q[1])]; });
  var SKY_ANTI = [[0, '#857b9f'], [2.5, '#9a86a6'], [5, '#c98fa6'], [10, '#dc9eac'], [17, '#c493ad'], [27, '#9283ad'], [42, '#62679e'], [62, '#3d4683'], [90, '#262b63']].map(function (q) { return [q[0], hx(q[1])]; });
  var SKY_LOW_SUN = [[0, '#d98a5e'], [1.5, '#9a6152'], [6, '#5c4044'], [30, '#352a32']].map(function (q) { return [q[0], hx(q[1])]; });
  var SKY_LOW_ANTI = [[0, '#7d6f8c'], [1.5, '#5e5266'], [6, '#433a48'], [30, '#2a2630']].map(function (q) { return [q[0], hx(q[1])]; });
  SH.skyRamp = { sun: SKY_SUN, anti: SKY_ANTI };
  function skyCanvas() {
    var W = 2048, H = 1024, c = document.createElement('canvas'); c.width = W; c.height = H; var x = c.getContext('2d');
    var hz = H * (1 - .125);   // 지평선(높이 0°) 줄
    var su = Math.atan2(SH.sun[0], -SH.sun[2]) / (2 * Math.PI); if (su < 0) su += 1; var sx = su * W, sy = hz - (EL / (Math.PI / 2)) * .875 * H;
    SH.skySun = [sx, sy];
    // 1) 바탕: 1024×512 칸마다(높이·해와의 방위 차·해와의 각거리)
    var w2 = 1024, h2 = 512, b = document.createElement('canvas'); b.width = w2; b.height = h2; var bx = b.getContext('2d'), I = bx.createImageData(w2, h2), d = I.data, sv = SH.sun, i, j;
    for (j = 0; j < h2; j++) { var yy = (j + .5) / h2 * H, e = (hz - yy) / (.875 * H) * 90, er = e * Math.PI / 180, ce = Math.cos(er), se = Math.sin(er);
      for (i = 0; i < w2; i++) { var u = (i + .5) / w2, az = u * 2 * Math.PI, dx = Math.sin(az) * ce, dz = -Math.cos(az) * ce, cs = dx * sv[0] + se * sv[1] + dz * sv[2], ang = Math.acos(Math.max(-1, Math.min(1, cs)));
        var du = Math.abs(((u - su) % 1 + 1.5) % 1 - .5) * 2, wa = du * du * (3 - 2 * du), A, B2, col;
        if (e >= 0) { A = ramp(SKY_SUN, e); B2 = ramp(SKY_ANTI, e); } else { A = ramp(SKY_LOW_SUN, -e); B2 = ramp(SKY_LOW_ANTI, -e); }
        col = [A[0] + (B2[0] - A[0]) * wa, A[1] + (B2[1] - A[1]) * wa, A[2] + (B2[2] - A[2]) * wa];
        // 해 둘레 빛: 넓고 부드럽게(지평선 가까이 더 넓게)
        var lo = 1 - Math.min(1, Math.max(0, e) / 45) * .55, g1 = Math.exp(-ang / .55) * .30 * lo, g2 = Math.exp(-ang / .15) * .40, g3 = Math.exp(-ang / .035) * .75, g4 = Math.exp(-ang / .012);
        if (e < 0) { var f = Math.exp(e / 2.2); g1 *= f; g2 *= f; g3 *= f; g4 *= f; }
        var gr = 1 * g1 + 1 * g2 + 1 * g3 + 1 * g4, gg = .46 * g1 + .62 * g2 + .84 * g3 + .97 * g4, gb = .16 * g1 + .30 * g2 + .58 * g3 + .88 * g4;
        col = [1 - (1 - col[0]) * (1 - Math.min(1, gr)), 1 - (1 - col[1]) * (1 - Math.min(1, gg)), 1 - (1 - col[2]) * (1 - Math.min(1, gb))];
        var k = (j * w2 + i) * 4; d[k] = col[0] * 255; d[k + 1] = col[1] * 255; d[k + 2] = col[2] * 255; d[k + 3] = 255; } }
    bx.putImageData(I, 0, 0); x.imageSmoothingEnabled = true; x.imageSmoothingQuality = 'high'; x.drawImage(b, 0, 0, W, H);
    // 2) 구름 줄(고층의 얇은 띠): 해 쪽은 금빛·주황, 그 밖은 분홍·자홍, 높고 먼 쪽은 회보라. 결정적 난수
    var r = JRD.rng(4242), n;
    for (n = 0; n < 70; n++) {
      var el = 2.5 + Math.pow(r(), 1.35) * 30, cy = hz - el / 90 * .875 * H, cx = r() * W, w = 90 + r() * 460, h = 3 + r() * 9 * (1 + el / 30), du2 = Math.abs(((cx - sx) / W + 1.5) % 1 - .5) * 2, near = Math.max(0, 1 - du2 * 2.4), hi = Math.min(1, el / 30);
      var cA = [255, 186, 110], cB = [242, 128, 150], cC = [150, 118, 160], col2 = near > 0 ? [cA[0] * near + cB[0] * (1 - near), cA[1] * near + cB[1] * (1 - near), cA[2] * near + cB[2] * (1 - near)] : cB;
      col2 = [col2[0] + (cC[0] - col2[0]) * hi * (1 - near) * .8, col2[1] + (cC[1] - col2[1]) * hi * (1 - near) * .8, col2[2] + (cC[2] - col2[2]) * hi * (1 - near) * .8];
      var al = (.14 + .26 * r()) * (1 - .35 * hi), cs2 = col2.map(Math.round).join(','), gg2 = x.createLinearGradient(0, cy - h, 0, cy + h);
      gg2.addColorStop(0, 'rgba(' + cs2 + ',0)'); gg2.addColorStop(.55, 'rgba(' + cs2 + ',' + al.toFixed(3) + ')'); gg2.addColorStop(1, 'rgba(' + cs2 + ',0)');
      x.fillStyle = gg2; for (var o = -1; o <= 1; o++) { x.beginPath(); x.ellipse(cx + o * W, cy, w, h, 0, 0, Math.PI * 2); x.fill(); }
    }
    // 3) 해 원반(가장자리만 부드럽게, 흔들리지 않음)
    var sg = x.createRadialGradient(sx, sy, 0, sx, sy, 10); sg.addColorStop(0, 'rgba(255,250,236,1)'); sg.addColorStop(.65, 'rgba(255,244,214,1)'); sg.addColorStop(1, 'rgba(255,226,170,0)'); x.fillStyle = sg; x.beginPath(); x.arc(sx, sy, 10, 0, Math.PI * 2); x.fill();
    return c;
  }
  SH.skyCanvas = skyCanvas;
  CI.dusk = true; CI.sunDir = SH.sun;
  if (CI.LOOK && CI.LOOK.tokyo) CI.LOOK.tokyo.dusk[2] = 0xc0868a;   // v3: 안개 색을 새 하늘의 지평선 색에 맞춤
  CI.skyHook = function () { return skyCanvas(); };

  // ── 5. 고가 모양: 구운 도시와 같은 재질(빛·그늘·안개가 같다) ──
  // 꼭짓점 하나 = 위치 + cuv(×1024) + 색(rgba) + 재질(층, 씨앗, 반사, 종류) + 면 방향
  function Mk() { this.p = []; this.u = []; this.c = []; this.m = []; this.n = []; }
  Mk.prototype.tri = function (a, b, c, ua, ub, uc, M) {
    var ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2], nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx, l = Math.sqrt(nx * nx + ny * ny + nz * nz) || 1; nx /= l; ny /= l; nz /= l;
    var P = [a, b, c], U = [ua, ub, uc]; for (var k = 0; k < 3; k++) { this.p.push(P[k][0], P[k][1], P[k][2]); this.u.push(Math.round(U[k][0] * 1024), Math.round(U[k][1] * 1024)); this.c.push(M.c[0], M.c[1], M.c[2], M.c[3]); this.m.push(M.L, M.s || 0, M.z || 0, M.w || 0); this.n.push(Math.round(nx * 127), Math.round(ny * 127), Math.round(nz * 127), 127); }
  };
  // 네 점(둘레 차례) + 바깥 방향 힌트: 감는 방향을 힌트에 맞춘다
  Mk.prototype.quad = function (a, b, c, d, ua, ub, uc, ud, M, hx, hy, hz) {
    var ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2], nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
    if (nx * hx + ny * hy + nz * hz < 0) { this.tri(a, c, b, ua, uc, ub, M); this.tri(a, d, c, ua, ud, uc, M); } else { this.tri(a, b, c, ua, ub, uc, M); this.tri(a, c, d, ua, uc, ud, M); }
  };
  Mk.prototype.geo = function () {
    var g = new THREE.BufferGeometry(), n = this.p.length / 3, rest = new Uint8Array(n * 12), I16 = new Int16Array(rest.buffer), i;
    for (i = 0; i < n; i++) { I16[i * 6] = this.u[i * 2]; I16[i * 6 + 1] = this.u[i * 2 + 1]; rest[i * 12 + 4] = this.c[i * 4]; rest[i * 12 + 5] = this.c[i * 4 + 1]; rest[i * 12 + 6] = this.c[i * 4 + 2]; rest[i * 12 + 7] = this.c[i * 4 + 3]; rest[i * 12 + 8] = this.m[i * 4]; rest[i * 12 + 9] = this.m[i * 4 + 1]; rest[i * 12 + 10] = this.m[i * 4 + 2]; rest[i * 12 + 11] = this.m[i * 4 + 3]; }
    var B16 = new THREE.InterleavedBuffer(I16, 6), B8 = new THREE.InterleavedBuffer(rest, 12);
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(this.p), 3)); g.setAttribute('cuv', new THREE.InterleavedBufferAttribute(B16, 2, 0, false)); g.setAttribute('ccol', new THREE.InterleavedBufferAttribute(B8, 4, 4, true)); g.setAttribute('cmt', new THREE.InterleavedBufferAttribute(B8, 4, 8, false));
    g.setAttribute('cn', new THREE.BufferAttribute(new Int8Array(this.n), 4, true)); g.computeBoundingSphere(); return g;
  };
  Mk.prototype.triH = function (a, b, c, ua, ub, uc, M, hx, hy, hz) { var ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2]; if ((uy * vz - uz * vy) * hx + (uz * vx - ux * vz) * hy + (ux * vy - uy * vx) * hz < 0) this.tri(a, c, b, ua, uc, ub, M); else this.tri(a, b, c, ua, ub, uc, M); };
  SH.Mk = Mk;
  // 재질: 층 번호는 구운 도시 그림 배열(docs/ATLAS 의 128층)
  function M(L, r, g, b, a, z, s) { return { L: L, c: [Math.round(r * 200), Math.round(g * 200), Math.round(b * 200), Math.round((a === undefined ? 1 : a) * 255)], z: z || 0, s: s || 0 }; }
  var MAT = SH.MAT = {
    asph: M(100, .80, .83, .92, 1, 45, 11), asph2: M(99, .86, .86, .88, 1, 30, 12),
    paint: M(106, 1.0, 1.0, .98, 1, 16, 3), paintY: M(106, 1.0, .80, .30, 1, 16, 3),
    conc: M(112, .84, .85, .86, .9, 0, 21), concB: M(105, .76, .77, .79, .9, 0, 22), concD: M(112, .78, .77, .75, .8, 0, 23),
    steel: M(112, .70, .76, .77, .9, 14, 31), steelD: M(112, .46, .50, .52, .8, 10, 32), post: M(112, .56, .61, .63, .9, 10, 31), joint: M(99, .40, .40, .41, 1, 16, 41),
    pole: M(112, .78, .80, .80, .95, 18, 51), dark: M(99, .30, .31, .33, .9, 10, 52), rubber: M(99, .20, .20, .21, .9, 0, 53),
    // v2: 사진 바탕 그림(js/shuto_tex.js, 층 128~135) — 노면 4벌(땜질·바퀴 자국·기름 줄), 닳은 차선, 빗물 줄 방호벽·분리대·바깥 면
    road: [M(128, .68, .665, .67, 1, 45, 11), M(129, .68, .665, .67, 1, 45, 11), M(130, .68, .665, .67, 1, 45, 11), M(135, .68, .665, .67, 1, 45, 11)],   // v3: 더 짙은 아스팔트(따뜻한 회색), 금빛 윤기는 그대로
    paintW: M(131, 1.0, 1.0, .98, 1, 16, 3), barr: M(132, .97, .96, .95, .9, 0, 21), medn: M(133, .80, .80, .80, .9, 0, 22), fasc: M(134, .92, .91, .90, .8, 0, 23)
  };
  if (JRD.SHUTO_TEX) { CI.moreSheets = [JRD.SHUTO_TEX]; CI.moreLayers = 8; }
  // 단면을 t 를 따라 쓸어 만든다. prof: [[l,h], …] (차례대로 이은 선), side: 바깥 방향(l, h) 힌트 하나 또는 마디별
  function sweep(mk, ta, tb, prof, hint, Mt, us, vs, dt) {
    dt = dt || 2; if (JRD.LITE_DRAW) dt *= 1.7; var n = Math.max(1, Math.ceil((tb - ta) / dt)), i, k, f0 = {}, f1 = {};
    for (i = 0; i < n; i++) {
      var t0 = ta + (tb - ta) * i / n, t1 = ta + (tb - ta) * (i + 1) / n; frame(t0, f0); frame(t1, f1);
      var u0 = ((t0 % 64) + 64) % 64 / us, u1 = u0 + (t1 - t0) / us, v = 0;
      for (k = 0; k < prof.length - 1; k++) {
        var A = prof[k], B = prof[k + 1], seg = Math.hypot(B[0] - A[0], B[1] - A[1]), hh = hint[k] || hint, v1 = v + seg / vs;
        var a = [f0.x + f0.nx * A[0], f0.y + A[1], f0.z + f0.nz * A[0]], b = [f1.x + f1.nx * A[0], f1.y + A[1], f1.z + f1.nz * A[0]], c = [f1.x + f1.nx * B[0], f1.y + B[1], f1.z + f1.nz * B[0]], d = [f0.x + f0.nx * B[0], f0.y + B[1], f0.z + f0.nz * B[0]];
        mk.quad(a, b, c, d, [u0, v], [u1, v], [u1, v1], [u0, v1], Mt, f0.nx * hh[0], hh[1], f0.nz * hh[0]); v = v1;
      }
    }
  }
  // 상자(고가 좌표): t 가운데, l 가운데, 바닥 높이 h0, 크기(길이 dt, 폭 dl, 높이 dh). 옆면 넷 + 윗면(+아랫면)
  function box(mk, t, l, h0, dt, dl, dh, Mt, bottom, us) {
    us = us || 1; var f = frame(t), ax = f.tx, az = f.tz, nx = f.nx, nz = f.nz, cx = f.x + nx * l, cz = f.z + nz * l, y0 = f.y + h0, y1 = y0 + dh, hx = dt / 2, hl = dl / 2;
    function q(a, b) { return [cx + ax * a + nx * b, cz + az * a + nz * b]; }
    var c = [q(-hx, -hl), q(hx, -hl), q(hx, hl), q(-hx, hl)], k;
    for (k = 0; k < 4; k++) { var A = c[k], B = c[(k + 1) % 4], mx = (A[0] + B[0]) / 2 - cx, mz = (A[1] + B[1]) / 2 - cz, w = Math.hypot(B[0] - A[0], B[1] - A[1]) / us, h = dh / us;
      mk.quad([A[0], y0, A[1]], [B[0], y0, B[1]], [B[0], y1, B[1]], [A[0], y1, A[1]], [0, 0], [w, 0], [w, h], [0, h], Mt, mx, 0, mz); }
    var W = dt / us, L = dl / us;
    mk.quad([c[0][0], y1, c[0][1]], [c[1][0], y1, c[1][1]], [c[2][0], y1, c[2][1]], [c[3][0], y1, c[3][1]], [0, 0], [W, 0], [W, L], [0, L], Mt, 0, 1, 0);
    if (bottom) mk.quad([c[0][0], y0, c[0][1]], [c[1][0], y0, c[1][1]], [c[2][0], y0, c[2][1]], [c[3][0], y0, c[3][1]], [0, 0], [W, 0], [W, L], [0, L], Mt, 0, -1, 0);
  }
  SH.sweep = sweep; SH.box = box;

  // ── 5-1. 지붕: 구운 도시에는 길에서 안 보이는 지붕이 빠져 있다(고가에서는 보인다). tools/roofs.py 가 만든 다각형으로 덮는다 ──
  SH.roofs = function (mk) {
    var RF = JRD.SHUTO_ROOF; if (!RF) return; var PAL = [[.80, .80, .78], [.70, .71, .70], [.86, .84, .80], [.62, .66, .62], [.74, .70, .66], [.90, .90, .88], [.58, .60, .62]];
    RF.p.forEach(function (q) { var h = q[0], c = PAL[q[1] % PAL.length], Mt = M(q[1] % 3 ? 112 : 105, c[0], c[1], c[2], .92, 0, q[1]), V = q[2], I = q[3], k;
      function pt(i) { return [V[i * 2], h, V[i * 2 + 1]]; } function uv(i) { return [((V[i * 2] % 64) + 64) % 64 / 4, ((V[i * 2 + 1] % 64) + 64) % 64 / 4]; }
      for (k = 0; k < I.length; k += 3) { var a = I[k], b = I[k + 1], cc = I[k + 2], ua = uv(a), ub = uv(b), uc = uv(cc); ub = [ua[0] + (V[b * 2] - V[a * 2]) / 4, ua[1] + (V[b * 2 + 1] - V[a * 2 + 1]) / 4]; uc = [ua[0] + (V[cc * 2] - V[a * 2]) / 4, ua[1] + (V[cc * 2 + 1] - V[a * 2 + 1]) / 4]; mk.triH(pt(a), pt(b), pt(cc), ua, ub, uc, Mt, 0, 1, 0); } });
    // 옥상 설비(실외기·물탱크·승강기 기계실): 회색 상자
    RF.b.forEach(function (q) { var x = q[0], z = q[1], y = q[2], w = q[3] / 2, d = q[4] / 2, hh = q[5], r = q[6], ca = Math.cos(r), sa = Math.sin(r), Mt = [MAT.concB, MAT.steel, MAT.conc][q[7]];
      var c = [[-w, -d], [w, -d], [w, d], [-w, d]].map(function (p) { return [x + p[0] * ca - p[1] * sa, z + p[0] * sa + p[1] * ca]; }), k;
      for (k = 0; k < 4; k++) { var A = c[k], B = c[(k + 1) % 4], L = Math.hypot(B[0] - A[0], B[1] - A[1]); mk.quad([A[0], y, A[1]], [B[0], y, B[1]], [B[0], y + hh, B[1]], [A[0], y + hh, A[1]], [0, 0], [L, 0], [L, hh], [0, hh], Mt, (A[0] + B[0]) / 2 - x, 0, (A[1] + B[1]) / 2 - z); }
      mk.quad([c[0][0], y + hh, c[0][1]], [c[1][0], y + hh, c[1][1]], [c[2][0], y + hh, c[2][1]], [c[3][0], y + hh, c[3][1]], [0, 0], [1, 0], [1, 1], [0, 1], Mt, 0, 1, 0); });
  };
  SH.buildViaduct = function (mk, lens, walls) {
    var t0 = D.t0 - 12, t1 = D.t1 + 12, H = DIM, s, k, sd;
    // 노면(아스팔트): 양쪽 차도. 분리대 밑은 콘크리트
    // v2: 12.8 m 토막마다 노면 그림 4벌 중 하나(분리대 옆이 그림의 위). 그림 한 장 = 길 12.8 m × 차도 폭 7.75 m
    for (var c0 = Math.floor(t0 / 12.8) * 12.8, ck = 0; c0 < t1; c0 += 12.8, ck++) { var ca = Math.max(t0, c0), cb = Math.min(t1, c0 + 12.8), kk = Math.round(c0 / 12.8);
      sweep(mk, ca, cb, [[-H.medH, 0], [-H.curb, 0]], [0, 1], MAT.road[((kk * 2654435761 + 977) >>> 0) % 4], 12.8, H.curb - H.medH, 1.6);
      sweep(mk, ca, cb, [[H.medH, 0], [H.curb, 0]], [0, 1], MAT.road[((kk * 2246822519 + 3266489917) >>> 0) % 4], 12.8, H.curb - H.medH, 1.6); }
    // 가운데 분리대(콘크리트, 0.95 m): 비탈 옆면 둘 + 윗면
    sweep(mk, t0, t1, [[-H.medH, 0], [-H.medTop - .02, H.medHt * .25], [-H.medTop, H.medHt], [H.medTop, H.medHt], [H.medTop + .02, H.medHt * .25], [H.medH, 0]], [[-1, .4], [-1, .05], [0, 1], [1, .05], [1, .4]], MAT.medn, 4, 2.22);
    // 바깥 방호벽(양쪽): 연석 → 비탈 안쪽 면 → 윗면 → 바깥 면 → 바닥판 옆(지복) → 거더
    for (sd = -1; sd <= 1; sd += 2) {
      var pr = [[H.curb, 0], [H.curb + .02, .12], [H.curb + .10, .26], [H.barTop, H.barH], [H.half, H.barH], [H.half, -.45], [H.half - .55, -.45], [H.half - .70, -H.girder], [H.half - 2.2, -H.girder]];
      var hn = [[-1, .3], [-1, .6], [-1, .25], [0, 1], [1, 0], [0, -1], [1, -.05], [0, -1]];
      if (sd < 0) { pr = pr.map(function (q) { return [-q[0], q[1]]; }); hn = hn.map(function (q) { return [-q[0], q[1]]; }); }
      sweep(mk, t0, t1, pr.slice(0, 5), hn.slice(0, 4), MAT.barr, 4, 1.6);
      if (!JRD.LITE_DRAW) { sweep(mk, t0, t1, pr.slice(4, 7), hn.slice(4, 6), MAT.fasc, 4, 2.1);
      sweep(mk, t0, t1, pr.slice(6), hn.slice(6), MAT.steel, 3, 3); }
    }
    // 바닥판 밑면(두 거더 사이) — 위에서는 안 보이지만 고가 밑에서 하늘이 비치지 않게
    if (!JRD.LITE_DRAW) { sweep(mk, t0, t1, [[-H.half + 2.2, -H.girder], [H.half - 2.2, -H.girder]], [0, -1], MAT.steelD, 4, 4);
    sweep(mk, t0, t1, [[-H.half, -.45], [-H.half + .55, -.45]], [0, -1], MAT.concD, 2, 2); }
    // 차선: 서행(+l) 오른쪽 가장자리 0.75, 차로 사이 4.0(8 m 칠, 12 m 빔), 왼쪽 가장자리 7.25. 상행은 거울
    var lw = .15, ly = .012;
    for (sd = -1; sd <= 1; sd += 2) {
      [H.mark, H.mark + 2 * H.lane].forEach(function (l) { var a = sd * (l - lw / 2), b = sd * (l + lw / 2); sweep(mk, t0, t1, [[Math.min(a, b), ly], [Math.max(a, b), ly]], [0, 1], MAT.paintW, 4, 1, 2); });
      for (s = Math.ceil(t0 / 20) * 20; s < t1 - 8; s += 20) { var a = sd * (H.mark + H.lane - lw / 2), b = sd * (H.mark + H.lane + lw / 2); sweep(mk, s, s + 8, [[Math.min(a, b), ly], [Math.max(a, b), ly]], [0, 1], MAT.paintW, 4, 1, 2); }
    }
    // 신축이음: 40 m 마다 노면을 가로지르는 가는 쇠판(폭 .12 m) + 고무 줄눈
    for (s = Math.ceil(t0 / H.jointEvery) * H.jointEvery; s < t1; s += H.jointEvery) {
      sweep(mk, s - .06, s + .06, [[-H.curb, .008], [-H.medH, .008]], [0, 1], MAT.joint, 1, 1, .12);
      sweep(mk, s - .06, s + .06, [[H.medH, .008], [H.curb, .008]], [0, 1], MAT.joint, 1, 1, .12);
      sweep(mk, s - .012, s + .012, [[-H.curb, .011], [-H.medH, .011]], [0, 1], MAT.rubber, 1, 1, .024);
      sweep(mk, s - .012, s + .012, [[H.medH, .011], [H.curb, .011]], [0, 1], MAT.rubber, 1, 1, .024);
    }
    // G7: 유리 방음벽은 두 구간(한쪽씩, 끝은 비스듬히)만. 나머지는 방호벽 위 은회색 가로 난간 한 줄, 40~140 은 흡음판
    var GL = [[1, 250, 346], [-1, -156, -66]], AB = [1, 40, 140], wt0 = D.t0 - 10, wt1 = D.t1 + 10, TOP = H.barH + 1.5;
    function ends(a, b, t) { return H.barH + .08 + (TOP - H.barH - .08) * Math.max(0, Math.min(1, Math.min(t - a, b - t) / 7)); }
    for (sd = -1; sd <= 1; sd += 2) {
      var spans = GL.filter(function (g) { return g[0] === sd; }).map(function (g) { return [g[1], g[2], 1]; }); if (AB[0] === sd) spans.push([AB[1], AB[2], 2]);
      spans.sort(function (p, q) { return p[0] - q[0]; });
      var at = wt0, rl = sd * (H.half - .17);
      spans.concat([[wt1, wt1, 0]]).forEach(function (sp) {
        if (sp[0] > at) { // 난간
          sweep(mk, at, sp[0], sd > 0 ? [[rl - .05, H.barH + .25], [rl - .05, H.barH + .35], [rl + .05, H.barH + .35]] : [[rl - .05, H.barH + .35], [rl + .05, H.barH + .35], [rl + .05, H.barH + .25]], sd > 0 ? [[-1, 0], [0, 1]] : [[0, 1], [1, 0]], MAT.pole, 2, 1, 2);
          for (s = Math.ceil(at / 2) * 2; s < sp[0]; s += 2) box(mk, s, rl, H.barH, .07, .06, .26, MAT.steel, false, .5); }
        at = sp[1];
        if (!sp[2]) return;
        var f0 = {}, f1 = {}, n = Math.ceil((sp[1] - sp[0]) / 2), i, L = sd * (H.half - .18);
        for (i = 0; i <= n; i++) { var a0 = sp[0] + (sp[1] - sp[0]) * i / n, h0 = ends(sp[0], sp[1], a0); box(mk, a0, L, H.barH, .11, .13, h0 - H.barH + .03, MAT.post, false, .5);
          if (i === n) break; var a1 = sp[0] + (sp[1] - sp[0]) * (i + 1) / n, h1 = ends(sp[0], sp[1], a1); frame(a0, f0); frame(a1, f1);
          if (sp[2] === 1) { var yb = H.barH + .05;
            walls.push(f0.x + f0.nx * L, f0.y + yb, f0.z + f0.nz * L, f1.x + f1.nx * L, f1.y + yb, f1.z + f1.nz * L, f1.x + f1.nx * L, f1.y + h1, f1.z + f1.nz * L, f0.x + f0.nx * L, f0.y + h0, f0.z + f0.nz * L); }
          else { var j, m = 10; for (j = 0; j < m; j++) { var e0 = ((j >> 1) + (j % 2) * .82) * 2 / m, e1 = ((j >> 1) + (j % 2 ? 1 : .82)) * 2 / m, k0 = H.barH + (h0 - H.barH) * e0, k1 = H.barH + (h0 - H.barH) * e1, g0 = H.barH + (h1 - H.barH) * e0, g1 = H.barH + (h1 - H.barH) * e1;
              (JRD.LITE_DRAW ? [-1] : [-1, 1]).forEach(function (face) { var l = L + face * sd * .03, col = M(112, j % 2 ? 1.04 : 1.25, j % 2 ? 1.06 : 1.27, j % 2 ? 1.10 : 1.27, .95, 0, 51), P0 = [f0.x + f0.nx * l, f0.y + k0, f0.z + f0.nz * l], P1 = [f1.x + f1.nx * l, f1.y + g0, f1.z + f1.nz * l], P2 = [f1.x + f1.nx * l, f1.y + g1, f1.z + f1.nz * l], P3 = [f0.x + f0.nx * l, f0.y + k1, f0.z + f0.nz * l];
                mk.quad(P0, P1, P2, P3, [0, 0], [1, 0], [1, .02], [0, .02], col, f0.nx * face * sd, 0, f0.nz * face * sd); }); } } }
      });
      // 델리네이터: 20 m 마다 방호벽 앞의 작은 주황 반사체
      for (s = Math.ceil(wt0 / 20) * 20; s < wt1; s += 20) box(mk, s, sd * (H.curb + .10), .55, .05, .06, .09, M(112, 1.2, .55, .10, 1, 10, 51), true, .5);
    }
    // 가로등(G7): 곧고 가는 기둥(위 지름 75 mm) + 짧은 머리. 40 m 마다 좌우 번갈아
    k = 0;
    for (s = Math.ceil(t0 / H.lampEvery) * H.lampEvery + 10; s < t1 - 4; s += H.lampEvery, k++) {
      sd = k % 2 ? -1 : 1; var lpo = sd * (H.half - .34), top = H.lampH;
      tube(mk, [[s, lpo, H.barH], [s, lpo, top]], [.065, .0375], 8, MAT.pole);
      box(mk, s, lpo, H.barH, .22, .22, .025, MAT.steel, false, .5);
      var hl = lpo - sd * .28;
      box(mk, s, hl, top - .04, .22, .55, .09, MAT.pole, true, .5);
      var f = frame(s), cx = f.x + f.nx * hl, cz = f.z + f.nz * hl, yy = f.y + top - .044, ax = f.tx * .08, az = f.tz * .08, bx = f.nx * .2, bz = f.nz * .2;
      lens.push(cx - ax - bx, yy, cz - az - bz, cx + ax - bx, yy, cz + az - bz, cx + ax + bx, yy, cz + az + bz, cx - ax + bx, yy, cz - az + bz);
    }
  };
  // 둥근 관: 고가 좌표 점 [t, l, h] 를 잇는다. rad = 점마다 반지름
  function tube(mk, pts, rad, n, Mt) {
    var W = pts.map(function (p) { return P(p[0], p[1], p[2]); }), R = [], i, k;
    for (i = 0; i < W.length; i++) { var a = W[Math.max(0, i - 1)], b = W[Math.min(W.length - 1, i + 1)], f = frame(pts[i][0]), dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2], L = Math.hypot(dx, dy, dz); dx /= L; dy /= L; dz /= L;
      // 관은 (l, h) 평면에 있다: 옆 = 길 방향, 다른 축 = 옆 x 진행 방향
      var ux = f.tx, uz = f.tz, vx = -uz * dy, vy = uz * dx - ux * dz, vz = ux * dy, ring = [];
      for (k = 0; k < n; k++) { var an = k / n * Math.PI * 2, c = Math.cos(an) * rad[i], sn = Math.sin(an) * rad[i]; ring.push([W[i][0] + ux * c + vx * sn, W[i][1] + vy * sn, W[i][2] + uz * c + vz * sn]); }
      R.push(ring); }
    for (i = 0; i < W.length - 1; i++) for (k = 0; k < n; k++) { var j = (k + 1) % n, A = R[i][k], B = R[i][j], C = R[i + 1][j], D2 = R[i + 1][k];
      mk.quad(A, B, C, D2, [k / n, 0], [(k + 1) / n, 0], [(k + 1) / n, 1], [k / n, 1], Mt, (A[0] + B[0]) / 2 - W[i][0], (A[1] + B[1]) / 2 - W[i][1], (A[2] + B[2]) / 2 - W[i][2]); }
  }

  // ── 6. 표지판(초록 안내·속도 제한·킬로포스트): 그림 한 장(1024²)에 모아 그린다 ──
  var FONT = "'Yu Gothic','YuGothic','Meiryo','Hiragino Sans','Noto Sans CJK JP','Noto Sans JP','IPAGothic','IPAPGothic',sans-serif";
  function signAtlas() {
    var c = document.createElement('canvas'); c.width = 1024; c.height = 2048; var x = c.getContext('2d'), GR = '#0a6a3c';   // v2: 세로 2048(아래 절반에 정보판·비상전화)
    function panel(x0, y0, w, h) { x.fillStyle = GR; x.fillRect(x0, y0, w, h); x.strokeStyle = '#f4f6f2'; x.lineWidth = 6; x.strokeRect(x0 + 8, y0 + 8, w - 16, h - 16); }
    function txt(s, X0, Y0, px, al, col, wt, max) { x.fillStyle = col || '#f7f8f4'; x.font = (wt || 700) + ' ' + px + 'px ' + FONT; x.textAlign = al || 'left'; x.textBaseline = 'middle'; x.fillText(s, X0, Y0, max); }
    function route(cx, cy, r, n) { x.fillStyle = '#f7f8f4'; x.beginPath(); for (var k = 0; k < 6; k++) { var a = Math.PI / 6 + k * Math.PI / 3; x.lineTo(cx + r * Math.cos(a), cy + r * Math.sin(a)); } x.closePath(); x.fill(); txt(n, cx, cy + 3, r * 1.25, 'center', GR, 800); }
    // A: 0..1024 × 0..340 — 방면 안내 (渋谷線 → 用賀·東名)
    panel(0, 0, 1024, 340); route(140, 112, 70, '3'); txt('渋谷線', 140, 236, 46, 'center'); txt('Shibuya Route', 140, 290, 25, 'center', '#f7f8f4', 700, 170);
    txt('用賀', 280, 110, 112, 'left', '#f7f8f4', 700, 230); txt('Yoga', 284, 200, 50, 'left', '#f7f8f4', 600); txt('東名高速', 560, 112, 96, 'left', '#f7f8f4', 700, 390); txt('Tomei Expwy', 564, 200, 44, 'left', '#f7f8f4', 600, 370);
    x.fillStyle = '#f7f8f4'; x.beginPath(); x.moveTo(560, 300); x.lineTo(620, 250); x.lineTo(680, 300); x.lineTo(640, 300); x.lineTo(640, 330); x.lineTo(600, 330); x.lineTo(600, 300); x.fill();
    // B: 0..1024 × 340..680 — 출구 예고 (池尻 出口 500m)
    panel(0, 346, 1024, 334); txt('池尻', 75, 470, 130, 'left', '#f7f8f4', 700, 270); txt('Ikejiri', 79, 570, 52, 'left', '#f7f8f4', 600);
    x.fillStyle = '#f7f8f4'; x.fillRect(390, 400, 230, 120); txt('出口', 505, 462, 84, 'center', GR, 800); txt('EXIT', 505, 560, 52, 'center', '#f7f8f4', 700);
    txt('500m', 670, 466, 104, 'left', '#f7f8f4', 700, 280); txt('三軒茶屋', 672, 592, 60, 'left', '#f7f8f4', 700, 276);
    // C: 속도 제한 60(둥근 판) 0..256 × 700..956
    x.fillStyle = '#ffffff'; x.beginPath(); x.arc(128, 828, 124, 0, Math.PI * 2); x.fill(); x.strokeStyle = '#d4252b'; x.lineWidth = 26; x.beginPath(); x.arc(128, 828, 104, 0, Math.PI * 2); x.stroke(); txt('60', 128, 836, 112, 'center', '#1d3f9a', 800);
    // D: 킬로포스트 10칸(각 76×100) 280..1040 × 700..800 → 2줄
    for (var k = 0; k < 10; k++) { var X0 = 280 + (k % 5) * 148, Y0 = 700 + Math.floor(k / 5) * 130; x.fillStyle = GR; x.fillRect(X0, Y0, 136, 124); x.strokeStyle = '#f7f8f4'; x.lineWidth = 5; x.strokeRect(X0 + 6, Y0 + 6, 124, 112); txt((3 + k / 10).toFixed(1), X0 + 68, Y0 + 65, 56, 'center', '#f7f8f4', 800); }
    // E: 표지판 뒷면(회색 철판) 0..256 × 960..1024
    x.fillStyle = '#7c8286'; x.fillRect(0, 960, 1024, 64);
    // F(v2): 도로 정보판(검은 판, 주황 LED 글자, 깜빡이지 않음) 0..1024 × 1040..1300
    x.fillStyle = '#26292b'; x.fillRect(0, 1040, 1024, 260); x.fillStyle = '#07080a'; x.fillRect(22, 1062, 980, 216);
    txt('三軒茶屋', 64, 1124, 86, 'left', '#ffad38', 800); txt('渋滞', 520, 1124, 86, 'left', '#ff6a2a', 800); txt('1km', 760, 1124, 86, 'left', '#ffad38', 800);
    txt('用賀まで', 64, 1216, 86, 'left', '#ffad38', 800); txt('15分', 520, 1216, 86, 'left', '#ffad38', 800);
    x.fillStyle = 'rgba(7,8,10,.55)'; for (var gy = 1062; gy < 1278; gy += 7) x.fillRect(22, gy, 980, 2); for (var gx = 22; gx < 1002; gx += 7) x.fillRect(gx, 1062, 2, 216);   // LED 점 사이 틈
    // G(v2): 비상전화 표지(초록 판, 흰 수화기·글자) 0..300 × 1320..1560
    x.fillStyle = GR; x.fillRect(0, 1320, 300, 240); x.strokeStyle = '#f4f6f2'; x.lineWidth = 5; x.strokeRect(8, 1328, 284, 224);
    x.fillStyle = '#f7f8f4'; x.beginPath(); x.ellipse(150, 1392, 70, 26, 0, Math.PI, 0); x.fill(); x.fillRect(96, 1390, 26, 30); x.fillRect(178, 1390, 26, 30); x.fillRect(110, 1404, 80, 12);
    txt('非常電話', 150, 1470, 62, 'center'); txt('EMERGENCY PHONE', 150, 1526, 24, 'center', '#f7f8f4', 700);
    // H(v2): 비상전화 상자 앞면 320..520 × 1320..1640
    x.fillStyle = '#d9ddd8'; x.fillRect(320, 1320, 200, 320); x.strokeStyle = '#8b908c'; x.lineWidth = 6; x.strokeRect(338, 1344, 164, 276); x.fillStyle = GR; x.fillRect(350, 1356, 140, 52); txt('非常電話', 420, 1383, 30, 'center'); x.fillStyle = '#5e6461'; x.fillRect(404, 1480, 32, 10);
    // I: 방패 '3' 540..796, J: 노란 마름모 커브 800..1024, K: 연두 세로판
    x.beginPath(); x.moveTo(548, 1340); x.quadraticCurveTo(668, 1308, 788, 1340); x.quadraticCurveTo(800, 1520, 668, 1636); x.quadraticCurveTo(536, 1520, 548, 1340); x.closePath(); x.fillStyle = GR; x.fill(); x.strokeStyle = '#fff'; x.lineWidth = 10; x.stroke(); txt('渋谷線', 668, 1390, 54, 'center'); txt('3', 668, 1510, 180, 'center', '#f7f8f4', 800);
    x.beginPath(); x.moveTo(912, 1328); x.lineTo(1016, 1432); x.lineTo(912, 1536); x.lineTo(808, 1432); x.closePath(); x.fillStyle = '#f7c515'; x.fill(); x.strokeStyle = '#141414'; x.lineWidth = 8; x.stroke(); x.lineWidth = 22; x.beginPath(); x.moveTo(935, 1505); x.quadraticCurveTo(940, 1420, 885, 1390); x.stroke(); x.fillStyle = '#141414'; x.beginPath(); x.moveTo(852, 1366); x.lineTo(912, 1372); x.lineTo(878, 1420); x.fill();
    x.fillStyle = '#c9f23a'; x.fillRect(0, 1660, 110, 380); ['速', '度', '落', 'せ'].forEach(function (ch, i) { txt(ch, 55, 1712 + i * 92, 84, 'center', '#111', 800); });
    var t = new THREE.CanvasTexture(c); t.anisotropy = 4; t.encoding = THREE.LinearEncoding; return t;
  }
  // 표지 판(사각형) 만들기: 판 4꼭짓점 + uv 사각형(0..1)
  function plate(out, t, l, h, w, hh, u0, v0, u1, v1, facing, sideways) {
    var f = frame(t), dx = sideways ? f.tx : f.nx, dz = sideways ? f.tz : f.nz, cx = f.x + f.nx * l, cz = f.z + f.nz * l, y0 = f.y + h, y1 = y0 + hh;
    // facing: +1 = 동쪽(+t)을 바라봄(서쪽으로 가는 차가 본다는 뜻은 -1 이 아니라… 서행 차는 -t 로 가므로 판은 +t 쪽을 본다)
    var a = [cx - dx * w / 2, y0, cz - dz * w / 2], b = [cx + dx * w / 2, y0, cz + dz * w / 2], c = [cx + dx * w / 2, y1, cz + dz * w / 2], d = [cx - dx * w / 2, y1, cz - dz * w / 2];
    var nx = sideways ? f.nx : f.tx, nz = sideways ? f.nz : f.tz; nx *= facing; nz *= facing;
    // 바라보는 쪽에서 왼쪽이 u0: 판의 오른쪽 방향 = (위) × (바라보는 방향)
    var rx = -nz, rz = nx; var s = (b[0] - a[0]) * rx + (b[2] - a[2]) * rz;
    var A = s > 0 ? a : b, B = s > 0 ? b : a, C = s > 0 ? c : d, Dd = s > 0 ? d : c;
    out.push([A, B, C, Dd, [u1, v1], [u0, v1], [u0, v0], [u1, v0], nx, nz]);
  }
  SH.buildSigns = function (mk) {
    var H = DIM, plates = [];
    // 문형 표지 기둥(바깥 방호벽 바깥) + 차로 위 보(트러스 대신 상자 보 2줄)
    var led = [];
    function gantry(t, panelV, list, hh) {
      var lpo = H.half + .45;
      tube(mk, [[t - .2, lpo, -.4], [t - .2, lpo, 7.35]], [.15, .12], 10, MAT.steel);
      hh = hh || 2.3; var y0 = 4.85 + 2.3 - hh, yc = y0 + hh / 2, gl = .6, i;
      [-.7, .48].forEach(function (dy) { box(mk, t - .2, (lpo + gl) / 2, yc + dy, .22, lpo - gl, .22, MAT.steel, true, .5); });
      for (i = gl + .06; i < lpo; i += 1.05) box(mk, t - .2, i, yc - .48, .1, .1, .96, MAT.steelD, false, .5);
      box(mk, t - (list ? -.05 : 0), 4.4, y0 - .025, list ? .58 : .06, 6.9, hh + .05, MAT.steelD, true, .5);   // 판 뒷면(회색, 정보판은 두꺼운 상자)
      plate(list || plates, t + .05 + (list ? .31 : 0), 4.4, 4.85 + 2.3 - hh, 6.8, hh, 0, panelV[0], 1, panelV[1], 1, false);
    }
    gantry(340, [0, 340 / 1024]);
    gantry(-120, [346 / 1024, 680 / 1024]);
    gantry(170, [1040 / 1024, 1300 / 1024], led, 1.75);   // v2: 정보판(검은 판, 주황 글자)
    // v2: 비상전화(서행 왼쪽 방호벽 위 상자 + 기둥 위 초록 표지). 수도고는 약 500 m 마다
    [235, -265].forEach(function (t) { box(mk, t, H.half - .42, H.barH - .25, .62, .46, 1.0, MAT.steel, false, .5); plate(plates, t, H.half - .66, H.barH - .2, .56, .88, 320 / 1024, 1320 / 1024, 520 / 1024, 1640 / 1024, -1, true);
      box(mk, t + .5, H.half - .3, H.barH, .1, .1, 2.6, MAT.pole, false, .5); plate(plates, t + .57, H.half - .3, H.barH + 1.7, .9, .72, 0, 1320 / 1024, 300 / 1024, 1560 / 1024, 1, false); });
    // 속도 제한 60: 방호벽 위 기둥(서행 왼쪽)
    [[410, 1], [60, 1]].forEach(function (q) { box(mk, q[0], H.half - .3, H.barH, .1, .1, 2.0, MAT.pole, false, .5); plate(plates, q[0] + .07, H.half - .3, 2.7, .9, .9, 0, 700 / 1024, 256 / 1024, 956 / 1024, 1, false); });
    // 킬로포스트: 100 m 마다 바깥 방호벽 안쪽 면(작은 판)
    var k = 0; for (var s = 400; s > D.t0; s -= 100, k++) { var j = k % 10, u0 = (280 + (j % 5) * 148) / 1024, v0 = (700 + Math.floor(j / 5) * 130) / 1024; plate(plates, s, H.barTop - .02, .25, .34, .38, u0, v0, u0 + 136 / 1024, v0 + 124 / 1024, -1, true); }
    // G7: '3' 노선 방패 표지 2, 노란 마름모 커브 2, 형광 연두 '速度落せ' 2 (모두 바깥 방호벽 위 가는 기둥)
    function post(t, sd, h, w, hh, u0, v0, u1, v1) { var l = sd * (H.half - .22); box(mk, t - .08, l, H.barH, .12, .12, h - H.barH + hh * .5, MAT.pole, false, .5); plate(plates, t + .02, l, h, w, hh, u0 / 1024, v0 / 1024, u1 / 1024, v1 / 1024, 1, false); }
    [[378, 1], [105, 1]].forEach(function (q) { post(q[0], q[1], q[0] === 105 ? 2.7 : 1.9, .9, 1.125, 540, 1320, 796, 1640); });
    [[290, 1], [-205, 1]].forEach(function (q) { post(q[0], q[1], q[0] === 290 ? 2.7 : 1.85, .9, .9, 800, 1320, 1024, 1544); });
    [[205, 1], [-40, 1]].forEach(function (q) { post(q[0], q[1], 1.75, .42, 1.5, 0, 1660, 110, 2040); });
    function mkg(plates) { var g = new THREE.BufferGeometry(), P = [], UV = [], N = [];
    plates.forEach(function (q) { var A = q[0], B = q[1], C = q[2], Dd = q[3]; [[A, q[4]], [B, q[5]], [C, q[6]], [A, q[4]], [C, q[6]], [Dd, q[7]]].forEach(function (v) { P.push(v[0][0], v[0][1], v[0][2]); UV.push(v[1][0], 1 - v[1][1] * .5); N.push(q[8], 0, q[9]); }); });   // v 는 1024 단위 → 그림 세로 2048
    g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(UV, 2)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
    return g; }
    SH.ledG = mkg(led); return mkg(plates);
  };

  // v11 lite: 고가를 48 m 토막으로 나눠 화면 밖은 거르고, 작은 부품(난간 기둥·반사체 등, 변 .8 m 이하)은 70 m 안에서만 그린다
  function splitDeck(group, m) {
    var g = m.geometry, P = g.attributes.position.array, TL = g.attributes.aTL.array, nt = g.attributes.position.count / 3, B = {}, t, k;
    for (t = 0; t < nt; t++) { var a = t * 9, ex = 0; for (k = 0; k < 3; k++) { var p = a + k * 3, q = a + (k + 1) % 3 * 3; ex = Math.max(ex, Math.hypot(P[p] - P[q], P[p + 1] - P[q + 1], P[p + 2] - P[q + 2])); }
      var tt = (TL[t * 12] + TL[t * 12 + 4] + TL[t * 12 + 8]) / 3, small = ex < 1.2 ? 1 : 0, key = Math.floor(tt / 48) * 2 + small; (B[key] || (B[key] = [])).push(t * 3, t * 3 + 1, t * 3 + 2); }
    var list = [], box = new THREE.Box3(), v = new THREE.Vector3();
    Object.keys(B).forEach(function (key) { var I = B[key], s = new THREE.BufferGeometry(), n; for (n in g.attributes) s.setAttribute(n, g.attributes[n]); s.setIndex(new THREE.BufferAttribute(new Uint32Array(I), 1));
      box.makeEmpty(); for (var i = 0; i < I.length; i++) box.expandByPoint(v.fromArray(P, I[i] * 3)); s.boundingSphere = box.getBoundingSphere(new THREE.Sphere());
      var c = new THREE.Mesh(s, m.material); c.matrixAutoUpdate = false; c.name = 'shuto-viaduct'; c.userData = { t: (Math.floor(+key / 2) + .5) * 48, small: (+key & 1) === 1 }; group.add(c); list.push(c); });
    group.remove(m); SH.deckParts = list;
  }
  // ── 7. 도시가 다 만들어진 뒤: 고가·지붕·방음판·등·표지를 붙이고 석양 빛으로 ──
  CI.onBuilt = function (group, parts, U) {
    carLight();
    var mk = new Mk(), lens = [], walls = [];
    SH.buildViaduct(mk, lens, walls);
    var sg = SH.buildSigns(mk);
    if (SH.roofs) { var mr = new Mk(); SH.roofs(mr); if (mr.p.length) { var rm = new THREE.Mesh(mr.geo(), parts[0].m.material); rm.frustumCulled = false; rm.matrixAutoUpdate = false; rm.renderOrder = -.35; rm.name = 'shuto-roofs'; group.add(rm); SH.roofMesh = rm; } }
    var g = addTL(mk.geo()), m = new THREE.Mesh(g, deckMat(U)); m.frustumCulled = false; m.matrixAutoUpdate = false; m.renderOrder = -.4; m.name = 'shuto-viaduct'; group.add(m); SH.mesh = m;
    if (JRD.LITE_DRAW) splitDeck(group, m);
    SH.tris = g.attributes.position.count / 3;
    // 투명 방음판
    var wg = new THREE.BufferGeometry(), wp = [], i; for (i = 0; i < walls.length; i += 12) { wp.push(walls[i], walls[i + 1], walls[i + 2], walls[i + 3], walls[i + 4], walls[i + 5], walls[i + 6], walls[i + 7], walls[i + 8], walls[i], walls[i + 1], walls[i + 2], walls[i + 6], walls[i + 7], walls[i + 8], walls[i + 9], walls[i + 10], walls[i + 11]); }
    wg.setAttribute('position', new THREE.Float32BufferAttribute(wp, 3)); wg.computeVertexNormals();
    var wm = new THREE.Mesh(wg, new THREE.MeshBasicMaterial({ color: 0x86a0a4, transparent: true, opacity: .24, depthWrite: false, side: THREE.DoubleSide, fog: true }));
    wm.frustumCulled = false; wm.renderOrder = 40; wm.name = 'shuto-walls'; group.add(wm);
    // 등 머리(켜 둔 빛, 깜빡이지 않음)
    var lg = new THREE.BufferGeometry(), lp = []; for (i = 0; i < lens.length; i += 12) { lp.push(lens[i], lens[i + 1], lens[i + 2], lens[i + 6], lens[i + 7], lens[i + 8], lens[i + 3], lens[i + 4], lens[i + 5], lens[i], lens[i + 1], lens[i + 2], lens[i + 9], lens[i + 10], lens[i + 11], lens[i + 6], lens[i + 7], lens[i + 8]); }
    lg.setAttribute('position', new THREE.Float32BufferAttribute(lp, 3));
    var lm = new THREE.Mesh(lg, new THREE.MeshBasicMaterial({ color: 0xffdcae, side: THREE.DoubleSide, fog: true })); lm.frustumCulled = false; lm.name = 'shuto-lamps'; group.add(lm);
    // 표지 판
    var sat = signAtlas(), sm = new THREE.Mesh(sg, new THREE.MeshBasicMaterial({ map: sat, color: 0xb9b2b6, side: THREE.DoubleSide, fog: true, alphaTest: .5 })); sm.frustumCulled = false; sm.name = 'shuto-signs'; group.add(sm);   // v2: 해를 등진 판이라 조금 어둡게
    var em = new THREE.Mesh(SH.ledG, new THREE.MeshBasicMaterial({ map: sat, color: 0xffffff, side: THREE.DoubleSide, fog: true })); em.frustumCulled = false; em.name = 'shuto-led'; group.add(em);   // 정보판: 스스로 빛남(깜빡임 없음)
    // 차·사람에 비치는 빛도 석양으로
    var sc = JRD.main.get().scene; sc.traverse(function (o) { if (o.isDirectionalLight) { o.color.setHex(0xffb27a); o.intensity = .95; o.position.set(SH.sun[0] * 100, SH.sun[1] * 100, SH.sun[2] * 100); } if (o.isHemisphereLight) { o.color.setHex(0xb9a6c4); o.groundColor.setHex(0x5a4a44); o.intensity = .78; } });
    if (sc.fog) { sc.fog.color.setHex(0xc0868a); }
  };

  // ── 8. 시험 구간 끝 → 처음으로. 서행 차로만 달린다 ──
  var W = JRD.world, up0 = W.update;
  W.update = function (cam, s) {
    up0.apply(W, arguments);
    var dp = SH.deckParts; if (dp) { var ct = SH.camT(cam.x, cam.z), i; for (i = 0; i < dp.length; i++) { var u = dp[i].userData, d = Math.abs(u.t - ct); dp[i].visible = JRD.LITE_DRAW && JRD.Q.name === 'low' ? d < (u.small ? 60 : 230) : !u.small || d < 94; dp[i].renderOrder = -.4 + Math.min(.009, d * 1e-5); } }
    if (!SH._endS) { var o = T.locate(D.path[D.nwest - 1][0], D.path[D.nwest - 1][1]); SH._endS = o.s; }
    var S = JRD.car.state; if (JRD.main.state === 'play' && S.s > SH._endS - 40 && S.s < SH._endS + 120) { JRD.car.place(14, S.lat, S.speed); JRD.cam.snap(); if (JRD.hud && JRD.hud.toast) JRD.hud.toast('시험 구간 끝 — 처음으로', 1600); }
  };
  SH.startS = 14;
  JRD.car.opts = { type: 'sedan', color: 0x23324f };   // 내 차: 짙은 남색 세단(Japan Drive 차 모형)
})();
