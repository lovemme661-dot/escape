// perf.js — 프레임 간격 조절기(JRD.makePace) + 화질 단계.
// 간격: 화면 주기 vs 를 rAF 로 재고 k 주기마다 한 장 그린다. 최근 2초에 놓친 장이 5 % 를 넘으면 k 를 올려 60(144 Hz 는 72)으로 고르게 잠근다.
//       GPU 시간이 윗단계 주기의 65 % 아래로 10초 이어지면 되올린다(판마다 2번). k 를 다 올려도 못 지킬 때만 화질 단계를 내린다.
// 화질 단계 순서: 그림자 끄기 → (픽셀 병목이면 해상도) → 시야거리 ×0.85(0.6배까지) → 교통 절반 → 해상도.
(function () {
  var F = JRD.perf = { ema: 16.7, level: 0, steps: [] };
  var hook = null;
  F.attach = function (h) { hook = h; base = { pr: h.getPR(), shadows: !!h.Q.shadows, draw: h.Q.drawDist }; F.steps = []; F.level = 0; F.ema = 16.7; F.halved = false; };
  var base = null;
  F.hold = function (sec) { F.ema = 16.7; if (F.pace) F.pace.hold(sec); };
  F.push = function (dt) { if (dt > 0 && dt <= .5) F.ema += (dt * 1000 - F.ema) * Math.min(1, dt / .5); };   // 표시용 평균. 단계 조절은 아래 간격 조절기가 정한다
  F.down = function (kind) { if (kind === 'res') res(); else down(); };
  // v11(60 Hz): 해상도만 한 단계씩(85 % → 70 %). 거리·교통은 그대로 두고, 그래도 못 지키면 조절기가 30 으로 잠근다
  function res() { var h = hook, to = h.getPR() > base.pr * .99 ? base.pr * .85 : base.pr * .7; if (h.getPR() <= to + .001) return; if (h.Q.shadows) h.setShadows(false); F.steps.push({ t: 'pr', from: h.getPR() }); h.setPR(to); F.level = F.steps.length; }
  function down() {   // noRes: 달리는 중에는 해상도를 바꾸지 않는다(v13)
    var h = hook, Q = h.Q, st = null, d = h.getDist(), pr = F.noRes ? 0 : h.getPR();
    if (Q.shadows) { st = { t: 'sh' }; h.setShadows(false); }
    else if (F.pxFirst && pr > base.pr * .71) { st = { t: 'pr', from: h.getPR() }; h.setPR(h.getPR() > base.pr * .99 ? base.pr * .85 : base.pr * .7); }   // 픽셀이 병목인 컴퓨터: 해상도부터
    else if (d > base.draw * 0.6 + 1) { st = { t: 'dist', from: d }; h.setDist(Math.max(base.draw * 0.6, d * 0.85)); }
    else if (h.halveTraffic && !F.halved) { st = { t: 'tr' }; F.halved = true; h.halveTraffic(true); }
    else if (pr > base.pr * 0.85 + 0.001) { st = { t: 'pr', from: h.getPR() }; h.setPR(base.pr * 0.85); }
    else if (F.pxFirst && pr > base.pr * .56) { st = { t: 'pr', from: h.getPR() }; h.setPR(base.pr * .55); }   // 마지막: 그래도 느리면 더 흐리게라도 부드럽게
    if (!st) return;
    F.steps.push(st); F.level = F.steps.length;
  }
})();

// v12 lite 중화질: [가로, 세로, 계단 완화 배수] — 좋은 것부터. 마지막은 최후 수단
JRD.GFX_C = [[1600, 900, 4], [1600, 900, 2], [1440, 810, 4], [1440, 810, 2], [1280, 720, 4], [1280, 720, 2], [1280, 720, 0]];
// 순수 함수: measure(후보, 번호) = 한 장 그리는 ms, now() = 지금(ms). 13 ms 이하 첫 후보, 없으면 30 고정 + 26 ms 이하 첫 후보. 40 ms 넘거나 1.5 초를 쓰면 최후 후보로 건너뛴다
JRD.pickGfx = function (measure, now) {
  var C = JRD.GFX_C, n = C.length, t0 = now(), r = [], i = 0, last = 0;
  while (i < n) {
    var ms = r[i] = measure(C[i], i); last = i;
    if (ms <= 13) return { i: i, ms: ms, f30: false };
    i = i < n - 1 && (ms > 40 || now() - t0 + ms * 9 > 1900) ? n - 1 : i + 1;
  }
  for (i = 0; i < n; i++) if (r[i] !== undefined && r[i] <= 26) return { i: i, ms: r[i], f30: true };
  return { i: last, ms: r[last], f30: true };
};

