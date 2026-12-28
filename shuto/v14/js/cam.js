// cam.js — 추적 카메라. 보간된 렌더 상태(JRD.car.R)만 읽고, 임계감쇠로 yaw를 따라간다(프레임률 무관).
(function () {
  var K = JRD.cam = { view: 0, camera: null, side: 0 };
  // v1.5 구도: 추적 back 7.6→8.7, up 3.3→3.75 (같은 내려다보는 각도, 차 폭 화면의 13.8% → 12%). 추적 방식·시야각은 그대로.
  var VIEWS = [
    { name: '추적', back: 8.87, up: 3.81, lookUp: 1.0, tilt: 0.066, ah0: 5, ah1: 5, f0: 58, f1: 58, shift: -0.083, w: 3.5, lead: 0 },
    { name: '멀리', back: 11.95, up: 5.79, lookUp: 1.0, tilt: 0.083, ah0: 7, ah1: 7, f0: 58, f1: 58, shift: -0.180, w: 3.5, lead: 0 },
    // ex·ey·ez: 차 좌표(m, 노면에서 높이 ey, -ez 앞)
    { name: '보닛', cockpit: true, ex: 0, ey: 1.15, ez: -1.10, shift: 0.14, f0: 66, f1: 66 },
    { name: '운전석', cockpit: true, ex: 0.34, ey: 1.18, ez: 0.29, shift: 0, f0: 68, f1: 68 }
  ];
  // v10: 세로선이 벌어지지 않게 숙임(tilt = tan)을 1/3 로 줄이고, 같은 구도는 렌즈 시프트로 맞춘다
  K.VIEWS = VIEWS;
  var cyaw = 0, cvel = 0, pf = 1, fov = 60, snap = true, dims = null;
  var rs = {}, bw = 0, head = null, eye = null, look = null, shiftNow = 0, cpY = 0;
  function wrapPi(a) { a = (a + Math.PI) % (Math.PI * 2); if (a < 0) a += Math.PI * 2; return a - Math.PI; }

  K.init = function (camera) {
    K.camera = camera; head = new THREE.Vector3(); eye = new THREE.Vector3(); look = new THREE.Vector3();
    camera.rotation.order = 'YXZ'; K.snap();
    var pv = JRD.store.get('view', '0'); K.view = Math.max(0, Math.min(3, parseInt(pv, 10) || 0));
  };
  K.snap = function () { snap = true; };
  // 짧은 흔들림: 부딪힘·긁힘·신축이음. 위치만, 최대 3 cm
  var sk = 0, st = 0;
  K.kick = function (a) { sk = Math.min(.03, Math.max(sk, a)); };
  JRD.input.on('hit', function (k) { K.kick(.008 + .022 * k); });
  var up0;
  function shake(dt) { var S = JRD.car.state; if (S.scrape > .05) K.kick(.012 * S.scrape); if (dt <= 0 || sk < .0005) return; st += dt; var c = K.camera; c.position.y += sk * .8 * Math.sin(st * 71); c.position.x += sk * .6 * Math.sin(st * 53 + 1) * Math.cos(S.yaw); c.position.z -= sk * .6 * Math.sin(st * 53 + 1) * Math.sin(S.yaw); sk *= Math.exp(-9 * dt); }
  K.setView = function (v) { K.view = ((v % VIEWS.length) + VIEWS.length) % VIEWS.length; JRD.store.set('view', String(K.view)); snap = true; if (JRD.hud && JRD.hud.toast) JRD.hud.toast('시점: ' + VIEWS[K.view].name, 1200); };
  JRD.input.on('view', function () { K.setView(K.view + 1); });
  JRD.input.on('teleport', K.snap);
  // 투영 후 렌더 중심을 아래로 밀어 차를 화면 아래 1/3에 둔다(렌즈 시프트)
  K.applyProj = function (shift) {
    var c = K.camera; if (!c) return; c.updateProjectionMatrix();
    shiftNow = shift === undefined ? shiftNow : shift; c.projectionMatrix.elements[9] = shiftNow;
  };
  K.aspect = function (a) { if (K.camera) { K.camera.aspect = a; K.applyProj(); } };

  K.update = function (dt) { follow(dt); shake(dt); };
  function follow(dt) {
    var c = K.camera, S = JRD.car.state, R = JRD.car.R, T = JRD.track, V = VIEWS[K.view];
    if (dt > 0.1) dt = 0.1;
    var sp = Math.abs(S.speed), k = JRD.clamp(sp / 25, 0, 1);
    var tf = V.f0 + (V.f1 - V.f0) * k; fov = snap ? tf : fov + (tf - fov) * JRD.damp(3, dt);
    var g = JRD.car.group; if (!dims && g) dims = g.userData.dims || { length: 3.8, height: 1.45, width: 1.7 };
    if (V.cockpit) {
      // 눈 위치(차 좌표) → 월드. 길 오르내림(group.rotation.x)만 따라가 실내가 화면에서 밀리지 않게 한다.
      var gp = g ? g.rotation.x : 0, cg = Math.cos(gp), sg = Math.sin(gp), cs = Math.cos(R.yaw), sn = Math.sin(R.yaw);
      var ly = V.ey * cg - V.ez * sg, lz = V.ey * sg + V.ez * cg, lx = V.ex;
      eye.set(R.x + cs * lx + sn * lz, (g ? g.position.y : R.y) + ly, R.z - sn * lx + cs * lz);
      if (snap) { cyaw = R.yaw; cvel = 0; }
      var e0 = wrapPi(cyaw - R.yaw), w = 16, ex = Math.exp(-w * dt);
      var ee = (e0 + (cvel + w * e0) * dt) * ex; cvel = (cvel - w * (cvel + w * e0) * dt) * ex; cyaw = R.yaw + ee;
      c.rotation.set(gp, cyaw, 0, 'YXZ');
      c.position.copy(eye); pf = 1; K.side = Math.abs(ee);
      if (c.fov !== fov || snap || shiftNow !== V.shift || c.near !== 0.08) { c.near = 0.08; c.fov = fov; K.applyProj(V.shift); }
      snap = false; return;
    }
    // 목표 방향: 차 머리 방향과 속도 방향의 혼합 + 요레이트 선행
    // 목표 방향: 핸들 떨림이 아니라 '진행 방향 + 도로 방향'을 따라간다(앞 10m 도로 접선 60% + 속도 방향 40%).
    // 느리거나 후진이거나 도로와 50° 이상 어긋나면 차 머리 방향으로 0.5초에 걸쳐 부드럽게 전환.
    var vf = S.speed, tgt = R.yaw, bwT = 0;
    if (T.sample && vf >= 3) {
      T.sample(S.s + 10, rs); var ry = Math.atan2(-rs.tx, -rs.tz);
      if (Math.abs(wrapPi(R.yaw - ry)) < 0.873) {
        var vh = S.yaw - Math.atan2(S.vl, vf); bwT = 1; K._road = ry + (K.velW === undefined ? 0.4 : K.velW) * wrapPi(vh - ry);
      }
    }
    bw = snap ? bwT : bw + (bwT - bw) * JRD.damp(2, dt);
    if (bw > 0.001) tgt = R.yaw + bw * wrapPi((bwT ? K._road : K._road === undefined ? R.yaw : K._road) - R.yaw);
    if (K.legacy) tgt = R.yaw;   // 시험용(이전 동작과 비교)
    if (snap) { cyaw = tgt; cvel = 0; pf = 1; }
    var e = wrapPi(cyaw - tgt), w2 = K.legacy ? 7 : V.w, ex2 = Math.exp(-w2 * dt);
    var ne = (e + (cvel + w2 * e) * dt) * ex2; cvel = (cvel - w2 * (cvel + w2 * e) * dt) * ex2; cyaw = tgt + ne;
    var dx = -Math.sin(cyaw), dz = -Math.cos(cyaw), ah = V.ah0 + (V.ah1 - V.ah0) * k;
    cpY = snap ? R.y : cpY + (R.y - cpY) * JRD.damp(5, dt);   // 높이 완충(오르내림 출렁임 방지)
    head.set(R.x, cpY + V.lookUp, R.z);
    eye.set(R.x - dx * V.back, cpY + V.up, R.z - dz * V.back);
    // 지면 아래로 내려가지 않기
    var gy = (T.deckAt ? T.deckAt(eye.x, eye.z, S.s) : T.groundY(eye.x, eye.z)) + 1.0; if (eye.y < gy) eye.y = gy;
    // 가림: 머리~카메라 선분과 원형 장애물 교차 → 가까이 당김
    var tpf = 1, sol = T.solids;
    if (sol) {
      var sx = eye.x - head.x, sz = eye.z - head.z, sl2 = sx * sx + sz * sz, sl = Math.sqrt(sl2) || 1;
      for (var i = 0; i < sol.length; i++) {
        var o = sol[i], ox = o.x - head.x, oz = o.z - head.z, rr = o.r + 0.7;
        if (ox * ox + oz * oz > (sl + rr) * (sl + rr)) continue;
        var tt = (ox * sx + oz * sz) / sl2; if (tt < 0) tt = 0; else if (tt > 1) tt = 1;
        var px = sx * tt - ox, pz = sz * tt - oz, d2 = px * px + pz * pz; if (d2 >= rr * rr) continue;
        var tc = tt - Math.sqrt(rr * rr - d2) / sl; if (tc < tpf) tpf = tc;
      }
      if (tpf < 0.4) tpf = 0.4;
    }
    pf = snap ? tpf : (tpf < pf ? pf + (tpf - pf) * JRD.damp(14, dt) : pf + (tpf - pf) * JRD.damp(2, dt));
    if (pf < 0.999) { eye.x = head.x + (eye.x - head.x) * pf; eye.z = head.z + (eye.z - head.z) * pf; eye.y = head.y + (eye.y - head.y) * pf; }
    c.position.copy(eye);
    look.set(R.x + dx * ah, cpY + V.up - (V.back + ah) * V.tilt, R.z + dz * ah);
    c.lookAt(look);
    K.side = Math.abs(wrapPi(cyaw - R.yaw)); K.yaw = cyaw;
    if (c.fov !== fov || snap || shiftNow !== V.shift || c.near !== 1.0) { c.near = 1.0; c.fov = fov; K.applyProj(V.shift); }
    snap = false;
  }
})();
