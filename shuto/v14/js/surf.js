// surf.js — JRD.SURF: 표면 재질(타일·기와·판자·블록담·아스팔트…). 드로콜 0 증가.
// 원리: 256² 회색 무늬 여러 장을 텍스처 배열 1개에 담고, 정점마다 재질 번호(surf)를 준다. mat.vc 셰이더가 정점색 × 무늬를 그린다.
//       UV 는 셰이더가 위치·법선에서 만든다(벽: 가로 = 벽을 따라, 세로 = 높이 / 지붕: 세로 = 물매 방향 / 바닥: 월드 xz). 모델 쪽은 uv 를 안 만든다.
// 쓰기: B.surf(JRD.SURF.kawara); B.box(...); …; B.surf(0);     // 0 = 무늬 없음. 색은 지금처럼 정점색으로 준다(무늬 평균 밝기 = 1)
//       glass / paint 는 무늬 대신 하늘 반사(창유리·차 도장).
// WebGL2 가 아니면 무늬 없이 예전처럼 나온다.
(function () {
  'use strict';
  var S = JRD.SURF = {}, L = [], N = 256;
  // 이름, 한 장이 덮는 실제 크기(m) 가로·세로, 바닥용인지, 그리기(c, r)
  function def(name, w, h, ground, f) { L.push({ w: w, h: h, g: ground, f: f }); S[name] = L.length; }
  function g(v, a) { v = Math.max(0, Math.min(255, v)) | 0; return 'rgba(' + v + ',' + v + ',' + v + ',' + (a === undefined ? 1 : a) + ')'; }
  function fill(c, v) { c.fillStyle = g(v); c.fillRect(0, 0, N, N); }
  // 이어 붙여도 표 안 나는 얼룩
  function blots(c, r, n, r0, r1, v0, v1, a) { for (var i = 0; i < n; i++) { var x = r() * N, y = r() * N, R = r0 + r() * (r1 - r0), v = v0 + r() * (v1 - v0);
    for (var ox = -N; ox <= N; ox += N) for (var oy = -N; oy <= N; oy += N) { if (x + ox + R < 0 || x + ox - R > N || y + oy + R < 0 || y + oy - R > N) continue;
      var G = c.createRadialGradient(x + ox, y + oy, 0, x + ox, y + oy, R); G.addColorStop(0, g(v, a)); G.addColorStop(1, g(v, 0)); c.fillStyle = G; c.fillRect(x + ox - R, y + oy - R, 2 * R, 2 * R); } } }
  function speck(c, r, n, v0, v1, s) { for (var i = 0; i < n; i++) { c.fillStyle = g(v0 + r() * (v1 - v0), .55); var q = 1 + r() * s; c.fillRect(r() * N, r() * N, q, q); } }
  function bricks(c, r, nx, ny, gap, mortar, v, dv, stagger) { fill(c, mortar); var w = N / nx, h = N / ny, i, j;
    for (j = 0; j < ny; j++) for (i = -1; i <= nx; i++) { var k = v + (((i + nx) % nx * 7 + j * 13 + ((i + nx) % nx) * j * 3) % 11 / 10 - .5) * 2 * dv, x = (i + (stagger && j % 2 ? .5 : 0)) * w; c.fillStyle = g(k); c.fillRect(x + gap / 2, j * h + gap / 2, w - gap, h - gap); } }
  // ── 벽 ──
  def('tile', 1.28, 1.28, 0, function (c, r) { bricks(c, r, 12, 24, 2, 150, 206, 16, false); });                          // 맨션·빌딩 외벽 타일(45二丁)
  def('tileBig', 2.4, 2.4, 0, function (c, r) { bricks(c, r, 4, 8, 2, 158, 204, 8, false); blots(c, r, 14, 20, 60, 150, 240, .12); });   // 큰 판 타일·석재
  def('siding', 1.82, 1.82, 0, function (c, r) { bricks(c, r, 3, 12, 2.5, 160, 206, 9, true); });                             // 窯業系 사이딩(집 외벽)
  def('mortar', 3, 3, 0, function (c, r) { fill(c, 200); speck(c, r, 5000, 165, 235, 1.5); blots(c, r, 26, 20, 70, 160, 235, .16); }); // 뿜칠 모르타르
  def('concrete', 3.6, 3.6, 0, function (c, r) { fill(c, 202); blots(c, r, 40, 16, 80, 150, 240, .16); c.fillStyle = g(160); c.fillRect(0, 0, N, 2); c.fillRect(0, N / 2, N, 1.5); c.fillRect(0, 0, 2, N);
    for (var i = 0; i < 4; i++) for (var j = 0; j < 4; j++) { c.fillStyle = g(140); c.beginPath(); c.arc(32 + i * 64, 32 + j * 64, 2.2, 0, 7); c.fill(); } });    // 노출 콘크리트(거푸집 자국)
  def('board', 1.44, 2.9, 0, function (c, r) { for (var i = 0; i < 8; i++) { c.fillStyle = g(188 + r() * 34); c.fillRect(i * 32, 0, 32, N); for (var k = 0; k < 7; k++) { c.fillStyle = g(150 + r() * 80, .3); c.fillRect(i * 32 + r() * 30, 0, 1, N); } c.fillStyle = g(110); c.fillRect(i * 32, 0, 2, N); c.fillStyle = g(235, .6); c.fillRect(i * 32 + 2, 0, 1.5, N); } }); // 세로 판자(焼杉)
  def('block', 1.6, .8, 0, function (c, r) { bricks(c, r, 4, 4, 3, 152, 204, 9, true); speck(c, r, 3500, 160, 230, 1.6); });      // 블록담(CB 400×200)
  def('trutan', 1.0, 2, 0, function (c) { for (var x = 0; x < N; x++) { c.fillStyle = g(198 + 40 * Math.sin(x / N * 2 * Math.PI * 10)); c.fillRect(x, 0, 1, N); } });  // 골함석
  def('shutter', 2, .8, 0, function (c) { for (var y = 0; y < N; y++) { c.fillStyle = g(200 + 34 * Math.sin(y / N * 2 * Math.PI * 8)); c.fillRect(0, y, N, 1); } });    // 셔터 살
  // ── 지붕 ── (v 가 커지는 쪽 = 용마루 쪽. 캔버스 아래 = v 0 = 처마 쪽)
  def('kawara', 2.12, 1.88, 0, function (c, r) { var nx = 8, ny = 8, w = N / nx, h = N / ny; for (var j = 0; j < ny; j++) for (var i = 0; i < nx; i++) { var t = r() * 20 - 10; for (var x = 0; x < w; x++) { var u = x / w, a = u < .62 ? 186 + 34 * Math.sin((u / .62 - .5) * 2.2) : 190 + 60 * Math.sin((u - .62) / .38 * Math.PI);
      var G = c.createLinearGradient(0, j * h, 0, (j + 1) * h); G.addColorStop(0, g(a + t - 34)); G.addColorStop(.35, g(a + t)); G.addColorStop(.86, g(a + t + 12)); G.addColorStop(.87, g(92)); G.addColorStop(1, g(108)); c.fillStyle = G; c.fillRect(i * w + x, j * h, 1.2, h); } } }); // 산와(桟瓦): 물결 + 단마다 그림자
  def('metal', 1.82, 1.82, 0, function (c, r) { fill(c, 204); blots(c, r, 12, 30, 80, 180, 225, .15); for (var i = 0; i < 4; i++) { c.fillStyle = g(130); c.fillRect(i * 64 + 5, 0, 3, N); c.fillStyle = g(240); c.fillRect(i * 64, 0, 5, N); } });  // 금속 기와가락(立平)
  def('slate', 1.82, 1.82, 0, function (c, r) { bricks(c, r, 4, 10, 1.6, 135, 202, 16, true); });                              // 평판 슬레이트
  // ── 바닥 ──
  def('asphalt', 4.4, 4.4, 1, function (c, r) { fill(c, 196); blots(c, r, 30, 18, 60, 170, 222, .14); speck(c, r, 15000, 128, 250, .9); speck(c, r, 900, 230, 255, 1.1); });   // 골재 알갱이가 보이는 아스팔트. 넓은 얼룩은 셰이더가 만든다
  def('paving', 1.2, 1.2, 1, function (c, r) { bricks(c, r, 4, 4, 2.5, 158, 204, 12, false); speck(c, r, 1500, 170, 230, 1.2); });  // 보도 평판 300각
  def('grass', 3.2, 3.2, 1, function (c, r) { fill(c, 150); blots(c, r, 70, 8, 34, 96, 214, .4);   // 풀밭: 짧은 풀잎이 겹겹(아래 어둡고 위 밝게) + 포기 사이 그늘
    for (var i = 0; i < 7000; i++) { var x = r() * N, y = r() * N, t = i / 7000, a = r() * 6.28, l = 4 + r() * 7; c.strokeStyle = g(112 + t * 92 + r() * 46, .62); c.lineWidth = 1 + r() * .7; for (var ox = -N; ox <= N; ox += N) for (var oy = -N; oy <= N; oy += N) { if (x + ox < -12 || x + ox > N + 12 || y + oy < -12 || y + oy > N + 12) continue; c.beginPath(); c.moveTo(x + ox, y + oy); c.quadraticCurveTo(x + ox + Math.cos(a) * l * .5, y + oy + Math.sin(a) * l * .5 - 2, x + ox + Math.cos(a) * l, y + oy + Math.sin(a) * l); c.stroke(); } } });
  def('soil', 3, 3, 1, function (c, r) { fill(c, 200); blots(c, r, 40, 8, 40, 150, 240, .25); speck(c, r, 4200, 130, 250, 2.2); });     // 흙·자갈
  // ── 식물 ──
  def('leaf', 1.15, 1.15, 0, function (c, r) { fill(c, 118); for (var i = 0; i < 3400; i++) { var x = r() * N, y = r() * N, v = 112 + i / 3400 * 78 + r() * 50, q = 4 + r() * 3.4; c.fillStyle = g(v, .85); for (var ox = -N; ox <= N; ox += N) if (x + ox > -9 && x + ox < N + 9) { c.save(); c.translate(x + ox, y); c.rotate(r() * 6.3); c.beginPath(); c.ellipse(0, 0, q, q * .5, 0, 0, 7); c.fill(); c.restore(); } } }); // 산울타리·수관 잎
  // ── 건물 면 그림(v2.5) ── 색이 있는 무늬. 창·가게 안쪽을 도형 대신 그림 한 장으로. 벽 부분은 밝은 회색(정점색이 벽 색), 유리 부분은 mask 로 하늘이 비친다.
  //    면 왼쪽 아래에 맞춰 붙이려면 번호 대신 S.at(번호, x, y, z, nx, nz) 를 쓴다(소수부에 시작 위치를 숨긴다).
  var MK = null; S.PB = L.length + 1;
  function pic(name, w, h, f) { def(name, w, h, 0, function (c, r) { MK.fillStyle = '#000'; MK.fillRect(0, 0, N, N); var X = N / w, Y = N / h; f(r, function (x, y, a, b, col) { c.fillStyle = typeof col === 'number' ? g(col) : col; c.fillRect(x * X, N - (y + b) * Y, a * X, b * Y); }, function (x, y, a, b, k) { MK.fillStyle = g(255 * k); MK.fillRect(x * X, N - (y + b) * Y, a * X, b * Y); }, c); }); L[L.length - 1].pic = 1; }
  function rgb(R, G, B, k) { k = (k || 1) / 1.433; return 'rgb(' + (R * k | 0) + ',' + (G * k | 0) + ',' + (B * k | 0) + ')'; }
  var BL = [[214, 210, 198], [196, 204, 206], [226, 222, 210], [186, 180, 164]];
  // 유리 한 칸: 어두운 안쪽 + 천장등 + 가끔 블라인드
  function pane(r, R, M, x, y, w, h) { var k = .8 + r() * .5, q = r(), b; R(x, y, w, h, rgb(52, 66, 76, k)); R(x, y, w, h * .34, rgb(38, 48, 55, k)); if (r() < .45) R(x + w * .1, y + h * .8, w * .8, .07, rgb(206, 206, 190)); M(x, y, w, h, 1);
    if (q < .34) { b = h * (q < .08 ? .95 : .2 + r() * .35); R(x, y + h - b, w, b, rgb.apply(null, BL[r() * 4 | 0].concat(.58))); M(x, y + h - b, w, b, .55); } R(x, y + h - .09, w, .09, rgb(20, 25, 29)); }
  pic('fPair', 6.4, 7.2, function (r, R, M) { var f, i, j, y; R(0, 0, 6.4, 7.2, 178); for (f = 0; f < 2; f++) { y = f * 3.6; R(0, y + 3.52, 6.4, .05, 150); for (i = 0; i < 2; i++) { var x = i * 3.2 + .45; R(x - .08, y + .82, 2.46, 2.04, 118); R(x - .14, y + .72, 2.58, .12, 206); for (j = 0; j < 2; j++) pane(r, R, M, x + .02 + j * 1.15, y + .92, 1.09, 1.86); } } });      // 두 짝 창
  pic('fBand', 6.4, 7.2, function (r, R, M) { var f, i, y; R(0, 0, 6.4, 7.2, 178); for (f = 0; f < 2; f++) { y = f * 3.6; for (i = 0; i < 4; i++) R(i * 1.6, y, .02, 3.6, 158); R(0, y + .84, 6.4, 1.98, 104); R(0, y + .76, 6.4, .1, 208); R(0, y + 2.82, 6.4, .1, 146); for (i = 0; i < 4; i++) pane(r, R, M, i * 1.6 + .035, y + .92, 1.53, 1.86); } });      // 가로 띠창
  pic('fCurt', 6.4, 7.2, function (r, R, M) { var f, i, y; R(0, 0, 6.4, 7.2, 138); for (f = 0; f < 2; f++) { y = f * 3.6; for (i = 0; i < 4; i++) { R(i * 1.6 + .04, y + .05, 1.52, .85, rgb(70, 86, 95)); M(i * 1.6 + .04, y + .05, 1.52, .85, .8); pane(r, R, M, i * 1.6 + .04, y + .97, 1.52, 2.58); } } });      // 유리 커튼월
  pic('fFin', 6.4, 7.2, function (r, R, M) { var f, i, y; for (f = 0; f < 2; f++) { y = f * 3.6; R(0, y, 6.4, 3.6, 128); for (i = 0; i < 4; i++) pane(r, R, M, i * 1.6 + .5, y + .55, 1.1, 2.85); } for (i = 0; i < 4; i++) { R(i * 1.6, 0, .42, 7.2, 186); R(i * 1.6 + .42, 0, .08, 7.2, 84); R(i * 1.6, 0, .04, 7.2, 208); } });      // 세로 기둥 사이 창
  // 먼 건물용(v2.9): 8칸 × 4층을 한 장에. 멀리서 얼룩덜룩하지 않게 칸마다 밝기 차이를 작게, 블라인드는 드물고 옅게
  function tp(r, R, M, x, y, w, h) { var k = .9 + r() * .2; R(x, y, w, h, rgb(66, 82, 93, k)); R(x, y + h * .62, w, h * .38, rgb(74, 91, 103, k)); if (r() < .16) R(x, y + h * .6, w, h * .4, rgb(112, 120, 122, k)); M(x, y, w, h, 1); }
  pic('tGlass', 12.8, 14.4, function (r, R, M) { var f, i; R(0, 0, 12.8, 14.4, rgb(104, 118, 126)); for (f = 0; f < 4; f++) for (i = 0; i < 8; i++) { R(i * 1.6 + .06, f * 3.6 + .06, 1.48, .84, rgb(80, 97, 108)); M(i * 1.6 + .06, f * 3.6 + .06, 1.48, .84, .7); tp(r, R, M, i * 1.6 + .06, f * 3.6 + .96, 1.48, 2.58); } });
  pic('tFin', 12.8, 14.4, function (r, R, M) { var f, i; R(0, 0, 12.8, 14.4, 150); for (f = 0; f < 4; f++) for (i = 0; i < 8; i++) tp(r, R, M, i * 1.6 + .45, f * 3.6 + .7, 1.15, 2.7); for (i = 0; i < 8; i++) { R(i * 1.6, 0, .4, 14.4, 184); R(i * 1.6 + .4, 0, .07, 14.4, 112); } });
  pic('tGrid', 12.8, 14.4, function (r, R, M) { var f, i; R(0, 0, 12.8, 14.4, 178); for (f = 0; f < 4; f++) { R(0, f * 3.6, 12.8, .07, 156); for (i = 0; i < 8; i++) { R(i * 1.6 + .24, f * 3.6 + .98, 1.12, 1.76, 118); tp(r, R, M, i * 1.6 + .28, f * 3.6 + 1.02, 1.04, 1.64); } } });
  pic('tBand', 12.8, 14.4, function (r, R, M) { var f, i; R(0, 0, 12.8, 14.4, 178); for (f = 0; f < 4; f++) { R(0, f * 3.6 + .9, 12.8, 1.96, 112); R(0, f * 3.6 + .82, 12.8, .1, 198); for (i = 0; i < 8; i++) tp(r, R, M, i * 1.6 + .04, f * 3.6 + .98, 1.52, 1.82); } });
  // 가게 안쪽 6×3.4m: 바닥·뒷벽·천장등 + 물건, 앞에 1.2m 칸 새시와 문
  S.PS = L.length + 1;
  function room(r, R, M, wall, floor, lamp) { var i; R(0, 0, 6, 3.4, rgb.apply(null, wall)); for (i = 0; i < 6; i++) R(0, 2.5 + i * .15, 6, .15, rgb(wall[0], wall[1], wall[2], .92 - i * .07)); R(0, 0, 6, .55, rgb.apply(null, floor)); R(0, .5, 6, .06, rgb(floor[0], floor[1], floor[2], .6)); for (i = 0; i < lamp; i++) R((i + .22) * 6 / lamp, 2.24, 6 / lamp * .56, .1, rgb(255, 250, 232)); M(0, 0, 6, 3.4, .42); }
  function sash(r, R, M, col, dr) { var i; for (i = 0; i <= 5; i++) { R(i * 1.2 - .035, 0, .07, 3.4, rgb.apply(null, col)); M(i * 1.2 - .035, 0, .07, 3.4, 0); } R(0, 3.3, 6, .1, rgb.apply(null, col)); R(0, 2.42, 6, .06, rgb.apply(null, col)); R(0, 0, 6, .1, rgb.apply(null, col)); R(dr * 1.2 + 1.1, .85, .03, .6, rgb(225, 225, 220)); R(dr * 1.2 + 1.27, .85, .03, .6, rgb(225, 225, 220)); }
  function person(R, x, k, a, b) { R(x, .3, .26, .8, rgb.apply(null, b)); R(x - .06, 1.0, .38, .52, rgb.apply(null, a)); R(x + .03, 1.53, .2, .2, rgb(214, 180, 152)); R(x + .02, 1.65, .22, .1, rgb(52, 40, 34)); }
  var GD = [[206, 84, 66], [232, 190, 78], [96, 148, 186], [120, 164, 104], [236, 230, 214], [196, 120, 148], [226, 142, 70], [104, 112, 150]];
  pic('sGoods', 6, 3.4, function (r, R, M) { var i, j, x; room(r, R, M, [226, 224, 212], [196, 192, 180], 4); for (i = 0; i < 4; i++) { x = .12 + i * 1.5; R(x, .45, 1.26, 1.75, rgb(168, 164, 152)); for (j = 0; j < 5; j++) { R(x + .03, .5 + j * .34, 1.2, .05, rgb(238, 236, 228)); for (var k = 0; k < 9; k++) { var q = GD[r() * 8 | 0], h = .14 + r() * .13; R(x + .05 + k * .13, .55 + j * .34, .115, h, rgb(q[0], q[1], q[2], .75 + r() * .3)); } } } person(R, 2.95, 1, [78, 104, 140], [52, 54, 62]); R(4.9, .3, 1, .72, rgb(150, 110, 78)); sash(r, R, M, [196, 200, 200], 2); });
  pic('sWear', 6, 3.4, function (r, R, M) { var i, k, q, h; room(r, R, M, [208, 196, 178], [150, 122, 92], 6); for (i = 0; i < 2; i++) { R(.3 + i * 3.6, 1.68, 1.8, .04, rgb(70, 66, 62)); for (k = 0; k < 11; k++) { q = GD[r() * 8 | 0]; h = .62 + r() * .22; R(.36 + i * 3.6 + k * .16, 1.66 - h, .135, h, rgb(q[0] * .5 + 90, q[1] * .5 + 84, q[2] * .5 + 78, .8 + r() * .2)); } } [[2.45, [58, 68, 88], [196, 186, 166]], [3.2, [220, 210, 190], [70, 74, 84]]].forEach(function (p) { R(p[0] - .16, .3, .6, .14, rgb(240, 238, 230)); R(p[0], .44, .26, .8, rgb.apply(null, p[2])); R(p[0] - .06, 1.18, .38, .56, rgb.apply(null, p[1])); R(p[0] + .05, 1.78, .17, .22, rgb(232, 224, 212)); }); sash(r, R, M, [54, 56, 58], 2); });
  pic('sCafe', 6, 3.4, function (r, R, M) { var i; room(r, R, M, [134, 98, 70], [104, 78, 58], 0); R(0, 1.9, 6, .05, rgb(92, 66, 46)); for (i = 0; i < 5; i++) { R(.5 + i * 1.15, 2.35, .02, 1, rgb(50, 40, 34)); R(.36 + i * 1.15, 2.12, .3, .24, rgb(255, 226, 160)); } R(3.7, .3, 2.2, .85, rgb(176, 130, 86)); R(3.65, 1.12, 2.3, .07, rgb(226, 196, 150)); R(3.9, 1.35, 1.7, .5, rgb(46, 52, 48)); for (i = 0; i < 4; i++) R(4, 1.43 + i * .1, .6 + r() * .8, .03, rgb(220, 216, 200)); for (i = 0; i < 2; i++) { R(.35 + i * 1.6, .85, .9, .06, rgb(214, 180, 134)); R(.75 + i * 1.6, .3, .07, .55, rgb(60, 48, 40)); person(R, .15 + i * 1.75, 1, GD[i * 3 + 2], [60, 60, 66]); } sash(r, R, M, [66, 50, 40], 2); });
  pic('sLobby', 6, 3.4, function (r, R, M) { var i; room(r, R, M, [190, 180, 164], [146, 142, 134], 3); for (i = 1; i < 6; i++) R(i, .55, .02, 2.2, rgb(160, 150, 134)); R(.7, .5, 1.5, .55, rgb(110, 84, 62)); R(.65, 1.03, 1.6, .06, rgb(226, 220, 208)); person(R, 1.25, 1, [60, 70, 96], [50, 50, 56]); for (i = 0; i < 2; i++) { R(3.7 + i * 1.1, .55, .85, 1.75, rgb(120, 124, 126)); R(3.77 + i * 1.1, .55, .71, 1.66, rgb(186, 190, 192)); R(4.12 + i * 1.1, .55, .02, 1.66, rgb(96, 98, 100)); } R(2.75, .5, .36, .3, rgb(216, 212, 204)); R(2.65, .8, .56, .75, rgb(84, 122, 74)); sash(r, R, M, [150, 154, 156], 2); });
  S.at = function (k, x, y, z, nx, nz) { var d = L[k - 1], u = -(x * nz - z * nx) / d.w, v = -(y + (S.dy || 0)) / d.h; u -= Math.floor(u); v -= Math.floor(v); u = Math.min(255, Math.round(u * 256) % 256); v = Math.min(255, Math.round(v * 256) % 256); return k + (u + (v + .5) / 256) / 512; };
  var NL = L.length; S.glass = 40; S.paint = 41; S.water = 42; S.rice = 43; S.field = 44;   // water: 잔잔한 물(픽셀마다 하늘 반사) / rice: 모 심은 논(물 + 비스듬히 볼수록 초록이 덮는다)
   S.count = NL;

  // 물 판(강): 정점색(물속 바닥빛)과 재질 번호를 채운다
  S.waterGeo = function (g, c) { var n = g.attributes.position.count, k = JRD.W.rgb(c || 0x59655c), a = new Float32Array(n * 3), i; for (i = 0; i < n; i++) { a[i * 3] = k[0]; a[i * 3 + 1] = k[1]; a[i * 3 + 2] = k[2]; } g.setAttribute('color', new THREE.BufferAttribute(a, 3)); g.setAttribute('surf', new THREE.BufferAttribute(new Float32Array(n).fill(S.water), 1)); return g; };
  S.uni = { surfTex: { value: null }, surfScale: { value: null }, uCam: { value: null } };
  S.init = function () {
    if (S.on !== undefined) return; S.on = false;
    try { if (!document.createElement('canvas').getContext('webgl2')) return; } catch (e) { return; }
    var cv = document.createElement('canvas'); cv.width = cv.height = N; var cm = document.createElement('canvas'); cm.width = cm.height = N; MK = cm.getContext('2d', { willReadFrequently: true }); var c = cv.getContext('2d', { willReadFrequently: true }), out = new Uint8Array(N * N * 4 * NL), sc = [], i, k, y, x;
    for (k = 0; k < NL; k++) { L[k].f(c, JRD.rng(77 + k * 31)); var d = c.getImageData(0, 0, N, N).data, m = 0, o = k * N * N * 4;
      if (L[k].pic) { var dm = MK.getImageData(0, 0, N, N).data; for (y = 0; y < N; y++) for (x = 0; x < N; x++) { var s1 = ((N - 1 - y) * N + x) * 4, q1 = o + (y * N + x) * 4; out[q1] = d[s1]; out[q1 + 1] = d[s1 + 1]; out[q1 + 2] = d[s1 + 2]; out[q1 + 3] = 255 - dm[s1]; } sc.push(new THREE.Vector3(1 / L[k].w, 1 / L[k].h, 0)); continue; }
      for (i = 0; i < d.length; i += 4) m += d[i]; m /= N * N; m = 178 / m;   // 평균을 178(셰이더에서 ×1.433 = 1)로 맞춘다
      for (y = 0; y < N; y++) for (x = 0; x < N; x++) { var v = Math.min(255, d[((N - 1 - y) * N + x) * 4] * m), q = o + (y * N + x) * 4; out[q] = out[q + 1] = out[q + 2] = v; out[q + 3] = 255; }
      sc.push(new THREE.Vector3(1 / L[k].w, 1 / L[k].h, L[k].g)); }
    var t = new THREE.DataTexture2DArray(out, N, N, NL); t.format = THREE.RGBAFormat; t.type = THREE.UnsignedByteType; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = JRD.Q.name === 'low' ? 1 : JRD.Q.name === 'mid' ? 2 : 4; t.needsUpdate = true;
    S.uni.surfTex.value = t; S.uni.surfScale.value = sc; S.on = true;
  };
  // 재질에 무늬·반사를 붙인다(onBeforeCompile 안에서 부른다)
  S.patch = function (sh) {
    if (!S.on) return; sh.uniforms.surfTex = S.uni.surfTex; sh.uniforms.surfScale = S.uni.surfScale; if (!S.uni.uCam.value) S.uni.uCam.value = new THREE.Vector3(); sh.uniforms.uCam = S.uni.uCam;
    // r128 은 Lambert 재질에 cameraPosition 을 안 넘긴다(늘 0) → 뷰 행렬에서 구한다
    sh.vertexShader = 'uniform vec3 uCam;\nattribute float surf;\nuniform vec3 surfScale[' + NL + '];\nvarying vec3 vSurf;\nvarying vec4 vRef;\n' + sh.vertexShader.replace('#include <begin_vertex>', [
      '#include <begin_vertex>', '{ vSurf = vec3(0.); vRef = vec4(0.);',
      '  if (surf > 41.5) { vRef.xyz = (modelMatrix * vec4(position, 1.)).xyz - uCam; vSurf = vec3(position.xz, surf); }',
      '  else if (surf > 39.5) { vec3 wp = (modelMatrix * vec4(position, 1.)).xyz, wn = normalize(mat3(modelMatrix) * normal), vd = normalize(wp - uCam);',
      '    vRef = vec4(reflect(vd, wn), pow(1. - clamp(abs(dot(vd, wn)), 0., 1.), 3.)); vSurf.z = surf; }',
      '  else if (surf > .5) { float sk = floor(surf + .0001); int k = int(sk - .5); vec3 q = surfScale[k]; vec3 T = vec3(normal.z, 0., -normal.x); float l = length(T);',
      '    if (q.z > .5 || l < .1) vSurf.xy = position.xz * q.xy; else { T /= l; vSurf.xy = vec2(dot(position, T), dot(position, cross(normal, T))) * q.xy; } vSurf.z = sk; if (sk > ' + (S.PB - .5) + ') { float ph = (surf - sk) * 512., pu = floor(ph); vSurf.xy += vec2(pu, floor((ph - pu) * 256.)) / 256.; vec3 wn = normalize(mat3(modelMatrix) * normal), vd = normalize((modelMatrix * vec4(position, 1.)).xyz - uCam); vRef = vec4(reflect(vd, wn), pow(1. - clamp(abs(dot(vd, wn)), 0., 1.), 3.)); } } }'].join('\n'));
    sh.fragmentShader = 'precision mediump sampler2DArray;\nuniform sampler2DArray surfTex;\nvarying vec3 vSurf;\nvarying vec4 vRef;\nvec4 sPic = vec4(0., 0., 0., 1.);\n' + sh.fragmentShader
      .replace('#include <color_fragment>', '#include <color_fragment>\n  vec2 sdx = dFdx(vSurf.xy), sdy = dFdy(vSurf.xy); if (vSurf.z > .5 && vSurf.z < 39.) { float ly = floor(vSurf.z - .5), tx = 1.;\n' +
        // 창·가게 그림만 비스듬히 봐도 또렷하게(비등방) 읽는다. 회색 무늬(아스팔트·타일…)는 크기를 직접 정해 한 번만 읽고, 무늬가 뭉개질 만큼 멀면(평균 = 1) 아예 안 읽는다
        '    if (ly > ' + (S.PB - 1.5) + ') { vec4 t4 = texture(surfTex, vec3(vSurf.xy, ly)); tx = t4.r * 1.433; diffuseColor.rgb *= t4.rgb * 1.433; sPic = vec4(diffuseColor.rgb, t4.a); } else { float sl = .5 * log2(max(dot(sdx, sdx), dot(sdy, sdy)) + 1e-12) + 7.5; if (sl < 6.5) tx = textureLod(surfTex, vec3(vSurf.xy, ly), sl).r * 1.433; diffuseColor.rgb *= tx; }\n' +
        // 아스팔트: 3~25m 얼룩(닳은 곳은 밝게, 기름때는 어둡게). 사인 4개뿐이라 싸다
        '    if (ly == ' + (S.asphalt - 1) + '.) { vec2 q = vSurf.xy * 4.4; float a = sin(q.x * .23 + 2.1 * sin(q.y * .11)) * sin(q.y * .29 + 1.7 * sin(q.x * .13 + .7)); diffuseColor.rgb *= 1. + a * .075; }\n' +
        // 풀밭: 1~20m 크기 얼룩(짙은 풀 ↔ 마른 풀)을 픽셀마다. 텍스처를 더 읽으면 그리기 시간이 2배가 되어 사인 몇 개로 만든다(무늬 밝기로 가장자리를 헝클어 물결로 안 보이게)
        '    if (ly == 14.) { vec2 q = vSurf.xy; float a = sin(q.x * 1.31 + 2.3 * sin(q.y * .83)) * sin(q.y * 1.57 + 1.9 * sin(q.x * .71 + 1.)), b = sin(q.x * .29 + 1.7 * sin(q.y * .21 + .6)) * sin(q.y * .33 + 1.4 * sin(q.x * .17)); float m = clamp(a * .16 + b * .2 + (tx - 1.) * .5, -.5, .5); diffuseColor.rgb *= mix(vec3(1.), m > 0. ? vec3(1.34, 1.2, .98) : vec3(.62, .78, .6), abs(m) * 1.5); } }')
      .replace('#include <fog_fragment>', ['if (vSurf.z > 43.5) { vec2 q = mat2(.92, -.39, .39, .92) * vSurf.xy / vec2(64., 27.), id = floor(q), f = abs(fract(q) - .5); float h = fract(sin(dot(mod(id, 97.), vec2(12.99, 78.23))) * 437.58), h2 = fract(h * 7.3), wx = min(1., fwidth(q.x) * 1.5), wy = min(1., fwidth(q.y) * 1.5);',      // 먼 들판: 64×27m 논밭 조각보(모 논·벼·보리·흙) + 두렁. 멀어 뭉개지면 평균색으로
        '  vec3 a = h < .5 ? vec3(.50, .58, .44) : h < .76 ? vec3(.44, .55, .29) : h < .88 ? vec3(.68, .61, .36) : h < .94 ? vec3(.52, .45, .35) : vec3(.36, .46, .27); a *= .92 + .16 * h2; float e = max(smoothstep(.5 - .022 - wx, .5 - .012, f.x), smoothstep(.5 - .045 - wy, .5 - .03, f.y)) * (1. - max(wx, wy) * .7);',
        '  a = mix(a, vec3(.36, .43, .25), e * .8); a = mix(a, vec3(.49, .56, .40), smoothstep(.35, 1., max(wx, wy))); gl_FragColor.rgb = a * .98; }',
        'else if (vSurf.z > 41.5) { vec3 v = normalize(vRef.xyz); float dn = max(.02, -v.y), F = .03 + .97 * pow(1. - dn, 5.);',
        '  vec3 w1 = texture(surfTex, vec3(vSurf.xy * .021, 14.)).rgb; float n = (w1.r - .7) * .5; F = clamp(F * (1. + n), 0., 1.);',
        '  vec3 sky = mix(vec3(.80, .85, .87), vec3(.42, .58, .78), smoothstep(.02, .62, dn + n * .05)); vec3 c = mix(gl_FragColor.rgb * (1. + n * .5), sky, F);',
        '  if (vSurf.z > 42.5 && vSurf.z < 43.5) { float cv = 1. - exp(-(.052 + n * .03) / dn); c = mix(c, vec3(.46, .56, .27) * (1. + n * .35), cv); } gl_FragColor.rgb = c; }',
        'else if (vSurf.z > 39.5 || sPic.a < .99) { vec3 rd = normalize(vRef.xyz); float up = smoothstep(-.03, .05, rd.y);',      // 하늘 반사: 지평선 위는 하늘, 아래는 어두운 땅
        '  vec3 sky = mix(vec3(.86, .89, .90), vec3(.40, .57, .78), smoothstep(.05, .75, rd.y)); vec3 env = mix(vec3(.20, .21, .21), sky, up);',
        '  float sp = bkS * pow(max(dot(rd, vec3(' + [-Math.cos(JRD.BAKE.el * Math.PI / 180) * .7071, Math.sin(JRD.BAKE.el * Math.PI / 180), Math.cos(JRD.BAKE.el * Math.PI / 180) * .7071].map(function (v) { return v.toFixed(3); }).join(',') + ')), 0.), 90.);',
        '  float f = vSurf.z > 40.5 ? .07 + .45 * vRef.w : .30 + .55 * vRef.w; if (vSurf.z < 39.) { f *= 1. - sPic.a; sp *= 1. - sPic.a; if (vSurf.z > ' + (S.PS - .5) + ') gl_FragColor.rgb = mix(gl_FragColor.rgb, sPic.rgb, .55); } gl_FragColor.rgb = mix(gl_FragColor.rgb, env, f) + sp * (vSurf.z > 40.5 ? .55 : .8) * vec3(1., .95, .85); }',
        '#include <fog_fragment>'].join('\n'));
  };
})();