// 순수 계산(시각은 초) — tools/pace_test.js 가 node 로 시험한다
JRD.makePace = function (vs0) {
  var owe = 0, P = { changes: 0, vs: vs0 || 1 / 60, k: 1, kMax: 1, miss: 0, ups: 0, slow: false, resN: 0 }, last = null, lastRaf = null, err = 0, win = [], span = 0, bad = 0, low = 0, gpu = 0, warm = 3, downAt = -99, ivs = [], gn = 0, gavg = 0;
  function clear() { win = []; span = bad = low = 0; gn = gavg = 0; }
  // slow = 75 Hz 아래 화면: 해상도 두 단계를 먼저 쓰고, 그래도 못 지키면 2주기(30)로 고정. 빠른 화면은 v10 그대로
  P.setVs = function (vs) { P.vs = vs; P.slow = 1 / vs < 76; P.kMax = P.slow ? 2 : Math.max(1, Math.floor(1 / vs / 58)); P.k = Math.min(P.k, P.kMax); clear(); };
  // rAF 간격 모음 → 화면 주기(아래쪽 4분의 1 값, 흔한 주사율에 가까우면 그 값)
  P.calibrate = function (a) { var b = a.slice().sort(function (x, y) { return x - y; }), v = b[b.length >> 2], R = [60, 75, 90, 100, 120, 144, 165, 180, 240], i; for (i = 0; i < R.length; i++) if (Math.abs(v * R[i] - 1) < .03) v = 1 / R[i]; P.setVs(Math.max(1 / 360, Math.min(1 / 30, v))); };
  P.start = function (benchMs) { var j; P.k = P.kMax; if (P.slow) { P.k = (benchMs || 0) > .9 * P.vs * 1000 ? 2 : 1; } else for (j = 1; j <= P.kMax; j++) if ((benchMs || 0) * 1.15 < .9 * j * P.vs * 1000) { P.k = j; break; } clear(); P.ups = 0; P.changes = 0; owe = 0; warm = 2; };
  P.hold = function (sec) { warm = Math.max(warm, sec); last = null; owe = 0; clear(); };
  P.gpu = function (ms) { gpu = ms; gn++; gavg += (ms - gavg) / Math.min(gn, 6); };
  // rAF 마다 부른다. null = 이번 주기는 건너뜀, 아니면 { dt: 게임 시간, down: 화질 단계를 내려라 }
  P.tick = function (now, playing) {
    var iv = lastRaf === null ? 0 : now - lastRaf; lastRaf = now;
    if (iv > 0 && iv < .1) { if (Math.abs(iv - P.vs) < P.vs * .15) P.vs += (iv - P.vs) * .02; ivs.push(iv); if (ivs.length >= 120) { var b = ivs.slice().sort(function (x, y) { return x - y; }), lo = b[12]; ivs = []; if (lo < P.vs * .8) P.calibrate(b); } }   // 더 빠른 화면으로 옮기면 다시 잰다(느린 쪽은 GPU 가 밀린 것과 구별이 안 돼서, 멈춤 해제 때 main.js 가 다시 잰다)
    var el = last === null ? 0 : now - last; if (last !== null && el < (P.k - .5) * P.vs) return null;
    var first = last === null, out = { dt: 0, down: false }; last = now;
    if (first || el > .5) { err = 0; owe = 0; out.dt = first ? 0 : .1; return out; }
    var n = Math.max(1, Math.round(el / P.vs)), dt = n * P.vs; err += el - dt; var fix = err * .05 + (Math.abs(err) > .004 ? (err - (err > 0 ? .004 : -.004)) * .95 : 0); dt += fix; err -= fix; // v13: 한 장 늦었을 때 한 번에 당기지 않고 2~3장에 나눠 따라잡는다(총 시간 유지, 밀림은 최대 1장)
    var step = P.k * P.vs; owe += dt - step; var pay = Math.min(owe, .4 * step); if (owe - pay > step) pay = owe - step; owe -= pay;
    out.dt = Math.max(0, Math.min(.1, step + pay));
    if (playing === false) return out;
    if (warm > 0) { warm -= el; return out; }
    var m = n > P.k ? 1 : 0; win.push(el, m); span += el; bad += m; while (span - win[0] > 2) { span -= win.shift(); bad -= win.shift(); }
    P.miss = bad / (win.length / 2);
    var hot = gn >= 4 && gavg > .88 * P.k * P.vs * 1000;   // rAF 에는 안 보여도 GPU 가 목표 주기에 빠듯하면 넘친 것으로 본다
    // v13: 달리는 중 해상도 변경 없음. 60 Hz 는 30 으로 한 번만 내리고 되올리지 않는다. 빠른 화면도 오르내림은 판마다 2번까지
    var cap = P.slow ? 1 : 2;
    if (span >= 1.5 && P.miss > .05 || hot) {
      if (P.k < P.kMax) { if (P.changes < cap) { P.k++; P.changes++; } clear(); }
      else if (P.changes < cap && now - downAt > (P.miss > .3 ? 3 : 8)) { downAt = now; P.changes++; out.down = true; clear(); }
      if (hot) gn = gavg = 0;
      return out;
    }
    if (!P.slow && P.k > 1 && P.changes < cap && gpu > 0 && gpu < .65 * (P.k - 1) * P.vs * 1000) { low += el; if (low >= 10) { P.k--; P.ups++; P.changes++; clear(); } } else low = 0;
    return out;
  };
  return P;
};
