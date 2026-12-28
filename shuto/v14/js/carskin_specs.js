// carskin_specs.js — 새 차체의 차종 자료(실제 치수, m)와 붙는 것들. 특정 회사 차를 베끼지 않은 지어낸 모양.
(function () {
  'use strict';
  var SK = JRD.carSkins = JRD.carSkins || {}, CS = JRD.CarSkin, K = 0x15161a, PI = Math.PI;

  // ── 여러 차가 같이 쓰는 부품 ──
  function kindsFor(c) { var k = c.kind, s = c.solid, col = c.rgb(c.col), dk = function (f) { return col.map(function (x) { return x * f; }); };
    var d2 = c.d > 1;   // 턱(lip)은 눈에 띄는 곳에만: 그릴·번호판 자리·전조등 속
    k('blk', { c: 0x141518, s: 0 }); k('trim', { c: 0x191a1d, s: 0 }); k('gap', { c: dk(.34), s: 0 }); k('gapS', { c: dk(.55), s: 0 }); k('bar', { c: 0xe9e9e4, s: 41 }); k('red', { c: 0xb03a30, s: 41 }); k('hi', { c: col.map(function (x) { return Math.min(1.12, x * 1.16 + .03); }), s: 41 }); k('lo', { c: dk(.82), s: 41 }); k('sh', { c: dk(.46), s: 0 });
    var gA = c.rgb(0x1d252b), gB = c.rgb(0x6f8290); k('rg', { s: 40, c: function (p) { var t = Math.max(0, Math.min(1, (p[1] - c.S.rgY[0]) / (c.S.rgY[1] - c.S.rgY[0]))); t *= t; return [0, 1, 2].map(function (i) { return gA[i] + (gB[i] - gA[i]) * t; }); } }); k('rs', { c: 0x0b0e11, s: 0 }); k('rk', { s: 40, c: 0x8b9ca8 });
    k('frame', { c: 0x1a1c1f, s: 0 }); k('glass', { c: s ? 0x131a20 : 0x18222a, s: 40, m: s ? 'B' : 'G' }); k('glassD', { c: 0x10161b, s: 40 }); k('fritB', { c: 0x0c0d0f, s: 40 }); if (JRD.CSP && JRD.CSP.on && !c.still) { var w = { c: 0x808080, s: JRD.CSP.WIN }; k('rg', w); k('rs', w); k('glassD', w); if (s) k('glass', w); }   // 창: carpaint.js 가 차 안을 그린다
    k('dent', { c: dk(.80), s: 41, off: -.014, lip: dk(.6) }); k('dent2', { c: dk(.55), s: 0 });
    k('grille', { c: 0x0c0d0f, s: 0, off: -.028, lip: 0x17181b }); k('slat', { c: 0x2b2d31, s: 0, off: -.028 }); k('chrome', { c: 0xb4babf, s: 41 }); k('chromeIn', { c: 0x9aa0a6, s: 41, off: -.028 }); if (c.d < 1) { k('grille', { c: 0x0c0d0f, s: 0 }); k('dent', { c: dk(.72), s: 41 }); } }
  function lampKinds(c) { var k = c.kind, dp = c.d > 1 ? -.018 : 0; k('lh', { c: 0x1a1c1f, m: 'L', s: 0 }); k('bowl', { c: 0x34383e, m: 'L', s: 0, off: dp, lip: dp ? 0x1b1d20 : 0 }); k('lens', { c: 0x7b848b, m: 'L', s: 0, off: dp }); k('proj', { c: [.95, .97, 1], m: 'L', s: 1, off: dp }); k('drl', { c: [1, 1, 1], m: 'L', s: 1 });
    k('rh', { c: 0x2a0b0c, m: 'L', s: 0 }); k('rl', { c: [.66, .66, .66], m: 'L', s: 2 }); k('rl2', { c: [.40, .40, .40], m: 'L', s: 2 }); k('led', { c: [1.18, 1.3, 1.3], m: 'L', s: 2 });
    k('am', { c: [.86, .86, .86], m: 'L', s: 5 }); k('amF', { c: [1, 1, 1], m: 'L', s: 5 }); k('rv', { c: [.92, .92, .92], m: 'L', s: 3 }); k('refl', { c: [.60, .10, .08], m: 'L', s: 0 }); }
  // 네 모서리 [안 아래, 밖 아래, 밖 위, 안 위] 안의 자리(u 가로, w 세로)
  function bl(Q) { return function (u, w) { var a = [Q[0][0] + (Q[1][0] - Q[0][0]) * u, Q[0][1] + (Q[1][1] - Q[0][1]) * u], b = [Q[3][0] + (Q[2][0] - Q[3][0]) * u, Q[3][1] + (Q[2][1] - Q[3][1]) * u]; return [a[0] + (b[0] - a[0]) * w, a[1] + (b[1] - a[1]) * w]; }; }
  function rct(f, u0, u1, w0, w1) { return [f(u0, w0), f(u1, w0), f(u1, w1), f(u0, w1)]; }
  function disc(f, u, w, ru, rw, n) { var p = []; for (var i = 0; i < n; i++) { var a = i * 2 * PI / n; p.push(f(u + ru * Math.cos(a), w + rw * Math.sin(a))); } return p; }
  function corners(c, L) { return L.map(function (q) { return c.inv(q[0], q[1], q[2], 0, q[3] || 1); }); }

  // 옆거울: 둥근 껍데기 + 검은 밑동 + 거울면
  function mirror(c, x, y, z, w, h, dp, two, mc) {
    var B = c.B, n = [4, 6, 10][c.d], R = [1, 2, 3][c.d], i, j, V = [], Nn = [], col = mc || c.col; function sup(a, e) { var k = Math.cos(a), s = Math.sin(a); return [Math.sign(k) * Math.pow(Math.abs(k), e), Math.sign(s) * Math.pow(Math.abs(s), e)]; }
    for (j = 0; j <= R; j++) { var t = j / R * PI / 2, r = Math.cos(t), zz = z + dp * .4 - dp * Math.sin(t); V[j] = []; for (i = 0; i <= n; i++) { var q = sup(i / n * 2 * PI, .62); V[j].push([x + w / 2 * q[0] * (.35 + .65 * r) * (j === R ? 0 : 1), y + h / 2 * q[1] * (.35 + .65 * r) * (j === R ? 0 : 1), zz]); } }
    function nn(j, i) { var q = sup(i / n * 2 * PI, .8), t = j / R * PI / 2; return c.nrm([q[0] * Math.cos(t), q[1] * Math.cos(t), -Math.sin(t) - .05]); }
    for (j = 0; j < R; j++) for (i = 0; i < n; i++) { var my = (V[j][i][1] + V[j][i + 1][1]) / 2, lo = two && my < y - h * .18; B.sf = lo ? 0 : 41; B.quad(V[j][i], V[j][i + 1], V[j + 1][i + 1], V[j + 1][i], lo ? K : col, null, [nn(j, i), nn(j, i + 1), nn(j + 1, i + 1), nn(j + 1, i)]); }
    var bz = z + dp * .4, g = V[0].map(function (p) { return [x + (p[0] - x) * .88, y + (p[1] - y) * .86, bz - .008]; }), O = [0, 0, 1]; B.sf = 0; for (i = 0; i < n; i++) B.quad(V[0][i], V[0][i + 1], g[i + 1], g[i], K, null, [O, O, O, O]); B.sf = 40; for (i = 1; i < n - 1; i++) B.tri(g[0], g[i], g[i + 1], 0x39444c, [O, O, O]); B.sf = 0;
    if (!mc) B.rod([[x - w * .32, y - h * .34, z], [x - w / 2 - .075, y - h * .62, z - .02]], .06, .035, K, [0, 1, 0], c.d > 1 ? 6 : 4); }
  // 문 손잡이: 오목한 자리 + 둥근 막대
  function handle(c, z, y, l) { if (!c.d) return; var p = []; if (c.d) { for (var i = 0; i < 10; i++) { var a = i * PI / 5; p.push([z + Math.cos(a) * l * .42, y - .004 + Math.sin(a) * .026]); } c.put('dent2', 's', p, ['body']); }
    c.after.push(function () { var n = c.d > 1 ? 4 : 2, L = []; for (var i = 0; i <= n; i++) { var t = i / n * 2 - 1; L.push(c.at('s', z + t * l / 2, y + .004, .016 - .018 * t * t).p); } c.B.sf = 41; c.B.rod(L, .024, .016, c.col, [1, 0, 0], c.d > 1 ? 6 : 4); c.B.sf = 0; }); }
  function wiperF(c, L) { L.forEach(function (w) { c.after.push(function () { c.B.mir = false; var g = function (x, y, o) { if (c.S.eu) x = -x; var q = c.at('f', Math.abs(x), y, o, 1.7, 3).p; return x < 0 ? [-q[0], q[1], q[2]] : q; }; c.B.rod([g(w[0], w[1], .01), g((w[0] + w[2]) / 2, (w[1] + w[3]) / 2, .03), g(w[2], w[3], .014)], .014, .012, 0x0c0c0e); var e = w[4] || .24, vx = w[2] - w[0], vy = w[3] - w[1], l = Math.hypot(vx, vy); var b = []; for (var i = 0; i <= 4; i++) { var t = -e + (e * 1.5) * i / 4; b.push(g(w[2] + vx / l * t, w[3] + vy / l * t, .008)); } c.B.rod(b, .012, .018, 0x0a0a0b); c.B.mir = true; }); }); }
  function wiperR(c, x0, y0, x1, y1) { c.after.push(function () { c.B.mir = false; var g = function (x, y, o) { var q = c.at('r', Math.abs(x), y, o, 1.9, 3).p; return x < 0 ? [-q[0], q[1], q[2]] : q; }; c.B.rod([g(x0, y0, .012), g((x0 + x1) / 2, (y0 + y1) / 2, .02), g(x1, y1, .010)], .018, .014, 0x0c0c0e); c.B.rod([g(x0 - .03, y0, .01), g(x0 + .03, y0, .01)], .05, .03, 0x0c0c0e, [0, 1, 0], 6); c.B.mir = true; }); }
  // 유리 속: 계기판·운전대·앞뒤 의자
  function cabin(c, o) { if (!c.d || c.solid) return; c.after.push(function () { var B = c.B, h0 = B.p.length; cabin2(c, o); B.hid = [h0, B.p.length]; }); }
  function cabin2(c, o) { (function () { var B = c.B, W = c.S.W, D = 0x2a2c31, ST = 0x3c3f45, x = W * .235, y = o.y, i; B.box(0, y - .10, o.z, W - .3, .2, .4, D, .12, '35'); B.mir = false; var xs = x; if (c.S.eu) x = -x; B.box(x, y + .0, o.z + .14, .34, .1, .16, 0x202226, 0, '3');
      var N = c.d > 1 ? 10 : 6, ct = Math.cos(.45), sn = Math.sin(.45), P = function (r, a) { return [x + r * Math.cos(a), y + .0 + r * Math.sin(a) * ct, o.z + .34 - r * Math.sin(a) * sn]; }; for (i = 0; i < N; i++) { var a = i * 2 * PI / N, b = (i + 1) * 2 * PI / N; B.quad(P(.185, a), P(.185, b), P(.155, b), P(.155, a), 0x17181a, [0, .4, 1]); } B.box(x, y, o.z + .34, .3, .035, .02, 0x17181a, -.45, ''); B.mir = true; x = xs;
      o.seats.forEach(function (z) { var n = c.d > 1 ? 6 : 4; B.rod([[x, y - .38, z - .05, .92], [x, y + .10, z + .035, .86], [x, y + .17, z + .045, .55]], W * .30, .15, ST, [0, 0, 1], n); B.rod([[x, y + .17, z + .05, .75], [x, y + .27, z + .06, 1], [x, y + .345, z + .07, .6]], W * .17, .10, ST, [0, 0, 1], n); }); B.quad([0, y - .42, o.z], [W / 2 - .08, y - .42, o.z], [W / 2 - .08, y - .42, o.zr], [0, y - .42, o.zr], 0x1a1b1e, [0, 1, 0]); })(); }
  // 녹색 번호판의 흰 숫자(지어낸 번호): 일곱 칸 글자를 얇은 네모로
  var SEG = { 1: 'bc', 2: 'abged', 3: 'abgcd', 4: 'fgbc', 5: 'afgcd', 6: 'afgedc', 7: 'abc', 8: 'abcdefg' }, SP = { a: [0, 1, 1, 0], g: [0, 0, 1, 0], d: [0, -1, 1, 0], b: [.5, .5, 0, 1], c: [.5, -.5, 0, 1], f: [-.5, .5, 0, 1], e: [-.5, -.5, 0, 1] };
  function digits(c, y, z, sg) { var B = c.B, W = 0xf2f2ec, q = function (x, yy, w, h) { x *= sg; B.quad([x - w / 2, yy - h / 2, z], [x + w / 2, yy - h / 2, z], [x + w / 2, yy + h / 2, z], [x - w / 2, yy + h / 2, z], W, [0, 0, sg]); }; q(-.03, y + .058, .10, .022); q(.055, y + .058, .045, .022); q(-.142, y - .018, .026, .036); q(.018, y - .018, .018, .010);
    [[-.095, 2], [-.038, 7], [.072, 4], [.128, 6]].forEach(function (d) { SEG[d[1]].split('').forEach(function (k) { var s = SP[k]; q(d[0] + s[0] * .032, y - .018 + s[1] * .036, s[2] ? .040 : .011, s[2] ? .011 : .040); }); }); }
  function plate(c, y, z, sg, eu) { eu = eu || c.S.eu; var w = eu ? .52 : .33, h = eu ? .112 : .165; if (!c.S.plateCol) (c.plates = c.plates || []).push({ name: eu ? 'plateE' : c.S.kei ? 'plateY' : 'plateW', w: w, h: h, y: y, z: z + sg * .012, sg: sg }); c.after.push(function () { c.B.mir = false; c.B.box(0, y, z, w + .02, h + .02, .016, 0x2b2c2f, 0, sg < 0 ? '4' : '5'); if (c.solid || c.S.plateCol) { c.B.sf = 0; c.B.box(0, y, z + sg * .009, w, h, .002, c.S.plateCol || c.S.pc || (c.S.kei ? 0xf0c82a : 0xf1f1ec), 0, sg < 0 ? '01234' : '01235'); if (c.S.plateCol && c.d) digits(c, y, z + sg * .0115, sg); } c.B.mir = true; }); }
  // 멀리 있는 모양: 유리 띠·앞뒤 유리·등·아래 그늘만
  function farBody(c, o) { var p = c.put, f = o.tl && bl(corners(c, o.tl)); p('glassD', 's', o.band, null, 2, 3); p('glassD', 'f', o.ws, null, 2, 3); if (o.rw) p('glassD', 'r', o.rw, null, 2, 3); if (o.gr) p('trim', 'f', o.gr, ['body'], 0, 1);
    if (!c.tiny) { if (o.pF) c.after.push(function () { fp(c, o.pF[0], o.pF[1] - .012, -1); if (o.pR) fp(c, o.pR[0], o.pR[1] + .014, 1); }); }
    if (c.far) { c.raw('drl', corners(c, o.hl)); if (f) c.raw('rl', corners(c, o.tl)); return; }
    var g = bl(corners(c, o.hl)); c.raw('lh', rct(g, -.06, 1.06, -.12, 1.12)); c.raw('drl', rct(g, .08, .94, .1, .9)); if (f) { c.raw('rl', rct(f, 0, 1, .36, 1)); c.raw('am', rct(f, 0, 1, 0, .36)); } (o.pil || []).forEach(function (z) { p('frame', 's', [[z - .035, o.py[0]], [z + .035, o.py[0]], [z + .035, o.py[1]], [z - .035, o.py[1]]], ['glassD'], 2, 3); });
    if (o.gr2) p('trim', 'f', o.gr2, ['body'], 0, 1); if (o.rb) p('blk', 'r', o.rb, ['body'], 0, 1); if (o.sill) c.raw('blk', [[.9, -.05], [2.1, -.05], [2.1, o.sill], [.9, o.sill]]); if (o.mir) c.after.push(function () { var m = o.mir; c.B.sf = 41; if (c.far) c.B.box(m[0], m[1], m[2], .15, .15, .09, c.col, 0, '1'); else { c.B.box(m[0] + .01, m[1], m[2], .18, .125, .09, c.col); c.B.sf = 0; c.B.box(m[0] - .12, m[1] - .055, m[2] - .01, .20, .035, .05, 0x15161a); c.B.quad([m[0] - .065, m[1] - .046, m[2] + .047], [m[0] + .085, m[1] - .046, m[2] + .047], [m[0] + .085, m[1] + .046, m[2] + .047], [m[0] - .065, m[1] + .046, m[2] + .047], 0x59626b, [0, 0, 1]); } c.B.sf = 0; }); }
  function fp(c, y, z, sg) { var B = c.B, m = B.mir, sf = B.sf, w = c.S.eu ? .26 : .165, h = c.S.eu ? .056 : .083; B.mir = false; B.sf = 0; B.quad([-w, y - h, z], [w, y - h, z], [w, y + h, z], [-w, y + h, z], c.S.plateCol || c.S.pc || (c.S.kei ? 0xf0c82a : 0xf1f1ec), [0, 0, sg]); B.mir = m; B.sf = sf; }
  function farPlate(c, y, z) { if (!c.tiny) fp(c, y, z + .014, 1); }
  CS.parts = { farPlate: farPlate, farBody: farBody, kindsFor: kindsFor, lampKinds: lampKinds, bl: bl, rct: rct, disc: disc, corners: corners, mirror: mirror, handle: handle, wiperF: wiperF, wiperR: wiperR, cabin: cabin, plate: plate };

  // ══ 경 톨왜건(내 차) 3.395 × 1.475 × 1.78, 축거 2.46, 타이어 155/65R14(지름 0.557) ══
  SK.kei = { L: 3.395, W: 1.475, H: 1.78, wr: .279, tw: .155, rr: .192, axF: -1.215, axR: 1.245, aR: .318, fl: .010, kei: true, rim: 0xcdd1d5, rgY: [1.12, 1.60], spokes: 5, twin: .15, cap: 0x43474c, bow: .018, zc: .1, zA: -1.255, zB: 1.445,
    belt: [[-1.60, .915], [-1.45, .965], [-1.2, 1.01], [-.8, 1.03], [0, 1.045], [1.0, 1.055], [1.65, 1.06]], sill: [[-1.70, .235], [-1.45, .19], [-.8, .18], [1.0, .18], [1.45, .20], [1.70, .245]], sh: .018, hcF: .035, hcR: .006,
    yB: [[0, 0], [.85, .862], [.93, .95], [1, 1]], wB: [[0, -.060], [.05, -.030], [.16, -.010], [.34, 0], [.52, -.003], [.64, -.013], [.71, -.006], [.78, -.003], [.88, -.014], [.95, -.028], [1, -.046]],
    fB: [[0, -1.635], [.05, -1.668], [.16, -1.690], [.32, -1.6975], [.5, -1.690], [.7, -1.668], [.86, -1.635], [.95, -1.595], [1, -1.555]], rB: [[0, 1.635], [.05, 1.668], [.14, 1.690], [.3, 1.6975], [.38, 1.688], [.43, 1.662], [.7, 1.655], [.9, 1.645], [1, 1.632]],
    rail: [[-.9, 1.665], [-.5, 1.715], [0, 1.735], [.8, 1.735], [1.55, 1.71]], hR: .045,
    hG: [[0, 0], [.8, .895], [.87, .945], [.93, .977], [.97, .993], [1, 1]], wG: [[0, .690], [.4, .674], [.8, .640], [.87, .629], [.93, .611], [.97, .592], [1, .570]],
    fG: [[0, -1.345], [.4, -1.165], [.8, -.965], [.87, -.932], [.93, -.900], [1, -.845]], rG: [[0, 1.632], [.5, 1.612], [.8, 1.585], [.87, 1.573], [.93, 1.552], [1, 1.50]],
    qF: [2.4, 4.4, 2.3, 3.0], qR: [2.4, 4.2, 2.4, 4.0], Df: [[0, .40], [1, .39], [2, .34], [3, .24]], Dr: [[0, .26], [1, .24], [2, .22], [3, .19]],
    cols: [[0, .55, 1, 2, 2.4, 3], [0, .42, .74, 1, 2, 2.24, 3], [0, .30, .52, .70, .85, 1, 1.5, 2, 2.11, 2.24, 2.42, 2.66, 3]],
    rows: [[0, .1, .72, 1, 2, 3, 4], [0, .06, .40, .74, .92, 1, 2, 2.85, 3, 3.45, 4], [0, .06, .18, .37, .71, .80, .92, 1, 1.4, 2, 2.85, 2.93, 3, 3.35, 4]],
    build: function (c) {
      var d = c.d, B = c.B, put = c.put, R = c.round, I = c.inset, G = c.solid ? 'glass' : 'glass', f, Q; kindsFor(c); lampKinds(c);
      if (!d) return farBody(c, { pF: [.565, -1.708], pR: [.70, 1.655], pil: [.018, .82], py: [1.08, 1.61], sill: .075, gr2: [[0, .735], [.43, .75], [.43, .815], [0, .815]], rb: [[0, .20], [.50, .20], [.46, .325], [0, .325]], mir: [.80, 1.135, -.955], band: [[-1.0, 1.085], [1.44, 1.105], [1.40, 1.595], [-.735, 1.605]], ws: [[0, 1.02], [.61, 1.06], [.53, 1.60], [0, 1.65]], rw: [[0, 1.10], [.59, 1.10], [.55, 1.60], [0, 1.62]], gr: [[0, .27], [.55, .28], [.52, .45], [0, .45]],
        hl: [['f', .425, .70], ['s', -1.44, .74], ['s', -1.42, .87], ['f', .44, .81]], tl: [['r', .580, .68], ['s', 1.545, .68], ['s', 1.520, 1.03], ['r', .592, 1.03]] });
      // 옆 창 띠: 검은 테 한 장 위에 유리 넉 장(문 기둥은 검게)
      var band = [[-1.018, 1.082], [1.447, 1.103], [1.399, 1.597], [-.732, 1.606]]; put('frame', 's', R(band, [.03, .07, .10, .05]), null, 2, 3);
      [[], [[-.99, 1.094], [-.02, 1.102], [-.02, 1.592], [-.72, 1.596]], [[.055, 1.103], [.785, 1.110], [.775, 1.588], [.055, 1.592]], [[.85, 1.111], [1.435, 1.115], [1.388, 1.584], [.84, 1.588]]].forEach(function (p, i) { if (p.length) put(i < 2 ? G : 'glassD', 's', R(p, i === 1 ? [.02, .03, .04, .03] : i === 2 ? [.03, .03, .04, .04] : [.03, .06, .08, .04]), null, 2, 3); });
      // 앞유리·뒷유리
      put('fritB', 'f', R([[0, 1.018], [.609, 1.060], [.535, 1.602], [0, 1.648]], [0, .06, .08, 0]), null, 2, 3); put(G, 'f', R([[0, 1.035], [.595, 1.075], [.522, 1.59], [0, 1.635]], [0, .05, .07, 0]), null, 2, 3);
      put('frame', 'r', R([[0, 1.092], [.597, 1.092], [.553, 1.604], [0, 1.627]], [0, .07, .09, 0]), null, 2, 3); put('rg', 'r', R([[0, 1.105], [.585, 1.105], [.542, 1.592], [0, 1.615]], [0, .06, .08, 0]), null, 2, 3);
      put('sh', 'r', [[0, 1.640], [.548, 1.614], [.542, 1.70], [0, 1.74]], ['body'], 2, 4);                       // 지붕 날개 밑 그늘
      put('rs', 'r', R([[.10, 1.10], [.50, 1.10], [.47, 1.235], [.13, 1.235]], [0, 0, .04, .04]), ['rg'], 2, 3); put('rs', 'r', R([[.20, 1.23], [.40, 1.23], [.385, 1.345], [.215, 1.345]], [0, 0, .035, .035]), ['rg'], 2, 3);   // 뒷자리 등받이와 머리받침
      c.raw('blk', [[-.05, 1.72], [.98, 1.80], [.98, 2.0], [-.05, 2.0]], ['body']);                              // 앞유리 밑 물받이
      // 아래 검은 띠: 문턱·앞뒤 범퍼 밑
      c.raw('blk', [[.9, -.05], [2.1, -.05], [2.1, .075], [.9, .075]]);
      // ── 앞 얼굴 ── 납작한 윗그릴, 넓은 아랫흡기구, 둥근 네모 전조등
      put('trim', 'f', R([[0, .265], [.52, .275], [.565, .30], [.545, .425], [.46, .455], [0, .455]], [0, .03, .03, .05, .04, 0]), ['body'], 0, 1);
      put('grille', 'f', R([[0, .285], [.40, .29], [.385, .435], [0, .435]], [0, .03, .03, 0]), null, 0, 1); if (d) [.315, .352, .389].forEach(function (y) { put('slat', 'f', [[0, y], [.39, y + .002], [.387, y + .016], [0, y + .014]], ['grille'], 0, 1); });
      if (d) { put('bowl', 'f', R([[.435, .325], [.52, .33], [.512, .405], [.43, .41]], .02), ['trim'], 0, 1); put('proj', 'f', [[.455, .345], [.497, .347], [.494, .388], [.452, .39]].map(function (p) { return p; }), ['bowl'], 0, 1); }
      put('grille', 'f', R([[0, .735], [.43, .75], [.43, .815], [0, .815]], [0, .02, .02, 0]), ['body'], 0, 1); if (d) put('chromeIn', 'f', [[0, .768], [.43, .776], [.43, .790], [0, .784]], ['grille'], 0, 1);
      Q = corners(c, [['f', .405, .665], ['s', -1.425, .725], ['s', -1.405, .895], ['f', .425, .835]]); f = bl(Q);
      c.raw('lh', R(rct(f, 0, 1, 0, 1), d ? .10 : 0));
      if (d) { if (d > 1) { c.raw('bowl', R(rct(f, .05, .50, .14, .90), .08), ['lh']); c.raw('bowl', R(rct(f, .54, .93, .16, .90), .07), ['lh']); } else c.raw('bowl', rct(f, .05, .94, .15, .88), ['lh']);
        [[.275, .53, .17], [.72, .54, .145]].forEach(function (q) { if (d > 1) c.raw('lens', disc(f, q[0], q[1], q[2], q[2] * 1.75, 10), ['bowl']); c.raw('proj', disc(f, q[0], q[1], q[2] * .66, q[2] * 1.16, d > 1 ? 8 : 6), ['lens', 'bowl']); });
        c.raw('drl', rct(f, .06, .97, .925, .975), ['lh']); c.raw('amF', rct(f, .06, .95, .025, .125), ['lh']); }
      else { c.raw('drl', rct(f, .1, .9, .2, .85), ['lh']); }
      plate(c, .565, -1.708, -1); put('dent', 'f', R([[0, .475], [.185, .475], [.185, .655], [0, .655]], [0, .02, .02, 0]), ['body'], 0, 1);
      if (d) { c.raw('gap', [[-.05, .925], [.62, .925], [.62, .931], [-.05, .931]], ['body']); c.raw('gap', [[.62, .925], [1.0, 1.30], [1.0, 1.335], [.62, .931]], ['body']); c.raw('gap', [[.99, 1.30], [1.13, 1.55], [1.13, 1.59], [.99, 1.335]], ['body']);   // 보닛 선
        c.seam('gap', 's', [[-1.422, .735], [-1.428, .50]], .0048); }
      // ── 뒤 ── 세로로 긴 등, 큰 뒷문, 번호판 자리, 손잡이
      Q = corners(c, [['r', .580, .665], ['s', 1.545, .665], ['s', 1.520, 1.035], ['r', .592, 1.040]]); f = bl(Q); c.raw('rh', R(rct(f, 0, 1, 0, 1), d ? .05 : 0));
      if (d) { c.raw('rl2', R(rct(f, .06, .94, .44, .97), .05), ['rh']); c.raw('led', rct(f, .10, .22, .47, .94), ['rl2']); c.raw('led', rct(f, .22, .90, .885, .94), ['rl2']); c.raw('led', rct(f, .78, .90, .47, .885), ['rl2']); c.raw('rl', R(rct(f, .30, .70, .50, .84), .02), ['rl2']);
        c.raw('am', R(rct(f, .06, .94, .235, .415), .02), ['rh']); c.raw('rv', R(rct(f, .06, .94, .035, .205), .02), ['rh']); }
      else { c.raw('rl', rct(f, .06, .94, .42, .96), ['rh']); c.raw('am', rct(f, .06, .94, .06, .38), ['rh']); }
      put('blk', 'r', R([[0, .20], [.50, .20], [.46, .325], [0, .325]], [0, 0, .04, 0]), ['body'], 0, 1); if (d) put('refl', 'r', R([[.50, .365], [.655, .368], [.655, .398], [.50, .395]], .008), ['body'], 0, 1);
      put('dent', 'r', R([[0, .60], [.215, .60], [.24, .815], [0, .815]], [0, .03, .03, 0]), ['body'], 0, 1); plate(c, .70, 1.655, 1);
      if (d) { c.seam('gap', 'r', [[0, .518], [.50, .518], [.558, .56], [.566, .66]], .006); put('hi', 'r', [[0, .900], [.572, .900], [.574, .932], [0, .932]], ['body'], 0, 1); put('lo', 'r', [[0, .872], [.570, .872], [.572, .900], [0, .900]], ['body'], 0, 1); put('hi', 'r', [[0, .478], [.62, .478], [.60, .510], [0, .510]], ['body'], 0, 1); put('lo', 'r', [[0, .325], [.60, .325], [.63, .352], [0, .352]], ['body'], 0, 1); c.seam('gap', 'r', [[.598, 1.07], [.577, 1.60]], .005, null, 2, 3); }
      c.after.push(function () { B.sf = 41; var y = .842, p = c.at('r', 0, y, .012, 0, 1).p, q = c.at('r', .25, y, .010, 0, 1).p; B.rod([[-.0, y, p[2]], [.17, y, p[2] - .002], [.255, y - .002, q[2] - .008]], .035, .034, c.col, [0, 1, 0], d > 1 ? 6 : 4); B.sf = 0; if (d) { c.LM.sf = 3; c.LM.box(.10, y - .022, p[2] + .002, .05, .012, .02, [.95, .95, .9], 0, '2'); c.LM.sf = 0; }
        // 지붕 끝 날개 + 높은 브레이크등
        var ps = [], xs = d > 1 ? [0, .2, .38, .49, .545] : d ? [0, .35, .54] : [0, .53]; xs.forEach(function (x) { var k = Math.pow(x / .56, 3), a = [x, 1.752 - .030 * Math.pow(x / .56, 2.2), 1.44], b = [x, 1.752 - .036 * Math.pow(x / .56, 2.2), 1.652 - .085 * k], e = [x, b[1] - .030, b[2] - .012], g = [x, b[1] - .052, 1.55]; ps.push([a, b, e, g]); });
        B.sf = 41; for (var i = 0; i < ps.length - 1; i++) { var a = ps[i], b = ps[i + 1], n0 = [a[1][0] * .25, 1, .05], n1 = [b[1][0] * .25, 1, .05], nb0 = c.nrm([a[1][0] * .3, .55, .85]), nb1 = c.nrm([b[1][0] * .3, .55, .85]), dn = [0, -.3, 1]; n0 = c.nrm(n0); n1 = c.nrm(n1); B.quad(a[0], b[0], b[1], a[1], c.col, null, [n0, n1, nb1, nb0]); B.quad(a[1], b[1], b[2], a[2], c.col, null, [nb0, nb1, c.nrm(dn), c.nrm(dn)]); B.sf = 0; B.quad(a[2], b[2], b[3], a[3], 0x111214, [0, -1, 0]); B.sf = 41; }
        var l = ps[ps.length - 1]; B.quad(l[0], l[1], l[2], l[3], c.col, [1, 0, 0]); B.sf = 0; c.LM.sf = 2; c.LM.box(0, 1.728, 1.642, .30, .016, .012, [.9, .9, .9], 0, '5'); c.LM.sf = 0;
        // 배기관·견인고리
        if (d) { B.mir = false; B.rod([[-.38, .20, 1.50], [-.38, .195, 1.70]], .05, .05, 0x8d9296, [0, 1, 0], 8); B.rod([[-.38, .195, 1.69], [-.38, .195, 1.703]], .038, .038, 0x070708, [0, 1, 0], 8); B.mir = true; }
        // 안테나
        if (d > 1) { B.mir = false; B.rod([[0, 1.765, -.50], [0, 1.80, -.44], [0, 1.86, -.28]], .010, .010, 0x101113, [1, 0, 0], 5); B.mir = true; } });
      // ── 옆 ── 문틈·미닫이 레일·손잡이·지붕 홈
      if (d) { var w = d > 1 ? .0048 : .007; c.seam('gap', 's', [[-.815, .215], [-.845, .42], [-.885, .75], [-.90, 1.05]], w); c.seam('gap', 's', [[.018, .215], [.018, 1.06]], w); c.seam('gap', 's', [[.78, .215], [.80, .34], [.82, .46], [.822, 1.07]], w);
        c.seam('gap', 's', [[.835, .895], [1.50, .895]], .009);
        c.raw('gapS', [[.99, 3.26], [2.02, 3.26], [2.02, 3.28], [.99, 3.28]], ['body']);
        if (d > 1) { put('amF', 's', R([[-1.035, .795], [-.96, .795], [-.96, .828], [-1.035, .828]], .01), ['body']); } }
      handle(c, -.085, .868, .17); handle(c, .125, .868, .17);
      c.after.push(function () { mirror(c, .80, 1.135, -.955, .155, .165, .10, true); });
      if (d) { wiperF(c, [[-.12, 1.035, .28, 1.09, .36], [-.60, 1.055, -.24, 1.10, .28]]); wiperR(c, 0, 1.135, .30, 1.20); }
      cabin(c, { y: 1.04, z: -1.06, zr: 1.45, seats: [-.05, .85] });
    } };
})();
