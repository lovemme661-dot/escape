// world_city3.js — JRD.WCity (3/3): 지면색·강물·호안·강변 슬롯·고가 옆 철도(열차)·스카이라인·fill 진입점
(function () {
  var C = JRD.WCity, W, T, Q, RP = null, RV = null, water = null, S = {}, sm = function (t) { t = t < 0 ? 0 : t > 1 ? 1 : t; return t * t * (3 - 2 * t); };
  var G = { down: 0x86888b, under: 0x7d7a74, grass: 0x8f9a70, bed: 0x5e6a64, conc: 0xb0aea6, canal: 0x7f8a76 }, RL = null, RLs0 = 0, RLsC = 0, RLsJ = 0, low = false;
  // 강: 트랙이 판 구간(약 140m) 앞뒤로 물길을 더 판다(W.carve). 상류는 강변 구간 처음(수문)까지, 하류는 철교 너머까지
  C.setup = function (w) { C.signals = []; W = w; T = JRD.track; Q = w.Q; W.city = true; W.cityTcol = C.tcol; W.waterY = null; RL = null; RP = null; low = Q.density < .5;
    W.carve = function (x, z) { var d = rdist(x, z, false); if (d > 18) return 0; var g = T.groundY(x, z) + 4.2 * (1 - sm((d - 12) / 6)); return g > 0 ? g : 0; }; };
  function rline() { if (RL) return RL; RV = T.features.river; var P = RV.pts, z = W.zr('riverside'), s, o = {}, L = [], q = T.locate(P[0][0], P[0][1]), sJ = q.s - 10, ds = W.cl / Math.ceil(W.cl / W.sStep), sA = Math.ceil((z.s0 + 2) / ds) * ds, off;
    for (s = sA; s < sJ; s += 12) { T.sample(s, o); off = 31 - 5 * sm((s - (sJ - 110)) / 100); L.push([o.x + o.nx * off, o.z + o.nz * off]); }
    var dx = P[2][0] - P[1][0], dz = P[2][1] - P[1][1], l = Math.sqrt(dx * dx + dz * dz); L.push(P[0], P[1], P[2], [P[2][0] + dx / l * 75, P[2][1] + dz / l * 75]);
    RLs0 = sA; RLsJ = sJ; RLsC = T.locate(P[2][0], P[2][1]).s; return RL = L; }
  function roff(s) { rline(); return 31 - 5 * sm((s - (RLsJ - 110)) / 100); }   // 강 중심선의 도로 중심에서 거리(왼쪽, 합류점 전)
  C.tcol = function (zone, aw, w, y, ny, n, n2, o) { var c = G.down, k = W.rgb;
    if (zone === 'ramp' || zone === 'elevated') c = aw < 22 ? G.under : G.down; else if (zone === 'riverside') c = G.grass;
    var A = k(c); o[0] = A[0]; o[1] = A[1]; o[2] = A[2];
    if (y < -.05) { var q = Math.min(1, -y / 1.6), B = k(y < -2.4 ? G.bed : G.conc); o[0] += (B[0] - o[0]) * q; o[1] += (B[1] - o[1]) * q; o[2] += (B[2] - o[2]) * q; } };
  function seg(x, z, a, b, cut) { var dx = b[0] - a[0], dz = b[1] - a[1], t = ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz); if (cut && t < 0) return 1e9; t = t < 0 ? 0 : t > 1 ? 1 : t; var px = a[0] + dx * t - x, pz = a[1] + dz * t - z; return Math.sqrt(px * px + pz * pz); }
  // 강 중심선까지 거리. cap=false 면 상류 끝을 평면으로 자른다(수문 뒤는 파지 않음)
  function rdist(x, z, cap) { var L = rline(), m = 1e9, i, d; for (i = 0; i < L.length - 1; i++) { d = seg(x, z, L[i], L[i + 1], i === 0 && !cap); if (d < m) m = d; } return m; }
  C.dry = function (cs, px, pz) { if (!T || !JRD.track.features.elevated || !JRD.track.features.river) return true; var i, j, el = T.features.elevated, A0 = Math.ceil((el.s0 + 200) / 20) * 20; for (i = 0; i < 4; i++) if (rdist(px(cs[i][0], cs[i][1]), pz(cs[i][0], cs[i][1]), true) < 24) return false;
    for (i = 0; i < 3; i++) for (j = 0; j < 3; j++) { var u = cs[0][0] + (cs[1][0] - cs[0][0]) * i / 2, v = cs[0][1] + (cs[2][1] - cs[0][1]) * j / 2; W.far(px(u, v), pz(u, v), 0, 0); if (W.lastS > A0 - 14 && W.lastS < A0 + 354 && W.lat > 12 && W.lat < 56) return false; if (W.lastS > A0 - 66 && W.lastS < A0 + 406 && W.lat > 36 && W.lat < 58) return false; }   // 고가 선로 끝 둑 자리   // 철도 고가 + 역 앞(고가도로에서 역이 보이게 비운다)
    return true; };
  C.pre2 = function () { RV = T.features.river; };
  C.water = function (scene) { var L = rline(), y = RV.y, pos = [], i, hw = 15.5, n = L.length, E = [];
    for (i = 0; i < n; i++) { var a = L[Math.max(0, i - 1)], m = L[i], b = L[Math.min(n - 1, i + 1)], ax = m[0] - a[0], az = m[1] - a[1], bx = b[0] - m[0], bz = b[1] - m[1], la = Math.sqrt(ax * ax + az * az) || 1, lb = Math.sqrt(bx * bx + bz * bz) || 1;
      if (i === 0) { ax = bx; az = bz; la = lb; } if (i === n - 1) { bx = ax; bz = az; lb = la; } ax /= la; az /= la; bx /= lb; bz /= lb;
      var cx = ax + bx, cz = az + bz, lc = Math.sqrt(cx * cx + cz * cz) || 1; cx /= lc; cz /= lc; var sc = hw / Math.max(.6, cx * ax + cz * az); E.push([m[0] - cz * sc, m[1] + cx * sc, m[0] + cz * sc, m[1] - cx * sc]); }
    for (i = 0; i < n - 1; i++) { var p0 = E[i], p1 = E[i + 1]; pos.push(p0[0], y, p0[1], p1[0], y, p1[1], p1[2], y, p1[3], p0[0], y, p0[1], p1[2], y, p1[3], p0[2], y, p0[3]); }
    var g = new THREE.BufferGeometry(), nn = []; for (i = 0; i < pos.length / 3; i++) nn.push(0, 1, 0); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nn, 3)); g.computeBoundingSphere();
    var mm = new THREE.Mesh(JRD.SURF.waterGeo(g), JRD.mat.water); scene.add(mm); water = mm; };
  C.update = function (cam) { if (water) { var bs = water.geometry.boundingSphere, dx = cam.x - bs.center.x, dz = cam.z - bs.center.z, lim = Q.drawDist * 1.3 + 60 + bs.radius; water.visible = dx * dx + dz * dz < lim * lim; } };
  // 호안(콘크리트 사면) — 약 8m 조각, 가장 가까운 도로 s 기준 청크 소유
  function rivers(ctx) { var L = rline(), i, t, sd, k;
    if (!RP) { RP = []; for (i = 0; i < L.length - 1; i++) { var a = L[i], b = L[i + 1], dx = b[0] - a[0], dz = b[1] - a[1], l = Math.sqrt(dx * dx + dz * dz), n = Math.max(1, Math.round(l / 8)), st = l / n; dx /= l; dz /= l; for (t = 0; t < n; t++) { var cx = a[0] + dx * (t + .5) * st, cz = a[1] + dz * (t + .5) * st; W.far(cx, cz, 0, 0); RP.push({ s: W.lastS, x: cx, z: cz, dx: dx, dz: dz, h: st / 2 + .2 }); } } }
    for (i = 0; i < RP.length; i++) { var e = RP[i]; if (e.s < ctx.s0 || e.s >= ctx.s1) continue; for (sd = -1; sd <= 1; sd += 2) { var pr = null; for (k = 0; k <= 3; k++) { var d = 12 + k * 2, x0 = e.x + (-e.dz) * sd * d - e.dx * e.h, z0 = e.z + e.dx * sd * d - e.dz * e.h, x1 = x0 + e.dx * 2 * e.h, z1 = z0 + e.dz * 2 * e.h, cu = [x0, W.gy(x0, z0) + .1, z0, x1, W.gy(x1, z1) + .1, z1];
          if (pr) C.oq(ctx.p, 0xb5b3ac, [pr[0], pr[1], pr[2]], [pr[3], pr[4], pr[5]], [cu[3], cu[4], cu[5]], [cu[0], cu[1], cu[2]], 0, 1, 0); pr = cu; } }
      if (!low && i % 10 === 4) stairs(ctx.p, e); } }
  // 제방 계단(도로 쪽 호안, 80m마다): 폭 2.6m, 단 6개(둑 위 → 물가), 옆 난간 1줄
  function stairs(B, e) { var sd, d, k, ry = Math.atan2(e.dx, e.dz), best = 1e9, bs = 1; for (sd = -1; sd <= 1; sd += 2) { W.far(e.x - e.dz * sd * 20, e.z + e.dx * sd * 20, 0, 0); if (Math.abs(W.lat) < best) { best = Math.abs(W.lat); bs = sd; } }
    var nx = -e.dz * bs, nz = e.dx * bs, yT = W.gy(e.x + nx * 18.2, e.z + nz * 18.2), yB = Math.max(RV.y + .05, W.gy(e.x + nx * 12.2, e.z + nz * 12.2));
    for (k = 0; k < 6; k++) { d = 12.5 + k; var yt = yB + (yT - yB) * (k + 1) / 6.3, x = e.x + nx * d, z = e.z + nz * d, yb = W.gy(x, z) - .3; if (yt - yb < .05) continue; B.box(1, yt - yb, 2.6, 0xc6c3ba, x, (yt + yb) / 2, z, ry); }
    var a = [e.x + nx * 18.2 + e.dx * 1.4, yT + .95, e.z + nz * 18.2 + e.dz * 1.4], b = [e.x + nx * 12.4 + e.dx * 1.4, yB + .95, e.z + nz * 12.4 + e.dz * 1.4];
    W.wire(B, 0x9aa0a4, a[0], a[1], a[2], b[0], b[1], b[2], .05); }
  // 수문(상류 끝): 콘크리트 둑 + 문 3련 + 조작대
  function gate(ctx) { rline(); var s = RLs0; if (s < ctx.s0 || s >= ctx.s1) return; var K = C.K, F = K.fr(s), B = ctx.c, ds = W.cl / Math.ceil(W.cl / W.sStep), j, v = 31, bx = K.bx;
    bx(B, 40, 5.8, ds + 2, 0xb3b1a9, v, -1.5, -(ds + 2) / 2 + .8);
    for (j = -1; j <= 1; j++) { bx(B, 8, 3.4, .1, 0x3a4246, v + j * 10, -2.5, .82); bx(B, 8.2, 2.8, .35, 0x4f8a92, v + j * 10, 3.6, -.4); }
    for (j = -3; j <= 3; j += 2) bx(B, 1.6, 4.4, 3.0, 0xbdbbb3, v + j * 5, 3.6, -1.2);
    bx(B, 34, .5, 3.6, 0xa9a7a0, v, 6.0, -1.2); bx(B, 34, .08, .08, 0xf0f0ea, v, 7.2, .5); bx(B, 34, .08, .08, 0xf0f0ea, v, 7.2, -2.9); bx(B, 5, 2.6, 3, 0xe6e2d6, v, 7.55, -1.2); bx(B, 5.6, .2, 3.6, 0x6d7a82, v, 8.95, -1.2);
    K.tq(ctx.t, 'riverName', 3.2, 1.0, v, 7.5, -2.7, 0, .03); K.tq(ctx.t, 'riverName', 3.2, 1.0, v, 7.5, .3, 1, .03); }
  // ── 철도 고가(복선, 궤간 1.067). 20m 칸. v=도로 중심에서 선로 중심(왼쪽 +), yd=상판 윗면 ──
  function tcar(b, w, yr, col, head) { var R = JRD.DIM.rail, L = R.carL - .5, Wd = R.carW, i;
    b(2.5, .75, L - 2.5, 0x3a3d40, w, yr + .55, 0); b(Wd, 2.55, L, 0xd9dde0, w, yr + 2.375, 0); b(Wd + .02, .85, L - 1.2, 0x2f3c47, w, yr + 2.55, 0);
    b(Wd + .03, .28, L, col, w, yr + 1.85, 0); b(Wd + .03, .12, L, col, w, yr + 3.2, 0); b(2.6, .25, L - .5, 0x9aa2a8, w, yr + 3.77, 0); b(1.8, .13, 4, 0xb9bfc4, w, yr + 3.94, 0);
    if (!low) for (i = 0; i < 4; i++) b(Wd + .04, 1.95, 1.3, 0xc6cacd, w, yr + 2.1, -7.2 + i * 4.8);
    if (head) { b(2.3, 1.0, .1, 0x1f2a33, w, yr + 2.7, head * (L / 2 + .02)); b(Wd - .1, .3, .1, col, w, yr + 1.85, head * (L / 2 + .03)); } }
  function railSeg(ctx, s, v, yd, o) { var K = C.K, F = K.fr(s), B = ctx.c, R = JRD.DIM.rail, yr = yd + .45, i, sg = v > 0 ? -1 : 1, ry = F.ry, x0 = K.X(v, 0), z0 = K.Z(v, 0), g0 = W.gy(x0, z0), yp = yr + R.platformH;
    function b(w, h, d, col, vv, y, u) { B.box(w, h, d, col, K.X(v + vv, u), y, K.Z(v + vv, u), ry); }
    if (o.pier) b(2.4, yd - .9 - g0 + .3, 1.6, 0xa9a8a2, 0, (yd - .9 + g0 - .3) / 2, 0);
    if (W.shOn && !o.girder) { var dd = Math.min(yd * .35, 3.2), va = o.plat && sg < 0 ? -8 : -4.9, vb = o.plat && sg > 0 ? 8 : 4.9, qq = function (vv, u) { var x = K.X(v + vv, u) + C.SX * dd, z = K.Z(v + vv, u) + C.SZ * dd; return [x, W.gy(x, z) + .1, z]; };
      C.shq(qq(va, -10), qq(vb, -10), qq(vb, 10), qq(va, 10)); }   // 고가 선로 그림자
    b(9.8, .9, 20, 0xb4b3ad, 0, yd - .45, 0); b(.2, 1.0, 20, 0xc4c3bd, 4.8, yd + .5, 0); b(.2, 1.0, 20, 0xc4c3bd, -4.8, yd + .5, 0); b(8.8, .3, 20, 0x7d766c, 0, yd + .15, 0);
    if (!low) for (i = 0; i < 4; i++) b(.07, .15, 20, 0x6a5348, (i < 2 ? -1.9 : 1.9) + (i % 2 ? R.gauge / 2 : -R.gauge / 2), yr - .07, 0);
    if (o.girder) { b(.35, 2.6, 20, 0x7fa596, 5.0, yd - .1, 0); b(.35, 2.6, 20, 0x7fa596, -5.0, yd - .1, 0); }
    if (o.portal) { b(.25, R.catenaryPole, .25, 0x8f9498, 4.5, yd + R.catenaryPole / 2, 0); b(.25, R.catenaryPole, .25, 0x8f9498, -4.5, yd + R.catenaryPole / 2, 0); b(9.2, .3, .3, 0x8f9498, 0, yd + R.catenaryPole - .2, 0); }
    for (i = -1; i <= 1; i += 2) { b(.05, .05, 20, 0x3a3c3e, i * 1.9, yr + R.wireY, 0); if (!low) b(.05, .05, 20, 0x3a3c3e, i * 1.9, yr + R.wireY + .8, 0); }
    if (o.plat) { b(3.4, .9, 20, 0xb4b3ad, sg * 6.3, yd - .45, 0); b(4.1, R.platformH, 20, 0xc4c2ba, sg * 5.55, yr + R.platformH / 2, 0); b(.3, .02, 20, 0xd9b62a, sg * 3.95, yp + .01, 0); b(.12, 1.3, 20, 0xdcdad2, sg * 7.55, yp + .65, 0);
      b(4.6, .15, 20, 0x8f9aa0, sg * 5.4, yp + 3.1, 0); b(.18, 3.1, .18, 0x6f7a80, sg * 5.6, yp + 1.55, -5); b(.18, 3.1, .18, 0x6f7a80, sg * 5.6, yp + 1.55, 5);
      if (o.name) { b(.08, .86, 2.3, 0xf0f0ea, sg * 7.62, yp + 2.1, 0); K.tq(ctx.t, 'station', 2.24, .8, v + sg * 7.62, yp + 2.1 - F.y, 0, sg < 0 ? 3 : 2, .05); } }
    if (o.near) tcar(b, sg * 1.9, yr, o.near[0], o.near[1]); if (o.far) tcar(b, -sg * 1.9, yr, o.far[0], o.far[1]); }
  function rail(ctx) { var el = T.features.elevated, i, s, A0 = Math.ceil((el.s0 + 200) / 20) * 20;
    for (i = 0; i < 18; i++) { s = A0 + i * 20; if (s < ctx.s0 || s >= ctx.s1) continue;   // 고가 옆 역(桜台) + 전차. 역 앞 땅은 주차장
      rib(ctx.p, 0x77797c, s - 10, s + 10, 1, 10.4, 33.5, .05); for (var j = 0; j < 8; j++) { var rg = JRD.rng(s * 8 + j); if (rg() < (low ? .25 : .5)) car(ctx.p, s - 8.6 + (j >> 1) * 5.4, 1, j % 2 ? 26 : 17, true, Math.floor(rg() * 40)); }
      C.frame(s);
      if (i === 17) { rib(ctx.p, 0x82976f, s + 11, s + 26, 1, 11, 27, .06); for (j = 0; j < 6; j++) { var gp = pt(s + 14 + (j % 3) * 5, 1, 14 + (j / 3 | 0) * 8); if (W.take(gp[0], gp[1], 1.6, 0)) { C.tree(ctx.p, gp[0], W.gy(gp[0], gp[1]), gp[1], j % 2 ? 'keyaki' : 'sakura', 6 + j * .4, s + j, low); W.blob(gp[0] + C.SX * 1.2, gp[1] + C.SZ * 1.2, 1.8, 1.8, 0, .1); } } C.frame(s); }   // 선로 끝 옆 자투리 녹지
      if (i === 0 || i === 17) railEnd(ctx, s, 46, (C.O.y || 9) - 1.1, i ? 1 : -1); C.frame(s);
      railSeg(ctx, s, 46, (C.O.y || 9) - 1.1, { pier: 1, portal: i % 2 === 0, plat: i >= 11 && i <= 16, name: i === 12 || i === 14 || i === 16, near: i >= 12 && i <= 15 ? [0x2f8f3a, i === 12 ? -1 : i === 15 ? 1 : 0] : null, far: i >= 1 && i <= 4 ? [0x2f6fb8, i === 1 ? -1 : i === 4 ? 1 : 0] : null }); }   // 승강장은 방음벽 구간(el.s0+300~420) 뒤
    rline(); for (i = -10; i <= 10; i++) { s = W.wrap(RLsC + i * 20); if (s < ctx.s0 || s >= ctx.s1) continue; var F = C.K.fr(s), inR = rdist(C.K.X(-105, 0), C.K.Z(-105, 0), true) < 19;   // 하류 철교
      if (i === -10 || i === 10) railEnd(ctx, s, -105, 6.2, i > 0 ? 1 : -1);
      railSeg(ctx, s, -105, 6.2, { pier: !inR, girder: inR, portal: (i & 1) === 0, near: i >= -2 && i <= 1 ? [0xd9762a, i === -2 ? -1 : i === 1 ? 1 : 0] : null }); } }
  C.init2 = function (rng, gen, slots) { RV = T.features.river; var z = W.zr('riverside');
    gen(z, -1, rng, { w0: 44, wr: 8, v0: 14, d: 11, n0: 5, nr: 1, type: 'dan', g: 0, gap: 14 }); gen(z, 1, rng, { w0: 20, wr: 12, v0: 64, vr: 16, d: 16, n0: 4, nr: 5, type: 'far', g: 0, gap: 8 }); };
  // 강변/고가 아래 지면 장식 (낮은 대비, 도로 가장자리에서 충분히 띄움)
  function pt(s, sd, v) { var O = C.frame(s), vv = sd * (O.hw + v); return [O.x + O.nx * vv, O.z + O.nz * vv]; }
  function rib(B, col, sa, sb, sd, va, vb, lift) { var a = pt(sa, sd, va), b = pt(sb, sd, va), c = pt(sb, sd, vb), d = pt(sa, sd, vb), f = function (p) { return [p[0], W.gy(p[0], p[1]) + lift, p[1]]; }; B.surf(RS[col] || 0); C.oq(B, col, f(a), f(b), f(c), f(d), 0, 1, 0); B.surf(0); }
  var U = JRD.SURF, RS = { 0x77787a: U.asphalt, 0x77797c: U.asphalt, 0x7b7c7d: U.asphalt, 0x737476: U.asphalt, 0xa8a8a0: U.soil, 0xbfb398: U.soil, 0x9a958a: U.soil, 0x958f83: U.soil, 0x9c9a94: U.asphalt, 0x82976f: U.grass };   // 지면 색 → 재질
  // 주차 차(상자 5개, 실제 치수): 세단 4.6×1.72×1.45 · 경차 3.4×1.48×1.64 · 미니밴 4.7×1.7×1.9 · 해치백 4.0×1.7×1.5. [길이, 폭, 차체 높이, 유리 높이, 유리 길이 비, 유리 뒤로 밀기]
  // 색: 일본 주차장처럼 흰·은·펄이 절반, 나머지 검정·남색·빨강·하늘·베이지
  var CARS = [0xe9ebec, 0xb3b8bc, 0xdedbd1, 0x34373b, 0x3d5a86, 0xa8433b, 0xf0f0ec, 0x86a6c2, 0xcfc4a2, 0x6b7177, 0xe4e6e6, 0x9aa1a6], CT = [[4.6, 1.72, .62, .6, .5, .04], [3.4, 1.48, .7, .72, .74, .05], [4.7, 1.7, .8, .9, .78, .07], [4.0, 1.7, .68, .6, .6, .12]];
  // 차체(아래 상자) + 캐빈(차체색) + 유리 띠(캐빈보다 살짝 넓고 길어 옆·앞뒤 창으로 보임) + 바퀴 2쌍(어둡게). 저화질은 차체+캐빈만
  var BK = {}, CTY = ['sedan', 'kei', 'van', 'hatch'];
  C.pcar = function (B, x, y, z, ry, k, noSh) { W = JRD.W; low = W.Q.density < .5; var t = CT[k % 4], c = CARS[(k * 7 + 3) % CARS.length], L = t[0], Wd = t[1], dx = Math.sin(ry), dz = Math.cos(ry), o = -L * t[5], lc = L * t[4], i, yb = y + .2 + t[2];
    if (!noSh) W.shRect(x + C.SX * .3, z + C.SZ * .3, Wd + .3, L + .3, ry, y - W.gy(x, z) + .03);   // 차 밑 그림자(차체보다 조금 크게, 해 반대쪽으로 0.4)
    if (!low && JRD.bakeCar && JRD.makeCar) { var ty = CTY[k % 4], ck = ty + c; if (!BK[ck]) { BK[ck] = JRD.bakeCar(c, ty); } B.surf(0); B.addBuilder(BK[ck], W.M(x, y, z, ry)); B.surf(0); return; }   // 중·고화질: 달리는 차와 같은 모델
    B.surf(U.paint); B.box(Wd, t[2], L, c, x, y + .2 + t[2] / 2, z, ry); B.surf(U.glass);
    var P = function (l, h, d) { return [x + dz * l + dx * d, y + h, z - dx * l + dz * d]; }, van = t[4] > .7, h0 = .2 + t[2], h1 = h0 + t[3], w0 = Wd / 2 - .06, w1 = Wd / 2 - .22, G = 0x2c363d,
      f0 = o + lc / 2 + (van ? .2 : .42), f1 = o + lc / 2 - (van ? .2 : .28), r0 = o - lc / 2 - (van ? .02 : .25), r1 = o - lc / 2 + (van ? .1 : .22);
    C.oq(B, G, P(-w0, h0, f0), P(w0, h0, f0), P(w1, h1, f1), P(-w1, h1, f1), dx, .5, dz); C.oq(B, G, P(-w0, h0, r0), P(w0, h0, r0), P(w1, h1, r1), P(-w1, h1, r1), -dx, .5, -dz);
    B.surf(U.paint); C.oq(B, c, P(-w1, h1, r1), P(w1, h1, r1), P(w1, h1, f1), P(-w1, h1, f1), 0, 1, 0); B.surf(U.glass);
    for (i = -1; i <= 1; i += 2) C.oq(B, G, P(i * w0, h0, r0), P(i * w0, h0, f0), P(i * w1, h1, f1), P(i * w1, h1, r1), dz * i, .2, -dx * i);
    B.surf(0); if (low) return;
    B.box(Wd - .24, .16, L - .5, 0x1c1d1f, x, y + .14, z, ry);   // 차 밑(어둡게)
    for (i = -1; i <= 1; i += 2) for (var e = -1; e <= 1; e += 2) { var l = i * (Wd / 2 + .015), d = e * L * .3, R = .31, W2 = function (a, b) { return P(l, .31 + R * b, d + R * a); };   // 바퀴: 옆면 육각판
      C.oq(B, 0x1c1d1f, W2(-1, 0), W2(-.5, -.87), W2(.5, -.87), W2(1, 0), dz * i, 0, -dx * i); C.oq(B, 0x1c1d1f, W2(-1, 0), W2(1, 0), W2(.5, .87), W2(-.5, .87), dz * i, 0, -dx * i);
      C.oq(B, 0xa9adb0, P(l + i * .01, .31, d - .15), P(l + i * .01, .16, d), P(l + i * .01, .31, d + .15), P(l + i * .01, .46, d), dz * i, 0, -dx * i); } };
  function car(B, s, sd, v, perp, k) { var p = pt(s, sd, v), O = C.O; C.pcar(B, p[0], W.gy(p[0], p[1]) + .05, p[1], Math.atan2(O.tx, O.tz) + (perp ? Math.PI / 2 : 0), k); }
  function okEnd(s, sd, v) { var p = pt(s, sd, v); return W.far(p[0], p[1], 0, 0); }
  function land(ctx) { var rz = W.zr('riverside'), br = T.features.bridge, s, j, TP = null, B = ctx.p, O, x, z, rg, K = C.K, own = function (q) { return q >= ctx.s0 && q < ctx.s1; };
    if (ctx.s1 > rz.s0 && ctx.s0 < rz.s1) { var lim = [['lim' + T.sample(rz.s0 + 30, S).limit, .6]]; [rz.s0 + 14, br.s1 + 16].forEach(function (q) { if (own(q)) K.sign(ctx, q, 1, 0, lim); }); if (own(rz.s0 + 44)) K.sign(ctx, rz.s0 + 44, 1, 0, [['route', .6, 'r']]);
      if (own(br.s0 - 14)) { var Fb = K.fr(br.s0 - 14), vb = Fb.hw + .95; K.bx(B, 1.64, .54, .04, 0xf0f0ea, vb, 2.45, 0); K.bx(B, .06, 2.7, .06, 0x9a9d9f, vb - .7, 1.35, .04); K.bx(B, .06, 2.7, .06, 0x9a9d9f, vb + .7, 1.35, .04); K.tq(ctx.t, 'riverName', 1.6, .5, vb, 2.45, 0, 0, .025); } }
    for (s = Math.ceil(ctx.s0 / 8) * 8; s < ctx.s1; s += 8) { if (s < rz.s0 + 4 || s + 8 > rz.s1 - 6 || (s > br.s0 - 12 && s < br.s1 + 12)) continue;
      // 오른쪽: 코인 주차장(아스팔트, 칸 2.7×5 흰 선, 차막이, 48m마다 정산기 + P 간판). 차는 절반쯤
      if (okEnd(s, -1, 13) && okEnd(s + 8, -1, 13)) { rib(B, 0x77787a, s, s + 8, -1, 1.4, 13, .05); O = C.frame(s + 4); var ry0 = Math.atan2(O.tx, O.tz); if ((s / 8 | 0) % 3 !== 1) JRD.PLANT.strip(B, O.x - O.nx * (O.hw + 2.2), .02, O.z - O.nz * (O.hw + 2.2), ry0, 8.2, .75, .75, 0x5f8048);
        if (!low) rib(B, 0xd9d8d0, s, s + 8, -1, 9.3, 9.42, .07);
        for (j = 0; j < 3; j++) { var s2 = s + j * 2.7, pay = j === 0 && s % 48 === 0; rib(B, 0xdcdbd3, s2, s2 + .12, -1, 4.4, 9.4, .07); rg = JRD.rng(Math.floor(s2 * 10) + 11);
          if (!low) { var pw = pt(s2 + 1.4, -1, 8.85); B.box(.16, .12, 1.5, 0xc4c1b8, pw[0], W.gy(pw[0], pw[1]) + .11, pw[1], ry0); }
          if (pay) { var pm = pt(s2 + 1.4, -1, 5.0), gm = W.gy(pm[0], pm[1]); B.box(.5, 1.25, .62, 0xe8e5da, pm[0], gm + .68, pm[1], ry0); B.box(.52, .22, .64, 0xd9a93a, pm[0], gm + 1.36, pm[1], ry0); B.box(.04, .3, .34, 0x3a4248, pm[0] + O.nx * .26, gm + .95, pm[1] + O.nz * .26, ry0);
            W.shRect(pm[0] + C.SX * .3, pm[1] + C.SZ * .3, .8, .9, ry0, .08); if (own(s2 + 1.4)) K.sign(ctx, s2 + 1.4, -1, 0, [['h_parking', 1.6, 'q']], { v: 4.5, yb: 2.5 }); }
          else if (rg() < (low ? .55 : Q.density < 1 ? .13 : .36) && s2 + 1.35 < rz.s1 - 8) car(B, s2 + 1.35, -1, 6.75, true, Math.floor(rg() * 12)); } }
      if (okEnd(s, 1, 3.4) && okEnd(s + 8, 1, 3.4)) rib(B, 0xa8a8a0, s, s + 8, 1, 1.4, 3.4, .05);
      // 왼쪽 둑 위: 벚나무 줄 + 산책로(호안 윗끝 안쪽 2.2m 폭, 흙색) + 벤치. 강 중심까지 거리(roff)에 맞춰 둔다
      if (s + 8 < RLsJ) { O = C.frame(s + 4); var re = roff(s + 4) - 18.2 - O.hw;   // 호안 윗끝(도로 가장자리 기준)
        for (j = 0; j < (low ? 6 : 70); j++) { var gv = 1.9 + W.hash(s, j) * Math.max(.5, re - 2.2), gp = pt(s + W.hash(j, s) * 8, 1, gv), gk = W.hash(s + j, 3); if (gv < re - 2.9 || gv > re - .2) JRD.PLANT.add(gk < .5 ? 'lawn' : gk < .74 ? 'grass' : gk < .88 ? 'flower' : 'weed', gp[0], W.gy(gp[0], gp[1]) + .02, gp[1], gk * 9, .34 + gk * .24, .15 + W.hash(gk, s) * .16); }   // 둑 풀밭
        if (re > 2.4) rib(B, 0x82976f, s, s + 8, 1, 1.4, re - .3, .035);
        if (re - 2.6 > 3.5) { rib(B, 0xbfb398, s, s + 8, 1, re - 2.6, re - .3, .06); if (!low && s % 32 === 16) { var bp = pt(s + 4, 1, re - .7); B.box(.45, .42, 1.8, 0x8a6440, bp[0], W.gy(bp[0], bp[1]) + .25, bp[1], Math.atan2(O.tx, O.tz)); } }
        if (s % 16 === 0 && re - 4.4 >= 4.2) { O = C.frame(s + 2); var tv = Math.min(re - 4.4, 6.5); x = O.x + O.nx * (O.hw + tv); z = O.z + O.nz * (O.hw + tv);
          if (W.gy(x, z) > -.3 && W.take(x, z, 2.4, .4)) { sakura(B, x, z, s * 1.7, 1, O.nx, O.nz); W.solid(x, z, .35); } } }
      if (s % 16 === 8 && !low) { O = C.frame(s + 2); x = O.x + O.nx * 52; z = O.z + O.nz * 52; if (W.gy(x, z) > -.3 && rdist(x, z) < 24 && W.take(x, z, 1.5, 0)) sakura(B, x, z, s * 2.3, .8, 0, 0); }   // 건너편 둑 벚나무
      if (s % 12 === 4 && !low && s < RLsJ - 20) farHouse(B, s, roff(s)); } }
  // 강 건너 단독주택(2층, 박공지붕): 강 중심에서 26~34m 뒤, 둑 위 길 너머. 큰 건물(far 슬롯)은 더 뒤로 물렸다
  var HW = [0xf0ebde, 0xe2dccb, 0xd8d2c4, 0xe9e0cc, 0xc9cdc8, 0xb89a7a], HR = [0x4d5864, 0x5b4f48, 0x445048, 0x6a6460];
  function farHouse(B, s, off) { var r = JRD.rng(Math.floor(s) * 31 + 5), O = C.frame(s), w = 7 + r() * 3, d = 6.5 + r() * 1.5, v = off + 27 + r() * 3, H = 5.6, x = O.x + O.nx * v, z = O.z + O.nz * v, ry = Math.atan2(O.tx, O.tz), y, i;
    if (r() < .2 || rdist(x, z) < 23 || W.gy(x, z) < -.3 || !W.take(x, z, 4.2, 0)) return; y = W.gy(x, z);
    var wc = HW[Math.floor(r() * HW.length)], rc = HR[Math.floor(r() * HR.length)], fx = -O.nx, fz = -O.nz, tx = O.tx, tz = O.tz;   // 앞면 = 강·도로 쪽
    B.surf(r() < .5 ? U.siding : U.mortar); B.box(d, H, w, wc, x, y + H / 2, z, ry); B.surf(U.glass);
    for (i = 0; i < 2; i++) B.box(.08, .9, w * .6, 0x56636d, x + fx * (d / 2 + .02), y + 1.4 + i * 2.8, z + fz * (d / 2 + .02), ry);   // 창 띠
    function P(a, b, h) { return [x + fx * a + tx * b, y + h, z + fz * a + tz * b]; }
    B.surf(U.kawara); var e = .5, hd = d / 2 + e, hl = w / 2 + e, rt = H + 1.9;
    C.oq(B, rc, P(hd, -hl, H - .1), P(hd, hl, H - .1), P(0, hl, rt), P(0, -hl, rt), fx, .8, fz); C.oq(B, JRD.shade(rc, .85), P(0, -hl, rt), P(0, hl, rt), P(-hd, hl, H - .1), P(-hd, -hl, H - .1), -fx, .8, -fz);
    B.surf(0); for (i = -1; i <= 1; i += 2) { var a = P(d / 2, i * w / 2, H), b = P(-d / 2, i * w / 2, H), c = P(0, i * w / 2, rt - .3); C.oq(B, JRD.shade(wc, .92), a, b, c, c, tx * i, 0, tz * i); }
    W.shRect(x + C.SX * 1.2, z + C.SZ * 1.2, d + .8, w + .8, ry, .07); }
  // 벚나무(8m, 수관 폭 8m 우산형) + 수관 그림자. (ax,az): 도로에서 멀어지는 방향
  function sakura(B, x, z, ss, k, ax, az) { var H = JRD.DIM.tree.cherry * k; C.tree(B, x, W.gy(x, z), z, 'sakura', H, ss, low, ax, az);
    W.blob(x - ax * .2 + C.SX * .8, z - az * .2 + C.SZ * .8, H * .32, H * .4, Math.atan2(-az, ax), .13); }   // 수관 그림자(해 반대쪽으로 조금)
  // 램프·고가 옆 땅: 월정액 주차장(칸 2.67×5, 울타리 1.2, 月極駐車場 판) / 자갈 공터 / 풀밭
  function lots(ctx) { var el = T.features.elevated, B = ctx.p, K = C.K, s, sd, k, rg, j, a0 = el.s0 - 150, a1 = el.s1 + 150, F, vv;
    if (a1 < ctx.s0 || a0 >= ctx.s1) return;
    for (s = Math.ceil(Math.max(ctx.s0, a0) / 8) * 8; s < Math.min(ctx.s1, a1); s += 8) { k = T.curvature(s + 4);
      for (sd = -1; sd <= 1; sd += 2) { if (Math.abs(k) > .0045 && k * sd > 0) continue; if (!okEnd(s, sd, 10.4) || !okEnd(s + 8, sd, 10.4)) continue;
        var kind = W.hash(Math.floor(s / 48), sd * 7);
        if (kind < .62) { rib(B, 0x7b7c7d, s, s + 8, sd, 1.6, 9.8, .05);
          for (j = 0; j < 3; j++) { var sj = s + j * 2.667; rib(B, 0xdcdcd4, sj, sj + .12, sd, 3.4, 8.4, .07); rg = JRD.rng(Math.floor(sj * 10) + (sd > 0 ? 1 : 2));
            if (!low) { var pw = pt(sj + 1.39, sd, 7.9), O2 = C.O; B.box(.16, .12, 1.5, 0xc4c1b8, pw[0], W.gy(pw[0], pw[1]) + .11, pw[1], Math.atan2(O2.tx, O2.tz)); } if (rg() < (low ? .3 : Q.density < 1 ? .13 : .36)) car(B, sj + 1.39, sd, 5.9, true, Math.floor(rg() * 40)); }
          F = K.fr(s + 4); vv = sd * (F.hw + 9.7); K.bx(B, .04, .04, 8, 0x9aa3a6, vv, 1.2 - F.y, 0); K.bx(B, .05, 1.2, .05, 0x9aa3a6, vv, .6 - F.y, -4);
          if (Math.floor(s / 8) % 6 === 2) { vv = sd * (F.hw + 9.55); K.bx(B, .05, .5, 1.86, 0xf0f0ea, vv, 1.9 - F.y, 0); K.bx(B, .06, 1.9, .06, 0x9a9d9f, vv, .95 - F.y, -.8); K.bx(B, .06, 1.9, .06, 0x9a9d9f, vv, .95 - F.y, .8); K.tq(ctx.t, 'h_tsuki', 1.8, .45, vv, 1.9 - F.y, 0, sd > 0 ? 3 : 2, .03); } }
        else if (kind < .8) { rib(B, 0x9a958a, s, s + 8, sd, 1.6, 9.8, .05); if (Math.floor(s / 8) % 3 === 0) { F = K.fr(s + 4); K.bx(B, 2.4, 1.1, 3.6, 0x4f6f8a, sd * (F.hw + 6.5), .6 - F.y, 0); K.bx(B, 1.2, .5, 2.4, 0xb9a98c, sd * (F.hw + 4), .3 - F.y, 2); } }
        else { rib(B, 0x82976f, s, s + 8, sd, 1.6, 9.8, .05); if (Math.floor(s / 8) % 2 === 0) { var q = pt(s + 4, sd, 6.5); if (W.take(q[0], q[1], 1.6, 0)) { C.tree(B, q[0], 0, q[1], s % 3 ? 'keyaki' : 'plane', 7, s, low); W.blob(q[0] + C.SX * 1.2, q[1] + C.SZ * 1.2, 1.5, 1.5, 0, .08); } } } } } }
  // 고가도로·램프 상판 그림자: 상판 폭(도로 폭 + 1.8)의 띠를 땅에, 해 반대쪽으로 높이×0.35(최대 3.2m) 민다. 노면 2.4m 이상만. 청크 경계에서 이어져 겹치지 않는다
  function deckSh(ctx) { if (!W.shOn) return; var el = T.features.elevated, a = Math.max(ctx.s0, el.s0 - 175), b = Math.min(ctx.s1, el.s1 + 175), s, o = {}, prev = null, ss, cur;
    if (a >= b) return;
    for (s = a; ; s += 6) { ss = Math.min(s, b); T.sample(ss, o); cur = null;
      if (o.y > 2.4) { var hh = o.width / 2 + .9, d = Math.min(o.y * .35, 3.2), lx = o.x + o.nx * hh + C.SX * d, lz = o.z + o.nz * hh + C.SZ * d, rx = o.x - o.nx * hh + C.SX * d, rz = o.z - o.nz * hh + C.SZ * d;
        cur = [[lx, W.gy(lx, lz) + .1, lz], [rx, W.gy(rx, rz) + .1, rz]]; }
      if (prev && cur) C.shq(prev[0], cur[0], cur[1], prev[1]); prev = cur; if (ss >= b) break; } }
  // 철도 고가 끝 마무리: 교대(콘크리트 벽) + 흙 둑(윗면 자갈·양옆 풀 경사, 1:4.5로 내려감) + 땅 위 선로 40m(자갈·침목 띠·낮은 울타리). dir: 끝 바깥쪽(+1 = s 증가 쪽)
  function okXZ(x, z) { return W.far(x, z, 0, 3); }
  function railEnd(ctx, s, v, yd, dir) { var K = C.K, F = K.fr(s), B = ctx.c, P = ctx.p, R = JRD.DIM.rail, u0 = dir * 10, L = Math.max(14, yd * 4.5), tw = 4.6, sw = 1.5 * yd, ue = u0 + dir * 1.6, uf = ue + dir * L, ug = uf + dir * 40, k, j;
    function Q(vv, u, y) { return [K.X(v + vv, u), y, K.Z(v + vv, u)]; }
    B.box(10.6, yd + .3, 1.6, 0xaeada6, K.X(v, u0 + dir * .8), (yd + .3) / 2 - .1, K.Z(v, u0 + dir * .8), F.ry);
    P.surf(U.soil); C.oq(P, 0x8a8278, Q(-tw, ue, yd + .1), Q(tw, ue, yd + .1), Q(tw, uf, .2), Q(-tw, uf, .2), 0, 1, 0); P.surf(0);
    for (k = -1; k <= 1; k += 2) { // 둑 옆은 콘크리트 격자 옹벽(法枠) + 위쪽 풀, 발치에 덤불
      var mv = tw + sw * .45, mh = yd * .55; P.surf(U.grass); C.oq(P, 0x86986c, Q(k * tw, ue, yd + .1), Q(k * tw, uf, .2), Q(k * (tw + .2), uf, .1), Q(k * mv, ue, mh), k * F.nx, .7, k * F.nz); P.surf(U.concrete); C.oq(P, 0xb0ada3, Q(k * mv, ue, mh), Q(k * (tw + .2), uf, .1), Q(k * (tw + .4), uf, 0), Q(k * (tw + sw * .8), ue, 0), k * F.nx, .7, k * F.nz); P.surf(0);
      if (!low) for (j = 0; j < 7; j++) { var ub = ue + dir * (j + .5) * L / 7, kb = 1 - (j + .5) / 7, vb = v + k * (tw + sw * .8 * kb + 1.4), xb = K.X(vb, ub), zb = K.Z(vb, ub); if (W.gy(xb, zb) > -.3 && okXZ(xb, zb)) { if (j % 3 === 1) C.tree(P, xb, W.gy(xb, zb), zb, j & 1 ? 'zouki' : 'keyaki', 4.5 + j * .4, s + j * 7 + k, low); else JRD.PLANT.add(j & 1 ? 'azalea' : 'grass', xb, W.gy(xb, zb) + .05, zb, j, 1.5, 1.1, 1.4); } }
      C.oq(P, 0x5f564e, Q(k * 1.9 - .9, ue, yd + .14), Q(k * 1.9 + .9, ue, yd + .14), Q(k * 1.9 + .9, uf, .24), Q(k * 1.9 - .9, uf, .24), 0, 1, 0);   // 침목·레일 띠
      C.oq(P, 0x5f564e, Q(k * 1.9 - .9, uf, .24), Q(k * 1.9 + .9, uf, .24), Q(k * 1.9 + .9, ug, .24), Q(k * 1.9 - .9, ug, .24), 0, 1, 0);
      if (!low) for (j = 0; j < 10; j++) { var uu = uf + dir * (2 + j * 4); P.box(.05, 1.2, 4, 0x9aa3a6, K.X(v + k * 5.6, uu), .6, K.Z(v + k * 5.6, uu), F.ry); }
      B.box(.25, R.catenaryPole, .25, 0x8f9498, K.X(v + k * 4.5, ue + dir * .3), yd + R.catenaryPole / 2, K.Z(v + k * 4.5, ue + dir * .3), F.ry); }
    C.oq(P, 0x8a8278, Q(-tw - .3, uf, .2), Q(tw + .3, uf, .2), Q(tw + .3, ug, .2), Q(-tw - .3, ug, .2), 0, 1, 0);
    B.box(9.2, .3, .3, 0x8f9498, K.X(v, ue + dir * .3), yd + R.catenaryPole - .2, K.Z(v, ue + dir * .3), F.ry);
    if (W.shOn) { var a = Q(-tw - sw * .5, ue, 0), b = Q(tw + sw * .5, ue, 0); W.shRect((a[0] + b[0]) / 2 + C.SX * 1.5, (a[2] + b[2]) / 2 + C.SZ * 1.5, 11, 3, F.ry, .08); } }
  // s≈418 급커브 바깥(육교 뒤) 빈 땅: 어린이 공원(모래 마당·나무 4·화장실·미끄럼틀·그네·벤치) + 뒤쪽 낮은 맨션 2동
  function park(ctx) { var s = 418; if (s < ctx.s0 || s >= ctx.s1) return; var K = C.K, F = K.fr(s), B = ctx.p, c = ctx.c, hw = F.hw, v0 = hw + 8, v1 = hw + 22, i, FC = 0x6f8f6a, bx = K.bx;
    function P(v, u, y) { return [K.X(v, u), y, K.Z(v, u)]; }
    var ok = [[v1 + 15, -15], [v1 + 15, 15], [v0, -15], [v0, 15]].every(function (q) { return W.far(K.X(q[0], q[1]), K.Z(q[0], q[1]), 0, 2); }); if (!ok) return;
    C.oq(B, 0x8fa070, P(v0 - .6, -14.6, .05), P(v0 - .6, 14.6, .05), P(v1 + .6, 14.6, .05), P(v1 + .6, -14.6, .05), 0, 1, 0);
    C.oq(B, 0xcbbd9c, P(v0 + 1.4, -11.5, .07), P(v0 + 1.4, 11.5, .07), P(v1 - 1.4, 11.5, .07), P(v1 - 1.4, -11.5, .07), 0, 1, 0);
    bx(B, .05, .9, 20.6, FC, v0 - .4, .45, 4.2); bx(B, .05, .9, 6, FC, v0 - .4, .45, -11.6); bx(B, .05, .9, 29.2, FC, v1 + .4, .45, 0); for (i = -1; i <= 1; i += 2) bx(B, v1 - v0 + .8, .9, .05, FC, (v0 + v1) / 2, .45, i * 14.6);
    [[v0 + 1.7, -12.4, 'keyaki', 8.5], [v0 + 1.7, 12.4, 'sakura', 7], [v1 - 1.7, -12.4, 'sakura', 7.5], [v1 - 1.7, 12.4, 'plane', 9]].forEach(function (t, n) { var x = K.X(t[0], t[1]), z = K.Z(t[0], t[1]); C.tree(B, x, 0, z, t[2], t[3], 418 + n * 7, low); W.solid(x, z, .3);
      W.blob(x + C.SX * t[3] * .15, z + C.SZ * t[3] * .15, t[3] * (t[2] === 'sakura' ? .36 : .22), t[3] * (t[2] === 'sakura' ? .36 : .22), 0, .1); });
    bx(c, 3.0, 2.7, 3.6, 0xdcd6c6, v1 - 2.4, 1.35, 7.6); bx(c, 3.5, .22, 4.1, 0x5f5c58, v1 - 2.4, 2.8, 7.6); bx(B, .04, 2.0, .9, 0x6f7f8a, v1 - 3.92, 1.0, 7.0); W.shRect(K.X(v1 - 2.4, 7.6) + C.SX * .8, K.Z(v1 - 2.4, 7.6) + C.SZ * .8, 3.6, 4.2, F.ry, .1);
    var vs = v0 + 6.5; bx(B, 1.2, .12, 1.2, 0xd2483c, vs, 1.6, -6.5); for (i = 0; i < 4; i++) bx(B, .08, 1.6, .08, 0x9aa0a4, vs + (i % 2 ? .55 : -.55), .8, -6.5 + (i < 2 ? .55 : -.55));
    C.oq(B, 0xe6c23a, P(vs - .3, -5.9, 1.62), P(vs + .3, -5.9, 1.62), P(vs + .3, -3.0, .3), P(vs - .3, -3.0, .3), 0, 1, 0); W.shRect(K.X(vs, -5.2) + C.SX * .3, K.Z(vs, -5.2) + C.SZ * .3, 1.5, 3.6, F.ry, .1);
    var vw = v1 - 4.5; for (i = -1; i <= 1; i += 2) { bx(B, .1, 2.4, .1, 0x3f6f9a, vw - .9, 1.2, i * 1.7 - 1); bx(B, .1, 2.4, .1, 0x3f6f9a, vw + .9, 1.2, i * 1.7 - 1); bx(B, .03, 1.75, .03, 0x6a6e72, vw, 1.4, i * .55 - 1); bx(B, .22, .05, .45, 0xd2483c, vw, .5, i * .55 - 1); }
    bx(B, .1, .1, 3.6, 0x3f6f9a, vw - .9, 2.4, -1); bx(B, .1, .1, 3.6, 0x3f6f9a, vw + .9, 2.4, -1); bx(B, 1.9, .1, .1, 0x3f6f9a, vw, 2.4, -2.7); bx(B, 1.9, .1, .1, 0x3f6f9a, vw, 2.4, .7);
    for (i = 0; i < 2; i++) bx(B, .45, .42, 1.8, 0x9a6a3a, v0 + 1.2, .21, -3 + i * 6);
    C.frame(s); var wl = [0xd9d2c2, 0xc9c6bd];
    for (i = 0; i < 2; i++) { var u0 = i ? 1.5 : -14, u1 = i ? 14 : -2, o = { u0: u0, u1: u1, vF: hw + 25, vB: hw + 35, y0: 0, n: 3 + i, fh: 3.0, wall: wl[i], win: 0x5d7080, side: 1, sw: 1, back: 1, g: 0 };
      C.block(c, o, ctx.r); C.shBox(u0, u1, o.vF, o.vB, 2.2, .4, .4, .07); } }
  // 고가·램프 아래(노면 4.4m 이상, 상판 폭 안): 교각 칸(35m)마다 주차장 / 자전거 주차장 / 자재 야적장(프레하브 사무소·컨테이너). 양옆 철망 울타리 1.8m.
  // 상판 그림자 속이라 물체 그림자는 따로 안 만든다(겹치면 진해짐)
  var BK = [0xd0d4d6, 0x3a5f8a, 0xa8433b, 0x2e3236, 0xd9cf9e, 0x6f8f6a, 0xc9c9c4];
  function under(ctx) { var el = T.features.elevated, a = el.s0 - 170, b = el.s1 + 170, s, o = {}, o2 = {}, B = ctx.p, j, i;
    if (b < ctx.s0 || a >= ctx.s1) return;
    for (s = Math.ceil(Math.max(ctx.s0, a) / 8) * 8; s < Math.min(ctx.s1, b); s += 8) { T.sample(s, o); T.sample(s + 8, o2); var yl = Math.min(o.y, o2.y); if (yl < 4.4) continue;
      T.sample(s + 4, o); var hw = o.width / 2, ry = Math.atan2(o.tx, o.tz), sp = Math.floor((s + 4 - a) / 35), h = W.hash(sp, 3.7), kind = h < .45 ? 0 : h < .72 ? 1 : 2, pu = a + Math.round((s + 4 - a) / 35) * 35 - (s + 4), first = (s + 4 - a) - sp * 35 < 8;
      if (kind === 2 && yl < 5.8) kind = 0;
      var P = function (l, u) { return [o.x + o.nx * l + o.tx * u, o.z + o.nz * l + o.tz * u]; }, G = function (q) { return W.gy(q[0], q[1]); };
      rib(B, kind === 0 ? 0x737476 : kind === 1 ? 0x9c9a94 : 0x958f83, s, s + 8, 1, -hw - hw - 1.1, 1.1, .04);
      if (kind === 0) { for (j = 0; j < 3; j++) { var u = -4 + j * 2.667, q, pk;
          q = P(.5, u); rib(B, 0xdcdbd3, s + j * 2.667, s + j * 2.667 + .12, 1, .5 - hw, 4.9 - hw, .06);
          if (Math.abs(u + 1.33 - pu) < 2.3) continue; var rg = JRD.rng(Math.floor((s + j * 2.667) * 10) + 77);
          if (!low) { q = P(1.0, u + 1.33); B.box(.16, .12, 1.5, 0xc4c1b8, q[0], G(q) + .1, q[1], ry); }
          if (rg() < (low ? .3 : .6)) { q = P(2.8, u + 1.33); C.pcar(B, q[0], G(q) + .05, q[1], ry + Math.PI / 2, Math.floor(rg() * 40), true); } } }
      else if (kind === 1 && !low) { for (i = -1; i <= 1; i += 2) { var qr = P(i * 1.75, 0); B.box(.05, .05, 7.6, 0x8a9096, qr[0], G(qr) + .5, qr[1], ry);
          for (j = 0; j < 10; j++) { var ub = -3.6 + j * .8; if (Math.abs(ub - pu) < 1) continue; var r2 = JRD.rng(Math.floor(s * 3 + j * 17 + i * 5)); if (r2() < .3) continue; var bc = BK[Math.floor(r2() * BK.length)], qb, gb;
            for (var wv = -1; wv <= 1; wv += 2) { qb = P(i * (2.6 + wv * .55), ub); ctx.n.box(.04, .56, .56, 0x2a2c2e, qb[0], G(qb) + .3, qb[1], ry + Math.PI / 2); }   // 바퀴 2개(앞뒤 사이가 비어 자전거로 읽힌다)
            qb = P(i * 2.6, ub); gb = G(qb); ctx.n.box(.06, .16, 1.2, bc, qb[0], gb + .66, qb[1], ry + Math.PI / 2); } } }   // 프레임(색)
      else if (kind === 2 && first) { var qo = P(2.4, 0), go = G(qo); B.box(2.4, 2.6, 5.4, 0xdcd8cc, qo[0], go + 1.3, qo[1], ry); B.box(2.46, .75, 3.2, 0x5d7080, qo[0], go + 1.55, qo[1], ry); B.box(2.6, .14, 5.6, 0x8f9498, qo[0], go + 2.67, qo[1], ry);
        q = P(1.18, 2.1); B.box(.06, 1.9, .8, 0x7c8a92, q[0], go + .95, q[1], ry);
        var qc = P(-2.5, 0), gc = G(qc); B.box(2.44, 2.6, 6.06, [0x6f8fa0, 0xa8714e, 0x7f9a7a][sp % 3], qc[0], gc + 1.3, qc[1], ry);
        if (!low) for (j = 0; j < 3; j++) { q = P(-2.2 + j * 1.5, -6); B.box(1.1, .5 + (j % 2) * .4, 1.1, j % 2 ? 0x8a8f94 : 0x9a7a55, q[0], G(q) + .3 + (j % 2) * .2, q[1], ry); } }
      if (!low) for (i = -1; i <= 1; i += 2) { if (i < 0 && Math.floor((s - a) / 8) % 4 === 2) continue; var l = i * (hw + 1.25), f0 = P(l, 0), gf = G(f0);
        B.box(.04, .05, 8, 0x7d9184, f0[0], gf + 1.8, f0[1], ry); B.box(.04, .05, 8, 0x7d9184, f0[0], gf + .15, f0[1], ry);
        for (j = 0; j < 2; j++) { q = P(l, -4 + j * 4); B.box(.06, 1.8, .06, 0x7d9184, q[0], G(q) + .9, q[1], ry); } } } }
  // 노란 점자블록(경고형): 횡단보도 앞 보도 끝(연석 0.3m 안쪽, 깊이 0.6, 횡단보도 폭 4m) + 골목 횡단보도 양끝. 단색 띠, 보도 위 0.008
  function tactile(ctx) { if (low) return; var F = T.features, o = {}, TC = 0xcdb04e, sd, e;
    F.crosswalkS.forEach(function (cs) { if (cs < ctx.s0 || cs >= ctx.s1) return; var A = T.sample(cs - 2, {}), Bq = T.sample(cs + 2, {});
      for (sd = -1; sd <= 1; sd += 2) { var p = function (q, l) { var L = sd * (q.width / 2 + l); return [q.x + q.nx * L, q.y + .218, q.z + q.nz * L]; }; C.oq(ctx.p, TC, p(A, .3), p(Bq, .3), p(Bq, 1.2), p(A, 1.2), 0, 1, 0); } });
    F.intersections.forEach(function (x) { if (x.s < ctx.s0 || x.s >= ctx.s1) return; T.sample(x.s, o); var hw = o.width / 2, cw2 = x.crossWidth / 2;
      var p = function (l, d) { return [o.x + o.nx * l + o.tx * d, o.y + .218, o.z + o.nz * l + o.tz * d]; };
      for (sd = -1; sd <= 1; sd += 2) for (e = -1; e <= 1; e += 2) { var l0 = sd * (hw + 4.2), l1 = sd * (hw + 8.2), d0 = e * (cw2 + .3), d1 = e * (cw2 + .9); C.oq(ctx.p, TC, p(l0, d0), p(l1, d0), p(l1, d1), p(l0, d1), 0, 1, 0); } }); }
  // 고가 옆 뒷동네: 낮은 집·연립이 골목을 따라 빽빽한 주택가(텅 빈 회색 땅을 채운다). 집 한 채 약 20 삼각형, 청크에 합쳐 드로콜 0
  var TOWN = [58, 71, 88, 101, 118, 131], RC = [0x4d5864, 0x5b4f48, 0x6f7b84, 0x7d5a48, 0x55606a, 0x8a8f90];
  function town(ctx) { var el = T.features.elevated, B = ctx.p, a0 = el.s0 - 150, a1 = el.s1 + 150, sl = C.slots(), s, sd, k, i, step = low ? 24 : 12;
    for (s = Math.ceil(Math.max(ctx.s0, a0) / step) * step; s < Math.min(ctx.s1, a1); s += step) for (sd = -1; sd <= 1; sd += 2) for (k = 0; k < (low ? 3 : Q.density < 1 ? 4 : 6) + 3; k++) { var nk = k - (low ? 3 : Q.density < 1 ? 4 : 6), rA = Math.ceil((el.s0 + 200) / 20) * 20; if (nk >= 0 && sd > 0 && s > rA - 30 && s < rA + (nk < 2 ? 360 : 440)) continue; var r = JRD.rng(Math.floor(s) * 53 + k * 977 + (sd > 0 ? 7 : 0)), apt = r() < .12, w = apt ? 10.5 : 7 + r() * 3, d = apt ? 9 : 7.5 + r() * 2, v = (nk < 0 ? TOWN[k] : 17 + nk * 13) + r() * 2, cv = T.curvature(s); if (cv * sd > 0 && 1 / Math.abs(cv) < v + 6) continue;
        for (i = 0; i < sl.length; i++) { var q = sl[i]; if (q.side === sd && Math.abs(q.s - s) < q.w / 2 + w / 2 + 1 && v + d / 2 > q.v0 - 1 && v - d / 2 < q.v0 + q.d + 1 && q.type !== 'dan') break; } if (i < sl.length) continue;
        var O = C.frame(s), vv = sd * (O.hw + v), X = O.x + O.nx * vv, Z = O.z + O.nz * vv, hw = w / 2 + .5, hd = d / 2 + .5, cs = [[-hw, -hd], [hw, -hd], [hw, hd], [-hw, hd]], fx = function (a, b) { return X + O.tx * a + O.nx * b; }, fz = function (a, b) { return Z + O.tz * a + O.nz * b; }, ok = true;
        for (i = 0; i < 4; i++) if (!W.far(fx(cs[i][0], cs[i][1]), fz(cs[i][0], cs[i][1]), 0, nk < 0 ? 8 : 5)) ok = false; if (!ok || !C.dry(cs, fx, fz) || W.gy(X, Z) < -.3 || !W.take(X, Z, 4.6, 0)) continue;
        var y = W.gy(X, Z), n = apt ? 3 + (r() * 3 | 0) : 2, H = apt ? n * 2.8 + .4 : 5.4 + r() * .5, wc = HW[Math.floor(r() * HW.length)], rc = RC[Math.floor(r() * RC.length)], ry = Math.atan2(O.tx, O.tz), f;
        W.quad(B, r() < .5 ? 0x9a978c : 0x8b9874, fx(-hw - 1, -hd - 1), y + .06, fz(-hw - 1, -hd - 1), fx(-hw - 1, hd + 1), y + .06, fz(-hw - 1, hd + 1), fx(hw + 1, hd + 1), y + .06, fz(hw + 1, hd + 1), fx(hw + 1, -hd - 1), y + .06, fz(hw + 1, -hd - 1));
        B.surf(apt ? U.tile : r() < .5 ? U.siding : U.mortar); var wl = function (c, a0, b0, a1, b1, h0, h1) { W.quad(B, c, fx(a0, b0), y + h0, fz(a0, b0), fx(a1, b1), y + h0, fz(a1, b1), fx(a1, b1), y + h1, fz(a1, b1), fx(a0, b0), y + h1, fz(a0, b0)); }, A = w / 2, D = d / 2, cc = (O.nx * O.tz - O.nz * O.tx) > 0 ? 1 : -1, sg = -sd * cc;   // 벽 4면 + 도로 쪽 창만
        [[A, D, -A, D], [-A, D, -A, -D], [-A, -D, A, -D], [A, -D, A, D]].forEach(function (e) { if (cc > 0) wl(wc, e[2], e[3], e[0], e[1], 0, H); else wl(wc, e[0], e[1], e[2], e[3], 0, H); }); B.surf(U.glass);
        for (f = 0; f < n; f++) { var yb = apt ? .9 + f * 2.8 : 1 + f * 2.7, bz = -sd * (D + .04); wl(0x56636d, -sg * A * .7, bz, sg * A * .7, bz, yb, yb + 1.15); if (!low) for (i = -1; i <= 1; i += 2) { var ax = i * (A + .04), b0 = i * cc * D * .1, b1 = -i * cc * D * .5; wl(0x56636d, ax, b0, ax, b1, yb, yb + 1.05); if (Q.density >= 1) wl(0x4b565f, ax, i * cc * D * .72, ax, i * cc * D * .42, yb + .3, yb + 1.05); } }
        if (apt) { B.surf(0); vqd(B, 0xb9b7b0, [fx(-A, -D), y + H, fz(-A, -D)], [fx(A, -D), y + H, fz(A, -D)], [fx(A, D), y + H, fz(A, D)], [fx(-A, D), y + H, fz(-A, D)]); if (r() < .6) B.box(1.6, 1.6, 1.6, 0xd8d2bf, fx(w * .25, 0), y + H + 1, fz(w * .25, 0), ry); }
        else { B.surf(r() < .6 ? U.kawara : U.slate); var ov = .5, e0 = w / 2 + ov, e1 = d / 2 + ov, hr = d * .24, rl = r() < .5 ? w / 2 + ov : Math.max(.4, w / 2 - d * .35), yy = y + H - .05, ya = yy + hr;   // 박공 또는 우진각
          [[1, 1], [-1, -1]].forEach(function (g) { var a = g[0]; vqd(B, rc, [fx(-e0 * a, e1 * a), yy, fz(-e0 * a, e1 * a)], [fx(e0 * a, e1 * a), yy, fz(e0 * a, e1 * a)], [fx(rl * a, 0), ya, fz(rl * a, 0)], [fx(-rl * a, 0), ya, fz(-rl * a, 0)]); tri3(B, rl > w / 2 ? wc : rc, [fx(e0 * a, e1 * a), yy, fz(e0 * a, e1 * a)], [fx(e0 * a, -e1 * a), yy, fz(e0 * a, -e1 * a)], [fx(rl * a, 0), ya, fz(rl * a, 0)]); }); }
        B.surf(0); if (Q.density >= 1 && r() < .3) { var tq = [fx(hw + .6, (r() - .5) * d), fz(hw + .6, 0)]; JRD.TREE.add(r() < .5 ? 'zouki' : 'persim', tq[0], y, tq[1], r() * 6, .6, .55); } } }
  // 위를 보게 감아 넣는 삼각형·사각형
  function tri3(B, c, a, b, d) { var ux = b[0] - a[0], uz = b[2] - a[2], vx = d[0] - a[0], vz = d[2] - a[2]; if (uz * vx - ux * vz < 0) { var t = b; b = d; d = t; } W.tri(B, c, a[0], a[1], a[2], b[0], b[1], b[2], d[0], d[1], d[2]); }
  function vqd(B, c, a, b, d, e) { tri3(B, c, a, b, d); tri3(B, c, a, d, e); }
  var ICO = null;
  C.fill = function (ctx) { C.init(); var sl = C.slots(), i; for (i = 0; i < sl.length; i++) if (sl[i].s >= ctx.s0 && sl[i].s < ctx.s1) C.draw(ctx, sl[i]);
    C.furn(ctx); C.special(ctx); rivers(ctx); gate(ctx); rail(ctx); if (!ICO) ICO = new THREE.IcosahedronGeometry(1, 0); land(ctx); lots(ctx); under(ctx); tactile(ctx); deckSh(ctx); park(ctx); town(ctx); };
})();
