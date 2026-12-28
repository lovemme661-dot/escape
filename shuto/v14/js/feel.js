// feel.js — JRD.feel: 차체만 움직이는 작은 흔들림(현가장치). 카메라는 이 값을 읽지 않는다(멀미 방지).
//   고가 신축이음(40m 마다, 노면에 그려진 자리)·다리 끝·건널목 레일·맨홀·덧씌운 자국을 앞바퀴와 뒷바퀴가 차례로 밟을 때 차체가 1~3cm 출렁이고, 같은 순간 소리(audio.thump)가 난다.
//   car.js 가 step(물리 뒤)과 render(차체 자리)에서 부른다. 새 코스는 T.bumps 에 { s, l, w, k } 를 넣으면 된다(l·w 없으면 길 전체).
(function () {
  'use strict';
  var F = JRD.feel = { y: 0, p: 0, r: 0, n: 0 }, vy = 0, vp = 0, vr = 0, map = null, key = null, last = null, AX = 1.25;
  // 세기: 위로 차는 속도(m/s, 시속 50km 기준)와 소리 종류
  var K = { joint: .21, bridge: .16, rail: .24, man: .12, patch: .07 };
  function put(s, k, l, w) { var L = JRD.track.length, i; s = ((s % L) + L) % L; i = Math.floor(s); (map[i] || (map[i] = [])).push({ s: s, k: k, l: l, w: w }); }
  function build() {
    var T = JRD.track, f = T.features, e = f.elevated, b = f.bridge, X = JRD.WRail && T.course === 'rural' && JRD.WRail.crossing(), s; map = {}; key = T.features; last = null;
    if (JRD.SHUTO) for (s = 40; s < T.length - 5; s += 40) put(s, 'joint');
    if (e) for (s = Math.ceil(e.s0 / 40) * 40; s < e.s1; s += 40) put(s, 'joint');
    if (b) { put(b.s0, 'bridge'); put(b.s1, 'bridge'); }
    if (X) { put(X.s - .535, 'rail'); put(X.s + .535, 'rail'); }
    // 구운 도시: 교차로 가장자리의 아스팔트 이음
    if (T.baked) (f.intersections || []).forEach(function (q) { if (!q.corner) { put(q.s - (q.z || 9), 'patch'); put(q.s + (q.z || 9), 'patch'); } });
    (T.baked ? [] : T.bumps || []).forEach(function (o) { if (o.len) { put(o.s - o.len / 2, o.k, o.l, o.w); put(o.s + o.len / 2, o.k, o.l, o.w); } else put(o.s, o.k, o.l, o.w); });
  }
  F.reset = function () { F.y = F.p = F.r = vy = vp = vr = 0; last = null; };
  // 한 축이 a → b (m) 를 지나는 동안 밟은 턱
  function axle(a, b, S, front) {
    var L = JRD.track.length, d = b - a, i, k, q, o, u, g; if (d > L / 2) d -= L; else if (d < -L / 2) d += L; if (!d || Math.abs(d) > 3) return; if (d < 0) { a = b; d = -d; } a = ((a % L) + L) % L;
    var hi = Math.floor(a + d); for (i = Math.floor(a); i <= (a + d >= L ? hi + 1 : hi); i++) { q = map[a + d >= L && i === hi + 1 ? 0 : i]; if (!q) continue;   // 한 바퀴가 이어지는 자리는 첫 칸도 본다
      for (k = 0; k < q.length; k++) { o = q[k]; u = o.s - a; if (u < -L / 2) u += L; if (u <= 0 || u > d) continue; var sd = 0;
        if (o.w) { g = S.lat - o.l; if (Math.abs(g) > o.w / 2 + .85) continue; if (Math.abs(g) < .65 - o.w / 2) continue; if (o.w < 1.2) sd = g > 0 ? -1 : 1; }   // 좁은 것(맨홀)은 한쪽 바퀴로만, 바퀴 사이로 지나가면 안 밟는다
        if (front && o.k === 'joint' && JRD.cam.kick) JRD.cam.kick(Math.min(.008, Math.abs(S.speed) * .0004));
        g = K[o.k] * Math.min(1.25, .25 + Math.abs(S.speed) / 18); vy += g * (front ? 1 : .8); vp += (front ? 1 : -1.1) * g * .34; vr += sd * g * .3; F.n++;
        if (JRD.audio && JRD.audio.thump) JRD.audio.thump(o.k, g, front); } }
  }
  F.step = function (dt, S) {
    if (!map || key !== JRD.track.features) build();
    if (last !== null && Math.abs(S.speed) > .8) { axle(last + AX, S.s + AX, S, true); axle(last - AX, S.s - AX, S, false); } last = S.s;
    // 잔 노면: 자리에 따라 정해지는 아주 작은 높낮이(±3mm)
    var v = Math.min(1, Math.abs(S.speed) / 14), h = (Math.sin(S.s * .83) + Math.sin(S.s * 1.93 + 1.3) * .6) * .0018 * v;
    vy += (-118 * (F.y - h) - 8.2 * vy) * dt; F.y += vy * dt; vp += (-130 * F.p - 9.5 * vp) * dt; F.p += vp * dt; vr += (-130 * F.r - 9.5 * vr) * dt; F.r += vr * dt;
    if (F.y > .035) F.y = .035; else if (F.y < -.03) F.y = -.03;
  };
})();
