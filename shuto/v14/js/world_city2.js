// world_city2.js — JRD.WCity 가로 시설: 가로등·은행나무·가드파이프·자판기·신호등·버스정류장·전봇대/전선·상점가 아치/등롱·육교·편의점·주차빌딩
(function () {
  var C = JRD.WCity, W, T, Q, TP, S = {}, sh = JRD.shade, ico = null, ball = null, IXs, D = JRD.DIM, PI = Math.PI, low = false, TB = JRD.TexBuilder, DW = [];
  var STEEL = 0x8f9498, GREY = 0x9a9d9f, WHT = 0xf0f0ea, POLE = JRD.PAL.pole, QUAD = [[0, 0], [1, 0], [1, 1], [0, 1]], DISC = [], ONI = [[.5, 0], [.62, .04], [1, .78], [.97, .93], [.88, 1], [.12, 1], [.03, .93], [0, .78], [.38, .04]];
  (function () { for (var i = 0; i < 12; i++) DISC.push([.5 + Math.cos(i / 12 * 6.2832) * .5, .5 + Math.sin(i / 12 * 6.2832) * .5]); })();
  C.pre = function () { W = JRD.W; T = JRD.track; var Ft = T.features, I = Ft.intersections, cw = I[0].crossWidth;
    C.CV = I[1].s + cw / 2 + 16; C.CP = I[2].s + cw / 2 + 24; C.GS = I[0].s + 48; C.BUS = [[78, 1], [470, -1]];
    C.sp.push({ s: C.CV, side: 1, h: 10 }, { s: C.CP, side: -1, h: 17 }, { s: C.GS, side: 1, h: 16 }, { s: C.OB, side: 1, h: 20 });
    DW = [{ s: C.GS, side: 1, h: 14 }, { s: C.CV, side: 1, h: 10 }, { s: C.CP, side: -1, h: 6 }, { s: 78, side: 1, h: 5 }, { s: 470, side: -1, h: 5 }]; };
  function ry(o) { return Math.atan2(o.tx, o.tz); }
  // ── 값싼 접지 그림자(중화질만, W.shOn). 해는 (-x,+z) 위 → 그림자는 월드 (+x,-z) 쪽(SX,SZ). W.blob/W.shRect 와 같은 청크 그림자 메쉬(ctx.sh)에 넣는다 ──
  var SX = .7071, SZ = -.7071; C.SX = SX; C.SZ = SZ;
  function shv(B, x, y, z) { B.p.push(x, y, z); B.n.push(0, 1, 0); B.c.push(0, 0, 0); }
  C.shq = function (a, b, c, d) { if (!W.shOn || !W.ctx) return; var B = W.ctx.sh, t; if ((b[2] - a[2]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[2] - a[2]) < 0) { t = b; b = d; d = t; } // 위를 보게
    shv(B, a[0], a[1], a[2]); shv(B, b[0], b[1], b[2]); shv(B, c[0], c[1], c[2]); shv(B, a[0], a[1], a[2]); shv(B, c[0], c[1], c[2]); shv(B, d[0], d[1], d[2]); };
  // 가로 시설 밑 작은 그림자: 보도 위(+0.18), 해 반대쪽으로 h 만큼 조금 민다
  function pb(x, z, r, h, yo) { W.blob(x + SX * (h || 0), z + SZ * (h || 0), r, r, 0, yo == null ? .23 : yo); }   // 보도 윗면 = 노면 0.04 + 0.15
  C.pb = pb;
  // 나무 모양은 tree.js. k: keyaki·ginkgo·plane·sakura, H: 높이(m). (ax,az)=도로에서 멀어지는 방향으로 조금 물려 간판·차도 쪽을 비운다
  C.tree = function (B, x, y, z, k, H, seed, lo, ax, az) { var sd = Math.floor(seed), kd = k === 'keyaki' ? (sd % 2 ? 'keyakiS' : 'keyakiS2') : k === 'sakura' ? (sd % 2 ? 'sakura' : 'sakura2') : k, f = H / JRD.TREE.KIND[kd].H; JRD.TREE.add(kd, x, y, z, seed * 2.4, f * (.94 + (sd * 7 % 10) * .014), f); };
  // ── 기준 틀: fr(s) 뒤에 v=왼쪽(+) 가로 거리, u=진행 방향 거리, y=노면 위 높이 로 놓는다 ──
  var F = { x: 0, z: 0, y: 0, tx: 1, tz: 0, nx: 0, nz: 1, hw: 3, ry: 0, s: 0 };
  function fr(s) { var o = C.frame(s); F.x = o.x; F.z = o.z; F.y = o.y || 0; F.tx = o.tx; F.tz = o.tz; F.nx = o.nx; F.nz = o.nz; F.hw = o.hw; F.ry = Math.atan2(o.tx, o.tz); F.s = s; return F; }
  function X(v, u) { return F.x + F.nx * v + F.tx * (u || 0); }
  function Z(v, u) { return F.z + F.nz * v + F.tz * (u || 0); }
  function bx(B, w, h, d, col, v, y, u) { B.box(w, h, d, col, X(v, u), F.y + y, Z(v, u), F.ry); }           // w=가로, d=진행 방향
  function cy(B, rt, rb, h, seg, col, v, yc, u) { B.cyl(rt, rb, h, seg, col, X(v, u), F.y + yc, Z(v, u)); }
  function fry(f) { return f === 0 ? Math.atan2(-F.tx, -F.tz) : f === 1 ? Math.atan2(F.tx, F.tz) : f === 2 ? Math.atan2(F.nx, F.nz) : Math.atan2(-F.nx, -F.nz); } // 면 방향: 0 다가오는 차, 1 반대, 2 왼쪽, 3 오른쪽
  function tq(t, name, w, h, v, y, u, f, off) { var a = fry(f); t.quad(name, w, h, X(v, u) + Math.sin(a) * off, F.y + y, Z(v, u) + Math.cos(a) * off, a); }
  function asp(n) { var r = JRD.atlas.regs[n]; return r ? r.aspect : 4; }
  function zoneOf(s) { T.sample(s, S); return S.zone; }
  function clear(s, side, m) { var i; for (i = 0; i < IXs.length; i++) if (Math.abs(IXs[i].s - s) < IXs[i].crossWidth / 2 + m) return false; for (i = 0; i < DW.length; i++) if (DW[i].side === side && Math.abs(DW[i].s - s) < DW[i].h + m - 2) return false; return true; }
  function sagwire(B, ax, ay, az, bx_, by, bz, sag, th, col) { var n = low ? 2 : 3, j, px = ax, py = ay, pz = az; for (j = 1; j <= n; j++) { var t = j / n, qx = ax + (bx_ - ax) * t, qz = az + (bz - az) * t, qy = ay + (by - ay) * t - sag * 4 * t * (1 - t); W.wire(B, col, px, py, pz, qx, qy, qz, th); px = qx; py = qy; pz = qz; } }
  // 표지 뒷면(회색). 앞면과 반대쪽을 본다
  function backPoly(B, pts, w, h, x, y, z, a, col) { var rx = Math.cos(a), rz = -Math.sin(a), i, x0 = x - Math.sin(a) * .012, z0 = z - Math.cos(a) * .012;
    function P(k) { return [x0 + rx * (pts[k][0] - .5) * w, y + (pts[k][1] - .5) * h, z0 + rz * (pts[k][0] - .5) * w]; }
    for (i = 1; i < pts.length - 1; i++) { var A = P(0), Bp = P(i), Cp = P(i + 1); W.tri(B, col, A[0], A[1], A[2], Cp[0], Cp[1], Cp[2], Bp[0], Bp[1], Bp[2]); } }
  // 표지 기둥 하나에 판을 아래에서 위로 쌓는다. list: [[조각, 크기, 모양 d원·p오각·t역삼각·r국도·q사각]] (첫 줄이 맨 위)
  function sign(ctx, s, side, f, list, o) { fr(s); o = o || {}; var v = side * (F.hw + (o.v == null ? .55 : o.v)), a = fry(f), nx = Math.sin(a), nz = Math.cos(a), y = (o.yb == null ? D.sign.bottomSidewalk + .15 : o.yb), i, x = X(v, 0), z = Z(v, 0), lift = o.lift || 0;
    for (i = list.length - 1; i >= 0; i--) { var e = list[i], nm = e[0], d = e[1], k = e[2] || 'd', hh = k === 'q' ? d / asp(nm) : d, pts = k === 'd' ? DISC : k === 'p' ? TB.PENTA : k === 't' ? TB.TRI_DOWN : k === 'r' ? ONI : QUAD;
      ctx.t.poly(nm, pts, d, hh, x + nx * .05, F.y + y + hh / 2, z + nz * .05, a); backPoly(ctx.p, pts, d, hh, x + nx * .05, F.y + y + hh / 2, z + nz * .05, a, GREY); y += hh + .06; }
    cy(ctx.p, D.sign.postD / 2 + .005, D.sign.postD / 2 + .005, y - lift, 5, GREY, v, (y + lift) / 2, 0); if (F.y < .5 && !lift) pb(x, z, .22, .25); }
  // 안내 표지(F형 기둥, 판 3.0×1.5, 아랫면 5.0)
  function guide(ctx, s, side, name) { fr(s); var p = ctx.p, SG = D.sign, w = SG.guideW, h = SG.guideH, yb = SG.guideBottom, hw = F.hw, v = side * (hw + .7), f = side > 0 ? 0 : 1, len = w + .9, vc = side * (hw + .1 - w / 2), uo = f ? .1 : -.1;
    cy(p, .12, .15, yb + h + .15, 6, STEEL, v, (yb + h + .15) / 2, 0); W.solid(X(v, 0), Z(v, 0), .3); pb(X(v, 0), Z(v, 0), .4, .35);
    bx(p, len, .1, .1, STEEL, side * (hw + .7 - len / 2), yb + .35, 0); bx(p, len, .1, .1, STEEL, side * (hw + .7 - len / 2), yb + h - .35, 0);
    bx(p, w, h, .05, GREY, vc, yb + h / 2, uo); tq(ctx.t, name, w - .02, h - .02, vc, yb + h / 2, uo, f, .03); }
  // 차량 신호등(가로 3구: 보는 사람 왼쪽부터 청·황·적), lit: 'g' | 'r'
  var LIT = [0x2ee6a8, 0xffc42e, 0xff4030], DIMC = [0x1d4038, 0x4f431c, 0x4d1e1a];
  // 신호 목록(움직이는 신호 작업자용): JRD.WCity.signals = [{x,y,z(함 앞면 중심), ry(앞면이 보는 방향), kind:'car'|'ped', dir:'main'|'cross', ix(교차로 번호), s, w,h(함 크기), lens(렌즈 간격 0.4 / 보행 ±0.17)}]
  var SQ = 0; C.signals = C.signals || [];
  function sigHead(p, g, v, yb, u, f, lit) { var SG = D.signal, w = SG.boxW, h = SG.boxH, d = SG.boxD, yc = F.y + yb + h / 2, a = fry(f), nx = Math.sin(a), nz = Math.cos(a), cx = X(v, u), cz = Z(v, u), i;
    C.signals.push({ x: cx + nx * (d / 2 + .03), y: yc, z: cz + nz * (d / 2 + .03), ry: a, kind: 'car', dir: f < 2 ? 'main' : 'cross', ix: SQ, s: F.s, w: w, h: h, lens: .4 });
    JRD.signals.body(p, cx, yc, cz, a, Q.density < .5); }
  // 보행자 신호(세로 2구: 위 적, 아래 청)
  function pedHead(p, g, v, u, f, lit) { var SG = D.signal, a = fry(f), nx = Math.sin(a), nz = Math.cos(a), cx = X(v, u) + nx * .2, cz = Z(v, u) + nz * .2, yc = F.y + SG.pedBottom + .15 + SG.pedH / 2;
    C.signals.push({ x: cx + nx * .095, y: yc, z: cz + nz * .095, ry: a, kind: 'ped', dir: f < 2 ? 'main' : 'cross', ix: SQ, s: F.s, w: SG.pedW, h: SG.pedH, lens: .17 });   // 보행 신호: 큰길과 나란히 걷는 쪽(main)은 큰길 차 신호와 같이 바뀐다
    JRD.signals.pbody(p, cx, yc, cz, a); }
  function signals(ctx, q, qi) { var p = ctx.p, g = ctx.g, SG = D.signal, cw2 = q.crossWidth / 2, k, sd, name = qi % 2 ? 'xname2' : 'xname1'; SQ = qi;
    for (k = 0; k < 2; k++) { sd = k ? -1 : 1; fr(q.s + sd * (cw2 + 1.2)); // sd=1: 우리 차로용(교차로 건너 왼쪽 모퉁이), -1: 맞은편 차로용
      var hw = F.hw, v = sd * (hw + .7), f = k ? 1 : 0, yb = SG.bottom, ya = yb + SG.boxH + .3, vh = sd * (hw + .7 - SG.arm + .8), vn = sd * (hw - 1.3);
      cy(p, SG.poleD / 2 * .8, SG.poleD / 2, SG.poleH, 6, STEEL, v, SG.poleH / 2, 0); W.solid(X(v, 0), Z(v, 0), .3); pb(X(v, 0), Z(v, 0), .4, .35);
      bx(p, SG.arm, .14, .14, STEEL, sd * (hw + .7 - SG.arm / 2), ya, 0); bx(p, .06, .3, .06, STEEL, vh - .35, ya - .15, 0); bx(p, .06, .3, .06, STEEL, vh + .35, ya - .15, 0);
      sigHead(p, g, vh, yb, 0, f, 'g');
      bx(p, 1.34, .44, .04, GREY, vn, yb + .22, 0); bx(p, .05, .3, .05, STEEL, vn, ya - .15, 0); tq(ctx.t, name, 1.3, .4, vn, yb + .22, 0, f, .025); tq(ctx.t, name, 1.3, .4, vn, yb + .22, 0, 1 - f, .025);
      if (qi === 3) { bx(p, .94, .33, .04, GREY, vn, yb - .2, 0); tq(ctx.t, 'h_button', .9, .9 / asp('h_button'), vn, yb - .2, 0, f, .025); }
      bx(p, .12, .12, 1.7, STEEL, v, ya, -sd * .85); sigHead(p, g, v, yb, -sd * 1.5, k ? 2 : 3, 'r');   // 교차 도로용(적)
      pedHead(p, g, v, 0, k ? 2 : 3, 'r'); pedHead(p, g, v, 0, f, 'g');
      cy(p, .06, .06, .8, 5, 0xe6e2d6, sd * (hw + .35), .55, -sd * .9); cy(p, .06, .06, .8, 5, 0xe6e2d6, sd * (hw + 1.6), .55, -sd * .9);
      fr(q.s - sd * (cw2 + 1.2)); cy(p, .05, .05, 3.5, 5, STEEL, v, 1.75, 0); pb(X(v, 0), Z(v, 0), .26, .2); pedHead(p, g, v, 0, k ? 2 : 3, 'r'); pedHead(p, g, v, 0, 1 - f, 'g');   // 같은 쪽 앞 모퉁이: 보행자 신호 기둥
      cy(p, .06, .06, .8, 5, 0xe6e2d6, sd * (hw + .35), .55, sd * .9); cy(p, .06, .06, .8, 5, 0xe6e2d6, sd * (hw + 1.6), .55, sd * .9); } }
  // 가로등(9m, 팔 2.2m)
  function lamp(ctx, s, side) { fr(s); var p = ctx.p, v = side * (F.hw + .55); if (low) W.prism(p, STEEL, X(v, 0), F.y, Z(v, 0), .1, .07, 9, 4); else cy(p, .07, .1, 9, 6, STEEL, v, 4.5, 0); bx(p, 2.2, .09, .09, STEEL, v - side * 1.1, 8.95, 0);
    bx(p, .75, .12, .3, 0xdadcd6, v - side * 2.3, 8.9, 0); bx(ctx.g, .55, .03, .2, 0xfff4d0, v - side * 2.3, 8.83, 0); W.solid(X(v, 0), Z(v, 0), .25); pb(X(v, 0), Z(v, 0), .3, .3); }
  // 전봇대(11m): 고압 완금 10.4, 저압 8.6, 변압기 7.8, 통신 6.0, 방범등 5.5, 광고판·주소판
  function upole(ctx, s, side, o) { fr(s); var B = ctx.c, p = ctx.p, P = D.pole, v = side * (F.hw + .6), x = X(v, 0), z = Z(v, 0), i, f = side > 0 ? 0 : 1, uo = f ? .17 : -.17;
    if (low) W.prism(B, POLE, x, F.y, z, P.rBase, P.rTop, P.h, 6); else B.cyl(P.rTop, P.rBase, P.h, 6, POLE, x, F.y + P.h / 2, z); W.solid(x, z, .25); pb(x, z, .42, .4);
    bx(B, 1.8, .1, .1, 0x7a7d80, v, P.armHV, 0); if (!low) for (i = -1; i <= 1; i++) bx(ctx.n, .09, .16, .09, 0xe8e6de, v + i * .75, P.armHV + .13, 0);
    bx(B, 1.2, .09, .09, 0x7a7d80, v, P.armLV, 0); if (!low) bx(ctx.n, .3, .28, .5, 0x55595c, v, P.cable, .3);
    if (o.trafo && low) { W.prism(B, 0x8a9096, X(v, .44), P.trafoY - P.trafoH / 2, Z(v, .44), P.trafoD / 2, P.trafoD / 2, P.trafoH, 5); } else if (o.trafo) { cy(B, P.trafoD / 2, P.trafoD / 2, P.trafoH, 6, 0x8a9096, v, P.trafoY, .44); bx(B, .1, .1, .5, 0x6a6e72, v, P.trafoY - .3, .2); }
    if (o.lamp) { bx(B, 1.5, .07, .07, STEEL, v - side * .75, P.lampY + .2, 0); bx(p, .6, .1, .24, 0xdadcd6, v - side * 1.5, P.lampY + .15, 0); bx(ctx.g, .45, .03, .16, 0xfff4d0, v - side * 1.5, P.lampY + .09, 0); }
    if (!low) { bx(p, .32, 1.22, .03, WHT, v, 2.5, uo); tq(ctx.t, o.ad || 'p_ad1', .3, 1.2, v, 2.5, uo, f, .02); bx(p, .14, .5, .03, 0x3a6a4a, v, 1.5, uo); tq(ctx.t, 'p_addr', .12, .48, v, 1.5, uo, f, .02); } }
  function wires(B, sA, sB, side) { var P = D.pole, oa = C.frame(sA), va = side * (oa.hw + .6), ax = oa.x + oa.nx * va, az = oa.z + oa.nz * va, anx = oa.nx, anz = oa.nz, ay = oa.y || 0, ob = C.frame(sB), vb = side * (ob.hw + .6), bx_ = ob.x + ob.nx * vb, bz = ob.z + ob.nz * vb, by = ob.y || 0, i;
    var L = [[-.75, P.armHV + .2, .5, .04], [0, P.armHV + .2, .5, .04], [.75, P.armHV + .2, .5, .04], [-.5, P.armLV + .1, .55, .04], [.5, P.armLV + .1, .55, .04], [.12, P.cable, .7, .08], [.12, P.cable - .35, .75, .06]];
    for (i = 0; i < L.length; i++) { if (low && (i === 1 || i === 4 || i === 6)) continue; sagwire(B, ax + anx * L[i][0], ay + L[i][1], az + anz * L[i][0], bx_ + ob.nx * L[i][0], by + L[i][1], bz + ob.nz * L[i][0], L[i][2], L[i][3], 0x4a4e52); } }
  function drop(B, s, side, toSide, vB, du, y) { fr(s); var v = side * (F.hw + .6); sagwire(B, X(v, 0), F.y + D.pole.armLV, Z(v, 0), X(toSide * (F.hw + vB), du), F.y + y, Z(toSide * (F.hw + vB), du), .3, .04, 0x4a4e52); }
  function poleList(s0, s1, step, side, m) { var L = [], s, q; for (s = Math.ceil(s0 / step) * step; s < s1; s += step) { if (clear(s, side, m)) L.push(s); q = s + step / 2; if (q < s1 && Math.abs(T.curvature(q)) > .01 && clear(q, side, m)) L.push(q); } return L; }
  // 가로수(은행나무 10m, 사각 식수대)
  // 가로수(10m): 구간마다 같은 수종(느티·은행·플라타너스), 사각 식수대. 그림자는 도로 방향으로 긴 타원(보도 안에 머물게)
  var KS = ['keyaki', 'ginkgo', 'plane', 'ginkgo'];
  function tree(ctx, s, side, seed) { fr(s); var p = ctx.p, v = side * (F.hw + 1.1), x = X(v, 0), z = Z(v, 0), H = D.tree.street * (.92 + (seed * 37 % 11) / 70), k = KS[Math.floor(s / 150) % KS.length], st = SX * F.tx + SZ * F.tz;
    if (!low) bx(ctx.n, 1.1, .08, 1.1, 0x6b5d4a, v, .2, 0); p.surf(JRD.SURF.leaf); bx(p, .8, .22, .8, 0x5f8646, v, .33, 0); p.surf(0); JRD.PLANT.add(seed & 1 ? 'azaleaF' : 'azalea', x, F.y + .2, z, F.ry, 1.1, .5, 1.1);
    C.tree(p, x, F.y + .2, z, k, H, seed, low, side * F.nx, side * F.nz); W.solid(x, z, .3);
    W.blob(x + F.tx * st * 1.4 + side * F.nx * .25, z + F.tz * st * 1.4 + side * F.nz * .25, 1.3, k === 'ginkgo' ? 1.7 : 2.3, F.ry, .23); }
  // 보행자 방호 울타리(파이프, 윗면 0.8) 4m 조각
  function rail4(B, c, v, y, h, w, a, b) { var t = w / 2, e = v > 0 ? -1 : 1; if (low) { t *= e; C.oq(B, c, [X(v + t, a), y, Z(v + t, a)], [X(v + t, b), y, Z(v + t, b)], [X(v + t, b), y + h, Z(v + t, b)], [X(v + t, a), y + h, Z(v + t, a)], e * F.nx, 0, e * F.nz); return; } C.oq(B, c, [X(v - t, a), y, Z(v - t, a)], [X(v - t, b), y, Z(v - t, b)], [X(v - t, b), y + h, Z(v - t, b)], [X(v - t, a), y + h, Z(v - t, a)], -F.nx, 0, -F.nz); C.oq(B, c, [X(v + t, a), y, Z(v + t, a)], [X(v + t, b), y, Z(v + t, b)], [X(v + t, b), y + h, Z(v + t, b)], [X(v + t, a), y + h, Z(v + t, a)], F.nx, 0, F.nz); }
  function fence(p, s, side) { fr(s + 2); var v = side * (F.hw + .3), h = D.pipeFence.h, y = F.y + .15; rail4(p, WHT, v, y + h - .06, .06, .05, -2, 2); if (!low) rail4(W.ctx.n, WHT, v, y + h * .5 - .02, .04, .04, -2, 2); if (!low || Math.round(s / 4) % 2) W.prism(p, WHT, X(v, -2), y, Z(v, -2), .04, .04, h, low ? 3 : 4); }
  // 버스정류장: 지붕·벤치·표지 기둥(원판 0.48)·시간표
  function busStop(ctx, s, side) { fr(s); var p = ctx.p, hw = F.hw, f = side > 0 ? 0 : 1, i, j, u = (f ? -1 : 1) * 2.7, v = side * (hw + .6), a0 = fry(0), a1 = fry(1), yd = F.y + D.busStop.h + .15 - D.busStop.discD / 2;
    for (i = -1; i <= 1; i += 2) for (j = 0; j < 2; j++) bx(p, .08, 2.45, .08, STEEL, side * (hw + (j ? 2.85 : 1.45)), 1.37, i * 1.9);
    W.shRect(X(side * (hw + 2.1), 0) + SX * .3, Z(side * (hw + 2.1), 0) + SZ * .3, 1.75, 4.6, F.ry, .23);
    bx(p, 1.9, .08, 4.4, 0xdfe3e2, side * (hw + 2.1), 2.62, 0); bx(p, .04, 1.5, 3.8, 0xa9c0c6, side * (hw + 2.88), 1.55, 0);
    bx(p, .4, .06, 1.8, 0x9a6a3a, side * (hw + 2.5), .15 + D.bench.h, 0); bx(p, .3, .4, .06, 0x555555, side * (hw + 2.5), .35, -.7); bx(p, .3, .4, .06, 0x555555, side * (hw + 2.5), .35, .7);
    cy(p, .04, .04, D.busStop.h, 5, STEEL, v, .15 + D.busStop.h / 2, u);
    ctx.t.poly('busDisc', DISC, .48, .48, X(v, u) + Math.sin(a0) * .03, yd, Z(v, u) + Math.cos(a0) * .03, a0); ctx.t.poly('busDisc', DISC, .48, .48, X(v, u) + Math.sin(a1) * .03, yd, Z(v, u) + Math.cos(a1) * .03, a1);
    bx(p, .04, .58, .36, WHT, v + side * .06, 1.55, u); tq(ctx.t, 'busTime', .33, .55, v + side * .06, 1.55, u, side > 0 ? 2 : 3, .025); }
  // 자판기(1.0×1.83×0.72) — 건물 앞, 도로를 본다
  function vend(ctx, s, side, k) { fr(s); var VD = D.vend, v = side * (F.hw + 3.08); W.shRect(X(v - side * .12, 0), Z(v - side * .12, 0), VD.d + .3, VD.w + .08, F.ry, .23); bx(ctx.p, VD.d, VD.h, VD.w, [0xd23b2f, 0xf0f0ea, 0x2f67b8][k], v, .15 + VD.h / 2, 0); tq(ctx.tg, ['vendR', 'vendW', 'vendB'][k], VD.w - .04, (VD.w - .04) * 1.7, v, .15 + VD.h / 2 + .02, 0, side > 0 ? 3 : 2, VD.d / 2 + .012); }
  function postbox(ctx, s, side) { fr(s); var PB = D.postbox, v = side * (F.hw + 2.55); pb(X(v, 0), Z(v, 0), .34, .15); bx(ctx.p, .14, .5, .14, 0x555555, v, .4, 0); bx(ctx.p, PB.d, .7, PB.w, 0xd2302a, v, 1.0, 0); tq(ctx.t, 'postFront', .44, .59, v, 1.0, 0, side > 0 ? 3 : 2, PB.d / 2 + .012); }
  function phone(ctx, s, side) { fr(s); var p = ctx.p, v = side * (F.hw + 2.5), i; W.shRect(X(v, 0) + SX * .25, Z(v, 0) + SZ * .25, 1.2, 1.2, F.ry, .23); bx(p, .9, 2.1, .9, 0xa9c4c8, v, 1.25, 0); bx(p, .98, .22, .98, 0x5f8f7a, v, 2.4, 0); bx(p, .98, .1, .98, 0x777a7c, v, .2, 0); for (i = 0; i < 4; i++) bx(p, .06, 2.1, .06, 0x6a6e72, v + (i % 2 ? .45 : -.45), 1.25, i < 2 ? .45 : -.45); }
  function bikes(ctx, s, side, n, vo) { if (!TP.bike) return; for (var i = 0; i < n; i++) { fr(s + i * .62); var v = side * (F.hw + vo); W.stamp(ctx.p, TP.bike, X(v, 0), F.y + .15, Z(v, 0), F.ry + PI / 2 + (i % 2 ? .12 : -.08), 1); } }
  // 제등(提灯): 지름 0.4 × 높이 0.55, 6각
  function lantern(p, x, yTop, z, col) { var LD = D.city, r = LD.lanternD / 2, h = LD.lanternH; if (low) p.cyl(r, r, h - .1, 6, col, x, yTop - h / 2, z); else { p.cyl(r * .98, r * .98, h * .36, 8, col, x, yTop - h / 2, z); p.cyl(r * .66, r * .98, h * .24, 8, sh(col, .94), x, yTop - h * .2, z); p.cyl(r * .98, r * .66, h * .24, 8, sh(col, .94), x, yTop - h * .8, z); p.cyl(r * .62, r * .62, .05, 5, 0x222222, x, yTop - .025, z); p.cyl(r * .62, r * .62, .05, 5, 0x222222, x, yTop - h + .025, z); } }
  // 상점가 장식등 기둥(5m, 구슬등 2개 + 현수막 0.45×1.8)
  function slamp(ctx, s, side, k) { fr(s); var p = ctx.p, col = 0x2f4f44, v = side * (F.hw + .45), x = X(v, 0), z = Z(v, 0), i, a = fry(0);
    cy(p, .06, .08, 4.9, 6, col, v, 2.6, 0); bx(p, 1.0, .06, .06, col, v, 4.95, 0); bx(p, .8, .05, .05, col, side * (F.hw + .85), 4.4, 0); W.solid(x, z, .2); pb(x, z, .26, .2);
    for (i = -1; i <= 1; i += 2) { ctx.g.add(ball, 0xf4ecd6, W.M(X(v + i * .45, 0), F.y + 4.72, Z(v + i * .45, 0), 0, .19)); p.cyl(.07, .13, .07, 6, col, X(v + i * .45, 0), F.y + 4.9, Z(v + i * .45, 0)); }
    if (k % 2 === 0) { var nm = ['n_sale', 'n_open', 'n_anzen', 'n_sale'][(k >> 1) % 4], vb = side * (F.hw + .78); ctx.t.quad2(nm, .45, 1.8, X(vb, 0), F.y + 3.25, Z(vb, 0), a); bx(p, .5, .03, .03, col, vb, 4.17, 0); bx(p, .5, .03, .03, col, vb, 2.33, 0); } }
  function lanterns(ctx, sA, sB, side, k) { var n = Math.round((sB - sA) / 2.5), j, px = 0, py = 0, pz = 0, st = low ? 2 : 1;
    for (j = 0; j <= n; j++) { fr(sA + (sB - sA) * j / n); var t = j / n, v = side * (F.hw + 1.2), x = X(v, 0), z = Z(v, 0), y = F.y + 4.38 - .3 * 4 * t * (1 - t);
      if (j > 0 && !low) W.wire(ctx.n, 0x3a3c3e, px, py, pz, x, y, z, .03); px = x; py = y; pz = z; if (j > 0 && j < n && j % st === 0) lantern(ctx.p, x, y - .06, z, (j + k) % 3 === 0 ? 0xf2ede0 : 0xd8382c); } }
  // 가게 앞 깃발(のぼり 0.45×1.8)
  function nobori(ctx, s, side, nm) { fr(s); var p = ctx.p, v = side * (F.hw + 1.85), vf = v - side * .26; bx(p, .3, .12, .3, 0x888888, v, .21, 0); cy(p, .015, .015, 2.6, 4, WHT, v, 1.45, 0); bx(p, .5, .02, .02, WHT, vf, 2.72, 0); ctx.t.quad2(nm, .45, 1.8, X(vf, 0), F.y + 1.8, Z(vf, 0), fry(0)); }
  // 상점가 입구 문: 실제 商店街 처럼 보도에 선 회색 철기둥 + 거리 이름판. 빨강·가로대 두 줄은 도리이로 읽혀서 쓰지 않는다
  function arch(ctx, s) { fr(s); var p = ctx.p, ST = 0x8b9396, hw = F.hw + .55, i, w = Math.min(2 * hw - 1.2, 7.4), h = w / asp('h_street'), y = 5.9;
    for (i = -1; i <= 1; i += 2) { bx(p, .34, y + h + .2, .34, ST, i * hw, (y + h + .2) / 2, 0); bx(p, .5, .9, .5, 0x6d7578, i * hw, .45, 0); bx(p, .4, .1, .4, 0x5f676a, i * hw, y + h + .25, 0); W.solid(X(i * hw, 0), Z(i * hw, 0), .3); pb(X(i * hw, 0), Z(i * hw, 0), .42, .35); }
    bx(p, 2 * hw, .16, .22, ST, 0, y - .2, 0); bx(p, w + .24, h + .24, .3, 0x2f5a45, 0, y + h / 2, 0); [-1, 1].forEach(function (k) { bx(p, hw - w / 2, .1, .16, ST, k * (hw + w / 2) / 2, y + h * .75, 0); }); tq(ctx.t, 'h_street', w, h, 0, y + h / 2, 0, 0, .16); tq(ctx.t, 'h_street', w, h, 0, y + h / 2, 0, 1, .16); }
  // 주유소: 캐노피 아랫면 5.0(12×18), 띠 간판, 가격판(1.2×1.8), 셀프
  function gas(ctx) { fr(C.GS); var p = ctx.p, c = ctx.c, GD = D.gasStand, hw = F.hw, v0 = hw + 3.1, H = GD.canopyY, vc = v0 + 2.5 + GD.canopyW / 2, i, j, A = asp('h_self');
    if (!W.far(X(v0 + 25, -14), Z(v0 + 25, -14), 0, 2) || !W.far(X(v0 + 25, 14), Z(v0 + 25, 14), 0, 2)) return;
    C.hq(p, 0xb9b7af, X(v0, -14), Z(v0, -14), X(v0, 14), Z(v0, 14), X(v0 + 25, 14), Z(v0 + 25, 14), X(v0 + 25, -14), Z(v0 + 25, -14), F.y + .13);
    W.shRect(X(vc, 0) + SX * 1.2, Z(vc, 0) + SZ * 1.2, GD.canopyW + 1.2, GD.canopyL + 1.2, F.ry, .21); W.shRect(X(v0 + 21.3, -1) + SX * .6, Z(v0 + 21.3, -1) + SZ * .6, 7.3, 16.8, F.ry, .21);
    bx(c, GD.canopyW, GD.canopyT, GD.canopyL, 0xf4f4f0, vc, H + GD.canopyT / 2, 0);
    // 캐노피 둘레 빨간 띠(옆면만 — 예전 상자는 아랫면 전체가 빨갛게 보였다) + 아랫면 조명 6개(발광)
    for (i = -1; i <= 1; i += 2) { bx(c, GD.canopyW + .06, .24, .06, 0xd6232a, vc, H + .2, i * (GD.canopyL / 2 + .01)); bx(c, .06, .24, GD.canopyL + .06, 0xd6232a, vc + i * (GD.canopyW / 2 + .01), H + .2, 0); }
    if (!low) for (i = -1; i <= 1; i += 2) for (j = -1; j <= 1; j++) { var lv = vc + i * 3, lu = j * 4.6, ly = F.y + H - .02;
      C.oq(ctx.g, 0xf4f6ee, [X(lv - .5, lu - .9), ly, Z(lv - .5, lu - .9)], [X(lv + .5, lu - .9), ly, Z(lv + .5, lu - .9)], [X(lv + .5, lu + .9), ly, Z(lv + .5, lu + .9)], [X(lv - .5, lu + .9), ly, Z(lv - .5, lu + .9)], 0, -1, 0); }
    tq(ctx.t, 'h_gas', 5.2, .65, vc - GD.canopyW / 2, H + .55, 0, 3, .03); tq(ctx.t, 'h_gas', 5.2, .65, vc, H + .55, -GD.canopyL / 2, 0, .03);
    for (i = 0; i < 2; i++) { var vi = vc + (i ? 3 : -3); bx(p, 1.1, .18, 7, 0xc9c7bf, vi, .22, 0);
      for (j = -1; j <= 1; j += 2) { bx(c, .45, H, .45, 0xe8e8e4, vi, H / 2, j * 5.5); bx(p, .55, 1.7, .9, 0xf2f2ee, vi, 1.16, j * 1.7); bx(p, .57, .3, .92, 0xd6232a, vi, 1.86, j * 1.7); bx(p, .58, .4, .5, 0x2a2d30, vi, 1.4, j * 1.7); } }
    if (!low) for (i = 0; i < 2; i++) { var vj = vc + (i ? 3 : -3), FU = [0xd6232a, 0xe8c020, 0x2f8f4a];   // 급유기: 유종별 노즐(빨강 레귤러·노랑 하이옥·초록 경유) 양면 + 화면 + 섬 끝 차막이 기둥
      for (j = -1; j <= 1; j += 2) { var k2, sv; for (sv = -1; sv <= 1; sv += 2) { for (k2 = 0; k2 < 3; k2++) bx(p, .07, .2, .12, FU[k2], vj + sv * .3, 1.05, j * 1.7 + (k2 - 1) * .26); bx(p, .04, .75, .04, 0x2a2c2e, vj + sv * .33, .62, j * 1.7 + .38); } }
      for (j = -1; j <= 1; j += 2) cy(p, .08, .08, .85, 6, 0xe8c020, vj, .73, j * 3.62); }
    bx(c, 6.5, 3.6, 16, 0xeeeeea, v0 + 21.3, 1.93, -1); bx(p, .06, 2.0, 12, 0x6f8f9a, v0 + 18.03, 1.4, -1); bx(p, .08, .7, 16, 0xd6232a, v0 + 18.01, 3.2, -1); tq(ctx.t, 'h_self', .55 * A, .55, v0 + 18.01, 3.2, -1, 3, .05);
    var up = -12.6, vp = v0 + .9; bx(p, 1.5, .45, .45, 0xb9bcbc, vp, .23, up); bx(p, 1.34, .2, .16, 0xd6232a, vp, 4.62, up); bx(p, .12, 2.6, .12, GREY, vp - .45, 1.43, up); bx(p, .12, 2.6, .12, GREY, vp + .45, 1.43, up); bx(p, 1.26, 1.86, .1, WHT, vp, 3.6, up); tq(ctx.t, 'gasPrice', 1.2, 1.8, vp, 3.6, up, 0, .055); tq(ctx.t, 'gasPrice', 1.2, 1.8, vp, 3.6, up, 1, .055);
    bx(p, .15, 2.0, 28, 0xe6e4dc, v0 + 24.9, 1.13, 0); bx(p, 17, 2.0, .15, 0xe6e4dc, v0 + 16.4, 1.13, -14); bx(p, 17, 2.0, .15, 0xe6e4dc, v0 + 16.4, 1.13, 14);
    if (C.pcar) { C.pcar(p, X(vc - 1.4, 1.5), F.y + .13, Z(vc - 1.4, 1.5), F.ry, 2, true); C.pcar(p, X(vc + 4.6, -2), F.y + .13, Z(vc + 4.6, -2), F.ry + PI, 5, true); } }
  // ── 구역별 배치 ──
  function downtown(ctx, own) { var p = ctx.p, z = W.zr('downtown'), s, k, sd, i, s0 = z.s0, s1 = z.s1 - 4; if (ctx.s1 < s0 || ctx.s0 > z.s1) return;
    var lim = 'lim' + T.sample(s0 + 30, S).limit, PD = poleList(s0 + 2, s1, 35, -1, 4);
    for (s = 17.5; s < s1; s += 35) if (own(s) && clear(s, 1, 3)) lamp(ctx, s, 1);
    for (i = 0; i < PD.length; i++) { s = PD[i]; if (!own(s)) continue; upole(ctx, s, -1, { trafo: i % 3 === 1, lamp: true, ad: i % 2 ? 'p_ad1' : 'p_ad2' }); if (i + 1 < PD.length) wires(ctx.n, s, PD[i + 1], -1); drop(ctx.n, s, -1, -1, 3.5, i % 2 ? 7 : -6, 6.4); }
    for (s = 8.75; s < s1; s += 17.5) if (own(s)) for (sd = -1; sd <= 1; sd += 2) if (clear(s, sd, 5)) tree(ctx, s, sd, Math.round(s));
    for (s = Math.ceil(ctx.s0 / 4) * 4; s < ctx.s1; s += 4) { if (s < s0 + 4 || s + 4 > s1) continue; for (sd = -1; sd <= 1; sd += 2) if (clear(s + 2, sd, 9)) fence(p, s, sd); }
    if (own(14)) sign(ctx, 14, 1, 0, [[lim, .6], ['noparking', .6]]); if (own(30)) sign(ctx, 30, 1, 0, [['route', .6, 'r']]);
    IXs.forEach(function (q, qi) { if (own(q.s)) signals(ctx, q, qi);
      if (own(q.s + 20)) sign(ctx, q.s + 20, 1, 0, [[lim, .6], ['noparking', .6]]); if (own(q.s - 20)) sign(ctx, q.s - 20, -1, 1, [[lim, .6]]);
      if (own(q.s - 11.6)) sign(ctx, q.s - 11.6, 1, 0, [['xwalk', .7, 'p']]); if (own(q.s + 11.6)) sign(ctx, q.s + 11.6, -1, 1, [['xwalk', .7, 'p']]); });
    [[50, 'guideA'], [262, 'guideB'], [462, 'guideA']].forEach(function (e) { if (own(e[0])) guide(ctx, e[0], 1, e[1]); });
    C.BUS.forEach(function (e) { if (own(e[0])) busStop(ctx, e[0], e[1]); });
    for (s = 22, k = 0; s < s1; s += 47, k++) { sd = k % 2 ? -1 : 1; if (!own(s) || !clear(s, sd, 8) || C.blocked(s)) continue; vend(ctx, s, sd, k % 3); if (k % 2 === 0) vend(ctx, s + 1.08, sd, (k + 1) % 3); }
    if (own(92)) postbox(ctx, 92, 1); if (own(64)) phone(ctx, 64, 1); if (own(296)) bikes(ctx, 296, 1, 4, 2.6); if (own(590)) bikes(ctx, 590, -1, 3, 2.6);
    if (own(C.GS)) gas(ctx); }
  function shoten(ctx, own) { var z = W.zr('shotengai'), s0 = z.s0 + 8, s1 = z.s1 - 8, s, i, k, sd, PD = []; if (ctx.s1 < z.s0 || ctx.s0 > z.s1) return;
    if (own(z.s0 + 5)) sign(ctx, z.s0 + 5, 1, 0, [['lim' + T.sample(z.s0 + 40, S).limit, .6], ['noparking', .6]]);
    for (s = Math.ceil(s0 / 30) * 30; s < s1; s += 30) PD.push(s);
    for (i = 0; i < PD.length; i++) { s = PD[i]; if (!own(s)) continue; upole(ctx, s, -1, { trafo: i % 2 === 0, ad: i % 2 ? 'p_ad1' : 'p_ad2' }); if (i + 1 < PD.length) wires(ctx.n, s, PD[i + 1], -1);
      drop(ctx.n, s, -1, -1, 2.5, 4, 5.6); drop(ctx.n, s, -1, 1, 2.5, -5, 6.0); if (!low) drop(ctx.n, s, -1, 1, 2.5, 9, 6.3); }
    for (sd = -1; sd <= 1; sd += 2) { var off = sd > 0 ? 0 : 7.5; for (s = Math.ceil((ctx.s0 - off) / 15) * 15 + off; s < ctx.s1; s += 15) { if (s < s0 + 6 || s > s1 - 6) continue; k = Math.round((s - off) / 15); slamp(ctx, s, sd, k); if (s + 15 <= s1 - 6) lanterns(ctx, s, s + 15, sd, k); } }
    for (s = s0 + 11, k = 0; s < s1 - 4; s += 12, k++) if (own(s)) nobori(ctx, s, k % 2 ? 1 : -1, ['n_ramen', 'n_open', 'n_shinmai', 'n_sale'][k % 4]);
    [z.s0 + 10, z.s1 - 12].forEach(function (sa) { if (own(sa)) arch(ctx, sa); });
    if (own(s0 + 40)) bikes(ctx, s0 + 40, 1, 3, 1.7); if (own(s0 + 170)) bikes(ctx, s0 + 170, -1, 3, 1.7);
    if (own(z.s1 - 6)) guide(ctx, z.s1 - 6, 1, 'guideC'); }
  // 램프·고가: 제한속도 표지(방호벽 위, 지름 0.9)
  function express(ctx, own) { var el = T.features.elevated, list = [el.s0 - 160, el.s0 + 15, el.s0 + 415, el.s0 + 815, el.s1 + 10], i, s;
    for (i = 0; i < list.length; i++) { s = list[i]; if (own(s)) sign(ctx, s, 1, 0, [['lim' + T.sample(s + 5, S).limit, .9]], { v: .5, yb: 2.2, lift: .9 }); } }   // 문형 표지판 글자는 track_city.js 가 붙인다
  C.K = { fr: fr, F: F, X: X, Z: Z, bx: bx, cy: cy, tq: tq, fry: fry, sign: sign, asp: asp, lantern: lantern, upole: upole, wires: wires, vend: vend, guide: guide,
    bind: function () { W = JRD.W; T = JRD.track; Q = W.Q; TP = JRD.WP.TP(); IXs = T.features.intersections; low = Q.density < .5; DW = []; } };
  C.furn = function (ctx) {
    W = JRD.W; T = JRD.track; Q = W.Q; TP = JRD.WP.TP(); ico = ico || new THREE.IcosahedronGeometry(1, 0); ball = ball || new THREE.SphereGeometry(1, low ? 6 : 10, low ? 4 : 7); IXs = T.features.intersections; low = Q.density < .5;
    var a = ctx.s0, b = ctx.s1, c = ctx.c, O;
    function own(s) { return s >= a && s < b; }
    downtown(ctx, own); shoten(ctx, own); express(ctx, own);
    // 육교
    for (var oi = 0; oi < 2; oi++) { var obs = oi ? C.OB2 : C.OB; if (obs >= a && obs < b) { O = C.frame(obs); var hw2 = O.hw + 4.8, r2 = Math.atan2(-O.nz, O.nx), yd = 5.6, i; c.box(2 * hw2 + 2.4, .6, 2.4, 0x9aa0a4, O.x, yd - .3, O.z, r2); c.box(2 * hw2 + 2.4, 1.0, .08, 0xc9d3d8, O.x + O.tx * 1.15, yd + .5, O.z + O.tz * 1.15, r2); c.box(2 * hw2 + 2.4, 1.0, .08, 0xc9d3d8, O.x - O.tx * 1.15, yd + .5, O.z - O.tz * 1.15, r2);
      W.shRect(O.x + SX * 1.3, O.z + SZ * 1.3, 2 * hw2 + 2.4, 2.6, ry(O), .07);
      for (i = -1; i <= 1; i += 2) { var ox = O.x + O.nx * i * hw2, oz = O.z + O.nz * i * hw2; c.box(.8, yd - .5, .8, 0x8f969a, ox, (yd - .5) / 2, oz, ry(O)); W.solid(ox, oz, .5);
        var dr = i > 0 ? 1 : -1, ex = ox + O.tx * dr * 14, ez = oz + O.tz * dr * 14; // 계단: 갑판 끝에서 옆으로 14m 내려감
        C.oq(c, 0x9fa4a6, [ox - O.nx * i * 1.1, yd, oz - O.nz * i * 1.1], [ox + O.nx * i * 1.1, yd, oz + O.nz * i * 1.1], [ex + O.nx * i * 1.1, .1, ez + O.nz * i * 1.1], [ex - O.nx * i * 1.1, .1, ez - O.nz * i * 1.1], 0, 1, 0);
        C.oq(c, 0x8a9094, [ox + O.nx * i * 1.1, yd, oz + O.nz * i * 1.1], [ex + O.nx * i * 1.1, .1, ez + O.nz * i * 1.1], [ex + O.nx * i * 1.1, 1.2, ez + O.nz * i * 1.1], [ox + O.nx * i * 1.1, yd + 1, oz + O.nz * i * 1.1], O.nx * i, 0, O.nz * i); } } }
  };
  // 편의점·주차빌딩(슬롯 대신)
  var CST = null, TRB = null;   // 편의점 소품 템플릿(JRD.WI, 한 번만 만든다)
  C.special = function (ctx) { var a = ctx.s0, b = ctx.s1, c = ctx.c, p = ctx.p, g = ctx.g, r = ctx.r, O, i, o;
    if (C.CV >= a && C.CV < b) { O = C.frame(C.CV); var v0 = O.hw + 11, vF = v0, vB = v0 + 12, u0 = -8, u1 = 8, fx = -O.nx, fz = -O.nz; o = { u0: u0, u1: u1, vF: vF, vB: vB, y0: 0, n: 1, fh: D.conv.h, wall: 0xf4f4f0, win: 0x4f6678, side: 1, sw: 0, back: 1, g: 0 };
      if (W.far(O.x + O.nx * vB, O.z + O.nz * vB, 0, 2) && W.far(O.x + O.nx * vF + O.tx * u1, O.z + O.nz * vF + O.tz * u1, 0, 2)) { C.block(c, o, r); C.shBox(u0, u1, vF, vB, .9, .3, .4, .08); var cs = [0x2f8f6a, 0xf4f4f0, 0xe9962a];
        var fy = [3.0, 3.12, 3.88, 4.0]; for (i = 0; i < 3; i++) C.fq(g, [cs[2], cs[1], cs[0]][i], C.px(u0, vF), C.pz(u0, vF), C.px(u1, vF), C.pz(u1, vF), fy[i], fy[i + 1], fx, fz, .05); C.fq(g, 0xe6f2ea, C.px(u0 + 1, vF), C.pz(u0 + 1, vF), C.px(u1 - 1, vF), C.pz(u1 - 1, vF), .3, .3 + D.conv.glassH, fx, fz, .04);
        if (!low) { var ip = function (col, ua, ub, ya, yb, off) { C.fq(p, col, C.px(ua, vF), C.pz(ua, vF), C.px(ub, vF), C.pz(ub, vF), ya, yb, fx, fz, off); };   // 유리 안쪽: 알루미늄 틀·자동문·창가 잡지 선반·ATM
          ip(0x8d9396, u0 + 1, u1 - 1, .3, .42, .046); ip(0xa9aeb0, u0 + 1, u1 - 1, 2.78, 2.9, .046); for (i = 0; i <= 7; i++) ip(0xa9aeb0, u0 + .95 + i * 2, u0 + 1.05 + i * 2, .3, 2.9, .047);
          ip(0x5d6366, -1.08, -.95, .3, 2.62, .048); ip(0x5d6366, .95, 1.08, .3, 2.62, .048); ip(0x5d6366, -1, 1, 2.5, 2.62, .048); ip(0x7e8689, -.025, .025, .3, 2.5, .048);
          ip(0x7a8086, u0 + 1.1, -1.15, .42, 1.15, .045); ip(0x7a8086, 1.15, u1 - 1.1, .42, 1.15, .045);
          for (i = 0; i < 10; i++) { var mu = u0 + 1.4 + i * 1.35; if (Math.abs(mu + .27) < 1.5) continue; ip([0xc9b48a, 0x9fb2c4, 0xc79a9a, 0xb7c49b, 0xd8d2c4][i % 5], mu, mu + .55, .82, 1.1, .049); }
          ip(0x9aa3a8, u0 + 1.3, u0 + 2.2, .42, 1.85, .05); ip(0x3d5a78, u0 + 1.45, u0 + 2.05, 1.25, 1.6, .052); }
        fr(C.CV); tq(ctx.tg, 'h_conv', 8, D.conv.fasciaH, vF, 3.5, 0, 3, .08);                     // 간판 띠 8×1.0(발광)
        var vp = F.hw + 3.9, py = D.conv.poleSignY; cy(p, .1, .12, py - .8, 6, STEEL, vp, (py - .8) / 2, u0 - .6); bx(p, 1.7, 1.7, .22, WHT, vp, py, u0 - .6); tq(ctx.tg, 'convPole', 1.6, 1.6, vp, py, u0 - .6, 0, .115); tq(ctx.tg, 'convPole', 1.6, 1.6, vp, py, u0 - .6, 1, .115);
        for (i = 0; i < 6; i++) { bx(p, 5.0, .02, .1, 0xe8e8e2, F.hw + 8.3, .05, -6.75 + i * 2.7); if (C.pcar && (i === 0 || i === 2 || i === 3)) C.pcar(p, X(F.hw + 8.4, -5.4 + i * 2.7), .04, Z(F.hw + 8.4, -5.4 + i * 2.7), F.ry + PI / 2, i * 3 + 1); }
        if (!low && JRD.WI && JRD.WI.carStop) { CST = CST || JRD.WI.carStop(); TRB = TRB || JRD.WI.trashBox(); fr(C.CV);   // 차막이(칸마다) + 분별 쓰레기통(가게 벽 앞, 자동문 왼쪽 — 빈 칸 앞)
          for (i = 0; i < 5; i++) { var cu = -5.4 + i * 2.7, cvv = F.hw + 10.05; W.stamp(p, CST, X(cvv, cu), F.y + .04, Z(cvv, cu), fry(3)); }
          W.stamp(p, TRB, X(vF - .32, -2.1), F.y + .04, Z(vF - .32, -2.1), fry(3)); }
        bikes(ctx, C.CV + 6.2, 1, 2, 10.2); O = C.frame(C.CV);
        C.hq(p, 0x7c7e80, C.px(u0 - 1, O.hw + 3.6), C.pz(u0 - 1, O.hw + 3.6), C.px(u1 + 1, O.hw + 3.6), C.pz(u1 + 1, O.hw + 3.6), C.px(u1 + 1, vF), C.pz(u1 + 1, vF), C.px(u0 - 1, vF), C.pz(u0 - 1, vF), .03); } }
    if (C.CP >= a && C.CP < b) { O = C.frame(C.CP); var vF2 = -(O.hw + 3.5), vB2 = vF2 - 22, hw = 15, fx2 = O.nx, fz2 = O.nz;
      if (W.far(C.px(-hw, vB2), C.pz(-hw, vB2), 0, 2) && W.far(C.px(hw, vB2), C.pz(hw, vB2), 0, 2)) { C.shBox(-hw, hw, vF2, vB2, .7, .3, .5, .23); for (i = 0; i < 5; i++) { var y = i * 3.1; c.box(30, .4, 22, 0xb9b9b4, O.x + O.nx * (vF2 + vB2) / 2, y + .2, O.z + O.nz * (vF2 + vB2) / 2, ry(O)); C.fq(c, 0x2e3033, C.px(-hw, vF2), C.pz(-hw, vF2), C.px(hw, vF2), C.pz(hw, vF2), y + .5, y + 2.5, fx2, fz2, .06); C.fq(c, 0xd9d9d4, C.px(-hw, vF2), C.pz(-hw, vF2), C.px(hw, vF2), C.pz(hw, vF2), y + 2.5, y + 3.2, fx2, fz2, .05); }
        C.fq(c, 0xcfcfca, C.px(hw, vF2), C.pz(hw, vF2), C.px(hw, vB2), C.pz(hw, vB2), 0, 15.5, O.tx, O.tz); C.fq(c, 0xc4c4bf, C.px(-hw, vF2), C.pz(-hw, vF2), C.px(-hw, vB2), C.pz(-hw, vB2), 0, 15.5, -O.tx, -O.tz); C.fq(c, 0xc4c4bf, C.px(-hw, vB2), C.pz(-hw, vB2), C.px(hw, vB2), C.pz(hw, vB2), 0, 15.5, -fx2, -fz2);
        c.box(6, 1.6, .3, 0x2f67b8, C.px(0, vF2), 16.4, C.pz(0, vF2), ry(O)); fr(C.CP); tq(ctx.t, 'h_parking', 6, 1.5, vF2, 16.4, 0, 2, .17); } } };
  var PAL_TR = JRD.PAL.trunk;
})();
