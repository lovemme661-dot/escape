// car.js — 플레이어 차 물리(고정 스텝) + 렌더 보간. 앞 = -Z, yaw 양(+) = 좌회전. 몸체 속도는 (speed=전진, vl=오른쪽).
(function () {
  var C = JRD.car = {};
  var S = C.state = { x: 0, z: 0, y: 0, yaw: 0, speed: 0, steer: 0, s: 0, lat: 0, gear: 'N', vl: 0, r: 0, limit: 40, zone: 'paddy', thA: 0, brA: 0,
    width: 6, steerE: 0, offroad: false, barrier: false, stuck: false, contacts: 0, lapS: 0, lapTime: 0, laps: 0, lastLap: 0, braking: false, reversing: false, slope: 0 };
  var R = C.R = { x: 0, y: 0, z: 0, yaw: 0, pitch: 0, roll: 0, steer: 0 };   // 보간된 렌더 상태(카메라가 읽는다)
  var P = C.P = { L: 2.53, acc: 4.0, shove: 1.6, vmax: 30.5, vmaxOff: 14, brake: 10.5, racc: 2.6, vrev: 6, coast: 0.45, drag: 0.0018, aYaw: 9.5, aGrip: 10.5,
    minDeg: 4.5, maxDeg: 34, vHalf: 7.1, rise: 4.6, ret: 14, halfW: 0.85,
    softT: 0.3, softG0: 0.25, softV0: 4, softV1: 16 };   // 탭 완화: softT 초 동안 이득 softG0(고속)→1, softV0 m/s 이하는 완화 없음
  var pv = { x: 0, y: 0, z: 0, yaw: 0, pitch: 0, roll: 0, steer: 0, spin: 0 }, hold = 0, hDir = 0;
  var sp = { pitch: 0, pv: 0, roll: 0, rv: 0, spin: 0, base: 0 };
  var smp = {}, smp2 = {}, smp3 = {}, group = null, body = null, wheels = null, lights = null, lampState = {}, lampOrig = {}, standT = 0, brT = 0, offT = 0, stuckT = 0, coolT = 0, tm = 0;

  C.attach = function (scene, Q) {
    if (!JRD.track.baked) JRD.CARP.plain(scene); JRD.CARP.update(1);
    var opts = { type: 'kei', color: 0xe8dcc0, detail: Q ? Q.carDetail : 1 }; if (C.opts) { opts.type = C.opts.type; opts.color = C.opts.color; }   // 고른 차(game.js)
    group = JRD.makeCar(opts); group.userData.isPlayer = true;
    var u = group.userData; body = u.body; wheels = u.wheels; lights = u.lights || {};
    sp.base = body ? body.position.y : 0;
    if (Q && Q.shadows) group.traverse(function (o) { if (o.isMesh) o.castShadow = true; });
    scene.add(group); C.group = group;
    for (var k in lights) if (lights[k] && lights[k].color) { lampOrig[k] = lights[k].color.getHex(); if (k === 'brake' && JRD.track.baked && JRD.CITY.night) { lampOrig[k] = 0xc4261c; lights[k].color.setHex(0xc4261c); } }   /* 밤: 미등이 켜져 있다 */
    C.reset('start'); return group;
  };
  function lamp(k, on, hex) {
    var m = lights && lights[k]; if (!m || lampState[k] === on) return; lampState[k] = on;
    var tgt = on ? hex : (lampOrig[k] !== undefined ? lampOrig[k] : 0x333333);
    if (m.color) m.color.setHex(tgt);
  }
  function wrapPi(a) { a = (a + Math.PI) % (Math.PI * 2); if (a < 0) a += Math.PI * 2; return a - Math.PI; }
  function startS() { var f = JRD.track.features; return (f && f.startS !== undefined) ? f.startS : 0; }

  C.laneLat = function (w) { if (JRD.track.oneway) return JRD.track.laneAt(w, 1); var m = JRD.track.medOf ? JRD.track.medOf(w) / 2 : 0; return w >= 12 ? m + (w / 2 - m - .5) / 4 : w >= 6 ? (w / 2 - .5) / 2 : w / 4; };   // 왼쪽 차로 중앙(편도 2차로면 중앙선 쪽 차로)
  // 도로 위 왼쪽 차로 중앙에 놓기. mode 'road' = 현재 s, 'start' = 출발선
  C.place = function (s, lat, speed) {
    var T = JRD.track, L = T.length; s = ((s % L) + L) % L; T.sample(s, smp);
    var l = (lat === undefined) ? C.laneLat(smp.width) : lat;
    S.x = smp.x + smp.nx * l; S.z = smp.z + smp.nz * l; S.yaw = Math.atan2(-smp.tx, -smp.tz);
    S.y = smp.y; S.s = s; S.lat = l; S.speed = speed || 0; S.vl = 0; S.r = 0; S.steer = 0; S.steerE = 0; hold = 0; hDir = 0; S.stuck = false; S.barrier = false; S.offroad = false;
    S.thA = S.brA = 0; S.scrape = 0; push = 0; wasHit = false; touchT = 0; if (JRD.feel) JRD.feel.reset();
    offT = 0; stuckT = 0; standT = 0; sp.pitch = sp.pv = sp.roll = sp.rv = 0; S.slope = 0;
    pv.x = S.x; pv.y = S.y; pv.z = S.z; pv.yaw = S.yaw; pv.pitch = pv.roll = 0; pv.steer = 0;
    JRD.input.fire('teleport');
  };
  C.reset = function (mode) {
    if (mode === 'start') { C.place(startS()); S.lapS = 0; S.lapTime = 0; }
    else C.place(S.s);
    lastS = S.s; C.render(1);
  };
  var lastS = 0, push = 0, wasHit = false, touchT = 0;
  C.teleport = function (s, lat, speed) {
    C.place(s, lat, speed); var L = JRD.track.length; S.lapS = (((S.s - startS()) % L) + L) % L; S.lapTime = 0; lastS = S.s; C.render(1);
  };
  // 교통 차와 부딪힘: 법선(nx,nz)은 플레이어 쪽으로 향함, depth 겹침, 속도 손실
  C.shove = function (dx, dz) { S.x += dx; S.z += dz; touch(); };
  C.hit = function (k) { JRD.input.fire('hit', k); };
  C.bump = function (nx, nz, depth, loss) {
    S.x += nx * depth; S.z += nz * depth; S.speed *= (1 - (loss || 0.3)); S.vl *= 0.5; touch();
  };
  JRD.input.on('reset', function () { if (group) C.reset('road'); });
  JRD.input.on('restart', function () { if (group) C.reset('start'); });

  function spring(o, key, vkey, target, w, z, dt) {   // 2차 감쇠 스프링(작은 롤/피치)
    var a = w * w * (target - o[key]) - 2 * z * w * o[vkey];
    o[vkey] += a * dt; o[key] += o[vkey] * dt;
  }

  function touch() { if (coolT <= 0) S.contacts++; coolT = 0.5; }   // 접촉 한 번(0.5초 안 연속 접촉은 같은 번으로 센다)

  C.step = function (dt) {
    var T = JRD.track, I = JRD.input, v = S.speed;
    pv.x = S.x; pv.y = S.y; pv.z = S.z; pv.yaw = S.yaw; pv.pitch = sp.pitch; pv.roll = sp.roll; pv.steer = S.steerE; pv.spin = sp.spin;
    var thr = I.up, brk = I.down, hand = I.hand; if (C.hold) { thr = brk = hand = false; v = S.speed = 0; S.vl = S.r = 0; }   // 손님이 타고 내리는 동안은 서 있는다(game.js)
    var vmax = S.offroad ? P.vmaxOff : P.vmax, a = 0, av = Math.abs(v);
    S.braking = false; S.reversing = false;
    // 페달: 키는 눌림/뗌뿐이라 발처럼 0.2초쯤에 걸쳐 밟고 뗀다. 밟는 만큼 가속·제동(끝 힘은 그대로)
    var tp = thr && !brk ? 1 : 0, bp = brk && !thr ? 1 : 0, c = P.coast + P.drag * v * v + (S.offroad ? 0.7 : 0);
    S.thA = tp > S.thA ? Math.min(1, S.thA + dt / 0.22) : Math.max(tp, S.thA - dt / 0.14);
    S.brA = bp > S.brA ? Math.min(1, S.brA + dt / 0.17) : Math.max(bp, S.brA - dt / 0.1);
    if (P.soft) { brT = bp ? brT + dt : 0; if (bp) S.brA = Math.min(S.brA, brT < 1.5 ? .35 : Math.min(1, .35 + (brT - 1.5) * .9)); }   // 손님을 태운 놀이: 처음 1.5초는 살살, 계속 밟으면 세진다(급할 때는 Space 도 같이)
    var drive = (P.acc * (1 - v / vmax) + P.shove * Math.max(0, 1 - v / 4)) * (S.offroad ? 0.85 : 1);
    if (tp) {
      if (v < -0.2) { a = P.brake * S.thA; S.braking = true; } else a = drive * S.thA - (1 - S.thA) * Math.min(c, v > 0 ? v / dt : 0);
      standT = 0;
    } else if (bp) {
      if (v > 0.3) { a = -P.brake * S.brA * (v < 2.2 ? 0.45 + 0.25 * v : 1); S.braking = true; standT = 0; }   // 멈추기 직전에는 발을 살짝 뗀다
      else { standT += P.soft && brT > .3 && v > -.1 ? 0 : dt; if (standT > 0.25 || v < -0.1) { a = -P.racc * Math.max(0, 1 - (-v) / P.vrev); S.reversing = true; } else { a = -v * 8; S.braking = true; } }
    } else {
      standT = 0; a = v > 0 ? -c : c; if (av < c * dt) { a = 0; v = 0; }
      if (S.thA > 0 && v >= 0) a += (drive + c) * S.thA; if (S.brA > 0 && v > 0.5) a -= P.brake * S.brA;
      if (S.offroad && v > vmax) a -= 3;
    }
    if (I.auto !== null && I.auto !== undefined && !brk && !hand && !C.hold) { a = I.auto; S.braking = a < -.6 || v < .05; if (v + a * dt < 0) { a = 0; v = 0; } }   // 자동 순항(assist.js)
    if (hand) a += (v > 0 ? -4 : 4);
    if (thr && S.offroad && v > vmax) a = -3 * (v / vmax - 1) - 1;
    v += a * dt; S.speed = v; av = Math.abs(v);
    // 조향 입력(램프) → 속도 민감 최대각
    var tin = I.axis(), st = S.steer;
    if (tin !== 0) {
      if (tin !== hDir) { hDir = tin; if (st * tin < 0.05) hold = 0; }   // 중립(또는 반대쪽)에서 새로 누름 → 부드러운 시작부터
      hold += dt;
      var rate = P.rise / (1 + av / 20); if (st * tin < 0) rate *= 1.8;
      st += Math.max(-rate * dt, Math.min(rate * dt, tin - st));
    } else {
      st *= Math.exp(-P.ret * 1.1 * dt); var lin = 0.9 * dt; st = Math.abs(st) < lin ? 0 : st - (st > 0 ? 1 : -1) * lin;
      if (st === 0) { hold = 0; hDir = 0; }
    }
    S.steer = st;
    // v1.6 부드러운 시작: 누른 처음 softT 초는 조향 이득을 g0→1 로(고속일수록 g0 작게). 길게 누르면 예전과 같은 선회력. 놓을 때는 이득을 그대로 둔다
    var g0 = 1 - (1 - P.softG0) * Math.min(1, Math.max(0, (av - P.softV0) / (P.softV1 - P.softV0))), xh = Math.min(1, hold / P.softT);
    var gain = g0 + (1 - g0) * xh * xh * (3 - 2 * xh); S.steerE = st * gain;
    var mdeg = P.minDeg + (P.maxDeg - P.minDeg) / (1 + (av / P.vHalf) * (av / P.vHalf));
    var delta = S.steerE * mdeg * Math.PI / 180;
    var rT = v * Math.tan(delta) / P.L; if (hand && av > 5) rT *= 1.6;
    var rl = P.aYaw / Math.max(av, 0.5); if (rT > rl) rT = rl; else if (rT < -rl) rT = -rl;
    S.r += (rT - S.r) * JRD.damp(14, dt);
    S.yaw += S.r * dt;
    // 횡슬립: 몸체 좌표계에서 오른쪽 속도
    var vl = S.vl + v * S.r * dt;
    var k = hand ? 1.4 : (S.offroad ? 6 : 12), dec = vl * (1 - Math.exp(-k * dt)), lim = (hand ? 4.5 : P.aGrip) * dt;
    if (dec > lim) dec = lim; else if (dec < -lim) dec = -lim;
    S.vl = vl - dec;
    var sy = Math.sin(S.yaw), cy = Math.cos(S.yaw);
    var wx = -sy * v + cy * S.vl, wz = -cy * v - sy * S.vl;
    S.x += wx * dt; S.z += wz * dt;

    // 도로 위치
    var Lc = T.locate(S.x, S.z, S.s); S.s = Lc.s; S.lat = Lc.lat; var ry = Lc.y, w = Lc.width || 6; S.width = w;
    T.sample(S.s, smp); S.limit = smp.limit; S.zone = smp.zone;
    var half = w / 2; S.offroad = Math.abs(S.lat) > half;
    var e = T.edge(S.s), lL = Math.abs(e.left), lR = -Math.abs(e.right), hit = false;
    // 수도고: 방호벽·분리대의 실제 면(경로에서 +4.15 / -3.78 m)에 차 모서리가 닿는 자리에서 멈춘다(차 방향에 따라 튀어나온 폭이 다르다)
    var pa = wrapPi(S.yaw - Math.atan2(-smp.tx, -smp.tz));
    if (JRD.SHUTO) { var ext = .86 * Math.abs(Math.cos(pa)) + 2.2 * Math.abs(Math.sin(pa)); lL = 4.15 - ext; lR = ext - 3.78; }
    var ex = 0, into = 0;
    if (S.lat > lL) { ex = S.lat - lL; hit = true; } else if (S.lat < lR) { ex = S.lat - lR; hit = true; }
    if (hit) {
      S.x -= smp.nx * ex; S.z -= smp.nz * ex; S.lat -= ex;
      var side = ex > 0 ? 1 : -1, vn = wx * smp.nx + wz * smp.nz, vt0 = Math.sqrt(wx * wx + wz * wz); into = vn * side;
      if (into > 1.5 && into > .55 * vt0) {   // 정면: 튕기지 않고 그 자리에서 묵직하게 선다
        C.hit(Math.min(1, into / 10)); wx = wz = 0; S.r = 0; push = 0;
      } else if (into > 0) {   // 스침: 벽 쪽 속도만 없애고 긁히며 조금 느려진다
        wx -= vn * smp.nx; wz -= vn * smp.nz;
        var sc = Math.max(0, 1 - .16 * dt - (wasHit ? 0 : Math.min(.12, into * .03))); wx *= sc; wz *= sc;
        if (!wasHit && into > .5) { push = Math.min(.7, .2 + into * .15); C.hit(Math.min(.6, into / 8)); }
      }
      v = -sy * wx - cy * wz; S.speed = v; S.vl = cy * wx - sy * wz;
      touch();
      if (v > 0.2 && Math.abs(pa) < 1.3) S.yaw -= pa * Math.min(1, 3 * dt);   // 벽을 따라 미끄러지도록 차 머리를 살짝 돌림
    }
    if (hit) touchT = .35; else touchT -= dt; wasHit = touchT > 0; if (wasHit && S.speed > 5) S.speed *= 1 - .12 * dt;   // 0.35초 안에 다시 닿으면 같은 접촉(떨림·연타 없음)
    if (push > .01) { var ps = S.lat > 0 ? -1 : 1; S.x += smp.nx * ps * push * dt; S.z += smp.nz * ps * push * dt; push *= Math.exp(-3 * dt); }   // 옆으로 부드럽게 밀려난다
    S.scrape = (S.scrape || 0) + ((hit && Math.abs(v) > 1 ? Math.min(1, .25 + Math.abs(v) / 18) : 0) - (S.scrape || 0)) * JRD.damp(hit ? 25 : 9, dt);
    S.barrier = hit;
    // 원형 장애물(앞/뒤 두 원)
    var sol = T.solids, cr = 1.0, off2 = 1.3, hitSolid = false;
    if (sol) for (var i = 0; i < sol.length; i++) {
      var o = sol[i], dx0 = o.x - S.x, dz0 = o.z - S.z, rr = o.r + cr + off2 + 0.2;
      if (dx0 * dx0 + dz0 * dz0 > rr * rr) continue;
      for (var q = -1; q <= 1; q += 2) {
        var cx = S.x - sy * off2 * q, cz = S.z - cy * off2 * q, dx = cx - o.x, dz = cz - o.z, d2 = dx * dx + dz * dz, rs = o.r + cr;
        if (d2 >= rs * rs) continue;
        var d = Math.sqrt(d2) || 0.001, nx = dx / d, nz = dz / d, pen = rs - d;
        S.x += nx * pen; S.z += nz * pen;
        var vn2 = wx * nx + wz * nz;
        if (vn2 < 0) { wx -= vn2 * nx; wz -= vn2 * nz; }
        wx *= (1 - 2.5 * dt); wz *= (1 - 2.5 * dt);
        v = -sy * wx - cy * wz; S.speed = v; S.vl = cy * wx - sy * wz;
        hitSolid = true; break;
      }
    }
    if (hitSolid) touch();
    coolT -= dt;
    // 높이
    var yt = (Math.abs(S.lat) < half + 0.8 || (T.isElevated && T.isElevated(S.s))) ? ry : T.groundY(S.x, S.z);
    var oldY = S.y; if (JRD.SHUTO) S.y = yt; else S.y += (yt - S.y) * JRD.damp(20, dt);   // 고가: 노면에 딱 붙는다(늦게 따라가면 오르막에서 잠긴다)
    var dist = Math.abs(v * dt), L2 = T.length;   // 경사: 도로 높이표를 앞뒤 2m에서 읽고, 4m 거리 기준으로 부드럽게
    T.sample(S.s + 2, smp2); T.sample(S.s - 2, smp3);
    var inst = (smp2.y - smp3.y) / 4, dir = (-sy * smp.tx - cy * smp.tz) >= 0 ? 1 : -1;
    if (JRD.SHUTO) S.slope = inst * dir; else S.slope += (inst * dir - S.slope) * Math.min(1, dist / 4);
    S.slope = Math.max(-0.4, Math.min(0.4, S.slope));
    // 롤/피치/바퀴
    var aLat = S.speed * S.r;
    spring(sp, 'roll', 'rv', Math.max(-.033, Math.min(.033, -0.0048 * aLat)), 9, 1, dt);
    spring(sp, 'pitch', 'pv', Math.max(-.026, Math.min(.014, 0.0028 * a)) + (JRD.SHUTO ? 0 : Math.atan(S.slope) * 0.8), 9, 0.5, dt);   // 덜 눌러서 멈출 때 한 번 살짝 끄덕인다
    if (JRD.feel) JRD.feel.step(dt, S);
    sp.spin -= S.speed * dt / ((group && group.userData.dims && group.userData.dims.wheelR) || 0.3);
    S.gear = S.speed > 0.3 || (thr && S.speed > -0.3) ? 'D' : (S.speed < -0.3 ? 'R' : 'N');
    // 랩
    var Ln = T.length, ds = S.s - lastS; if (ds < -Ln / 2) ds += Ln; else if (ds > Ln / 2) ds -= Ln; lastS = S.s;
    S.lapS = Math.max(0, S.lapS + ds); S.lapTime += dt;
    if (S.lapS >= Ln) { S.lapS -= Ln; S.laps++; S.lastLap = S.lapTime; S.lapTime = 0; JRD.input.fire('lap', S.lastLap); }
    // 막힘 감지
    offT = S.offroad ? offT + dt : 0;
    stuckT = ((thr || brk && !P.soft) && av < 0.6) ? stuckT + dt : 0;
    S.stuck = offT > 3 || stuckT > 3 || (S.barrier && av < 1.0 && offT > 1.5);
    tm += dt;
  };

  // 보간 렌더: alpha = 0..1
  C.render = function (alpha) {
    var Lr = JRD.lerp;
    R.x = Lr(pv.x, S.x, alpha); R.y = Lr(pv.y, S.y, alpha); R.z = Lr(pv.z, S.z, alpha); R.yaw = Lr(pv.yaw, S.yaw, alpha);
    R.pitch = Lr(pv.pitch, sp.pitch, alpha); R.roll = Lr(pv.roll, sp.roll, alpha); R.steer = Lr(pv.steer, S.steerE, alpha);
    if (!group) return;
    var spin = Lr(pv.spin, sp.spin, alpha);
    var rum = S.offroad ? Math.min(1, Math.abs(S.speed) / 8) : 0, rx = 0, ry = 0;
    if (rum) { rx = (Math.sin(tm * 61) + Math.sin(tm * 37.3)) * 0.003 * rum; ry = Math.sin(tm * 53.1) * 0.005 * rum; }
    var lift = S.offroad ? 0 : 0.06, gp = 0, U = group.userData;
    if (JRD.SHUTO) {   // v5: 앞뒤 축 자리의 노면 높이로 차 전체(바퀴 포함)를 기울인다
      var T = JRD.track, s = S.s - S.speed * (1 - alpha) / 120, h = (U.dims.wheelbase || 2.6) / 2; T.sample(s, smp2); var yc = smp2.y, dot = -Math.sin(R.yaw) * smp2.tx - Math.cos(R.yaw) * smp2.tz; T.sample(s + h, smp2); var yf = smp2.y; T.sample(s - h, smp3);
      gp = Math.atan2(yf - smp3.y, 2 * h) * dot; lift = (U.lift || 0) + (yf + smp3.y) / 2 - yc; group.rotation.order = 'YXZ'; group.rotation.x = gp;
    }
    group.position.set(R.x, R.y + lift, R.z); group.rotation.y = R.yaw;
    var F = JRD.feel || { y: 0, p: 0, r: 0 };
    var bk = JRD.SHUTO && !(wheels && wheels.length) ? .2 : 1;   // 바퀴가 몸체에 합쳐진 차: 몸이 크게 흔들리면 타이어까지 노면에 잠긴다
    if (body) { body.rotation.x = (R.pitch + rx + F.p) * bk; body.rotation.z = (R.roll + rx * 0.7 + F.r) * bk; body.position.y = sp.base + (ry + F.y) * bk; }
    var mdeg = P.minDeg + (P.maxDeg - P.minDeg) / (1 + Math.pow(Math.abs(S.speed) / P.vHalf, 2));
    var d = R.steer * mdeg * Math.PI / 180;
    if (wheels) for (var i = 0; i < 4; i++) { var w = wheels[i]; if (!w) continue; if (i < 2 && w.steer) w.steer.rotation.y = d; if (w.spin) w.spin.rotation.x = spin; }
    lamp('brake', S.braking || JRD.input.hand, 0xff2a1a);
    lamp('reverse', S.speed < -0.2 || S.reversing, 0xffffff);
  };
})();
