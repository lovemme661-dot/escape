// carskin.js — 새 차체 엔진. 차 전체를 이어진 겉면 한 장 P(o, v) 로 두고 창·등·그릴·문틈·바퀴 아치를 그 겉면에서 오려 낸다(겹침·z 싸움 없음).
// 앞 = -Z, 오른쪽 = +X, 바닥 y=0. 오른쪽 반만 만들고 왼쪽은 거울로 찍는다.
//   o : 둘레. 0 앞 가운데 → 1 앞 모서리 끝 → 2 뒤 모서리 시작 → 3 뒤 가운데
//   v : 높이. 0~1 아랫몸(문턱→어깨) / 1~2 보닛·어깨·짐칸 덮개 / 2~3 유리 둘레 / 3~4 지붕(가장자리→가운데)
// 차종 자료는 carskin_specs.js, 게임과 잇는 부분은 carskin_make.js
(function () {
  'use strict';
  var PI = Math.PI, PAINT = 41, GLASS = 40, cc = {};
  function rgb(h) { return cc[h] || (cc[h] = [((h >> 16) & 255) / 255, ((h >> 8) & 255) / 255, (h & 255) / 255]); }
  function sub(a, b) { return [a[0] - b[0], a[1] - b[1], a[2] - b[2]]; }
  function cross(a, b) { return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]; }
  function dot(a, b) { return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]; }
  function nrm(a) { var l = Math.sqrt(dot(a, a)); return l < 1e-10 ? null : [a[0] / l, a[1] / l, a[2] / l]; }
  function add(p, n, k) { return [p[0] + n[0] * k, p[1] + n[1] * k, p[2] + n[2] * k]; }
  function lp(a, b, t) { return a + (b - a) * t; }
  function lp3(a, b, t) { return [lp(a[0], b[0], t), lp(a[1], b[1], t), lp(a[2], b[2], t)]; }
  function clamp(x, a, b) { return x < a ? a : x > b ? b : x; }
  function sst(a, b, x) { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); }
  function cub(A) {   // 넘치지 않는 매끈한 곡선(단조 3차)
    var n = A.length, h = [], s = [], m = [], i; if (n === 1) return function () { return A[0][1]; };
    for (i = 0; i < n - 1; i++) { h[i] = A[i + 1][0] - A[i][0]; s[i] = (A[i + 1][1] - A[i][1]) / h[i]; }
    for (i = 0; i < n; i++) m[i] = i === 0 ? s[0] : i === n - 1 ? s[n - 2] : s[i - 1] * s[i] <= 0 ? 0 : 3 * (h[i - 1] + h[i]) / ((2 * h[i] + h[i - 1]) / s[i - 1] + (h[i] + 2 * h[i - 1]) / s[i]);
    return function (x) { if (x <= A[0][0]) return A[0][1]; if (x >= A[n - 1][0]) return A[n - 1][1]; var k = 0; while (x > A[k + 1][0]) k++;
      var t = (x - A[k][0]) / h[k], t2 = t * t, t3 = t2 * t; return A[k][1] * (2 * t3 - 3 * t2 + 1) + A[k + 1][1] * (3 * t2 - 2 * t3) + h[k] * (m[k] * (t3 - 2 * t2 + t) + m[k + 1] * (t3 - t2)); };
  }

  // ── 삼각형 모음. mir = 참이면 왼쪽도 같이 찍는다 ──
  function M() { this.p = []; this.n = []; this.c = []; this.s = []; this.sf = 0; this.mir = true; }
  M.prototype.tri = function (a, b, c, col, N, C3) {
    var f = cross(sub(b, a), sub(c, a)); if (dot(f, f) < 1e-13) return; f = nrm(f); var n = N || [f, f, f], self = this;
    if (N && dot(f, add(add(N[0], N[1], 1), N[2], 1)) < 0) { var t = b; b = c; c = t; n = [N[0], N[2], N[1]]; if (C3) C3 = [C3[0], C3[2], C3[1]]; }
    function put(P, Q, K, L) { for (var i = 0; i < 3; i++) { self.p.push(P[i][0], P[i][1], P[i][2]); self.n.push(Q[i][0], Q[i][1], Q[i][2]); var k = K ? K[i] : typeof col === 'number' ? rgb(col) : col; self.c.push(k[0], k[1], k[2]); self.s.push(L && self.sf === 5 ? 4 : self.sf); } }
    put([a, b, c], n, C3);
    if (this.mir) { var g = function (q) { return [-q[0], q[1], q[2]]; }; put([g(a), g(c), g(b)], [g(n[0]), g(n[2]), g(n[1])], C3 && [C3[0], C3[2], C3[1]], true); }
  };
  // 네 점. out: 바깥 방향(법선을 안 줄 때 감김을 맞춘다)
  M.prototype.quad = function (a, b, c, d, col, out, N) {
    if (!N) { var f = nrm(cross(sub(c, a), sub(d, b))); if (!f) return; if (out && dot(f, out) < 0) f = [-f[0], -f[1], -f[2]]; N = [f, f, f, f]; }
    this.tri(a, b, c, col, [N[0], N[1], N[2]]); this.tri(a, c, d, col, [N[0], N[2], N[3]]);
  };
  var BF = [[1, 2, 6, 5], [0, 4, 7, 3], [3, 7, 6, 2], [0, 1, 5, 4], [4, 5, 6, 7], [0, 3, 2, 1]];
  M.prototype.box = function (cx, cy, cz, sx, sy, sz, col, rx, skip) { var v = [], s = Math.sin(rx || 0), k = Math.cos(rx || 0), i, self = this;
    [[-1, -1, -1], [1, -1, -1], [1, 1, -1], [-1, 1, -1], [-1, -1, 1], [1, -1, 1], [1, 1, 1], [-1, 1, 1]].forEach(function (q) { var y = q[1] * sy / 2, z = q[2] * sz / 2; v.push([cx + q[0] * sx / 2, cy + y * k - z * s, cz + y * s + z * k]); });
    BF.forEach(function (f, i) { if (!skip || skip.indexOf(String(i)) < 0) self.quad(v[f[0]], v[f[1]], v[f[2]], v[f[3]], col, sub(v[f[0]].map(function (_, j) { return (v[f[0]][j] + v[f[2]][j]) / 2; }), [cx, cy, cz])); }); };
  // 네모 단면이지만 법선이 둥근 막대(경로를 따라)
  M.prototype.rod = function (pts, w, h, col, up, n) { n = n || 4; var self = this, R = pts.map(function (p, i) { var d = nrm(sub(pts[Math.min(pts.length - 1, i + 1)], pts[Math.max(0, i - 1)])), s = nrm(cross(d, up || [0, 1, 0])), u = cross(s, d), r = []; for (var k = 0; k < n; k++) { var a = (k + .5) * 2 * PI / n, ca = Math.cos(a), sa = Math.sin(a), g = (n === 4 ? 1.414 : 1) * (p[3] || 1); r.push({ p: add(add(p, s, ca * w / 2 * g), u, sa * h / 2 * g), n: nrm(add(add([0, 0, 0], s, ca), u, sa)) }); } return r; });
    for (var i = 0; i < R.length - 1; i++) for (var k = 0; k < n; k++) { var a = R[i][k], b = R[i][(k + 1) % n], c = R[i + 1][(k + 1) % n], d = R[i + 1][k]; self.quad(a.p, b.p, c.p, d.p, col, null, [a.n, b.n, c.n, d.n]); }
    [0, R.length - 1].forEach(function (e) { var r = R[e], o = nrm(sub(pts[e], pts[e ? e - 1 : 1])); for (var k = 1; k < n - 1; k++) self.tri(r[0].p, r[k].p, r[k + 1].p, col, [o, o, o]); }); };
  M.prototype.geo = function () { var g = new THREE.BufferGeometry(), F = THREE.Float32BufferAttribute; g.setAttribute('position', new F(this.p, 3)); g.setAttribute('normal', new F(this.n, 3)); g.setAttribute('color', new F(this.c, 3)); g.setAttribute('surf', new F(this.s, 1)); g.computeBoundingSphere(); return g; };

  // 등은 음수 칸 번호로 차체에 합친다(-1~-5 켜지는 등, -6 늘 그대로)
  M.prototype.addLamps = function (L) { var a = this; ['p', 'n', 'c'].forEach(function (k) { for (var i = 0; i < L[k].length; i++) a[k].push(L[k][i]); }); L.s.forEach(function (v) { a.s.push(v ? -v : -6); }); };
  // 카메라 자리마다 등진 면은 어차피 안 보인다. 그릴 범위를 이어지게 놓아 한 번에 건너뛴다.
  // 순서: [앞에서만][앞·뒤 모두, 바로 뒤에선 안 보임][앞·뒤·바로 뒤][뒤·바로 뒤][뒤에서만]. 돌려주는 값 e: 각 묶음의 끝(꼭짓점 수). 숨은 면(실내, hid)은 뒤에서 뺀다
  var EYE = null; function eyes() { if (EYE) return EYE; EYE = []; [2.6, 5, 9, 40].forEach(function (R) { [.35, 1.3, 2.6, 5].forEach(function (h) { if (h > R) return; for (var i = 0; i < 36; i++) { var a = i * PI / 18, z = Math.cos(a); EYE.push([Math.sin(a) * R, h, z * R, z > .46 ? 2 : z < -.46 ? 1 : 8]); } }); }); EYE.push([0, 12, 3, 2], [0, 12, -3, 1]); [4.6, 7, 12, 40].forEach(function (z) { [1.2, 2.2, 3.4, 5].forEach(function (y) { [-.62, 0, .62].forEach(function (x) { EYE.push([x, y, z, 4]); }); }); }); return EYE; }
  M.prototype.order = function () { var E = eyes(), A = [[], [], [], [], []], i, j, p = this.p, self = this; for (i = 0; i < p.length; i += 9) { if (this.s[i / 3] > 900) { A[Math.abs(this.n[i]) > .6 && !this.allW ? 1 : 2].push(i); continue; } var a = [p[i], p[i + 1], p[i + 2]], n = cross([p[i + 3] - a[0], p[i + 4] - a[1], p[i + 5] - a[2]], [p[i + 6] - a[0], p[i + 7] - a[1], p[i + 8] - a[2]]), v = 0, w; for (j = 0; j < E.length && v !== 15; j++) { var e = E[j]; if (!(v & e[3]) && n[0] * (e[0] - a[0]) + n[1] * (e[1] - a[1]) + n[2] * (e[2] - a[2]) > 0) v |= e[3]; } if (!v) continue; if (this.hid && i >= this.hid[0] && i < this.hid[1]) v &= 11; if (v & 4) v |= 2;
      w = v & 7; A[w === 3 ? 1 : w === 7 ? 2 : w === 6 ? 3 : w === 2 ? 4 : 0].push(i); }
    var o = { p: [], n: [], c: [], s: [] }, x = [], t = 0; A.forEach(function (L) { L.forEach(function (i) { for (var k = 0; k < 9; k++) { o.p.push(self.p[i + k]); o.n.push(self.n[i + k]); o.c.push(self.c[i + k]); } for (k = 0; k < 3; k++) o.s.push(self.s[i / 3 + k]); }); t += L.length * 3; x.push(t); }); this.p = o.p; this.n = o.n; this.c = o.c; this.s = o.s; return x; };

  // 위에서 본 모서리(초타원)를 길이대로 고르게 나눈 표: t 0(가운데) → 1(옆면) 에서 [x/폭, z/깊이]
  function quarter(p, q, w, D) { var T = [], n = 80, L = [0], i; for (i = 0; i <= n; i++) { var a = i / n * PI / 2; T.push([Math.pow(Math.sin(a), 2 / q), 1 - Math.pow(Math.cos(a), 2 / p)]); if (i) L.push(L[i - 1] + Math.hypot((T[i][0] - T[i - 1][0]) * w, (T[i][1] - T[i - 1][1]) * D)); }
    return function (t) { t = clamp(t, 0, 1) * L[n]; var k = 0; while (k < n - 1 && L[k + 1] < t) k++; var u = (t - L[k]) / (L[k + 1] - L[k]); return [lp(T[k][0], T[k + 1][0], u), lp(T[k][1], T[k + 1][1], u)]; }; }

  // ── 차체 만들기 ── o: { d: 0 멀리 | 1 가까이 | 2 내 차, solid: 유리도 한 덩어리로, plate }
  JRD.CarSkin = function (S, col, opt) {
    var d = opt.d, solid = !!opt.solid, B = new M(), G = solid ? B : new M(), LM = new M();
    var hB = cub(S.yB || [[0, 0], [1, 1]]), wB = cub(S.wB), fB = cub(S.fB), rB = cub(S.rB), belt = cub(S.belt), sill = cub(S.sill), rail = cub(S.rail);
    var wG = cub(S.wG), fG = cub(S.fG), rG = cub(S.rG), hG = cub(S.hG), Df = cub(S.Df), Dr = cub(S.Dr), hR = S.hR, H2 = S.W / 2, ring = {};
    var qF = [quarter(S.qF[0], S.qF[1], H2, Df(.5)), quarter(S.qF[2] || S.qF[0], S.qF[3] || S.qF[1], H2, Df(2.5))], qR = [quarter(S.qR[0], S.qR[1], H2, Dr(.5)), quarter(S.qR[2] || S.qR[0], S.qR[3] || S.qR[1], H2, Dr(2.5))];
    var axs = S.axs || [S.axF, S.axR];
    function Rg(v) { var k = Math.round(v * 1e5), g = ring[k]; if (g) return g; if (v <= 1) g = [H2 + wB(v), fB(v), rB(v)]; else if (v >= 2) g = [wG(v - 2), fG(v - 2), rG(v - 2)]; else { var a = Rg(1), b = Rg(2), t = v - 1; g = [lp(a[0], b[0], t), lp(a[1], b[1], t), lp(a[2], b[2], t)]; } var fd = Df(v), rd = Dr(v), u = clamp(2 - v, 0, 1); if (S.zA !== undefined && u) { fd = lp(fd, S.zA - g[1], u); rd = lp(rd, g[2] - S.zB, u); } g = [g[0], g[1], g[2], fd, rd, sst(1, 2, v)]; return ring[k] = g; }
    function plan(o, v) { var g = Rg(v), a, b, x, z;
      if (o < 1) { a = qF[0](o); b = qF[1](o); x = g[0] * lp(a[0], b[0], g[5]); z = g[1] + g[3] * lp(a[1], b[1], g[5]); }
      else if (o > 2) { a = qR[0](3 - o); b = qR[1](3 - o); x = g[0] * lp(a[0], b[0], g[5]); z = g[2] - g[4] * lp(a[1], b[1], g[5]); }
      else { x = g[0]; z = lp(g[1] + g[3], g[2] - g[4], o - 1); }
      if (S.bow) { var t = (z - (S.zc || 0)) / (S.L / 2); x *= 1 - S.bow * t * t; } return [x, z, g[0]]; }
    function crown(x, w, m) { return 1 - Math.pow(Math.min(1, Math.abs(x) / w), m); }
    function top3(x, z) { return rail(z) + hR * crown(x, Rg(3)[0], 2.6); }
    function y2(x, z, w) { return belt(z) + S.sh + (z < 0 ? S.hcF : S.hcR) * crown(x, w, 2); }
    function P(o, v) { var q, x, z, y, w;
      if (v > 3) { q = plan(o, 3); var s = v - 3, g = Rg(3), a = g[1] + g[0] * .9, b = g[2] - g[0] * .9; if (a > b) a = b = (a + b) / 2; x = q[0] * (1 - s); z = q[1] + (clamp(q[1], a, b) - q[1]) * s; return [x, top3(x, z), z]; }
      q = plan(o, v); x = q[0]; z = q[1]; w = q[2];
      if (v <= 1) { var y0 = sill(z); y = y0 + (belt(z) - y0) * hB(v);
        if (S.fl && o > .4 && o < 2.6) axs.forEach(function (a) { var r = Math.hypot(z - a, y - S.wr), k = clamp((r - S.aR) / (S.flw || .16), 0, 1); x += S.fl * (1 - k) * (1 - k) * (1 + 2 * k); });
        if (S.mod) { var e = [x, y, z]; S.mod(e, o, v); return e; } return [x, y, z]; }
      if (v < 2) { var t = v - 1, e1 = Math.sin(t * PI / 2); return [x, belt(z) + S.sh * e1 + (z < 0 ? S.hcF : S.hcR) * crown(x, w, 2) * e1, z]; }
      var p2 = plan(o, 2), p3 = plan(o, 3); return [x, lp(y2(p2[0], p2[1], p2[2]), top3(p3[0], p3[1]), hG(v - 2)), z];
    }
    var cr = S.cr || [2];
    function N(o, v, lo, hi) { var e = .005; lo = lo === undefined ? 0 : lo; hi = hi === undefined ? 4 : hi; var mid = v > 3.97; if (mid) v = 3.97; var v0 = Math.max(lo, v - e), v1 = Math.min(hi, v + e), o0 = Math.max(0, o - e), o1 = Math.min(3, o + e);
      var n = nrm(cross(sub(P(o, v1), P(o, v0)), sub(P(o1, v), P(o0, v)))) || [0, 1, 0]; if (o < 1e-4 || o > 2.9999 || mid) n[0] = 0; return nrm(n); }

    // 화면 좌표 → (o, v). view: s 옆(z,y) / f 앞(x,y) / r 뒤(x,y) / t 위(x,z)
    var samp = null;
    function inv(view, a, b, v0, v1) {
      if ((view === 'f' || view === 'r') && a < 1e-6) { var q = inv(view, 1e-3, b, v0, v1); q[0] = view === 'f' ? -.05 : 3.05; return q; }
      var ia = view === 's' ? 2 : 0, ib = view === 't' ? 2 : 1, oA = view === 'f' ? 0 : view === 'r' ? 1.9 : view === 's' ? .3 : 0, oB = view === 'f' ? 1.1 : view === 's' ? 2.7 : 3, i, j, bd = 1e9, O = 0, V = 0;
      v0 = v0 || 0; v1 = v1 === undefined ? 3 : v1;
      if (!samp) { samp = []; for (i = 0; i <= 90; i++) for (j = 0; j <= 80; j++) { var oo = i / 30, vv = j / 20; samp.push([oo, vv, P(oo, vv)]); } }
      for (i = 0; i < samp.length; i++) { var s = samp[i]; if (s[0] < oA || s[0] > oB || s[1] < v0 || s[1] > v1) continue; var D = Math.pow(s[2][ia] - a, 2) + Math.pow(s[2][ib] - b, 2); if (D < bd) { bd = D; O = s[0]; V = s[1]; } }
      for (i = 0; i < 14; i++) { var p = P(O, V), e = 1e-4, pa = P(Math.min(3, O + e), V), pb = P(O, Math.min(v1, V + e)), eo = Math.min(3, O + e) - O || -e, ev = Math.min(v1, V + e) - V; if (eo < 0) pa = P(O + eo, V); if (ev < 1e-9) { ev = -e; pb = P(O, V - e); }
        var A = (pa[ia] - p[ia]) / eo, Bb = (pb[ia] - p[ia]) / ev, C = (pa[ib] - p[ib]) / eo, Dd = (pb[ib] - p[ib]) / ev, dt = A * Dd - Bb * C, ra = a - p[ia], rb = b - p[ib]; if (Math.abs(dt) < 1e-9) break;
        O = clamp(O + clamp((ra * Dd - rb * Bb) / dt, -.2, .2), 0, 3); V = clamp(V + clamp((A * rb - C * ra) / dt, -.2, .2), v0, v1); if (ra * ra + rb * rb < 1e-10) break; }
      return [O, V];
    }

    // ── 그물 → 조각 ──
    var kinds = { body: { c: col, s: PAINT } }, pcs = [];
    var cols = opt.tiny ? [0, 1, 2, 3] : opt.still ? S.colsF || [0, .55, 1, 2, 2.4, 3] : opt.far ? S.colsF || [0, .55, 1, 2, 2.4, 3] : S.cols[d], rows = opt.tiny ? [0, 1, 2, 3, 4] : opt.far || opt.still ? S.rowsF || [0, .5, 1, 2, 3, 4] : S.rows[d], i, j;
    for (i = 0; i < cols.length - 1; i++) for (j = 0; j < rows.length - 1; j++) { var lo = 0, hi = 4; cr.forEach(function (c) { if (c <= rows[j] + 1e-6) lo = Math.max(lo, c); if (c >= rows[j + 1] - 1e-6) hi = Math.min(hi, c); });
      var o0 = cols[i], o1 = cols[i + 1], v0 = rows[j], v1 = rows[j + 1], C = { o0: o0, o1: o1, v0: v0, v1: v1, lo: lo, hi: hi, q: [P(o0, v0), P(o1, v0), P(o1, v1), P(o0, v1)] }; pcs.push({ p: [[o0, v0], [o1, v0], [o1, v1], [o0, v1]], k: 'body', c: C }); }
    function at(C, q) { var u = (q[0] - C.o0) / (C.o1 - C.o0), w = (q[1] - C.v0) / (C.v1 - C.v0); return lp3(lp3(C.q[0], C.q[1], u), lp3(C.q[3], C.q[2], u), w); }
    function cut(poly, a, b) { var I = [], O = [], n = poly.length, i, ex = b[0] - a[0], ey = b[1] - a[1], D = poly.map(function (p) { var q = ex * (p[1] - a[1]) - ey * (p[0] - a[0]); return Math.abs(q) < 1e-9 ? 0 : q; });
      for (i = 0; i < n; i++) { var p = poly[i], q = poly[(i + 1) % n], s = D[i], t = D[(i + 1) % n]; if (s >= 0) I.push(p); if (s <= 0) O.push(p); if (s * t < 0) { var u = s / (s - t), m = [lp(p[0], q[0], u), lp(p[1], q[1], u)]; I.push(m); O.push(m); } }
      function ok(P) { if (P.length < 3) return null; var A = 0; for (var i = 0; i < P.length; i++) { var j = (i + 1) % P.length; A += P[i][0] * P[j][1] - P[j][0] * P[i][1]; } return Math.abs(A) < 2e-9 ? null : P; } return [ok(I), ok(O)]; }
    // 볼록한 모양 하나를 오려 낸다. on: 어떤 종류 위에서만(없으면 전부)
    function shape(kind, pts, on) {
      var A = 0, i, n = pts.length, bx = [9, 9, -9, -9], out = [], K = kinds[kind]; for (i = 0; i < n; i++) { var a = pts[i], b = pts[(i + 1) % n]; A += a[0] * b[1] - b[0] * a[1]; bx = [Math.min(bx[0], a[0]), Math.min(bx[1], a[1]), Math.max(bx[2], a[0]), Math.max(bx[3], a[1])]; } if (A < 0) pts = pts.slice().reverse();
      pcs.forEach(function (pc) {
        var p = pc.p, C = pc.c; if (C.o1 <= bx[0] || C.o0 >= bx[2] || C.v1 <= bx[1] || C.v0 >= bx[3] || on && on.indexOf(pc.k) < 0) { out.push(pc); return; }
        var cur = p, rest = []; for (var i = 0; i < n && cur; i++) { var r = cut(cur, pts[i], pts[(i + 1) % n]); if (r[1]) rest.push(r[1]); cur = r[0]; }
        if (!cur) { out.push(pc); return; } rest.forEach(function (q) { out.push({ p: q, k: pc.k, c: C, t: pc.t }); });
        if (K && K.lip) for (i = 0; i < cur.length; i++) { var u = cur[i], w = cur[(i + 1) % cur.length]; for (var j = 0; j < n; j++) { var e = pts[j], f = pts[(j + 1) % n], L = Math.hypot(f[0] - e[0], f[1] - e[1]) || 1, da = Math.abs((f[0] - e[0]) * (u[1] - e[1]) - (f[1] - e[1]) * (u[0] - e[0])) / L, db = Math.abs((f[0] - e[0]) * (w[1] - e[1]) - (f[1] - e[1]) * (w[0] - e[0])) / L; if (da < 1e-6 && db < 1e-6) { lip(C, u, w, K, kinds[pc.k], cur); break; } } }
        if (!K) { out.push({ p: cur, k: pc.k, c: C, t: 1 }); return; } if (K.hole) return; out.push({ p: cur, k: kind, c: C, t: pc.t });
      }); pcs = out;
    }
    function nAt(C, q) { return N(clamp(q[0], 0, 3), q[1], C.lo, C.hi); }
    function lip(C, u, w, K, K0, poly) { var nu = nAt(C, u), nw = nAt(C, w), a = add(at(C, u), nu, K0.off || 0), b = add(at(C, w), nw, K0.off || 0), c, e, cen = [0, 0, 0]; poly.forEach(function (q) { cen = add(cen, at(C, q), 1 / poly.length); });
      if (K.deep) { c = [b[0] - K.deep, b[1], b[2]]; e = [a[0] - K.deep, a[1], a[2]]; } else { c = add(at(C, w), nw, K.off); e = add(at(C, u), nu, K.off); } var m = lp3(a, b, .5), up = K.off > (K0.off || 0); var o = up ? sub(m, cen) : sub(cen, m); B.sf = K.lipS || 0; B.quad(a, b, c, e, K.lip, o); B.sf = 0; }

    // 모양 도우미
    function inset(pts, k) { var n = pts.length, A = 0, i, L = [], R = []; for (i = 0; i < n; i++) { var a = pts[i], b = pts[(i + 1) % n]; A += a[0] * b[1] - b[0] * a[1]; } var s = A > 0 ? 1 : -1, ks = typeof k === 'number' ? pts.map(function () { return k; }) : k;
      for (i = 0; i < n; i++) { a = pts[i]; b = pts[(i + 1) % n]; var l = Math.hypot(b[0] - a[0], b[1] - a[1]), nx = -(b[1] - a[1]) / l * s, ny = (b[0] - a[0]) / l * s; L.push([a[0] + nx * ks[i], a[1] + ny * ks[i], b[0] - a[0], b[1] - a[1]]); }
      for (i = 0; i < n; i++) { var p = L[(i + n - 1) % n], q = L[i], dt = p[2] * q[3] - p[3] * q[2], t = ((q[0] - p[0]) * q[3] - (q[1] - p[1]) * q[2]) / dt; R.push([p[0] + p[2] * t, p[1] + p[3] * t]); } return R; }
    function round(pts, r, n0) { var out = [], m = pts.length, n; for (var i = 0; i < m; i++) { var p = pts[i], a = pts[(i + m - 1) % m], b = pts[(i + 1) % m], k = typeof r === 'number' ? r : r[i], la = Math.hypot(a[0] - p[0], a[1] - p[1]), lb = Math.hypot(b[0] - p[0], b[1] - p[1]); k = Math.min(k, la * .49, lb * .49); n = n0 || (d === 2 ? k < .012 ? 1 : k < .035 ? 2 : 3 : d ? k > .06 ? 2 : 1 : 0); if (!k || n < 1) { out.push(p); continue; }
      var A = [lp(p[0], a[0], k / la), lp(p[1], a[1], k / la)], Bq = [lp(p[0], b[0], k / lb), lp(p[1], b[1], k / lb)]; for (var j = 0; j <= n; j++) { var t = j / n, u = 1 - t; var w = .72, D = u * u + 2 * u * t * w + t * t; out.push([(A[0] * u * u + 2 * u * t * w * p[0] + Bq[0] * t * t) / D, (A[1] * u * u + 2 * u * t * w * p[1] + Bq[1] * t * t) / D]); } } return out; }
    function map(view, pts, v0, v1) { return pts.map(function (p) { return p.length > 2 ? inv(p[0], p[1], p[2], v0, v1) : inv(view, p[0], p[1], v0, v1); }); }
    // 바로 겉면 좌표에서 볼록이 아닐 수 있는 모양은 부채꼴로 나누어 넣는다
    function convex(p) { var n = p.length, s = 0; for (var i = 0; i < n; i++) { var a = p[i], b = p[(i + 1) % n], c = p[(i + 2) % n], x = (b[0] - a[0]) * (c[1] - b[1]) - (b[1] - a[1]) * (c[0] - b[0]); if (Math.abs(x) < 1e-7) continue; if (s && s * x < 0) return false; s = x; } return true; }
    function hull(p) { p = p.slice().sort(function (a, b) { return a[0] - b[0] || a[1] - b[1]; }); function h(L) { var r = []; L.forEach(function (q) { while (r.length > 1 && (r[r.length - 1][0] - r[r.length - 2][0]) * (q[1] - r[r.length - 2][1]) - (r[r.length - 1][1] - r[r.length - 2][1]) * (q[0] - r[r.length - 2][0]) <= 1e-9) r.pop(); r.push(q); }); r.pop(); return r; } return h(p).concat(h(p.slice().reverse())); }
    function put(kind, view, pts, on, v0, v1) { var q = map(view, pts, v0, v1); if (!convex(q)) q = hull(q); shape(kind, q, on); }
    function raw(kind, pts, on) { shape(kind, pts, on); }
    // 가는 줄(문틈 등): 겉면 위의 꺾은선을 폭 w(m) 로
    function seam(kind, view, pts, w, on, v0, v1) { for (var i = 0; i < pts.length - 1; i++) { var a = pts[i], b = pts[i + 1], l = Math.hypot(b[0] - a[0], b[1] - a[1]), nx = -(b[1] - a[1]) / l * w / 2, ny = (b[0] - a[0]) / l * w / 2, ex = (b[0] - a[0]) / l * w * .2, ey = (b[1] - a[1]) / l * w * .2; put(kind, view, [[a[0] - ex + nx, a[1] - ey + ny], [b[0] + ex + nx, b[1] + ey + ny], [b[0] + ex - nx, b[1] + ey - ny], [a[0] - ex - nx, a[1] - ey - ny]], on || ['body'], v0, v1); } }
    function surfAt(view, a, b, off, v0, v1) { var q = inv(view, a, b, v0, v1), o = clamp(q[0], 0, 3), n = N(o, q[1]); return { p: add(P(o, q[1]), n, off || 0), n: n, o: o, v: q[1] }; }

    var c = { S: S, d: d, far: !!opt.far, tiny: !!opt.tiny, still: !!opt.still, player: !!opt.player, col: col, solid: solid, B: B, G: G, LM: LM, P: P, N: N, inv: inv, kinds: kinds, put: put, raw: raw, seam: seam, round: round, inset: inset, at: surfAt, rgb: rgb, lp: lp, cub: cub, belt: belt, sill: sill, rail: rail, Rg: Rg, PAINT: PAINT, GLASS: GLASS, add: add, sub: sub, nrm: nrm, cross: cross, after: [],
      kind: function (k, o) { kinds[k] = o; } };
    // 바퀴 구멍
    kinds.arch = { hole: 1, lip: 0x0c0c0e, deep: d ? .30 : .2 }; kinds.archE = { c: rgb(col).map(function (x) { return x * .84; }), s: PAINT };
    S.build(c);
    var nA = opt.tiny ? 2 : opt.far ? 4 : opt.still ? 4 : [6, 9, 14][d]; axs.forEach(function (a) { function circ(R) { var p = [], i; for (i = 0; i <= nA; i++) { var t = PI * i / nA; p.push(inv('s', a - R * Math.cos(t), S.wr + R * Math.sin(t) * (S.aK || 1), 0, 1)); } p.unshift([p[0][0], -.05]); p.push([p[p.length - 1][0], -.05]); return convex(p) ? p : hull(p); } if (opt.far || opt.still) { kinds.arch = { c: 0x0c0c0e, s: 0 }; } else if (d > 1) shape('archE', circ(S.aR + .016), ['body']); shape('arch', circ(S.aR)); });

    // 여닫는 문: 문선대로 미리 잘라 두어(재질은 그대로) 떼어 냈을 때 가장자리가 곧다
    if (S.door && opt.player && d) for (i = 0; i < S.door.R.length - 1; i++) { var Ra = S.door.R[i], Rb = S.door.R[i + 1], z0 = S.door.z; put(null, 's', [[z0, Ra[1]], [Ra[0], Ra[1]], [Rb[0], Rb[1]], [z0, Rb[1]]], null, 0, 3); }

    // 같은 칸·같은 종류의 조각을 볼록하게 유지되는 만큼 도로 합친다(삼각형을 아낀다)
    function same(a, b) { return Math.abs(a[0] - b[0]) < 1e-8 && Math.abs(a[1] - b[1]) < 1e-8; }
    function tidy(p) { var i, n; for (i = 0; i < p.length && p.length > 3; i++) { n = p.length; var a = p[(i + n - 1) % n], b = p[i], c = p[(i + 1) % n], l = Math.hypot(c[0] - a[0], c[1] - a[1]) || 1; if (Math.abs((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])) / l < 1e-7) { p.splice(i, 1); i--; } } return p; }
    function ccw(p) { for (var i = 0, n = p.length; i < n; i++) { var a = p[i], b = p[(i + 1) % n], c = p[(i + 2) % n]; if ((b[0] - a[0]) * (c[1] - b[1]) - (b[1] - a[1]) * (c[0] - b[0]) < -1e-8) return false; } return true; }
    function join(a, b) { var n = a.length, m = b.length; for (var i = 0; i < n; i++) for (var j = 0; j < m; j++) if (same(a[i], b[(j + 1) % m]) && same(a[(i + 1) % n], b[j])) { var r = [], k; for (k = 1; k <= n; k++) r.push(a[(i + k) % n]); for (k = 2; k < m; k++) r.push(b[(j + k) % m]); r = tidy(r.slice()); return ccw(r) ? r : null; } return null; }
    (function () { var by = new Map(), out = []; pcs.forEach(function (p) { tidy(p.p); if (p.p.length < 3) return; if (!by.has(p.c)) by.set(p.c, {}); var g = by.get(p.c); var gk = p.k + (p.t ? '|t' : ''); (g[gk] = g[gk] || []).push(p); });
      by.forEach(function (g) { for (var k in g) { var L = g[k], i, j, ch = true; while (ch) { ch = false; for (i = 0; i < L.length && !ch; i++) for (j = i + 1; j < L.length; j++) { var u = join(L[i].p, L[j].p); if (u) { L[i].p = u; L.splice(j, 1); ch = true; break; } } } out.push.apply(out, L); } }); pcs = out; })();
    // 휜 칸에서는 이웃 조각의 꼭짓점이 내 변 가운데에 오면 틈이 벌어진다. 1.5mm 넘게 어긋나는 곳에만 같은 점을 넣어 막는다
    (function () { var by = new Map(); pcs.forEach(function (p) { if (!by.has(p.c)) by.set(p.c, []); by.get(p.c).push(p); }); by.forEach(function (L, C) { var A = add(sub(C.q[0], C.q[1]), sub(C.q[2], C.q[3]), 1); if (dot(A, A) < 1e-4) return; var all = []; L.forEach(function (p) { p.p.forEach(function (q) { all.push(q); }); });
      L.forEach(function (p) { var R = [], n = p.p.length; for (var i = 0; i < n; i++) { var a = p.p[i], b = p.p[(i + 1) % n], dx = b[0] - a[0], dy = b[1] - a[1], l2 = dx * dx + dy * dy, l = Math.sqrt(l2), H = []; R.push(a); if (l < .02) continue; var pa = at(C, a), pb = at(C, b); all.forEach(function (q) { var ex = q[0] - a[0], ey = q[1] - a[1], t = (ex * dx + ey * dy) / l2; if (t < .02 || t > .98 || Math.abs(ex * dy - ey * dx) / l > 2e-6) return; var g = sub(at(C, q), lp3(pa, pb, t)); if (dot(g, g) > 2.2e-6) H.push([t, q]); });
        H.sort(function (x, y) { return x[0] - y[0]; }); H.forEach(function (h, k) { if (!k || h[0] - H[k - 1][0] > .004) R.push(h[1]); }); } p.p = R; }); }); })();
    // 조각 → 삼각형
    function tone(p, n) { var k = 1; if (p[1] < .42) k *= .80 + .20 * sst(.16, .42, p[1]); return k; }
    if (window.__CSD) { var ct = { pre: B.p.length / 9 }; pcs.forEach(function (q) { ct[q.k] = (ct[q.k] || 0) + (q.p.length - 2) * 2; }); c.after.push(function () { ct.end = B.p.length / 9; console.log('CSD ' + JSON.stringify(ct)); }); c.after.unshift(function () { ct.skin = B.p.length / 9; }); }
    pcs.forEach(function (pc) { var K = kinds[pc.k], m = K.m === 'G' ? G : K.m === 'L' ? LM : B, n = pc.p.length, V = [], Q = [], C = [], base = typeof K.c === 'number' ? rgb(K.c) : K.c;
      for (var i = 0; i < n; i++) { var q = pc.p[i], nn = nAt(pc.c, q), p = add(at(pc.c, q), nn, K.off || 0); V.push(p); Q.push(nn); var b = typeof base === 'function' ? base(p, nn, q) : base, k = K.m === 'L' || pc.k !== 'body' && pc.k !== 'archE' ? 1 : tone(p, nn); C.push([b[0] * k, b[1] * k, b[2] * k]); }
      if (d >= 0 && n > 2) { var V2 = V.map(function (p, i) { var a = nrm(sub(p, V[(i + n - 1) % n])), b = nrm(sub(V[(i + 1) % n], p)); if (!a || !b) return p; var na = cross(Q[i], a), nb = cross(Q[i], b), u = nrm(add(na, nb, 1)); return u ? add(p, u, .0008 / Math.max(.5, dot(u, na))) : p; }); V = V2; }
      m.sf = K.s || 0; for (i = 1; i < n - 1; i++) m.tri(V[0], V[i], V[i + 1], 0, [Q[0], Q[i], Q[i + 1]], [C[0], C[i], C[i + 1]]); m.sf = 0; });
    // 바닥판·바퀴집 안벽
    var zf = Rg(0)[1] + .25, zr = Rg(0)[2] - .2, xw = H2 - .06; B.quad([0, sill(0) + .02, zf], [xw, sill(0) + .02, zf], [xw, sill(0) + .02, zr], [0, sill(0) + .02, zr], 0x0b0b0d, [0, -1, 0]);
    if (!opt.far && !opt.still) axs.forEach(function (a) { var x = H2 - .29, R = S.aR + .02; B.quad([x, .20, a - R], [x, .20, a + R], [x, S.wr + R, a + R], [x, S.wr + R, a - R], 0x0a0a0c, [1, 0, 0]); });
    c.after.forEach(function (f) { f(); });
    return { B: B, G: solid ? null : G, LM: LM, at: surfAt, plates: c.plates || [], doors: c.doors || null };
  };
  JRD.CarSkin.M = M; JRD.CarSkin.rgb = rgb; JRD.CarSkin.sub = sub; JRD.CarSkin.add = add; JRD.CarSkin.nrm = nrm; JRD.CarSkin.cross = cross;
})();
