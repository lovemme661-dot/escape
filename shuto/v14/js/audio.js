// audio.js — 소리(전부 WebAudio 합성, 파일·외부 요청 없음). 첫 사용자 입력 뒤에 시작, M 으로 음소거. 실패해도 조용히 넘어간다.
// 차: 엔진(sound.js) + 타이어 구름소리 + 바람 + 지나가는 차. 일본: 보행 신호음(큰길 카코~ / 건널길 피요피요, 양쪽에서 번갈아), 건널목 깡깡깡, 열차 덜컹덜컹, 휘파람새·참새, 도시 웅성거림.
(function () {
  'use strict';
  var A = JRD.audio = { muted: false }, C = null, M = null, N = {}, nb = null, S = A.synth = {}, tm = {}, V = {}, smp = {};
  function noise(c) { if (nb && nb.sampleRate === c.sampleRate) return nb; var n = c.sampleRate * 2, b = c.createBuffer(1, n, c.sampleRate), d = b.getChannelData(0), i, s = 7; for (i = 0; i < n; i++) { s = (s * 16807) % 2147483647; d[i] = s / 1073741824 - 1; } return nb = b; }
  // 한 음: f = [[시각, 주파수], …], 크기 봉투(붙기 at, 길이 len, 꼬리 rel)
  function tone(c, out, t, type, f, vol, at, len, rel) { var o = c.createOscillator(), g = c.createGain(), i; o.type = type; o.frequency.setValueAtTime(f[0][1], t); for (i = 1; i < f.length; i++) o.frequency.exponentialRampToValueAtTime(f[i][1], t + f[i][0]);
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + at); g.gain.setValueAtTime(vol, t + Math.max(at, len - rel)); g.gain.exponentialRampToValueAtTime(0.0001, t + len); o.connect(g); g.connect(out); o.start(t); o.stop(t + len + .02); }
  // 보행 신호 "피요": 짧게 치켜 올렸다 떨어지는 병아리 소리 두 번
  S.piyo = function (c, out, t, v) { for (var k = 0; k < 2; k++) { var a = t + k * .2; tone(c, out, a, 'sine', [[0, 2050], [.035, 3150], [.13, 2150]], .5 * v, .008, .14, .07); tone(c, out, a, 'sine', [[0, 4100], [.035, 6300], [.13, 4300]], .07 * v, .008, .12, .07); } };
  // 보행 신호 "카코~": 높은 음 → 장3도쯤 낮은 긴 음
  S.kakko = function (c, out, t, v) { tone(c, out, t, 'sine', [[0, 1180], [.02, 1245], [.15, 1235]], .5 * v, .012, .17, .06); tone(c, out, t, 'triangle', [[0, 1245]], .1 * v, .012, .15, .06); tone(c, out, t + .25, 'sine', [[0, 990], [.04, 985], [.4, 975]], .5 * v, .02, .42, .24); tone(c, out, t + .25, 'triangle', [[0, 985]], .1 * v, .02, .38, .22); };
  // 건널목 "깡": 어긋난 두 음이 섞인 금속성 종
  S.kan = function (c, out, t, v) { [[702, .5], [752, .42], [1404, .13], [2230, .1], [3120, .04]].forEach(function (q) { var o = c.createOscillator(), g = c.createGain(); o.type = q[0] < 800 ? 'triangle' : 'sine'; o.frequency.value = q[0]; g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(q[1] * v, t + .004); g.gain.exponentialRampToValueAtTime(.0001, t + (q[0] < 800 ? .4 : .16)); o.connect(g); g.connect(out); o.start(t); o.stop(t + .43); }); };
  // 레일 이음매 "덜컹"
  S.joint = function (c, out, t, v) { for (var k = 0; k < 2; k++) { var s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(), a = t + k * .13; s.buffer = noise(c); f.type = 'lowpass'; f.frequency.value = k ? 210 : 300; g.gain.setValueAtTime(.9 * v, a); g.gain.exponentialRampToValueAtTime(.0001, a + .12); s.connect(f); f.connect(g); g.connect(out); s.start(a, k * .3, .14); } };
  // 휘파람새 "호~ 호케쿄"
  S.uguisu = function (c, out, t, v) { var o = c.createOscillator(), g = c.createGain(); o.frequency.setValueAtTime(1150, t); o.frequency.linearRampToValueAtTime(1190, t + 1); g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(.4 * v, t + .85); g.gain.exponentialRampToValueAtTime(.0001, t + 1.02); o.connect(g); g.connect(out); o.start(t); o.stop(t + 1.05);
    tone(c, out, t + 1.07, 'sine', [[0, 2300], [.06, 3300]], .4 * v, .01, .09, .03); tone(c, out, t + 1.18, 'sine', [[0, 3900], [.07, 2500]], .42 * v, .008, .1, .04); tone(c, out, t + 1.31, 'sine', [[0, 2100], [.06, 2700], [.2, 1750]], .4 * v, .01, .23, .12); };
  S.suzume = function (c, out, t, v) { for (var k = 0; k < 3; k++) tone(c, out, t + k * .17, 'sine', [[0, 4200], [.03, 5400], [.07, 3700]], .2 * v, .006, .08, .04); };
  function loop(type, f, q, dst) { var s = C.createBufferSource(), b = C.createBiquadFilter(), g = C.createGain(); s.buffer = noise(C); s.loop = true; b.type = type; b.frequency.value = f; b.Q.value = q; g.gain.value = 0; s.connect(b); b.connect(g); g.connect(dst); s.start(); return { f: b.frequency, g: g.gain }; }
  function pan(v) { var p = C.createStereoPanner ? C.createStereoPanner() : C.createGain(); if (p.pan) p.pan.value = v; p.connect(M); return p; }
  function start() { if (C) { if (C.state === 'suspended') C.resume(); return; }
    try { var AC = window.AudioContext || window.webkitAudioContext; if (!AC) return; C = new AC(); M = C.createDynamicsCompressor(); var mg = C.createGain(); mg.gain.value = 0; M.connect(mg); mg.connect(C.destination); N.master = mg.gain;
      if (JRD.SND) JRD.SND.start(C, M);   // 엔진·경적·동네 소리는 sound.js
      N.road = loop('lowpass', 300, .3, M); N.grav = loop('bandpass', 2300, .6, M); N.skid = loop('bandpass', 1000, 9, M); N.wind = loop('bandpass', 900, .5, M); N.scr = loop('bandpass', 2300, 1.1, M); N.scr2 = loop('bandpass', 620, 2.5, M); N.amb = loop('lowpass', 420, .2, M);
      N.pp = [pan(0), pan(0)]; N.pass = N.pp.map(function (p) { return loop('bandpass', 420, .6, p); }); N.tp = pan(0); N.train = loop('lowpass', 520, .4, N.tp); N.pL = pan(0); N.pR = pan(0); N.bell = pan(0); N.bird = [pan(-.6), pan(.6)];
    } catch (e) { C = null; } }
  JRD.input.on('gesture', start);
  A.toggle = function () { JRD.input.fire('mute'); };
  JRD.input.on('mute', function () { A.muted = !A.muted; if (JRD.hud && JRD.hud.toast) JRD.hud.toast(A.muted ? '소리 끔' : '소리 켬', 1200); });
  function due(k, gap) { var t = C.currentTime; if (!(tm[k] > t - 1)) tm[k] = t + .05; if (tm[k] < t + .06) { var a = Math.max(t + .01, tm[k]); tm[k] = a + gap; return a; } return 0; }
  // 듣는 사람(차) 기준 왼쪽 −1 … 오른쪽 +1
  function side(P, x, z) { var dx = x - P.x, dz = z - P.z, d = Math.sqrt(dx * dx + dz * dz) || 1; return Math.max(-.85, Math.min(.85, (dx * Math.cos(P.yaw) - dz * Math.sin(P.yaw)) / d)); }
  function set(p, v) { if (p.pan) p.pan.setTargetAtTime(v, C.currentTime, .08); }
  var pt = 0;
  A.update = function (speed, throttle, paused) {
    if (!C) return;
    try {
      var t = C.currentTime, dt = Math.min(.1, Math.max(0, t - pt)), P = JRD.car.state, T = JRD.track, v = Math.abs(speed), city = T.course !== 'rural', i, d, x, z; pt = t;
      N.master.setTargetAtTime(A.muted || paused ? 0 : .85, t, .06); if (paused || A.muted) { if (JRD.SND) JRD.SND.quiet(); return; }
      if (JRD.SND) JRD.SND.update(P, throttle, dt, side); var hum = city && T.isElevated && T.isElevated(P.s) ? 1.25 : T.baked === 'sapporo' ? .78 : 1, off = P.offroad ? Math.min(1, v / 6) : 0, sk = v > 4 && (JRD.input.hand || Math.abs(P.vl) > 1.3) ? Math.min(1, Math.abs(P.vl) / 3 + (JRD.input.hand ? .35 : 0)) : 0;
      N.grav.g.setTargetAtTime(.13 * off, t, .08); N.skid.g.setTargetAtTime(.1 * sk, t, .05); N.skid.f.setTargetAtTime(880 + v * 14, t, .1);
      N.road.g.setTargetAtTime(Math.min(.2, v * v * .0007 + v * .003), t, .15); N.road.f.setTargetAtTime((180 + v * 22) * hum, t, .2); N.wind.g.setTargetAtTime(Math.min(.085, v * v * .00016), t, .2); N.wind.f.setTargetAtTime(600 + v * 22, t, .3); var sc = P.scrape || 0; N.scr.g.setTargetAtTime(.2 * sc, t, .03); N.scr2.g.setTargetAtTime(.28 * sc, t, .03); N.scr.f.setTargetAtTime(1700 + v * 45 + 250 * Math.sin(t * 23), t, .02); N.amb.g.setTargetAtTime(city ? .035 : .008, t, 1);
      // 지나가는 차 2대까지
      var cs = JRD.traffic.cars, a1 = null, a2 = null, d1 = 40, d2 = 40; for (i = 0; i < cs.length; i++) { if (cs[i].on === false || cs[i].v < .5) continue; d = Math.hypot(cs[i].x - P.x, cs[i].z - P.z); if (d < d1) { a2 = a1; d2 = d1; a1 = cs[i]; d1 = d; } else if (d < d2) { a2 = cs[i]; d2 = d; } }
      for (i = 0; i < 2; i++) { var q = i ? a2 : a1; d = i ? d2 : d1; N.pass[i].g.setTargetAtTime(q ? Math.min(.22, q.v * .16 / (4 + d)) * (1 - d / 40) * 3 : 0, t, .12); if (q) { set(N.pp[i], side(P, q.x, q.z)); N.pass[i].f.setTargetAtTime(300 + q.v * 26, t, .1); } }
      // 보행 신호음: 가까운 교차로(60m). 깜빡일 때는 멈춘다
      var SG = JRD.signals; if (SG && SG.ix.length) { var bi = -1, bd = 62; for (i = 0; i < SG.ix.length; i++) { T.sample(SG.ix[i].s, smp); d = Math.hypot(smp.x - P.x, smp.z - P.z); if (d < bd) { bd = d; bi = i; x = smp.x; z = smp.z; } }
        if (bi >= 0) { var ph = SG.phase(bi), vol = .34 * Math.pow(1 - bd / 62, 1.3), pn = side(P, x, z) * Math.min(1, bd / 12); if (ph) { d = due('ped', ph === 'main' ? 1.45 : 1.0); if (d) { V.alt = !V.alt; var nd = V.alt ? N.pL : N.pR; set(nd, Math.max(-.9, Math.min(.9, pn + (V.alt ? -.45 : .45)))); S[ph === 'main' ? 'kakko' : 'piyo'](C, nd, d, vol * (V.alt ? 1 : .72)); } } } }
      // 건널목 종·열차
      var W = JRD.WRail, X = !city && W && W.crossing ? W.crossing() : null; if (X) { T.sample(X.s, smp); d = Math.hypot(smp.x - P.x, smp.z - P.z); var st = W.state(), tr = 0;
        if (st.alarm && d < 170) { var k = due('kan', .46); if (k) { set(N.bell, side(P, smp.x, smp.z) * Math.min(1, d / 10)); S.kan(C, N.bell, k, .5 * Math.pow(1 - d / 170, 1.6)); } }
        if (st.train && d < 220) { var tx = st.x === undefined ? smp.x : st.x, tz = st.x === undefined ? smp.z : st.z; d = Math.hypot(tx - P.x, tz - P.z); tr = Math.max(0, 1 - d / 190); set(N.tp, side(P, tx, tz)); k = tr > .03 ? due('jt', .62) : 0; if (k) S.joint(C, N.tp, k, .75 * tr * tr); } N.train.g.setTargetAtTime(.32 * tr * tr, t, .15); }
      // 실제 거리 코스: 고가 위를 지나는 열차(world_real.js)
      var RT = T.real && JRD.WReal ? JRD.WReal.train : null; if (RT) { d = Math.hypot(RT.position.x - P.x, RT.position.z - P.z); tr = RT.visible ? Math.max(0, 1 - d / 130) : 0; if (tr > .03) { set(N.tp, side(P, RT.position.x, RT.position.z) * Math.min(1, d / 15)); k = due('jr', .62); if (k) S.joint(C, N.tp, k, .7 * tr * tr); } N.train.g.setTargetAtTime(.34 * tr * tr, t, .2); }
      // 구운 도시의 노면전차(traffic.js Tr.os)
      var OS = T.baked && JRD.traffic.os; if (OS) { var bc = null, b0 = 70; for (i = 0; i < OS.length; i++) if (OS[i].on && OS[i].tram) { d = Math.hypot(OS[i].x - P.x, OS[i].z - P.z); if (d < b0) { b0 = d; bc = OS[i]; } } tr = bc ? (1 - b0 / 70) * Math.min(1, bc.v / 4) : 0; if (tr > .03) { set(N.tp, side(P, bc.x, bc.z) * Math.min(1, b0 / 8)); k = due('tram', Math.max(.5, 5.2 / Math.max(2, bc.v))); if (k) S.joint(C, N.tp, k, .4 * tr * tr); } N.train.g.setTargetAtTime(.22 * tr * tr, t, .2); }
      // 새소리: 시골은 휘파람새·참새, 도시는 참새만 가끔
      if (V.bird === undefined) V.bird = t + 4; if (t > V.bird && !(JRD.SND && JRD.SND.night)) { var r = Math.random(), b = N.bird[r < .5 ? 0 : 1]; if (!city && Math.random() < .5) S.uguisu(C, b, t + .02, .12 + r * .1); else S.suzume(C, b, t + .02, .2); V.bird = t + (city ? 12 : 6) + Math.random() * 12; }
    } catch (e) { if (!A.err) A.err = String(e && e.stack || e); }
  };
  JRD.input.on('hit', function (k) { A.hits = (A.hits || 0) + 1; if (C && !A.muted && JRD.SND) JRD.SND.thump('bridge', .08 + .2 * k, true); });
  A.thump = function (k, g, front) { if (C && !A.muted && JRD.SND) JRD.SND.thump(k, g, front); };
  A.ctx = function () { return C; };
})();
