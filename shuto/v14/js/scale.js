// scale.js (D5) — 로딩 때 한 번: ① 건물 세로를 줄인다(층 약 3.9 → 2.9 m) ② 같은 평면에 겹친 벽 정리(깊이 다툼) ③ 벽이 안 받치는 지붕·설비 빼기 ④ 돌출·옥상 간판 덧붙이기.
// city.js prep 가 hookGeo(고가 자리 빼기) 바로 뒤에 apply 를 부른다. 고가·길·나무·신호는 그대로.
(function () {
  'use strict';
  var S = JRD.SCALE = { k: .75, T: 55, k2: .45, G: 4.3 };
  S.F = function (h) { if (h <= S.G) return h; h = S.G + (h - S.G) * S.k; return h > S.T ? S.T + (h - S.T) * S.k2 : h; };
  function gy(x, z) { return JRD.track.groundY(x, z); }
  var tlc = new Map();
  function TL(x, z) { var k = Math.round(x * 2) * 65536 + Math.round(z * 2), v = tlc.get(k); if (!v) { v = JRD.SHUTO.toTL(x, z); tlc.set(k, v); } return v; }
  function isB(l) { return l < 50 || l >= 119 && l <= 126; }
  function isSign(l) { return l >= 50 && l <= 98 && l !== 80; }

  // ── 1. 세로 줄이기 ──
  function cell(x, z) { return (Math.round(x) + 4096) * 8192 + Math.round(z) + 4096; }
  function near(M, x, z) { var m = -1e9, i, j, v; for (i = -1; i <= 1; i++) for (j = -1; j <= 1; j++) { v = M.get(cell(x + i, z + j)); if (v > m) m = v; } return m; }
  function raster(M, P, I, t, val) { var e, k, n, a, b, L; for (e = 0; e < 3; e++) { a = I[t * 3 + e] * 3; b = I[t * 3 + (e + 1) % 3] * 3; L = Math.hypot(P[b] - P[a], P[b + 2] - P[a + 2]); n = Math.ceil(L / .7) || 1; for (k = 0; k <= n; k++) { var c = cell(P[a] + (P[b] - P[a]) * k / n, P[a + 2] + (P[b + 2] - P[a + 2]) * k / n); if (!(M.get(c) >= val)) M.set(c, val); } } }
  function squash(p) {
    var A = p.g.attributes, P = A.position.array, M = A.cmt, I = p.idx, nv = P.length / 3, nt = p.nt, t, j, v, kind = new Uint8Array(nv), par = new Int32Array(nv), key = new Map();
    function find(a) { while (par[a] !== a) a = par[a] = par[par[a]]; return a; }
    for (v = 0; v < nv; v++) par[v] = v;
    for (t = 0; t < nt; t++) { var l = M.getX(I[t * 3]);
      if (isB(l)) { for (j = 0; j < 3; j++) kind[I[t * 3 + j]] |= 1; }
      else if (isSign(l)) { for (j = 0; j < 3; j++) { v = I[t * 3 + j]; kind[v] |= 2; var k = Math.round(P[v * 3] * 20) + ',' + Math.round(P[v * 3 + 1] * 20) + ',' + Math.round(P[v * 3 + 2] * 20), o = key.get(k); if (o === undefined) key.set(k, v); else par[find(v)] = find(o); } par[find(I[t * 3 + 1])] = find(I[t * 3]); par[find(I[t * 3 + 2])] = find(I[t * 3]); } }
    // 간판: 판(과 세로로 쌓인 것)째로 옮긴다 — 글자가 찌그러지지 않게
    var box = new Map(); for (v = 0; v < nv; v++) if (kind[v] === 2) { var r = find(v), q = box.get(r); if (!q) box.set(r, q = [1e9, -1e9, 1e9, -1e9, 1e9, -1e9, r]); for (j = 0; j < 3; j++) { q[j * 2] = Math.min(q[j * 2], P[v * 3 + j]); q[j * 2 + 1] = Math.max(q[j * 2 + 1], P[v * 3 + j]); } }
    var L = Array.from(box.values()).sort(function (a, b) { return a[0] - b[0]; }), G = []; L.forEach(function (q) { var m = [q]; for (var i = G.length - 1; i >= 0; i--) { var g = G[i]; if (q[0] < g.b[1] + .3 && q[1] > g.b[0] - .3 && q[4] < g.b[5] + .3 && q[5] > g.b[4] - .3 && q[2] < g.b[3] + .9 && q[3] > g.b[2] - .9) { m = m.concat(g.m); G.splice(i, 1); q = [Math.min(q[0], g.b[0]), Math.max(q[1], g.b[1]), Math.min(q[2], g.b[2]), Math.max(q[3], g.b[3]), Math.min(q[4], g.b[4]), Math.max(q[5], g.b[5])]; } } G.push({ b: q, m: m.filter(function (x) { return x.length > 6; }) }); });
    var sh = new Map(); G.forEach(function (g) { var x = (g.b[0] + g.b[1]) / 2, z = (g.b[4] + g.b[5]) / 2, yg = gy(x, z), c = (g.b[2] + g.b[3]) / 2 - yg, d = g.b[3] - yg < 4.5 ? 0 : S.F(c) - c; g.m.forEach(function (q) { sh.set(q[6], d); }); });
    var hi = new Uint8Array(nv); for (t = 0; t < nt; t++) { var m = 0; for (j = 0; j < 3; j++) { v = I[t * 3 + j]; m = Math.max(m, P[v * 3 + 1] - gy(P[v * 3], P[v * 3 + 2])); } if (m > 8) for (j = 0; j < 3; j++) hi[I[t * 3 + j]] = 1; }
    var n = 0; for (v = 0; v < nv; v++) { var x = P[v * 3], yy = P[v * 3 + 1], z = P[v * 3 + 2], g0 = gy(x, z), h = yy - g0, bld = kind[v] & 1;
      if (h <= .3) continue; if (!bld && kind[v] !== 2 && !hi[v]) continue;   /* 낮은 거리 시설(8 m 아래 면)만 그대로 — 벽에 붙은 띠·장식은 벽과 같이 줄인다 */
      var tl = TL(x, z); if (tl.inside && Math.abs(tl.l) < 10.8 && h < tl.y - g0 + 9) continue;
      P[v * 3 + 1] = !bld && kind[v] === 2 ? yy + (sh.get(find(v)) || 0) : g0 + S.F(h); n++; }
    A.position.needsUpdate = true; return n;
  }

  // ── 1-2. G7: 건물마다 높이를 자른다(고가 70 m 안 노면 +22 m, 밖 +38 m 이하). 넘는 꼭짓점만 끌어내려 위층이 잘리고 지붕이 그 높이에 얹힌다. 벽 색은 흰·회·베이지 위주 ──
  var PAL = [[.87,.86,.83],[.87,.86,.83],[.87,.86,.83],[.87,.86,.83],[.87,.86,.83],[.87,.86,.83],[.87,.86,.83],[.77,.765,.74],[.77,.765,.74],[.77,.765,.74],[.77,.765,.74],[.77,.765,.74],[.85,.80,.69],[.85,.80,.69],[.85,.80,.69],[.87,.81,.66],[.87,.81,.66],[.60,.52,.44],[.60,.52,.44],[.62,.52,.46]];
  var capCells = new Map();
  function deckNear(x, z) { var q = TL(x, z), f = JRD.SHUTO.frame(q.t, {}); return { y: f.y, d: Math.hypot(x - f.x, z - f.z) }; }
  function capH(p) {
    var A = p.g.attributes, P = A.position.array, M = A.cmt, I = p.idx, nv = P.length / 3, nt = p.nt, t, j, v, par = new Int32Array(nv), isb = new Uint8Array(nv), key = new Map();
    var UV = A.cuv.data.array, CC = A.ccol.data.array, dy = new Float32Array(nv * 2);
    function find(a) { while (par[a] !== a) a = par[a] = par[par[a]]; return a; }
    for (v = 0; v < nv; v++) par[v] = v;
    for (t = 0; t < nt; t++) { if (p.cut[t] || !isB(M.getX(I[t * 3]))) continue;
      var a = I[t * 3], b = I[t * 3 + 1], c = I[t * 3 + 2];
      for (j = 0; j < 3; j++) { v = I[t * 3 + j]; isb[v] = 1; var k = (Math.round(P[v * 3] * 4) + 8000) * 1e5 + Math.round(P[v * 3 + 2] * 4) + 8000, o = key.get(k); if (o === undefined) key.set(k, v); else par[find(v)] = find(o); }
      par[find(b)] = find(a); par[find(c)] = find(a);
      // 벽 면의 uv 가 높이에 따라 변하는 비율(자른 뒤에도 창이 눌리지 않게)
      var ex = P[b*3]-P[a*3], ez = P[b*3+2]-P[a*3+2], fx = P[c*3]-P[a*3], fz = P[c*3+2]-P[a*3+2], ey = P[b*3+1]-P[a*3+1], fy = P[c*3+1]-P[a*3+1], L = Math.hypot(ex, ez), es, fs, tx, tz;
      if (L > .05) { tx = ex / L; tz = ez / L; } else { L = Math.hypot(fx, fz); if (L < .05) continue; tx = fx / L; tz = fz / L; }
      es = ex * tx + ez * tz; fs = fx * tx + fz * tz; var det = es * fy - fs * ey; if (Math.abs(det) < .05) continue;
      for (var u = 0; u < 2; u++) { var d1 = UV[b*6+u] - UV[a*6+u], d2 = UV[c*6+u] - UV[a*6+u], g = (es * d2 - fs * d1) / det; dy[a*2+u] = dy[b*2+u] = dy[c*2+u] = g; }
    }
    var box = new Map(); for (v = 0; v < nv; v++) if (isb[v]) { var r = find(v), q = box.get(r); if (!q) box.set(r, q = [1e9,-1e9,1e9,-1e9,-1e9]); q[0] = Math.min(q[0], P[v*3]); q[1] = Math.max(q[1], P[v*3]); q[2] = Math.min(q[2], P[v*3+2]); q[3] = Math.max(q[3], P[v*3+2]); q[4] = Math.max(q[4], P[v*3+1]); }
    var cut = 0, tall = 0; box.forEach(function (q, r) {
      var x = (q[0] + q[1]) / 2, z = (q[2] + q[3]) / 2, D = deckNear(x, z), h = Math.abs(Math.sin(x * 12.9898 + z * 78.233) * 43758.5453) % 1, h2 = Math.abs(Math.sin(x * 39.34 + z * 11.135) * 24634.63) % 1;
      var c = D.y + (D.d < 45 ? 5 + 13 * h : D.d < 75 ? 9 + 13 * h : 22 + 15 * h);
      if (D.d > 220 && q[1] - q[0] < 50 && q[3] - q[2] < 50 && q[1] - q[0] > 14 && q[3] - q[2] > 14 && q[4] > D.y + 45 && h2 < .25 && tall < 4) { tall++; c = 1e9; }
      q[5] = c; q[6] = PAL[h2 * PAL.length | 0];
      // K8: 고가 60 m 안에서 노면 -2 m 위로 솟는 옛 건물, 그 밖(260 m 안)에서 높이를 잘라야 했던 건물은 통째로 뺀다(층 벌어짐·구멍 방지)
      var md = D.d, mt = q[4] > D.y - 2 ? 1 : 0;
      if (mt) [[q[0], q[2]], [q[0], q[3]], [q[1], q[2]], [q[1], q[3]]].forEach(function (e) { var E = deckNear(e[0], e[1]); if (E.d < md) md = E.d; });
      q[7] = mt && (md < 100 || D.d < 450 && q[4] > c); if (q[7]) cut++; });
    // K8-2: 260→450 m 안 노면 위로 뜨는 설비·판·간판 잔여물(벽이 아닌 면)은 모두 뺀다
    for (t = 0; t < nt; t++) { if (p.cut[t] || isB(M.getX(I[t * 3]))) continue; var yy8 = Math.max(P[I[t*3]*3+1], P[I[t*3+1]*3+1], P[I[t*3+2]*3+1]); var E8 = deckNear(p.cx[t], p.cz[t]); if (E8.d > 450 || yy8 < E8.y + 2) continue; p.cut[t] = 1; var w9 = t >> 3, m9 = ~(1 << (t & 7)); p.setHigh[w9] &= m9; p.setMid[w9] &= m9; p.setLow[w9] &= m9; }
    for (t = 0; t < nt; t++) { if (p.cut[t] || !isB(M.getX(I[t * 3])) || !box.get(find(I[t * 3]))[7]) continue; p.cut[t] = 1; var w8 = t >> 3, m8 = ~(1 << (t & 7)); p.setHigh[w8] &= m8; p.setMid[w8] &= m8; p.setLow[w8] &= m8; }
    function put(v, c) { var y = P[v*3+1]; if (y <= c) return; var ny = c + (y - c) * .012; for (var u = 0; u < 2; u++) UV[v*6+u] = Math.max(-32000, Math.min(32000, Math.round(UV[v*6+u] + dy[v*2+u] * (ny - y)))); P[v*3+1] = ny; }
    capCells.clear();
    for (v = 0; v < nv; v++) if (isb[v]) { var qq = box.get(find(v)), ck = cell(P[v*3], P[v*3+2]); if (qq[7]) continue; if (!(capCells.get(ck) >= qq[5])) capCells.set(ck, qq[5]); put(v, qq[5]); if (M.getX(v) < 32) for (j = 0; j < 3; j++) CC[v*12+4+j] = Math.round(qq[6][j] * 200); }
    for (t = 0; t < nt; t++) { var l = M.getX(I[t * 3]); if (isB(l) || isSign(l)) continue; for (j = 0; j < 3; j++) { v = I[t*3+j]; if (isb[v] || P[v*3+1] - gy(P[v*3], P[v*3+2]) < 9) continue; var cm = near(capCells, P[v*3], P[v*3+2]); if (cm > -1e8) put(v, cm); } }
    A.position.needsUpdate = true; return [box.size, cut, tall];
  }
  // 벽이 아닌 높은 면(안테나·난간·설비·뼈대)은 고가 110 m 안에서 뺀다 — 자른 건물 위에 떠 남지 않게. 납작한 지붕은 잘린 높이에 얹힌 것만 둔다
  function floaters(p) { var P = p.g.attributes.position.array, M = p.g.attributes.cmt, I = p.idx, t, j, n = 0; for (t = 0; t < p.nt; t++) { if (p.cut[t]) continue; var l = M.getX(I[t*3]), bb = isB(l); var lo = 1e9, hiY = -1e9, ymin = 1e9, v; for (j = 0; j < 3; j++) { v = I[t*3+j]; var h = P[v*3+1] - gy(P[v*3], P[v*3+2]); lo = Math.min(lo, h); hiY = Math.max(hiY, P[v*3+1]); ymin = Math.min(ymin, P[v*3+1]); } if (bb && hiY - Math.min(P[I[t*3]*3+1], P[I[t*3+1]*3+1], P[I[t*3+2]*3+1]) >= 0) { var A0 = I[t*3]*3, B0 = I[t*3+1]*3, C0 = I[t*3+2]*3, e1 = Math.hypot(P[B0]-P[A0], P[B0+1]-P[A0+1], P[B0+2]-P[A0+2]), e2 = Math.hypot(P[C0]-P[A0], P[C0+1]-P[A0+1], P[C0+2]-P[A0+2]), e3 = Math.hypot(P[C0]-P[B0], P[C0+1]-P[B0+1], P[C0+2]-P[B0+2]), Lm = Math.max(e1, e2, e3); if (Lm > 2) { var ux = P[B0]-P[A0], uy = P[B0+1]-P[A0+1], uz = P[B0+2]-P[A0+2], vx = P[C0]-P[A0], vy = P[C0+1]-P[A0+1], vz = P[C0+2]-P[A0+2], wd = Math.hypot(uy*vz-uz*vy, uz*vx-ux*vz, ux*vy-uy*vx) / Lm; if (wd < (l < 32 ? .8 : 1.3)) { var Dt = deckNear(p.cx[t], p.cz[t]); if (Dt.d < 150 && hiY > Dt.y + 2) { p.cut[t] = 1; var w2 = t >> 3, m2 = ~(1 << (t & 7)); p.setHigh[w2] &= m2; p.setMid[w2] &= m2; p.setLow[w2] &= m2; n++; continue; } } } }
      if (lo < 9) continue; var x = p.cx[t], z = p.cz[t], D = deckNear(x, z); if (D.d > 110) continue;
      var a = I[t*3]*3, b = I[t*3+1]*3, c = I[t*3+2]*3, nx = (P[b+1]-P[a+1])*(P[c+2]-P[a+2])-(P[b+2]-P[a+2])*(P[c+1]-P[a+1]), ny = (P[b+2]-P[a+2])*(P[c]-P[a])-(P[b]-P[a])*(P[c+2]-P[a+2]), nz = (P[b]-P[a])*(P[c+1]-P[a+1])-(P[b+1]-P[a+1])*(P[c]-P[a]), len = Math.hypot(nx, ny, nz) || 1;
      var cm = near(capCells, x, z); if (bb) { continue; var L = Math.max(Math.hypot(P[b]-P[a], P[b+1]-P[a+1], P[b+2]-P[a+2]), Math.hypot(P[c]-P[a], P[c+1]-P[a+1], P[c+2]-P[a+2]), Math.hypot(P[c]-P[b], P[c+1]-P[b+1], P[c+2]-P[b+2])); if (L < 2.5 || len / L > .14 || (cm > -1e8 && ymin > cm - .6 && ymin < cm + 1.5)) continue; } else if (Math.abs(ny) > .8 * len && len > 1 && cm > -1e8 && ymin < cm + 1.5) continue;
      p.cut[t] = 1; var w = t >> 3, m = ~(1 << (t & 7)); p.setHigh[w] &= m; p.setMid[w] &= m; p.setLow[w] &= m; n++; } return n; }

  // 노면 아래까지 이어지지 않는 덩어리(잘리고 남은 판·살·설비)는 뺀다. 잘린 높이의 납작한 지붕만 남긴다
  function loose(p) { var P = p.g.attributes.position.array, I = p.idx, nv = P.length / 3, par = new Int32Array(nv), key = new Map(), t, j, v, n = 0; function find(a) { while (par[a] !== a) a = par[a] = par[par[a]]; return a; }
    for (v = 0; v < nv; v++) par[v] = v;
    for (t = 0; t < p.nt; t++) { if (p.cut[t]) continue; for (j = 0; j < 3; j++) { v = I[t*3+j]; var k = ((Math.round(P[v*3] * 5) + 8000) * 16000 + Math.round(P[v*3+2] * 5) + 8000) * 2000 + Math.round(P[v*3+1] * 5), o = key.get(k); if (o === undefined) key.set(k, v); else par[find(v)] = find(o); } par[find(I[t*3+1])] = find(I[t*3]); par[find(I[t*3+2])] = find(I[t*3]); }
    var low = new Map(); for (t = 0; t < p.nt; t++) { if (p.cut[t]) continue; var r = find(I[t*3]), m = low.get(r); for (j = 0; j < 3; j++) { v = I[t*3+j]; var y = P[v*3+1]; if (m === undefined || y < m) m = y; } low.set(r, m); }
    var dk = new Map(); for (t = 0; t < p.nt; t++) { if (p.cut[t]) continue; var rr = find(I[t*3]), q = dk.get(rr); if (!q) dk.set(rr, q = deckNear(p.cx[t], p.cz[t])); if (q.d > 170 || low.get(rr) < q.y - .5) continue;
      var a = I[t*3]*3, b = I[t*3+1]*3, c = I[t*3+2]*3, ux = P[b]-P[a], uy = P[b+1]-P[a+1], uz = P[b+2]-P[a+2], vx = P[c]-P[a], vy = P[c+1]-P[a+1], vz = P[c+2]-P[a+2], ny = uz*vx-ux*vz, len = Math.hypot(uy*vz-uz*vy, ny, ux*vy-uy*vx), cm = near(capCells, p.cx[t], p.cz[t]);
      if (Math.abs(ny) > .8 * len && len > 8 && cm > -1e8 && Math.abs(P[a+1] - cm) < 1.5) continue;
      p.cut[t] = 1; var w = t >> 3, mk = ~(1 << (t & 7)); p.setHigh[w] &= mk; p.setMid[w] &= mk; p.setLow[w] &= mk; n++; } return n; }
  function high2(p) { var P = p.g.attributes.position.array, I = p.idx, t, n = 0; for (t = 0; t < p.nt; t++) { if (p.cut && p.cut[t]) continue; var x = p.cx[t], z = p.cz[t], y = Math.max(P[I[t*3]*3+1], P[I[t*3+1]*3+1], P[I[t*3+2]*3+1]); if (y - gy(x, z) < 9) continue; var D = deckNear(x, z); if (D.d > 170 || y < D.y + 3) continue; if (!p.cut) p.cut = new Uint8Array(p.nt); p.cut[t] = 1; var w = t >> 3, m = ~(1 << (t & 7)); p.setHigh[w] &= m; p.setMid[w] &= m; p.setLow[w] &= m; n++; } return n; }
  // 고가에서 가까운(75 m) 구운 간판·전광판 면은 뺀다(간판은 nippon.js 의 옥상 광고판·모서리 간판만)
  function unsign(p) { var M = p.g.attributes.cmt, I = p.idx, t, n = 0; for (t = 0; t < p.nt; t++) { if (p.cut[t] || !isSign(M.getX(I[t*3]))) continue; var x = p.cx[t], z = p.cz[t]; var D = deckNear(x, z); if (D.d > 75 && !(D.d < 140 && p.g.attributes.position.array[I[t*3]*3+1] > D.y + 9)) continue; p.cut[t] = 1; var w = t >> 3, m = ~(1 << (t & 7)); p.setHigh[w] &= m; p.setMid[w] &= m; p.setLow[w] &= m; n++; } return n; }

  // ── 2. 같은 평면에 겹친 벽: 면 하나가 통째로 덮은 면은 빼고, 일부만 겹친 면(주로 콘크리트 띠)은 겹친 벽보다 4 cm 뒤로 ──
  function clip(o, a, b) { var r = [], i, p, q, sp, sq, f, n = o.length; for (i = 0; i < n; i++) { p = o[i]; q = o[(i + 1) % n]; sp = (b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]); sq = (b[0] - a[0]) * (q[1] - a[1]) - (b[1] - a[1]) * (q[0] - a[0]); if (sp >= 0) r.push(p); if (sp * sq < 0) { f = sp / (sp - sq); r.push([p[0] + (q[0] - p[0]) * f, p[1] + (q[1] - p[1]) * f]); } } return r; }
  function area(o) { var s = 0, i, n = o.length; for (i = 0; i < n; i++) { var a = o[i], b = o[(i + 1) % n]; s += a[0] * b[1] - b[0] * a[1]; } return s / 2; }
  function dedupe(p) {
    var P = p.g.attributes.position.array, M = p.g.attributes.cmt, I = p.idx, nt = p.nt, t, j, F = [], drop = 0, move = new Map();
    // 미리 계산한 결과(js/scale_pre.js, tools/prebake6.py)가 맞으면 그대로 쓴다 — 로딩 때 겹친 면 찾기를 건너뛴다
    var R = JRD.SCALE_PRE, sets = [p.setHigh, p.setMid, p.setLow], w, k;
    var un = function (s) { var a = atob(s), u = new Uint8Array(a.length), i; for (i = 0; i < a.length; i++) u[i] = a.charCodeAt(i); return u; };
    if (R && R.nt === nt) {
      R.clr.forEach(function (c, q) { var m = un(c); for (w = 0; w < m.length; w++) sets[q][w] &= ~m[w]; });
      var mm = un(R.mm), pu = un(R.push); k = 0;
      for (t = 0; t < nt; t++) if (mm[t >> 3] >> (t & 7) & 1) { var i0 = I[t * 3] * 3, i1 = I[t * 3 + 1] * 3, i2 = I[t * 3 + 2] * 3, ex = P[i1] - P[i0], ey = P[i1 + 1] - P[i0 + 1], ez = P[i1 + 2] - P[i0 + 2], fx = P[i2] - P[i0], fy = P[i2 + 1] - P[i0 + 1], fz = P[i2 + 2] - P[i0 + 2], qx = ey * fz - ez * fy, qy = ez * fx - ex * fz, qz = ex * fy - ey * fx, ql = Math.hypot(qx, qy, qz); move.set(t, [[qx / ql, qy / ql, qz / ql], pu[k++] / 800]); }
      drop = R.drop; return shift();
    }
    var before = window.__SCALE_REC ? sets.map(function (a) { return a.slice(); }) : null;
    for (t = 0; t < nt; t++) {
      if (p.cut[t] || !((p.setHigh[t >> 3] | p.setMid[t >> 3] | p.setLow[t >> 3]) >> (t & 7) & 1)) continue;
      var a = I[t * 3] * 3, b = I[t * 3 + 1] * 3, c = I[t * 3 + 2] * 3, ux = P[b] - P[a], uy = P[b + 1] - P[a + 1], uz = P[b + 2] - P[a + 2], vx = P[c] - P[a], vy = P[c + 1] - P[a + 1], vz = P[c + 2] - P[a + 2], nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx, l = Math.hypot(nx, ny, nz); var cc = M.getX(I[t * 3]), band = cc >= 119 && cc <= 124; if (l < .02 || Math.abs(ny) > (band ? .8 : .3) * l) continue;
      nx /= l; ny /= l; nz /= l; var h = Math.hypot(nx, nz), tx = -nz / h, tz = nx / h, l0 = M.getX(I[t * 3]), Q = [a, b, c].map(function (i) { return [P[i] * tx + P[i + 2] * tz, P[i + 1]]; }); if (area(Q) < 0) Q.reverse();
      F.push({ t: t, n: [nx, ny, nz], d: nx * P[a] + ny * P[a + 1] + nz * P[a + 2], ar: l / 2, pr: l0 >= 119 && l0 <= 126 ? 1 : 0, x: [P[a], P[b], P[c]], y: [P[a + 1], P[b + 1], P[c + 1]], z: [P[a + 2], P[b + 2], P[c + 2]],
        lo: (p.setHigh[t >> 3] | p.setMid[t >> 3]) >> (t & 7) & 1, sm: p.setLow[t >> 3] >> (t & 7) & 1 });
    }
    F.sort(function (a, b) { return a.pr - b.pr || b.ar - a.ar; });
    // 띠·기둥은 벽과 0.2° 안쪽으로 비스듬히 겹친 것도 있어, 평면 값이 아니라 8 m 칸으로 이웃을 찾고 꼭짓점 거리로 잰다
    var B = new Map(), stamp = 0;
    F.forEach(function (f) {
      var x0 = Math.min.apply(0, f.x), x1 = Math.max.apply(0, f.x), z0 = Math.min.apply(0, f.z), z1 = Math.max.apply(0, f.z), y0 = Math.min.apply(0, f.y), y1 = Math.max.apply(0, f.y), cov = [0, 0], push = 0, i, k, gx, gz, keys = [];
      for (gx = Math.floor(x0 / 8); gx <= Math.floor(x1 / 8); gx++) for (gz = Math.floor(z0 / 8); gz <= Math.floor(z1 / 8); gz++) keys.push((gx + 512) * 1024 + gz + 512);
      var h = Math.hypot(f.n[0], f.n[2]), tx = -f.n[2] / h, tz = f.n[0] / h, A = [0, 1, 2].map(function (j) { return [f.x[j] * tx + f.z[j] * tz, f.y[j]]; }); if (area(A) < 0) A.reverse();
      stamp++;
      for (i = 0; i < keys.length; i++) { var L = B.get(keys[i]); if (!L) continue; for (k = 0; k < L.length; k++) { var g = L[k]; if (g.seen === stamp) continue; g.seen = stamp; if (g.n[0] * f.n[0] + g.n[1] * f.n[1] + g.n[2] * f.n[2] < (f.pr ? .8 : .998) || g.x1 < x0 - .1 || g.x0 > x1 + .1 || g.z1 < z0 - .1 || g.z0 > z1 + .1 || g.y1 < y0 + .05 || g.y0 > y1 - .05) continue;
        var far = -1e9, near_ = 1e9; for (j = 0; j < 3; j++) { var sd = g.n[0] * f.x[j] + g.n[1] * f.y[j] + g.n[2] * f.z[j] - g.d; far = Math.max(far, sd); near_ = Math.min(near_, sd); } if (near_ > .15 || far < -.15) continue;
        var C = [0, 1, 2].map(function (j) { return [g.x[j] * tx + g.z[j] * tz, g.y[j]]; }); if (area(C) < 0) C.reverse(); var o = A; for (j = 0; j < 3 && o.length; j++) o = clip(o, C[j], C[(j + 1) % 3]); var s = o.length ? area(o) : 0; if (s > .001) { if (g.lo) cov[0] = Math.max(cov[0], s); if (g.sm) cov[1] = Math.max(cov[1], s); if (far > -.04) push = Math.max(push, far + .04); } } }
      var fa = area(A), bit = 1 << (f.t & 7), w = f.t >> 3;
      if (f.lo && cov[0] > .97 * fa) { p.setHigh[w] &= ~bit; p.setMid[w] &= ~bit; f.lo = 0; drop++; }
      if (f.sm && cov[1] > .97 * fa) { p.setLow[w] &= ~bit; f.sm = 0; }
      if (!f.lo && !f.sm) return;
      if (push > 0) { push = Math.min(push, .3); move.set(f.t, [f.n, push]); }
      var px = [0, 1, 2].map(function (j) { return f.x[j] - f.n[0] * push; }), pz = [0, 1, 2].map(function (j) { return f.z[j] - f.n[2] * push; });
      var rec = { t: f.t, n: f.n, d: f.d - push, x: px, y: f.y, z: pz, x0: x0, x1: x1, z0: z0, z1: z1, y0: y0, y1: y1, lo: f.lo, sm: f.sm, seen: 0 };
      for (i = 0; i < keys.length; i++) { var L2 = B.get(keys[i]); if (!L2) B.set(keys[i], L2 = []); L2.push(rec); }
    });
    if (before) {
      var en = function (u) { var z = '', i; for (i = 0; i < u.length; i += 32768) z += String.fromCharCode.apply(null, u.subarray(i, i + 32768)); return btoa(z); };
      var mm2 = new Uint8Array(sets[0].length), pu2 = [];
      Array.from(move.keys()).sort(function (a, b) { return a - b; }).forEach(function (t) { mm2[t >> 3] |= 1 << (t & 7); pu2.push(Math.round(move.get(t)[1] * 800)); });
      S.rec = { nt: nt, drop: drop, clr: sets.map(function (a, q) { return en(a.map(function (v, i) { return before[q][i] & ~v; })); }), mm: en(mm2), push: en(new Uint8Array(pu2)) };
      var ord = Array.from(move).sort(function (a, b) { return a[0] - b[0]; }); move = new Map(ord);
    }
    return shift();
    function shift() {
    if (move.size) {   // 옮기는 면은 꼭짓점을 따로 갖는다
      var A0 = p.g.attributes, nv = P.length / 3, add = move.size * 3, pos = new Float32Array((nv + add) * 3), rb = A0.cmt.data.array, rest = new Uint8Array((nv + add) * 12), cn = new Int8Array((nv + add) * 4), v = nv;
      pos.set(P); rest.set(rb); cn.set(A0.cn.array);
      move.forEach(function (m, t) { var n = m[0], d = m[1]; for (j = 0; j < 3; j++) { var o = I[t * 3 + j]; pos[v * 3] = P[o * 3] - n[0] * d; pos[v * 3 + 1] = P[o * 3 + 1]; pos[v * 3 + 2] = P[o * 3 + 2] - n[2] * d; rest.set(rb.subarray(o * 12, o * 12 + 12), v * 12); cn.set(A0.cn.array.subarray(o * 4, o * 4 + 4), v * 4); I[t * 3 + j] = v++; }
        var o3 = I[t * 3 + 2] * 4; cn[o3] = Math.round(n[0] * 127); cn[o3 + 1] = Math.round(n[1] * 127); cn[o3 + 2] = Math.round(n[2] * 127); cn[o3 + 3] = 1; });
      var g = p.g, I16 = new THREE.InterleavedBuffer(new Int16Array(rest.buffer), 6), I8 = new THREE.InterleavedBuffer(rest, 12);
      g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('cuv', new THREE.InterleavedBufferAttribute(I16, 2, 0, false)); g.setAttribute('ccol', new THREE.InterleavedBufferAttribute(I8, 4, 4, true)); g.setAttribute('cmt', new THREE.InterleavedBufferAttribute(I8, 4, 8, false)); g.setAttribute('cn', new THREE.BufferAttribute(cn, 4, true));
    }
    return [drop, move.size];
    }
  }
  // 구운 도시는 길 눈높이에서 안 보이던 면을 목록에서 뺐다 — 낮추고 나면 그 면이 보이므로(벽이 뚫려 보인다) 후보에 되돌린다
  function restore(p) { var t, w, bit, n = 0; for (t = 0; t < p.nt; t++) { w = t >> 3; bit = 1 << (t & 7); if (p.cut[t] || (p.setHigh[w] | p.setMid[w] | p.setLow[w]) & bit) continue; p.setHigh[w] |= bit; p.setMid[w] |= bit; p.setLow[w] |= bit; n++; } return n; }
  function planes(p) { var P = p.g.attributes.position.array, I = p.idx, t; for (t = 0; t < p.nt; t++) { var a = I[t * 3] * 3, b = I[t * 3 + 1] * 3, c = I[t * 3 + 2] * 3, ux = P[b] - P[a], uy = P[b + 1] - P[a + 1], uz = P[b + 2] - P[a + 2], vx = P[c] - P[a], vy = P[c + 1] - P[a + 1], vz = P[c + 2] - P[a + 2], x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx, l = Math.hypot(x, y, z) || 1; p.ar[t] = Math.sqrt(l * 3e5); p.pl[t * 4] = x /= l; p.pl[t * 4 + 1] = y /= l; p.pl[t * 4 + 2] = z /= l; p.pl[t * 4 + 3] = x * P[a] + y * P[a + 1] + z * P[a + 2]; } }

  // ── 3. 지붕·설비: 높이를 같이 줄이고, 벽이 받치지 않는 것은 뺀다 ──
  var top;   // 실제로 그려지는 벽의 꼭대기(절대 높이)
  function walls(p) { var P = p.g.attributes.position.array, I = p.idx, t; top = new Map(); for (t = 0; t < p.nt; t++) { if (p.cut[t] || Math.abs(p.pl[t * 4 + 1]) > .5 || !((p.setHigh[t >> 3] | p.setMid[t >> 3]) >> (t & 7) & 1) || !isB(p.g.attributes.cmt.getX(I[t * 3]))) continue; raster(top, P, I, t, Math.max(P[I[t * 3] * 3 + 1], P[I[t * 3 + 1] * 3 + 1], P[I[t * 3 + 2] * 3 + 1])); } }
  function roofs() {
    var RF = JRD.SHUTO_ROOF; if (!RF || RF.done) return; RF.done = 1; var kept = [], n0 = RF.p.length, b0 = RF.b.length;
    RF.p = RF.p.filter(function (q) { var V = q[2], g = gy(V[0], V[1]); q[0] = g + S.F(q[0] - g); var E = deckNear(V[0], V[1]); if (E.d < 60 && q[0] > E.y - 2 || E.d < 450 && q[0] > E.y + 2) return false; var cm = near(capCells, V[0], V[1]); if (cm > -1e8 && q[0] > cm) q[0] = cm + (q[0] - cm) * .012; var h = q[0], I = q[3], edge = new Map(), k, j; for (k = 0; k < I.length; k += 3) for (j = 0; j < 3; j++) { var a = I[k + j], b = I[k + (j + 1) % 3], e = a < b ? a * 4096 + b : b * 4096 + a; edge.set(e, (edge.get(e) || 0) + 1); }
      var n = 0, ok = 0; edge.forEach(function (c, e) { if (c > 1) return; var a = e / 4096 | 0, b = e % 4096, L = Math.hypot(V[b * 2] - V[a * 2], V[b * 2 + 1] - V[a * 2 + 1]), m = Math.ceil(L) || 1; for (var i = 0; i < m; i++) { var f = (i + .5) / m; n += L / m; if (near(top, V[a * 2] + (V[b * 2] - V[a * 2]) * f, V[a * 2 + 1] + (V[b * 2 + 1] - V[a * 2 + 1]) * f) >= h - 1.2) ok += L / m; } });
      if (ok < .6 * n) return false; kept.push(q); return true; });
    function inRoof(x, z, y) { return kept.some(function (q) { if (Math.abs(q[0] - y) > 1.2) return false; var V = q[2], I = q[3], k; for (k = 0; k < I.length; k += 3) { var s = 0, j, pos = 0; for (j = 0; j < 3; j++) { var a = I[k + j] * 2, b = I[k + (j + 1) % 3] * 2, c = (V[b] - V[a]) * (z - V[a + 1]) - (V[b + 1] - V[a + 1]) * (x - V[a]); if (c > 0) pos++; else if (c < 0) s++; } if (!pos || !s) return true; } return false; }); }
    RF.b = RF.b.filter(function (q) { var g = gy(q[0], q[1]); q[2] = g + S.F(q[2] - g); var cm = near(capCells, q[0], q[1]); if (cm > -1e8 && q[2] > cm + 1) return false; return inRoof(q[0], q[1], q[2]); });
    S.roofs = [n0, RF.p.length, b0, RF.b.length];
  }

  // ── 4. 간판: 고가 90 m 안의 덧붙임 간판은 모두 뺀다(옥상 광고판·모서리 간판은 nippon.js) ──
  function signs(p, name) { var L = JRD.SIGNS && JRD.SIGNS[name]; if (!L || L.done) return; var keep = L.filter(function (s) { return deckNear(s[1], s[3]).d > 90; }); keep.forEach(function (s) { var yg = gy(s[1], s[3]); s[2] += S.F(s[2] - yg) - (s[2] - yg); }); S.added = [L.length, keep.length]; L.length = 0; Array.prototype.push.apply(L, keep); L.done = 1; }

  S.apply = function (geo, name) {
    var t0 = performance.now(), p = geo[0]; tlc.clear();
    var n = squash(p), caps = capH(p), unsigned = unsign(p), floats = floaters(p), f2 = high2(geo[1]) + loose(p), back = geo.map(restore), d = dedupe(p); geo.forEach(planes); walls(p); roofs(); signs(p, name); tlc.clear(); top = null;
    S.stat = { caps: caps, unsigned: unsigned, floats: floats, f2: f2, back: back, moved: n, drop: d[0], push: d[1], roofs: S.roofs, signs: S.added, ms: Math.round(performance.now() - t0) };
  };
})();

