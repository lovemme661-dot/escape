// sound.js — JRD.SND: 엔진·차 소리와 동네 소리(audio.js 가 부른다). 소리 파일 없음: 모든 소리를 숫자로 계산해 짧은 버퍼로 만든 뒤 돌려 쓴다(달리는 중 발진기를 거의 안 만든다).
//   엔진 = 경차 3기통. 두 바퀴에 폭발 3번, 기통마다 세기·간격이 조금 달라 "도도도" 하는 결이 있다. 회전수는 재생 빠르기로, 배기관 울림은 고정 필터로.
//   동네: 논 = 개구리, 하늘 = 솔개, 마을 = 풍경(風鈴)·방송 스피커 차임(전통 가락 사쿠라 사쿠라), 강 = 물소리, 숲 = 바람, 상점가 = 새로 지은 가락 + 웅성거림, 도시 = 까마귀, 고가 밑 = 메아리.
//   PCM 함수(P.*)는 브라우저 없이도 돈다: node _test/pcm.js
(function () {
  'use strict';
  var root = typeof JRD === 'undefined' ? {} : JRD, N = root.SND = { night: false }, P = N.pcm = {}, SR = 22050, PI2 = Math.PI * 2;
  function rng(a) { return function () { a |= 0; a = a + 0x6D2B79F5 | 0; var t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  function buf(sec) { return new Float32Array(Math.round(sec * SR)); }
  function norm(d, pk) { var m = 0, i, s = 0; for (i = 0; i < d.length; i++) s += d[i]; s /= d.length; for (i = 0; i < d.length; i++) { d[i] -= s; m = Math.max(m, Math.abs(d[i])); } m = m ? pk / m : 0; for (i = 0; i < d.length; i++) d[i] *= m; return d; }
  // 끝과 처음이 이어지게(loop) 더하기
  function put(d, at, f, len, loop) { var a = Math.round(at * SR), n = Math.round(len * SR), i, k; for (i = 0; i < n; i++) { k = a + i; if (k >= d.length) { if (!loop) break; k %= d.length; } d[k] += f(i / SR, i / n); } }
  function reson(f, q) { var w = PI2 * f / SR, r = Math.exp(-w / (2 * q)), a = 2 * r * Math.cos(w), b = -r * r, g = 1 - r, y1 = 0, y2 = 0; return function (x) { var y = g * x + a * y1 + b * y2; y2 = y1; y1 = y; return y; }; }
  function lpf(f) { var k = 1 - Math.exp(-PI2 * f / SR), y = 0; return function (x) { return y += (x - y) * k; }; }

  // ── 엔진: 2400rpm 기준 24회전주기(1.2초) ──
  P.RPM = 2400;
  P.engine = function (noisy) { var cyc = 24, T = 60 / P.RPM * 2, d = buf(cyc * T), r = rng(5), c, k, cy = [1, .8, .91], ph = [0, .012, -.009], lp = lpf(noisy ? 5200 : 2600), i;
    for (c = 0; c < cyc; c++) for (k = 0; k < 3; k++) { var t0 = (c + k / 3 + ph[k] + .5 / 3 + (r() - .5) * .006) * T, A = cy[k] * (.94 + r() * .12), w = T / 3;
      if (noisy) put(d, t0, function (t, u) { return A * (r() * 2 - 1) * Math.pow(1 - u, 2.2) * Math.min(1, u * 14); }, w * .85, true);
      else put(d, t0, function (t, u) { var x = t / w; return A * (Math.min(1, x * 30) * Math.exp(-x * 11) - .3 * Math.exp(-Math.pow((x - .4) / .11, 2)) + (.34 * Math.sin(PI2 * x * 4) + .26 * Math.sin(PI2 * x * 7 + 1) + .16 * Math.sin(PI2 * x * 12)) * Math.exp(-x * 4.5)); }, w * 1.25, true); }
    for (i = 0; i < d.length * 2; i++) { var j = i % d.length, y = lp(d[j]); if (i >= d.length) d[j] = y; } return norm(d, .9); };

  // ── 논 개구리: 청개구리 "게게게" 여러 마리 + 맑은 "코로로로" ──
  P.frogs = function (seed) { var L = 7.3 + seed * 1.4, d = buf(L), r = rng(90 + seed), f, t, i;
    for (f = 0; f < 6; f++) { var c = 2450 + r() * 900, rate = 3.6 + r() * 1.3, pr = 88 + r() * 26, vol = .25 + Math.pow(r(), 2) * .75; t = r() * .9; while (t < L - .3) { var n = 4 + Math.floor(r() * 9); for (i = 0; i < n && t < L - .2; i++) { (function (a, c, pr, vol) { put(d, a, function (q, u) { var e = Math.sin(Math.PI * Math.min(1, u * 1.02)), g = Math.max(0, Math.sin(PI2 * pr * q)); g *= g; return vol * e * g * (Math.sin(PI2 * c * q) + .5 * Math.sin(PI2 * c * .5 * q + 1)); }, .125, true); })(t, c * (.99 + r() * .02), pr, vol); t += 1 / rate * (.94 + r() * .12); } t += .4 + r() * 1.5; } }
    for (f = 0; f < 3; f++) { var c2 = 1850 + r() * 420; t = r() * 3; while (t < L - 1) { var m = 7 + Math.floor(r() * 5); for (i = 0; i < m; i++) put(d, t + i * .078, (function (c, v) { return function (q, u) { return v * Math.sin(Math.PI * u) * Math.sin(PI2 * c * q * (1 + .03 * u)); }; })(c2, .3 * Math.sin(Math.PI * (i + 1) / (m + 1))), .058, true); t += 1.6 + r() * 2.4; } }
    return norm(d, .8); };

  // ── 솔개 "삐— 효로로로로" ──
  P.tobi = function () { var d = buf(2.5), ph = 0, i, t; for (i = 0; i < d.length; i++) { t = i / SR; var f, a; if (t < .62) { f = 2350 + 620 * Math.sin(Math.min(1, t / .5) * 1.57); a = Math.min(1, t / .08) * (t > .54 ? Math.max(.25, 1 - (t - .54) * 9) : 1); } else { var u = (t - .62) / 1.7, w = 8.2 + u * 2.4, s = Math.sin(PI2 * w * (t - .62)); f = 2880 - 820 * u + 210 * s; a = u < 1 ? (.55 + .45 * s) * Math.pow(1 - u, .8) * Math.min(1, u * 20 + .25) : 0; } ph += PI2 * f / SR; d[i] = a * (Math.sin(ph) + .1 * Math.sin(2 * ph)); } return norm(d, .8); };
  // ── 까마귀 "카— 카—" ──
  P.karasu = function (seed) { var r = rng(40 + seed), n = 2 + seed % 2, d = buf(.62 * n + .2), k; for (k = 0; k < n; k++) { var ph = 0, R1 = reson(1300, 3.2), R2 = reson(2250, 4), R3 = reson(620, 3), f0 = 505 + r() * 40; put(d, .02 + k * .6, function (t, u) { var f = f0 * (1 + .1 * Math.sin(Math.min(1, u * 2.4) * 1.57) - .2 * u); ph += f / SR; var x = (ph % 1) * 2 - 1, g = Math.min(1, u * 16) * Math.pow(1 - u, .7) * (.72 + .28 * Math.sin(PI2 * 68 * t)); x = (x * .8 + (r() * 2 - 1) * .5) * g; return R1(x) * 2.6 + R2(x) * 2.6 + R3(x) * .22; }, .4); } return norm(d, .8); };
  // ── 풍경 "치링": 유리·쇠 종의 어긋난 배음 ──
  P.furin = function (seed) { var r = rng(7 + seed), d = buf(3.4), f = [2380, 2790, 2110][seed % 3], hit = [0, .16 + r() * .1, .62 + r() * .3], k; for (k = 0; k < 3; k++) (function (A) { put(d, hit[k], function (t) { var a = Math.min(1, t / .002); return A * a * (Math.sin(PI2 * f * t) * Math.exp(-t * 2.1) + .5 * Math.sin(PI2 * f * 1.004 * t) * Math.exp(-t * 1.8) + .34 * Math.sin(PI2 * f * 2.71 * t) * Math.exp(-t * 5.5)); }, 2.4); })([1, .55, .7][k]); return norm(d, .8); };
  // ── 강물: 흐르는 잔 소리 + 돌에 부딪는 물방울 ──
  P.water = function () { var L = 6, d = buf(L), r = rng(77), a = reson(520, .9), b = reson(1500, 1.1), i, k; for (i = 0; i < d.length * 2; i++) { var x = r() * 2 - 1, t = i / SR, y = a(x) * 1.6 * (.8 + .2 * Math.sin(PI2 * t / 3)) + b(x) * .8 * (.75 + .25 * Math.sin(PI2 * t / 2 + 1)); if (i >= d.length) d[i - d.length] = y; } for (k = 0; k < 230; k++) (function (f, v) { put(d, r() * L, function (t) { return v * Math.sin(PI2 * f * t * (1 + t * 7)) * Math.exp(-t * 55) * Math.min(1, t * 900); }, .07, true); })(380 + r() * 900, .05 + r() * .13);
    var n = Math.round(.25 * SR), e = d.length; for (i = 0; i < n; i++) { var q = i / n; d[e - n + i] = d[e - n + i] * (1 - q) + d[0] * q * .6; } return norm(d, .8); };
  // ── 상점가 웅성거림: 말소리의 결만 있고 말은 없다 ──
  // 시계탑 종(비화성 배음, 길게 울림)과 노면전차 종
  function strike(L, f, H, dc) { var d = buf(L), i, k; for (k = 0; k < H.length; k++) for (i = 0; i < d.length; i++) d[i] += H[k][1] * Math.sin(6.28318 * f * H[k][0] * i / SR) * Math.exp(-i / SR * dc * (1 + k * .7)) * Math.min(1, i / 60) * Math.min(1, (d.length - i) / 800); return norm(d, .8); }
  P.bell = function () { return strike(4.5, 311, [[.5, .5], [1, 1], [1.19, .55], [1.5, .4], [2, .6], [2.6, .3], [3.1, .2], [4.2, .12]], .75); };
  P.ding = function () { return strike(1.1, 1170, [[1, 1], [2.1, .45], [2.9, .3], [4.3, .15]], 4.2); };
  P.crowd = function () { var L = 7, d = buf(L), r = rng(21), v; for (v = 0; v < 16; v++) { var f0 = v % 2 ? 175 + r() * 70 : 95 + r() * 45, t = r() * .5, vol = .3 + r() * .7; while (t < L - .1) { var n = 3 + Math.floor(r() * 8), k; for (k = 0; k < n && t < L; k++) { var len = .09 + r() * .11; (function (f, F1, F2, len) { var A = reson(F1, 6), B = reson(F2, 9), ph = 0; put(d, t, function (q, u) { ph += f * (1 + .06 * Math.sin(u * 3)) / SR; var x = ((ph % 1) * 2 - 1 + (r() - .5) * .25) * Math.sin(Math.PI * u); return vol * (A(x) + .55 * B(x)); }, len, true); })(f0 * (.9 + r() * .25), 330 + r() * 450, 900 + r() * 1200, len); t += len * (.95 + r() * .3); } t += .25 + r() * 1.2; } } return norm(d, .7); };

  // ── 가락 ── 음 = [시작 박, 길이 박, 반음(A4 = 0)]
  function score(s, beat) { var o = [], t = 0; s.split(' ').forEach(function (x) { var m = /^([A-G]#?|R)(\d?)(?::([\d.]+))?$/.exec(x), l = m[3] ? +m[3] : 1; if (m[1] !== 'R') o.push([t * beat, l * beat, { C: -9, 'C#': -8, D: -7, 'D#': -6, E: -5, F: -4, 'F#': -3, G: -2, 'G#': -1, A: 0, 'A#': 1, B: 2 }[m[1]] + (+m[2] - 4) * 12]); t += l; }); o.end = t * beat; return o; }
  function hz(n) { return 440 * Math.pow(2, n / 12); }
  // 마을 방송: 종소리 같은 음 + 먼 확성기(중간 소리만) + 산에 부딪혀 돌아오는 메아리 3번
  P.sakura = function () { var S = score('A4 A4 B4:2 A4 A4 B4:2 A4 B4 C5 B4 A4 B4:0.5 A4:0.5 F4:2 E4 C4 E4 F4 E4 E4:0.5 C4:0.5 B3:2', .56), d = buf(S.end + 4), i, h = lpf(2600), l = lpf(380), E = [[.31, .42], [.74, .26], [1.27, .15]], src;
    S.forEach(function (n) { var f = hz(n[2]); put(d, n[0] + .05, function (t) { return Math.min(1, t / .006) * (Math.sin(PI2 * f * t + 1.1 * Math.exp(-t * 4) * Math.sin(PI2 * f * 3 * t)) * Math.exp(-t * 1.5) + .35 * Math.sin(PI2 * f * 2 * t) * Math.exp(-t * 2.4)); }, Math.max(1.6, n[1] + 1.2)); });
    for (i = 0; i < d.length; i++) { var x = h(d[i]); d[i] = x - l(x) * .8; } src = d.slice(); E.forEach(function (e) { var o = Math.round(e[0] * SR), q = lpf(1500); for (i = o; i < d.length; i++) d[i] += q(src[i - o]) * e[1]; });
    for (i = 0; i < SR; i++) d[d.length - 1 - i] *= i / SR; return norm(d, .8); };
  // 상점가 배경 가락(이 게임을 위해 새로 지음): 마림바 같은 소리 + 낮은 받침음, 작은 스피커
  P.shop = function () { var B = .29, S = score('C5 R:0.5 E5:0.5 G5 E5 A5:1.5 G5:0.5 E5:2 D5 R:0.5 E5:0.5 G5 D5 E5:3 R C5 R:0.5 E5:0.5 G5 A5 C6:1.5 A5:0.5 G5:2 A5 G5:0.5 E5:0.5 D5 G4 C5:3 R F5 R:0.5 A5:0.5 C6 A5 G5:1.5 E5:0.5 C5:2 D5 R:0.5 F5:0.5 A5 F5 G5:3 R E5 R:0.5 G5:0.5 C6 G5 A5:1.5 G5:0.5 E5:2 D5 E5:0.5 D5:0.5 B4 D5 C5:3 R', B), b = score('C3:2 G3:2 A2:2 E3:2 D3:2 G3:2 C3:2 G2:2 C3:2 G3:2 F3:2 C3:2 D3:2 G3:2 C3:2 G2:2 F3:2 A3:2 C3:2 E3:2 D3:2 F3:2 G3:2 G2:2 C3:2 E3:2 F3:2 C3:2 G2:2 G3:2 C3:2 C3:2', B), d = buf(S.end), i, h = lpf(3400), l = lpf(300);
    S.forEach(function (n) { var f = hz(n[2]); put(d, n[0], function (t) { return Math.min(1, t / .003) * (Math.sin(PI2 * f * t) * Math.exp(-t * 6) + .3 * Math.sin(PI2 * f * 3.93 * t) * Math.exp(-t * 26)); }, .7, true); });
    b.forEach(function (n) { var f = hz(n[2] + 12); [0, B].forEach(function (o) { put(d, n[0] + o, function (t) { return (o ? .28 : .42) * Math.min(1, t / .005) * (Math.sin(PI2 * f * t) + .3 * Math.sin(PI2 * 2 * f * t)) * Math.exp(-t * 8); }, .5, true); }); });
    for (i = 0; i < d.length; i++) { var x = h(d[i]); d[i] = x - l(x) * .7; } return norm(d, .8); };
  // 시속 80km 를 넘으면 옛 경차에서 나던 "킨 콘"
  P.chime = function () { var d = buf(1.5); [[0, 1568], [.42, 1245]].forEach(function (q) { put(d, q[0], function (t) { return Math.min(1, t / .002) * (Math.sin(PI2 * q[1] * t) + .4 * Math.sin(PI2 * q[1] * 2.76 * t) * Math.exp(-t * 9)) * Math.exp(-t * 4.2); }, 1.05); }); return norm(d, .8); };
  // 노면 턱 "덜컹"
  P.thump = function () { var d = buf(.3), r = rng(3), a = reson(95, 4), b = reson(240, 3), c = reson(620, 1.6); put(d, 0, function (t, u) { var x = (r() * 2 - 1) * Math.exp(-t * 60); return a(x * 2 + (t < .002 ? 2 : 0)) * .9 + b(x * 2) * 6 + c(x * 2) * 7; }, .3); return norm(d, .9); };
  if (typeof JRD === 'undefined') { if (typeof module !== 'undefined') module.exports = N; return; }

  // ───────── 브라우저 쪽 ─────────
  var C = null, M = null, B = {}, G = {}, L = {}, rev = 850, wake = 0, day = true, prevZ = '', chimeT = 0, backT = 0, tun = 0, V = { wet: 0 }, hornO = null, fl = {};
  function ab(k, d) { var b = C.createBuffer(1, d.length, SR); b.getChannelData(0).set(d); return B[k] = b; }
  function gain(v, to) { var g = C.createGain(); g.gain.value = v; g.connect(to); return g; }
  function filt(type, f, q, to, db) { var b = C.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q; if (db) b.gain.value = db; b.connect(to); return b; }
  function pan(v, to) { var p = C.createStereoPanner ? C.createStereoPanner() : C.createGain(); if (p.pan) p.pan.value = v; p.connect(to); return p; }
  function loop(k, to, rate) { var s = C.createBufferSource(); s.buffer = B[k]; s.loop = true; if (rate) s.playbackRate.value = rate; s.connect(to); s.start(C.currentTime, Math.random() * B[k].duration * .9); return s; }
  // 한 번 울리기
  function shot(k, vol, p, rate, when, to) { if (!B[k] || vol < .004) return; var s = C.createBufferSource(), g = gain(vol, to || M), q = p ? pan(p, g) : g; s.buffer = B[k]; if (rate) s.playbackRate.value = rate; s.connect(q); s.start(when || C.currentTime + .01); }
  function to(p, v, t) { p.setTargetAtTime(v, C.currentTime, t); }
  // 준비된 반복음은 들릴 때만 돌린다(안 들리는 소리는 노드를 끊어 계산하지 않는다)
  function bed(k, vol, make) { var b = L[k]; if (vol > .002) { if (!B[k] && !B[k + '1']) return; if (!b) { b = L[k] = { g: gain(0, M) }; b.s = make(b.g); b.off = 0; } b.off = 0; if (Math.abs((b.v || 0) - vol) > .002) { b.v = vol; to(b.g.gain, vol, .7); } } else if (b) { if (b.v) { b.v = 0; to(b.g.gain, 0, .7); b.off = C.currentTime; } else if (C.currentTime - b.off > 5) { b.s.forEach(function (s) { try { s.stop(); } catch (e) {} s.disconnect(); }); b.g.disconnect(); L[k] = null; } } }

  N.start = function (c, m) { C = c; M = m; N.on = true;
    // 고가 밑·터널 메아리: 짧게 되돌아오는 소리 두 갈래
    G.echo = gain(0, M); var lp = filt('lowpass', 1700, .3, G.echo), d1 = C.createDelay(.3), d2 = C.createDelay(.3), fb = gain(.42, d1); d1.delayTime.value = .071; d2.delayTime.value = .117; d1.connect(d2); d1.connect(lp); d2.connect(lp); d2.connect(fb); G.send = gain(1, d1);
    ab('eng', P.engine(false)); ab('engN', P.engine(true)); ab('thump', P.thump());
    G.eng = gain(0, M); G.eng.connect(G.send); var bl = G.lp = filt('lowpass', 500, .5, G.eng), b1 = filt('peaking', 340, 1.4, bl, 6), b2 = filt('peaking', 150, 1.1, b1, 5); G.e1 = loop('eng', b2);
    G.engN = gain(0, G.eng); G.bp = filt('bandpass', 1500, .7, G.engN); G.e2 = loop('engN', G.bp);
    G.belt = C.createOscillator(); G.belt.type = 'triangle'; G.beltG = gain(0, M); G.belt.connect(G.beltG); G.belt.start();   // 무단변속기 벨트가 도는 가는 소리
    // 나머지는 화면이 멈추지 않게 하나씩 나눠 만든다
    var Q = [['frogs0', function () { return P.frogs(0); }], ['frogs1', function () { return P.frogs(1); }], ['water', P.water], ['tobi', P.tobi], ['furin0', function () { return P.furin(0); }], ['furin1', function () { return P.furin(1); }], ['karasu0', function () { return P.karasu(0); }], ['karasu1', function () { return P.karasu(1); }], ['chime', P.chime], ['bell', P.bell], ['ding', P.ding], ['shop', P.shop], ['crowd', P.crowd], ['sakura', P.sakura]];
    (function next() { var q = Q.shift(); if (!q) { N.ready = true; return; } try { ab(q[0], q[1]()); } catch (e) { N.err = String(e); } setTimeout(next, 30); })(); };
  // 노면 턱(feel.js 가 부른다)
  N.thump = function (k, g, front) { if (!C) return; var v = { joint: .8, bridge: .7, rail: .85, man: .5, patch: .32 }[k] || .4; shot('thump', v * Math.min(1, g * 5), 0, (k === 'rail' ? 1.3 : k === 'man' ? 1.45 : 1) * (front ? 1 : .88)); };
  // 경적: 누르는 동안 두 음이 함께(차 밖으로 울리는 높은 "빵")
  function horn(on) { if (on && !hornO) { var t = C.currentTime, g = C.createGain(), f = filt('peaking', 1900, 1, g, 7), a = [415, 494].map(function (h) { var o = C.createOscillator(); o.type = 'sawtooth'; o.frequency.value = h; o.connect(f); o.start(); return o; }); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.1, t + .012); g.connect(M); g.connect(G.send); hornO = { g: g, a: a, t: t }; }
    else if (!on && hornO) { var e = Math.max(C.currentTime, hornO.t + .13); hornO.g.gain.setValueAtTime(.1, e); hornO.g.gain.linearRampToValueAtTime(0, e + .05); hornO.a.forEach(function (o) { o.stop(e + .07); }); hornO = null; } }
  N.quiet = function () { if (C) horn(false); };

  var CROWD = { '도겐자카': .11, '시부야역 앞': .15, '메이지 거리': .07, '국도 246': .05, '센니치마에 거리': .13, '사카이스지': .08, '미도스지': .05, '나가호리 거리': .05, '역앞 거리': .11, '국도 36호': .13 };   // 구운 도시: 가게가 많은 길일수록 웅성거림
  function zoneOf(S) { var T = JRD.track; return S.zone || (T.city ? 'downtown' : 'paddy'); }
  N.update = function (S, throttle, dt, side) {
    if (!C) return; var t = C.currentTime, T = JRD.track, v = Math.abs(S.speed), z = zoneOf(S), rural = T.course === 'rural', th = S.thA === undefined ? (throttle ? 1 : 0) : S.thA, night = N.night = !!(T.baked && JRD.CITY && JRD.CITY.night), bk = T.baked; day = !night;
    // ── 엔진: 무단변속(CVT) — 밟으면 회전수가 먼저 오르고 속도가 따라온다
    var want = 850 + v * 56 + th * (1250 + v * 26) + (S.reversing ? 500 : 0); if (v < .5 && th < .1) want += Math.sin(t * 5.1) * 14; rev += (want - rev) * Math.min(1, dt * (want > rev ? 2.8 : 1.9)); N.rev = rev;
    var pr = rev / P.RPM; to(G.e1.playbackRate, pr, .03); to(G.e2.playbackRate, pr, .03); to(G.lp.frequency, 420 + rev * .16 + th * 900, .09); to(G.bp.frequency, 900 + rev * .25, .1);
    to(G.eng.gain, .135 + th * .125 + Math.min(.04, rev * .00001), .1); to(G.engN.gain, .1 + th * .5 * Math.min(1, rev / 3500), .1);
    to(G.belt.frequency, 240 + v * 52, .05); to(G.beltG.gain, v > 1 ? .0035 * Math.min(1, v / 7) * (1.5 - th) : 0, .15);
    // ── 메아리: 고가 밑
    var W = JRD.WReal, tr = W && T.real ? W.train : null, near = 0, dx, dz; if (tr) { dx = tr.userData.x - S.x; dz = tr.userData.z - S.z; near = Math.max(0, 1 - Math.sqrt(dx * dx + dz * dz) / 30); } var wet = z === 'under' || z === 'tunnel' ? .5 : z === '센니치마에 거리' || z === '국도 246' ? .32 : T.baked === 'tokyo' && (S.s > 430 && S.s < 460 || S.s > 592 && S.s < 682) ? .42 : near * .7; if (Math.abs(wet - V.wet) > .01) { V.wet = wet; to(G.echo.gain, wet, .25); }
    // ── 경적·후진음·속도 알림
    horn(!!JRD.input.horn); if (S.speed < -.2 || S.reversing) { if (t > backT) { backT = t + .78; var o = C.createOscillator(), g = gain(0, M); o.frequency.value = 1046; o.type = 'triangle'; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.05, t + .01); g.gain.setValueAtTime(.05, t + .36); g.gain.linearRampToValueAtTime(0, t + .39); o.connect(g); o.start(t); o.stop(t + .4); } } else backT = Math.min(backT, t + .1);
    if (v * 3.6 > 81 && t > chimeT) { chimeT = t + 2.4; shot('chime', .1); }
    // ── 동네
    if (t < wake) return; wake = t + .2; var q = Math.min(1, Math.max(.45, 1.15 - v / 26)), br = T.features.river, wd = 0; if (br && br.x !== undefined && T.features.bridge) { var b = T.features.bridge, m = (b.s0 + b.s1) / 2, ds = Math.abs(S.s - m); ds = Math.min(ds, T.length - ds); wd = Math.max(0, 1 - ds / (rural ? 130 : 90)); } if (z === 'riverside') wd = Math.max(wd, .4);
    bed('frogs', rural && (z === 'paddy' || z === 'river') ? (night ? .26 : .15) * q * (z === 'river' ? .5 : 1) : 0, function (g) { return [loop('frogs0', pan(-.65, g)), loop('frogs1', pan(.65, g))]; });
    bed('water', .2 * wd * wd * q, function (g) { return [loop('water', g)]; });
    var sh = z === 'shotengai', arc = bk === 'sapporo' ? Math.max(0, 1 - Math.abs(S.s - 160) / 75) : 0; bed('shop', !night ? (sh ? .1 * q : .08 * arc * q) : 0, function (g) { return [loop('shop', pan(-.3, filt('peaking', 1300, .8, g, 5)))]; });
    bed('crowd', bk ? (CROWD[z] || .03) * (night ? 1.25 : 1) * q : sh ? .18 * q : T.city && z === 'downtown' ? .055 * q : 0, function (g) { return [loop('crowd', pan(-.5, g)), loop('crowd', pan(.5, g), 1.07)]; });
    if (!N.ready) return;
    // 마을에 들어서면 한 번, 방송 스피커 차임
    if (z !== prevZ) { if (z === 'village' && day && !(V.saku > t)) { V.saku = t + 75; shot('sakura', .13, .35, 1, t + 1.5); V.fu = t + 6; } prevZ = z; }
    if (z === 'village' && t > (V.fu || 0)) { V.fu = t + 3.5 + Math.random() * 6; shot('furin' + (Math.random() < .5 ? 0 : 1), .035 + Math.random() * .04, Math.random() * 1.4 - .7, .97 + Math.random() * .08); }
    // 삿포로 시계탑: 앞을 지날 때 종 한 번. 노면전차: 가까이서 움직이면 종 두 번
    if (bk === 'sapporo') { if (day && S.s > 740 && S.s < 830 && t > (V.clk || 0)) { V.clk = t + 60; shot('bell', .34, -.6); }
      var O = JRD.traffic.os || [], i, c, bd = 42, bc = null; for (i = 0; i < O.length; i++) { c = O[i]; if (!c.on || !c.tram) continue; dx = Math.hypot(c.x - S.x, c.z - S.z); if (dx < bd) { bd = dx; bc = c; } } if (bc && bc.v > .5 && t > (V.trm || 0)) { V.trm = t + 22; for (i = 0; i < 2; i++) shot('ding', .2 * (1 - bd / 50), side ? side(S, bc.x, bc.z) : 0, 1, t + .02 + i * .34); } }
    if (day && t > (V.sky || (V.sky = t + 7))) { V.sky = t + (rural ? 13 : 19) + Math.random() * 16; var K = JRD.AMB && JRD.AMB.bird ? JRD.AMB.bird(S) : null, pn = K && side ? side(S, K.x, K.z) : Math.random() - .5; if (rural) { if (z !== 'village') shot('tobi', .1, pn, .95 + Math.random() * .1); else shot('karasu0', .06, pn); } else shot('karasu' + (Math.random() < .5 ? 0 : 1), .075, pn, .94 + Math.random() * .12); }
  };
})();
