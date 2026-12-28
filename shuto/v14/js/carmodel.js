// carmodel.js — JRD.makeCar(opts): 곡면 함수로 만든 저폴리 자동차 (v1.8 새로 지음)
// 데이터(차종별 치수·단면·장식)는 carmodel_specs.js (이 파일보다 먼저 로드).
// 앞 = -Z, 오른쪽 = +X, 원점 = 차 바닥 중심. 정점색 + surf(도장·유리 하늘 반사). 텍스처는 번호판뿐.
// 원리: 차체 겉면을 식 P(o, v) 로 둔다. o = 둘레 위치(0 앞 가운데 → 0.9 앞 모서리 → 1~2 옆면 앞뒤 → 2.1 뒤 모서리 → 3 뒤 가운데), v = 높이 비율(0 바닥 ~ 1 창 아래선·보닛 끝).
//       삼각형은 이 식 위의 점을 잇고 법선은 식을 미분해 얻는다 → 삼각형이 적어도 반사 지평선이 차체를 따라 매끈하게 흐른다.
//       등화·그릴·이음선(decal)도 같은 식 위에 몇 mm 띄워 놓으므로 모서리를 돌아 감긴다.
(function () {
  'use strict';
  var PI = Math.PI, ccache = {}, PAINT = 41, GLASS = 40;
  function rgb(h) { var a = ccache[h]; if (!a) a = ccache[h] = [((h >> 16) & 255) / 255, ((h >> 8) & 255) / 255, (h & 255) / 255]; return a; }
  function mix(a, b, t) {
    var r = ((a >> 16) & 255) * (1 - t) + ((b >> 16) & 255) * t, g = ((a >> 8) & 255) * (1 - t) + ((b >> 8) & 255) * t, bl = (a & 255) * (1 - t) + (b & 255) * t;
    return ((r | 0) << 16) | ((g | 0) << 8) | (bl | 0);
  }
  function mir(p) { return [-p[0], p[1], p[2]]; }
  function sub(a, b) { return [a[0] - b[0], a[1] - b[1], a[2] - b[2]]; }
  function cross(a, b) { return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]; }
  function dot(a, b) { return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]; }
  function nrm(a) { var l = Math.sqrt(dot(a, a)); return l < 1e-9 ? null : [a[0] / l, a[1] / l, a[2] / l]; }
  function add(p, n, k) { return [p[0] + n[0] * k, p[1] + n[1] * k, p[2] + n[2] * k]; }
  function lp(a, b, t) { return a + (b - a) * t; }
  function clamp(x, a, b) { return x < a ? a : x > b ? b : x; }
  // 점열 [[x,y]…] → 넘치지 않는 매끈한 곡선(단조 3차)
  function cub(A) {
    var n = A.length, h = [], s = [], m = [], i;
    for (i = 0; i < n - 1; i++) { h[i] = A[i + 1][0] - A[i][0]; s[i] = (A[i + 1][1] - A[i][1]) / h[i]; }
    for (i = 0; i < n; i++) m[i] = i === 0 ? s[0] : i === n - 1 ? s[n - 2] : s[i - 1] * s[i] <= 0 ? 0 : 3 * (h[i - 1] + h[i]) / ((2 * h[i] + h[i - 1]) / s[i - 1] + (h[i] + 2 * h[i - 1]) / s[i]);
    return function (x) {
      if (n === 1 || x <= A[0][0]) return A[0][1]; if (x >= A[n - 1][0]) return A[n - 1][1];
      var k = 0; while (x > A[k + 1][0]) k++;
      var t = (x - A[k][0]) / h[k], t2 = t * t, t3 = t2 * t;
      return A[k][1] * (2 * t3 - 3 * t2 + 1) + A[k + 1][1] * (3 * t2 - 2 * t3) + h[k] * (m[k] * (t3 - 2 * t2 + t) + m[k + 1] * (t3 - t2));
    };
  }

  // ── 삼각형 누적기: 정점마다 색·법선·재질 번호(sf). 법선을 안 주면 평면 ──
  function M() { this.p = []; this.c = []; this.n = []; this.s = []; this.sf = 0; }
  M.prototype.tri = function (a, b, c, ca, cb, cc, na, nb, nc) {
    var f = nrm(cross(sub(b, a), sub(c, a))), u = sub(b, a), w = sub(c, a), X = cross(u, w); if (!f || dot(X, X) < 1e-11) return;
    this.p.push(a[0], a[1], a[2], b[0], b[1], b[2], c[0], c[1], c[2]); na = na || f; nb = nb || f; nc = nc || f;
    this.n.push(na[0], na[1], na[2], nb[0], nb[1], nb[2], nc[0], nc[1], nc[2]); this.s.push(this.sf, this.sf, this.sf);
    var A = rgb(ca), B = rgb(cb === undefined ? ca : cb), C = rgb(cc === undefined ? ca : cc);
    this.c.push(A[0], A[1], A[2], B[0], B[1], B[2], C[0], C[1], C[2]);
  };
  M.prototype.quad = function (a, b, c, d, col, N) {
    var c0, c1, c2, c3; N = N || [];
    if (typeof col === 'number') c0 = c1 = c2 = c3 = col; else { c0 = col[0]; c1 = col[1]; c2 = col[2]; c3 = col[3]; }
    this.tri(a, b, c, c0, c1, c2, N[0], N[1], N[2]); this.tri(a, c, d, c0, c2, c3, N[0], N[2], N[3]);
  };
  // 바깥 방향 out 을 보게 감김을 맞춘 사각형. S: 좌우 대칭 쌍
  M.prototype.oq = function (a, b, c, d, col, N, out) {
    var f = cross(sub(c, a), sub(d, b)), C = typeof col === 'number' ? [col, col, col, col] : col;
    if (dot(f, out) >= 0) this.quad(a, b, c, d, C, N); else this.quad(a, d, c, b, [C[0], C[3], C[2], C[1]], N && [N[0], N[3], N[2], N[1]]);
  };
  M.prototype.oqS = function (a, b, c, d, col, N, out) {
    this.oq(a, b, c, d, col, N, out); this.oq(mir(a), mir(b), mir(c), mir(d), col, N && N.map(function (q) { return q && mir(q); }), mir(out));
  };
  var BF = [[1, 2, 6, 5], [0, 4, 7, 3], [3, 7, 6, 2], [0, 1, 5, 4], [4, 5, 6, 7], [0, 3, 2, 1]];   // +x -x +y -y +z -z
  // 상자(중심, 크기, y회전, x회전). skip: 안 보이는 면 번호 글자열('3' = 바닥)
  M.prototype.box = function (cx, cy, cz, sx, sy, sz, col, ry, rx, skip) {
    var v = [], i, s = Math.sin(ry || 0), k = Math.cos(ry || 0), sr = Math.sin(rx || 0), cr = Math.cos(rx || 0);
    [[-1, -1, -1], [1, -1, -1], [1, 1, -1], [-1, 1, -1], [-1, -1, 1], [1, -1, 1], [1, 1, 1], [-1, 1, 1]].forEach(function (q) {
      var x = q[0] * sx / 2, y = q[1] * sy / 2, z = q[2] * sz / 2, y1 = y * cr - z * sr, z1 = y * sr + z * cr; v.push([cx + x * k + z1 * s, cy + y1, cz - x * s + z1 * k]); });
    for (i = 0; i < 6; i++) if (!skip || skip.indexOf(String(i)) < 0) this.quad(v[BF[i][0]], v[BF[i][1]], v[BF[i][2]], v[BF[i][3]], col);
  };
  M.prototype.boxS = function (cx, cy, cz, sx, sy, sz, col, ry, rx, skip) { this.box(cx, cy, cz, sx, sy, sz, col, ry, rx, skip); this.box(-cx, cy, cz, sx, sy, sz, col, -(ry || 0), rx, skip && skip.replace(/[01]/g, function (q) { return q === '0' ? '1' : '0'; })); };
  // 두 점을 잇는 네모 막대(끝막이 없음). w: 옆 두께, h: up 방향 두께
  M.prototype.beam = function (p, q, w, h, col, up) {
    var d = nrm(sub(q, p)), s = nrm(cross(d, up || [0, 1, 0])), u = cross(s, d), i, K = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
    function c(o, k) { return add(add(o, s, K[k][0] * w / 2), u, K[k][1] * h / 2); }
    for (i = 0; i < 4; i++) { var j = (i + 1) % 4; this.oq(c(p, i), c(p, j), c(q, j), c(q, i), col, null, add([s[0] * (K[i][0] + K[j][0]), s[1] * (K[i][0] + K[j][0]), s[2] * (K[i][0] + K[j][0])], u, K[i][1] + K[j][1])); }
  };
  // 앞(-1)/뒤(+1)를 향한 사각형·다각형
  M.prototype.flat = function (cx, cy, z, w, h, col, sg) { this.oq([cx + w / 2, cy - h / 2, z], [cx - w / 2, cy - h / 2, z], [cx - w / 2, cy + h / 2, z], [cx + w / 2, cy + h / 2, z], col, null, [0, 0, sg]); };
  M.prototype.disc = function (cx, cy, z, rx, ry, N, col, sg) { for (var i = 0; i < N; i++) { var a = i * 2 * PI / N, b = (i + 1) * 2 * PI / N, A = [cx + rx * Math.cos(a), cy + ry * Math.sin(a), z], B = [cx + rx * Math.cos(b), cy + ry * Math.sin(b), z]; if (sg > 0) this.tri([cx, cy, z], A, B, col); else this.tri([cx, cy, z], B, A, col); } };
  M.prototype.mesh = function (noSurf) {
    var g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3));
    if (!noSurf) g.setAttribute('surf', new THREE.Float32BufferAttribute(this.s, 1));
    g.computeBoundingSphere(); return g;
  };

  // ── 바퀴(회전체): 프로필 [x, r, 색]… 안쪽 중심에서 바깥으로 돌아 나오는 순서 → 법선이 바깥쪽 ──
  // prof: [x, r, 색, 매끈그룹] — 점 j-1→j 구간의 색·그룹은 점 j 것. r=0 인 점은 부채꼴(삼각형 N개)
  function revolve(m, prof, N) {
    for (var i = 0; i < N; i++) {
      var a0 = i * 2 * PI / N, a1 = (i + 1) * 2 * PI / N;
      for (var j = 1; j < prof.length; j++) {
        var p = prof[j - 1], q = prof[j]; 
        var L = Math.sqrt((q[0] - p[0]) * (q[0] - p[0]) + (q[1] - p[1]) * (q[1] - p[1])) || 1, nx = -(q[1] - p[1]) / L, nr = (q[0] - p[0]) / L;   // 옆모습 선분에 수직 = 법선(둘레 방향은 매끈)
        var n0 = [nx, nr * Math.cos(a0), nr * Math.sin(a0)], n1 = [nx, nr * Math.cos(a1), nr * Math.sin(a1)];
        m.quad([p[0], p[1] * Math.cos(a0), p[1] * Math.sin(a0)], [p[0], p[1] * Math.cos(a1), p[1] * Math.sin(a1)],
               [q[0], q[1] * Math.cos(a1), q[1] * Math.sin(a1)], [q[0], q[1] * Math.cos(a0), q[1] * Math.sin(a0)], q[2], [n0, n1, n1, n0]);
      }
    }
  }
  // 휠 면 위의 평면 다각형(바깥 +x 를 향함). pts: [[r, 각도]…] 볼록, 부채꼴로
  function wpoly(m, x, pts, col) {
    var P = pts.map(function (q) { return [x(q[0]), q[0] * Math.cos(q[1]), q[0] * Math.sin(q[1])]; });
    for (var i = 1; i < P.length - 1; i++) m.tri(P[0], P[i], P[i + 1], col);
  }
  // 바퀴: 알루미늄 5스포크(해치·세단) / 철 휠 + 캡(경차·밴·경트럭). 타이어는 매끈 그룹(둥글게), 옆면은 어두운 회색
  function wheelGeo(S, d) {
    var m = new M(), R = S.wr, h = S.tw / 2, Rr = R * 0.66, N = d === 2 ? 16 : d ? 10 : 8, i;
    var ty = 0x19191b, wall = 0x313236, rim = S.rim, cap = S.cap || 0x55595f, alloy = !!S.spokes;
    var rimD = JRD.shade(rim, alloy ? 0.58 : 0.66), barrel = 0x2a2c30, hole = 0x141517;
    if (d === 0) {   // 저화질: 트레드 + 타이어 면 + 짙은 휠 원판(삼각형 40)
      revolve(m, [[-h, R], [h, R, ty, 1]], N);
      revolve(m, [[h, R], [h, 0, wall]], N);
      revolve(m, [[h + 0.01, Rr], [h + 0.01, 0, rimD]], N);
      return m.mesh(true);
    }
    var xd = h - 0.03, prof = [[-h, R * 0.9], [-h * 0.72, R, ty, 1], [h * 0.72, R, ty, 1], [h, R * 0.9, ty, 1], [h, Rr * 1.04, wall, 1],
      [h - 0.006, Rr, JRD.shade(rim, 1.08)], [h - 0.022, Rr * 0.9, barrel], [xd, 0, rim]];
    if (d === 2) prof.unshift([-h, 0]), prof[1] = [-h, R * 0.9, wall, 1];
    else prof = [[-h, R * 0.97], [h * 0.8, R, ty], [h, R * 0.93, ty], [h, Rr, wall], [h - 0.02, Rr * 0.92, JRD.shade(rim, 1.08)], [xd, 0, rim]];   // 중화질: 둘레 줄 수를 줄인다
    revolve(m, prof, N);
    function xf(r) { return xd + 0.008 * Math.min(1, r / (Rr * 0.9)) + 0.003; }   // 접시면(원뿔) 바로 앞
    if (alloy) {   // 스포크 사이 구멍 5개(어두운 면) — 스포크 폭이 일정하게 보이도록 평행선으로 자른다
      var w = Rr * 0.1, ri = Rr * 0.36, ro = Rr * 0.84;
      for (i = 0; i < 5; i++) {
        var f = i * 2 * PI / 5 + 0.31, ai = Math.asin(w / ri), ao = Math.asin(w / ro), sp = 2 * PI / 5;
        wpoly(m, xf, [[ri, f + ai], [ro, f + ao], [ro * 1.01, f + sp / 2], [ro, f + sp - ao], [ri, f + sp - ai]], hole);
      }
      wpoly(m, function (r) { return xf(r) + 0.004; }, [0, 1, 2, 3, 4].map(function (k) { return [Rr * 0.22, k * 2 * PI / 5 + 0.31]; }), cap);
      if (d === 2) for (i = 0; i < 5; i++) { var g5 = i * 2 * PI / 5 + 0.31 + PI / 5; wpoly(m, function (r) { return xf(r) + 0.006; }, [[Rr * 0.28, g5 - 0.12], [Rr * 0.28, g5 + 0.12], [Rr * 0.2, g5 + 0.15], [Rr * 0.2, g5 - 0.15]], 0x8a8f95); }
    } else {       // 철 휠: 둥근 구멍 대신 작은 사다리꼴 구멍 + 가운데 캡(원판)
      var nh = d === 2 ? 8 : 5;
      for (i = 0; i < nh; i++) { var b = i * 2 * PI / nh + 0.2, da = PI / nh * 0.42;
        wpoly(m, xf, [[Rr * 0.55, b - da], [Rr * 0.72, b - da * 0.8], [Rr * 0.72, b + da * 0.8], [Rr * 0.55, b + da]], hole); }
      var nc = d === 2 ? 12 : 8, cr = Rr * 0.42, cpts = [];
      for (i = 0; i < nc; i++) cpts.push([cr, i * 2 * PI / nc]);
      wpoly(m, function (r) { return xf(r) + 0.008; }, cpts, cap);
      if (d === 2) { cpts = []; for (i = 0; i < nc; i++) cpts.push([cr * 0.45, i * 2 * PI / nc]); wpoly(m, function (r) { return xf(r) + 0.01; }, cpts, JRD.shade(cap, 1.5)); }
    }
    return m.mesh(true);
  }
  function flipGeo(g) { // x→-x, z→-z (Y축 180° 회전): 왼쪽 바퀴. 감김 방향은 그대로, 법선도 같은 회전
    var p = g.attributes.position, n = g.attributes.normal, h = g.clone(), q = h.attributes.position, nn = h.attributes.normal;
    for (var i = 0; i < q.count; i++) { q.setXYZ(i, -p.getX(i), p.getY(i), -p.getZ(i)); nn.setXYZ(i, -n.getX(i), n.getY(i), -n.getZ(i)); }
    return h;
  }
  var blobTex = null, blobMat = null, geoCache = {};
  function getBlobMat() {
    if (blobMat) return blobMat;
    var cv = document.createElement('canvas'); cv.width = cv.height = 64; var x = cv.getContext('2d');
    var g = x.createRadialGradient(32, 32, 4, 32, 32, 32); g.addColorStop(0, 'rgba(0,0,0,0.62)'); g.addColorStop(0.6, 'rgba(0,0,0,0.38)'); g.addColorStop(1, 'rgba(0,0,0,0)');
    x.fillStyle = g; x.fillRect(0, 0, 64, 64);
    blobTex = new THREE.CanvasTexture(cv);
    blobMat = new THREE.MeshBasicMaterial({ map: blobTex, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
    return blobMat;
  }
  // 앞유리·앞문 유리: 안이 살짝 비치는 짙은 유리 + 하늘 반사(surf.js 와 같은 식)
  function getGlass() {
    return JRD.CARP.glass();
  }

  // ── 본체 조립 ──
  function buildBody(S, d, col, tp) {
    var B = new M(), G = d >= 1 ? new M() : B, HL = new M(), BR = new M(), RV = new M(), BLl = new M(), BLr = new M();
    var K = 0x15161a, INT = 0x1d1f23, LIN = 0x0d0d0f, GD = 0x131a20;
    if (d === 2 && S.d2) S = Object.assign({}, S, S.d2);
    var wP = cub(S.wP), zF = cub(S.zF), zR = cub(S.zR), yt = cub(S.top), yr = cub(S.rail), xr = cub(S.railW), yb = S.yBot;
    var fD = S.fD || 0.8, fp = S.fp || 2.5, fq = S.fq || 6, rD = S.rD || 0.7, rp = S.rp || 2.6, rq = S.rq || 6;
    var zMin = zF(0.5), zMax = zR(0.5), LL = zMax - zMin; S.zF.forEach(function (q) { zMin = Math.min(zMin, q[1]); }); S.zR.forEach(function (q) { zMax = Math.max(zMax, q[1]); }); LL = zMax - zMin;
    var axs = [S.axF, S.axR].filter(function (a) { return a + S.archR < zMax - 0.02; });
    function O(z) { return 1 + (z - zMin) / LL; }
    function Z(o) { return zMin + (o - 1) * LL; }
    function cap(s, D, p, q) { return s >= D ? 1 : s <= 0 ? 0 : Math.pow(1 - Math.pow(1 - s / D, p), 1 / q); }       // 위에서 본 앞뒤 모서리(초타원)
    function capZ(f, D, p, q) { return D * (1 - Math.pow(1 - Math.pow(Math.min(f, 1), q), 1 / p)); }
    function yOf(z, v) { return yb + (yt(z) - yb) * v; }
    function X(z, v) {
      var x = (S.W / 2 + wP(v)) * cap(z - zF(v), fD, fp, fq) * cap(zR(v) - z, rD, rp, rq), y = yOf(z, v);
      axs.forEach(function (a) { var r = Math.sqrt((z - a) * (z - a) + (y - S.wr) * (y - S.wr)), k = clamp((r - S.archR) / 0.15, 0, 1); x += (S.fl || 0) * (1 - k) * (1 - k); });
      return x;
    }
    var hc = S.hc === undefined ? 0.035 : S.hc, tc = S.tc === undefined ? 0.02 : S.tc;
    function crown(f) { return Math.max(0, 1 - f * f / 0.77); }   // 보닛·트렁크 가운데가 부푼 만큼 앞뒤 면의 윗선도 올라간다
    function P(o, v) {
      var z;
      if (o < 1) { z = zF(v) + capZ(o, fD, fp, fq); return [(S.W / 2 + wP(v)) * o, yOf(z, v) + hc * crown(o) * v * v * v, z]; }
      if (o > 2) { z = zR(v) - capZ(3 - o, rD, rp, rq); return [(S.W / 2 + wP(v)) * (3 - o), yOf(z, v) + tc * crown(3 - o) * v * v * v, z]; }
      z = Z(o); return [X(z, v), yOf(z, v), z];
    }
    function N(o, v, dv) {   // dv: 접힌 선(각)에서 어느 쪽 면의 법선을 쓸지
      v = clamp(v + (dv || 0), 0.004, 0.996); var e = 0.006, o0 = o < 1 ? Math.max(0, o - e) : o > 2 ? o - e : Math.max(1, o - e), o1 = o < 1 ? o + e : o > 2 ? Math.min(3, o + e) : Math.min(2, o + e);
      return nrm(cross(sub(P(o, v + 0.004), P(o, v - 0.004)), sub(P(o1, v), P(o0, v)))) || [0, 1, 0];
    }
    function archV(z) {
      var m = 0; axs.forEach(function (a) { var q = z - a; if (Math.abs(q) < S.archR - 1e-4) m = Math.max(m, (S.wr + Math.sqrt(S.archR * S.archR - q * q) - yb) / (yt(z) - yb)); }); return m;
    }
    // 둘레 자리(station)
    var st = [], rows = S.rows[d], nA = [4, S.nA1 || 6, 8][d], i, j, k;
    S.ff[d].forEach(function (f) { st.push({ o: f, av: 0 }); });
    var side = [];
    axs.forEach(function (a) { var R = S.archR; side.push({ o: O(a - R), av: 0, q: 0 }); for (var j = 0; j <= nA; j++) { var t = PI * j / nA, z = a - R * Math.cos(t); side.push({ o: O(z), av: (S.wr + R * Math.sin(t) - yb) / (yt(z) - yb), q: 1 + j, arch: j < nA }); } side.push({ o: O(a + R), av: 0, q: 99 }); });
    (d ? [S.zA, S.zE] : []).concat(S.zs[d]).forEach(function (z) { if (side.every(function (s) { return Math.abs(s.o - O(z)) > 0.008; })) side.push({ o: O(z), av: archV(z), q: 0, cut: true }); });
    side.sort(function (a, b) { return Math.abs(a.o - b.o) > 1e-7 ? a.o - b.o : a.q - b.q; });
    for (i = 0; i < side.length - 1; i++) if (side[i].arch && side[i + 1].cut) side[i + 1].arch = true;   // 바퀴집 안에 끼어든 자리도 안쪽을 만든다
    st = st.concat(side); S.rf[d].forEach(function (f) { st.push({ o: 3 - f, av: 0 }); });
    var lo = JRD.shade(col, 0.9), bandCol = S.band || function (vm) { return vm < rows[1] ? K : col; };
    // 옆구리·앞뒤 면
    for (i = 0; i < st.length - 1; i++) {
      var s0 = st[i], s1 = st[i + 1];
      for (k = 0; k < rows.length - 1; k++) {
        var a0 = Math.max(rows[k], s0.av), a1 = Math.max(rows[k + 1], s0.av), b0 = Math.max(rows[k], s1.av), b1 = Math.max(rows[k + 1], s1.av);
        if (a1 - a0 < 1e-5 && b1 - b0 < 1e-5) continue;
        var cr = S.crease || [], c0 = cr.indexOf(rows[k]) >= 0 ? 0.03 : 0, c1 = cr.indexOf(rows[k + 1]) >= 0 ? -0.03 : 0, cc = bandCol((rows[k] + rows[k + 1]) / 2, (s0.o + s1.o) / 2, K, col);
        var A = P(s0.o, a0), Bb = P(s1.o, b0), C = P(s1.o, b1), D = P(s0.o, a1), nn = [N(s0.o, a0, a0 > rows[k] ? 0 : c0), N(s1.o, b0, b0 > rows[k] ? 0 : c0), N(s1.o, b1, c1), N(s0.o, a1, c1)];
        B.sf = cc === K ? 0 : PAINT; B.oqS(A, Bb, C, D, cc, nn, add(nn[0], nn[2], 1)); B.sf = 0;
      }
      if (s0.arch) {   // 바퀴집 안쪽: 천장 + 안벽
        var e0 = P(s0.o, s0.av), e1 = P(s1.o, s1.av), wi = d ? 0.24 : 0.2, i0 = [e0[0] - wi, e0[1], e0[2]], i1 = [e1[0] - wi, e1[1], e1[2]];
        if (!d) continue;
        B.oqS(e0, e1, i1, i0, LIN, null, [0, S.wr - e0[1], (axs[0] + (axs[1] !== undefined && e0[2] > (axs[0] + axs[1]) / 2 ? axs[1] - axs[0] : 0)) - e0[2]]);
        B.oqS([i0[0], yb, i0[2]], [i1[0], yb, i1[2]], i1, i0, LIN, null, [1, 0, 0]);
      }
    }
    if (!d) axs.forEach(function (a) { var x = X(a, 0.3) - 0.2, R = S.archR; B.oqS([x, yb, a - R], [x, yb, a + R], [x, S.wr + R, a + R], [x, S.wr + R, a - R], LIN, null, [1, 0, 0]); });
    B.quad([S.W * 0.4, yb, zMin + 0.3], [S.W * 0.4, yb, zMax - 0.3], [-S.W * 0.4, yb, zMax - 0.3], [-S.W * 0.4, yb, zMin + 0.3], LIN);   // 바닥(그림자용)
    // 보닛·트렁크(위 덮개): 둘레 윗선에서 가운데로 가는 갈비
    var us = [[1, 0], [1, 0.75, 0], [1, 0.9, 0.55, 0]][d];
    function deck(o, f, h) { var p = P(o, 1), z = p[2], a = o < 1 ? o : o > 2 ? 3 - o : 0; return [p[0] * f, a || o < 1 || o > 2 ? yOf(z, 1) + h * crown(a * f) : p[1] + h * (1 - f * f), z]; }
    function deckN(o, f, h) { var p = P(o, 1), z = p[2], w = S.W / 2 - 0.08; return nrm([2 * h * p[0] * f / (w * w) + (f > 0.95 && o >= 1 && o <= 2 ? 0.25 : 0), 1, -(yt(z + 0.02) - yt(z - 0.02)) / 0.04]); }
    function decks(o0, o1, h, cf) {
      var L = st.filter(function (s, i) { return s.o >= o0 - 1e-6 && s.o <= o1 + 1e-6 && !(i && Math.abs(st[i - 1].o - s.o) < 1e-7); });
      for (var i = 0; i < L.length - 1; i++) for (var k = 0; k < us.length - 1; k++) {
        var a = L[i].o, b = L[i + 1].o, u = us[k], w = us[k + 1], q = cf((P(a, 1)[2] + P(b, 1)[2]) / 2); if (q === null) continue;
        B.sf = q === col ? PAINT : 0; B.oqS(deck(a, u, h), deck(b, u, h), deck(b, w, h), deck(a, w, h), q, [deckN(a, u, h), deckN(b, u, h), deckN(b, w, h), deckN(a, w, h)], [0, 1, 0]); B.sf = 0;
      }
    }
    var dA = O(S.zA); if (!d) st.some(function (s) { if (s.o >= dA && s.o > 1) { dA = s.o; return true; } });   // 저화질: 자리를 더 만들지 않고 유리 밑으로 넘겨 덮는다
    decks(0, dA, hc, function (z) { return z > S.zA0 - 0.03 ? K : col; });
    var dE = O(S.zE); if (!d) st.forEach(function (s) { if (s.o <= O(S.zE)) dE = Math.max(s.o, dA); });
    decks(dE, 3, tc, function (z) { return z < S.zE0 - 0.02 ? K : col; });
    // 온실: 옆면은 기준선(line = [아래 z, 위 z]) 사이를 채운다
    var win = d ? S.win : S.w0 || S.win, TT = [[0, 0.9, 1], [0, 0.06, 0.9, 1], [0, 0.055, 0.5, 0.9, 1]][d], bul = !d ? 0 : S.bulge === undefined ? 0.022 : S.bulge, hr = S.hr === undefined ? 0.05 : S.hr;
    function SG(l, t) { var zb = l[0], zt = l[1]; return [lp(X(zb, 1), xr(zt), t) + bul * 4 * t * (1 - t), lp(yt(zb), yr(zt), t), lp(zb, zt, t)]; }
    function SN(i, t) { var a = win[Math.max(0, i - 1)], b = win[Math.min(win.length - 1, i + 1)], l = win[i]; return nrm(cross(sub(SG(l, Math.min(1, t + 0.05)), SG(l, Math.max(0, t - 0.05))), sub(SG(b, t), SG(a, t)))); }
    var GW = [S.H / 4, yt((S.zA + S.zE) / 2) / 4, (win[0][0] + 1.22 + 2) / 4].reduce(function (a, v) { return a << 8 | clamp(Math.round(v * 255), 0, 255); }, 0);   // 유리 정점색 = 차 높이·창턱·앞좌석 자리(carpaint.js 가 차 안을 그릴 때 읽는다)
    function put(kind) { return kind === 'g' ? { m: G, c: GW, s: JRD.CARP.WIN } : kind === 'G' ? { m: B, c: GW, s: JRD.CARP.WIN } : kind === 'k' ? { m: B, c: K, s: 0 } : { m: B, c: col, s: PAINT }; }
    for (i = 0; i < win.length - 1; i++) for (k = 0; k < TT.length - 1; k++) {
      var kd = win[i][2], last = k === TT.length - 2, e = put(kd === 'b' ? 'b' : (d && !k) ? 'k' : last ? (S.frameK ? 'k' : 'b') : kd), t0 = TT[k], t1 = TT[k + 1];
      e.m.sf = e.s; e.m.oqS(SG(win[i], t0), SG(win[i + 1], t0), SG(win[i + 1], t1), SG(win[i], t1), e.c, [SN(i, t0), SN(i + 1, t0), SN(i + 1, t1), SN(i, t1)], [1, 0.2, 0]); e.m.sf = 0;
    }
    // 앞유리·뒷유리·지붕: f 0(가운데)~1(기둥), t 0(아래)~1(위)
    function screen(l, z0, z1, h0, sg) {
      var yc = yt(z0) + h0;
      return function (f, t) { var E = SG(l, t), u = 1 - f * f, w = 1 - f * f * f * f; return [E[0] * f, E[1] + lp(yc - yt(l[0]), hr, t) * lp(u, w, t) + 0.02 * 4 * t * (1 - t) * u, E[2] + (lp(z0 - l[0], z1 - l[1], t) + sg * 0.03 * 4 * t * (1 - t)) * u]; };
    }
    var wsF = screen(win[0], S.zA0, S.zB0, hc, -1), wsR = screen(win[win.length - 1], S.zE0, S.zD0, tc, 1), zB = win[0][1], zD = win[win.length - 1][1];
    function roof(f, t) { var z = lp(zB, zD, t), u = 1 - f * f; return [xr(z) * f, yr(z) + hr * (1 - f * f * f * f), z + (lp(S.zB0 - zB, S.zD0 - zD, t)) * u]; }
    function fnN(fn, f, t, out) { var f0 = Math.max(0, f - 0.03), f1 = Math.min(1, f + 0.03), a = Math.max(0, t - 0.03), b = Math.min(1, t + 0.03), n = nrm(cross(sub(fn(f1, t), fn(f0, t)), sub(fn(f, b), fn(f, a)))) || out; return dot(n, out) < 0 ? [-n[0], -n[1], -n[2]] : n; }
    function patch(fn, fs, ts, out, kf) {
      function nf(f, t) { if (d || fn === roof) return fnN(fn, f, t, out); var a = fnN(fn, 0, 0.45, out), b = fnN(fn, f, 0.45, out); return nrm([b[0], a[1], a[2]]); }   // 저화질 유리: 위아래로 고른 법선(반사가 V 자로 갈라지지 않게)
      for (var i = 0; i < fs.length - 1; i++) for (var k = 0; k < ts.length - 1; k++) {
        var e = put(kf((fs[i] + fs[i + 1]) / 2, (ts[k] + ts[k + 1]) / 2)), a = fs[i], b = fs[i + 1], t0 = ts[k], t1 = ts[k + 1];
        e.m.sf = e.s; e.m.oqS(fn(a, t0), fn(b, t0), fn(b, t1), fn(a, t1), e.c, [nf(a, t0), nf(b, t0), nf(b, t1), nf(a, t1)], out); e.m.sf = 0;
      }
    }
    var pf = d === 1 ? 0.9 : S.pf || 0.94, pr = d === 1 && S.pr > 0.8 ? 0.9 : S.pr || 0.9, rf = [[0, 0.8, 1], [0, 0.55, 0.9, 1], [0, 0.4, 0.72, 0.9, 1]][d];
    function cols(p) { return rf.concat(rf.indexOf(p) < 0 ? [p] : []).sort(function (a, b) { return a - b; }); }   // 지붕과 같은 세로줄 + 기둥 자리(지붕과 유리 사이 틈 방지)
    patch(wsF, cols(pf), d ? TT : [0, 1], [0, 0.5, -1], function (f, t) { return f > pf ? 'b' : d && t < 0.055 || t > 0.9 ? 'k' : 'g'; });
    patch(wsR, cols(pr), d ? TT : [0, 1], [0, 0.4, 1], function (f, t) { return f > pr ? (S.rearK ? 'k' : 'b') : d && t < 0.055 ? 'k' : t > 0.9 ? (S.rearTop || 'k') : 'G'; });
    var rt = [0], nw = win.length;   // 지붕 가로줄 = 옆 창 기준선의 윗점(틈이 안 생기게)
    win.forEach(function (l, i) { var t = (l[1] - zB) / (zD - zB); if (i && i < nw - 1 && t - rt[rt.length - 1] > 0.05 && t < 0.95 && (d === 2 || i === 2 || d && (i === 1 || i === nw - 2))) rt.push(t); }); rt.push(1);
    patch(roof, rf, rt, [0, 1, 0], function () { return S.roofK ? 'k' : 'b'; });
    if (d) { var fl0 = st.filter(function (s) { return s.o >= O(S.zA) - 1e-6 && s.o <= O(S.zE) + 1e-6; }), fa = fl0[0].o, fb = fl0[fl0.length - 1].o; B.oqS(deck(fa, 1, 0), deck(fb, 1, 0), deck(fb, 0, 0), deck(fa, 0, 0), INT, null, [0, 1, 0]); }   // 유리 속 어두운 바닥

    // ── 겉면에 붙이는 무늬 ── m: 메쉬(또는 [오른쪽, 왼쪽]) / o0~o1 둘레 / lo~hi 높이비(숫자 또는 [o0쪽, o1쪽]) / off 띄우기(m) / cl 색 또는 [아래, 위]
    // Pm: 식이 아니라 실제 삼각형 그물 위의 점(그물이 성긴 화질에서도 무늬가 파묻히지 않게)
    function onSt(s, v) { var p, q, k; v = Math.max(v, s.av); for (k = 0; k < rows.length - 2; k++) if (v <= rows[k + 1]) break; p = Math.max(rows[k], s.av); q = Math.max(rows[k + 1], s.av); var A = P(s.o, p), B1 = P(s.o, q), t = q - p < 1e-6 ? 0 : (v - p) / (q - p); return [lp(A[0], B1[0], t), lp(A[1], B1[1], t), lp(A[2], B1[2], t)]; }
    function Pm(o, v) { var i = 0; while (i < st.length - 2 && st[i + 1].o <= o) i++; var a = st[i], b = st[i + 1], t = clamp((o - a.o) / ((b.o - a.o) || 1), 0, 1), A = onSt(a, v), C = onSt(b, v); return [lp(A[0], C[0], t), lp(A[1], C[1], t), lp(A[2], C[2], t)]; }
    function decal(m, o0, o1, lo, hi, off, cl, sf) {
      var os = [o0], rr, i, k; st.forEach(function (s) { if (s.o > os[os.length - 1] + 0.004 && s.o < o1 - 0.004) os.push(s.o); }); os.push(o1);
      var L0 = lo[0] === undefined ? [lo, lo] : lo, H0 = hi[0] === undefined ? [hi, hi] : hi, lm = (L0[0] + L0[1]) / 2, hm = (H0[0] + H0[1]) / 2; rr = [0];
      rows.forEach(function (v) { var t = (v - lm) / (hm - lm); if (t > (d ? 0.12 : 0.2) && t < (d ? 0.88 : 0.8)) rr.push(t); }); rr.push(1);
      var c0 = typeof cl === 'number' ? cl : cl[0], c1 = typeof cl === 'number' ? cl : cl[1], ms = Array.isArray(m) ? m : null;
      function V(o, t) { var q = (o - o0) / (o1 - o0); return lp(lp(L0[0], L0[1], q), lp(H0[0], H0[1], q), t); }
      for (i = 0; i < os.length - 1; i++) for (k = 0; k < rr.length - 1; k++) {
        var vs = [V(os[i], rr[k]), V(os[i + 1], rr[k]), V(os[i + 1], rr[k + 1]), V(os[i], rr[k + 1])], oo = [os[i], os[i + 1], os[i + 1], os[i]], nn = [], pp = [], C = [mix(c0, c1, rr[k]), mix(c0, c1, rr[k]), mix(c0, c1, rr[k + 1]), mix(c0, c1, rr[k + 1])];
        for (var j = 0; j < 4; j++) { if (oo[j] >= 1 && oo[j] <= 2) vs[j] = Math.max(vs[j], archV(Z(oo[j]))); nn[j] = N(oo[j], vs[j]); pp[j] = add(Pm(oo[j], vs[j]), nn[j], d ? off : Math.max(off, 0.012)); }
        if (ms) { ms[0].oq(pp[0], pp[1], pp[2], pp[3], C, nn, nn[0]); ms[1].oq(mir(pp[0]), mir(pp[1]), mir(pp[2]), mir(pp[3]), C, nn.map(mir), mir(nn[0])); }
        else { m.sf = sf || 0; m.oqS(pp[0], pp[1], pp[2], pp[3], C, nn, nn[0]); m.sf = 0; }
      }
    }
    function pt(o, v, off) { return add(Pm(o, v), N(o, v), off || 0); }
    var pn = S.kei ? 'plateY' : 'plateW', sgn = S.plateCol || (S.kei ? 0xf0c82a : 0xf1f1ec), PT = tp && !S.plateCol && JRD.TexBuilder && JRD.mat.tex ? new JRD.TexBuilder() : null;   // 녹색 판은 아틀라스에 없어 단색
    var c = {
      S: S, d: d, col: col, lo: lo, B: B, G: G, HL: HL, BR: BR, RV: RV, BL: [BLr, BLl], K: K, INT: INT, PAINT: PAINT, GLASS: GLASS, GD: GD, O: O, Z: Z, P: P, N: N, pt: pt, X: X, yOf: yOf, yt: yt, yr: yr, xr: xr, wsF: wsF, wsR: wsR, roof: roof, SG: SG, decal: decal, mir: mir, lp: lp, add: add,
      vAt: function (z, y) { return (y - yb) / (yt(z) - yb); },
      paint: function (f) { B.sf = PAINT; f(); B.sf = 0; }, shine: function (f) { B.sf = GLASS; f(); B.sf = 0; },
      seam: function (z, v0, v1, w) { decal(B, O(z), O(z + (w || 0.012)), v0, v1, 0.004, 0x0b0b0d); },
      blink: function (o0, o1, lo, hi, off, cl) { if (d) decal(c.BL, o0, o1, lo, hi, off, cl); else { if (o0 > 2) decal(B, o0, o1, lo, hi, off, 0x9a5c18); decal(c.BL, o0, o1, lo, hi, off + 0.012, 0xffffff); } },
      // 번호판 0.33×0.165m. tp(글자 판): 아틀라스 plateW(흰 바탕 녹색)/plateY(경차: 노랑 바탕 검정) 쿼드를 메쉬 1개로(+1 콜)
      plate: function (z, y, sg) {
        if (d) B.box(0, y, z + sg * 0.004, 0.36, 0.195, 0.012, 0x2a2b2e);
        B.flat(0, y, z + sg * 0.013, 0.33, 0.165, sgn, sg); if (PT) PT.quad(pn, 0.33, 0.165, 0, y, z + sg * 0.018, sg < 0 ? PI : 0);
      },
      mirror: function (z, y, big) {   // 문 거울: 몸통(차체색) + 거울면 + 검은 다리
        var x = SG(win[0], 0)[0], w = big ? 0.13 : 0.19, h = big ? 0.24 : 0.13, X0 = X(z, 1) + 0.05, q = big ? K : col;
        if (!d) { B.boxS(X0 + w / 2 - 0.03, y, z, w, h, 0.09, q, 0, 0, '13'); return; }
        B.sf = big ? 0 : PAINT; var a = X0, b = X0 + w, y0 = y - h / 2, y1 = y + h / 2, zz = z + 0.05, f = [[a + 0.01, y0 + 0.02, z - 0.05], [b - 0.05, y0 + 0.03, z - 0.03], [b - 0.05, y1 - 0.03, z - 0.03], [a + 0.01, y1 - 0.02, z - 0.05]], r = [[a, y0, zz], [b - 0.015, y0 + 0.012, zz], [b, y1 - 0.015, zz], [a, y1, zz]];
        B.oqS(f[0], f[1], f[2], f[3], q, null, [0, 0, -1]); B.oqS(f[0], f[1], r[1], r[0], q, null, [0, -1, 0]); B.oqS(f[1], f[2], r[2], r[1], q, null, [1, 0, 0]); B.oqS(f[2], f[3], r[3], r[2], q, null, [0, 1, 0]); B.oqS(f[3], f[0], r[0], r[3], q, null, [-1, 0, 0]);
        B.oqS(r[0], r[1], r[2], r[3], K, null, [0, 0, 1]); B.sf = GLASS; B.oqS([a + 0.012, y0 + 0.016, zz + 0.004], [b - 0.026, y0 + 0.024, zz + 0.004], [b - 0.014, y1 - 0.026, zz + 0.004], [a + 0.012, y1 - 0.014, zz + 0.004], 0x5a6670, null, [0, 0, 1]); B.sf = 0;
        B.boxS((X0 + x) / 2 - 0.0, y0 + 0.035, z, Math.max(0.05, X0 - X(z, 1) + 0.06), 0.035, 0.06, K);
      },
      handle: function (z, v) { var p = pt(O(z), v, 0.012); if (d) { c.paint(function () { B.boxS(p[0], p[1], p[2], 0.026, 0.028, 0.17, col, 0, 0, d > 1 ? '13' : '1345'); }); } }
    };
    S.deco(c);
    return { B: B, G: G, HL: HL, BR: BR, RV: RV, BLl: BLl, BLr: BLr, PT: PT, hw: function (z) { return S.wx || X(z, 0.35) - (S.fl || 0); } };
  }

  JRD.makeCar = function (opts) {
    opts = opts || {};
    if (!JRD.mat.vc) JRD.initMaterials();
    var type = JRD.carSpecs[opts.type] ? opts.type : 'hatch', d = opts.detail | 0, col = opts.color != null ? opts.color : 0xd8d8d8;
    if (type === 'hatch' && col === 0xd9493a) col = 0x950d18;   // 플레이어 기본색(car.js): 주황 기운을 빼고 깊은 빨강으로
    var tp = opts.plate === undefined ? d >= 1 : !!opts.plate;   // 글자 번호판(+1 드로콜): 기본은 detail≥1 만
    var S = JRD.carSpecs[type], key = type + '|' + d + '|' + col + (tp ? '|p' : ''), parts = {}, grp = new THREE.Group(), body = new THREE.Group(), U = grp.userData;
    var ge = getGeo(S, d, col, tp, key), near = opts.near || [];
    function getGeo(S, d, col, tp, key) {
      var ge = geoCache[key]; if (ge) return ge; var r = buildBody(S, d, col, tp);
      return geoCache[key] = { B: r.B.mesh(), G: d >= 1 && r.G.p.length ? r.G.mesh() : null, HL: r.HL.mesh(true), BR: r.BR.mesh(true), RV: r.RV.mesh(true), BLl: r.BLl.mesh(true), BLr: r.BLr.mesh(true), PT: r.PT ? r.PT.build() : null, hw: r.hw };
    }
    if (opts.lite) return lods(makeLite(S, d, key, ge, type, opts.blob !== false), true);
    // 가까운 차는 자세한 모양으로 바꿔 끼운다(메쉬는 그대로, 지오메트리만 → 드로콜 0 증가). near = [중간, 가까이] 상세도
    function lods(g, lamps) { var U = g.userData, L = [d].concat(near), bm = U.body.children[0]; if (!near.length) return g;
      U.geos = L.map(function (e) { var k = type + '|' + e + '|' + col, q = getGeo(S, e, col, false, k); return { b: mergeGeo(S, e, k, q, type, lamps), brake: q.BR, head: q.HL, blinkL: q.BLl, blinkR: q.BLr }; }); U.level = 0;
      U.lod = function (n) { if (n === U.level) return; U.level = n; var G = U.geos[n]; bm.geometry = G.b; if (!lamps) U.body.children.forEach(function (m) { if (G[m.name]) m.geometry = G[m.name]; }); }; return g; }
    var mw = !!opts.mergeWheels && d === 0;   // v1.7: 저상세(교통 차)는 바퀴를 차체 메쉬에 합친다(바퀴가 돌지 않지만 무늬 없는 원판이라 티가 안 남, 드로콜 −4/대)
    var bm = new THREE.Mesh(mw ? mergeGeo(S, d, key, ge, type, false) : ge.B, JRD.CARP.body()); bm.castShadow = true; bm.name = 'body'; body.add(bm);
    if (ge.G) { var gm = new THREE.Mesh(ge.G, getGlass(d)); gm.renderOrder = 2; body.add(gm); }
    // 등화 재질(계약: head/brake/reverse/blinkL/blinkR, .color 를 바꿔 켜고 끈다). 정점색 = 렌즈 안 명암(반사판 2단) → 재질색과 곱해진다
    var L = {
      head: JRD.CARP.lens(0xe4e6dc), brake: JRD.CARP.lens(0x8a1c16),
      reverse: JRD.CARP.lens(0xd8d8d2), blinkL: JRD.CARP.lens(0xa87428), blinkR: JRD.CARP.lens(0xa87428)
    };
    var lm = { head: ge.HL, brake: ge.BR, blinkL: ge.BLl, blinkR: ge.BLr }, BM = U.blinkMesh = {}; if (d >= 1) lm.reverse = ge.RV;
    for (var k in lm) if (lm[k].attributes.position.count) { var m = new THREE.Mesh(lm[k], L[k]); m.name = k; body.add(m); if (k === 'blinkL' || k === 'blinkR') BM[k === 'blinkL' ? 'L' : 'R'] = m; }
    if (d === 0) {   // 저화질: 주황 칸은 차체에 칠해져 있고, 이 덮개 메쉬는 켜질 때만 보인다(visible 토글 — 꺼져 있으면 드로콜 0)
      L.blinkL.color.setHex(0xffb43a); L.blinkR.color.setHex(0xffb43a); if (BM.L) BM.L.visible = false; if (BM.R) BM.R.visible = false;
    }
    if (ge.PT) { var pm = new THREE.Mesh(ge.PT, JRD.mat.tex); pm.name = 'plate'; body.add(pm); }
    grp.add(body);
    // 바퀴
    var xw = ge.hw(S.axF) - 0.012 - S.tw / 2, wk = type + '|w|' + d, wg = geoCache[wk];
    if (!wg) wg = geoCache[wk] = { R: wheelGeo(S, d) }, wg.L = flipGeo(wg.R);
    var pos = [[-xw, S.axF], [xw, S.axF], [-xw, S.axR], [xw, S.axR]], ws = [];
    if (mw) pos = [];
    pos.forEach(function (p, i) {
      var steer = new THREE.Object3D(), spin = new THREE.Object3D(), wm = new THREE.Mesh(i & 1 ? wg.R : wg.L, JRD.CARP.body());
      wm.castShadow = true; steer.position.set(p[0], S.wr, p[1]); steer.add(spin); spin.add(wm); grp.add(steer); ws.push({ steer: steer, spin: spin });
    });
    // 블롭 그림자
    var blob = new THREE.Mesh(new THREE.PlaneGeometry(S.W * 1.45, S.L * 1.3), getBlobMat());
    blob.rotation.x = -PI / 2; blob.position.y = 0.03; blob.renderOrder = 1; grp.add(blob);
    U.wheels = ws; U.body = body; U.blob = blob; U.lights = L;
    U.dims = { length: S.L, width: S.W, height: S.H, wheelbase: S.axR - S.axF, track: xw * 2, wheelR: S.wr };
    U.xw = xw; U.type = type; U.detail = d; if (mw) { wheelTurn(bm, U); lods(grp, false); }
    return grp;
  };
  // 한 덩어리 차(v1.7, 교차로 가로 차용): 차체 + 전조등·후미등(재질색을 정점색에 곱함) + 바퀴 4개를 메쉬 1개로(+ 블롭 1) → 드로콜 1~2.
  // 바퀴는 돌지 않고 등화도 켜지지 않는다. userData 계약은 같다(wheels 는 빈 배열, lights 없음).
  function makeLite(S, d, key, ge, type, withBlob) { return makeLiteGrp(S, d, key, ge, type, withBlob, mergeGeo(S, d, key, ge, type, true)); }
  // 차체(+lamps 면 전조등·후미등) + 바퀴 4개를 지오메트리 하나로(캐시)
  function mergeGeo(S, d, key, ge, type, lamps) {
    var nt = !!(lamps && JRD.track.baked && JRD.CITY.night), lk = key + (lamps ? '|lite' : '|mw') + (nt ? '|n' : ''), geo = geoCache[lk];
    if (!geo) {
      var xw = ge.hw(S.axF) - 0.012 - S.tw / 2, wk = type + '|w|' + d, wg = geoCache[wk];
      if (!wg) wg = geoCache[wk] = { R: wheelGeo(S, d) }, wg.L = flipGeo(wg.R);
      var parts = (lamps ? [[ge.B, 0xffffff, 0, 0, 0], [ge.HL, 0xe4e6dc, 0, 0, 0], [ge.BR, 0x8a1c16, 0, 0, 0]] : [[ge.B, 0xffffff, 0, 0, 0]]).concat([[wg.L, 0xffffff, -xw, S.wr, S.axF, 1], [wg.R, 0xffffff, xw, S.wr, S.axF, 1], [wg.L, 0xffffff, -xw, S.wr, S.axR, 1], [wg.R, 0xffffff, xw, S.wr, S.axR, 1]]);
      if (d) { if (ge.G) parts.push([ge.G, 0xffffff, 0, 0, 0]); [[ge.RV, 0xd8d8d2], [ge.BLl, 0xa87428], [ge.BLr, 0xa87428]].forEach(function (q) { parts.push([q[0], q[1], 0, 0, 0, 2]); }); }
      var n = 0; parts.forEach(function (q) { n += q[0].attributes.position.count; });
      var P = new Float32Array(n * 3), N = new Float32Array(n * 3), C = new Float32Array(n * 3), F = new Float32Array(n), o = 0;
      parts.forEach(function (q) {
        var g = q[0], p = g.attributes.position.array, nn = g.attributes.normal.array, cc = g.attributes.color.array, m = rgb(q[1]); if (nt && (q[0] === ge.HL || q[0] === ge.BR)) m = q[0] === ge.HL ? [5, 4.7, 4] : [3.4, .22, .16];   /* 밤: 켜진 전조등·미등(빛나 보이게 정점색을 1 넘게) */ if (q[5] === 1) F.fill(Math.round(S.wr * 1000) * 10 + q[4] + 5, o / 3, (o + p.length) / 3); else if (q[5] === 2 || q[0] === ge.HL || q[0] === ge.BR) F.fill(GLASS, o / 3, (o + p.length) / 3); else if (g.attributes.surf) F.set(g.attributes.surf.array, o / 3);
        for (var i = 0; i < p.length; i += 3, o += 3) { P[o] = p[i] + q[2]; P[o + 1] = p[i + 1] + q[3]; P[o + 2] = p[i + 2] + q[4]; N[o] = nn[i]; N[o + 1] = nn[i + 1]; N[o + 2] = nn[i + 2];
          C[o] = cc[i] * m[0]; C[o + 1] = cc[i + 1] * m[1]; C[o + 2] = cc[i + 2] * m[2]; }
      });
      geo = geoCache[lk] = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(P, 3)); geo.setAttribute('normal', new THREE.BufferAttribute(N, 3)); geo.setAttribute('color', new THREE.BufferAttribute(C, 3)); geo.setAttribute('surf', new THREE.BufferAttribute(F, 1)); geo.computeBoundingSphere();
    }
    return geo;
  }
  // 합친 바퀴를 돌린다: 도는 각·앞바퀴 꺾임을 modelMatrix 아랫줄에 실어 보낸다(재질을 나눌 필요가 없다)
  function wheelTurn(m, U) { U.spin = 0; U.turn = 0; m.matrixWorld.determinant = function () { return 1; };   /* 빈칸에 실은 바퀴 각 때문에 엔진이 거울상으로 오해해 차를 뒤집어 그리던 것을 막는다 */
    m.onBeforeRender = function () { var e = this.matrixWorld.elements; e[3] = U.spin; e[7] = U.turn; e[11] = U.xw || .7; }; }
  function makeLiteGrp(S, d, key, ge, type, withBlob, geo) {
    var grp = new THREE.Group(), body = new THREE.Group(), U = grp.userData, bm = new THREE.Mesh(geo, JRD.CARP.body()); bm.name = 'body'; body.add(bm); grp.add(body); wheelTurn(bm, U);
    if (withBlob) { var blob = new THREE.Mesh(new THREE.PlaneGeometry(S.W * 1.45, S.L * 1.3), getBlobMat()); blob.rotation.x = -PI / 2; blob.position.y = 0.03; blob.renderOrder = 1; grp.add(blob); U.blob = blob; }
    U.wheels = []; U.body = body; U.lights = {}; U.blinkMesh = {}; U.type = type; U.detail = d; U.lite = true;
    U.dims = { length: S.L, width: S.W, height: S.H, wheelbase: S.axR - S.axF, track: (ge.hw(S.axF) - 0.012 - S.tw / 2) * 2, wheelR: S.wr }; U.xw = U.dims.track / 2;
    return grp;
  }
  JRD._carM = M; JRD._carMix = mix;
})();