// v7: 높이를 자른 뒤 하늘에 남은 실 같은 조각(폭 .5 m 미만, 높이 6 m 초과, 노면 위 14 m 넘게 솟음)을 접어 없앤다(먼 하늘에서 지지직거리던 점선)
(function () {
  var CI = JRD.CITY, on0 = CI.onBuilt;
  CI.onBuilt = function (group, parts) {
    var p = parts[0], P = p.g.attributes.position.array, I = p.idx, n = 0;
    for (var t = 0; t < p.nt; t++) {
      var a = I[t * 3] * 3, b = I[t * 3 + 1] * 3, c = I[t * 3 + 2] * 3, y1 = Math.max(P[a + 1], P[b + 1], P[c + 1]);
      if (y1 - Math.min(P[a + 1], P[b + 1], P[c + 1]) <= 6) continue;
      if (Math.max(P[a], P[b], P[c]) - Math.min(P[a], P[b], P[c]) >= .5 || Math.max(P[a + 2], P[b + 2], P[c + 2]) - Math.min(P[a + 2], P[b + 2], P[c + 2]) >= .5) continue;
      if (y1 > JRD.SHUTO.toTL(P[a], P[a + 2]).y + 14) { I[t * 3 + 1] = I[t * 3 + 2] = I[t * 3]; n++; }
    }
    // v9b: 구간 끝 너머(t < -480)에 남은 옛 지붕·벽 토막은 접는다. 고가 옆의 갈색 줄무늬 옛 판(층 122)은 회색 철판으로
    var M = p.g.attributes.cmt, K = p.g.attributes.ccol, nf = 0, ng = 0;
    for (t = 0; t < p.nt; t++) {
      var v0 = I[t * 3], v1 = I[t * 3 + 1], v2 = I[t * 3 + 2]; a = v0 * 3; b = v1 * 3; c = v2 * 3;
      var q = JRD.SHUTO.toTL((P[a] + P[b] + P[c]) / 3, (P[a + 2] + P[b + 2] + P[c + 2]) / 3), al = Math.abs(q.l);
      if (q.t < -480 && al < 90 && (M.getX(v0) === 105 || Math.max(P[a + 1], P[b + 1], P[c + 1]) > JRD.track.groundY(P[a], P[a + 2]) + 1.5)) { I[t * 3 + 1] = I[t * 3 + 2] = v0; nf++; continue; }
      if (M.getX(v0) === 122 && al < 60) { [v0, v1, v2].forEach(function (v) { M.setX(v, 105); K.setX(v, 118); K.setY(v, 122); K.setZ(v, 128); }); ng++; }
    }
    CI.farCut = nf; CI.greyed = ng;
    // v9b: 먼 곳(고가 70~450 m)의 어두운 옛 지붕(노면 위)은 밝은 회색으로, 땅과 안 이어진 얇은 판·선(두께 1.5 m 미만)은 접는다
    var key = new Map(), par = [], id = [], nl = 0, A = p.g.attributes.position.count;
    function find(x) { while (par[x] !== x) x = par[x] = par[par[x]]; return x; }
    for (var v = 0; v < A; v++) { var h = Math.round(P[v * 3] * 10) + ',' + Math.round(P[v * 3 + 1] * 10) + ',' + Math.round(P[v * 3 + 2] * 10), k = key.get(h); if (k === undefined) { k = par.length; par.push(k); key.set(h, k); } id[v] = k; }
    var live = [];
    for (t = 0; t < p.nt; t++) { if (p.cut[t] || I[t * 3] === I[t * 3 + 1]) continue; live.push(t); var r0 = find(id[I[t * 3]]); par[find(id[I[t * 3 + 1]])] = r0; par[find(id[I[t * 3 + 2]])] = r0; }
    var box = new Map();
    live.forEach(function (t) { var r = find(id[I[t * 3]]), q = box.get(r); if (!q) box.set(r, q = [1e9, -1e9, 1e9]); for (var j = 0; j < 3; j++) { var o = I[t * 3 + j] * 3, y = P[o + 1]; q[0] = Math.min(q[0], y); q[1] = Math.max(q[1], y); q[2] = Math.min(q[2], y - JRD.track.groundY(P[o], P[o + 2])); } });
    live.forEach(function (t) {
      var v0 = I[t * 3], v1 = I[t * 3 + 1], v2 = I[t * 3 + 2], q = box.get(find(id[v0])), a = v0 * 3;
      var tl = JRD.SHUTO.toTL(P[a], P[a + 2]), al = Math.abs(tl.l); if (al < 70 || al > 450) return;
      var b = v1 * 3, c = v2 * 3, ux = P[b] - P[a], uy = P[b + 1] - P[a + 1], uz = P[b + 2] - P[a + 2], wx = P[c] - P[a], wy = P[c + 1] - P[a + 1], wz = P[c + 2] - P[a + 2], Lm = Math.max(Math.hypot(ux, uy, uz), Math.hypot(wx, wy, wz), Math.hypot(wx - ux, wy - uy, wz - uz));
      if (Lm > 8 && Math.hypot(uy * wz - uz * wy, uz * wx - ux * wz, ux * wy - uy * wx) / Lm < 1.3 && Math.min(P[a + 1], P[b + 1], P[c + 1]) > tl.y - 4) { I[t * 3 + 1] = I[t * 3 + 2] = v0; nl++; return; }
      if (Math.min(P[a + 1], P[b + 1], P[c + 1]) > tl.y + 6 && Math.abs(uz * wx - ux * wz) > .6 * Math.hypot(uy * wz - uz * wy, uz * wx - ux * wz, ux * wy - uy * wx)) { I[t * 3 + 1] = I[t * 3 + 2] = v0; nl++; return; }   // 고가보다 높은 먼 지붕 판(아래에서는 조각으로만 보임)
      if (al > 100 && (M.getX(v0) === 105 || M.getX(v0) === 8) && Math.max(P[a + 1], P[b + 1], P[c + 1]) > tl.y + 6) { I[t * 3 + 1] = I[t * 3 + 2] = v0; nl++; return; }   // 고가보다 높이 솟은 먼 옛 지붕 덩어리
      if (q[2] > 4 && q[1] - q[0] < 1.5) { I[t * 3 + 1] = I[t * 3 + 2] = v0; nl++; return; }
      if (M.getX(v0) === 8 && q[1] > tl.y - 3) [v0, v1, v2].forEach(function (v) { M.setX(v, 105); K.setX(v, 150); K.setY(v, 150); K.setZ(v, 152); });
    });
    CI.lines = nl;
    // 지붕을 걷어 낸 뒤 땅과 끊긴 부스러기(먼 곳, 노면보다 위) 한 번 더 접기
    par.length = 0; key = new Map(); for (v = 0; v < A; v++) { h = Math.round(P[v * 3] * 5) + ',' + Math.round(P[v * 3 + 1] * 5) + ',' + Math.round(P[v * 3 + 2] * 5); k = key.get(h); if (k === undefined) { k = par.length; par.push(k); key.set(h, k); } id[v] = k; }
    live = []; for (t = 0; t < p.nt; t++) { if (p.cut[t] || I[t * 3] === I[t * 3 + 1] || I[t * 3] === I[t * 3 + 2]) continue; live.push(t); r0 = find(id[I[t * 3]]); par[find(id[I[t * 3 + 1]])] = r0; par[find(id[I[t * 3 + 2]])] = r0; }
    box = new Map(); live.forEach(function (t) { var r = find(id[I[t * 3]]), q = box.get(r); if (!q) box.set(r, q = [-1e9, 1e9]); for (var j = 0; j < 3; j++) { var o = I[t * 3 + j] * 3; q[0] = Math.max(q[0], P[o + 1]); q[1] = Math.min(q[1], P[o + 1] - JRD.track.groundY(P[o], P[o + 2])); } });
    live.forEach(function (t) { var v0 = I[t * 3], q = box.get(find(id[v0])); if (q[1] < 4) return; var tl = JRD.SHUTO.toTL(P[v0 * 3], P[v0 * 3 + 2]), al = Math.abs(tl.l); if (al > 70 && al < 450 && q[0] > tl.y - 3) { I[t * 3 + 1] = I[t * 3 + 2] = v0; CI.lines++; } });
    CI.slivers = n; if (on0) on0.apply(this, arguments);
  };
})();
