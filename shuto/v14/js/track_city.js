// track_city.js — 도심·고가도로 코스 정의(JRD.track.use('city')) + 메쉬(JRD.track.buildCity). track_mesh.js 다음에 로드.
(function () {
  'use strict';
  var T = JRD.track;
  // 존: 0 도심, 1 상점가, 2 램프(오르막·내리막), 3 고가, 4 강변. [종류,a,b,존,끝높이,태그]
  var G = 0.04;
  var CMD = [
    ['S', 200, 0, 0, G, 'd1'], ['A', 30, 90, 0, G], ['S', 150, 0, 0, G, 'd2'], ['A', 30, -90, 0, G], ['S', 230, 0, 0, G, 'd3'],
    ['S', 60, 0, 1, G, 'sh'], ['A', 150, 90, 1, G], ['S', 40, 0, 1, G],
    ['S', 170, 0, 2, 9.04, 'ramp1'],
    ['A', 120, 90, 3, 9.04, 'el0'], ['S', 380, 0, 3, 9.04], ['A', 150, -30, 3, 9.04], ['S', 200, 0, 3, 9.04], ['A', 150, 30, 3, 9.04], ['S', 100, 0, 3, 9.04],
    ['A', 100, 90, 3, 9.04], ['S', 40, 0, 3, 9.04, 'el1'],
    ['S', 170, 0, 2, G, 'ramp2'],
    ['S', -2, 0, 4, G, 'rs'], ['A', 80, 90, 4, G], ['S', -1, 0, 4, G, 'riv'], ['S', 40, 0, 4, G], ['S', 60, 0, 4, G, 'bridge'], ['S', 40, 0, 4, G]
  ];
  var IX = [[0, 120], [1, 70], [2, 70], [2, 170]]; // [명령 순번(d1,d2,d3), 오프셋]
  T.defs.city = {
    city: true, y0: G, CMD: CMD,
    ZN: ['downtown', 'shotengai', 'ramp', 'elevated', 'riverside'], ZWID: [14, 7, 8, 8, 8] /* 3.25×4+0.5×2 / 3.0×2+0.5×2 / 3.5×2+0.5×2 / 3.25×2+0.75×2 */, ZLIM: [40, 30, 40, 60, 50],
    features: function (T, c) {
      var F = T.features, fi = c.featIdx, cs = c.cs, CW = 10, tags = ['d1', 'd2', 'd3'];
      F.intersections = IX.map(function (q) { return { s: cs(fi[tags[q[0]]]) + q[1], crossWidth: CW }; });
      F.crosswalkS = []; F.stopLines = [];
      F.intersections.forEach(function (x) { F.crosswalkS.push(x.s - CW / 2 - 4, x.s + CW / 2 + 4); F.stopLines.push(x.s - CW / 2 - 8 /* 횡단보도(2~6m) 2m 앞 */); });
      var e0 = cs(fi.el0), e1 = cs(fi.el1 + 1);
      F.elevated = { s0: e0, s1: e1, height: 9 };
      F.gantries = [e0 + 140, e0 + 470, e0 + 800].filter(function (s) { return s < e1 - 60; });
      F.bridge = { s0: cs(fi.bridge), s1: cs(fi.bridge + 1) };
      var m = c.interp((F.bridge.s0 + F.bridge.s1) / 2, {}), nx = m.tz, nz = -m.tx, par = Math.min(330, c.cmdLen[fi.riv] + 40);
      var p1 = [m.x + nx * 26, m.z + nz * 26];
      F.river = { x: m.x, z: m.z, tx: m.tx, tz: m.tz, nx: nx, nz: nz, y: -2.2, halfWidth: 12, bankWidth: 6, depth: 4.2,
        pts: [[p1[0] - m.tx * par, p1[1] - m.tz * par], p1, [m.x - nx * 80, m.z - nz * 80]] };
    },
    ground: function (T, c) {
      var P = T.features.river.pts, sm = c.sm, ZO = c.ZO, W = c.W, br = T.features.bridge, i;
      function seg(x, z, a, b) { var dx = b[0] - a[0], dz = b[1] - a[1], t = ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz); t = t < 0 ? 0 : t > 1 ? 1 : t; var px = a[0] + dx * t - x, pz = a[1] + dz * t - z; return px * px + pz * pz; }
      T.groundY = function (x, z) {
        var d = Math.sqrt(Math.min(seg(x, z, P[0], P[1]), seg(x, z, P[1], P[2])));
        return -4.2 * (1 - sm((d - 12) / 6));
      };
      for (i = 0; i <= c.N; i++) {
        var hw = W[i] * 0.5, zi = ZO[i], s = i * c.ds, wall = zi === 2 || zi === 3 || (zi === 4 && s > br.s0 && s < br.s1);
        c.EL[i] = c.ER[i] = wall ? hw - 0.6 : hw - 0.75; // 차 중심 한계: 차체(반폭 0.85)가 방호벽(+0.3)·연석을 넘지 않게
      }
    }
  };

  // ── 메쉬 ──
  var PAL = JRD.PAL, M = null, SCR = {}, rr = 0, gg = 0, bb = 0;
  function rgb(h) { rr = ((h >> 16) & 255) / 255; gg = ((h >> 8) & 255) / 255; bb = (h & 255) / 255; }
  function quad(b, a, b1, c, d) { // 점 배열 [x,y,z] 4개, 법선은 (b1-a)×(c-a)
    var ux = b1[0] - a[0], uy = b1[1] - a[1], uz = b1[2] - a[2], wx = c[0] - a[0], wy = c[1] - a[1], wz = c[2] - a[2];
    var nx = uy * wz - uz * wy, ny = uz * wx - ux * wz, nz = ux * wy - uy * wx, m = Math.sqrt(nx * nx + ny * ny + nz * nz) || 1; nx /= m; ny /= m; nz /= m;
    var P = [a, b1, c, a, c, d], i;
    for (i = 0; i < 6; i++) { b.p.push(P[i][0], P[i][1], P[i][2]); b.n.push(nx, ny, nz); b.c.push(rr, gg, bb); }
  }
  var Cf = null;
  function pt(lat, d, y) { return [Cf.x + Cf.nx * lat + Cf.tx * d, Cf.y + y + 0.06, Cf.z + Cf.nz * lat + Cf.tz * d]; }
  // 교차로 기준 프레임 Cf 에서 수평 사각형(d0<d1, l0<l1 이면 +y)
  function flat(b, d0, d1, l0, l1, y) { quad(b, pt(l0, d0, y), pt(l0, d1, y), pt(l1, d1, y), pt(l1, d0, y)); }
  function vq(b, d, l0, l1, y0, y1, towardNeg) { // d 위치에서 lat l0..l1, 높이 y0..y1 인 세로면
    if (towardNeg) quad(b, pt(l1, d, y0), pt(l0, d, y0), pt(l0, d, y1), pt(l1, d, y1)); else quad(b, pt(l0, d, y0), pt(l1, d, y0), pt(l1, d, y1), pt(l0, d, y1));
  }

  var SH = [0.5, 0.5, 0.5, 0.5, 0.75]; // 길어깨(포장 끝 ~ 외측선 중심): 도심(4차로 3.25), 상점가(3.0), 램프·고가(3.5), 강변(3.25)
  T.buildCity = function (scene, Q) {
    M = T._m; Q = Q || JRD.Q;
    var L = T.length, CH = Q.density < 0.5 ? 450 : 150, // 저화질: 노면 청크 3배(드로콜 절반, 삼각형 같음)
        nch = Math.ceil(L / CH), B = [], TXB = [], i, s, F = T.features, br = F.bridge, el = F.elevated, IXs = F.intersections, CW = IXs[0].crossWidth;
    for (i = 0; i < nch; i++) B.push(new JRD.Builder());
    var wrap = M.wrapS, CI = function (s) { return Math.min(nch - 1, Math.floor(wrap(s, L) / CH)); }, CB = function (s) { return B[CI(s)]; };
    var col = M.col, face = M.face, strip = M.strip, prism = M.prism, line = M.line, dash = M.dash, tmp = {}, DM = JRD.DIM, LN = DM.line, lw = LN.w, RT = DM.roadText;
    var LW = 0xdcdcd6, LY = 0xd9ae2c, DC = new M.Decals(nch, CH, L), lowQ = Q.density < 0.5;
    var SLo = CW / 2 + 8, AP = SLo + 30; // 교차로 중심 → 정지선, → 진로변경 금지(노란 실선) 시작
    function ixD(s) { var d = 1e9, q, e; for (q = 0; q < IXs.length; q++) { e = s - IXs[q].s; if (Math.abs(e) < Math.abs(d)) d = e; } return d; }
    var bar = [[el.s0 + 300, el.s0 + 420]];
    // 분할점
    var pts = [], k, nextCh; s = 0;
    while (s < L - 0.5) { pts.push(s); k = Math.abs(T.curvature(s)); var st = k > 0.007 ? 2 : k > 0.002 ? 4 : 10; nextCh = (Math.floor(s / CH + 1e-6) + 1) * CH; s = Math.min(s + st, nextCh); }
    IXs.forEach(function (x) { pts.push(x.s - CW / 2, x.s + CW / 2, x.s - SLo, x.s + SLo, x.s - AP, x.s + AP); }); pts.push(br.s0, br.s1);
    pts.sort(function (a, b) { return a - b; });
    var bps = [pts[0]]; for (i = 1; i < pts.length; i++) if (pts[i] - bps[bps.length - 1] > 0.4) bps.push(pts[i]); bps.push(L);
    var SWC = [0xb9b8b2, 0xb8a08c, 0xa9a8a2, 0xa9a8a2, 0xb9b8b2], SWW = [3, 2, 0, 0, 1.5], KC = 0x9c9d99, KT = 0xc6c6c0, TAC = 0xd2ae42, PV = JRD.SURF.paving, CR = JRD.SURF.concrete;
    for (i = 0; i < bps.length - 1; i++) {
      var sa = bps[i], sb = bps[i + 1], sm = (sa + sb) * 0.5, b = CB(sm), zi = T.zoneIndexAt(sm), inBr = sm > br.s0 && sm < br.s1, sh = SH[zi];
      var hw = T.sample(sm, tmp).width * 0.5, kc = Math.abs(T.curvature(sm)), dI = ixD(sm), aI = Math.abs(dI), gap = aI < CW / 2 + 0.1;
      var pf = Math.sin(Math.floor(sm / 40) * 12.9898) * 43758.5453, f = 1 + ((pf - Math.floor(pf)) - 0.5) * 0.04;
      col(JRD.shade(zi === 1 ? 0x636567 : (zi === 2 || zi === 3) ? 0x43464a : PAL.asphalt, f)); b.surf(JRD.SURF.asphalt); strip(b, sa, sb, 0, -1, 0, 1, 0); b.surf(0);
      // 외측선(0.15)
      col(LW);
      if (!gap) { line(b, sa, sb, -sh, 1, lw); line(b, sa, sb, sh, -1, lw); }
      // 중앙선·차선: 4차로 = 흰 실선 중앙선 + 흰 점선 차선(교차로 앞 30m 는 노란 실선) / 램프·고가·급커브 = 노란 실선 1줄 / 그 외 흰 점선
      if (zi === 0) {
        if (!gap) {
          line(b, sa, sb, 0, 0, 0.2);
          if (aI > SLo) for (var sg = -1; sg <= 1; sg += 2) {
            var lo = sg * (hw - sh) * 0.5;
            if (aI < AP && sg * dI < 0) { col(LY); line(b, sa, sb, lo, 0, lw); col(LW); } else dash(b, sa, sb, LN.dash + LN.gap, LN.dash, lo, 0, lw);
          }
        }
      } else if (zi === 2 || zi === 3 || (zi === 4 && (kc > 0.0065))) { col(LY); line(b, sa, sb, 0, 0, lw); }
      else dash(b, sa, sb, LN.dash + LN.gap, LN.dash, 0, 0, lw);
      // 보도: 연석(0.15 높이, 윗면 0.18) + 보도 + 노란 점자블록(폭 0.3, 차도 쪽에서 0.6 안쪽 — 단색 띠)
      if ((zi === 0 || zi === 1 || zi === 4) && !inBr && !gap) {
        var w = SWW[zi], tac = (zi === 0 || zi === 1) && !lowQ, h = DM.curbH;
        b.surf(CR); if (!lowQ) { col(0x9a9b97); strip(b, sa, sb, -0.45, 1, 0, 1, 0.012); strip(b, sa, sb, 0, -1, 0.45, -1, 0.012); }   // L형 측구(콘크리트 0.45m, 길어깨 안)
        col(KT); strip(b, sa, sb, 0, 1, 0.18, 1, h); strip(b, sa, sb, -0.18, -1, 0, -1, h); b.surf(PV);
        col(SWC[zi]);
        if (tac) {
          strip(b, sa, sb, 0.18, 1, 0.6, 1, h); strip(b, sa, sb, 0.9, 1, w, 1, h); strip(b, sa, sb, -0.6, -1, -0.18, -1, h); strip(b, sa, sb, -w, -1, -0.9, -1, h);
          b.surf(0); col(TAC); strip(b, sa, sb, 0.6, 1, 0.9, 1, h); strip(b, sa, sb, -0.9, -1, -0.6, -1, h);
        } else { strip(b, sa, sb, 0.18, 1, w, 1, h); strip(b, sa, sb, -w, -1, -0.18, -1, h); }
        b.surf(0); col(KC); face(b, sa, sb, 0, 1, 0, 0, 1, h); face(b, sa, sb, 0, -1, h, 0, -1, 0); if (!lowQ) { face(b, sa, sb, w, 1, h, w, 1, 0); face(b, sa, sb, -w, -1, 0, -w, -1, h); }   // 저화질: 보도 바깥쪽(안 보이는) 턱면 생략
      }
      // 강변 난간(왼쪽=강쪽): 가로대 2줄
      if (zi === 4 && !inBr) { col(0xd8d8d2); prism(b, sa, sb, 1.55, 1, 1.63, 1, 0.92, 1.0, 1 | 2 | 4); prism(b, sa, sb, 1.56, 1, 1.62, 1, 0.5, 0.56, 1 | 2 | 4); }
      // 램프·고가: 측구 0.3 + 콘크리트 방호벽(높이 1.05, 두께 0.4)
      if (zi === 2 || zi === 3) {
        var wh = DM.express.wallH; b.surf(CR);
        col(0xa9a9a4); strip(b, sa, sb, 0, 1, 0.3, 1, 0); strip(b, sa, sb, -0.3, -1, 0, -1, 0);
        col(0xb5b3ac); face(b, sa, sb, 0.3, 1, 0, 0.3, 1, wh); face(b, sa, sb, -0.3, -1, wh, -0.3, -1, 0);
        col(0xc6c4bd); strip(b, sa, sb, 0.3, 1, 0.7, 1, wh); strip(b, sa, sb, -0.7, -1, -0.3, -1, wh);
        col(0xa3a29c); face(b, sa, sb, 0.7, 1, wh, 0.7, 1, 0); face(b, sa, sb, -0.7, -1, 0, -0.7, -1, wh);
        col(0x8e8e8a); face(b, sa, sb, -0.9, -1, -1.2, -0.9, -1, 0); face(b, sa, sb, 0.9, 1, 0, 0.9, 1, -1.2); face(b, sa, sb, 0.9, 1, -1.2, -0.9, -1, -1.2);
        var inBar = false; bar.forEach(function (r) { if (sm > r[0] && sm < r[1]) inBar = true; });
        if (zi === 3 && inBar) { col(0xdbe6ec); prism(b, sa, sb, 0.42, 1, 0.58, 1, 2.05, 2.2, 1 | 2 | 4); } b.surf(0);
      }
      // 다리(강변)
      if (inBr) {
        col(PAL.concrete); strip(b, sa, sb, 0, 1, 0.9, 1, 0); strip(b, sa, sb, -0.9, -1, 0, -1, 0);
        col(0x8e8e8a); face(b, sa, sb, -0.9, -1, -0.9, -0.9, -1, 0); face(b, sa, sb, 0.9, 1, 0, 0.9, 1, -0.9); face(b, sa, sb, 0.9, 1, -0.9, -0.9, -1, -0.9);
        col(0xe6e6e0); prism(b, sa, sb, 0.74, 1, 0.86, 1, 0.55, 0.65, 1 | 2 | 4); prism(b, sa, sb, 0.74, 1, 0.86, 1, 0.92, 1.02, 1 | 2 | 4);
        prism(b, sa, sb, -0.86, -1, -0.74, -1, 0.55, 0.65, 1 | 2 | 4); prism(b, sa, sb, -0.86, -1, -0.74, -1, 0.92, 1.02, 1 | 2 | 4);
      }
    }
    // 신축이음(40m)
    col(0x3a3c40);
    for (s = Math.ceil(el.s0 / 40) * 40; s < el.s1; s += 40) strip(CB(s), s - 0.15, s + 0.15, 0, -1, 0, 1, 0.015);
    // 횡단보도(0.45/0.45, 폭 4)·정지선(0.45, 양방향)
    col(LW);
    F.crosswalkS.forEach(function (cs) { M.zebra(CB(cs), cs, 0.3); });
    IXs.forEach(function (x) {
      var w3 = T.sample(x.s, tmp).width * 0.5 - SH[0] - lw / 2, a = x.s - SLo, e = x.s + SLo;
      strip(CB(a), a - LN.stopW / 2, a + LN.stopW / 2, 0.1, 0, w3, 0, 0.03); strip(CB(e), e - LN.stopW / 2, e + LN.stopW / 2, -w3, 0, -0.1, 0, 0.03);
    });
    // 시작선
    var sw = T.sample(0, tmp).width * 0.5 - SH[0], c, j;
    for (c = 0, j = -sw; j < sw - 0.01; j += 0.5, c++) { col((c & 1) ? 0x222222 : LW); strip(B[0], -0.3, 0, j, 0, j + 0.5, 0, 0.03); col((c & 1) ? LW : 0x222222); strip(B[0], 0, 0.3, j, 0, j + 0.5, 0, 0.03); }
    // 교차로 골목(40m): 아스팔트·선·횡단보도·정지선·보도
    IXs.forEach(function (x) {
      var C = T.sample(x.s, {}), hw = C.width * 0.5, b = CB(x.s), sd, r0 = hw, r1 = hw + 3 + 40, cw2 = x.crossWidth / 2, zp = LN.zebraW + LN.zebraGap; Cf = C;
      for (sd = -1; sd <= 1; sd += 2) {
        var a = sd > 0 ? r0 : -r1, z = sd > 0 ? r1 : -r0, e0 = sd > 0 ? hw + 3 : -r1, e1 = sd > 0 ? r1 : -(hw + 3);
        rgb(JRD.shade(PAL.asphalt, 1.05)); b.surf(JRD.SURF.asphalt); flat(b, -cw2, cw2, a, z, 0); b.surf(0);
        rgb(LW); flat(b, -cw2 + 0.5 - lw / 2, -cw2 + 0.5 + lw / 2, e0, e1, 0.025); flat(b, cw2 - 0.5 - lw / 2, cw2 - 0.5 + lw / 2, e0, e1, 0.025);
        var la = sd > 0 ? hw + 12 : -r1, lb = sd > 0 ? r1 : -(hw + 12); for (var q = la; q < lb; q += 10) flat(b, -lw / 2, lw / 2, q, Math.min(lb, q + 5), 0.025);
        // 골목 횡단보도(보도 안쪽 끝에서 1.2m) + 정지선(2m 앞, 큰길로 나오는 차로)
        var cl = sd * (hw + 3 + 1.2), sl = sd * (hw + 3 + 1.2 + LN.crossW + 2);
        for (var dd = -cw2 + 0.5; dd < cw2 - 0.5 - LN.zebraW + 0.01; dd += zp) flat(b, dd, dd + LN.zebraW, Math.min(cl, cl + sd * LN.crossW), Math.max(cl, cl + sd * LN.crossW), 0.03);
        flat(b, sd > 0 ? lw / 2 : -(cw2 - 0.5 - lw / 2), sd > 0 ? cw2 - 0.5 - lw / 2 : -lw / 2, sl - LN.stopW / 2, sl + LN.stopW / 2, 0.03);
        // 골목 보도
        rgb(SWC[0]); b.surf(PV); flat(b, cw2, cw2 + 2, e0, e1, 0.15); flat(b, -cw2 - 2, -cw2, e0, e1, 0.15); b.surf(0);
        rgb(KC); vq(b, cw2, e0, e1, 0, 0.15, true); vq(b, -cw2, e0, e1, 0, 0.15, false);
      }
      rgb(KC);
      [[-cw2, false], [cw2, true]].forEach(function (e) { vq(b, e[0], hw, hw + 3, 0, 0.15, e[1]); vq(b, e[0], -(hw + 3), -hw, 0, 0.15, e[1]); });
    });
    // 램프/고가 지지대(T자 교각, 35m)
    for (s = F.elevated.s0 - 170; s < el.s1 + 170; s += DM.express.pierGap) {
      var q2 = T.sample(s, tmp), yy = q2.y, ry = Math.atan2(q2.tx, q2.tz), hh = q2.width * 0.5;
      if (yy < 2.4) continue;
      var bq = CB(s);
      bq.box(2 * (hh + 0.9) - 0.4, 1.0, 1.9, 0xa7a8a3, q2.x, yy - 1.7, q2.z, ry);
      bq.box(1.6, yy - 2.2, 1.4, 0xb0b1ac, q2.x, (yy - 2.2) / 2, q2.z, ry);
    }
    // 가로등(고가 오른쪽 방호벽 위, 높이 11m, 38m 간격)
    var LH = DM.express.lampH;
    for (s = Math.ceil(el.s0 / DM.express.lampGap) * DM.express.lampGap; s < el.s1; s += DM.express.lampGap) {
      var q3 = T.sample(s, tmp), ry3 = Math.atan2(q3.tx, q3.tz), hh3 = q3.width * 0.5, lat = -(hh3 + 0.5), bq3 = CB(s);
      var px = q3.x + q3.nx * lat, pz = q3.z + q3.nz * lat;
      bq3.cyl(0.07, 0.11, LH - 1, 6, 0x8d8a84, px, q3.y + 1 + (LH - 1) / 2, pz);
      bq3.box(2.4, 0.1, 0.1, 0x8d8a84, px + q3.nx * 1.15, q3.y + LH - 0.05, pz + q3.nz * 1.15, ry3);
      bq3.box(0.75, 0.14, 0.3, 0xfff1d6, px + q3.nx * 2.3, q3.y + LH - 0.12, pz + q3.nz * 2.3, ry3);
    }
    // 방음벽(짧은 한 구간): 4m 패널 + 기둥
    for (s = Math.ceil(bar[0][0] / 4) * 4; s < bar[0][1]; s += 4) {
      var q4 = T.sample(s, tmp), hh4 = q4.width * 0.5, ry4 = Math.atan2(q4.tx, q4.tz), cb4 = CB(s);
      col(0xc4d6e0); prism(cb4, s + 0.12, s + 3.88, 0.45, 1, 0.55, 1, 1.05, 2.05, 1 | 4);
      cb4.box(0.14, 1.15, 0.14, 0x8a9aa4, q4.x + q4.nx * (hh4 + 0.62), q4.y + 1.05 + 0.6, q4.z + q4.nz * (hh4 + 0.62), ry4);
    }
    // ── 노면 글자(decal) ──
    var laneW = function (s) { var q = T.sample(s, tmp); return q.width * 0.5 - SH[T.zoneIndexAt(s)]; };
    // 교차로 앞 진행 방향 화살표: 안쪽 차로 직진·우회전, 바깥 차로 직진·좌회전
    IXs.forEach(function (x) {
      for (var d = -1; d <= 1; d += 2) [8.5, 25].forEach(function (off, n) {
        if (n && lowQ) return; var sp = x.s - d * (SLo + off), lw2 = laneW(sp) * 0.5;
        DC.put('d_arSR', sp, d * lw2 * 0.5, RT.arrowW, RT.arrowL, d); DC.put('d_arSL', sp, d * lw2 * 1.5, RT.arrowW, RT.arrowL, d);
      });
    });
    // 고가 진입 직후 직진 화살표
    [el.s0 + 20, el.s0 + 60].forEach(function (c0) { DC.put('d_arS', c0, laneW(c0) * 0.5, RT.arrowW, RT.arrowL, 1); });
    // 상점가 スクールゾーン
    T.zoneRanges.forEach(function (z) {
      if (z.zone !== 'shotengai') return;
      DC.put('d_school', z.s0 + 40, laneW(z.s0 + 40) * 0.5, 1.4, 6.5, 1); DC.put('d_school', z.s1 - 40, -laneW(z.s1 - 40) * 0.5, 1.4, 6.5, -1);
    });
    // 제한속도 숫자(노랑): 차로마다, 반대 차로는 반대 방향
    M.limits(function (s, lim, dir) {
      s = DC.slot(s, dir, function (c) { return Math.abs(ixD(c)) > SLo + 4; }); if (s === null) return;
      var lw2 = laneW(s) * 0.5;
      if (T.zoneIndexAt(s) === 0) { DC.put('d_' + lim, s, dir * lw2 * 0.5, RT.numW, RT.numL, dir); DC.put('d_' + lim, s, dir * lw2 * 1.5, RT.numW, RT.numL, dir); }
      else DC.put('d_' + lim, s, dir * lw2, RT.numW, RT.numL, dir);
    });
    if (!lowQ) for (s = 5; s < L - 5; s += 10) if (T.zoneIndexAt(s) === 0 && Math.abs(ixD(s)) > SLo + 4) { var yl = laneW(s) - .75; CB(s).surf(0); T.yabane(CB(s), s, yl, 1); T.yabane(CB(s), s, -yl, -1); }
    // 방향 표지 문형(고가): 초록 안내 표지(아틀라스 guideC/guideD), 아랫면 5.0
    var okTex = JRD.TexBuilder && JRD.atlas && JRD.atlas.regs && JRD.atlas.regs.guideC && JRD.mat.tex;
    F.gantries.forEach(function (gs, n) {
      var g = T.sample(gs, tmp), ryg = Math.atan2(g.tx, g.tz), hg = g.width * 0.5, bg = CB(gs), H = 7.6, SWd = 4.4, SHt = 2.2, by = g.y + DM.sign.guideBottom + SHt / 2;
      [-1, 1].forEach(function (sd2) { bg.box(0.4, H, 0.4, 0x9a9a95, g.x + g.nx * sd2 * (hg + 0.5), g.y + H / 2, g.z + g.nz * sd2 * (hg + 0.5), ryg); });
      bg.box(2 * hg + 1.4, 0.4, 0.5, 0x9a9a95, g.x, g.y + H - 0.2, g.z, ryg);
      [1, -1].forEach(function (d) {
        var bl = d * hg * 0.5, bx = g.x + g.nx * bl - d * g.tx * 0.4, bz2 = g.z + g.nz * bl - d * g.tz * 0.4, tb2;
        bg.box(SWd + 0.1, SHt + 0.1, 0.1, okTex ? 0x8e9490 : 0x1f7a4a, bx, by, bz2, ryg);
        if (okTex) { tb2 = TXB[CI(gs)] || (TXB[CI(gs)] = new JRD.TexBuilder()); tb2.quad((n + (d < 0 ? 1 : 0)) % 2 ? 'guideD' : 'guideC', SWd, SHt, bx - d * g.tx * 0.06, by, bz2 - d * g.tz * 0.06, Math.atan2(-d * g.tx, -d * g.tz)); }
      });
    });
    // 다리 난간 기둥·교각
    for (s = br.s0; s <= br.s1 + 0.01; s += 2.5) {
      var sq = T.sample(Math.min(s, br.s1), tmp), ryq = Math.atan2(sq.tx, sq.tz), hq = sq.width * 0.5;
      for (var s5 = -1; s5 <= 1; s5 += 2) { var lt = s5 * (hq + 0.8); CB(s).box(0.14, 1.05, 0.14, 0xe6e6e0, sq.x + sq.nx * lt, sq.y + 0.52, sq.z + sq.nz * lt, ryq); }
    }
    [br.s0 + 20, br.s0 + 40].forEach(function (ps) {
      var q = T.sample(ps, tmp), gy = T.groundY(q.x, q.z), h = q.y - 0.9 - gy + 0.4;
      CB(ps).box(2 * (q.width * 0.5 + 0.9) - 0.6, h, 1.3, 0xa7a8a3, q.x, gy - 0.4 + h / 2, q.z, Math.atan2(q.tx, q.tz));
    });
    // 강변 난간 기둥(4m)
    T.zoneRanges.forEach(function (zr) { if (zr.zone !== 'riverside') return;
      for (s = zr.s0; s < zr.s1; s += 4) { if (s > br.s0 - 2 && s < br.s1 + 2) continue; var q6 = T.sample(s, tmp), l6 = q6.width * 0.5 + 1.6;
        CB(s).box(0.1, 1.05, 0.1, 0xc8c8c2, q6.x + q6.nx * l6, q6.y + 0.52, q6.z + q6.nz * l6, Math.atan2(q6.tx, q6.tz)); } });
    var tris = 0, m; T.meshes.length = 0;
    for (i = 0; i < nch; i++) {
      tris += B[i].tris();
      m = new THREE.Mesh(B[i].build(), JRD.mat.vc); JRD.world.pack(m.geometry); m.receiveShadow = !!Q.shadows; m.castShadow = false; m.matrixAutoUpdate = false; m.updateMatrix();
      m.name = 'city' + i; scene.add(m); T.meshes.push(m);
      if (TXB[i]) { tris += TXB[i].tris(); m = new THREE.Mesh(TXB[i].build(), JRD.mat.tex); m.matrixAutoUpdate = false; m.updateMatrix(); m.name = 'cityT' + i; scene.add(m); T.meshes.push(m); }
    }
    if (!lowQ) M.wear(DC, L, function (s, r) { var h = laneW(s) * .5; return (r() < .5 ? -1 : 1) * (T.zoneIndexAt(s) === 0 ? h * (r() < .5 ? .5 : 1.5) : h); }, lowQ); tris += DC.flush(scene, 'cityD');
    T.stats = { tris: tris, meshes: T.meshes.length };
    return T.meshes;
  };
})();
