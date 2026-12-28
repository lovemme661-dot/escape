// assist.js — 주행 보조. Q 키(또는 화면 단추)로 끔 → 차로 유지 → 자동 순항 순서로 바꾼다.
//  1 차로 유지: 핸들에서 손을 떼면 지금 차로 가운데로 부드럽게 따라간다. ← → 를 누르는 동안은 사람이 먼저다(누른 쪽 차로로 옮겨 감).
//  2 자동 순항: 1 + 제한속도 맞추기, 앞차와 2초 간격, 빨간불 정지, 굽은 길 감속. ↑ 는 조금 더 빠르게, ↓ 는 언제나 브레이크.
(function () {
  'use strict';
  var A = JRD.assist = { mode: 0 }, NAMES = ['주행 보조 끔', '차로 유지', '자동 순항'], smp = {}, tgt = null , el = null, hold = 0, IN = JRD.input;
  function lats(w) { var T = JRD.track, o = [], n, i; if (T.oneway) { n = T.lanesAt(w); for (i = 0; i < n; i++) o.push(T.laneAt(w, i)); return o; } var m = (T.medOf ? T.medOf(w) : 0) / 2; if (w >= 12) { var q = (w / 2 - m - .5) / 4; return [m + 3 * q, m + q]; } return [w >= 6 ? (w / 2 - .5) / 2 : w / 4]; }
  function near(w, lat) { var L = lats(w), b = L[0], i; for (i = 1; i < L.length; i++) if (Math.abs(L[i] - lat) < Math.abs(b - lat)) b = L[i]; return b; }
  var li = { n: 0, i: 0 };   // 지금 차로 수와 차로 번호(차로가 줄 때 다른 차들과 같은 규칙으로 이어 간다)
  // 옆에 나란한 차가 있으면 그쪽으로 옮기지 않는다
  function room(S, aim) { var cs = JRD.traffic.cars, L = JRD.track.length, i, o, d, k; for (i = 0; i < cs.length; i++) { o = cs[i]; if (o.on === false) continue; d = Math.abs(((o.s - S.s) % L + L * 1.5) % L - L / 2); if (d > o.half + 2.8) continue; k = o.lat - S.lat; if (Math.abs(k) < 1.6 || Math.abs(k) > 4) continue; if (k > 0) aim = Math.min(aim, Math.max(S.lat - .3, o.lat - o.hw - 1.35)); else aim = Math.max(aim, Math.min(S.lat + .3, o.lat + o.hw + 1.35)); } return aim; }
  function badge() { if (!el) return; el.textContent = A.mode === 2 ? '순항' : A.mode ? '차로' : '끔'; el.title = NAMES[A.mode] + ' (Q)'; el.setAttribute('aria-label', el.title); el.className = 'as-b m' + A.mode; }
  A.set = function (m, quiet) { A.mode = m; tgt = null; JRD.store.set('assist', String(m)); badge(); if (!quiet && JRD.hud.toast) JRD.hud.toast(NAMES[m], 2500); };
  var h0 = JRD.hud.init; JRD.hud.init = function (r) { h0.apply(this, arguments); el = document.createElement('button'); el.tabIndex = -1; var sp = r.querySelector('.hud-speed'); sp.insertBefore(el, sp.firstChild); el.addEventListener('click', function () { A.set((A.mode + 1) % 3); el.blur(); }); var m = parseInt(JRD.store.get('assist', '1'), 10); A.set(m >= 0 && m < 3 ? m : 1, true); };
  window.addEventListener('keydown', function (e) { if (e.code === 'KeyQ' && !e.repeat && IN.enabled && JRD.main.state === 'play') A.set((A.mode + 1) % 3); });
  IN.on('teleport', function () { tgt = null; });   // 놀이 시작·처음부터 다시: 새 자리의 차로를 따른다
  // 핸들: 앞을 보는 점(속도에 따라 5~16m)으로 향하는 각
  var ax0 = IN.axis;
  IN.axis = function () {
    var u = ax0(); if (!A.mode || JRD.main.state !== 'play') return u; var S = JRD.car.state, T = JRD.track, v = Math.abs(S.speed); if (u) { hold = .35; tgt = null; return u; }
    if (S.speed < 1) return 0; T.sample(S.s, smp); var hd = -Math.sin(S.yaw) * smp.tx - Math.cos(S.yaw) * smp.tz; if (hd < .5 || Math.abs(S.lat) > S.width / 2 + 9) return 0;   // 인도에 올라가도 길로 데려온다
   
    if (tgt === null || hold > 0) tgt = near(S.width, S.lat); else if (T.oneway && li.n > T.lanesAt(S.width)) tgt = T.laneAt(S.width, T.laneNext(li.i, li.n, T.lanesAt(S.width))); else tgt = near(S.width, tgt); if (T.oneway) { li.n = T.lanesAt(S.width); for (li.i = 0; li.i < li.n - 1 && Math.abs(T.laneAt(S.width, li.i) - tgt) > .3; li.i++); }
    var aim = JRD.GAME && JRD.GAME.aim ? JRD.GAME.aim(S, tgt) : tgt;
    if (T.oneway) aim = room(S, aim);
    var d = Math.max(5, Math.min(16, 3.5 + v * .75)); T.sample(S.s + d, smp); var px = smp.x + smp.nx * aim - S.x, pz = smp.z + smp.nz * aim - S.z, sy = Math.sin(S.yaw), cy = Math.cos(S.yaw), f = -sy * px - cy * pz, l = -cy * px + sy * pz, dl = Math.atan(2 * 2.5 * l / Math.max(9, f * f + l * l)), P = JRD.car.P || { minDeg: 6, maxDeg: 34, vHalf: 8 };
    var md = (P.minDeg + (P.maxDeg - P.minDeg) / (1 + v * v / (P.vHalf * P.vHalf))) * Math.PI / 180, x = Math.max(-1, Math.min(1, dl / md)); return x; };
  // 페달
  function pedal(dt) {
    var S = JRD.car.state, T = JRD.track, L = T.length, v = S.speed, i, d, o, vt, g = 1e9, vl = 0, SG = JRD.signals; T.sample(S.s, smp); var tx = smp.tx, tz = smp.tz, hd = -Math.sin(S.yaw) * tx - Math.cos(S.yaw) * tz; if (hd < .5) return 0;
    vt = (S.limit + (IN._up ? 8 : -1)) / 3.6; for (i = 0; i <= 60; i += 5) { var k = Math.abs(T.curvature(S.s + i)); if (k > 1e-3) { var c = Math.sqrt(2.2 / k + 3.2 * Math.max(0, i - 4)); if (c < vt) vt = c; } }
    var cs = JRD.traffic.cars, xs = JRD.traffic.xs || []; for (i = 0; i < cs.length; i++) { o = cs[i]; if (o.on === false) continue; d = ((o.s - S.s) % L + L) % L; if (d > 90) continue; d -= o.half + 2.1; if (Math.abs(o.lat - S.lat) > 1.8) { if (!(o.pzip < 1e8) && !(o.held === 1) || o.give || d > 50) continue; d = Math.max(1.5, d + .5 * Math.max(0, (o.pzip < 1e8 ? o.pzip : 0) - 10)); }   // 차로가 모이는 곳: 앞선 옆 차를 먼저 보낸다
      if (d < g) { g = d; vl = o.dir > 0 ? o.v : 0; } }
    for (i = 0; i < xs.length; i++) { o = xs[i]; if (!o.on) continue; var dx = o.x - S.x, dz = o.z - S.z, a = dx * tx + dz * tz, b = Math.abs(dx * smp.nx + dz * smp.nz); if (o.inX && o.v > .5 && a > 5 && a < 45) { var tm = a / Math.max(v, 3), b2 = dx * smp.nx + dz * smp.nz - (Math.sin(o.yaw) * smp.nx + Math.cos(o.yaw) * smp.nz) * o.v * tm; if (Math.abs(b2) < 3.6 && v * v / (2 * Math.max(.5, a - 5)) < 3.5) b = 0; }   // 교차로 안에 들어와 우리 앞에 닿을 차
      if (a > 2 && a < 45 && b < 3.4 && a - 4 < g) { g = a - 4; vl = 0; } }
    // 옆길을 직진하는 차가 우리가 돌 자리에 이미 들어섰거나 부드럽게 못 서면 그 앞에서 기다린다
    var os = JRD.traffic.os || []; for (i = 0; i < os.length; i++) { o = os[i]; if (!o.on || !o.R || !o.R.xc) continue; for (var j = 0; j < o.R.xc.length; j++) { var X = o.R.xc[j], rm = X.d - o.d, xd = rm - 5 - o.half; if (rm < -o.half - 2 || rm > 45 || xd > .3 && o.v * o.v / (2 * xd) < 2.4) continue;
      d = ((X.s - S.s) % L + L * 1.5) % L - L / 2 - 4.6; if (d < -2.2 || d > 40) continue; d = Math.max(.3, d); if (d < g) { g = d; vl = 0; } } }
    if (SG) for (i = 0; i < SG.lines.length; i++) { o = SG.lines[i]; if (o.dir < 0 || o.ix < 0) continue; d = ((o.s - S.s) % L + L) % L - 2.1; if (d > 80 || d < 0) continue; var st = SG.main(o.ix); if (st === 'g' || st === 'y' && v * v / (2 * Math.max(.5, d)) > 3) continue; if (d - .4 < g) { g = d - .4; vl = 0; } }
    // 내 앞길을 막고 선(또는 기어가는) 차·전차: 굽은 길을 따라 앞을 짚어 보고 그 앞에 선다
    for (i = 0; i < os.length + xs.length; i++) { o = i < os.length ? os[i] : xs[i - os.length]; if (!o.on || o.v > 3) continue; var ax = o.x - S.x, az = o.z - S.z; if (ax * ax + az * az > 1600) continue; var sn = Math.sin(o.yaw), cn = Math.cos(o.yaw), Lt = tgt === null ? S.lat : tgt;
      for (d = 2; d < 32; d += 1.5) { T.sample((S.s + d) % L, smp); var qx = smp.x + smp.nx * Lt - o.x, qz = smp.z + smp.nz * Lt - o.z; if (Math.abs(sn * qx + cn * qz) < o.half + 1.1 && Math.abs(cn * qx - sn * qz) < o.hw + 1.1) { if (d - 3 < g) { g = Math.max(.3, d - 3); vl = 0; } break; } } }
    var acc = 1.4 * (1 - Math.pow(Math.max(0, v) / Math.max(1, vt), 4)); if (g < 1e8) { var ss = 1.8 + Math.max(0, v * 1.6 + v * (v - vl) / 4.2); acc -= 1.4 * ss * ss / (Math.max(.3, g) * Math.max(.3, g)); } return acc;
  }
  // 차로 유지 중, 내 차로가 앞에서 없어져 옆 차로와 합쳐질 때: 앞선 옆 차가 내 앞으로 들어오면 간격만큼 부드럽게 늦춘다. 다른 때는 페달에 손대지 않는다
  function zipEase() { var S = JRD.car.state, T = JRD.track, L = T.length, v = S.speed, cs = JRD.traffic.cars, i, o, d, r = null; if (!T.oneway || v < 2 || tgt === null) return null; T.sample(S.s, smp); if (-Math.sin(S.yaw) * smp.tx - Math.cos(S.yaw) * smp.tz < .7) return null;
    var n0 = T.lanesAt(smp.width), k = 0, w = smp.width, q; for (i = 0; i < n0; i++) if (Math.abs(T.laneAt(w, i) - tgt) < Math.abs(T.laneAt(w, k) - tgt)) k = i; var min = n0, bk = n0; for (d = -24; d <= 40; d += 4) { q = T.lanesAt(T.sample((S.s + d + L) % L, smp).width); if (d < 0) bk = Math.max(bk, q); else min = Math.min(min, q); } if (Math.max(n0, bk) <= min) return null; var w1 = T.sample((S.s + 14) % L, smp).width, me = T.laneAt(w1, T.laneNext(k, n0, T.lanesAt(w1), tgt, w1));
    for (i = 0; i < cs.length; i++) { o = cs[i]; if (o.on === false) continue; d = ((o.s - S.s) % L + L) % L; if (d > 30 || Math.abs(o.lat - S.lat) > 3.4 || Math.abs(o.lat - S.lat) > 1.9 && Math.abs(T.laneAt(w1, o.lane) - me) > 1.4) continue; if (o.give && d < 3) continue; d -= o.half + 2.1; if (o.v > v + .3 || d > 2.5 + 1.1 * v + (v - o.v) * (v - o.v) / 3) continue; q = Math.max(-2.4, (Math.max(0, o.v) - v) * .9 - Math.max(0, 2.2 - d) * .8); if (r === null || q < r) r = q; } return r; }
  var st0 = JRD.car.step;
  JRD.car.step = function (dt) {
    if (hold > 0) hold -= dt; IN._up = IN.up;
    if (A.mode !== 2 || JRD.main.state !== 'play' || IN.down || IN.hand) { IN.auto = A.mode === 1 && JRD.main.state === 'play' && !IN.down && !IN.hand ? zipEase() : null; return st0(dt); }
    var a = pedal(dt), S = JRD.car.state; if (S.speed < .4 && a < .25) { IN.auto = 0; S.speed = Math.max(0, S.speed - 2 * dt); } else IN.auto = Math.max(-5, Math.min(1.6, a));
    st0(dt); };
})();
