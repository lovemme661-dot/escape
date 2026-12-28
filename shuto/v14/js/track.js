// track.js — 코스 수학(스플라인 테이블, sample/locate/groundY/edge). 메쉬는 track_mesh.js(build)가 붙인다.
// 닫힌 순환 코스. 모든 조회는 1m 간격 Float32Array 테이블 + 선형보간(할당 없음).
(function () {
  'use strict';
  var T = JRD.track = { meshes: [], solids: [], zoneRanges: [], features: {}, defs: {}, course: 'rural' };
  T.courses = { rural: { label: '시골길' }, city: { label: '도심·고가도로' } };
  var D2R = Math.PI / 180;

  // ── 1. 배치(거북이 명령). S=직선(길이), A=호(반지름, 좌+/우−도). [종류,a,b,존,끝높이,태그]
  // 길이 −1/−2 = 닫힘 조정용 자유 직선(아래에서 풀이)
  T.defs.rural = { ZN: ['paddy', 'village', 'forest', 'river'], ZWID: [7.0, 5.5, 6.5, 7.0] /* 차로 3.0+길어깨 0.5 / 마을길 5.5(실제 4~5지만 아이들이 마주 오는 차를 피하기 쉽게) / 숲 3.0+0.25 */, ZLIM: [50, 30, 40, 50], CMD: [
    ['S', 200, 0, 0, 0, 'start'], ['A', 260, 20, 0, 0], ['S', 90, 0, 0, 0], ['A', 200, -25, 0, 0], ['S', 110, 0, 0, 0],
    ['A', 150, 20, 0, 0], ['S', 50, 0, 0, 0], ['A', 130, 70, 0, 0],
    ['S', 80, 0, 1, 0.5, 'cw1'], ['A', 28, 90, 1, 0.8], ['S', 70, 0, 1, 1.0, 'cw2'], ['A', 26, -90, 1, 1.2], ['S', 90, 0, 1, 1.5],
    ['S', 60, 0, 2, 3], ['A', 70, 90, 2, 6], ['S', 70, 0, 2, 10], ['A', 45, -50, 2, 13], ['A', 40, 100, 2, 17], ['A', 45, -50, 2, 20],
    ['S', 60, 0, 2, 22], ['A', 45, 60, 2, 22.5], ['A', 40, -60, 2, 21], ['S', 70, 0, 2, 19], ['A', 55, -40, 2, 18], ['A', 50, 40, 2, 17.5],
    ['S', 60, 0, 2, 16],
    ['S', 60, 0, 3, 14, 'rv'], ['A', 60, 90, 3, 10], ['S', -2, 0, 3, 1.2], ['S', 45, 0, 3, 1.2], ['S', 60, 0, 3, 1.2, 'bridge'], ['S', 45, 0, 3, 1.2],
    ['A', 60, 95, 3, 0.5], ['S', -1, 0, 3, 0, 'fin']
  ] };
  function setup(def) {
  var CMD = def.CMD, ZN = def.ZN, ZWID = def.ZWID, ZLIM = def.ZLIM, GL, GR, EL, ER;
  T.meshes = []; T.solids = []; T.zoneRanges = []; T.features = {}; T.ZN = ZN; T.layoutInfo = null;
  var cp = [], cpCmd = [], cmdEndCP = [], cmdStartS = [], cmdLen = [], anchors = [];

  function run(fa, fb) {
    var x = 0, z = 0, ph = 0, cum = 0, i, c, n, k, E = { x: 0, z: 0 };
    cp = []; cpCmd = []; cmdEndCP = []; cmdStartS = []; cmdLen = []; anchors = [[0, def.y0 || 0]];
    function nv(p) { return [-Math.sin(p * D2R), -Math.cos(p * D2R)]; }
    function emit(ci) { cp.push({ x: x, z: z, s: cum, y: 0 }); cpCmd.push(ci); }
    emit(0);
    var fh = {};
    for (i = 0; i < CMD.length; i++) {
      c = CMD[i]; cmdStartS.push(cum);
      if (c[0] === 'S') {
        var l = c[1] === -1 ? fa : c[1] === -2 ? fb : c[1];
        if (c[1] < 0) fh[c[1]] = ph;
        n = Math.max(1, Math.ceil(l / 55)); cmdLen.push(l);
        for (k = 0; k < n; k++) { x += Math.cos(ph * D2R) * l / n; z -= Math.sin(ph * D2R) * l / n; cum += l / n; if (i < CMD.length - 1 || k < n - 1) emit(i); }
      } else {
        var R = c[1], da = c[2], rho = da < 0 ? -R : R; n = Math.max(1, Math.ceil(Math.abs(da) / 18)); cmdLen.push(R * Math.abs(da) * D2R);
        for (k = 0; k < n; k++) {
          var a = nv(ph), b = nv(ph + da / n);
          x += rho * (a[0] - b[0]); z += rho * (a[1] - b[1]); ph += da / n; cum += R * Math.abs(da) / n * D2R;
          if (i < CMD.length - 1 || k < n - 1) emit(i);
        }
      }
      cmdEndCP.push(i === CMD.length - 1 ? cp.length : cp.length - 1);
      anchors.push([cum, c[4]]);
    }
    E.x = x; E.z = z; E.fh = fh; E.cum = cum; return E;
  }
  if (def.path) {   // 실제 거리 자료: 점 목록을 그대로 제어점으로(점마다 명령 하나)
    CMD = def.path.map(function (p, i) { return ['P', 0, 0, p[2], p[3], i ? '' : 'start']; });
    for (var pi = 0; pi < def.path.length; pi++) { var pq = def.path[pi]; cp.push({ x: pq[0], z: pq[1], s: 0, y: pq[3] }); cpCmd.push(pi); cmdEndCP.push(pi + 1); cmdLen.push(0); }
    T.layoutInfo = { freeA: 1, freeB: 1, closeErr: 0 };
  } else {
  var e0 = run(0, 0), hA = e0.fh[-1] * D2R, hB = e0.fh[-2] * D2R;
  var ax = Math.cos(hA), az = -Math.sin(hA), bx = Math.cos(hB), bz = -Math.sin(hB), det = ax * bz - az * bx;
  var fa = (-e0.x * bz + e0.z * bx) / det, fb = (-ax * e0.z + az * e0.x) / det;
  var e1 = run(fa, fb);
  T.layoutInfo = { freeA: fa, freeB: fb, closeErr: Math.hypot(e1.x, e1.z) };
  // 제어점 y: 거북이 누적거리 기준 앵커 선형보간
  (function () {
    var j = 0;
    for (var i = 0; i < cp.length; i++) {
      while (j < anchors.length - 2 && cp[i].s > anchors[j + 1][0]) j++;
      var a0 = anchors[j], a1 = anchors[j + 1], t = a1[0] > a0[0] ? (cp[i].s - a0[0]) / (a1[0] - a0[0]) : 0;
      cp[i].y = a0[1] + (a1[1] - a0[1]) * Math.max(0, Math.min(1, t));
    }
  })();

  }
  // ── 2. 닫힌 구심 Catmull-Rom → 촘촘히 → 1m 재샘플 ──
  var NC = cp.length, fx = [], fz = [], fy = [], fcp = [], flen = [0], si, u;
  function knot(a, b) { var d = Math.sqrt(Math.sqrt((a.x - b.x) * (a.x - b.x) + (a.z - b.z) * (a.z - b.z))); return d < 1e-3 ? 1e-3 : d; }
  function mix(a, b, wa, wb, key) { return a[key] * wa + b[key] * wb; }
  for (si = 0; si < NC; si++) {
    var P0 = cp[(si + NC - 1) % NC], P1 = cp[si], P2 = cp[(si + 1) % NC], P3 = cp[(si + 2) % NC];
    var t0 = 0, t1 = t0 + knot(P0, P1), t2 = t1 + knot(P1, P2), t3 = t2 + knot(P2, P3);
    var segL = Math.hypot(P2.x - P1.x, P2.z - P1.z), sub = Math.max(6, Math.ceil(segL));
    for (u = 0; u < sub; u++) {
      var t = t1 + (t2 - t1) * u / sub, o = {};
      var keys = ['x', 'z', 'y'], kk;
      for (kk = 0; kk < 3; kk++) {
        var key = keys[kk];
        var A1 = mix(P0, P1, (t1 - t) / (t1 - t0), (t - t0) / (t1 - t0), key);
        var A2 = mix(P1, P2, (t2 - t) / (t2 - t1), (t - t1) / (t2 - t1), key);
        var A3 = mix(P2, P3, (t3 - t) / (t3 - t2), (t - t2) / (t3 - t2), key);
        var B1 = A1 * (t2 - t) / (t2 - t0) + A2 * (t - t0) / (t2 - t0);
        var B2 = A2 * (t3 - t) / (t3 - t1) + A3 * (t - t1) / (t3 - t1);
        o[key] = B1 * (t2 - t) / (t2 - t1) + B2 * (t - t1) / (t2 - t1);
      }
      if (fx.length) flen.push(flen[flen.length - 1] + Math.hypot(o.x - fx[fx.length - 1], o.z - fz[fz.length - 1]));
      fx.push(o.x); fz.push(o.z); fy.push(o.y); fcp.push(u === 0 ? si : -1);
    }
  }
  var Lraw = flen[flen.length - 1] + Math.hypot(fx[0] - fx[fx.length - 1], fz[0] - fz[fz.length - 1]);
  fx.push(fx[0]); fz.push(fz[0]); fy.push(fy[0]); flen.push(Lraw);
  var N = Math.round(Lraw), L = Lraw, ds = L / N;
  T.length = L; T.ds = ds; T.N = N;
  var X = new Float32Array(N + 1), Y = new Float32Array(N + 1), Z = new Float32Array(N + 1);
  var TX = new Float32Array(N + 1), TZ = new Float32Array(N + 1), NX = new Float32Array(N + 1), NZ = new Float32Array(N + 1);
  var CV = new Float32Array(N + 1), W = new Float32Array(N + 1), ZO = new Uint8Array(N + 1);
  var cpS = new Float32Array(NC + 1);
  (function () {
    var j = 0, i, f;
    for (i = 0; i <= N; i++) {
      var s = i * ds;
      while (j < flen.length - 2 && flen[j + 1] < s) j++;
      f = (s - flen[j]) / Math.max(1e-6, flen[j + 1] - flen[j]);
      X[i] = fx[j] + (fx[j + 1] - fx[j]) * f; Z[i] = fz[j] + (fz[j + 1] - fz[j]) * f; Y[i] = fy[j] + (fy[j + 1] - fy[j]) * f;
    }
    for (i = 0; i < flen.length - 1; i++) if (fcp[i] >= 0) cpS[fcp[i]] = flen[i];
    cpS[NC] = L;
    X[N] = X[0]; Y[N] = Y[0]; Z[N] = Z[0];
  })();
  function wr(i) { return ((i % N) + N) % N; }
  function smooth(arr, r, passes, circ) {
    var tmp = new Float32Array(N), p, i, k, acc;
    for (p = 0; p < passes; p++) {
      for (i = 0; i < N; i++) { acc = 0; for (k = -r; k <= r; k++) acc += arr[wr(i + k)]; tmp[i] = acc / (2 * r + 1); }
      for (i = 0; i < N; i++) arr[i] = tmp[i];
    }
    arr[N] = arr[0];
  }
  smooth(Y, 22, 3);
  // 존/폭
  (function () {
    var k, i, tgt = new Float32Array(N + 1);
    for (k = 0; k < CMD.length; k++) {
      var s0 = cpS[k === 0 ? 0 : cmdEndCP[k - 1]], s1 = cpS[cmdEndCP[k] % NC] || L; if (k === CMD.length - 1) s1 = L;
      if (k === 0) s0 = 0;
      for (i = Math.round(s0 / ds); i <= Math.min(N, Math.round(s1 / ds)); i++) { ZO[i] = CMD[k][3]; }
    }
    for (i = 0; i <= N; i++) tgt[i] = ZWID[ZO[i]];
    for (i = 0; i <= N; i++) W[i] = tgt[i];
    smooth(W, 10, 2); W[N] = W[0];
  })();
  // 접선·곡률
  (function () {
    var i, th = new Float32Array(N + 1), prev = 0, off = 0;
    for (i = 0; i < N; i++) {
      var a = wr(i - 2), b = wr(i + 2), dx = X[b] - X[a], dz = Z[b] - Z[a], m = 1 / Math.sqrt(dx * dx + dz * dz);
      TX[i] = dx * m; TZ[i] = dz * m; NX[i] = TZ[i]; NZ[i] = -TX[i];
    }
    TX[N] = TX[0]; TZ[N] = TZ[0]; NX[N] = NX[0]; NZ[N] = NZ[0];
    for (i = 0; i <= N; i++) {
      var h = Math.atan2(TZ[i], TX[i]); if (i > 0) { while (h + off - prev > Math.PI) off -= 2 * Math.PI; while (h + off - prev < -Math.PI) off += 2 * Math.PI; }
      th[i] = h + off; prev = th[i];
    }
    var K = 3;
    for (i = 0; i < N; i++) {
      var a2 = i - K, b2 = i + K, ta = a2 < 0 ? th[a2 + N] - (th[N] - th[0]) : th[a2], tb = b2 > N ? th[b2 - N] + (th[N] - th[0]) : th[b2];
      CV[i] = -(tb - ta) / (2 * K * ds);
    }
    CV[N] = CV[0];
  })();

  // ── 3. 구간/특징 ──
  var featIdx = {};
  function cs(k) { return k === 0 ? 0 : cpS[cmdEndCP[k - 1]]; }
  (function () {
    var k, z0 = null;
    for (k = 0; k < CMD.length; k++) {
      var tag = CMD[k][5]; if (tag) featIdx[tag] = k;
      var s0 = cs(k), s1 = k === CMD.length - 1 ? L : cpS[cmdEndCP[k]];
      var zr = T.zoneRanges, last = zr[zr.length - 1];
      if (last && last.zone === ZN[CMD[k][3]]) last.s1 = s1; else zr.push({ zone: ZN[CMD[k][3]], s0: s0, s1: s1 });
    }
    var F = T.features;
    F.startS = 0; F.zoneRanges = T.zoneRanges;
    if (def.features) return;
    var sc = function (t) { return cs(featIdx[t]); };
    F.crosswalkS = [sc('cw1') + 50, sc('cw2') + 38];
    F.stopLines = [F.crosswalkS[0] - 4.2, F.crosswalkS[1] - 4.2]; // 횡단보도(폭 4) 2m 앞
    F.bridge = { s0: sc('bridge'), s1: sc('bridge') + 60 };
    F.bridge.s1 = cs(featIdx.bridge + 1);
    F.zoneRanges = T.zoneRanges;
  })();
  // 속도 제한
  T.limitOf = function (zi) { return ZLIM[zi]; };

  // ── 4. 조회 ──
  function interp(s, o) { // 내부: 보간 값을 o에 담는다
    s = s - Math.floor(s / L) * L;
    var u = s / ds, i = u | 0, f = u - i; if (i >= N) { i = N - 1; f = 1; }
    var i1 = i + 1;
    o.x = X[i] + (X[i1] - X[i]) * f; o.z = Z[i] + (Z[i1] - Z[i]) * f; o.y = Y[i] + (Y[i1] - Y[i]) * f;
    var tx = TX[i] + (TX[i1] - TX[i]) * f, tz = TZ[i] + (TZ[i1] - TZ[i]) * f, m = 1 / Math.sqrt(tx * tx + tz * tz);
    o.tx = tx * m; o.tz = tz * m; o.w = W[i] + (W[i1] - W[i]) * f; o.zi = ZO[f < 0.5 ? i : i1 % N];
    return o;
  }
  var SC = {};
  T.sample = function (s, out) {
    out = out || {}; interp(s, SC);
    out.x = SC.x; out.y = SC.y; out.z = SC.z; out.tx = SC.tx; out.tz = SC.tz; out.nx = SC.tz; out.nz = -SC.tx;
    out.width = SC.w; out.limit = ZLIM[SC.zi]; out.zone = ZN[SC.zi]; out.bank = 0; return out;
  };
  T.curvature = function (s) {
    s = s - Math.floor(s / L) * L; var u = s / ds, i = u | 0, f = u - i; if (i >= N) { i = N - 1; f = 1; }
    return CV[i] + (CV[i + 1] - CV[i]) * f;
  };
  T.zoneIndexAt = function (s) { s = s - Math.floor(s / L) * L; return ZO[Math.round(s / ds) % N]; };
  var PJ = { s: 0, lat: 0, y: 0, w: 0, d2: 0 };
  function project(x, z, j) { // 꼭짓점 j 주변 두 현에 투영
    var best = 1e18, k, a, b, ax, az, dx, dz, t, px, pz, d2, l2;
    for (k = -1; k <= 0; k++) {
      a = wr(j + k); b = a + 1; ax = X[a]; az = Z[a]; dx = X[b] - ax; dz = Z[b] - az; l2 = dx * dx + dz * dz;
      t = ((x - ax) * dx + (z - az) * dz) / l2; t = t < 0 ? 0 : t > 1 ? 1 : t;
      px = ax + dx * t - x; pz = az + dz * t - z; d2 = px * px + pz * pz;
      if (d2 < best) {
        best = d2; PJ.s = (a + t) * ds; PJ.d2 = d2; PJ.y = Y[a] + (Y[b] - Y[a]) * t; PJ.w = W[a] + (W[b] - W[a]) * t;
        PJ.lat = ((x - ax - dx * t) * dz - (z - az - dz * t) * dx) / Math.sqrt(l2);
      }
    }
  }
  var LR = { s: 0, lat: 0, y: 0, width: 0 }, IO = {};
  T.locate = function (x, z, hintS) {
    var j = 0, best = 1e18, i, d, dx, dz;
    if (hintS !== undefined && hintS !== null && hintS === hintS) {
      var h = Math.round((hintS - Math.floor(hintS / L) * L) / ds);
      for (i = -40; i <= 40; i++) { var q = wr(h + i); dx = X[q] - x; dz = Z[q] - z; d = dx * dx + dz * dz; if (d < best) { best = d; j = q; } }
    } else { j = gridNearest(x, z); if (j < 0) { j = 0; for (i = 0; i < N; i++) { dx = X[i] - x; dz = Z[i] - z; d = dx * dx + dz * dz; if (d < best) { best = d; j = i; } } } }
    project(x, z, j); var s = PJ.s;
    for (i = 0; i < 4; i++) { interp(s, IO); d = (x - IO.x) * IO.tx + (z - IO.z) * IO.tz; if (d > 1.5) d = 1.5; else if (d < -1.5) d = -1.5; s += d; }
    interp(s, IO);
    LR.s = s - Math.floor(s / L) * L; LR.lat = (x - IO.x) * IO.tz - (z - IO.z) * IO.tx; LR.y = IO.y; LR.width = IO.w;
    if (Math.abs(LR.lat) > Math.abs(PJ.lat) + 0.5) { LR.s = PJ.s; LR.lat = PJ.lat; LR.y = PJ.y; LR.width = PJ.w; }
    return LR;
  };
  // 공간 격자(2m 간격 꼭짓점)
  var GC = 32, gx0, gz0, gnx, gnz, gStart, gItems;
  (function () {
    var minx = 1e9, maxx = -1e9, minz = 1e9, maxz = -1e9, i;
    for (i = 0; i < N; i++) { minx = Math.min(minx, X[i]); maxx = Math.max(maxx, X[i]); minz = Math.min(minz, Z[i]); maxz = Math.max(maxz, Z[i]); }
    gx0 = minx - 40; gz0 = minz - 40; gnx = Math.ceil((maxx - minx + 80) / GC) + 1; gnz = Math.ceil((maxz - minz + 80) / GC) + 1;
    var cnt = new Int32Array(gnx * gnz + 1), c;
    for (i = 0; i < N; i += 2) { c = ((Z[i] - gz0) / GC | 0) * gnx + ((X[i] - gx0) / GC | 0); cnt[c + 1]++; }
    for (i = 0; i < cnt.length - 1; i++) cnt[i + 1] += cnt[i];
    gStart = cnt; gItems = new Int32Array(cnt[cnt.length - 1]); var fill = new Int32Array(gnx * gnz);
    for (i = 0; i < N; i += 2) { c = ((Z[i] - gz0) / GC | 0) * gnx + ((X[i] - gx0) / GC | 0); gItems[gStart[c] + fill[c]++] = i; }
    T.bounds = { minx: minx, maxx: maxx, minz: minz, maxz: maxz };
  })();
  function gridNearest(x, z) {
    var cx = Math.floor((x - gx0) / GC), cz = Math.floor((z - gz0) / GC), best = 1e18, bj = -1, ox, oz, c, k, j, dx, dz, d;
    for (oz = cz - 1; oz <= cz + 1; oz++) {
      if (oz < 0 || oz >= gnz) continue;
      for (ox = cx - 1; ox <= cx + 1; ox++) {
        if (ox < 0 || ox >= gnx) continue;
        c = oz * gnx + ox;
        for (k = gStart[c]; k < gStart[c + 1]; k++) { j = gItems[k]; dx = X[j] - x; dz = Z[j] - z; d = dx * dx + dz * dz; if (d < best) { best = d; bj = j; } }
      }
    }
    if (bj < 0 || best > 38 * 38) return -1;
    // 홀수 꼭짓점 이웃 비교
    var a = wr(bj - 1), b = wr(bj + 1);
    dx = X[a] - x; dz = Z[a] - z; d = dx * dx + dz * dz; if (d < best) { best = d; bj = a; }
    dx = X[b] - x; dz = Z[b] - z; d = dx * dx + dz * dz; if (d < best) { bj = b; }
    return bj;
  }
  T._gridNearest = gridNearest;

  function ruralGround() {
  // ── 5. 지형 ──
  var sm = function (t) { return t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t); };
  function hash(ix, iz) { var h = Math.imul(ix, 374761393) + Math.imul(iz, 668265263) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; }
  function vnoise(x, z) {
    var ix = Math.floor(x), iz = Math.floor(z), fx = x - ix, fz = z - iz;
    fx = fx * fx * fx * (fx * (fx * 6 - 15) + 10); fz = fz * fz * fz * (fz * (fz * 6 - 15) + 10);
    var a = hash(ix, iz), b = hash(ix + 1, iz), c = hash(ix, iz + 1), d = hash(ix + 1, iz + 1);
    return a + (b - a) * fx + (c - a) * fz + (a - b - c + d) * fx * fz;
  }
  function hill(x, z) { return 0.58 * vnoise(x / 140 + 11, z / 140 + 5) + 0.3 * vnoise(x / 58 + 3, z / 58 + 17) + 0.12 * vnoise(x / 23 + 7, z / 23 + 1); }
  // 넓은 범위 평균 격자: 도로 높이 B, 숲F, 논P, 강R, 마을V
  var NG = 24, nx0, nz0, nnx, nnz, gB, gF, gP, gR, gV;
  (function () {
    var b = T.bounds, i, cx, cz, R = 7;
    nx0 = b.minx - 330; nz0 = b.minz - 330; nnx = Math.ceil((b.maxx - b.minx + 660) / NG) + 1; nnz = Math.ceil((b.maxz - b.minz + 660) / NG) + 1;
    var n = nnx * nnz; gB = new Float32Array(n); gF = new Float32Array(n); gP = new Float32Array(n); gR = new Float32Array(n); gV = new Float32Array(n);
    var sw = new Float32Array(n), ymean = 0;
    for (i = 0; i < N; i++) ymean += Y[i]; ymean /= N;
    for (i = 0; i < N; i += 4) {
      var zi = ZO[i], ci = ((X[i] - nx0) / NG) | 0, cj = ((Z[i] - nz0) / NG) | 0;
      for (cz = cj - R; cz <= cj + R; cz++) for (cx = ci - R; cx <= ci + R; cx++) {
        if (cx < 0 || cz < 0 || cx >= nnx || cz >= nnz) continue;
        var dx = nx0 + cx * NG - X[i], dz = nz0 + cz * NG - Z[i], w = Math.exp(-(dx * dx + dz * dz) / (2 * 62 * 62)), k = cz * nnx + cx;
        sw[k] += w; gB[k] += w * Y[i]; if (zi === 2) gF[k] += w; else if (zi === 0) gP[k] += w; else if (zi === 3) gR[k] += w; else gV[k] += w;
      }
    }
    for (i = 0; i < n; i++) { var den = sw[i] + 1e-4; gB[i] = (gB[i] + 1e-4 * ymean) / den; gF[i] /= den; gP[i] /= den; gR[i] /= den; gV[i] /= den; }
  })();
  var RV = { x: 0, z: 0, tx: 1, tz: 0, nx: 0, nz: 1, y: 0 };
  (function () {
    var m = interp((T.features.bridge.s0 + T.features.bridge.s1) / 2, {});
    RV.x = m.x; RV.z = m.z; RV.tx = m.tx; RV.tz = m.tz; RV.nx = m.tz; RV.nz = -m.tx; RV.y = m.y;
    T.features.river = { x: m.x, z: m.z, tx: m.tx, tz: m.tz, nx: m.tz, nz: -m.tx, y: m.y - 2.4, halfWidth: 14, bankWidth: 10, depth: 4.2, reach: 180 };
  })();
  function channel(x, z) {
    var dx = x - RV.x, dz = z - RV.z, cd = Math.abs(dx * RV.tx + dz * RV.tz);
    if (cd > 26) return 0;
    var cv = Math.abs(dx * RV.nx + dz * RV.nz);
    return 4.2 * (1 - sm((cd - 14) / 10)) * (1 - sm((cv - 100) / 80));
  }
  function bil(g, x, z) {
    var u = (x - nx0) / NG, v = (z - nz0) / NG; u = u < 0 ? 0 : u > nnx - 1.001 ? nnx - 1.001 : u; v = v < 0 ? 0 : v > nnz - 1.001 ? nnz - 1.001 : v;
    var i = u | 0, j = v | 0, fu = u - i, fv = v - j, k = j * nnx + i;
    return (g[k] * (1 - fu) + g[k + 1] * fu) * (1 - fv) + (g[k + nnx] * (1 - fu) + g[k + nnx + 1] * fu) * fv;
  }
  function natural(x, z) {
    var F = bil(gF, x, z), P = bil(gP, x, z), R = bil(gR, x, z), V = bil(gV, x, z);
    var amp = 28 * F + 5 * R + 1.2 * V + 0.15 * P;
    return bil(gB, x, z) - 0.6 * P + amp * (hill(x, z) - 0.45) - channel(x, z);
  }
  T.groundY = function (x, z) {
    var nat = natural(x, z), j = gridNearest(x, z);
    if (j < 0) return nat;
    project(x, z, j);
    var d = Math.sqrt(PJ.d2), de = d - (PJ.w * 0.5 + 2);
    if (de >= 23) return nat;
    var near = PJ.y - 0.02 - channel(x, z);
    if (de <= 0) return near;
    return near + (nat - near) * sm(de / 23);
  };
  T._natural = natural;

  // ── 6. 가드레일 구간 / 주행 한계(edge) ──
  GL = new Uint8Array(N + 1); GR = new Uint8Array(N + 1); EL = new Float32Array(N + 1); ER = new Float32Array(N + 1);
  (function () {
    var i, sd, step = 4, nb = Math.ceil(N / step), br = T.features.bridge;
    var inBr = function (s, m) { return s > br.s0 - m && s < br.s1 + m; };
    for (sd = -1; sd <= 1; sd += 2) {
      var flag = new Uint8Array(nb + 1), k;
      for (k = 0; k < nb; k++) {
        i = Math.min(N - 1, k * step); var s = i * ds, zi = ZO[i];
        if (zi === 1 || inBr(s, 0)) continue;
        if (inBr(s, 36)) { flag[k] = 1; continue; }
        var off = W[i] * 0.5 + 14, qx = X[i] + sd * NX[i] * off, qz = Z[i] + sd * NZ[i] * off;
        if (Y[i] - T.groundY(qx, qz) > 1.0) flag[k] = 1;
      }
      for (var pass = 0; pass < 2; pass++) { // 틈 메우기(<28m), 짧은 조각 제거(<24m)
        var want = pass === 0 ? 1 : 0, run0 = -1;
        for (k = 0; k <= nb; k++) {
          var cur = k < nb ? flag[k] : (want ? 1 : 0);
          if (cur !== want) { if (run0 < 0) run0 = k; }
          else if (run0 >= 0) { if (k - run0 < (pass === 0 ? 7 : 6) && run0 > 0 && k < nb) for (var q = run0; q < k; q++) flag[q] = want; run0 = -1; }
        }
      }
      for (i = 0; i <= N; i++) { var kk = Math.min(nb - 1, (i / step) | 0); (sd < 0 ? GR : GL)[i] = flag[kk]; }
    }
    for (i = 0; i <= N; i++) {
      var s2 = i * ds, zi2 = ZO[i], hw = W[i] * 0.5, br2 = inBr(s2, 0);
      var open = zi2 === 0 ? 3 : zi2 === 1 ? 0.5 : 2;
      EL[i] = br2 ? hw - 0.3 : GL[i] ? hw - 0.4 : hw + open; ER[i] = br2 ? hw - 0.3 : GR[i] ? hw - 0.4 : hw + open;
    }
    EL[N] = EL[0]; ER[N] = ER[0];
  })();
  }
  var ctx = { N: N, ds: ds, L: L, X: X, Y: Y, Z: Z, TX: TX, TZ: TZ, NX: NX, NZ: NZ, W: W, ZO: ZO, interp: interp, cs: cs, featIdx: featIdx, CMD: CMD, cmdLen: cmdLen, cpS: cpS, sm: function (t) { return t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t); } };
  if (def.city) {
    GL = new Uint8Array(N + 1); GR = new Uint8Array(N + 1); EL = new Float32Array(N + 1); ER = new Float32Array(N + 1);
    ctx.EL = EL; ctx.ER = ER; def.features(T, ctx); def.ground(T, ctx);
  } else ruralGround();
  T.city = !!def.city; T.real = !!def.real;
  // 중앙분리대 폭(m): 폭이 14m 를 넘는 실제 거리 구간에서만(20m → 4m)
  T.medOf = function (w) { return def.real && w > 14 ? (w - 14) * 4 / 6 : 0; };
  T.isElevated = function (s) { return !!def.city && !def.real && T.sample(s, SC).y > 1.2; };
  T.deckAt = function (x, z, hint) { var r = T.locate(x, z, hint); return Math.abs(r.lat) <= r.width * 0.5 + 1 ? r.y : T.groundY(x, z); };
  var ED = { left: 0, right: 0 };
  T.edge = function (s) {
    s = s - Math.floor(s / L) * L; var u = s / ds, i = u | 0, f = u - i; if (i >= N) { i = N - 1; f = 1; }
    ED.left = EL[i] + (EL[i + 1] - EL[i]) * f; ED.right = ER[i] + (ER[i + 1] - ER[i]) * f; return ED;
  };
  T._tab = { X: X, Y: Y, Z: Z, TX: TX, TZ: TZ, NX: NX, NZ: NZ, CV: CV, W: W, ZO: ZO, GL: GL, GR: GR, EL: EL, ER: ER, N: N, ds: ds, L: L, ZWID: ZWID };
  }
  T.use = function (name) { if (!T.defs[name]) throw new Error('track course not loaded: ' + name); T.course = name; setup(T.defs[name]); return T; };
  T.use('rural');
})();
