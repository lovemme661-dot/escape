// world_rail.js — 시골 코스 논 구간의 단선 로컬선(비전철) + 건널목(踏切) + 디젤 동차(v1.7, 작업자 F).
// 철로는 도로를 직각으로 한 번 건너, 북쪽(코스 바깥)은 논 너머 멀리(안개 속)로, 남쪽(코스 안)은 작은 산의 터널로 사라진다.
// 드로콜: 정적+동적(차단봉·경보등·가까울 때 침목) 메쉬 1(JRD.mat.vc) + 글자 메쉬 1(JRD.mat.tex) + 열차 1(JRD.mat.vc) = +3.
// 메쉬는 처음 update 때 한 번 만든다(월드 빌드 뒤). 열차는 위치만 옮기고, 차단봉·경등은 바뀔 때만 버퍼 일부를 고친다(매 프레임 new 없음).
// 다른 파일이 쓰는 것: JRD.WRail.hit(x, z, r) — 철로 중심선 ±6m(+r) 또는 터널 산 안이면 true(world_props 배치가 건너뜀).
//   JRD.WRail.crossing() → {s, stop, hw} 건널목 위치(도로 s), 정지선 거리(track_mesh.js 노면 표시용). JRD.WRail.state() → {alarm, down(0..1), train}
(function () {
  var R = JRD.WRail = { built: false };
  var SC = 536, U_S = -125, U_N = 900, DU = 5;        // 건널목 도로 s, 철로 남쪽 끝(터널 입구)·북쪽 끝(u, 북쪽 +)
  var V = 17, CYC = 90, WARN = 15;                    // 열차 61km/h, 90초마다 한 번(방향 번갈아), 도착 15초 전 경보
  var GA = JRD.DIM.rail.gauge, RX = GA / 2 + .035;     // 레일 중심(궤간 1067 + 머리 폭 절반)
  var POLE_V = 3.4, BAR_V = 3.85, STOP_V = 5.4;        // 레일 중심에서 도로 방향으로: 경보기 기둥, 차단봉 축, 정지선
  var HILL_A = 72, HILL_B = 52;                        // 터널 산 크기(철로 방향 깊이, 옆 반폭)
  var path = null, mesh = null, tmesh = null, train = null, geo = null, tgeo = null, Q = null;
  var bars = [], lamps = null, sleep0 = 0, sleepOn = true, solids = [], poleSol = [];
  var st = { tt: 0, f: 1, alarm: false, down: 0, lampPh: -1, barA: -1, nCar: 2, dir: 1, uc: 0, vis: false, endK: -1, toastCool: 0, hold: false };

  // ── 경로(지연 계산 + 캐시): 도로 s=SC 에서 왼쪽 법선의 반대(북쪽) 방향으로 곧게 ──
  function P() {
    var T = JRD.track;
    if (path && path.course === T.course && path.len === T.length) return path;
    path = { course: T.course, len: T.length, ok: false };
    if (T.course !== 'rural' || !T.zoneRanges || !T.zoneRanges.length || T.zoneRanges[0].zone !== 'paddy' || T.zoneRanges[0].s1 < SC + 80) return path;
    var o = {}; T.sample(SC, o);
    path.ok = true; path.s = SC; path.cx = o.x; path.cz = o.z; path.y0 = o.y; path.dx = -o.nx; path.dz = -o.nz; path.tx = o.tx; path.tz = o.tz; path.hw = o.width / 2;
    path.uS = U_S; path.uN = U_N; path.H = null; return path;
  }
  R.hit = function (x, z, r) {
    var p = P(); if (!p.ok) return false; r = r || 0;
    var dx = x - p.cx, dz = z - p.cz, u = dx * p.dx + dz * p.dz, v = dx * p.tx + dz * p.tz;
    if (u > p.uS - 4 - r && u < p.uN + r && Math.abs(v) < 6 + r) return true;
    return u < p.uS + 2 + r && u > p.uS - HILL_A - r && Math.abs(v) < HILL_B + r;   // 터널 산 자리
  };
  R.crossing = function () { var p = P(); return p.ok ? { s: p.s, stop: STOP_V, bar: BAR_V, hw: p.hw } : null; };
  R.state = function () { return { alarm: st.alarm, down: st.down, train: st.vis, tt: st.tt }; };

  // 화면에 그려지는 지면 높이: 지형 메쉬는 도로에서 110~150m 사이에 큰 바닥(W.baseY)으로 내려간다
  function G(x, z) {
    var W = JRD.W, T = JRD.track, y = W.gy ? W.gy(x, z) : T.groundY(x, z), L = T.locate(x, z), al = Math.abs(L.lat);
    if (al > 110 && W.baseY != null) { var t = Math.min(1, (al - 110) / 40); y += (W.baseY - y) * t * t * (3 - 2 * t); }
    return y;
  }
  function heights(p) {   // 레일 윗면 높이: 건널목은 도로면 높이, 밖은 땅 + 0.62(도상 둑 0.45), 기울기 1.2% 이내
    if (p.H) return p.H; var n = Math.ceil((p.uN - p.uS) / DU) + 1, H = new Float32Array(n), i, i0 = Math.round(-p.uS / DU), y0 = p.y0 + .06 + .045, g = .012 * DU;
    for (i = 0; i < n; i++) { var u = p.uS + i * DU; H[i] = Math.abs(u) < p.hw + 3 ? y0 : G(p.cx + p.dx * u, p.cz + p.dz * u) + .62; }
    H[i0] = y0; for (i = i0 + 1; i < n; i++) H[i] = Math.max(H[i - 1] - g, Math.min(H[i - 1] + g, H[i])); for (i = i0 - 1; i >= 0; i--) H[i] = Math.max(H[i + 1] - g, Math.min(H[i + 1] + g, H[i]));
    p.H = H; return H;
  }
  function hAt(u) { var p = path, H = p.H, f = (u - p.uS) / DU, i = Math.max(0, Math.min(H.length - 2, Math.floor(f))), t = Math.max(0, Math.min(1, f - i)); return H[i] + (H[i + 1] - H[i]) * t; }

  // ── 작은 그리기 도구(월드 좌표, 철로 축 u·옆 v) ──
  var Bw = null, tmpC = null;
  function X(u, v) { return path.cx + path.dx * u + path.tx * v; }
  function Z(u, v) { return path.cz + path.dz * u + path.tz * v; }
  function quadN(B, c, ax, ay, az, bx, by, bz, cx, cy, cz, dx, dy, dz, wx, wy, wz) {   // 원하는 바깥 방향(w)으로 감기 자동 맞춤
    var ux = bx - ax, uy = by - ay, uz = bz - az, vx = cx - ax, vy = cy - ay, vz = cz - az, nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
    if (nx * wx + ny * wy + nz * wz >= 0) JRD.W.quad(B, c, ax, ay, az, bx, by, bz, cx, cy, cz, dx, dy, dz); else JRD.W.quad(B, c, ax, ay, az, dx, dy, dz, cx, cy, cz, bx, by, bz);
  }
  function triN(B, c, ax, ay, az, bx, by, bz, cx, cy, cz, wx, wy, wz) { var ux = bx - ax, uy = by - ay, uz = bz - az, vx = cx - ax, vy = cy - ay, vz = cz - az;
    if ((uy * vz - uz * vy) * wx + (uz * vx - ux * vz) * wy + (ux * vy - uy * vx) * wz >= 0) JRD.W.tri(B, c, ax, ay, az, bx, by, bz, cx, cy, cz); else JRD.W.tri(B, c, ax, ay, az, cx, cy, cz, bx, by, bz); }
  // 철로 방향 띠(u0→u1, 옆 v0→v1, 높이 y0·y1 은 각 끝의 높이 함수 결과에 더함). 위(또는 w 방향)를 보게
  function band(B, c, u0, u1, v0, v1, dy0, dy1, wy) {
    var h0 = hAt(u0), h1 = hAt(u1);
    quadN(B, c, X(u0, v0), h0 + dy0, Z(u0, v0), X(u1, v0), h1 + dy0, Z(u1, v0), X(u1, v1), h1 + dy1, Z(u1, v1), X(u0, v1), h0 + dy1, Z(u0, v1), 0, wy === undefined ? 1 : wy, 0);
  }
  function sideBand(B, c, u0, u1, v, dyA, dyB, sgn) {   // 옆면(v 고정, 높이 dyA→dyB), sgn 쪽을 본다
    var h0 = hAt(u0), h1 = hAt(u1);
    quadN(B, c, X(u0, v), h0 + dyA, Z(u0, v), X(u1, v), h1 + dyA, Z(u1, v), X(u1, v), h1 + dyB, Z(u1, v), X(u0, v), h0 + dyB, Z(u0, v), path.tx * sgn, 0, path.tz * sgn);
  }

  // ── 도상(자갈 둑)·레일·건널목판 ──
  function track(B, low) {
    var p = path, hw = p.hw, i, us = [], u;
    for (u = p.uS; u < -hw - .6; u += (u < -200 ? 25 : 10)) us.push(u); us.push(-hw - .6);
    var north = [hw + .6]; for (u = Math.ceil((hw + .6) / 10) * 10; u < p.uN; u += (u >= 300 ? 60 : u >= 150 ? 25 : 10)) north.push(u); north.push(p.uN);
    var BAL = 0x7a746a, BAL2 = 0x6c675f, BALC = 0x706a61, EMB = 0x7f8a50, EMB2 = 0x788348, RT = 0x9c9b96, RS = 0x6a5444;
    function seg(a, b) {
      var ga = G(X(a, 0), Z(a, 0)), gb = G(X(b, 0), Z(b, 0)), ha = hAt(a), hb = hAt(b), ea = Math.max(.25, ha - .17 - .35 - ga + .45), eb = Math.max(.25, hb - .17 - .35 - gb + .45), k;
      var fr = Math.min(Math.abs(a), Math.abs(b)) > 150;   // 먼 구간은 윗면 한 장·레일 윗면만
      B.surf(JRD.SURF.soil); if (fr) band(B, BAL, a, b, -1.4, 1.4, -.17, -.17); else { band(B, BAL, a, b, -1.4, -.75, -.17, -.17); band(B, BALC, a, b, -.75, .75, -.18, -.18); band(B, BAL, a, b, .75, 1.4, -.17, -.17); }   // 윗면(가운데는 조금 어둡게)
      for (k = -1; k <= 1; k += 2) {   // 자갈 비탈 → 흙 둑 비탈(땅 아래까지)
        var h0 = ha, h1 = hb; B.surf(JRD.SURF.soil);
        quadN(B, BAL2, X(a, k * 1.4), h0 - .17, Z(a, k * 1.4), X(b, k * 1.4), h1 - .17, Z(b, k * 1.4), X(b, k * 1.93), h1 - .52, Z(b, k * 1.93), X(a, k * 1.93), h0 - .52, Z(a, k * 1.93), p.tx * k, 1, p.tz * k);
        B.surf(JRD.SURF.grass); quadN(B, k > 0 ? EMB : EMB2, X(a, k * 1.93), h0 - .52, Z(a, k * 1.93), X(b, k * 1.93), h1 - .52, Z(b, k * 1.93), X(b, k * (1.93 + eb * 1.6)), h1 - .52 - eb, Z(b, k * (1.93 + eb * 1.6)), X(a, k * (1.93 + ea * 1.6)), h0 - .52 - ea, Z(a, k * (1.93 + ea * 1.6)), p.tx * k, 1, p.tz * k);
      }
      B.surf(0); for (k = -1; k <= 1; k += 2) {   // 레일: 윗면(밝은 강철) + 안·바깥 옆면(녹)
        var c = k * RX; band(B, RT, a, b, c - .035, c + .035, 0, 0);
        if (!low && !fr) { sideBand(B, RS, a, b, c - .035, -.15, 0, -1); sideBand(B, RS, a, b, c + .035, -.15, 0, 1); }
      }
    }
    for (i = 0; i < us.length - 1; i++) seg(us[i], us[i + 1]);
    for (i = 0; i < north.length - 1; i++) seg(north[i], north[i + 1]);
    // 건널목판(도로 위, 레일 사이·바깥 콘크리트 판) + 레일 홈
    var y = p.y0 + .06 + .04, e = hw + .9, PL = 0x5f5e5a, PL2 = 0x6b6a66, GR = 0x2a2a28, P0;
    function plate(c, v0, v1, yy) { quadN(B, c, X(-e, v0), yy, Z(-e, v0), X(e, v0), yy, Z(e, v0), X(e, v1), yy, Z(e, v1), X(-e, v1), yy, Z(-e, v1), 0, 1, 0); }
    plate(PL, -1.65, -RX - .06, y); plate(PL2, -RX + .05, RX - .05, y); plate(PL, RX + .06, 1.65, y);
    plate(GR, -RX - .06, -RX - .035, y - .015); plate(GR, -RX + .035, -RX + .05, y - .015); plate(GR, RX - .05, RX - .035, y - .015); plate(GR, RX + .035, RX + .06, y - .015);
    for (P0 = -1; P0 <= 1; P0 += 2) { var c2 = P0 * RX; plate(RT, c2 - .035, c2 + .035, y + .005); }
    for (P0 = -1; P0 <= 1; P0 += 2) { var vv = P0 * 1.65; quadN(B, 0x4a4946, X(-e, vv), y, Z(-e, vv), X(e, vv), y, Z(e, vv), X(e, vv), y - .06, Z(e, vv), X(-e, vv), y - .06, Z(-e, vv), p.tx * P0, 0, p.tz * P0); }
  }
  function sleepers(B) {   // 콘크리트 침목(가까운 구간만, 낮은 대비): 윗면 쿼드만
    var p = path, u, s;
    for (s = -1; s <= 1; s += 2) for (u = p.hw + 1.4; u < 46; u += .62) { var uu = s * u, a = uu - .11, b = uu + .11; band(B, 0x8e8a82, a, b, -1.0, 1.0, -.135, -.135); }
  }

  // ── 터널 산(里山) + 갱문 ──
  function hill(B, low) {
    var p = path, uP = p.uS, AS = [0, 12, 26, 42, 58, HILL_A], BS = [-HILL_B, -32, -16, -3.6, 3.6, 16, 32, HILL_B], FA = [.46, .86, 1, .82, .4, -.04], i, j, Wd = JRD.W;
    function fb(b) { var a = Math.abs(b); return a < 4 ? 1 : a < 17 ? .97 : a < 33 ? .62 : -.04; }
    var grid = [], hr = JRD.rng(41); B.surf(JRD.SURF.leaf);
    for (i = 0; i < AS.length; i++) { var row = []; for (j = 0; j < BS.length; j++) { var u = uP - AS[i], v = BS[j], x = X(u, v), z = Z(u, v), g = G(x, z), f = FA[i] * fb(v);
      var hh = f <= 0 ? g - .6 : Math.max(g + .5, p.y0 + 17 * f + (i && f > .5 ? (hr() - .5) * 3 : 0)); if (i === 0 && Math.abs(v) < 4) hh = hAt(uP) + 7.6; row.push([x, hh, z, g]); } grid.push(row); }
    for (i = 0; i < AS.length - 1; i++) for (j = 0; j < BS.length - 1; j++) { var a = grid[i][j], b = grid[i][j + 1], c = grid[i + 1][j + 1], d = grid[i + 1][j], f2 = (FA[i] + FA[i + 1]) * .5;
      var col = Wd.mixHex(0x56703f, 0x476037, Wd.hash(i * 3.1, j * 7.7)); if (f2 < .3) col = Wd.mixHex(col, 0x5d7141, .55);
      quadN(B, col, a[0], a[1], a[2], b[0], b[1], b[2], c[0], c[1], c[2], d[0], d[1], d[2], 0, 1, 0); }
    // 앞 절토면(갱문 양옆, 8m 앞 땅에서 산 앞줄까지) + 갱문 옆 날개벽
    B.surf(JRD.SURF.grass); var r0 = grid[0], fu = uP + 8;
    for (j = 0; j < BS.length - 1; j++) { if (j === 3) continue; var A0 = r0[j], A1 = r0[j + 1], vA = BS[j], vB = BS[j + 1], xa = X(fu, vA), za = Z(fu, vA), xb = X(fu, vB), zb = Z(fu, vB);
      quadN(B, Math.abs(vA) < 20 ? 0x7d8563 : 0x5f7342, xa, G(xa, za) - .4, za, xb, G(xb, zb) - .4, zb, A1[0], A1[1], A1[2], A0[0], A0[1], A0[2], p.dx, .5, p.dz); }
    var hP = hAt(uP), y0 = hP - .9, CON = 0xb2afa5, CON2 = 0x9c998f; B.surf(JRD.SURF.concrete);
    for (j = -1; j <= 1; j += 2) { var vw = j * 3.6, top = r0[j < 0 ? 3 : 4][1]; Wd.tri(B, CON2, X(fu, vw), y0, Z(fu, vw), X(uP, vw), y0, Z(uP, vw), X(uP, vw), top, Z(uP, vw)); Wd.tri(B, CON2, X(fu, vw), y0, Z(fu, vw), X(uP, vw), top, Z(uP, vw), X(uP, vw), y0, Z(uP, vw)); }
    // 갱문: 콘크리트 면벽 7.2×8.4 + 위 난간 + 아치 입구(검정)
    var ry = Math.atan2(p.dx, p.dz), wx = X(uP - .3, 0), wz = Z(uP - .3, 0);
    B.box(7.2, 8.6, .6, CON, wx, y0 + 4.3, wz, ry); B.box(7.6, .35, .8, CON2, wx, y0 + 8.6, wz, ry);
    B.surf(0); var fx = X(uP + .02, 0), fz = Z(uP + .02, 0), yb = hP - .2, rr = 2.25, k, n = low ? 6 : 10, pts = [[-rr, 0], [rr, 0]];
    for (k = 0; k <= n; k++) { var an = k / n * Math.PI; pts.push([Math.cos(an) * rr, 3.6 + Math.sin(an) * rr]); }
    for (k = 2; k < pts.length - 1; k++) { var P1 = pts[k], P2 = pts[k + 1], c0 = [0, 1.8];
      quadN(B, 0x0d0e0f, X(uP + .02, P1[0]), yb + P1[1], Z(uP + .02, P1[0]), X(uP + .02, P2[0]), yb + P2[1], Z(uP + .02, P2[0]), X(uP + .02, P2[0]), yb + 1.8, Z(uP + .02, P2[0]), X(uP + .02, P1[0]), yb + 1.8, Z(uP + .02, P1[0]), p.dx, 0, p.dz); }
    quadN(B, 0x0d0e0f, X(uP + .02, -rr), yb, Z(uP + .02, -rr), X(uP + .02, rr), yb, Z(uP + .02, rr), X(uP + .02, rr), yb + 3.6, Z(uP + .02, rr), X(uP + .02, -rr), yb + 3.6, Z(uP + .02, -rr), p.dx, 0, p.dz);
    // 산 위 삼나무(world_props 의 먼 삼나무 틀을 빌려 쓴다)
    var TP = JRD.WP && JRD.WP.TP ? JRD.WP.TP() : null; if (!TP || !TP.cedarLow) return;
    var tr = JRD.rng(97), cnt = low ? 14 : 52;   // 산 위 삼나무 숲: 줄기가 안 보이게 땅에 묻고(낮게), 촘촘히
    for (k = 0; k < cnt; k++) { var ai = 1 + Math.floor(tr() * 3), bj = 1 + Math.floor(tr() * 5), q = grid[ai][bj], q2 = grid[ai + 1][bj + 1], t = tr(), s2 = tr();
      var tx = q[0] + (q2[0] - q[0]) * t, tz = q[2] + (q2[2] - q[2]) * s2, ty = q[1] + (q2[1] - q[1]) * (t + s2) * .5, sy = .42 + tr() * .2;
      Wd.stamp(B, TP.cedarLow[k % TP.cedarLow.length], tx, ty - 24 * sy * .3, tz, tr() * 6.28, .9 + tr() * .35, sy, .9 + tr() * .35); }
  }

  // ── 건널목 경보기·차단기(정적 부분) ──
  var Y = 0xe6b422, K = 0x1f2022;
  function crossSignal(B, Tb, sd, low) {   // sd=+1: s 가 작은 쪽에서 오는 차를 위한 것(도로 왼쪽), -1: 반대
    var p = path, T = JRD.track, o = {}, s = p.s - sd * POLE_V; T.sample(s, o);
    var lat = sd * (p.hw + .95), x = o.x + o.nx * lat, z = o.z + o.nz * lat, y = o.y + .02, fx = -o.tx * sd, fz = -o.tz * sd, ry = Math.atan2(fx, fz), sx = o.nx * sd, sz = o.nz * sd, i;
    function L(a, b) { return [x + sx * a + fx * b, z + sz * a + fz * b]; }   // a: 도로 바깥쪽(+), b: 다가오는 차 쪽(+)
    B.box(.55, .2, .55, 0x9d9a92, x, y + .05, z, ry);
    var bandH = .42; for (i = 0; i < 7; i++) B.cyl(.075, .075, bandH, 6, i % 2 ? K : Y, x, y + .15 + bandH * (i + .5), z);   // 굵은 노랑·검정 띠(0.42m)
    B.cyl(.07, .07, 4.3 - (.15 + bandH * 7), 6, 0x3a3c3e, x, y + (4.3 + .15 + bandH * 7) / 2, z);
    B.box(.95, .07, .07, K, x, y + 3.05, z, ry + Math.PI / 2 * 0 + 0); // 경보등 가로대(도로 방향과 직각)
    var lampP = []; for (i = -1; i <= 1; i += 2) { var q = L(-i * .34 * 1, 0); for (var fb = -1; fb <= 1; fb += 2) { var qx = q[0] + fx * fb * .07, qz = q[1] + fz * fb * .07, a2 = Math.atan2(fx * fb, fz * fb);
      B.cyl(.24, .24, .04, 8, K, qx, y + 3.05, qz, Math.PI / 2, a2); B.box(.34, .03, .2, K, q[0] + fx * fb * .17, y + 3.05 + .2, q[1] + fz * fb * .17, a2, -.35); lampP.push([q[0] + fx * fb * .1, q[1] + fz * fb * .1, a2, i]); } }
    for (i = -1; i <= 1; i += 2) { for (var f2 = -1; f2 <= 1; f2 += 2) { var cq = L(0, f2 * .045);   // 踏切警標(X): 검정 테두리 노랑 판, 앞뒤
        B.box(1.32, .25, .03, K, cq[0], y + 3.85, cq[1], ry, 0, i * .62); B.box(1.24, .16, .02, Y, cq[0] + fx * f2 * .018, y + 3.85, cq[1] + fz * f2 * .018, ry, 0, i * .62); } }
    B.cyl(.09, .12, .22, 6, K, x, y + 4.42, z);                     // 경보 스피커
    var bq = L(0, .1); B.box(.24, .84, .03, Y, bq[0], y + 2.05, bq[1], ry); Tb.quad('v_fumikiri', .2, .8, bq[0] + fx * .018, y + 2.05, bq[1] + fz * .018, ry);   // 踏切注意 판
    // 차단기 본체(기둥보다 다가오는 쪽 0.45m, 축 높이 0.95)
    var m = L(0, BAR_V - POLE_V), mx = m[0], mz = m[1]; B.box(.32, .95, .34, 0x7d8184, mx, y + .475, mz, ry); B.box(.36, .06, .38, 0x6a6e71, mx, y + .97, mz, ry);
    poleSol.push({ x: x, z: z, r: .3 }, { x: mx, z: mz, r: .25 });
    var piv = L(-.2, BAR_V - POLE_V); return { lamps: lampP, piv: [piv[0], y + JRD.DIM.rail.barY, piv[1]], arm: [-sx, -sz], len: p.hw + .95 - .2 - .25, y: y };
  }
  function barTpl(len) {   // 차단봉: 축(원점)에서 +X 로 len, 노랑·검정 0.5m 줄(멀리서도 굵게), 뒤에 추
    var B = new JRD.Builder(), x = .12, i = 0; B.box(.22, .22, .3, 0x4a4d50, -.05, 0, 0); B.box(.28, .2, .16, 0x303234, -.42, 0, 0);
    while (x < len - .01) { var l = Math.min(.5, len - x); B.box(l, .075, .075, i % 2 ? K : Y, x + l / 2, 0, 0); x += l; i++; }
    return B;
  }
  function warnSigns(B, Tb) {   // 踏切あり 경계 표지: 건널목 90m 앞, 다가오는 쪽 왼쪽
    if (!JRD.WI || !JRD.WI.sign) return; var tpl = JRD.WI.sign('warnRail'), T = JRD.track, W = JRD.W, o = {}, sd, k;
    for (sd = -1; sd <= 1; sd += 2) for (k = 0; k < 4; k++) { var s = path.s - sd * (90 + k * 7); T.sample(s, o); var lat = sd * (o.width / 2 + 1.8), x = o.x + o.nx * lat, z = o.z + o.nz * lat;
      if (W.occupied && W.occupied(x, z, .8) && k < 3) continue; var m = W.M(x, T.groundY(x, z), z, Math.atan2(-o.tx * sd, -o.tz * sd)); B.addBuilder(tpl, m); if (tpl.tex) Tb.addBuilder(tpl.tex, m); poleSol.push({ x: x, z: z, r: .22 }); break; }
  }

  // ── 열차(디젤 동차): 로컬 좌표 x 옆, y 위(레일 윗면 0), z 앞(북) ──
  var IVORY = 0xe6e2d4, BANDC = 0x2e7a64, GLASS = 0x283034;
  function car(B, z0, low, ends) {
    var Wd = 2.8, hw = Wd / 2, Lb = 19.6, h0 = 1.05, h1 = 3.45, z1 = z0 - Lb / 2, z2 = z0 + Lb / 2, i, s, W = JRD.W;
    function fx(c, x, y0, y1, za, zb, sg) { quadN(B, c, x, y0, za, x, y0, zb, x, y1, zb, x, y1, za, sg, 0, 0); }      // 옆면(x 고정)
    function fz(c, z, x0, x1, y0, y1, sg) { quadN(B, c, x0, y0, z, x1, y0, z, x1, y1, z, x0, y1, z, 0, 0, sg); }       // 끝면(z 고정)
    B.box(Wd, h1 - h0, Lb, IVORY, 0, (h0 + h1) / 2, z0);
    B.box(2.3, .55, 12, 0x323538, 0, .78, z0);                                                     // 바닥 밑 기기
    for (s = -1; s <= 1; s += 2) { var bz = z0 + s * 7; B.box(2.25, .42, 2.7, 0x26282a, 0, .62, bz); if (!low) for (i = -1; i <= 1; i += 2) B.cyl(.43, .43, 1.25, 8, 0x3a3b3c, 0, .43, bz + i * 1.05, 0, 0, Math.PI / 2); }
    // 지붕: 낮은 둥근 단면(양쪽 두 경사) + 끝 막음
    var RS = [[-hw, h1], [-1.15, h1 + .24], [-.55, h1 + .36], [.55, h1 + .36], [1.15, h1 + .24], [hw, h1]], RC = 0xb4b4ae;
    for (i = 0; i < RS.length - 1; i++) { var a = RS[i], b = RS[i + 1]; quadN(B, i === 2 ? 0xbdbdb7 : RC, a[0], a[1], z1, b[0], b[1], z1, b[0], b[1], z2, a[0], a[1], z2, (a[0] + b[0]) * .3, 1, 0); }
    for (s = -1; s <= 1; s += 2) { var ze = s < 0 ? z1 : z2; for (i = 1; i < RS.length - 2; i++) triN(B, RC, 0, h1, ze, RS[i][0], RS[i][1], ze, RS[i + 1][0], RS[i + 1][1], ze, 0, 0, s); quadN(B, RC, -hw, h1, ze, hw, h1, ze, RS[4][0], RS[4][1], ze, RS[1][0], RS[1][1], ze, 0, 0, s); }
    B.box(1.3, .3, 2.4, 0x96999a, 0, h1 + .5, z0 - 4); B.box(1.3, .3, 2.4, 0x96999a, 0, h1 + .5, z0 + 4.5); B.box(.35, .35, .35, 0x3c3e40, .6, h1 + .5, z0 + 1);   // 지붕 위 냉방·방열기·배기
    // 옆: 문(끝 가까이 둘)·창(7)·색 띠
    for (s = -1; s <= 1; s += 2) { var xo = s * (hw + .006);
      for (i = -1; i <= 1; i += 2) { var dz = z0 + i * 8.1; fx(0xcfcbbf, xo, h0 + .1, 3.05, dz - .5, dz + .5, s); fx(GLASS, s * (hw + .012), 2.15, 2.9, dz - .3, dz + .3, s); }
      for (i = 0; i < 7; i++) { var wz = z0 - 6 + i * 2; fx(GLASS, s * (hw + .012), 2.1, 2.95, wz - .72, wz + .72, s); }
      fx(BANDC, s * (hw + .01), 1.42, 1.82, z1, z2, s); fx(BANDC, s * (hw + .01), 3.12, 3.22, z1, z2, s); }
    // 끝면(운전실): 앞창 둘 + 가운데 관통문 + 색 띠 + 행선 표시 + 전조등·미등(색은 나중에 바꾼다) + 배장기·연결기
    var E = [];
    for (s = -1; s <= 1; s += 2) { var ze2 = s < 0 ? z1 - .006 : z2 + .006, ze3 = s < 0 ? z1 - .012 : z2 + .012;
      fz(0xd2cec2, ze2, -.38, .38, h0 + .1, 3.05, s); fz(GLASS, ze3, -.25, .25, 2.2, 2.9, s); fz(GLASS, ze3, -1.25, -.48, 2.05, 2.95, s); fz(GLASS, ze3, .48, 1.25, 2.05, 2.95, s);
      fz(BANDC, ze3, -hw, -.38, 1.42, 1.82, s); fz(BANDC, ze3, .38, hw, 1.42, 1.82, s); fz(0x1c1e20, ze3, -.7, .7, 3.12, 3.36, s);
      B.box(2.3, .38, .16, 0x3a3c3e, 0, .5, s < 0 ? z1 - .1 : z2 + .1); B.box(.3, .24, .5, 0x2a2b2c, 0, .82, s < 0 ? z1 - .25 : z2 + .25);
      var hl = B.p.length / 3; fz(0x555555, ze3, -1.05, -.78, 1.92, 2.0, s); fz(0x555555, ze3, .78, 1.05, 1.92, 2.0, s); var tl = B.p.length / 3; fz(0x401818, ze3, -1.25, -1.08, 1.92, 2.0, s); fz(0x401818, ze3, 1.08, 1.25, 1.92, 2.0, s);
      var hl2 = B.p.length / 3; fz(0x555555, ze3, -.28, .28, 3.22, 3.3, s); var hl3 = B.p.length / 3;   // 위 전조등(행선 표시 위)
      E.push({ end: s, head: [hl, tl - hl, hl2, hl3 - hl2], tail: [tl, hl2 - tl] }); }
    if (ends) ends.push(E[0], E[1]);
  }
  function buildTrain(scene, low) {
    var B = new JRD.Builder(), ends = [];
    car(B, 10.3, low, ends); var n1 = B.p.length / 3;
    car(B, -10.3, low, ends); B.box(1.1, 2.0, .7, 0x3a3a3a, 0, 2.2, 0);   // 연결 막
    var g = B.build(); train = new THREE.Mesh(g, JRD.mat.vc); train.rotation.order = 'YXZ'; train.castShadow = !!Q.shadows; train.receiveShadow = false;
    train.name = 'railTrain'; train.userData = { n1: n1, nAll: B.p.length / 3, ends: ends }; train.visible = false; train.frustumCulled = true; scene.add(train);
  }
  function lightsTrain(dir, nCar) {   // 앞 끝 전조등, 뒤 끝 미등, 이어진 가운데 끝은 끔
    var c = train.geometry.attributes.color, a = c.array, E = train.userData.ends, i, k, j;
    function paint(r, n, cr, cg, cb) { for (j = r; j < r + n; j++) { a[j * 3] = cr; a[j * 3 + 1] = cg; a[j * 3 + 2] = cb; } }
    for (i = 0; i < E.length; i++) { var e = E[i], carI = i >> 1, front = nCar === 1 ? (e.end === dir && carI === 0) : (carI === 0 && e.end === 1 && dir === 1) || (carI === 1 && e.end === -1 && dir === -1);
      var rear = nCar === 1 ? (e.end === -dir && carI === 0) : (carI === 0 && e.end === 1 && dir === -1) || (carI === 1 && e.end === -1 && dir === 1);
      for (k = 0; k < 4; k += 2) paint(e.head[k], e.head[k + 1], front ? 2.6 : .33, front ? 2.5 : .33, front ? 2.2 : .33);
      paint(e.tail[0], e.tail[1], rear ? 2.8 : .25, rear ? .3 : .08, rear ? .2 : .08); }
    c.needsUpdate = true;
  }

  // ── 만들기(처음 update 때 한 번) ──
  function build() {
    R.built = true; var p = P(), M = JRD.main && JRD.main.get ? JRD.main.get() : null, scene = M && M.scene; if (!p.ok || !scene || !JRD.W || !JRD.W.quad) return;
    Q = JRD.Q; var low = Q.density < .5, B = new JRD.Builder(), Tb = new JRD.TexBuilder(), i, k; heights(p);
    track(B, low); hill(B, low); warnSigns(B, Tb);
    var sig = [crossSignal(B, Tb, 1, low), crossSignal(B, Tb, -1, low)];
    // 동적 부분: 차단봉 2개 → 경보등 8개 → 침목(맨 끝, 멀면 drawRange 로 뺀다)
    for (i = 0; i < 2; i++) { var tp = barTpl(sig[i].len), off = B.p.length; bars.push({ tpl: tp, off: off, n: tp.p.length, piv: sig[i].piv, arm: sig[i].arm }); B.p.push.apply(B.p, tp.p); B.n.push.apply(B.n, tp.n); B.c.push.apply(B.c, tp.c); }
    var l0 = B.p.length / 3; lamps = { off: l0, grp: [] };
    for (i = 0; i < 2; i++) for (k = 0; k < sig[i].lamps.length; k++) { var L = sig[i].lamps[k], v0 = B.p.length / 3; B.cyl(.13, .13, .03, 8, 0x401a16, L[0], sig[i].y + 3.05, L[1], Math.PI / 2, L[2]); lamps.grp.push(v0, B.p.length / 3 - v0, L[3]); }
    lamps.n = B.p.length / 3 - l0; sleep0 = B.p.length / 3; if (!low) sleepers(B);
    geo = B.build(); mesh = new THREE.Mesh(geo, JRD.mat.vc); mesh.matrixAutoUpdate = false; mesh.updateMatrix(); mesh.receiveShadow = !!Q.shadows; mesh.castShadow = !!Q.shadows; mesh.name = 'rail'; scene.add(mesh);
    geo.attributes.position.setUsage(THREE.DynamicDrawUsage); geo.attributes.normal.setUsage(THREE.DynamicDrawUsage); geo.attributes.color.setUsage(THREE.DynamicDrawUsage);
    if (Tb.p.length && JRD.mat.tex) { tgeo = Tb.build(); tmesh = new THREE.Mesh(tgeo, JRD.mat.tex); tmesh.matrixAutoUpdate = false; tmesh.updateMatrix(); tmesh.name = 'railT'; scene.add(tmesh); }
    buildTrain(scene, low);
    var T = JRD.track; for (i = 0; i < poleSol.length; i++) T.solids.push(poleSol[i]); for (i = 0; i < 3; i++) { solids.push({ x: 1e9, z: 1e9, r: 1.5 }); T.solids.push(solids[i]); }
    R.tris = B.tris() + Tb.tris() + train.userData.nAll / 3; setBars(0, true); setLamps(0, true);
  }

  // ── 동적 갱신 ──
  var m4 = null, n3 = null, v3 = null, e3 = null;
  function setBars(ang, force) {
    if (!force && Math.abs(ang - st.barA) < 1e-4) return; st.barA = ang; if (!m4) { m4 = new THREE.Matrix4(); n3 = new THREE.Matrix3(); v3 = new THREE.Vector3(); e3 = new THREE.Matrix4(); }
    var pa = geo.attributes.position, na = geo.attributes.normal, P = pa.array, N = na.array, i, j, lo = 1e9, hi = 0;
    for (i = 0; i < bars.length; i++) { var b = bars[i], yaw = Math.atan2(-b.arm[1], b.arm[0]);
      m4.makeRotationY(yaw); e3.makeRotationZ(ang); m4.multiply(e3); m4.setPosition(b.piv[0], b.piv[1], b.piv[2]); n3.getNormalMatrix(m4);
      for (j = 0; j < b.n; j += 3) { v3.set(b.tpl.p[j], b.tpl.p[j + 1], b.tpl.p[j + 2]).applyMatrix4(m4); P[b.off + j] = v3.x; P[b.off + j + 1] = v3.y; P[b.off + j + 2] = v3.z;
        v3.set(b.tpl.n[j], b.tpl.n[j + 1], b.tpl.n[j + 2]).applyMatrix3(n3).normalize(); N[b.off + j] = v3.x; N[b.off + j + 1] = v3.y; N[b.off + j + 2] = v3.z; }
      lo = Math.min(lo, b.off); hi = Math.max(hi, b.off + b.n); }
    pa.updateRange.offset = lo; pa.updateRange.count = hi - lo; pa.needsUpdate = true; na.updateRange.offset = lo; na.updateRange.count = hi - lo; na.needsUpdate = true;
  }
  function setLamps(ph, force) {   // ph: 0 = 꺼짐, 1·2 = 좌우 번갈아
    if (!force && ph === st.lampPh) return; st.lampPh = ph; var ca = geo.attributes.color, C = ca.array, g = lamps.grp, i, j;
    for (i = 0; i < g.length; i += 3) { var on = ph && ((g[i + 2] < 0) === (ph === 1)), r = on ? 3.2 : .25, gg = on ? .42 : .08, bb = on ? .3 : .07;
      for (j = g[i]; j < g[i] + g[i + 1]; j++) { C[j * 3] = r; C[j * 3 + 1] = gg; C[j * 3 + 2] = bb; } }
    ca.updateRange.offset = lamps.off * 3; ca.updateRange.count = lamps.n * 3; ca.needsUpdate = true;
  }
  // 한 주기 안의 시각(ct)과 방향·량 수 → 열차 가운데 u. 남행(dir -1): 북쪽 끝에서 터널로, 북행(+1): 터널에서 북쪽 끝으로
  function trainLen(n) { return n * 20 + (n - 1) * .6; }
  function ucAt(ct, dir, n) { var L = trainLen(n), p = path; return dir < 0 ? p.uN + L / 2 - V * ct : p.uS - L / 2 - 206 + V * ct; }   // 북행은 터널 200m 안에서 출발(경보 15초를 지키려고)
  function cycleInfo(k) { st.dir = k % 2 ? 1 : -1; st.nCar = k % 3 === 1 ? 1 : 2; }
  R.update = function (dt) {
    if (!R.built) build(); if (!mesh) return; var p = path, T = JRD.track, S = JRD.car && JRD.car.state; dt = dt || 0;
    var k = Math.floor(st.tt / CYC), ct = st.tt - k * CYC; if (k !== st.endK) { st.endK = k; cycleInfo(k); lightsTrain(st.dir, st.nCar); }
    var L = trainLen(st.nCar), Zc = p.hw + 1.2, uc = ucAt(ct, st.dir, st.nCar), front = uc + st.dir * L / 2, rear = uc - st.dir * L / 2;
    // 건널목에 닿는 시각(앞이 Zc 안으로) / 벗어나는 시각(뒤가 Zc 밖으로)
    var tA = st.dir < 0 ? (p.uN + L / 2 - L / 2 - Zc) / V : (-Zc - (p.uS - L / 2 - 206) - L / 2) / V, tB = tA + (2 * Zc + L) / V;
    var alarm = ct > tA - WARN && ct < tB + 1.2, down = 0;
    if (ct > tA - WARN + 2.5) down = Math.min(1, (ct - (tA - WARN + 2.5)) / 5); if (ct > tB + 1.2) down = Math.max(0, 1 - (ct - tB - 1.2) / 4);
    // 플레이어(도로 위) 위치: v = 철로 중심선에서 도로 방향 거리, u = 철로 방향(도로 옆) 거리
    var pv = 1e9, pu = 1e9; if (S) { pv = (S.x - p.cx) * p.tx + (S.z - p.cz) * p.tz; pu = (S.x - p.cx) * p.dx + (S.z - p.cz) * p.dz; }
    var inX = Math.abs(pu) < p.hw + 2.5 && Math.abs(pv) < 4.6, near = Math.abs(pu) < p.hw + 2.5 && Math.abs(pv) < 7;
    // 건널목 안에 차가 있으면 열차는 들어오기 전에 선다(아직 안 닿았을 때만)
    var before = st.dir < 0 ? front > Zc : front < -Zc, dist = Math.abs(front) - Zc, hold = alarm && before && dist < 70 && (inX || (near && st.hold));   // 70m 앞에서 브레이크 → 약 50m 앞에 선다
    st.hold = hold; var ft = hold ? 0 : 1; st.f += (ft - st.f) * JRD.damp(hold ? 1.2 : .6, dt); if (hold && dist < 18) st.f = 0;
    st.tt += dt * st.f; st.alarm = alarm; st.down = down;
    setBars((1 - down * down * (3 - 2 * down)) * 1.5, false);
    setLamps(alarm ? (Math.floor(st.tt / .55) % 2 ? 1 : 2) : 0, false);
    // 열차가 건널목 위에 있는 동안 도로 위에 충돌원(벽처럼 막는다)
    var onX = !before && (st.dir < 0 ? rear > -Zc : rear < Zc);
    for (var i = 0; i < 3; i++) { var su = (i - 1) * 2.5; solids[i].x = onX ? X(su, 0) : 1e9; solids[i].z = onX ? Z(su, 0) : 1e9; }
    // 열차 위치·보이기(터널 안·북쪽 끝 너머·먼 곳은 숨김)
    var cam = JRD.main.get().camera, hiU = Math.max(front, rear), loU = Math.min(front, rear), gone = hiU < p.uS - .5 || loU > p.uN;
    var cx = X(uc, 0), cz = Z(uc, 0), d2 = cam ? (cam.position.x - cx) * (cam.position.x - cx) + (cam.position.z - cz) * (cam.position.z - cz) : 0, lim = Q.drawDist + 60;
    var vis = !gone && mesh.visible && d2 < lim * lim; if (train.visible !== vis) train.visible = vis; st.vis = vis;
    if (vis) { var off = st.nCar === 1 ? -10.3 : 0, ucm = uc + off, hf = hAt(Math.min(p.uN, Math.max(p.uS, uc + L / 2))), hr = hAt(Math.min(p.uN, Math.max(p.uS, uc - L / 2)));
      train.position.set(X(ucm, 0), (hf + hr) / 2, Z(ucm, 0)); train.rotation.y = Math.atan2(p.dx, p.dz); train.rotation.x = -Math.atan2(hf - hr, L);
      train.geometry.setDrawRange(0, st.nCar === 1 ? train.userData.n1 : Infinity); }
    // 침목: 카메라가 건널목 160m 안일 때만. 글자 판(표지)은 250m, 철로 전체는 철로 선(산 포함)에서 안개 거리의 80%(저)·92%(중·고) 밖이면 숨김(안개에 거의 묻힌 뒤)
    if (cam) { var dx = cam.position.x - p.cx, dz = cam.position.z - p.cz, d0 = dx * dx + dz * dz, so = d0 < 160 * 160, cu = dx * p.dx + dz * p.dz, cv = dx * p.tx + dz * p.tz;
      if (sleep0 && so !== sleepOn) { sleepOn = so; geo.setDrawRange(0, so ? Infinity : sleep0); }
      var du = cu < p.uS - HILL_A / 2 ? p.uS - HILL_A / 2 - cu : cu > p.uN ? cu - p.uN : 0, lim2 = Q.drawDist * (Q.density < .5 ? .8 : .92), mv = du * du + cv * cv < lim2 * lim2;
      if (mesh.visible !== mv) mesh.visible = mv; if (tmesh) { var tv = mv && d0 < 250 * 250; if (tmesh.visible !== tv) tmesh.visible = tv; } }
    // 알림: 경보 중에 건널목으로 다가오면
    st.toastCool -= dt; if (alarm && S && Math.abs(pu) < p.hw + 3 && Math.abs(pv) < 16 && Math.abs(pv) > 2 && Math.abs(S.speed) > .8 && st.toastCool <= 0 && JRD.hud && JRD.hud.toast) { JRD.hud.toast('건널목이에요! 기다려요', 2400); st.toastCool = 8; }
  };
  R.debugT = function (ct, k) { var kk = k === undefined ? Math.floor(st.tt / CYC) : k; st.tt = kk * CYC + ct; };   // 시험용: 주기 안의 시각으로 옮김
})();
