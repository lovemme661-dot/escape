// world_real.js — JRD.WReal: 실제 거리 코스 채우기. 실제 건물 윤곽(course_data.js) 자리에 WCity 의 건물을 세우고, 큰 건물·수도고속 고가·철도 고가·가로 시설은 여기서 만든다.
(function () {
  'use strict';
  var R = JRD.WReal = {}, W, T, Q, C, D, SF, low, hi, items = [], F = {}, sm = {}, HI = 10.6;   // HI: 고가 상판 아랫면 높이(m)
  JRD.WCity.hqs = function (B, c, a, b, d, e, y) { var P = [a, b, d, e], k, i, r = ((c >> 16) & 255) / 255, g = ((c >> 8) & 255) / 255, l = (c & 255) / 255; if ((b[1] - a[1]) * (d[0] - a[0]) - (b[0] - a[0]) * (d[1] - a[1]) < 0) P = [a, e, d, b]; for (k = 0; k < 6; k++) { i = P[[0, 1, 2, 0, 2, 3][k]]; B.p.push(i[0], y, i[1]); B.n.push(0, 1, 0); B.c.push(r, g, l); } };
  function wrap(s) { var L = T.length; return ((s % L) + L) % L; }
  function fr(s) { if (typeof s === 'object') { F.x = s.x; F.y = s.y; F.z = s.z; F.tx = s.tx; F.tz = s.tz; F.nx = s.tz; F.nz = -s.tx; F.hw = 10; F.ry = Math.atan2(s.tx, s.tz); return F; } T.sample(wrap(s), sm); F.x = sm.x; F.y = sm.y; F.z = sm.z; F.tx = sm.tx; F.tz = sm.tz; F.nx = sm.nx; F.nz = sm.nz; F.hw = sm.width / 2; F.ry = Math.atan2(sm.tx, sm.tz); F.zone = sm.zone; return F; }
  function X(l, d) { return F.x + F.nx * l + F.tx * (d || 0); } function Z(l, d) { return F.z + F.nz * l + F.tz * (d || 0); }
  function bx(B, w, h, d, c, l, y, u) { B.box(w, h, d, c, X(l, u), F.y + y, Z(l, u), F.ry); }   // w = 옆 방향, d = 진행 방향
  function cy(B, r0, r1, h, n, c, l, y, u) { B.cyl(r0, r1, h, n, c, X(l, u), F.y + y, Z(l, u)); }

  R.setup = function (w) {
    W = w; T = JRD.track; Q = w.Q; C = JRD.WCity; D = JRD.DIM; SF = JRD.SURF; low = Q.density < .5; hi = Q.density > .9; W.city = true; W.waterY = null;
    W.cityTcol = function (zone, aw, w2, y, ny, n, n2, o) { var e = aw - w2 / 2, k = .45 + n * .06, g = e < 30 ? 1 : .92; o[0] = k * g; o[1] = k * g * .995; o[2] = k * g * .975; };   // 건물 사이 바닥: 옅은 아스팔트·콘크리트
    // WCity 건물 그리기를 빌려 쓴다: 자기 코스 배치는 비우고 틀(frame)만 바꿔 끼운다
    var zr = W.zr, zn = W.zones, ix = T.features.intersections, pre = C.pre, i2 = C.init2; W.zr = function () { return { s0: 0, s1: 0 }; }; W.zones = []; T.features.intersections = []; C.pre = C.init2 = null;
    C.signals = []; C.init(); W.zr = zr; W.zones = zn; T.features.intersections = ix; C.pre = pre; C.init2 = i2;
    items = JRD.realData.bld.filter(function (b) { return Math.min(b[3], b[4]) > 3.4; }).map(function (b, i) { var c = Math.cos(b[2]), s = Math.sin(b[2]), e = { x: b[0] - s * b[4] / 2, z: b[1] + c * b[4] / 2, cx: b[0], cz: b[1], tx: c, tz: s, w: b[3], d: b[4], h: b[5], f: b[6], i: i }; e.s = T.locate(b[0], b[1]).s; return e; });
    infill();
    // 이웃 옆벽: 붙어 있는 이웃의 높이만큼은 옆벽이 가려진다
    items.forEach(function (e) { e.hm = nb(e, -1); e.hp = nb(e, 1); });
  };
  // 빈터 메우기: 지도 자료에 건물이 없는 길가 틈을 폭 5~9m 잡거빌딩으로 채운다(도쿄 큰길처럼 빈틈없이). 코인 주차장은 몇 곳만 남긴다
  function infill() { LOTS = null; var L = lots(), keep = [], r = JRD.rng(2027), kc = 0;
    L.forEach(function (l, i) { var len = l.n * 4; if (len <= 28 && i % 5 === 2 && kc < 5) { kc++; l.k = 'coin'; keep.push(l); return; }
      var a = l.s - 1.6, end = l.s + len + 1.6, last = 0; while (end - a > 4.6) { var w = 6.4 + r() * 6; if (end - a - w < 4.6) w = Math.min(12.4, end - a); fr(a + w / 2); var un = F.zone === 'under' || T.sample(wrap(a + w / 2), sm).zone === 'under', off = F.hw + (un ? 6.1 : 4.7), d = Math.min(13, l.d - .6), sd = l.sd, tx = F.tx * sd, tz = F.tz * sd, x0 = X(sd * off), z0 = Z(sd * off), ok = false, e;
        for (; d >= 5.5 && !ok; d -= 1.5) { e = { x: x0, z: z0, cx: x0 + tz * d / 2, cz: z0 - tx * d / 2, tx: tx, tz: tz, w: w, d: d, f: 1, i: items.length, s: wrap(a + w / 2), add: 1 }; ok = true;
          for (var u = -1; u <= 1 && ok; u += .5) for (var v = 0; v <= 1 && ok; v += .25) { var px = x0 + tx * u * (w / 2 - .3) + tz * (d * v + .1), pz = z0 + tz * u * (w / 2 - .3) - tx * (d * v + .1); if (occ(e, px, pz) || Math.abs(T.locate(px, pz).lat) < F.hw + 3.6) ok = false; } }
        if (ok) { var n = w < 6.4 ? 4 + Math.floor(r() * 5) : 2 + Math.floor(r() * 6); if (n === last) n += n > 4 ? -1 : 2; last = n; e.h = 4.2 + n * 3.5; items.push(e); } a += w + .12; } });
    // 새 건물 뒤로 정면이 통째로 가려진 건물은 단순한 상자로 그린다
    items.forEach(function (e) { if (e.add || e.w > 19 || e.d > 30 || e.h > 44) return; var lo = 1e9, u; for (u = -.4; u <= .41; u += .4) { var m = 0; [1.5, 4, 8].forEach(function (o) { m = Math.max(m, occ(e, e.x + e.tx * u * e.w - e.tz * o, e.z + e.tz * u * e.w + e.tx * o)); }); lo = Math.min(lo, m); } if (lo > 3) e.cov = lo; });
    LOTS = keep; R.lots = keep; }
  function nb(e, d) { var x = e.x + e.tx * d * (e.w / 2 + .8) + e.tz * 2, z = e.z + e.tz * d * (e.w / 2 + .8) - e.tx * 2, i, q, u, v; for (i = 0; i < items.length; i++) { q = items[i]; if (q === e) continue; u = (x - q.cx) * q.tx + (z - q.cz) * q.tz; v = (x - q.cx) * -q.tz + (z - q.cz) * q.tx; if (Math.abs(u) < q.w / 2 && Math.abs(v) < q.d / 2) return q.h; } return 0; }
  // 이미 넣은 정점을 dy 만큼 올린다(땅 높이 맞추기)
  var KEY = ['p', 'd', 'g', 'c', 'n', 't', 'tg'];
  function lift(ctx, fn, dy) { var n = KEY.map(function (k) { return ctx[k].p.length; }), i, j, a; fn(); for (i = 0; i < KEY.length; i++) { a = ctx[KEY[i]].p; for (j = n[i] + 1; j < a.length; j += 3) a[j] += dy; } }
  var KS = ['zak', 'zak', 'kan', 'zak', 'pen', 'zak', 'hot', 'zak', 'off'], KM = ['off', 'zak', 'man', 'off', 'hot', 'off', 'zak'];
  function building(ctx, e) {
    var O, of = C.frame, n = Math.max(1, Math.round((e.h - 4.2) / 3.5)), y = Math.min(W.gy(e.x, e.z), W.gy(e.x + e.tx * e.w * .4, e.z + e.tz * e.w * .4), W.gy(e.x - e.tx * e.w * .4, e.z - e.tz * e.w * .4)) + .1, B = ctx.c;
    O = of(0); C.frame = function () { O.x = e.x; O.z = e.z; O.tx = e.tx; O.tz = e.tz; O.nx = e.tz; O.nz = -e.tx; O.hw = 0; O.y = 0; O.zone = 'downtown'; return O; };
    SF.dy = y; lift(ctx, function () {
      if (e.w > 19 || e.d > 30 || e.h > 44) big(ctx, e, n);
      else { var k = e.w < 5.4 ? (n > 3 ? 'pen' : 'kan') : e.w < 9.5 ? KS[e.i % KS.length] : n < 3 ? 'zak' : KM[e.i % KM.length]; if (k === 'kan') n = Math.min(n, 2); if (k === 'hot' && n < 5) k = 'zak'; n = Math.min(n, 15);
        C.draw(ctx, { s: 0, w: e.w - .25, side: 1, v0: 0, d: e.d, n: n, seed: e.i * 7919 + 13, type: e.cov ? 'back' : e.f ? 'bld' : low ? 'back' : 'bld', kind: k, idx: e.i, hm: e.hm, hp: e.hp }); }
      screens(ctx, e);
      B.surf(SF.concrete); B.box(e.w - .3, 3, e.d - .1, 0x8f8f8a, e.cx, -1.52, e.cz, Math.atan2(-e.tz, e.tx)); B.surf(0);   // 기초(비탈 아래쪽 틈 막기)
    }, y); SF.dy = 0;
    C.frame = of;
  }
  // ── 큰 건물(백화점·유리 고층·사무동) ── 면마다 층 띠와 세로 기둥
  var GLS = [0x3d5260, 0x46606c, 0x33464f, 0x54707c], WAL = [0xe6e2d8, 0xd2d5d5, 0xd8c4a6, 0xf0ede5, 0xa9a7a0, 0xb98f74, 0xc9cfd2, 0xe0d2ba, 0x8c7468], SG = ['h_drug', 'h_hon', 'h_denki', 'h_karaoke', 'h_megane', 'h_izakaya', 'h_100', 'h_hotel', 'h_yakiniku', 'h_kissa'], VG = ['v_karaoke', 'v_izakaya', 'v_yakiniku', 'v_manga', 'v_eikaiwa', 'v_ramen', 'v_sushi', 'v_hotel'];
  function faces(e) { var a = e.tx, b = e.tz, h = e.w / 2, k = e.d / 2, nx = -b, nz = a, P = function (u, v) { return [e.cx + a * u + nx * v, e.cz + b * u + nz * v]; };   // 바깥에서 볼 때 왼 → 오른쪽
    return [[P(-h, k), P(h, k), nx, nz, e.w, 1], [P(h, k), P(h, -k), a, b, e.d, 0], [P(h, -k), P(-h, -k), -nx, -nz, e.w, 0], [P(-h, -k), P(-h, k), -a, -b, e.d, 0]]; }
  function q(B, c, f, u0, u1, y0, y1, o) { var L = f[4], x = f[0][0], z = f[0][1], ax = (f[1][0] - x) / L, az = (f[1][1] - z) / L; x += f[2] * o; z += f[3] * o; var A = [x + ax * u0, z + az * u0], E = [x + ax * u1, z + az * u1]; W.quad(B, c, A[0], y0, A[1], E[0], y0, E[1], E[0], y1, E[1], A[0], y1, A[1]); }
  // 창·가게는 surf.js 의 그림 무늬 한 장씩(면마다 사각형 1개) + 앞으로 나온 것(차양·입구 지붕·간판·기둥)만 도형
  function occ(e, x, z) { for (var i = 0; i < items.length; i++) { var t = items[i], dx = x - t.cx, dz = z - t.cz; if (t !== e && Math.abs(dx * t.tx + dz * t.tz) < t.w / 2 && Math.abs(dz * t.tx - dx * t.tz) < t.d / 2) return t.h; } return 0; }
  function pq(B, k, c, f, u0, u1, y0, y1, o) { var L = f[4], x = f[0][0] + (f[1][0] - f[0][0]) * u0 / L, z = f[0][1] + (f[1][1] - f[0][1]) * u0 / L; B.surf(SF.at(k, x, y0, z, f[2], f[3])); q(B, c, f, u0, u1, y0, y1, o); B.surf(0); }   // 왼쪽 아래에 맞춘 그림
  function slab(B, c, f, u0, u1, y0, y1, o0, o1) { var u = (u0 + u1) / 2, x = f[0][0] + (f[1][0] - f[0][0]) * u / f[4], z = f[0][1] + (f[1][1] - f[0][1]) * u / f[4], o = (o0 + o1) / 2; B.box(u1 - u0, y1 - y0, o1 - o0, c, x + f[2] * o, (y0 + y1) / 2, z + f[3] * o, Math.atan2(f[2], f[3])); }
  function sgn(ctx, nm, f, u, y, w, h, o, lit) { var k = u / f[4]; (lit ? ctx.tg : ctx.t).quad(nm, w, h, f[0][0] + (f[1][0] - f[0][0]) * k + f[2] * o, y, f[0][1] + (f[1][1] - f[0][1]) * k + f[3] * o, Math.atan2(f[2], f[3])); }
  var SHOPS = [['h_drug', 'sGoods', 0xe9452c], ['h_kissa', 'sCafe', 0x5a3a22], ['h_megane', 'sWear', 0xf4f4f0], ['h_hon', 'sGoods', 0x1f55a5], ['h_izakaya', 'sCafe', 0x2a2320], ['h_100', 'sGoods', 0xf4c81e], ['h_hana', 'sWear', 0xfbe6ee], ['h_denki', 'sGoods', 0xf4f4f0], ['h_pan', 'sCafe', 0xf0dcae], ['h_yakiniku', 'sCafe', 0x1a1a1a], ['h_kusuri', 'sGoods', 0xf4f4f0], ['h_clean', 'sLobby', 0xe9f4fb], ['h_fudosan', 'sLobby', 0xf4c81e], ['h_shokudo', 'sCafe', 0xf3efe2]];
  // 1층: 약 6m 칸마다 가게(유리 안쪽 그림 + 간판 띠 + 차양) 또는 건물 입구(돌 틀 + 튀어나온 지붕)
  function ground(ctx, e, f, r, idx, wc, G, lob) { var B = ctx.c, L = f[4], n = Math.max(1, Math.round((L - .8) / 6.2)), w = (L - .8) / n, i, u0, u1, S, en = lob < 0 ? -1 : lob % n, dk = JRD.shade(wc, .62);
    B.surf(SF.tileBig); q(B, dk, f, 0, L, 0, G, .03); B.surf(0);
    for (i = 0; i < n; i++) { u0 = .4 + i * w + .28; u1 = u0 + w - .56;
      if (i === en) { pq(B, SF.sLobby, 0xffffff, f, u0 + .5, u1 - .5, .12, Math.min(3.5, G - 1), .08); if (!low) { slab(B, 0xd9dad6, f, u0 + .1, u1 - .1, G - 1.15, G - .85, 0, 1.7); slab(B, 0xb9bbb8, f, u0 + .14, u0 + .36, .1, G - 1.15, 1.35, 1.57); slab(B, 0xb9bbb8, f, u1 - .36, u1 - .14, .1, G - 1.15, 1.35, 1.57); } continue; }
      S = SHOPS[(idx * 5 + i * 3) % SHOPS.length]; pq(B, SF[S[1]], 0xffffff, f, u0, u1, .1, G - 1.15, .08); q(B, S[2], f, u0 - .1, u1 + .1, G - 1.1, G - .1, .2); sgn(ctx, S[0], f, (u0 + u1) / 2, G - .6, Math.min(3.6, w - .8), Math.min(3.6, w - .8) / 4, .24, i & 1);
      if (!low) { slab(B, S[2], f, u0 - .1, u1 + .1, G - 1.1, G - .1, .02, .19); if (r() < .45) { var a = r() < .5 ? 0x8a3a30 : r() < .5 ? 0x2f5a48 : 0xd8cfb8, P = function (u, o, y) { return [f[0][0] + (f[1][0] - f[0][0]) * u / L + f[2] * o, y, f[0][1] + (f[1][1] - f[0][1]) * u / L + f[3] * o]; }, A = P(u0, 1.05, 2.6), E = P(u1, 1.05, 2.6), C1 = P(u1, .1, 3.15), D1 = P(u0, .1, 3.15); W.quad(B, a, A[0], A[1], A[2], E[0], E[1], E[2], C1[0], C1[1], C1[2], D1[0], D1[1], D1[2]); q(B, JRD.shade(a, .85), f, u0, u1, 2.4, 2.6, 1.05); } } } }
  // 雑居ビル 다움: 모서리마다 층층이 쌓은 세로 간판(양면) + 층마다 창에 붙인 가게 이름판. 간판은 네모 1장(삼각형 2)이라 거의 공짜
  var WS = ['h_shika', 'h_juku', 'h_karaoke', 'h_izakaya', 'h_megane', 'h_riyo', 'h_fudosan', 'h_yakiniku', 'h_kissa', 'h_hon', 'h_sushi', 'h_ramen', 'h_soba', 'h_kusuri'];
  function adorn(ctx, e, f, y1, H, st, k) { var L = f[4], ax = (f[1][0] - f[0][0]) / L, az = (f[1][1] - f[0][1]) / L, a = Math.atan2(f[2], f[3]), nb = L > 13 ? 2 : 1, i, j, top = Math.min(H - 1.2, y1 + (st === 1 ? 9 : 17)), r = JRD.rng(e.i * 13 + k * 7 + 5);
    for (i = 0; i < nb; i++) { var u = i ? .5 : L - .5, bw = 1.15, x = f[0][0] + ax * u + f[2] * (.25 + bw / 2), z = f[0][1] + az * u + f[3] * (.25 + bw / 2), y = y1 - .2 + r() * 1.2, n = 0, col = r() < .4;   // col: 층별 안내판(가로 이름판을 한 층씩)
      var y0 = y; while (y + 1 < top && n < 12) { var h = col ? 1.15 : bw * 4, nm = col ? WS[(e.i * 3 + n * 5 + i * 2) % WS.length] : VG[(e.i * 5 + n * 3 + i * 4 + k) % VG.length]; if (y + h > top) break; for (j = -1; j <= 1; j += 2) ctx.t.quad(nm, col ? bw : bw, col ? .9 : h - .06, x + ax * j * .14, y + h / 2, z + az * j * .14, a + j * Math.PI / 2); y += h; n++; if (!col && n > 2) break; }
      if (n) slab(ctx.c, col ? 0xf0efe8 : 0x4a4d50, f, u - .12, u + .12, y0 - .08, y + .05, .22, .29 + bw); }
    if (st === 1 || H > 60) return; var bays = Math.floor((L - 2.4) / 3.4), fl; for (fl = 0; fl < 3; fl++) for (i = 0; i < bays; i++) if (r() < (fl ? .3 : .55) && y1 + fl * 3.6 + 1.6 < H) { var w = 2.7; sgn(ctx, WS[(e.i * 7 + fl * 5 + i * 3) % WS.length], f, 1.2 + (i + .5) * (L - 2.4) / bays, y1 + fl * 3.6 + .75, w, w / 4, .12, fl === 0 && i & 1); } }
  function big(ctx, e, n) {
    var B = ctx.c, r = JRD.rng(e.i * 31 + 7), H = e.h, FS = faces(e), st = H > 60 ? 0 : e.w * e.d > 1100 && H < 45 ? 1 : 2, wc = WAL[(e.i * 5 + 1) % WAL.length], i, j, f, G = 4.7, m = Math.max(1, Math.floor((H - G - .9) / 3.6)), y1 = G + .7, yT = y1 + m * 3.6, ST2 = ['fPair', 'fBand', 'fFin', 'fCurt'], fk = st === 0 ? ['fCurt', 'fFin', 'fCurt'][e.i % 3] : ST2[(e.i * 3 + (e.i >> 2)) % 4], bay = fk === 'fPair' ? 3.2 : 1.6, best = -9, road = 0, sf = e.i & 1 ? SF.tile : SF.tileBig, L;
    if (H - yT > 2.2) { y1 += .9; yT += .9; }
    for (i = 0; i < 4; i++) { f = FS[i]; L = f[4]; var mx = (f[0][0] + f[1][0]) / 2, mz = (f[0][1] + f[1][1]) / 2, hid = Math.max(occ(e, mx + f[2] * 2.5, mz + f[3] * 2.5), Math.min(occ(e, mx + f[2] * 7, mz + f[3] * 7), 12)), lt = T.locate(mx + f[2] * 4, mz + f[3] * 4), dr = Math.abs(lt.lat), xq = scr(), nr = i === 0 || !hid && (dr < 30 || xq && Math.abs(mx - xq.x) + Math.abs(mz - xq.z) < 85);
      var wt = function (a, b, c, d) { if (b - a > .02 && d - c > .02) { B.surf(sf); q(B, wc, f, a, b, c, d, 0); B.surf(0); } }, h0 = hid && hid < H ? hid - 1 : 0; if (hid >= H - 4) { wt(0, L, h0, H + 1); continue; }
      var gr = nr && !hid || i === 0; if (gr) h0 = Math.max(h0, G - .02);   // 벽은 창·1층이 덮는 곳을 빼고 칠한다(두 번 칠하지 않게)
      if (gr) ground(ctx, e, f, r, e.i + i * 2, wc, G, i === 0 ? e.i : -1);
      // 위층 창: 옆 건물에 가려진 층은 뺀다
      var sk = hid ? Math.ceil(Math.max(0, hid - y1) / 3.6) : 0, nb1 = Math.floor((L - .7) / bay), w = nb1 * bay, u0 = (L - w) / 2; if (sk >= m || nb1 < 1) { wt(0, L, h0, H + 1); continue; } if (st === 1) wt(0, L, h0, H + 1); else { var ya = Math.max(h0, y1 + sk * 3.6); wt(0, L, h0, ya); wt(0, L, yT, H + 1); wt(0, u0, ya, yT); wt(u0 + w, L, ya, yT); }
      if (st === 1) { // 백화점: 창 없는 판벽 + 유리 계단실 + 아래쪽 진열창 층 + 세로 현수막
        var ug = Math.max(1, Math.min(4, Math.floor(L / 11))) * 1.6, c0 = e.i & 1 ? L * .18 : L * .66; pq(B, SF.fCurt, 0xffffff, f, c0, c0 + ug, y1, yT, .06); if (!low) { slab(B, wc, f, c0 - .35, c0, y1 - .3, yT + .3, 0, .5); slab(B, wc, f, c0 + ug, c0 + ug + .35, y1 - .3, yT + .3, 0, .5); }
        pq(B, SF.fBand, 0xf4f4f0, f, u0, u0 + w, y1, y1 + 3.6, .04); if (!low) for (j = 2; j < m; j++) q(B, JRD.shade(wc, .8), f, 0, L, y1 + j * 3.6 - .09, y1 + j * 3.6 + .09, .03);
        if (nr && !hid && H > 17) for (j = 0; j < (L > 30 ? 3 : 2); j++) { var ub = L * (e.i & 1 ? .46 + j * .17 : .12 + j * .17), hb = Math.min(H - y1 - 6, 10); if (ub > L - 2) break; q(B, 0x3a3d40, f, ub - hb / 8 - .12, ub + hb / 8 + .12, y1 + 4.28, y1 + 4.52 + hb, .12); sgn(ctx, VG[(e.i * 3 + j * 2) % VG.length], f, ub, y1 + 4.4 + hb / 2, hb / 4, hb, .14); }
      } else { pq(B, SF[fk], fk === 'fCurt' ? JRD.shade(0xffffff, .92 + r() * .08) : wc, f, u0, u0 + w, y1 + sk * 3.6, yT, .05);
        if (nr && !low && st === 2) { var pn = fk === 'fPair' ? 1 : e.i % 3 === 0 ? 4 : 0; for (j = 0; pn && j <= nb1; j += pn) slab(B, JRD.shade(wc, .93), f, u0 + j * bay - .28, u0 + j * bay + .28, y1 - .2, yT + .2, 0, .32); } }
      if (nr && !hid && H > 12) adorn(ctx, e, f, y1, H, st, i);
      if (nr) { slab(B, JRD.shade(wc, 1.06), f, 0, L, G - .05, G + .4, 0, .45); slab(B, JRD.shade(wc, .9), f, 0, L, H + .5, H + 1.05, 0, .28); } }
    B.surf(SF.concrete); var P = FS; C.hqs(B, 0x8f918e, P[0][0], P[1][0], P[2][0], P[3][0], H + .4); B.surf(0);
    var ry = Math.atan2(-e.tz, e.tx), v = r(); B.surf(SF.concrete); B.box(e.w * (.25 + v * .25), 3.4, e.d * .3, 0xb5b7b4, e.cx + e.tx * e.w * (v - .5) * .4, H + 2.1, e.cz + e.tz * e.w * (v - .5) * .4, ry); B.surf(0); if (!low) for (j = 0; j < 3 + e.i % 3; j++) B.box(2.2, 1.7, 1.6, 0xc9cbc8, e.cx + e.tx * (j * 2.8 - 5) - e.tz * e.d * .3, H + 1.2, e.cz + e.tz * (j * 2.8 - 5) + e.tx * e.d * .3, ry);
    if (H < 60 && e.f && e.i % 3 !== 1) { f = FS[0]; var hh = Math.min(H * .45, 9), w4 = Math.min(f[4] * .5, 11), a = Math.atan2(f[2], f[3]);   // 옥상 광고판·모서리 세로 간판
      if (st === 1) { slab(B, 0x3a3d40, f, f[4] * .5 - w4 / 2 - .2, f[4] * .5 + w4 / 2 + .2, H - 3.4 - w4 / 8, H - 3 + w4 / 8, .05, .36); sgn(ctx, SG[e.i % SG.length], f, f[4] * .5, H - 3.2, w4, w4 / 4, .4, true); }
      else { slab(B, 0x3a3d40, f, f[4] - 1.9, f[4] - 1.6, H * .5 + 1 - hh / 2, H * .5 + 1 + hh / 2, .1, .3 + hh / 4); [1, -1].forEach(function (s) { var k = 1 - 1.75 / f[4], o = .2 + hh / 8, x = f[0][0] + (f[1][0] - f[0][0]) * k, z = f[0][1] + (f[1][1] - f[0][1]) * k, ax = (f[1][0] - f[0][0]) / f[4], az = (f[1][1] - f[0][1]) / f[4]; ctx.t.quad(VG[e.i % VG.length], hh / 4, hh, x + f[2] * o + ax * s * .17, H * .5 + 1, z + f[3] * o + az * s * .17, a + s * Math.PI / 2); }); } }
  }
  // 스크램블을 보는 큰 건물: 대형 전광판 + 옥상 광고판. 그림은 ads.js, 화면은 코스 전체가 메쉬 1개. 9초마다 다음 광고로 바뀐다(한 화면씩 차례로, 번쩍이지 않게)
  var SCR = [], scrM = null, scrT = 0, scrK = 0;
  function ad(e, f, u0, u1, y0, y1, o) { var L = f[4], P = function (u) { return [f[0][0] + (f[1][0] - f[0][0]) * u / L + f[2] * o, f[0][1] + (f[1][1] - f[0][1]) * u / L + f[3] * o]; }, A = P(u0), E = P(u1), y = SF.dy || 0; SCR.push([A[0], y0 + y, A[1], E[0], y0 + y, E[1], E[0], y1 + y, E[1], A[0], y1 + y, A[1], SCR.length * 3 + e.i]); }
  function frame(B, f, u0, u1, y0, y1) { slab(B, 0x1d2022, f, u0 - .3, u1 + .3, y0 - .3, y1 + .3, 0, .5); if (!low) { slab(B, 0x74797c, f, u0 - .5, u1 + .5, y0 - .62, y0 - .5, 0, 1.15); slab(B, 0x4a4e51, f, u0 - .42, u1 + .42, y1 + .3, y1 + .42, 0, .72); for (var i = 0; i <= 4; i++) { var u = u0 + (u1 - u0) * i / 4; slab(B, 0x74797c, f, u - .04, u + .04, y0 - .5, y0 - .3, .05, 1.05); } } }
  function screens(ctx, e) { var x = scr(); if (!x || e.h < 20) return; var dx = x.x - e.cx, dz = x.z - e.cz, d = Math.sqrt(dx * dx + dz * dz); if (d > 95) return; var FS = faces(e), b = -9, f = null, i, k, B = ctx.c;
    for (i = 0; i < 4; i++) { k = (FS[i][2] * dx + FS[i][3] * dz) / d; if (k > b) { b = k; f = FS[i]; } }
    var L = f[4], w = Math.min(L * .74, 17), h = w * .5625, u = (L - w) / 2, y = Math.min(e.h - h - 2, 10.5); if (y < 6) return; frame(B, f, u, u + w, y, y + h); ad(e, f, u, u + w, y, y + h, .53);
    if (y + h + 9 < e.h) { h = 5; w = Math.min(h / .5625, L - 2); h = w * .5625; k = L > w * 2 + 3 ? 2 : 1; for (i = 0; i < k; i++) { u = L / 2 + (k > 1 ? (i - .5) * (w + .8) : 0) - w / 2; y = e.h - .9 - h; frame(B, f, u, u + w, y, y + h); ad(e, f, u, u + w, y, y + h, .53); } } }
  function mkScreens(scene) { if (scrM && scrM.parent) { scrM.parent.remove(scrM); scrM.geometry.dispose(); } scrM = null; if (!SCR.length) return; JRD.ADS.init(); var n = SCR.length, p = new Float32Array(n * 12), uv = new Float32Array(n * 8), id = [], i, j; for (i = 0; i < n; i++) { for (j = 0; j < 12; j++) p[i * 12 + j] = SCR[i][j]; id.push(i * 4, i * 4 + 1, i * 4 + 2, i * 4, i * 4 + 2, i * 4 + 3); }
    var g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setIndex(id); g.computeBoundingSphere(); scrM = new THREE.Mesh(g, JRD.ADS.mat); scrM.matrixAutoUpdate = false; scrM.name = 'ads'; scene.add(scrM); R.screens = scrM; scrT = scrK = 0; for (i = 0; i < n; i++) setAd(i); }
  function setAd(i) { var r = JRD.ADS.rect(SCR[i][12]), a = scrM.geometry.attributes.uv; [r[0], r[1], r[2], r[1], r[2], r[3], r[0], r[3]].forEach(function (v, k) { a.array[i * 8 + k] = v; }); a.needsUpdate = true; }
  function turnAds(dt) { if (!scrM) return; scrT += dt; if (scrT < 9 / SCR.length) return; scrT = 0; scrK = (scrK + 1) % SCR.length; SCR[scrK][12]++; setAd(scrK); }
  function bxr(B, c, e, w, d, h, y) { B.box(w, h, d, c, e.cx, y + h / 2, e.cz, Math.atan2(-e.tz, e.tx)); }
  var SX = null; function scr() { if (SX) return SX; T.features.intersections.forEach(function (x) { if (x.scramble) { T.sample(x.s, sm); SX = { x: sm.x, z: sm.z, s: x.s }; } }); return SX; }
  // 먼 고층(스카이라인): 창 무늬는 큰 칸(12.8×14.4m)·낮은 대비, 아래층 받침·기계실 띠·꼭대기 물림
  function sky(ctx) { JRD.realData.sky.forEach(function (k, i) { var s = T.locate(k[0], k[1]).s; if (s < ctx.s0 || s >= ctx.s1) return; var c = Math.cos(k[4]), n = Math.sin(k[4]), e = { cx: k[0], cz: k[1], tx: c, tz: n, w: k[2], d: k[3], h: Math.min(k[5], 230), i: i }; if (T.locate(k[0], k[1]).lat === 0) return; block(ctx.c, e, T.realDem(k[0], k[1]), true); }); }
  var TW = ['tGlass', 'tFin', 'tGrid', 'tBand'], TC = [0xffffff, 0xcfc9bd, 0xbfc6ca, 0xddd6c8, 0xa9aeb2, 0xc4b29c, 0xe2e0d8];
  function block(B, e, y0, tall) { var FS = faces(e), j, H = e.h, i = e.i, wc = TC[1 + i % 6], kd = TW[i % 4], ry = Math.atan2(-e.tz, e.tx), G = tall ? 9 : 4.6, m = Math.max(1, Math.floor((H - G - 1.4) / 3.6)), top = y0 + G + m * 3.6, mid = tall && H > 90 ? Math.round(m * .55) * 3.6 : 0;
    for (j = 0; j < 4; j++) { var f = FS[j], L = f[4], w = Math.max(1, Math.floor((L - 1) / 1.6)) * 1.6, u = (L - w) / 2; B.surf(SF.tileBig); q(B, wc, f, 0, L, y0 - 3, y0 + G, 0); q(B, wc, f, 0, L, top, y0 + H, 0); q(B, wc, f, 0, u, y0 + G, top, 0); q(B, wc, f, L - u, L, y0 + G, top, 0); B.surf(0);
      pq(B, SF[kd], i % 4 ? wc : 0xf4f8fa, f, u, L - u, y0 + G, top, 0); if (tall) { q(B, JRD.shade(wc, .5), f, .8, L - .8, y0 + .6, y0 + G - 1.2, .06); if (mid) q(B, JRD.shade(wc, .62), f, u, L - u, y0 + G + mid, y0 + G + mid + 3.6, .08); q(B, JRD.shade(wc, .72), f, 1, L - 1, top + .4, Math.max(top + .8, y0 + H - .8), .06); } }
    B.surf(0); C.hqs(B, 0x8b8d8a, FS[0][0], FS[1][0], FS[2][0], FS[3][0], y0 + H); if (tall) { B.surf(SF.tileBig); B.box(e.w * .62, 6, e.d * .62, JRD.shade(wc, .9), e.cx, y0 + H + 3, e.cz, ry); B.surf(0); if (i % 3 === 0) B.box(.35, 16, .35, 0xb9bcbc, e.cx, y0 + H + 13, e.cz, ry); } else { B.surf(SF.concrete); B.box(e.w * .3, 2.8, e.d * .34, 0xb3b5b1, e.cx + e.tx * e.w * .2, y0 + H + 1.4, e.cz + e.tz * e.w * .2, ry); B.surf(0); } }
  // 거리 뒤편: 지도 자료에 없는 빈 땅(하얗게 비어 보이던 곳)을 싼 뒷건물로 메운다. 지어낸 건물이다
  var BK = null; function backs() { if (BK) return BK; BK = []; var r = JRD.rng(515), x0 = scr(), s, sd, v, i; function hit(x, z, R0) { for (var k = 0; k < items.length; k++) { var t = items[k], dx = x - t.cx, dz = z - t.cz; if (Math.abs(dx * t.tx + dz * t.tz) < t.w / 2 + R0 && Math.abs(dz * t.tx - dx * t.tz) < t.d / 2 + R0) return 1; } for (k = 0; k < BK.length; k++) if (Math.abs(BK[k].cx - x) + Math.abs(BK[k].cz - z) < 27) return 1; return JRD.realData.sky.some(function (q) { return Math.abs(q[0] - x) + Math.abs(q[1] - z) < q[2] / 2 + q[3] / 2 + 22; }); }
    for (s = 6; s < T.length; s += 21) for (sd = -1; sd <= 1; sd += 2) for (v = 34; v < 150; v += 23) { var j = r(), k2 = r(), h0 = r(); if (low && v > 85) continue; if (Math.abs(railAt().s - s) < 26) continue; if (T.features.intersections.some(function (x) { return Math.abs(x.s - s) < x.crossWidth / 2 + 13; }) && v < 75) continue; if (x0 && sd < 0 && s > x0.s - 6 && s < x0.s + 70 && v < 62) continue; fr(s + j * 5); var o = sd * (F.hw + v + k2 * 6), x = X(o), z = Z(o), w = 13 + j * 7, d = 12 + k2 * 6; if (hit(x, z, 10.5) || Math.abs(T.locate(x, z).lat) < F.hw + 24) continue;
      BK.push({ cx: x, cz: z, tx: F.tx, tz: F.tz, w: w, d: d, h: 9 + h0 * h0 * 30 + v * .06, i: BK.length * 5 + (j * 7 | 0), s: wrap(s) }); } return BK; }
  function back(ctx) { backs().forEach(function (e) { if (e.s >= ctx.s0 && e.s < ctx.s1) block(ctx.c, e, W.gy(e.cx, e.cz) - T.realDip(e.cx, e.cz, e.s), false); }); }

  // 코스가 꺾이는 곳 너머로 실제 노선을 따라 이어지는 고가(동·서 끝)
  var EXT = null; function exts() { if (EXT) return EXT; var z = W.zr('under'); function mk(s, P) { fr(s); var y = F.y, p = { x: F.x, z: F.z, tx: F.tx, tz: F.tz, y: y }, O = [], i, j, L = []; P.forEach(function (q) { L.push({ x: q[0], z: q[1] }); }); var A = [p], c = p; for (i = 0; i < L.length; i++) { var dx = L[i].x - c.x, dz = L[i].z - c.z, l = Math.sqrt(dx * dx + dz * dz), n = Math.max(1, Math.round(l / 10)); for (j = 1; j <= n; j++) A.push({ x: c.x + dx * j / n, z: c.z + dz * j / n, y: y }); c = L[i]; }
      for (i = 1; i < A.length; i++) { var a = A[i - 1], b = A[Math.min(A.length - 1, i + 1)], m = Math.sqrt((b.x - a.x) * (b.x - a.x) + (b.z - a.z) * (b.z - a.z)) || 1; A[i].tx = (b.x - a.x) / m; A[i].tz = (b.z - a.z) / m; } for (i = 1; i < A.length; i++) O.push([A[i - 1], A[i]]); return O; }
    var e = mk(z.s0 - 6, [[255, 146.5], [303, 140], [386, 131], [470, 124]]); e = e.map(function (q) { return [q[1], q[0]]; }); // 진행 방향을 코스와 같게(서쪽으로)
    e.forEach(function (q) { q.forEach(function (o) { if (!o.f) { o.f = 1; o.tx = -o.tx; o.tz = -o.tz; } }); }); var f = e[0]; if (e.length) { var o0 = e[0][1]; fr(z.s0 - 6); e[0][1] = { x: F.x, z: F.z, y: F.y, tx: e[0][0].tx, tz: e[0][0].tz }; }
    return EXT = [e, mk(z.s1 + 6, [[-482, 411], [-510, 434], [-545, 478], [-595, 548]])]; }
  // ── 수도고속 고가 ── 국도 위를 덮는 상판(폭 17) + 강철 거더 5줄 + 방음벽, 32m 마다 T자 교각(중앙분리대)
  function seg(B, a, b, l0, l1, y0, y1, c, mode) { // mode: 'b' 아랫면 't' 윗면 'l' 왼쪽(+lat 보는) 'r'
    fr(a); var A = [X(l0), F.y, Z(l0), X(l1), Z(l1)]; fr(b); var E = [X(l0), F.y, Z(l0), X(l1), Z(l1)];
    if (mode === 'b') W.quad(B, c, A[0], A[1] + y0, A[2], E[0], E[1] + y0, E[2], E[3], E[1] + y0, E[4], A[3], A[1] + y0, A[4]);
    else if (mode === 't') W.quad(B, c, A[0], A[1] + y1, A[2], A[3], A[1] + y1, A[4], E[3], E[1] + y1, E[4], E[0], E[1] + y1, E[2]);
    else if (mode === 'l') W.quad(B, c, A[0], A[1] + y0, A[2], A[0], A[1] + y1, A[2], E[0], E[1] + y1, E[2], E[0], E[1] + y0, E[2]);
    else W.quad(B, c, A[0], A[1] + y0, A[2], E[0], E[1] + y0, E[2], E[0], E[1] + y1, E[2], A[0], A[1] + y1, A[2]); }
  function express(ctx) {
    var z = W.zr('under'), B = ctx.c, p = ctx.p, s, a = Math.max(ctx.s0, z.s0 - 6), b = Math.min(ctx.s1, z.s1 + 6), st = low ? 16 : 8, i, l; if (a >= b) return;
    var EX = exts(), jobs = [], e; for (s = a; s < b - .01; s = e) { e = Math.min(b, s + st); jobs.push([s, e]); }
    if (z.s0 >= ctx.s0 && z.s0 < ctx.s1) jobs = jobs.concat(EX[0]); if (z.s1 > ctx.s0 && z.s1 <= ctx.s1) jobs = jobs.concat(EX[1]);
    jobs.forEach(function (J, n) { s = J[0]; e = J[1]; B.surf(SF.concrete);
      seg(B, s, e, -8.6, 8.6, HI + 1.5, 0, 0x6f716f, 'b'); seg(B, s, e, 8.6, 8.6, HI + 1.5, HI + 3.1, 0xb9b8b1, 'l'); seg(B, s, e, -8.6, -8.6, HI + 1.5, HI + 3.1, 0xb9b8b1, 'r'); seg(B, s, e, -8.6, 8.6, 0, HI + 2.1, 0x5a5c5e, 't'); B.surf(0);
      for (i = -2; i <= 2; i++) { l = i * 3.7; if (low && i % 2) continue; seg(B, s, e, l + .3, l + .3, HI, HI + 1.5, 0x7d8a86, 'l'); seg(B, s, e, l - .3, l - .3, HI, HI + 1.5, 0x7d8a86, 'r'); seg(B, s, e, l - .3, l + .3, HI, 0, 0x5f6a67, 'b'); }
      if (Math.floor((typeof s === 'object' ? n * 8 : s) / 96) % 2 === 0) { seg(B, s, e, 8.55, 8.55, HI + 3.1, HI + 5.1, 0xaebfc4, 'l'); seg(B, s, e, -8.55, -8.55, HI + 3.1, HI + 5.1, 0xaebfc4, 'r'); } });
    [EX[0], EX[1]].forEach(function (E, k) { var o = k ? z.s1 : z.s0; if (o < ctx.s0 || o > ctx.s1) return; for (i = 4; i < E.length; i += 4) { fr(E[i][0]); B.surf(SF.concrete); bx(B, 2.1, HI + 6, 2.1, 0xb4b3ac, 0, (HI - 1.5) / 2 - 3.7, 0); bx(B, 15.6, 1.5, 2.2, 0xa9a8a1, 0, HI - .75, 0); B.surf(0); } });
    var IXs = T.features.intersections; for (s = Math.ceil(ctx.s0 / 32) * 32; s < ctx.s1; s += 32) { if (s < z.s0 + 14 || s > z.s1 - 10) continue; var bad = 0; IXs.forEach(function (x) { if (Math.abs(x.s - s) < x.crossWidth / 2 + 9.5) bad = x.s; }); if (bad) continue; fr(s);
      B.surf(SF.concrete); bx(B, 2.1, HI - 1.5, 2.1, 0xb4b3ac, 0, (HI - 1.5) / 2, 0); bx(B, 15.6, 1.5, 2.2, 0xa9a8a1, 0, HI - .75, 0); B.surf(0); if (!low) { for (i = 0; i < 4; i++) bx(p, 2.14, .22, 2.14, i & 1 ? 0x2a2a2a : 0xe0b42c, 0, .5 + i * .22, 0); }
      for (i = -1; i <= 1; i++) W.solid(X(0, i), Z(0, i), 1.25);
      if (!low) { cy(p, .12, .12, HI, 5, 0x8a8d8c, 1.2, HI / 2, .6); bx(ctx.g, .3, .06, 1.3, 0xfff3d8, 4.5, HI - 1.6, 0); bx(ctx.g, .3, .06, 1.3, 0xfff3d8, -4.5, HI - 1.6, 0); } }
    // 분리대 울타리
    if (!low) for (s = Math.ceil(ctx.s0 / 3) * 3; s < ctx.s1; s += 3) { fr(s); if (F.hw < 9.5) continue; var k = 0; IXs.forEach(function (x) { if (Math.abs(x.s - s) < x.crossWidth / 2 + 10) k = 1; }); if (k) continue; for (i = -1; i <= 1; i += 2) { bx(ctx.n, .06, .8, .06, 0xe8e8e2, i * 1.5, .55, 0); if (s % 6 < 1) { bx(ctx.n, .05, .06, 6, 0xe8e8e2, i * 1.5, .92, 3); bx(ctx.n, .05, .06, 6, 0xe8e8e2, i * 1.5, .6, 3); } } }
  }
  // ── 철도 고가(스크램블 동쪽) ── 큰길 위 강철 거더 3줄, 양옆은 콘크리트 고가 + 가선주. 지나는 열차는 update 에서
  var RB = null, train = null;
  function railAt() { if (RB) return RB; var b = 1e9, k = 0, s, L = T.length; for (s = 0; s < L; s += 1) { T.sample(s, sm); var d = Math.abs(sm.x - 108) + Math.abs(sm.z + 7) * 2; if (d < b) { b = d; k = s; } } return RB = { s: k }; }
  function rail(ctx) { var s = railAt().s, B = ctx.c, i, k, v; if (s < ctx.s0 || s >= ctx.s1) return; fr(s); var H = 4.9, hw = F.hw + 4.6, LL = low ? 90 : 150;
    for (k = 0; k < 3; k++) { v = (k - 1) * 11.5; for (i = -1; i <= 1; i += 2) { bx(B, 2 * hw + 1, 1.7, .35, 0x5d7a6e, 0, H + .85, v + i * 4.6); bx(B, 2 * hw + 1, .16, .8, 0x4d675c, 0, H + .02, v + i * 4.6); if (!low) for (var j = -4; j <= 4; j++) bx(B, .14, 1.5, .55, 0x52705f, j * hw / 4.2, H + .85, v + i * 4.6); }
      bx(B, 2 * hw + 1, .3, 9, 0x4a4d4c, 0, H + 1.1, v); }
    for (i = -1; i <= 1; i += 2) { B.surf(SF.concrete); bx(B, LL, H + 1.3, 34, 0xa9a89f, i * (hw + LL / 2), (H + 1.3) / 2, 0); B.surf(0); under2(ctx, i, hw, LL, H); bx(B, LL, .9, .25, 0xc9c8c0, i * (hw + LL / 2), H + 1.75, 17); bx(B, LL, .9, .25, 0xc9c8c0, i * (hw + LL / 2), H + 1.75, -17); bx(B, .5, .5, 34, 0xe0b42c, i * (hw + .1), H + .2, 0);
      for (j = 0; j < 3; j++) { v = i * (hw + 14 + j * 38); for (k = -1; k <= 1; k += 2) bx(B, .3, 7.5, .3, 0x8e9492, v, H + 5, k * 16); bx(B, .3, .4, 32, 0x8e9492, v, H + 8.6, 0); }
      for (k = 0; k < 4; k++) W.solid(X(i * (hw + 1.2), -15 + k * 10), Z(i * (hw + 1.2), -15 + k * 10), 1.2); }
    for (k = 0; k < 3; k++) for (i = -1; i <= 1; i += 2) for (j = -1; j <= 1; j += 2) bx(ctx.p, 2 * LL + 2 * hw, .16, .08, 0x9b938a, 0, H + 1.42, (k - 1) * 11.5 + i * 2.1 + j * .53);
    ctx.t.quad('xname1', 4, 1.2, X(0, -17.4 + 0), F.y + H + .9, Z(0, -17.4), Math.atan2(-F.tx, -F.tz)); }
  // 철도 고가 밑 가게(ガード下): 콘크리트 벽을 6.6m 칸으로 나눠 가게·창고 문을 넣는다. 배치는 지어낸 것
  function under2(ctx, i, hw, LL, H) { var k, j, a, f, S, B = ctx.c, n = low ? 6 : 10; for (k = -1; k <= 1; k += 2) { var A = [X(i * (hw + 1), k * 17), Z(i * (hw + 1), k * 17)], E = [X(i * (hw + 1 + n * 6.6), k * 17), Z(i * (hw + 1 + n * 6.6), k * 17)], nx = F.tx * k, nz = F.tz * k; if ((E[0] - A[0]) * nz - (E[1] - A[1]) * nx < 0) { a = A; A = E; E = a; } f = [A, E, nx, nz, n * 6.6]; SF.dy = 0;
      for (j = 0; j < n; j++) { a = j * 6.6; S = SHOPS[(j * 5 + k + i * 3 + 9) % SHOPS.length]; q(B, 0x4a4b49, f, a + .35, a + 6.25, F.y, F.y + 4.3, .05); if ((j * 7 + k + i) % 5 === 0) { B.surf(SF.shutter); q(B, 0xa9b4b0, f, a + .6, a + 6, F.y + .05, F.y + 3.2, .09); B.surf(0); continue; }
        pq(B, SF[S[1]], 0xffffff, f, a + .6, a + 6, F.y + .1, F.y + 3.2, .09); q(B, S[2], f, a + .45, a + 6.15, F.y + 3.25, F.y + 4.2, .16); sgn(ctx, S[0], f, a + 3.3, F.y + 3.72, 3.4, .85, .2, j & 1); } } }
  function makeTrain(scene) { var B = new JRD.Builder(), i, k, j; for (i = 0; i < 6; i++) { var z = (i - 2.5) * 20; B.surf(SF.metal); B.box(2.85, 2.6, 19.4, 0xc9cdcf, 0, 2.35, z); B.surf(0); B.box(2.5, .35, 19.2, 0xa9adaf, 0, 3.8, z); for (k = -1; k <= 1; k += 2) { B.surf(SF.glass); B.box(.04, .85, 18.6, 0x2f3a41, k * 1.43, 2.75, z); B.surf(0); B.box(.05, .28, 19.4, 0x7fb93f, k * 1.44, 1.75, z); if (!low) for (j = 0; j < 4; j++) B.box(.06, 1.95, 1.4, 0xd9dcdd, k * 1.435, 2.15, z - 7.3 + j * 4.87); } B.box(2.3, .8, 15, 0x3b3f41, 0, .65, z); }
    for (k = -1; k <= 1; k += 2) { B.box(2.5, 1.1, .08, 0x1f2629, 0, 2.95, k * 59.75); B.box(2.6, .5, .08, 0x7fb93f, 0, 1.7, k * 59.75); }
    train = new THREE.Mesh(B.build(), JRD.mat.vc); scene.add(train); fr(railAt().s); train.userData = { x: F.x, z: F.z, y: F.y + 6.2, nx: F.nx, nz: F.nz, tx: F.tx, tz: F.tz }; train.rotation.y = Math.atan2(F.nx, F.nz); train.visible = false; R.train = train; }

  // ── 가로 시설 ── 신호등 몸체(불은 signals.js 가 덮는다)·가로등·가로수·방호 울타리·자판기
  var ST = 0x8f9698;
  function head(p, v, yb, u, f) { var S = D.signal, a = f === 0 ? Math.atan2(-F.tx, -F.tz) : f === 1 ? Math.atan2(F.tx, F.tz) : f === 2 ? Math.atan2(F.nx, F.nz) : Math.atan2(-F.nx, -F.nz), nx = Math.sin(a), nz = Math.cos(a), x = X(v, u), z = Z(v, u), y = F.y + yb + S.boxH / 2, i, k, o = S.boxD / 2 + .03;
    JRD.signals.body(p, x, y, z, a, low); }
  function pedh(p, v, f) { var S = D.signal, a = f === 0 ? Math.atan2(-F.tx, -F.tz) : f === 1 ? Math.atan2(F.tx, F.tz) : f === 2 ? Math.atan2(F.nx, F.nz) : Math.atan2(-F.nx, -F.nz), nx = Math.sin(a), nz = Math.cos(a), x = X(v) + nx * .2, z = Z(v) + nz * .2, y = F.y + S.pedBottom + .15 + S.pedH / 2; JRD.signals.pbody(p, x, y, z, a); }
  function signal(ctx, x) { var p = ctx.p, S = D.signal, c2 = x.crossWidth / 2, k, sd, v, f, ya = S.bottom + S.boxH + .3; for (k = 0; k < 2; k++) { sd = k ? -1 : 1; f = k ? 1 : 0; fr(x.s + sd * (c2 + 1.2)); v = sd * (F.hw + .7); cy(p, .08, .1, S.poleH, 6, ST, v, S.poleH / 2); W.solid(X(v), Z(v), .3); bx(p, S.arm, .14, .14, ST, sd * (F.hw + .7 - S.arm / 2), ya, 0);
      head(p, sd * (F.hw + .7 - S.arm + .8), S.bottom, 0, f); [-.35, .35].forEach(function (o) { bx(p, .06, .3, .06, ST, sd * (F.hw + .7 - S.arm + .8) + o, ya - .15, 0); });
      var xs = T.features.intersections.indexOf(x) % 2 ? 'xname2' : 'xname1', vn = sd * (F.hw - 1.3), ay = Math.atan2(-F.tx, -F.tz); bx(p, 1.34, .44, .04, 0x9aa0a3, vn, S.bottom + .22, 0); bx(p, .05, .3, .05, ST, vn, ya - .15, 0); for (var g2 = 0; g2 < 2; g2++) ctx.t.quad(xs, 1.3, .4, X(vn) + (g2 ? 1 : -1) * F.tx * .025, F.y + S.bottom + .22, Z(vn) + (g2 ? 1 : -1) * F.tz * .025, ay + g2 * Math.PI);
      bx(p, .12, .12, 1.7, ST, v, ya, -sd * .85); head(p, v, S.bottom, -sd * 1.5, k ? 2 : 3); pedh(p, v, k ? 2 : 3); pedh(p, v, f); fr(x.s - sd * (c2 + 1.2)); cy(p, .05, .05, 3.5, 5, ST, v, 1.75); pedh(p, v, k ? 2 : 3); pedh(p, v, 1 - f); } }
  // ── 빈터 ── 길가에서 건물이 없는 자리를 찾아 주차장·작은 공원으로 채운다(실제 용도 자료는 없으므로 지어낸 것)
  var LOTS = null;
  function depth(s, sd) { var v, i, e, x, z, v0; fr(s); v0 = F.hw + 5; for (v = v0; v < v0 + 42; v += 2) { x = X(sd * v); z = Z(sd * v); for (i = 0; i < items.length; i++) { e = items[i]; var dx = x - e.cx, dz = z - e.cz; if (Math.abs(dx * e.tx + dz * e.tz) < e.w / 2 + 1.6 && Math.abs(dz * e.tx - dx * e.tz) < e.d / 2 + 1.6) return v - v0 - 2; } if (Math.abs(T.locate(x, z).lat) < v - 3) return v - v0 - 2; } return 40; }
  function lots() { if (LOTS) return LOTS; LOTS = []; var x0 = scr(); [1, -1].forEach(function (sd) { var run = null, s; function end() { if (run && run.n >= 3) LOTS.push(run); run = null; }
      for (s = 0; s < T.length - 4; s += 4) { var ok = free(s, 9) && Math.abs(railAt().s - s) > 34 && !(sd < 0 && x0 && s > x0.s - 10 && s < x0.s + 66), d = ok ? depth(s, sd) : 0; if (d < 8) { end(); continue; }
        if (run && (run.n >= 13 || Math.min(run.d, d) < .55 * Math.max(run.m, d))) end(); if (!run) run = { s: s, sd: sd, n: 0, d: d, m: d }; run.n++; run.d = Math.min(run.d, d); run.m = Math.max(run.m, d); } end(); });
    LOTS.forEach(function (l, i) { var z = T.sample(l.s, sm).zone; l.k = l.d > 14 && z !== 'under' && i % 3 !== 1 ? 'park' : l.d > 24 && i % 2 ? 'park' : 'coin'; }); R.lots = LOTS; return LOTS; }
  function patch(B, c, s0, s1, sd, v0, v1, up) { if (v1 - v0 > (hi ? 5.6 : 9.1)) { var m = Math.ceil((v1 - v0) / (hi ? 5.5 : 9)), q; for (q = 0; q < m; q++) patch(B, c, s0, s1, sd, v0 + (v1 - v0) * q / m, v0 + (v1 - v0) * (q + 1) / m, up); return; } var a, b, st = hi || v1 - v0 < .5 ? 4 : 8, s, A, E; for (s = s0; s < s1 - .01; s += st) { a = s; b = Math.min(s1, s + st); fr(a); A = [X(sd * (F.hw + v0)), Z(sd * (F.hw + v0)), X(sd * (F.hw + v1)), Z(sd * (F.hw + v1))]; fr(b); E = [X(sd * (F.hw + v0)), Z(sd * (F.hw + v0)), X(sd * (F.hw + v1)), Z(sd * (F.hw + v1))]; var g = function (x, z) { return W.gy(x, z) + up; }; C.oq(B, c, [A[0], g(A[0], A[1]), A[1]], [E[0], g(E[0], E[1]), E[1]], [E[2], g(E[2], E[3]), E[3]], [A[2], g(A[2], A[3]), A[3]], 0, 1, 0); } }
  function hedge(B, s, sd, v, l, w, h, o) { fr(s); var x = X(sd * v), z = Z(sd * v); JRD.PLANT.strip(B, x, W.gy(x, z) + .05, z, F.ry, l, w, h, 0x5f8048, 'hedge', o); }
  function lot(ctx, L, id) { var p = ctx.p, sd = L.sd, s1 = L.s + L.n * 4 - 2, d = Math.min(L.d, L.k === 'park' ? 40 : 19), s, v, r = JRD.rng(id * 77 + 5), x, z, i, n = ctx.n, hw; fr(L.s); hw = F.hw;
    if (L.k === 'coin') { p.surf(SF.asphalt); patch(p, 0x707275, L.s, s1, sd, 4.6, 5 + d, .16); p.surf(0); var rows = d > 15.5 ? [[5 + d - 5.4, 1], [6.2, -1]] : [[5 + d - 5.4, 1]];
      var pc = low ? .2 : Math.min(hi ? .6 : .4, (hi ? 9 : 2.4) / (L.n * 4 / 2.7)); rows.forEach(function (R0, ri) { for (s = L.s + 1; s + 2.7 < s1; s += 2.7) { if (ri && s < L.s + 8) continue; v = R0[0]; if (!low) patch(n, 0xdcdbd3, s, s + .12, sd, v, v + 5, .19); if (r() < pc) { fr(s + 1.4); x = X(sd * (F.hw + v + 2.6)); z = Z(sd * (F.hw + v + 2.6)); C.pcar(low ? p : n, x, W.gy(x, z) + .16, z, F.ry + Math.PI / 2 * (r() < .5 ? 1 : -1), Math.floor(r() * 12)); } } });
      for (s = L.s + 10; s < s1 - 2; s += 4) hedge(p, s, sd, hw + 5, 4.05, .7, .7);
      fr(L.s + 7.4); v = sd * (F.hw + 5.6); x = X(v); z = Z(v); i = W.gy(x, z); p.box(.5, 1.35, .6, 0xe8e5da, x, i + .75, z, F.ry); p.box(.52, .24, .62, 0xd9a93a, x, i + 1.5, z, F.ry); p.box(.1, 3.4, .1, 0x8e9396, x, i + 1.7, z + .5, F.ry); p.box(1.1, 1.1, .1, 0x2f62b5, x, i + 3.7, z + .5, F.ry); [[.2, 0, .14, .74], [-.02, .3, .4, .13], [-.02, .02, .4, .13], [-.2, .16, .13, .38]].forEach(function (b) { n.box(b[2], b[3], .02, 0xf4f4f0, x - F.nx * -b[0] - F.tx * .07, i + 3.7 + b[1], z + .5 - F.nz * -b[0] - F.tz * .07, F.ry); }); }
    else { p.surf(SF.grass); patch(p, 0x86985f, L.s, s1, sd, 4.8, 5 + d, .16); p.surf(SF.paving); patch(p, 0xb9ae98, L.s, s1, sd, 8.6, 10.8, .2); p.surf(0);
      for (s = L.s + 2; s < s1 - 1; s += 4) if (Math.floor((s - L.s) / 4) % 6 !== 3) hedge(p, s, sd, hw + 5.2, 4.05, .8, .6);
      for (v = 13; v < d - .5; v += 9.5) for (s = L.s + 4 + (v % 2) * 3; s < s1 - 2; s += low ? 22 : hi ? 11 : 15) { fr(s + r() * 3); i = sd * (F.hw + v + r() * 2.5); x = X(i); z = Z(i); C.tree(p, x, W.gy(x, z) + .05, z, ['keyaki', 'kusu', 'sakura', 'keyaki'][Math.floor(r() * 4)], 6.5 + r() * 3.5, s + v, low, F.nx * sd, F.nz * sd); W.solid(x, z, .35); W.blob(x + 1, z - 1, 2.6, 2.6, 0, .2); }
      for (i = 0; i < L.n * d * (low ? .1 : hi ? 1.9 : 1.2); i++) { fr(L.s + r() * (s1 - L.s)); v = 5.6 + r() * (d - 1); if (v > 8.2 && v < 11.2) continue; x = X(sd * (F.hw + v)); z = Z(sd * (F.hw + v)); var q = r(); JRD.PLANT.add(q < .72 ? 'lawn' : q < .9 ? 'grass' : 'flower', x, W.gy(x, z) + .07, z, q * 9, .34 + q * .28, .15 + r() * .13); }
      if (!low) for (s = L.s + 7; s < s1 - 3; s += 13) { fr(s); v = sd * (F.hw + 11.5); x = X(v); z = Z(v); i = W.gy(x, z) + .1; n.box(.5, .07, 1.7, 0x8a6440, x, i + .43, z, F.ry); n.box(.07, .4, 1.7, 0x8a6440, X(v + sd * .25), i + .72, Z(v + sd * .25), F.ry); n.box(.4, .42, .08, 0x55585a, X(v, .6), i + .21, Z(v, .6), F.ry); n.box(.4, .42, .08, 0x55585a, X(v, -.6), i + .21, Z(v, -.6), F.ry); for (var k = 0; k < 3; k++) JRD.PLANT.add(k & 1 ? 'azaleaF' : 'azalea', X(v + sd * 1.6, k * 1.2 - 4), i, Z(v + sd * 1.6, k * 1.2 - 4), k, 1.5, .8, 1.4); } } }
  function free(s, r) { return T.features.intersections.every(function (x) { return Math.abs(x.s - s) > x.crossWidth / 2 + r; }) && Math.abs(railAt().s - s) > 24; }
  // 가로수: 거리 구간(약 180m)마다 한 수종 — 느티·은행·플라타너스
  function stree(p, x, y, z, s, H) { JRD.WCity.tree(p, x, y, z, 'ginkgo', H, s, low); }
  function plaza(ctx) { var x = scr(), p = ctx.p, i, k; if (x.s < ctx.s0 || x.s >= ctx.s1) return; fr(x.s); var v0 = -(F.hw + 9);
    for (i = 0; i < 9; i++) { var v = v0 - 3 - (i % 3) * 7, u = 24 + Math.floor(i / 3) * 9; if (!W.far(X(v, u), Z(v, u), 0, 4)) continue; stree(p, X(v, u), F.y + .7, Z(v, u), i, 9 + i % 3 * .5); p.cyl(1.5, 1.6, .5, 8, 0xa9a59b, X(v, u), F.y + .3, Z(v, u)); p.cyl(1.35, 1.35, .3, 8, 0x5d7a45, X(v, u), F.y + .62, Z(v, u)); if (W.shOn) W.blob(X(v, u) + 1.4, Z(v, u) - 1.4, 2.3, 2.3, 0, .1); }
    bx(p, 2.6, 2.5, 11, 0x4f7a4a, v0 - 10, 1.9, 46); bx(p, 2.64, .9, 10.2, 0x2c363a, v0 - 10, 2.35, 46); bx(p, 2.4, .35, 10.8, 0x9aa39a, v0 - 10, 3.3, 46); bx(p, 2.3, .6, 9, 0x2b2d2e, v0 - 10, .4, 46); }
  // 전봇대(왼쪽 = 운전자 쪽)와 전선, 자판기 두 대씩, 파란 방향 표지판
  function poleOk(s) { return free(s, 9) && T.sample(wrap(s), sm).zone !== 'under' && s > 0 && s < T.length; }
  function japan(ctx) { var K = C.K, s, i; K.bind();
    for (s = Math.ceil(ctx.s0 / 26) * 26, i = s / 26; s < ctx.s1; s += 26, i++) { if (!poleOk(s)) continue; K.upole(ctx, s, 1, { trafo: i % 2 === 0, lamp: true, ad: i % 2 ? 'p_ad1' : 'p_ad2' }); if (poleOk(s + 26)) K.wires(ctx.n, s, s + 26, 1); else if (poleOk(s + 52)) K.wires(ctx.n, s, s + 52, 1); }
    for (s = Math.ceil(ctx.s0 / 52) * 52 + 5, i = Math.round(s / 52); s < ctx.s1; s += 52, i++) if (free(s, 12) && T.sample(s, sm).zone !== 'under') { K.vend(ctx, s, i % 2 ? -1 : 1, i % 3); K.vend(ctx, s + 1.08, i % 2 ? -1 : 1, (i + 1) % 3); }
    T.features.intersections.forEach(function (x, n) { var g = x.s - x.crossWidth / 2 - 48; if (n % 2 === 0 && g >= ctx.s0 && g < ctx.s1 && free(g, 12) && T.sample(g, sm).zone !== 'under') K.guide(ctx, g, 1, n % 4 ? 'guideB' : 'guideA'); }); }
  function furn(ctx) { var p = ctx.p, s, sd, i; plaza(ctx); japan(ctx); lots().forEach(function (l, i) { if (l.s >= ctx.s0 && l.s < ctx.s1) lot(ctx, l, i); }); T.features.intersections.forEach(function (x) { if (x.s >= ctx.s0 && x.s < ctx.s1) signal(ctx, x); });
    for (s = Math.ceil(ctx.s0 / 26) * 26; s < ctx.s1; s += 26) for (sd = -1; sd <= 1; sd += 2) { var q0 = s + (sd > 0 ? 13 : 0); if (free(q0, 9)) { fr(q0); if (F.zone !== 'under' && sd < 0) { cy(p, .07, .1, 8.6, 6, 0x5b5f60, sd * (F.hw + .55), 4.3); bx(p, 1.9, .08, .08, 0x5b5f60, sd * (F.hw - .3), 8.5, 0); bx(p, .8, .14, .32, 0xdfe0da, sd * (F.hw - 1.2), 8.45, 0); W.solid(X(sd * (F.hw + .55)), Z(sd * (F.hw + .55)), .25); bx(p, .42, 1.5, .05, i & 1 ? 0xc84a3a : 0x3f6fa5, sd * (F.hw + .95), 5.4, 0); } }
      q0 += 8; if ((s / 26 + (sd > 0 ? 1 : 0)) % (JRD.Q.name === 'high' ? 2 : 4) === 0 && free(q0, 10)) { fr(q0); var v = sd * (F.hw + 1.15); stree(p, X(v), F.y + .15, Z(v), s, 8.6 + (s % 5) * .3); bx(p, 1.2, .06, 1.2, 0x6a6258, v, .19, 0); [6, 12].forEach(function (o) { if (!free(q0 + o, 9)) return; fr(q0 + o); JRD.PLANT.strip(p, X(v), F.y + .14, Z(v), F.ry, 4.4, .8, .42, (s / 26 | 0) % 3 ? 0x5f8048 : 0xa8607c, (s / 26 | 0) % 3 ? 'azalea' : 'azaleaF'); }); fr(q0); W.solid(X(v), Z(v), .3); if (W.shOn) W.blob(X(v) + 1.2, Z(v) - 1.2, 1.7, 1.7, 0, .24); } }
    if (!low) for (s = Math.ceil(ctx.s0 / 2) * 2; s < ctx.s1; s += 2) for (sd = -1; sd <= 1; sd += 2) { if (!free(s, 8.4)) continue; fr(s); i = sd * (F.hw + .3); bx(ctx.n, .06, .75, .06, 0xe9e9e4, i, .52, 0); if (s % 4 < 1 && free(s + 4, 6.4)) { bx(ctx.n, .05, .05, 4, 0xe9e9e4, i, .86, 2); bx(ctx.n, .05, .05, 4, 0xe9e9e4, i, .55, 2); } }
  }
  // ── 사람 ── 스크램블을 건너는 사람들(InstancedMesh 1개)
  var crowd = null, PP = [];
  function mkCrowd(scene) { var x = null; T.features.intersections.forEach(function (q, i) { if (q.scramble) { x = q; crowdIx = i; } }); if (!x) return; var n = low ? 32 : hi ? 116 : 80, i, r = JRD.rng(99);
    crowd = JRD.PEOPLE.make(n, 99, !hi); fr(x.s); var hw = F.hw, c2 = x.crossWidth / 2; crowd.userData = { x: F.x, z: F.z };
    var K = [[c2 + 4, hw + 2.6], [c2 + 4, -hw - 2.6], [-c2 - 4, -hw - 2.6], [-c2 - 4, hw + 2.6]]; PP.length = 0;
    for (i = 0; i < n; i++) { var a = i % 4, b = (a + (r() < .3 ? 2 : r() < .5 ? 1 : 3)) % 4, j = function (q) { return [q[0] + (r() - .5) * 4.4, q[1] + (r() - .1) * 2.2 * Math.sign(q[1])]; }, A = j(K[a]), E = j(K[b]); PP.push({ a: [X(A[1], A[0]), Z(A[1], A[0])], b: [X(E[1], E[0]), Z(E[1], E[0])], k: 0, d: r() * 2.2, v: 1.55 + r() * .5, h: .93 + r() * .13, dir: 1 }); }
    nw = low ? 9 : hi ? 34 : 23; walkers = JRD.PEOPLE.make(nw, 41, !hi); for (i = 0; i < nw; i++) { WK.push({ o: (i / nw - .5) * 200 + r() * 4, sd: r() < .5 ? 1 : -1, l: 2.1 + r() * 1.5, v: (r() < .5 ? -1 : 1) * (1 + r() * .5), h: .93 + r() * .13, s: null }); walkers.P.walk(i, 1); } scene.add(walkers); R.walkers = walkers;
    crowd.userData.y = F.y + .1; scene.add(crowd); R.crowd = crowd; }
  var crowdIx = -1, m4 = null, qa = null, v3 = null, sc = null, UPY = null, tPrev = -1, tk = 0, still = false;
  R.fill = function (ctx) { var i; if (ctx.ci === 0) { SCR.length = 0; BK = null; if (scrM) { if (scrM.parent) scrM.parent.remove(scrM); scrM.geometry.dispose(); scrM = null; } } if (ctx.ci === 0 || !crowdDone) { crowdDone = true; mkCrowd(JRD.world.scene); makeTrain(JRD.world.scene); }
    for (i = 0; i < items.length; i++) if (items[i].s >= ctx.s0 && items[i].s < ctx.s1) building(ctx, items[i]);
    sky(ctx); back(ctx); express(ctx); rail(ctx); furn(ctx); };
  var crowdDone = false, walkers = null, nw = 0, WK = [], wt = 0;
  // 보도를 걷는 사람들: 차 앞뒤 100m 안에서만 돌려 쓴다(InstancedMesh 1개)
  function walk(dt, P) { if (!walkers) return; var L = T.length, i, o, d, y; wt += dt; walkers.P.time(wt * 6.4); for (i = 0; i < nw; i++) { o = WK[i]; if (o.s === null) o.s = wrap(P.s + o.o); o.s = wrap(o.s + o.v * dt); d = wrap(o.s - P.s + L / 2) - L / 2; if (d > 104 || d < -104) o.s = wrap(P.s + ((d + 102) % 204 + 204) % 204 - 102); T.sample(o.s, sm);
      var l = o.sd * (sm.width / 2 + o.l), g = o.v > 0 ? 1 : -1; y = sm.y + .2 + Math.abs(Math.cos(wt * 6.4 + i)) * .025; v3.set(sm.x + sm.nx * l, y, sm.z + sm.nz * l); qa.setFromAxisAngle(UPY, Math.atan2(sm.tx * g, sm.tz * g) ); sc.set(o.h, o.h, o.h); m4.compose(v3, qa, sc); walkers.setMatrixAt(i, m4); } walkers.instanceMatrix.needsUpdate = true; }
  R.update = function (cam) { var SG = JRD.signals, i, o, P = JRD.car.state, dt; if (!SG) return; dt = tPrev < 0 ? 0 : Math.min(.1, Math.max(0, SG.t - tPrev)); tPrev = SG.t;
    if (train) { var u = train.userData, t = SG.t % 46, d = -230 + t * 15; train.visible = t < 31 && (cam.x - u.x) * (cam.x - u.x) + (cam.z - u.z) * (cam.z - u.z) < 90000; if (train.visible) train.position.set(u.x + u.nx * d + u.tx * 2.1, u.y, u.z + u.nz * d + u.tz * 2.1); }
    if (!scrM && SCR.length && JRD.ADS) mkScreens(JRD.world.scene); turnAds(dt); m4 = m4 || new THREE.Matrix4(); qa = qa || new THREE.Quaternion(); v3 = v3 || new THREE.Vector3(); sc = sc || new THREE.Vector3(); UPY = UPY || new THREE.Vector3(0, 1, 0); walk(dt, P);
    if (!crowd) return; var g = SG.scramble(crowdIx), cu = crowd.userData; crowd.visible = (cam.x - cu.x) * (cam.x - cu.x) + (cam.z - cu.z) * (cam.z - cu.z) < 160 * 160; if (!crowd.visible) return;
    var any = false; tk += dt; crowd.P.time(tk * 7); for (i = 0; i < PP.length; i++) { o = PP[i]; var A = o.dir > 0 ? o.a : o.b, E = o.dir > 0 ? o.b : o.a, dx = E[0] - A[0], dz = E[1] - A[1], L = Math.sqrt(dx * dx + dz * dz) || 1, go = o.k > 0 || (g > o.d && g < 4 && !o.done), px, pz;
      if (g < 0) o.done = false; if (go) { px = A[0] + dx * o.k / L; pz = A[1] + dz * o.k / L; var ex = px - P.x, ez = pz - P.z; if (ex * ex + ez * ez > 9) o.k += dt * Math.max(o.v, L / 13); any = true; if (o.k >= L) { o.k = 0; o.dir = -o.dir; o.done = true; A = o.dir > 0 ? o.a : o.b; dx = -dx; dz = -dz; } }
      px = A[0] + dx * o.k / L; pz = A[1] + dz * o.k / L; v3.set(px, cu.y + (o.k > 0 ? Math.abs(Math.cos(tk * 7 + i)) * .025 : 0), pz); qa.setFromAxisAngle(UPY, Math.atan2(dx, dz)); crowd.P.walk(i, o.k > 0 ? 1 : 0); sc.set(o.h, o.h, o.h); m4.compose(v3, qa, sc); crowd.setMatrixAt(i, m4); }
    if (any || !still) { crowd.instanceMatrix.needsUpdate = true; still = !any; } };
})();
