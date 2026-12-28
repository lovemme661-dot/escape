// signals.js — 움직이는 신호등(v1.6). 도심 신호 교차로마다 차량 신호(주 도로/교차 도로)·보행자 신호를 주기대로 바꾼다.
// 정적 신호등 함·기둥은 world_city2.js 가 그린다. 여기서는 그 렌즈 위치(같은 식)를 다시 계산해 렌즈 바로 앞(0.01m)에 덮개 렌즈를 놓는다.
// 덮개는 코스 전체 메쉬 1개(정점색 + JRD.mat.glow, 드로콜 +1). 불이 바뀔 때만 색 버퍼 일부를 고친다(매 프레임 new 없음).
// 다른 파일이 쓰는 것: JRD.signals.lines = [{s, dir, ix}] 정지선(ix<0 = 시골 止まれ, 신호 없음), JRD.signals.main(ix) → 'g'|'y'|'r'
(function () {
  var SG = JRD.signals = { lines: [], meshes: [], t: 0, ix: [] };
  var CYC = 40, WAVE = 11;   // 주기 40초, 주 도로 녹색 물결(11m/s ≈ 40km/h)
  // 주 도로: 청 0~20, 황 20~23, 적 23~40(전체 적 23~25·38~40). 교차 도로: 청 25~35, 황 35~38. 보행자는 같은 방향 차량 청과 함께, 끝 4초 깜박임(0.5초)
  var LIT = [0x2ee6a8, 0xffc42e, 0xff4030], DIMC = [0x1d2826, 0x2a2720, 0x2a1f1e], HOT = [0x9affe0, 0xffe79a, 0xff8f7c];   // 꺼진 LED 렌즈는 거의 검은 회색, 켜진 렌즈는 가운데가 더 밝다
  // 덮개 그룹: 0~2 주 도로 청·황·적, 3~5 교차 도로 청·황·적, 6·7 보행(주 도로와 나란히 걷는 쪽) 적·청, 8·9 보행(주 도로를 건너는 쪽) 적·청
  var GCOL = [0, 1, 2, 0, 1, 2, 2, 0, 2, 0, 0, 1, 2];   // 10~12 = 모퉁이의 맞은편 차(구운 도시, 양방향 길)
  var smp = {}, col = null, lastP = null, toastCool = 0, lastS = null;

  var PH = [0, 20, 23, 25, 35, 38], PS = [0, 17, 20, 22, 30, 33], SCYC = 54, SP0 = 35, SP1 = 51;   // [주 청 시작, 황, 적, 교차 청, 황, 적] / 스크램블은 뒤에 보행자 전용 16초
  function lt(ix) { var C = SG.ix[ix].scr ? SCYC : CYC; return ((SG.t - SG.ix[ix].off) % C + C) % C; }
  SG.lt = lt;
  function ph(ix) { return SG.ix[ix].scr ? PS : PH; }
  SG.main = function (ix) { var t = lt(ix), p = ph(ix); return t < p[1] ? 'g' : t < p[2] ? 'y' : 'r'; };
  SG.cross = function (ix) { var t = lt(ix), p = ph(ix); return t >= p[3] && t < p[4] ? 'g' : t >= p[4] && t < p[5] ? 'y' : 'r'; };
  SG.opp = function (ix) { var t = lt(ix); return t >= 36 && t < 48 ? 'g' : t >= 48 && t < 51 ? 'y' : 'r'; };   // 모퉁이: 맞은편 차는 따로 켜진다(우회전하는 우리와 부딪치지 않게)
  SG.scramble = function (ix) { if (!SG.ix[ix].scr) return -1; var t = lt(ix); return t >= SP0 && t < SP1 + 2 ? t - SP0 : -1; };   // 스크램블 보행 시작 뒤 초(아니면 -1)
  // 보행 신호음용: 'main' = 큰길과 나란한 횡단 청(카코), 'cross' = 큰길을 건너는 횡단 청(피요), 깜빡임·적이면 null
  SG.phase = function (ix) { var t = lt(ix); if (SG.ix[ix].scr) return t >= SP0 && t < SP1 - 4 ? 'cross' : null; return t < 16 ? 'main' : t >= 25 && t < 31 ? 'cross' : null; };
  function ped(t, a, b) { if (t < a || t >= b) return 0; if (t < b - 4) return 1; return Math.floor((t - (b - 4)) / 0.5) % 2 ? 0 : 1; }   // 1 = 청 켜짐
  function mask(ix) {
    var t = lt(ix), m = SG.main(ix), c = SG.cross(ix), pm = ped(t, 0, 20), px = ped(t, 25, 35), pmR = !(t < 20), pxR = !(t >= 25 && t < 35); if (SG.ix[ix].scr) { pm = px = ped(t, SP0, SP1); pmR = pxR = !(t >= SP0 && t < SP1);
      if (SG.ix[ix].cor) { pm = ped(t, 0, 17); px = ped(t, 22, 30); pmR = t >= 17; pxR = !(t >= 22 && t < 30); } }
    return (m === 'g' ? 1 : 0) | (m === 'y' ? 2 : 0) | (m === 'r' ? 4 : 0) | (c === 'g' ? 8 : 0) | (c === 'y' ? 16 : 0) | (c === 'r' ? 32 : 0) |
      (SG.ix[ix].cor ? { g: 1024, y: 2048, r: 4096 }[SG.opp(ix)] : 0) | (pmR ? 64 : 0) | (pm ? 128 : 0) | (pxR ? 256 : 0) | (px ? 512 : 0);
  }

  // ── world_city2.js 의 신호등 배치를 그대로 따라 한다 ──
  var F = { x: 0, z: 0, y: 0, tx: 1, tz: 0, nx: 0, nz: 1, hw: 3 };
  function fr(s) { var T = JRD.track; T.sample(s, smp); F.x = smp.x; F.z = smp.z; F.y = smp.y || 0; F.tx = smp.tx; F.tz = smp.tz; F.nx = smp.nx; F.nz = smp.nz; F.hw = smp.width / 2; }
  function X(v, u) { return F.x + F.nx * v + F.tx * (u || 0); }
  function Z(v, u) { return F.z + F.nz * v + F.tz * (u || 0); }
  function fry(f) { return f === 0 ? Math.atan2(-F.tx, -F.tz) : f === 1 ? Math.atan2(F.tx, F.tz) : f === 2 ? Math.atan2(F.nx, F.nz) : Math.atan2(-F.nx, -F.nz); }
  var CUR = 0; function put(B, R, g, fn, hot) { var v0 = B.p.length / 3; fn(); R.push(CUR, g, v0, B.p.length / 3 - v0, hot ? 1 : 0); }
  function qd(B, a, d) { var W = JRD.W; W.quad(B, 0, a[0], a[1], a[2], a[3], a[4], a[5], a[6], a[7], a[8], a[9], a[10], a[11]); if (d) W.quad(B, 0, a[0], a[1], a[2], a[9], a[10], a[11], a[6], a[7], a[8], a[3], a[4], a[5]); }
  // 신호등 몸체(world_city2·world_real 이 부른다). (x,yc,z) 함 중심, a 앞면 방향. 밝은 회색 함 + 검은 앞판 + 렌즈마다 둥근 챙
  SG.body = function (p, x, yc, z, a, low) { var D = JRD.DIM.signal, ca = Math.cos(a), sa = Math.sin(a), o = D.boxD / 2, i, k, j, W = JRD.W; p.box(D.boxW, D.boxH, D.boxD, 0xa3a8aa, x, yc, z, a); p.box(D.boxW - .05, D.boxH - .05, .02, 0x24272a, x + sa * (o + .005), yc, z + ca * (o + .005), a);
    function P(u, v, n) { return [x + ca * u + sa * n, yc + v, z - sa * u + ca * n]; }
    for (i = 0; i < 3; i++) { k = (i - 1) * .4; if (low) { p.box(.34, .03, .2, 0x6f7477, x + ca * k + sa * (o + .1), yc + .17, z - sa * k + ca * (o + .1), a); continue; }
      p.cyl(D.lensD / 2 + .022, D.lensD / 2 + .022, .03, 12, 0x3a3e41, x + ca * k + sa * (o + .025), yc, z - sa * k + ca * (o + .025), Math.PI / 2, a);
      var r = D.lensD / 2 + .03, N = 6; for (j = 0; j < N; j++) { var t0 = -.35 + j / N * (Math.PI + .7), t1 = -.35 + (j + 1) / N * (Math.PI + .7), l0 = .1 + .16 * Math.max(0, Math.sin(t0)), l1 = .1 + .16 * Math.max(0, Math.sin(t1)), A = P(k + Math.cos(t0) * r, Math.sin(t0) * r, o + .01), B = P(k + Math.cos(t0) * r, Math.sin(t0) * r, o + l0), C = P(k + Math.cos(t1) * r, Math.sin(t1) * r, o + l1), E = P(k + Math.cos(t1) * r, Math.sin(t1) * r, o + .01);
        W.quad(p, 0x9a9fa1, A[0], A[1], A[2], B[0], B[1], B[2], C[0], C[1], C[2], E[0], E[1], E[2]); W.quad(p, 0x2a2d30, A[0], A[1], A[2], E[0], E[1], E[2], C[0], C[1], C[2], B[0], B[1], B[2]); } } };
  // 보행자 신호 몸체: 함 + 검은 화면 2칸 + 칸마다 납작한 챙. (x,yc,z) 함 중심
  SG.pbody = function (p, x, yc, z, a) { var D = JRD.DIM.signal, nx = Math.sin(a), nz = Math.cos(a); p.box(D.pedW, D.pedH, .16, 0xa3a8aa, x, yc, z, a); [.17, -.17].forEach(function (d) { p.box(.29, .29, .02, 0x15181a, x + nx * .085, yc + d, z + nz * .085, a); p.box(.32, .025, .13, 0x8d9294, x + nx * .13, yc + d + .155, z + nz * .13, a); }); };
  // 사람 그림(LED 점 대신 도형): 선 사람 / 걷는 사람. 좌표는 칸 반폭 = 1
  var STAND = [[-.17, .33, .17, .33, .2, -.2, -.2, -.2], [-.3, .3, -.21, .33, -.21, -.18, -.33, -.18], [.21, .33, .3, .3, .33, -.18, .21, -.18], [-.17, -.18, -.02, -.18, -.04, -.88, -.17, -.88], [.02, -.18, .17, -.18, .17, -.88, .04, -.88]],
    WALK = [[-.14, .33, .16, .33, .15, -.18, -.12, -.18], [-.12, .3, -.02, .22, -.36, -.1, -.45, -.02], [.1, .28, .18, .2, .46, .0, .38, -.08], [-.12, -.16, .06, -.16, -.24, -.86, -.42, -.82], [-.02, -.16, .15, -.16, .4, -.84, .24, -.88]];
  function man(B, cx, y, cz, a, S) { var r = .135, ca = Math.cos(a), sa = Math.sin(a); function P(u, v) { return [cx + ca * u * r, y + v * r, cz - sa * u * r]; } S.forEach(function (q) { var A = P(q[0], q[1]), D = P(q[2], q[3]), C = P(q[4], q[5]), E = P(q[6], q[7]); qd(B, E.concat(C, D, A), 0); }); B.cyl(.17 * r, .17 * r, .004, 8, 0, cx, y + .57 * r, cz, Math.PI / 2, a); }
  function head(B, R, v, yb, u, f, g0) {   // 차량 3구(청·황·적): 정적 렌즈 앞면(상자 앞 + 0.045)보다 0.01 앞
    var D = JRD.DIM.signal, h = D.boxH, d = D.boxD, yc = F.y + yb + h / 2, a = fry(f), nx = Math.sin(a), nz = Math.cos(a), cx = X(v, u), cz = Z(v, u), i, r = D.lensD / 2 + .006, o = d / 2 + .045 + .01 + .003;
    for (i = 0; i < 3; i++) { var k = 1 - i, lx = cx - Math.cos(a) * k * .4 + nx * o, lz = cz + Math.sin(a) * k * .4 + nz * o;
      put(B, R, g0 + i, function () { B.cyl(r, r, .006, 14, 0, lx, yc, lz, Math.PI / 2, a); }); put(B, R, g0 + i, function () { B.cyl(r * .62, r * .62, .004, 10, 0, lx + nx * .005, yc, lz + nz * .005, Math.PI / 2, a); }, 1); }
  }
  function pedH(B, R, v, u, f, g0) {   // 보행 2구(위 적, 아래 청): 정적 렌즈 앞면(0.2 + 0.095)보다 0.01 앞
    var D = JRD.DIM.signal, a = fry(f), nx = Math.sin(a), nz = Math.cos(a), o = .2 + .095 + .01 + .002, cx = X(v, u) + nx * o, cz = Z(v, u) + nz * o, yc = F.y + D.pedBottom + .15 + D.pedH / 2;
    put(B, R, g0, function () { man(B, cx, yc + .17, cz, a, STAND); });
    put(B, R, g0 + 1, function () { man(B, cx, yc - .17, cz, a, WALK); });
  }
  function buildIx(B, R, q) {
    var D = JRD.DIM.signal, cw2 = q.crossWidth / 2, k, sd;
    for (k = 0; k < 2; k++) { sd = k ? -1 : 1; fr(q.s + sd * (cw2 + 1.2));
      var hw = F.hw, v = sd * (hw + .7), f = k ? 1 : 0, yb = D.bottom, vh = sd * (hw + .7 - D.arm + .8);
      head(B, R, vh, yb, 0, f, 0);                       // 주 도로 차량
      head(B, R, v, yb, -sd * 1.5, k ? 2 : 3, 3);        // 교차 도로 차량
      pedH(B, R, v, 0, k ? 2 : 3, 8); pedH(B, R, v, 0, f, 6);
      fr(q.s - sd * (cw2 + 1.2)); pedH(B, R, v, 0, k ? 2 : 3, 8); pedH(B, R, v, 0, 1 - f, 6);
    }
  }

  // 구운 도시: 교차로 순서대로 이어진 색인을 두 번 붙여 두고, 뒤 60m ~ 앞 340m 교차로 만큼만 그린다(코스를 한 바퀴 넘어가도 한 구간)
  function window_(geo, R, I) {
    var n = I.length, lo = [], hi = [], i, k, src = geo.index ? geo.index.array : null, N = src ? src.length : geo.attributes.position.count, V = new Int32Array(geo.attributes.position.count), per = [], out, p = 0;
    for (i = 0; i < R.length; i += 5) for (k = 0; k < R[i + 3]; k++) V[R[i + 2] + k] = R[i];
    for (i = 0; i < n; i++) per.push([]);
    for (i = 0; i < N; i += 3) { var a = src ? src[i] : i, b = src ? src[i + 1] : i + 1, c = src ? src[i + 2] : i + 2; per[V[a]].push(a, b, c); }
    out = new Uint32Array(N * 2); for (i = 0; i < 2 * n; i++) { lo[i] = p; out.set(per[i % n], p); p += per[i % n].length; hi[i] = p; }
    geo.setIndex(new THREE.BufferAttribute(out, 1)); geo.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 5000);
    SG.range = function (s) { var L = JRD.track.length, f = -1, e = -1, j, d; for (j = 0; j < 2 * n; j++) { d = I[j % n].s + (j >= n ? L : 0) - s; if (d < -60) continue; if (d > 340) break; if (f < 0) f = j; e = j; } if (f < 0) geo.setDrawRange(0, 0); else geo.setDrawRange(lo[f], hi[e] - lo[f]); };
    SG.range(JRD.car.state.s || 0);
  }
  SG.init = function (scene) {
    SG.range = null;
    var i, T = JRD.track, Ft = T.features || {}, I = T.city ? (Ft.intersections || []) : [];
    for (i = 0; i < SG.meshes.length; i++) { var o = SG.meshes[i].mesh; if (o.parent) o.parent.remove(o); o.geometry.dispose(); }
    SG.meshes.length = 0; SG.lines.length = 0; SG.ix.length = 0; SG.t = 0; lastS = null; toastCool = 0;
    col = col || new THREE.Color(); var B = new JRD.Builder(), R = [];
    for (i = 0; i < I.length; i++) {
      var q = I[i], cw2 = q.crossWidth / 2;
      SG.ix.push({ s: q.s, off: q.s / WAVE, scr: !!q.scramble, cor: !!(T.opp && q.corner) });
      if (T.baked) { SG.lines.push({ s: JRD.CITY.stopS(i), dir: 1, ix: i }); if (!T.oneway) SG.lines.push({ s: JRD.CITY.stopS(i, -1), dir: -1, ix: i }); JRD.CITY.lamps(B, i, function (g, fn, hot) { CUR = i; put(B, R, g, fn, hot); }, man, STAND, WALK); continue; }
      SG.lines.push({ s: q.s - cw2 - 8, dir: 1, ix: i }, { s: q.s + cw2 + 8, dir: -1, ix: i });   // 정지선: 횡단보도(2~6m) 2m 앞(track_city.js 와 같은 식)
      CUR = i; buildIx(B, R, q);
    }
    if (I.length) {   // 코스 전체 덮개를 메쉬 1개로(드로콜 +1). 도심 안에서는 늘 보이고 멀면 frustum 으로 빠진다
      var geo = B.build(), m = new THREE.Mesh(geo, JRD.mat.glow); m.matrixAutoUpdate = false; m.updateMatrix(); m.castShadow = false; m.receiveShadow = false;
      SG.meshes.push({ mesh: m, R: R, col: geo.attributes.color, masks: [] }); scene.add(m);
      if (T.baked) window_(geo, R, I);
    }
    if (!T.city) {   // 시골: 횡단보도 앞 정지선(止まれ). 양방향
      var st = Ft.stopLines || [], cw = Ft.crosswalkS || [];
      for (i = 0; i < st.length; i++) { var s0 = typeof st[i] === 'number' ? st[i] : st[i].s; SG.lines.push({ s: s0, dir: 1, ix: -1 }); if (cw[i] !== undefined) SG.lines.push({ s: cw[i] + (cw[i] - s0), dir: -1, ix: -1 }); }
    }
    paint(true);
  };
  function paint(force) {
    var e = SG.meshes[0]; if (!e) return; var i, j, n, ch = false, M = e.masks;
    for (i = 0; i < SG.ix.length; i++) { var m = mask(i); if (force || M[i] !== m) { M[i] = m; ch = true; } }
    if (!ch) return; var a = e.col.array, R = e.R;
    for (j = 0; j < R.length; j += 5) { var g = R[j + 1], on = (M[R[j]] >> g) & 1; col.setHex(on ? (R[j + 4] ? HOT : LIT)[GCOL[g]] : g > 5 && g < 10 ? 0x1f2223 : DIMC[GCOL[g]]);
      for (n = R[j + 2]; n < R[j + 2] + R[j + 3]; n++) { a[n * 3] = col.r; a[n * 3 + 1] = col.g; a[n * 3 + 2] = col.b; } }
    e.col.needsUpdate = true;
  }
  SG.update = function (dt) {
    if (!dt) return; SG.t += dt; if (SG.meshes.length) paint(false);
    // 플레이어가 적신호에 정지선을 넘으면 알림(벌점 없음)
    var P = JRD.car && JRD.car.state, L = JRD.track.length; if (!P) return; toastCool -= dt;
    if (lastS !== null && SG.ix.length) { var ds = P.s - lastS; if (ds > L / 2) ds -= L; else if (ds < -L / 2) ds += L;
      if (Math.abs(ds) < 6 && Math.abs(P.speed) > 1) for (var i = 0; i < SG.lines.length; i++) { var l = SG.lines[i]; if (l.ix < 0 || l.dir * ds <= 0) continue;
        var a = (l.s - lastS) * l.dir, b = (P.s - lastS) * l.dir; if (a > 0 && a <= b && SG.main(l.ix) === 'r' && P.lat * l.dir > -1.5) {
          if (toastCool <= 0 && JRD.hud && JRD.hud.toast) JRD.hud.toast('빨간불이에요!', 2200); toastCool = 4; } } }
    lastS = P.s;
  };
})();
