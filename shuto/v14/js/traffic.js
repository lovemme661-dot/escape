// traffic.js — 주행 차량(왼쪽 차로 순방향 절반 + 반대 차로 역방향 절반). 프레임당 할당 없음.
// v1.6: IDM 앞차 따라가기(시간 간격 2초), 신호(signals.js) 적·황에 정지선 2m 앞 정지(감속 ≤ 2.5), 시골 止まれ 1초 정지, 커브 감속, 순차 출발
(function () {
  var Tr = JRD.traffic = { cars: [] };
  var smp = {};
  // v1.7 차종: 도심은 택시·소형 트럭이 섞이고 시골은 경트럭이 많다. 앞에서부터 쓰므로(저 3·중 6·고 9대) 앞쪽일수록 고르게.
  var TY_CITY = ['kei', 'sedan', 'taxi', 'hatch', 'truck', 'van', 'kei', 'keitruck', 'taxi', 'sedan', 'kei', 'hatch'];
  var TY_RUR = ['kei', 'keitruck', 'sedan', 'van', 'hatch', 'truck', 'kei', 'keitruck'];
  var TY_X = ['sedan', 'kei', 'van', 'taxi', 'hatch', 'truck'];   // 교차로 가로 차
  // 색: 일본 거리 비율 — 흰(펄) ≈1/3, 은·회 ≈1/4, 검정 ≈1/6, 가끔 하늘·빨강·남색·베이지·갈색. 경트럭·트럭은 거의 흰색
  var WH = 0xf1f1ec, SI = 0xb7babd, BK = 0x232428, GR = 0x6e7378;
  var COLS = [WH, SI, BK, WH, 0x8fb4cf, WH, SI, 0x9a2b27, BK, WH, GR, 0x2c3a58, WH, SI, 0xcbbd9c, BK, WH, 0x6b4a36];
  var TAXI = [0x232c45, 0xe2b440, 0x1e1f23, 0x3c6e4f];
  function pick(list, i, salt) { var t = list[i % list.length], c = COLS[(i * 5 + salt) % COLS.length];
    if (t === 'taxi') c = TAXI[(i + salt) % TAXI.length]; else if (t === 'truck' || t === 'keitruck') c = (i + salt) % 4 === 3 ? SI : WH; return { type: t, color: c }; }

  // 가까운 차일수록 자세한 모양(carmodel.js lods). 떨리지 않게 되돌아가는 거리를 조금 더 둔다. dx·dz 는 화면(카메라)에서 잰다
  var nearD = [], cam = null;
  function level(g, moved) { var U = g.userData, d, n, l; if (U.body) { d = JRD.cam.VIEWS[JRD.cam.view].cockpit ? 9 : (cam || (cam = JRD.main.get().camera), Math.hypot(g.position.x - cam.position.x, g.position.z - cam.position.z)); U.body.visible = d > (U.body.visible ? 3 : 3.5) || cam.position.y > g.position.y + U.dims.height + 1.6; }   /* 뒤차가 카메라를 덮쳐 속이 잘려 보이지 않게 잠깐 감춘다 */ if (!U.lod) return; if (!cam) cam = JRD.main.get().camera; d = Math.hypot(g.position.x - cam.position.x, g.position.z - cam.position.z); l = U.level; n = d < (l > 1 ? 17 : 15) ? 2 : d < (l > 0 ? 46 : 42) ? 1 : 0; if (n >= U.geos.length) n = U.geos.length - 1; U.lod(n); if (moved) U.spin -= moved / U.dims.wheelR; }
  Tr.init = function (scene, Q) {
    nearD = Q.name === 'high' ? [1, 2] : Q.name === 'mid' ? [1] : []; cam = null;
    if (JRD.signals) JRD.signals.init(scene, Q); oInit(scene, Q);   // 움직이는 신호등(signals.js) — 로딩 때 만들어 워밍업에 포함
    Tr.hits = 0; Tr.cars.length = 0; lastS = null; RX = null; Tr.bt = 0; var T = JRD.track, city = T.city, n = Math.round((Q.traffic || 0) * (city ? T.baked ? Q.name === 'low' ? 1.5 : 2.5 : 1.5 : 1)), L = T.length;
    var f = T.features, s0 = f && f.startS !== undefined ? f.startS : 0;
    for (var i = 0; i < n; i++) {
      var dir = T.oneway || i % 2 === 0 ? 1 : -1, pk = pick(city ? TY_CITY : TY_RUR, i, 0), g = JRD.makeCar({ type: pk.type, color: pk.color, detail: 0, plate: Q.carDetail >= 2, mergeWheels: true, near: nearD });   // 글자 번호판은 고화질만(+1 콜/대)
      if (Q.shadows) g.traverse(function (o) { if (o.isMesh && o.visible) o.castShadow = true; });
      scene.add(g); g.rotation.order = 'YXZ';
      var bm = g.userData.lights && g.userData.lights.brake, ln = T.oneway ? i % 2 : (i >> 1) & 1, c = { bm: bm && bm.color ? bm : null, bo: bm && bm.color ? bm.color.getHex() : 0, lastB: false, braking: false, spin: 0, wr: (g.userData.dims && g.userData.dims.wheelR) || 0.3, g: g, dir: dir, lane: ln, lane0: ln, s: (T.baked ? s0 + 30 + 290 * (i + .3) / n : s0 + 200 + (L - 300) * (i + 0.5) / n) % L, bt: i * .07, v: 0, vt: 0, px: 0, pz: 0, pyaw: 0, x: 0, z: 0, yaw: 0, y: 0, py: 0, hl: g.userData.dims ? g.userData.dims.length * 0.3 : 1.3,
        half: g.userData.dims ? g.userData.dims.length / 2 : 2.2, hw: g.userData.dims ? g.userData.dims.width / 2 : .8, lat: 0, latT: 0, dodge: 0, lim: 40, ct: 0, line: null, go: false, stopT: 0, wait: 0, react: 0.5 + 0.1 * (i % 5),
        dn: 1e9, wide: true, mg: false, mgT: 0, lchg: false, blink: 0, bl: 0 };
      Tr.cars.push(c); place(c); c.vt = cruise(c); c.px = c.x; c.pz = c.z; c.pyaw = c.yaw; c.py = c.y; c.ppit = c.pit; c.v = c.vt;
      g.position.set(c.x, c.y, c.z); g.rotation.y = c.yaw;
    }
    xInit(scene, Q);
  };
  // 차로 중앙 lat(왼쪽 +). 도심 4차로: lane 0 = 중앙선 쪽, 1 = 바깥
  function laneLat(c, w, ln) { if (ln === undefined) ln = c.lane; if (JRD.track.oneway) return JRD.track.laneAt(w, ln); var md = JRD.track.medOf(w) / 2, m = w >= 12 ? md + (ln ? 3 : 1) * (w / 2 - md - .5) / 4 : w >= 6 ? (w / 2 - .5) / 2 : w / 4; return c.dir > 0 ? m : -m; }
  // v1.8: 앞뒤 바퀴 자리 두 점을 길에서 재서 방향(yaw)·앞뒤 기울기(pit)를 만든다 → 굽은 길·언덕에서 매끈하게 돈다.
  // 옆 이동은 임계감쇠 스프링 + 옆 속도 상한(달리는 속도의 22%: 선 차가 옆으로 미끄러지지 않게)
  var sF = {}, sR = {};
  function place(c, dt) {
    var T = JRD.track, L = T.length, h = c.hl, i;
    T.sample(c.s, smp); var lt = laneLat(c, smp.width); c.latT = lt;
    if (dt && c.lc && c.lc.moving) { c.lat = c.lc.lat; c.lv = c.lc.lv; } c.w = smp.width; lt += c.dir * (c.dodge || 0);
    if (!dt) { c.lat = lt; c.lv = 0; }
    else if (!(c.lc && c.lc.moving)) { var W2 = 1.5, mx = Math.max(Math.min(1.1, c.v * .22), c.dodge ? .5 : 0); c.lv += (W2 * W2 * (lt - c.lat) - 2 * W2 * c.lv) * dt; if (c.lv > mx) c.lv = mx; else if (c.lv < -mx) c.lv = -mx; c.held = 0; if (T.oneway && Math.abs(c.lv) > .02 && beside(c, c.lat + c.lv * .35)) c.lv = 0; c.lat += c.lv * dt; }
    T.sample(((c.s + c.dir * h) % L + L) % L, sF); T.sample(((c.s - c.dir * h) % L + L) % L, sR);
    var fx = sF.x + sF.nx * c.lat, fz = sF.z + sF.nz * c.lat, rx = sR.x + sR.nx * c.lat, rz = sR.z + sR.nz * c.lat, dx = fx - rx, dz = fz - rz;
    c.x = (fx + rx) / 2; c.z = (fz + rz) / 2; c.y = (sF.y + sR.y) / 2; c.pit = Math.atan2(sF.y - sR.y, Math.sqrt(dx * dx + dz * dz));
    var tl = c.dir * 2 * h / 2; dx = (sF.tx + sR.tx) * tl; dz = (sF.tz + sR.tz) * tl;   // 방향은 두 점 접선의 평균(꺾은선 현보다 매끈)
    if (c.v > .5) { var k = c.lv / Math.max(c.v, 3); dx += smp.nx * k * 2 * h; dz += smp.nz * k * 2 * h; }   // 차로를 옮길 때는 가는 쪽으로 머리를 돌린다
    c.yaw = near(Math.atan2(-dx, -dz), c.pyaw); c.lim = smp.limit;
  }
  function near(a, b) { b = b || 0; while (a - b > Math.PI) a -= 2 * Math.PI; while (a - b < -Math.PI) a += 2 * Math.PI; return a; }   // ±π 를 넘을 때 한 바퀴 도는 것 막기
  // 희망 속도: 제한속도 −5km/h, 앞 40m 안 커브는 옆 가속 1.8m/s² 이하로(커브에서 제한보다 느리게)
  function cruise(c) { var T = JRD.track, i;
    var v = 1e9, u = c.dir > 0 ? Math.ceil(c.s / 5) * 5 : -Math.floor(c.s / 5) * 5, u0 = c.s * c.dir, x, kk, vv, d;   // 길에 고정된 5m 격자에서 잰다(차와 같이 움직이는 점으로 재면 값이 떨린다)
    for (i = -5; i <= 70; i += 5) { x = (u + i) * c.dir; d = Math.max(0, u + i - u0); kk = (Math.abs(T.curvature(x - 5)) + 2 * Math.abs(T.curvature(x)) + Math.abs(T.curvature(x + 5))) / 4;
      vv = Math.max(3, (T.sample(x, smp2).limit - 5) / 3.6); if (kk > 1e-4) vv = Math.min(vv, Math.max(3, Math.sqrt(1.8 / kk))); vv = Math.sqrt(vv * vv + 1.6 * d); if (vv < v) v = vv; }
    // v1.7 차로 줄어듦(4→2차로): 지금 넓고(≥12m) 앞 80m 안에서 12m 미만이 되면 그 거리 dn. 넓어지면(2→4) 원래 차로로 돌아갈 준비
    var L = T.length, w = T.sample(((c.s % L) + L) % L, smp2).width, was = c.wide; c.wide = w >= 12 && !T.oneway; c.dn = 1e9; c.zip = 1e9;
    // 일방통행 3→2차로: 1·2번 줄이 한자리로 모이는 곳까지 남은 거리. 그 전부터 뒤차가 간격을 벌린다
    if (T.oneway && c.lane > 0 && Math.abs(T.laneAt(w, 1) - T.laneAt(w, 2)) > 1) for (i = 4; i <= 84; i += 4) { var wz = T.sample((c.s + i) % L, smp2).width; if (Math.abs(T.laneAt(wz, 1) - T.laneAt(wz, 2)) < 1) { c.zip = i; break; } }
    if (c.wide) { for (i = 4; i <= 80; i += 4) if (T.sample((((c.s + c.dir * i) % L) + L) % L, smp2).width < 12) { c.dn = i; break; } }
    if (c.wide && !was && c.lane !== c.lane0) { c.lchg = true; c.mgT = 0; c.pend = c.lane0; }   // 넓어짐: 깜빡이 1.2초 뒤 원래(바깥) 차로로
    return v; }
  var smp2 = {};
  // 플레이어가 앞으로 지날 옆 자리(4m 마다): 차로가 줄거나 늘면 가장 가까운 차로로 이어진다. 차로 번호가 아니라 실제 자리로 보므로 4→3, 3→2 어디서나 맞다
  var PL = [], PLs = 0, PLn = 32;
  function pPath(P) { var T = JRD.track, L = T.length, i, n, w, n0 = 0, k = 0, lt = P.lat; PLs = P.s; for (i = 0; i < PLn; i++) { w = T.sample((P.s + i * 4) % L, smp2).width; n = T.lanesAt(w); k = T.laneNext(k, n0, n, lt, w); n0 = n; PL[i] = lt = T.laneAt(w, k); } }
  // 차 c 의 차로와 플레이어의 차로가 앞에서 하나로 모이면 c 에서 그 자리까지의 거리(없으면 1e9)
  function meet(c, P) { var T = JRD.track, L = T.length, d = ((c.s - PLs) % L + L * 1.5) % L - L / 2, i, x; if (d < -45 || d > 70) return 1e9; if (Math.abs(c.lat - P.lat) < 1.75) return 1e9;
    for (i = Math.max(0, Math.ceil(d / 4)); i < PLn; i++) { x = i * 4; if (x - d > 84) break; if (Math.abs(T.laneAt(T.sample((PLs + x) % L, smp2).width, c.lane) - PL[i]) < 1.9) return Math.max(.5, x - d); } return 1e9; }
  // 옆으로 옮길 자리에 나란한 차가 있으면 true(그동안은 옆으로 가지 않는다)
  function beside(c, lt) { var T = JRD.track, L = T.length, P = JRD.car.state, dir = lt > c.lat ? 1 : -1, j, o, d, g; d = ((P.s - c.s) % L + L * 1.5) % L - L / 2; g = (P.lat - lt) * dir; if (d < c.half + 2.9 && d > -c.half - 1.6 && (P.lat - c.lat) * dir > 0 && g < c.hw + 1.6) { c.held = 1; return true; }
    for (j = 0; j < Tr.cars.length; j++) { o = Tr.cars[j]; if (o === c || o.on === false || o.dir !== c.dir || (o.lat - c.lat) * dir <= 0 || (o.lat - lt) * dir > c.hw + o.hw + .3) continue; d = Math.abs(((o.s - c.s) % L + L * 1.5) % L - L / 2); if (d < c.half + o.half + .8) { c.held = 2; c.heldD = ((o.s - c.s) % L + L * 1.5) % L - L / 2; return true; } } return false; }
  // 차로 ln 으로 옮겨도 되나: 그 차로의 앞차 범퍼 간격 ≥ 3m, 뒤차는 ≥ max(4m, 뒤차 속도×0.9초). 플레이어도 같은 기준
  function clear(c, ln, cs, P, pAlong, L) {
    var tl = laneLat(c, c.w, ln), j, o, ds, g;
    for (j = 0; j < cs.length; j++) { o = cs[j]; if (o === c || o.on === false || o.dir !== c.dir) continue;
      if (Math.abs(o.lat - tl) > 1.7 && Math.abs(o.latT - tl) > 1.7) continue;
      ds = ((o.s - c.s) * c.dir % L + L) % L; if (ds > L / 2) ds -= L; if (Math.abs(ds) > 60) continue;
      g = Math.abs(ds) - c.half - o.half; if (ds >= 0 ? g < 3 : g < Math.max(4, o.v * .9)) return false; }
    if (Math.abs(P.lat - tl) < 1.9) { ds = ((P.s - c.s) * c.dir % L + L) % L; if (ds > L / 2) ds -= L;
      g = Math.abs(ds) - c.half - 2.1; if (Math.abs(ds) < 60 && (ds >= 0 ? g < 3 : g < Math.max(4, pAlong * c.dir * .9))) return false; }
    return true;
  }
  Tr.setCount = function (n) {   // 다시 켜는 차는 눈앞이 아니라 코스 반대편에서 시작한다
     for (var i = 0; i < Tr.cars.length; i++) { var on = i < n, c = Tr.cars[i]; if (on && c.on === false) { c.s = (JRD.car.state.s + JRD.track.length / 2) % JRD.track.length; c.v = c.vt * .9; place(c); c.px = c.x; c.pz = c.z; c.py = c.y; c.pyaw = c.yaw; c.ppit = c.pit; c.bt = .1 * i; } c.on = on; c.g.visible = on; }
    OON = n >= Tr.cars.length ? O.length : Math.ceil(O.length * n / Math.max(1, Tr.cars.length)); for (i = OON; i < O.length; i++) { O[i].on = false; O[i].g.visible = false; } XON = n >= Tr.cars.length ? XK : XK >> 1; for (i = XON; i < X.length; i++) { X[i].on = false; X[i].g.visible = false; } };   // 렉 보호: 가로 차도 절반
  // IDM(지능형 운전자 모형): 앞차와의 범퍼 간격 gap, 앞차 속도 vl. 시간 간격 2초, 정지 간격 2m
  var A_MAX = 1.5, B_CMF = 2.0, HEAD = 2.0, S0 = 2.0;
  function idm(v, v0, gap, vl) { var fr = v / v0, a = Math.max(-1.6, A_MAX * (1 - fr * fr * fr * fr)); if (gap < 1e8) { var ss = S0 + v * HEAD + v * (v - vl) / (2 * Math.sqrt(A_MAX * B_CMF)); if (ss < S0) ss = S0; var g = Math.max(gap, .2); a -= A_MAX * (ss / g) * (ss / g); } return a; }
  // 가속 변화율(저크) 제한: 보통 2.5m/s³, 급하게 서야 할 때만 빠르게. 서기 직전에는 브레이크를 살짝 푼다(꾸벅하지 않게)
  function ease(c, a, dt) { var p = c.a || 0, up = 2.5, dn = a < -3 ? 25 : a < -1.8 ? 8 : 3.5; if (a > p) p = Math.min(a, p + (p < -.5 ? 6 : up) * dt); else p = Math.max(a, p - dn * dt); c.a = p; return p; }
  // 정지선 앞 마지막 구간: 남은 거리에 맞춘 일정한 감속
  function halt(v, d) { var q = v * v / (2 * Math.max(.12, d - 1.7)); return -Math.max(.5, Math.min(2.5, q)); }
  // 구운 도시(일방통행): 차를 코스 전체에 흩지 않고 플레이어 둘레(-70 ~ +400m)에 모아 돌린다 → 같은 대수로 길이 찬다.
  // 벗어난 차는 앞쪽 190~340m 로 옮긴다: 거기 빨간불이 있으면 정지선에 선 줄 끝, 아니면 빈자리에 달리는 채로.
  function spot(c, s, ln, v) { var T = JRD.track, L = T.length, j, o, d, cs = Tr.cars, w = T.sample((s % L + L) % L, smp2).width, q = T.laneAt(w, ln); for (j = 0; j < cs.length; j++) { o = cs[j]; if (o === c || o.on === false || o.lane !== ln && Math.abs(T.laneAt(w, o.lane) - q) > 1.5) continue; d = Math.abs(((o.s - s) % L + L * 1.5) % L - L / 2); if (d < c.half + o.half + (v ? 11 : 2)) return false; } return true; }
  function bubble(c, P) {
    var T = JRD.track, L = T.length, SG = JRD.signals, k, l, d, s = -1, v = 0, ln, q;
    d = ((c.s - P.s) % L + L * 1.5) % L - L / 2; if (d > -70 && d < 420) return; sy = c.y; if (seen(c.x, c.z)) return;   // 길이 접혀 눈앞에 있는 차는 옮기지 않는다
    for (k = 0; k < SG.lines.length && s < 0; k++) { l = SG.lines[k]; if (l.dir < 0 || l.ix < 0) continue; d = ((l.s - P.s) % L + L) % L; if (d < 205 || d > 340 || SG.main(l.ix) !== 'r') continue;
      for (q = 0; q < 2 && s < 0; q++) for (ln = 0; ln < 3; ln++) { var u = (l.s - 2 - c.half - q * 7.2 + L) % L, e = (ln + (c.react * 10 | 0)) % 3; if (spot(c, u, e, 0)) { s = u; c.lane = e; break; } } }
    for (k = 0; k < 5 && s < 0; k++) { u = (P.s + far0() + Math.random() * 80) % L; e = Math.random() * 2 | 0; if (!spot(c, u, e, 1)) continue;
      for (q = 0, d = 1e9; q < SG.lines.length; q++) if (SG.lines[q].dir > 0) d = Math.min(d, ((SG.lines[q].s - u) % L + L) % L); if (d < 45 || d > L - 30) continue; s = u; c.lane = e; v = 1; }   // 정지선 바로 앞이나 교차로 안에는 놓지 않는다
    if (s < 0) return; T.sample(s, smp2); d = Math.hypot(smp2.x - P.x, smp2.z - P.z); if (d < 170) return;   // 코스로는 멀어도 실제로 가까우면(되돌아오는 길) 다음에
    put(c, s, v);
  }
  function far0() { return Math.min(320, (JRD.Q.drawDist || 320)) + 20; }   // 이보다 가까운 곳에는 새 차를 놓지 않는다
  function wrapShift(P, ds) { var L = JRD.track.length, i, c; for (i = 0; i < Tr.cars.length; i++) { c = Tr.cars[i]; if (c.on === false) continue; c.s = ((c.s + ds) % L + L) % L; c.line = null; if (c.lc) c.lc = null; var lat = c.lat; place(c); c.lat = lat; place(c, 1e-6); c.px = c.x; c.pz = c.z; c.py = c.y; c.pyaw = c.yaw; c.ppit = c.pit; } }
  // 스스로 하는 차로 변경: 깜빡이 → 2.5~3.5초에 걸쳐 옮김(옮기기 시작 전·초반에 옆이 차면 그만둔다)
  function startLC(c, sig) { c.lc = { from: c.lane, to: 1 - c.lane, p: 0, sig: sig, wait: 0, T: 2.5 + Math.random(), moving: false, lat: c.lat, lv: 0 }; }
  function laneStep(c, dt, cs, P, pAlong, L) {
    var q = c.lc, a = laneLat(c, c.w, q.from), b = laneLat(c, c.w, q.to), dir = b > a ? 1 : -1;
    if (!q.moving) { q.sig -= dt; if (q.sig <= 0) { if (c.v > 2.5 && clear(c, q.to, cs, P, pAlong, L)) { q.moving = true; q.off = c.lat - a; c.lane = q.to; } else if ((q.wait += dt) > 3) { c.lc = null; c.cool = 3; return; } } q.lat = c.lat; }
    else { var back = q.p < .45 && beside(c, c.lat + (q.back ? 0 : .5 * dir)); c.held = 0; if (back) q.back = true;
      var p0 = q.p; q.p += (q.back ? -1 : 1) * dt / q.T; if (q.p >= 1) { c.lc = null; c.lat = b; c.lv = 0; c.cool = 6; return; } if (q.p <= 0) { c.lane = q.from; c.lc = null; c.lat = a + q.off; c.lv = 0; c.cool = 4; return; }
      var s = q.p * q.p * (3 - 2 * q.p), lt = a + (b - a) * s + q.off * (1 - s); q.lv = (lt - q.lat) / dt; q.lat = lt; if (q.back) c.lane = q.p < .2 ? q.from : q.to; }
    c.blink = dir * c.dir;
  }
  var hornWas = false;
  function horn(P, cs, pAlong, L) { var on = !!JRD.input.horn; if (on && !hornWas) { var best = null, bd = 45, i, c, d; for (i = 0; i < cs.length; i++) { c = cs[i]; if (c.on === false || Math.abs(c.lat - P.lat) > 1.9) continue; d = ((c.s - P.s) % L + L * 1.5) % L - L / 2; if (d > 0 && d < bd) { bd = d; best = c; } }
      if (best && !(best.hz > 0)) { if (!best.lc && clear(best, 1 - best.lane, cs, P, pAlong, L) && best.v > 3) startLC(best, .6); else best.boost = 5; Tr.horned = (Tr.horned || 0) + 1; } } hornWas = on; }

  function put(c, s, v) { var L = JRD.track.length; c.s = (s + L) % L; if (JRD.track.oneway) c.lane %= 2; c.lc = null; c.hz = 0; c.kv = 0; c.boost = 0; c.lane0 = c.lane; c.dodge = 0; c.shy = c.touch = c.held = 0; c.give = undefined; c.pzip = 1e9; c.lchg = c.mg = false; c.pend = undefined; c.line = null; c.go = false; c.wait = 0; c.a = 0; place(c); c.vt = c.vg = cruise(c); c.v = v ? c.vt * .9 : 0; c.px = c.x; c.pz = c.z; c.py = c.y; c.pyaw = c.yaw; c.ppit = c.pit; }
  function scatter(P) { var n = Tr.cars.length, i, k, c, u; for (i = 0; i < n; i++) Tr.cars[i].s = P.s + JRD.track.length / 2; for (i = 0; i < n; i++) { c = Tr.cars[i]; u = P.s + 30 + 290 * (i + .3) / n; for (k = 0; k < 6 && !spot(c, u, c.lane, 1); k++) { c.lane = (c.lane + 1) % 3; if (k === 2) u += 14; } put(c, u, 1); } }   // 플레이어가 순간 이동했을 때
  var pT = {}, lastS = null, plT = 0;
  Tr.step = function (dt) {
    var T = JRD.track, L = T.length, P = JRD.car.state, cs = Tr.cars, n = cs.length, i, j, SG = JRD.signals, lines = SG ? SG.lines : null;
    if (RX === null) rxInit();
    var rxAlarm = RX.length > 0 && JRD.WRail.state().alarm;
    T.sample(P.s, pT); var pAlong = P.speed * (-Math.sin(P.yaw) * pT.tx - Math.cos(P.yaw) * pT.tz);   // 플레이어의 코스 방향 속도
    if (T.oneway && (plT -= dt) <= 0) { plT = .1; pPath(P); }
    if (T.baked) { if (lastS !== null && Math.abs(((P.s - lastS) % L + L * 1.5) % L - L / 2) > 60) { var E = JRD.SHUTO && JRD.SHUTO._endS; if (E && lastS > E - 80 && lastS < E + 130 && Math.abs(P.s - 14) < 8) wrapShift(P, P.s - lastS); else scatter(P); } lastS = P.s; }   // 코스 끝→처음: 주변 차도 같은 거리만큼 옮겨 화면이 그대로다
    if (T.oneway) horn(P, cs, pAlong, L);
    for (i = 0; i < n; i++) {
      var c = cs[i]; if (c.on === false) continue; c.px = c.x; c.pz = c.z; c.pyaw = c.yaw; c.py = c.y; c.ppit = c.pit;
      if (T.baked && (c.bt -= dt) <= 0) { c.bt = .6; bubble(c, P); }
      c.ct -= dt; if (c.ct <= 0) { c.ct = 0.1; c.vg = cruise(c); c.pzip = T.oneway ? meet(c, P) : 1e9; if (c.pzip > 1e8 && !c.held) c.give = undefined; } else c.dn -= c.v * dt;
      if (c.vg === undefined) c.vg = c.vt; var dv = c.vg - c.vt; c.vt += Math.max(-1.1 * dt, Math.min(.8 * dt, dv));   // 목표 속도도 서서히
      // 차로 바꾸기(v1.7): 바깥 차로인데 앞 60m 안에서 줄어들면 깜빡이를 켜고(mg) 1초 뒤 안쪽 차로에 틈이 나면 옮긴다. 틈이 없으면 줄어드는 곳 앞에서 기다린다
      var want = -1, mstop = false;
      if (c.lane === 1 && c.wide && c.dn < 60) { if (!c.mg) { c.mg = true; c.mgT = 0; } want = 0; } else if (c.mg) c.mg = false;
      if (c.pend !== undefined && c.pend !== c.lane && c.wide) want = c.pend; else c.pend = undefined;
      if (want >= 0) { c.mgT += dt; var ok = clear(c, want, cs, P, pAlong, L);
        if (ok && c.mgT > 1.1) { c.lane = want; c.mg = false; c.pend = undefined; c.lchg = true; want = -1; } else if (c.mg && !ok) mstop = true; }
      var tgt = want >= 0 ? laneLat(c, c.w, want) : c.latT;
      if (c.cool > 0) c.cool -= dt; if (c.boost > 0) c.boost -= dt;
      if (c.lchg && Math.abs(c.latT - c.lat) < .25) c.lchg = false;
      c.blink = (want >= 0 || c.lchg) && Math.abs(tgt - c.lat) > .1 ? ((tgt - c.lat) * c.dir > 0 ? 1 : -1) : 0;
      if (T.oneway) {
        var rel = ((P.s - c.s) % L + L * 1.5) % L - L / 2;
        c.tail = rel < -3 && rel > -10 && Math.abs(P.lat - c.lat) < 1.5 && pAlong > 3 ? (c.tail || 0) + dt : 0;
        c.slow = c.lead < 1e8 && c.lead < 35 && c.leadV < c.vt - 2.5 ? (c.slow || 0) + dt : 0;
        if (c.idle === undefined) c.idle = 8 + Math.random() * 25; c.idle -= dt;
        if (!c.lc && !(c.hz > 0) && !(c.cool > 0) && c.v > 3.5 && (c.slow > .4 || c.tail > 2.5 || c.idle < 0)) { if (clear(c, 1 - c.lane, cs, P, pAlong, L)) { startLC(c, 1.1); c.idle = 20 + Math.random() * 30; } else if (c.idle < 0) c.idle = 4; }
        if (c.lc) laneStep(c, dt, cs, P, pAlong, L);
      }
      // 앞차(같은 방향·같은 차로) 찾기 — 코스 거리로
      var gap = 1e9, vl = 0, ds, o, zp, side = false;
      for (j = 0; j < n; j++) { if (j === i) continue; zp = false; o = cs[j]; if (o.on === false || o.dir !== c.dir) continue;
        var soft = 0;
        if (Math.abs(o.lat - c.lat) > 1.7 && Math.abs(o.latT - c.latT) > 1.7 || T.oneway && o.lane !== c.lane && Math.abs(o.lat - c.lat) > 1.3 && Math.abs(T.laneAt(c.w, o.lane) - T.laneAt(c.w, c.lane)) > 1.7) {
          // 합류 양보(지퍼): 끼어들려는 차(mg)와 그 옆 차로 차 — 앞선 쪽이 먼저 가고 뒤쪽이 줄어드는 곳까지 남은 거리 동안 천천히 간격을 벌린다
          zp = c.zip < 1e8 && o.lane > 0 && o.lane !== c.lane;
          if (!zp && !(c.mg && o.lane === 0 || o.mg && c.lane === 0)) continue;
          soft = zp ? .5 * Math.max(0, c.zip - 10) : 0.45 * Math.max(0, Math.min(c.dn, o.dn) - 12) - (o.mg ? 3 : 0);
        }
        ds = ((o.s - c.s) * c.dir % L + L) % L; if (ds > 90) continue; ds -= c.half + o.half; ds += soft; if (ds < gap) { gap = ds; vl = o.v; side = zp && c.zip > 8 && !!soft; } }
      var pr = ((P.s - c.s) % L + L * 1.5) % L - L / 2; if (c.pzip < 1e8 || c.held === 1) {   // 플레이어와 한 차로로 모인다: 합류점에 누가 먼저 닿나를 미리 정하고 지킨다(비기면 이 차가 양보)
        var tz = c.pzip < 1e8 ? c.pzip / Math.max(c.v, 2) : 0;
        if (c.give === undefined || pAlong < .5) c.give = pr + Math.max(-20, Math.min(20, (pAlong - c.v) * tz)) > 1; else if (pr > 5) c.give = true; else if (pr < -10) c.give = false;
        if (c.held === 1 && pr > -2.5) c.give = true; }
      xLead(c);   // 교차로를 건너는 가로 차
      if (Tr._xg < gap) { gap = Tr._xg; vl = 0; }
      ds = ((P.s - c.s) * c.dir % L + L) % L; c.dodge = 0;
      if (ds < 40 && pAlong * c.dir < 1 && Math.abs(P.lat - c.latT) < 2.5) c.dodge = Math.min(.9, 2.5 - Math.abs(P.lat - c.latT)) * (T.oneway && P.lat > c.latT ? -1 : 1);   // 플레이어가 마주 오거나 서서 차로를 막으면 길가 쪽으로 비켜 감
      if (c.shy > 0) { c.shy -= dt; if (!c.dodge) c.dodge = c.shyD * .45; }   // 스친 뒤 2.5초: 반대쪽으로 조금 비켜 가고
      if (Math.abs(P.lat - c.lat) < 1.75 && ds < 90) { ds -= c.half + 2.0; if (ds < gap) { gap = ds; vl = Math.max(0, pAlong * c.dir); } }
      else if (c.give && ds < 60) { ds += .5 * Math.max(0, c.pzip - 10) - c.half - 2; if (c.pzip < 1e8 && ds < gap) { gap = ds; vl = Math.max(0, pAlong); side = true; } }   // 차로가 모이는 곳: 먼저 가는 플레이어에게 자리를 낸다
      c.lead = gap; c.leadV = vl;
      var a = idm(c.v, c.vt + (c.boost > 0 ? 4 : 0), gap, vl), nb = Math.max(0, c.v - vl); if (gap > .8) a = Math.max(a, -1.6 - .75 * nb * nb / Math.max(gap - 1, .3)); else if (side) a = Math.max(a, -2.4);   // 끼어든 앞차가 비슷한 속도면 급히 밟지 않고 간격만 벌린다(꼭 필요한 감속의 1.5배까지)
      if (c.give && pr > -9 && pr < 9.5 && pAlong > .5) { var kp = c.v - Math.max(1.2, pAlong - (c.pzip < 25 ? 3 : 1.8)); if (kp > 0) a = Math.min(a, c.pzip < 14 ? -Math.min(3, .8 + kp) : -Math.min(1.5, .5 + kp * .5)); else a = Math.min(a, .25); }   // 나란하면 살짝 느리게 가서 한 대 길이만큼 물러선다
      if (c.held === 2 && c.heldD > -1) a = Math.min(a, -1.2);
      if (c.shy > .5) { ds = ((P.s - c.s) * c.dir % L + L * 1.5) % L - L / 2; if (ds > -1.5 && ds < 9) a = Math.min(a, -1.6); }   // 플레이어가 옆이나 앞이면 먼저 보낸다
      // 정지선: 도심 신호(적·황이면 정지선 2m 앞에 섬, 황인데 못 서면 지나감) / 시골 止まれ(1초 섰다 출발)
      if (lines || RX.length) { var best = null, bd = 80, l, rxA = false;
        for (j = 0; j < (lines ? lines.length : 0) + RX.length; j++) { l = j < (lines ? lines.length : 0) ? lines[j] : RX[j - (lines ? lines.length : 0)]; if (l.dir !== c.dir) continue; ds = ((l.s - c.s) * c.dir % L + L) % L - c.half; if (ds > -.5 && ds < bd) { bd = ds; best = l; } }
        if (best !== c.line) { c.line = best; c.go = false; c.stopT = 0; }
        if (best && best.ix === -2 && rxAlarm && bd > .3) { c.go = false; rxA = true; }   // 건널목 경보 중: 일시정지 뒤라도 선 앞이면 다시 선다
        if (best && !c.go) { var stop = false;
          if (rxA) { stop = true; var ar = idm(c.v, c.vt, bd, 0); if (bd < S0 + .7 && c.v < 1.5) ar = halt(c.v, bd); if (ar < -4.5) ar = -4.5; if (ar < a) a = ar; }   // 경보: 열릴 때까지(조금 세게 서도 됨)
          else if (best.ix >= 0) { var st = SG.main(best.ix); if (st !== 'g') { stop = true; if (c.v * c.v / (2 * Math.max(.3, bd - .3)) > (st === 'y' ? 2.5 : 4.5)) { c.go = true; stop = false; } } }   // 무리하게 서야 하면 지나감
          else { stop = true; if (c.v < .3 && bd < 4) { c.stopT += dt; if (c.stopT > 1.0) { c.go = true; stop = false; } } }
          if (stop) { var as = idm(c.v, c.vt, bd, 0); if (bd < S0 + .7 && c.v < 1.5) as = halt(c.v, bd); if (as < -2.5) as = -2.5; if (as < a) a = as; } } }   // 마지막 0.7m 는 기어가지 않고 딱 선다
      if (mstop) { var am = idm(c.v, c.vt, c.dn - c.half - 1, 0); if (am < -3) am = -3; if (am < a) a = am; }   // 합류 틈이 없으면 줄어드는 곳 앞에 선다
      if (a < -7) a = -7;
      if (c.hz > 0) { c.hz -= dt; c.lc = null; a = Math.min(a, c.v > 0 ? -1.3 : 0); c.blink = 0; }   // 부딪힌 차: 비상등, 서서히 서서 6초 뒤 다시
      // 출발 반응: 서 있다가 출발할 때 0.5~0.9초 늦게(앞차 따라 순차 출발)
      if (c.v < .05 && a > 0) { c.wait += dt; if (c.wait < c.react) a = 0; } else if (c.v >= .05) c.wait = 0;
      a = ease(c, a, dt); c.v += a * dt; if (c.v < 0) { c.v = 0; c.a = 0; } if (gap < .3 && c.v > vl && !side) c.v = Math.max(vl, c.v - 9 * dt);
      c.braking = c.v < .1 || (c.braking ? a < -.25 : a < -.8);
      c.s = (c.s + c.dir * c.v * dt + L) % L; place(c, dt);
      if (c.kv) { c.lat += c.kv * dt; c.kv *= Math.exp(-4 * dt); if (Math.abs(c.kv) < .02) c.kv = 0; var lim = 3.2 - c.hw; if (c.lat > lim) c.lat = lim; else if (c.lat < -lim + .3) c.lat = -lim + .3; }
      c.spin -= c.v * dt / c.wr;
      push(c, P);
    }
    // 마지막 안전장치: 밀려서 차끼리 겹치면 조금씩(한 번에 3 cm 이하) 떼어 놓는다
    for (i = 0; i < n; i++) for (j = i + 1; j < n; j++) { var A = cs[i], B = cs[j]; if (A.on === false || B.on === false || Math.abs(A.lat - B.lat) > A.hw + B.hw) continue; var dd = ((B.s - A.s) % L + L * 1.5) % L - L / 2, ov = A.half + B.half + .15 - Math.abs(dd); if (ov <= 0) continue; var rear = dd > 0 ? A : B, front = dd > 0 ? B : A; rear.s = (rear.s - Math.min(.03, ov) + L) % L; if (rear.v > front.v) rear.v = front.v; }
    xStep(dt, P, L); oStep(dt, P); Tr.bt += dt;
  };
  // 철도 건널목(v1.7, world_rail.js): 양방향 정지선(레일 중심에서 5.4m)보다 조금 앞에 가상 정지선(ix=-2).
  // 경보가 없어도 일본 규칙대로 1초 일시정지 후 건너고(止まれ 와 같은 처리), 경보 중에는 열릴 때까지 선다.
  var RX = null;
  function rxInit() {
    RX = []; var W = JRD.WRail, x = W && W.crossing && !JRD.track.city ? W.crossing() : null; if (!x) return;
    var d = (x.stop || 5.4) - 1.5; RX.push({ s: x.s - d, dir: 1, ix: -2 }, { s: x.s + d, dir: -1, ix: -2 });
  }
  // 플레이어와 충돌: 앞뒤 원 2개씩으로 재서 질량에 맞게 둘 다 밀고, 다가가던 속도만 운동량으로 나눈다
  var MASS = { kei: 900, keitruck: 1000, hatch: 1100, sedan: 1400, taxi: 1500, van: 2000, truck: 3500 }, MP = 1400, rn = {};
  function push(c, P) {
    var fx = -Math.sin(c.yaw), fz = -Math.cos(c.yaw), px = P.x - c.x, pz = P.z - c.z;
    if (px * px + pz * pz > 49) return;
    // 두 차의 직사각형이 겹치면, 가장 얕게 겹친 축으로 떼어 낸다
    var sy = Math.sin(P.yaw), cy = Math.cos(P.yaw), best = 1e9, nx = 0, nz = 0, A = [-sy, -cy, fx, fz];
    for (var k = 0; k < 8; k += 2) { var ax = k < 4 ? A[k] : -A[k - 3], az = k < 4 ? A[k + 1] : A[k - 4], d = px * ax + pz * az;
      var o = 2.3 * Math.abs(-sy * ax - cy * az) + .85 * Math.abs(cy * ax - sy * az) + c.half * Math.abs(fx * ax + fz * az) + c.hw * Math.abs(-fz * ax + fx * az) - Math.abs(d);
      if (o <= 0) return; if (o < best) { best = o; nx = d < 0 ? -ax : ax; nz = d < 0 ? -az : az; } }
    var T = JRD.track, L = T.length, mc = MASS[c.g.userData.type] || 1300, share = mc / (MP + mc), back = best * (1 - share);
    JRD.car.shove(nx * best * share, nz * best * share);
    T.sample(c.s, rn); c.s = (c.s - (nx * rn.tx + nz * rn.tz) * back + L) % L; c.lat -= (nx * rn.nx + nz * rn.nz) * back; if (c.lc) { c.lane = Math.abs(c.lat - laneLat(c, c.w, c.lc.from)) < Math.abs(c.lat - laneLat(c, c.w, c.lc.to)) ? c.lc.from : c.lc.to; c.lc = null; }
    var vx = -sy * P.speed + cy * P.vl, vz = -cy * P.speed - sy * P.vl, ux = fx * c.v, uz = fz * c.v, vr = (vx - ux) * nx + (vz - uz) * nz;
    if (vr >= 0) return;
    var J = -1.15 * vr / (1 / MP + 1 / mc); vx += nx * J / MP; vz += nz * J / MP; ux -= nx * J / mc; uz -= nz * J / mc;
    P.speed = -sy * vx - cy * vz; P.vl = cy * vx - sy * vz; c.v = Math.max(0, ux * fx + uz * fz); c.a = 0; c.kv = ux * rn.nx + uz * rn.nz;
    if (vr < -.8) { if (!(c.hz > 0)) Tr.hits++; c.hz = 6; JRD.car.hit(Math.min(1, -vr / 10)); }
  }

  // ── 맞은편 차와 노면전차(구운 도시의 양방향 길) ──
  // 정해진 줄(T.opp: 점들·정지선)을 따라 달린다. 플레이어가 있는 구간과 다음 구간에만 두고, 안 보일 때 옮긴다.
  // 앞차·플레이어·가로 차는 "내 앞 직사각형 안에 있는가"로 본다(줄마다 좌표가 달라도 되게).
  function lg(a, z) { return a === z || !!a.length && a.indexOf(z) >= 0; }   // 줄이 구간 z 의 것인가
  var O = Tr.os = [], RT = [], oP = {}, oQ = {}, OON = 1;
  function oInit(scene, Q) {
    O.length = RT.length = 0; var T = JRD.track; if (!T.opp) return; var I = T.features.intersections;
    T.opp.forEach(function (o) { var p = o.pts, c = [0], i; for (i = 1; i < p.length; i++) c.push(c[i - 1] + Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]));
      var R = { p: p, c: c, L: c[c.length - 1], leg: o.leg, tram: o.kind === 'tram', v: (o.lim - 5) / 3.6, y: [], st: [] };
      // 우리 코스가 이 줄을 가로지르는 곳(모퉁이): d=줄 위 거리, s=코스 거리
      R.xc = []; I.forEach(function (q) { if (!q.corner && !R.tram) return; var a = {}, b = {}, s, j; for (s = q.s - 24; s < q.s + 40; s += 2) { T.sample((s + T.length) % T.length, a); T.sample((s + 2 + T.length) % T.length, b); var ux = b.x - a.x, uz = b.z - a.z;
        for (j = 1; j < p.length; j++) { var vx = p[j][0] - p[j - 1][0], vz = p[j][1] - p[j - 1][1], den = ux * vz - uz * vx; if (Math.abs(den) < 1e-6) continue; var wx = p[j - 1][0] - a.x, wz = p[j - 1][1] - a.z, k = (wx * vz - wz * vx) / den, m = (wx * uz - wz * ux) / den; if (k >= 0 && k < 1 && m >= 0 && m < 1) R.xc.push({ d: c[j - 1] + m * (c[j] - c[j - 1]), s: s + 2 * k }); } } });
      for (i = 0; i <= Math.ceil(R.L / 6); i++) { at(R, Math.min(R.L, i * 6), oP); R.y.push(T.groundY(oP.x, oP.z)); }
      o.stops.forEach(function (q) { var b = -1, bd = 1e9, j, d, m; for (j = 0; j < I.length; j++) { T.sample(I[j].s, smp2); d = Math.hypot(smp2.x - q[2], smp2.z - q[3]); if (d < bd) { bd = d; b = j; } }
        bd = 1e9; for (j = 0; j <= R.L; j++) { at(R, j, oP); m = Math.hypot(oP.x - q[0], oP.z - q[1]); if (m < bd) { bd = m; d = j; } } R.st.push({ d: d, ix: b, k: q[4] }); });
      R.st.sort(function (a, b) { return a.d - b.d; }); RT.push(R); });
    var n = Math.max(4, Math.round((Q.traffic || 0) * (Q.name === 'low' ? 1.3 : 2.4))), k; for (k = 0; k < n + 1; k++) {
      var tram = k === n, pk = pick(TY_CITY, k, 5), g = tram ? tramCar(Q) : JRD.makeCar({ type: pk.type, color: pk.color, detail: 0, lite: true, blob: Q.carDetail >= 1, near: nearD }), D = g.userData.dims; g.visible = false; g.matrixAutoUpdate = true; scene.add(g);
      O.push({ g: g, k: k, tram: tram, on: false, half: D.length / 2, hw: D.width / 2, hl: D.length * .3, d: 0, v: 0, a: 0, x: 0, z: 0, y: 0, px: 0, py: 0, pz: 0, yaw: 0, pyaw: 0, wait: 0, react: .5 + .15 * (k % 4), hold: 0, stuck: 0, ig: 0, go: null }); }
    OON = O.length; oP.first = true; Tr._oF = true;
  }
  function at(R, d, o) { var c = R.c, i = 0; while (i < c.length - 2 && c[i + 1] < d) i++; var f = (d - c[i]) / (c[i + 1] - c[i]), a = R.p[i], b = R.p[i + 1]; o.x = a[0] + (b[0] - a[0]) * f; o.z = a[1] + (b[1] - a[1]) * f; return o; }
  function oPlace(c) { var R = c.R, h = c.hl, u; at(R, c.d + h, oP); at(R, c.d - h, oQ); c.x = (oP.x + oQ.x) / 2; c.z = (oP.z + oQ.z) / 2; c.yaw = near(Math.atan2(-(oP.x - oQ.x), -(oP.z - oQ.z)), c.pyaw); u = Math.max(0, Math.min(R.y.length - 1.001, c.d / 6)); c.y = R.y[u | 0] + (R.y[(u | 0) + 1] - R.y[u | 0]) * (u - (u | 0)); }
  // c 앞에 물체(중심 x,z, 방향 yaw, 반길이 h, 반폭 w)가 있으면 범퍼 간격
  function oGap(c, x, z, yaw, h, w) { var fx = -Math.sin(c.yaw), fz = -Math.cos(c.yaw), dx = x - c.x, dz = z - c.z, f = dx * fx + dz * fz; if (f < 0 || f > 60) return 1e9; var l = Math.abs(dx * -fz + dz * fx), cs = Math.abs(Math.cos(yaw - c.yaw)), sn = Math.abs(Math.sin(yaw - c.yaw)); if (l > c.hw + w * cs + h * sn + .25) return 1e9; return f - c.half - (h * cs + w * sn); }
  function oFree(R, d, h, me) { for (var i = 0; i < O.length; i++) { var o = O[i]; if (o !== me && o.on && o.R === R && Math.abs(o.d - d) < o.half + h + 7) return false; } return true; }
  function oStep(dt, P) {
    if (!O.length) return; var T = JRD.track, SG = JRD.signals, I = T.features.intersections, zi = T.zoneIndexAt(P.s), z2 = T.zoneIndexAt(P.s + 260), i, j, c, o, first = Tr._oF; Tr._oF = false;
    for (i = 0; i < O.length; i++) { c = O[i]; c.px = c.x; c.py = c.y; c.pz = c.z; c.pyaw = c.yaw; if (i >= OON) continue;
      if (!c.on) { c.hold -= dt; if (c.hold > 0 && !first) continue; c.hold = .4;
        var C2 = RT.filter(function (r) { return r.tram === c.tram && (lg(r.leg, zi) || lg(r.leg, z2) || r.tram && (zi === 0 || zi === 4)); }); if (!C2.length) continue;
        for (j = 0; j < 6; j++) { var R = C2[Math.random() * C2.length | 0], d = first || !c.seen ? 20 + Math.random() * (R.L - 60) : c.half + 2; if (!oFree(R, d, c.half, c)) continue; c.R = R; c.d = d; oPlace(c); sy = c.y; if (!first && (seen(c.x, c.z) || Math.hypot(c.x - P.x, c.z - P.z) < 60) || Math.hypot(c.x - P.x, c.z - P.z) < 12) continue; var near_ = false; for (var q = 0; q < R.st.length; q++) if (d > R.st[q].d - 2 && d < R.st[q].d + 40) near_ = true; if (near_) continue;
          c.on = true; c.g.visible = true; c.v = R.v * .7; c.a = 0; c.go = null; c.stuck = c.ig = 0; c.seen = true; c.px = c.x; c.py = c.y; c.pz = c.z; c.pyaw = c.yaw; break; }
        continue; }
      var gap = 1e9, vl = 0, g, r = c.R, a, st = null;
      if (c.ig > 0) c.ig -= dt;
      else { for (j = 0; j < O.length; j++) { o = O[j]; if (o === c || !o.on) continue; g = oGap(c, o.x, o.z, o.yaw, o.half, o.hw); if (g < gap) { gap = g; vl = Math.max(0, o.v * Math.cos(o.yaw - c.yaw)); } }
        for (j = 0; j < Tr.cars.length; j++) { o = Tr.cars[j]; if (o.on === false) continue; g = oGap(c, o.x, o.z, o.yaw, o.half, o.hw); if (g < gap) { gap = g; vl = Math.max(0, o.v * Math.cos(o.yaw - c.yaw)); } }
        for (j = 0; j < X.length; j++) { o = X[j]; if (!o.on) continue; g = oGap(c, o.x, o.z, o.yaw, o.half, o.hw); if (g < gap) { gap = g; vl = 0; } } }
      g = oGap(c, P.x, P.z, P.yaw, 2.05, .88); if (g < gap) { gap = g; vl = Math.max(0, P.speed * Math.cos(P.yaw - c.yaw)); }
      var v0 = r.v; if (c.tram) { at(r, Math.min(r.L, c.d + 9), oP); at(r, Math.min(r.L, c.d + 22), oQ); var ang = Math.abs(near(Math.atan2(-(oQ.x - oP.x), -(oQ.z - oP.z)), c.yaw) - c.yaw); if (ang > .12) v0 = 4.2; }
      c.vt = (c.vt === undefined ? v0 : c.vt) + Math.max(-1.2 * dt, Math.min(.8 * dt, v0 - (c.vt === undefined ? v0 : c.vt))); a = idm(c.v, c.vt, gap, vl);
      for (j = 0; j < r.st.length; j++) { var bd = r.st[j].d - c.d - c.half; if (bd > -.5 && bd < 80) { st = r.st[j]; break; } }
      if (st && c.go !== st) { var ph = st.k === 'x' ? SG.cross(st.ix) : st.k === 'o' ? SG.opp(st.ix) : SG.main(st.ix);
        if (ph !== 'g') { if (c.v * c.v / (2 * Math.max(.3, bd - .3)) > (ph === 'y' ? 2.5 : 4.5)) c.go = st; else { var as = idm(c.v, c.vt, bd, 0); if (bd < S0 + .7 && c.v < 1.5) as = halt(c.v, bd); if (as < -2.5) as = -2.5; if (as < a) a = as; } } }
      for (j = 0; j < r.xc.length; j++) {   // 모퉁이를 도는 플레이어가 이 줄을 가로지르면 그 앞에서 기다린다(신호가 같은 초록이라도)
        var xd = r.xc[j].d - 5 - c.d - c.half; if (xd < -1 || xd > 70) continue;
        if (vl < 1.5 && gap < xd + 11 + 2 * c.half && c.v * c.v / (2 * Math.max(.3, xd - .3)) < 2.8) { var az = idm(c.v, c.vt, xd, 0); if (xd < S0 + .7 && c.v < 1.5) az = halt(c.v, xd); az = Math.max(az, -3); if (az < a) a = az; }   // 건너편이 막혀 있으면 우리 길을 막고 서지 않게 그 앞에서 기다린다
        var ps = ((r.xc[j].s - P.s) % T.length + T.length * 1.5) % T.length - T.length / 2; if (ps < -7 || ps > 55 || ps > 14 && P.speed < 1.5) continue;
        if (c.v * c.v / (2 * Math.max(.3, xd - .3)) > 2.8) continue; var ay = idm(c.v, c.vt, xd, 0); if (xd < S0 + .7 && c.v < 1.5) ay = halt(c.v, xd); if (ay < -3) ay = -3; if (ay < a) a = ay; }
      if (a < -7) a = -7; if (c.v < .05 && a > 0) { c.wait += dt; if (c.wait < c.react) a = 0; } else if (c.v >= .05) c.wait = 0;
      a = ease(c, a, dt); c.v += a * dt; if (c.v < 0) { c.v = 0; c.a = 0; } if (gap < .3 && c.v > vl) c.v = vl;
      if (c.v < .1 && gap < 4 && vl < .1) { c.stuck += dt; if (c.stuck > 25 && Math.hypot(c.x - P.x, c.z - P.z) > 9) { c.ig = 4; c.stuck = 0; } } else c.stuck = 0;   // 서로 마주 막히면 한쪽이 먼저 빠진다
      c.d += c.v * dt; if (c.d > r.L - c.hl - 1) c.d = r.L - c.hl - 1; oPlace(c); push(c, P);
      var far = Math.hypot(c.x - P.x, c.z - P.z), end = c.d > r.L - c.half - 3; if (end) c.v = Math.min(c.v, 3); sy = c.y;
      if ((end || !lg(r.leg, zi) && !lg(r.leg, z2) && !r.tram || r.tram && zi !== 0 && zi !== 4 && z2 !== 0) && far > 45 && !seen(c.x, c.z)) { c.on = false; c.g.visible = false; c.hold = .3 + Math.random() * 2; }
      else if (end && far > 150) { c.on = false; c.g.visible = false; c.hold = .5; }
    }
  }
  // 노면전차 한 량(13m, 지어낸 초록 띠 도색): 메쉬 2개(몸·불빛)
  function tramCar(Q) {
    var B = new JRD.Builder(), E = new JRD.Builder(), g = new THREE.Group(), L = 13, W = 2.3, i, s, gl = 0x26313a, ni = JRD.CITY && JRD.CITY.night; function b(w, h, d, c, x, y, z) { B.box(w, h, d, c, x, y, z, 0); }
    b(W, 1.05, L, 0xe9e6da, 0, .95, 0); b(W + .02, .42, L + .02, 0x2f7d4a, 0, .74, 0); b(W - .1, 1.1, L - .1, gl, 0, 1.98, 0); b(W, .5, L, 0xe9e6da, 0, 2.72, 0); b(W - .3, .16, L - .5, 0x9aa0a2, 0, 3.04, 0); b(W - .5, .5, L - 2, 0x33363a, 0, .28, 0);
    for (i = 0; i <= 9; i++) for (s = -1; s <= 1; s += 2) b(.07, 1.14, i % 9 ? .16 : .3, 0xe9e6da, s * (W / 2 - .03), 1.98, -L / 2 + .15 + i * (L - .3) / 9);
    for (s = -1; s <= 1; s += 2) { b(.12, 1.14, .1, 0xe9e6da, -W / 2 + .06, 1.98, s * (L / 2 - .05)); b(.12, 1.14, .1, 0xe9e6da, W / 2 - .06, 1.98, s * (L / 2 - .05)); b(1.2, .34, .06, 0x1b1d1f, 0, 2.72, s * (L / 2 + .01)); b(.9, .55, 1.6, 0xb9bdbd, 0, 3.35, s * 2.6); }
    b(.05, 1.3, .05, 0x55595c, 0, 3.9, .4); b(1.1, .05, .08, 0x55595c, 0, 4.95, .4); b(.05, 1.25, .05, 0x55595c, 0, 4.45, .4);
    function e(w, h, d, c, x, y, z) { E.box(w, h, d, c, x, y, z, 0); }
    e(.7, .22, .04, 0xffb45a, 0, 2.72, -L / 2 - .03); for (s = -1; s <= 1; s += 2) { e(.2, .16, .04, ni ? 0xfff2cc : 0xd8d8cc, s * .8, .98, -L / 2 - .02); e(.18, .14, .04, ni ? 0xe03020 : 0x7a1a14, s * .85, .98, L / 2 + .02); if (ni) for (i = 0; i < 9; i++) e(.03, .92, (L - .3) / 9 - .22, 0xd9c493, s * (W / 2 - .03), 1.98, -L / 2 + .15 + (i + .5) * (L - .3) / 9); }
    var m = new THREE.Mesh(B.build(), JRD.mat.vc); g.add(m); g.add(new THREE.Mesh(E.build(), JRD.mat.glow)); g.userData.dims = { length: L, width: W }; return g;
  }
  // ── 교차로 가로 방향 차(v1.7, 도심) ──
  // 플레이어에게 가장 가까운 교차로(코스 거리 170m 안) 하나에만 K대(저 1·중 2·고 3)를 돌린다. 한 덩어리 모델(드로콜 1~2/대).
  // 가로 길(폭 10m, 큰길 끝에서 43m)을 좌측통행으로 지나간다: 양쪽에서 오는 차(sd=+1: 왼쪽(+lat)에서 와서 -n 방향, 차로 d=+2.25).
  // 가로 신호(JRD.signals.cross) 적·황이면 가로 정지선 앞에 서고, 앞(같은 차로)에 플레이어·차가 있으면 IDM 으로 서거나 따라간다.
  // 길 끝에 닿으면 서 있다가 화면 밖일 때 반대편 끝에서 다시 나온다(화면 안에서 생기거나 사라지지 않게).
  var X = Tr.xs = [], xf = { i: -1, x: 0, z: 0, y: 0, tx: 1, tz: 0, nx: 0, nz: 1, hw: 7, RS: 47, U: 94, SL: 0 }, XK = 0, XON = 0;
  var frus = null, pm = null, xv = 7.2;
  function xInit(scene, Q) {
    X.length = 0; xf.i = -1; var I = JRD.track.city && JRD.track.features ? JRD.track.features.intersections || [] : [];
    XK = I.length ? (Q.carDetail >= 2 ? 3 : Q.carDetail >= 1 ? 2 : 1) : 0; XON = XK;
    if (!frus) { frus = new THREE.Frustum(); pm = new THREE.Matrix4(); }
    for (var k = 0; k < XK; k++) {
      var pk = pick(TY_X, k, 3), g = JRD.makeCar({ type: pk.type, color: pk.color, detail: 0, lite: true, blob: Q.carDetail >= 1, near: nearD }), D = g.userData.dims;
      g.visible = false; g.matrixAutoUpdate = true; scene.add(g);
      X.push({ g: g, k: k, on: false, sd: k & 1 ? -1 : 1, u: 0, v: 0, half: D.length / 2, hw: D.width / 2, hl: D.length * 0.3, x: 0, z: 0, y: 0, px: 0, pz: 0, yaw: 0, pyaw: 0, go: false, wait: 0, react: .6 + .45 * k, hold: 0, vx: xv * (1.04 - .09 * k) });
    }
  }
  function xFrame(i) {
    var q = JRD.track.features.intersections[i], o = smp2; JRD.track.sample(q.s, o);
    xf.i = i; xf.s = q.s; xf.x = o.x; xf.z = o.z; xf.y = o.y; xf.tx = o.tx; xf.tz = o.tz; xf.nx = o.nx; xf.nz = o.nz; xf.hw = o.width / 2;
    var e = q.ext, bk = !!JRD.track.baked; xf.one = bk ? q.one || 0 : 2; xf.hl = e ? e[0] : xf.hw; xf.hr = e ? e[1] : xf.hw; xf.RS = xf.hw + 40; xf.L = xf.hl + 40; xf.R = xf.hr + 40; xf.U = xf.L + xf.R; xf.SL = 40 - (3 + 1.2 + JRD.DIM.line.crossW + 2) - 1.0;   // u: 출발 끝에서 잰 거리, SL = 정지선 1m 앞(u)
    xf.cw = q.crossWidth / 2;
  }
  function xD(c) { return xf.one === 2 ? c.sd * (xf.cw - .5) / 2 : (c.k % 3 - 1) * Math.min(3.1, xf.cw * .6); }   // 가로 길의 차로 자리(일방통행이면 세 줄로 나눠 달린다)
  function xPos(c) { var lat = c.sd > 0 ? xf.L - c.u : c.u - xf.R, d = xD(c); c.x = xf.x + xf.nx * lat + xf.tx * d; c.z = xf.z + xf.nz * lat + xf.tz * d; c.y = JRD.track.baked ? JRD.track.groundY(c.x, c.z) : xf.y; sy = c.y;
    c.yaw = Math.atan2(c.sd * xf.nx, c.sd * xf.nz); }
  var sy = 0;   // seen 이 쓰는 높이(부르기 직전의 차 높이)
  function seen(x, z) {   // 카메라 화면 안이고 90m 안이면 true
    var M = JRD.main && JRD.main.get && JRD.main.get(), cam = M && M.camera; if (!cam) return false;
    var dx = x - cam.position.x, dz = z - cam.position.z; if (dx * dx + dz * dz > 8100) return false;
    pm.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse); frus.setFromProjectionMatrix(pm);
    var sp = seen.p || (seen.p = new THREE.Vector3()); sp.set(x, sy + 1, z); return frus.containsPoint(sp);
  }
  // 물체(중심 ox,oz, 방향 yaw, 반길이 h, 반폭 w)가 가로 차 c 의 차로 앞에 있으면 범퍼 간격, 아니면 1e9
  function xGap(c, ox, oz, oyaw, h, w) {
    var rx = ox - xf.x, rz = oz - xf.z, ol = rx * xf.nx + rz * xf.nz, od = rx * xf.tx + rz * xf.tz, fx = -Math.sin(oyaw), fz = -Math.cos(oyaw);
    var ft = Math.abs(fx * xf.tx + fz * xf.tz), fn = Math.abs(fx * xf.nx + fz * xf.nz), eD = h * ft + w * fn, eL = h * fn + w * ft, dl = xD(c);
    if (Math.abs(od - dl) > eD + c.hw + .4) return 1e9;
    var ah = (c.sd > 0 ? xf.L - ol : ol + xf.R) - c.u; if (ah < -eL - c.half || ah > 45) return 1e9;
    return ah - c.half - eL;
  }
  function xStep(dt, P, L) {
    if (!XK) return; var T1 = JRD.track, I = T1.features.intersections, SG = JRD.signals, i, k, best = -1, bd = 170, c, o;
    for (i = 0; i < I.length; i++) { if (I[i].corner || T1.baked && !I[i].one) continue; var d = Math.abs(((P.s - I[i].s) % L + L * 1.5) % L - L / 2); if (d < bd) { bd = d; best = i; } }
    if (best !== xf.i) {   // 교차로가 바뀜: 모두 숨기고 새 교차로에 흩어 놓는다(정지선 앞 줄 또는 먼 쪽 길)
      for (k = 0; k < X.length; k++) { X[k].on = false; X[k].g.visible = false; }
      if (best < 0) { xf.i = -1; return; }
      xFrame(best); var red = SG && SG.cross(best) !== 'g', nq = [0, 0];
      for (k = 0; k < X.length; k++) { c = X[k]; if (k >= XON) continue; c.sd = xf.one === 2 ? (k & 1 ? -1 : 1) : xf.one; var qi = c.sd > 0 ? 0 : 1;
        c.u = red ? Math.max(0, xf.SL - c.half - nq[qi] * 7.5) : Math.min(xf.U - 12, 6 + k * 23); nq[qi]++;
        c.v = red ? 0 : xv; c.go = false; c.on = true; c.g.visible = true; c.wait = 0; xPos(c); c.px = c.x; c.pz = c.z; c.pyaw = c.yaw; }
    }
    if (xf.i < 0) return;
    var st = SG ? SG.cross(xf.i) : 'g';
    for (k = 0; k < X.length; k++) {
      c = X[k]; c.px = c.x; c.pz = c.z; c.pyaw = c.yaw;
      if (!c.on) {   // 대기: 화면 밖이고 출발 끝이 비어 있으면 나온다
        if (k >= XON) continue; c.hold -= dt; if (c.hold > 0) continue; c.hold = .5;
        if (xf.one !== 2) c.sd = xf.one; var sd = c.sd, lat = sd > 0 ? xf.L : -xf.R, d0 = xD(c), sx = xf.x + xf.nx * lat + xf.tx * d0, sz = xf.z + xf.nz * lat + xf.tz * d0, free = true;
        for (i = 0; i < X.length; i++) { o = X[i]; if (o !== c && o.on && o.sd === sd && o.u < 14) free = false; }
        sy = xf.y; if (free && !seen(sx, sz)) { c.u = 0; c.v = xv; c.go = false; c.wait = 0; c.on = true; c.g.visible = true; xPos(c); c.px = c.x; c.pz = c.z; c.pyaw = c.yaw; }
        continue;
      }
      var gap = xf.U - c.u - c.half, vl = 0, g;   // 길 끝(나갈 곳)에서 선다
      for (i = 0; i < X.length; i++) { o = X[i]; if (o !== c && o.on && o.sd === c.sd && o.u > c.u) { g = o.u - c.u - c.half - o.half; if (g < gap) { gap = g; vl = o.v; } } }
      c.jam = c.v < .1 && c.u + c.half > xf.SL + .5 && c.u + c.half < xf.U - 4 ? (c.jam || 0) + dt : c.jam > 5 && c.v < 3 && c.u + c.half < xf.U - 4 ? c.jam : 0; var jm = c.jam > 5;   // 교차로 안에서 서로 양보하다 5초 넘게 서면 가로 차가 먼저 빠져나간다(길이 영영 막히지 않게)
      g = xGap(c, P.x, P.z, P.yaw, jm ? 1.6 : 2.05, .88); if (g < gap) { gap = g; vl = 0; }
      // 우리가 초록불로 다가오면 늦게 남은 가로 차가 우리 차로 앞에서 기다린다(부드럽게 설 수 있을 때만)
      if (st !== 'g' && P.speed > 3) { g = (xf.x - P.x) * xf.tx + (xf.z - P.z) * xf.tz + xD(c); if (g > 2 && g < P.speed * 3.2 + 4) { g = (c.sd > 0 ? xf.L - P.lat : P.lat + xf.R) - c.u - c.half - 1.3; if (g > .3 && c.v * c.v / (2 * g) < 3 && g < gap) { gap = g; vl = 0; } } }
      for (i = 0; i < Tr.cars.length; i++) { o = Tr.cars[i]; if (o.on === false) continue; var ex = o.x - xf.x, ez = o.z - xf.z; if (jm || ex * ex + ez * ez > 900) continue;
        g = xGap(c, o.x, o.z, o.yaw, o.half, o.hw); if (g < gap) { gap = g; vl = 0; } }
      for (i = 0; i < O.length; i++) { o = O[i]; if (!o.on || jm && o.v < .2) continue; var e2 = o.x - xf.x, e3 = o.z - xf.z; if (e2 * e2 + e3 * e3 > 1600) continue; g = xGap(c, o.x, o.z, o.yaw, o.half, o.hw); if (g < gap) { gap = g; vl = 0; } }
      var a = idm(c.v, c.vx, gap, vl), bs = xf.SL - c.u - c.half;
      if (bs > -.5 && !c.go && st !== 'g') { if (c.v * c.v / (2 * Math.max(.3, bs - .3)) > (st === 'y' ? 2.5 : 4.5)) c.go = true;
        else { var as = idm(c.v, c.vx, bs, 0); if (bs < S0 + .7 && c.v < 1.5) as = halt(c.v, bs); if (as < -2.5) as = -2.5; if (as < a) a = as; } }
      if (bs < -.5) c.go = false;
      if (a < -7) a = -7;
      if (c.v < .05 && a > 0) { c.wait += dt; if (c.wait < c.react) a = 0; } else if (c.v >= .05) c.wait = 0;
      a = ease(c, a, dt); c.v += a * dt; if (c.v < 0) { c.v = 0; c.a = 0; } if (gap < .3 && c.v > vl) c.v = vl;
      if (c.jam > 8 && P.speed < .3 && (c.back || 0) < 2.6 && xGap(c, P.x, P.z, P.yaw, 2.05, .88) < .8) { c.back = (c.back || 0) + .7 * dt; c.v = 0; c.u -= .7 * dt; } else if (c.v > 2) c.back = 0;   // 코를 맞대고 막히면 가로 차가 조금 물러난다
      c.u += c.v * dt; xPos(c); c.inX = c.u + c.half > xf.SL + 1; push(c, P);
      if (c.u + c.half >= xf.U - 1.5 && c.v < .2 && !seen(c.x, c.z)) { c.on = false; c.g.visible = false; c.sd = -c.sd; c.hold = .3 + .4 * k; }   // 끝: 화면 밖이면 반대편에서 다시
    }
  }
  // 큰길 차 c 앞(같은 차로 폭)에서 교차로를 건너는 가로 차가 있으면 범퍼 간격을 Tr._xg 에(없으면 1e9)
  function xLead(c) {
    Tr._xg = 1e9; if (xf.i < 0) return; var L = JRD.track.length, k, o;
    for (k = 0; k < X.length; k++) { o = X[k]; if (!o.on) continue; var rx = o.x - xf.x, rz = o.z - xf.z, ol = rx * xf.nx + rz * xf.nz;
      if (ol > xf.hl + 4 || ol < -xf.hr - 4) continue; if (Math.abs(ol - c.lat) > o.half + c.hw + .4) continue;
      var ds = ((xf.s + rx * xf.tx + rz * xf.tz - c.s) * c.dir % L + L) % L; if (ds > 60) continue; ds -= c.half + o.hw; if (ds < Tr._xg) Tr._xg = ds; }
  }
  Tr.render = function (alpha) {
    var on = (Tr.bt * 1.5) % 1 < .5, i, c, g;   // 깜빡이 1.5Hz(켜짐 절반)
    for (i = 0; i < Tr.cars.length; i++) {
      c = Tr.cars[i]; g = c.g; if (c.on === false) continue;
      g.position.set(c.px + (c.x - c.px) * alpha, c.py + (c.y - c.py) * alpha + (JRD.SHUTO ? g.userData.lift || 0 : 0.06), c.pz + (c.z - c.pz) * alpha);
      g.rotation.y = c.pyaw + (c.yaw - c.pyaw) * alpha; g.rotation.x = c.ppit + (c.pit - c.ppit) * alpha;
      level(g, 0); g.userData.spin = c.spin;
      if (c.bm && c.lastB !== c.braking) { c.lastB = c.braking; c.bm.color.setHex(c.braking ? 0xff2a1a : c.bo); }
      var b = on ? c.hz > 0 ? 3 : c.blink : 0; if (b !== c.bl) { c.bl = b; var BM = g.userData.blinkMesh; if (BM.L) BM.L.visible = b > 0; if (BM.R) BM.R.visible = b < 0 || b === 3; }
    }
    for (i = 0; i < O.length; i++) { c = O[i]; if (!c.on) continue; g = c.g; g.position.set(c.px + (c.x - c.px) * alpha, c.py + (c.y - c.py) * alpha + (c.tram ? 0 : .06), c.pz + (c.z - c.pz) * alpha); g.rotation.y = c.pyaw + (c.yaw - c.pyaw) * alpha; roll(c, g); }
    for (i = 0; i < X.length; i++) { c = X[i]; if (!c.on) continue; g = c.g;
      g.position.set(c.px + (c.x - c.px) * alpha, c.y + 0.06, c.pz + (c.z - c.pz) * alpha); g.rotation.y = c.yaw; roll(c, g); }
  };
  function roll(c, g) { var p = g.position, m = c.qx === undefined ? 0 : Math.hypot(p.x - c.qx, p.z - c.qz); c.qx = p.x; c.qz = p.z; level(g, m < 3 ? m : 0); }
})();
