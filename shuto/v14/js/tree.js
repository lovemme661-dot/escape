// tree.js — JRD.TREE: 세 코스 공용 나무(v2.0). 덩어리(정이십면체) 대신
//   ① 캔버스로 그린 잎가지 카드(알파) + 눈에 보이는 줄기·가지  ② 먼 나무는 ①을 구워 만든 임포스터(판 1장)  ③ InstancedMesh: 화면 안 나무만 매 프레임 골라 그린다.
// 쓰기: JRD.TREE.add(종류, x, y, z, 회전, 가로배율, 세로배율). 종류와 기본 높이는 KIND 표. 템플릿으로 쓸 때는 JRD.TREE.tpl(종류, 배율) → W.stamp 가 알아서 add 를 부른다.
// 알파는 alphaToCoverage(MSAA) — 정렬·블렌딩 없음. 밉맵은 덮는 넓이가 줄지 않게 직접 만든다(먼 나무가 앙상해지거나 깜빡이지 않게).
(function () {
  'use strict';
  var TR = JRD.TREE = {}, PI2 = Math.PI * 2, list = [], near = {}, imp = null, LEAF = null, grp = null, Q, nearD = 45, band = 12;
  function cl(v, a, b) { return v < a ? a : v > b ? b : v; }
  function rgbs(c, a) { return 'rgba(' + (cl(c[0], 0, 255) | 0) + ',' + (cl(c[1], 0, 255) | 0) + ',' + (cl(c[2], 0, 255) | 0) + ',' + (a === undefined ? 1 : a) + ')'; }
  function mul(c, f) { return [c[0] * f, c[1] * f, c[2] * f]; }
  function mix(a, b, t) { return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]; }

  // ───────── 1. 잎가지 그림(한 칸 512², 4×2 칸) ─────────
  var N = 512, CELL = { keyaki: 0, kusu: 1, ginkgo: 2, sakura: 3, sugi: 4, matsu: 5, bamboo: 6, bark: 7 };
  function leaf(c, x, y, a, l, w, col) { var ca = Math.cos(a), sa = Math.sin(a), ex = x + ca * l, ey = y + sa * l, mx = x + ca * l * .45, my = y + sa * l * .45; c.fillStyle = rgbs(col); c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(mx - sa * w, my + ca * w, ex, ey); c.quadraticCurveTo(mx + sa * w, my - ca * w, x, y); c.fill(); }
  function fan(c, x, y, a, l, col) { c.fillStyle = rgbs(col); c.beginPath(); c.moveTo(x, y); c.arc(x, y, l, a - .75, a - .06); c.lineTo(x + Math.cos(a) * l * .62, y + Math.sin(a) * l * .62); c.arc(x, y, l, a + .06, a + .75); c.closePath(); c.fill(); }
  // 가지 하나: 시작점에서 방향 a 로 휘며 뻗고, 마디마다 f(x, y, 방향, 진행비율)
  function twig(c, r, x, y, a, len, bend, w, col, step, f) { var n = Math.max(2, Math.round(len / step)), i; c.strokeStyle = col; for (i = 0; i < n; i++) { var x1 = x + Math.cos(a) * step, y1 = y + Math.sin(a) * step; if (w) { c.lineWidth = Math.max(.8, w * (1 - i / n)); c.beginPath(); c.moveTo(x, y); c.lineTo(x1, y1); c.stroke(); } x = x1; y = y1; a += bend / n + (r() - .5) * .16; if (f) f(x, y, a, (i + 1) / n); } }
  // 활엽수 공통: 가운데에서 사방으로 가지 → 잎. 뒤(어두움) → 앞(밝음) 세 겹. 위쪽 잎은 밝고 아래쪽은 그늘
  function broad(c, r, o) { var ly, k; for (ly = 0; ly < 3; ly++) { var nt = o.nt[ly], sh = [.5, .78, 1.04][ly];
    for (k = 0; k < nt; k++) { var a = (k + r() * .8) / nt * PI2, L = (o.len || 205) * (.62 + r() * .4) * (ly === 2 ? .86 : 1), x0 = 256 + Math.cos(a) * 14 + (r() - .5) * 90, y0 = 262 + Math.sin(a) * 14 + (r() - .5) * 80, lim = 236;
      twig(c, r, x0, y0, a - .25, L, .5 * (r() - .3), 3.4, rgbs(mul(o.wood, .7 + ly * .2)), 13, function (x, y, ta, t) {
        for (var q = 0; q < o.per; q++) { var dx = x - 256, dy = y - 256; if (dx * dx + dy * dy > lim * lim) return; var hi = cl(1.12 - (y - 60) / 400 * .42, .68, 1.14), col = mul(mix(o.c0, o.c1, r()), sh * hi * (.84 + r() * .32)), s = o.l0 + r() * o.l1, b = ta + (q % 2 ? 1 : -1) * (.35 + r() * 1.0), ox = x + (r() - .5) * o.sp, oy = y + (r() - .5) * o.sp; o.fan ? fan(c, ox, oy, b, s, col) : leaf(c, ox, oy, b, s, s * o.wd, col); } }); } } }
  var DRAW = {
    keyaki: function (c, r) { broad(c, r, { nt: [22, 20, 15], per: 4, l0: 13, l1: 11, wd: .42, sp: 30, c0: [70, 104, 56], c1: [106, 136, 76], wood: [92, 78, 62] }); },
    kusu: function (c, r) { broad(c, r, { nt: [24, 22, 17], per: 4, l0: 16, l1: 12, wd: .5, sp: 30, c0: [56, 88, 50], c1: [94, 122, 70], wood: [84, 70, 54] }); },
    ginkgo: function (c, r) { broad(c, r, { nt: [22, 20, 15], per: 4, l0: 11, l1: 8, sp: 32, fan: 1, c0: [88, 122, 60], c1: [128, 152, 82], wood: [110, 98, 82] }); },
    // 벚꽃: 지름 4cm 송이가 가지를 따라 공처럼 뭉친다. 사이로 하늘과 가는 가지가 조금 보인다
    sakura: function (c, r) { var ly, k; for (ly = 0; ly < 3; ly++) for (k = 0; k < [24, 24, 18][ly]; k++) { var n = [24, 24, 18][ly], a = (k + r() * .8) / n * PI2, sh = [.76, .9, 1.02][ly];
      twig(c, r, 256 + (r() - .5) * 110, 256 + (r() - .5) * 100, a, 195 * (.6 + r() * .42), (r() - .5) * .8, 2.6, rgbs([96 + ly * 10, 74 + ly * 8, 70 + ly * 8]), 15, function (x, y) { var bx = x + (r() - .5) * 24, by = y + (r() - .5) * 24, R = 9 + r() * 10, dx = bx - 256, dy = by - 256, q; if (dx * dx + dy * dy > 222 * 222 || r() < .1) return; var ton = sh * (.93 + r() * .14) * cl(1.07 - (by - 60) / 400 * .16, .86, 1.07);
        for (q = 0; q < 13; q++) { var fa = r() * 6.28, fd = Math.sqrt(r()) * R, fx = bx + Math.cos(fa) * fd, fy = by + Math.sin(fa) * fd, s = 2.5 + r() * 1.4, col = mul(mix([228, 192, 222], [246, 228, 248], r()), ton * (1.05 - (fy - by + R) / R * .07)), b = r() * 6, p; c.fillStyle = rgbs(col); for (p = 0; p < 5; p++) { c.beginPath(); c.arc(fx + Math.cos(b + p * 1.257) * s * .8, fy + Math.sin(b + p * 1.257) * s * .8, s * .68, 0, 7); c.fill(); } if (q % 3 === 0) { c.fillStyle = rgbs([222 * ton, 160 * ton, 188 * ton]); c.fillRect(fx - .8, fy - .8, 1.6, 1.6); } } }); } },
    // 삼나무: 짧고 통통한 잎다발(꼬리 모양)이 겹겹이 덮인 덩어리. 다발은 아래로 처졌다가 끝이 살짝 들린다
    sugi: function (c, r) { var ly, k; for (ly = 0; ly < 3; ly++) for (k = 0; k < [80, 74, 52][ly]; k++) { var sh = [.5, .78, 1.06][ly], th = r() * PI2, q0 = Math.sqrt(r()) * [198, 180, 160][ly], x0 = 256 + Math.cos(th) * q0, y0 = 236 + Math.sin(th) * q0 * .95, dirx = (x0 - 256) / 200, a = Math.PI / 2 - dirx * 1.25 + (r() - .5) * .7, ton = .82 + r() * .36;
      twig(c, r, x0, y0, a, 44 + r() * 34, -dirx * .5, 0, '#000', 6, function (x, y, ta, t) { var w = 13 * Math.sin(Math.PI * (.22 + t * .7)) + 3; for (var q = 0; q < 5; q++) { var b = ta + (q % 2 ? 1 : -1) * (.25 + r() * .65), l = w * (.75 + r() * .5), dx = x - 256, dy = y - 256; if (dx * dx + dy * dy > 238 * 238) return; c.strokeStyle = rgbs(mul(mix([54, 80, 52], [92, 114, 70], r()), sh * ton * (.86 + r() * .28) * cl(1.12 - (y - 60) / 400 * .3, .8, 1.12) * (1.12 - t * .2))); c.lineWidth = 2.3; c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.cos(b) * l, y + Math.sin(b) * l); c.stroke(); } }); } },
    // 소나무: 옆으로 납작한 가지 + 위로 선 바늘잎 다발
    matsu: function (c, r) { var ly, k, i; for (ly = 0; ly < 3; ly++) for (k = 0; k < [34, 32, 26][ly]; k++) { var x = 256 + (r() - .5) * 400, m = Math.sqrt(Math.max(0, 1 - Math.pow((x - 256) / 225, 2))), y = 262 + (r() - .5) * 250 * m, sh = [.5, .78, 1.05][ly]; c.strokeStyle = rgbs([96 * sh, 70 * sh, 50 * sh]); c.lineWidth = 3; c.beginPath(); c.moveTo(256 + (x - 256) * .4, 285); c.quadraticCurveTo(x * .8 + 51, y + 20, x, y); c.stroke();
      for (i = 0; i < 46; i++) { var a = -Math.PI / 2 + (r() - .5) * 3.5, l = 24 + r() * 17; c.strokeStyle = rgbs(mul(mix([50, 80, 42], [92, 118, 58], r()), sh * (.85 + r() * .3) * (Math.sin(a) < -.5 ? 1.1 : .85))); c.lineWidth = 1.7; c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); c.stroke(); } } },
    bamboo: function (c, r) { var ly, k; for (ly = 0; ly < 3; ly++) for (k = 0; k < [18, 17, 13][ly]; k++) { var a = (k + r()) / 16 * PI2, sh = [.55, .82, 1.05][ly]; twig(c, r, 256 + (r() - .5) * 110, 230 + (r() - .5) * 90, a, 190 * (.6 + r() * .4), (r() - .5) * .8, 1.8, rgbs([140 * sh, 142 * sh, 78 * sh]), 22, function (x, y, ta) { for (var q = 0; q < 5; q++) { var dx = x - 256, dy = y - 256; if (dx * dx + dy * dy > 205 * 205) return; var b = Math.PI / 2 + (r() - .5) * 2.3, l = 26 + r() * 22; leaf(c, x + (r() - .5) * 16, y + (r() - .5) * 16, b, l, l * .17, mul(mix([112, 134, 58], [168, 176, 90], r()), sh * (.85 + r() * .3))); } }); } },
    // 나무껍질 4줄(각 128px): 갈색 세로 갈라짐 · 플라타너스 얼룩 · 벚나무 가로 껍질눈 · 삼나무 적갈 세로 섬유
    bark: function (c, r) { var i, base = [[116, 98, 80], [168, 162, 142], [84, 68, 60], [134, 98, 74]]; for (i = 0; i < 4; i++) { c.save(); c.beginPath(); c.rect(i * 128, 0, 128, N); c.clip(); c.fillStyle = rgbs(base[i]); c.fillRect(i * 128, 0, 128, N); var k, x, y;
      if (i === 1) for (k = 0; k < 90; k++) { x = i * 128 + r() * 128; y = r() * N; c.fillStyle = rgbs(mul(k % 3 ? [150, 150, 122] : [206, 202, 184], .85 + r() * .25), .8); c.beginPath(); c.ellipse(x, y, 6 + r() * 13, 10 + r() * 20, r(), 0, 7); c.fill(); }
      else if (i === 2) for (k = 0; k < 260; k++) { x = i * 128 + r() * 128; y = r() * N; c.fillStyle = rgbs(mul(base[2], r() < .5 ? .65 : 1.5), .6); c.fillRect(x, y, 8 + r() * 26, 1.5 + r() * 2); }
      else for (k = 0; k < 420; k++) { x = i * 128 + r() * 128; y = r() * N; c.fillStyle = rgbs(mul(base[i], r() < .6 ? .55 + r() * .3 : 1.2 + r() * .25), .5); c.fillRect(x, y, 1 + r() * 3, 20 + r() * 80); } c.restore(); } }
  };
  // 밉맵 직접 만들기: 색은 알파 가중 평균, 알파는 칸마다 "보이는 넓이"가 원본과 같게 키운다
  function mipTex(data, w, h, cx, cy) { var mips = [{ data: data, width: w, height: h }], cov = [], i, x, y;
    function hist(d, w, h, ci, cj) { var H = new Uint32Array(256), cw = w / cx, ch = h / cy, x, y; for (y = cj * ch; y < (cj + 1) * ch; y++) for (x = ci * cw; x < (ci + 1) * cw; x++) H[d[(y * w + x) * 4 + 3]]++; return H; }
    for (i = 0; i < cx * cy; i++) { var H = hist(data, w, h, i % cx, i / cx | 0), s = 0, k; for (k = 128; k < 256; k++) s += H[k]; cov.push(s / (w * h / cx / cy)); }
    while (w > 1 || h > 1) { var p = mips[mips.length - 1], sd = p.src || p.data, nw = Math.max(1, w >> 1), nh = Math.max(1, h >> 1), o = new Uint8Array(nw * nh * 4), dx = w > 1 ? 4 : 0, dy = h > 1 ? w * 4 : 0;
      for (y = 0; y < nh; y++) for (x = 0; x < nw; x++) { var a = ((y * (h > 1 ? 2 : 1)) * w + x * (w > 1 ? 2 : 1)) * 4, b = a + dx, c = a + dy, d = c + dx, q = (y * nw + x) * 4, A = sd[a + 3] + 1, B = sd[b + 3] + 1, C = sd[c + 3] + 1, D = sd[d + 3] + 1, S = A + B + C + D; for (k = 0; k < 3; k++) o[q + k] = (sd[a + k] * A + sd[b + k] * B + sd[c + k] * C + sd[d + k] * D) / S; o[q + 3] = (S - 4) / 4 + .5; }
      var out = o; if (nw >= cx * 2 && nh >= cy * 2) { out = new Uint8Array(o); for (i = 0; i < cx * cy; i++) { var ci = i % cx, cj = i / cx | 0, cw = nw / cx, ch = nh / cy, tot = cw * ch, HH = hist(o, nw, nh, ci, cj), t = 255, acc = 0; while (t > 1 && (acc += HH[t]) < cov[i] * tot) t--; var f = Math.max(1, 128 / Math.max(20, t)); for (y = cj * ch; y < (cj + 1) * ch; y++) for (x = ci * cw; x < (ci + 1) * cw; x++) { var qq = (y * nw + x) * 4 + 3; out[qq] = Math.min(255, o[qq] * f); } } }
      mips.push({ data: out, src: o, width: nw, height: nh }); w = nw; h = nh; }
    mips.forEach(function (m) { delete m.src; });
    var T = new THREE.DataTexture(data, mips[0].width, mips[0].height, THREE.RGBAFormat); T.mipmaps = mips; T.generateMipmaps = false; T.minFilter = THREE.LinearMipmapLinearFilter; T.magFilter = THREE.LinearFilter; T.wrapS = T.wrapT = THREE.ClampToEdgeWrapping; T.anisotropy = 2; T.needsUpdate = true; return T; }
  // 투명한 곳의 색을 잎 평균색으로 채운다(가장자리에 흰·검은 테가 안 생기게)
  function bleed(d, w, h, cx, cy) { var cw = w / cx, ch = h / cy, i, x, y, k; for (i = 0; i < cx * cy; i++) { var ci = i % cx, cj = i / cx | 0, s = [0, 0, 0], n = 0; for (y = cj * ch; y < (cj + 1) * ch; y++) for (x = ci * cw; x < (ci + 1) * cw; x++) { k = (y * w + x) * 4; if (d[k + 3] > 200) { s[0] += d[k]; s[1] += d[k + 1]; s[2] += d[k + 2]; n++; } } n = n || 1;
      for (y = cj * ch; y < (cj + 1) * ch; y++) for (x = ci * cw; x < (ci + 1) * cw; x++) { k = (y * w + x) * 4; if (d[k + 3] < 24) { d[k] = s[0] / n; d[k + 1] = s[1] / n; d[k + 2] = s[2] / n; } } } }
  function leafTex() { var lo = Q.density < .5, sc = lo ? .5 : 1, S = N * sc, cv = document.createElement('canvas'); cv.width = S * 4; cv.height = S * 2; var c = cv.getContext('2d', { willReadFrequently: true }), k;
    for (k in CELL) { c.save(); c.scale(sc, sc); c.translate(CELL[k] % 4 * N, (CELL[k] / 4 | 0) * N); c.beginPath(); c.rect(0, 0, N, N); c.clip(); c.lineCap = 'round'; DRAW[k](c, JRD.rng(901 + CELL[k] * 17)); c.restore(); }
    var im = c.getImageData(0, 0, cv.width, cv.height).data, w = cv.width, h = cv.height, out = new Uint8Array(im.length), y; for (y = 0; y < h; y++) out.set(im.subarray((h - 1 - y) * w * 4, (h - y) * w * 4), y * w * 4);
    bleed(out, w, h, 4, 2); TR.canvas = cv; return mipTex(out, w, h, 4, 2); }

  // 그림 한 칸을 감싸는 여섯 모서리(높이 셋 × 왼쪽·오른쪽, 0~1). 카드의 빈 곳까지 칠하지 않게 한다. d = 아래부터 위로 쌓인 RGBA, y0 = 이 높이 아래는 안 본다
  function hull(d, W, H, X, Y, w, h, y0) { var L = [], R = [], j, i, n = 64, top = 0, F = [[y0 || 0, 0, 1], [.5 + (y0 || 0) / 2, 0, 1], [1, 0, 1]], best = 1e9, out = F;
    for (j = 0; j < n; j++) { L[j] = 1; R[j] = 0; }
    for (j = 0; j < h; j++) { var k = Math.min(n - 1, j * n / h | 0), a = 1e9, b = -1, o = ((Y + j) * W + X) * 4 + 3; for (i = 0; i < w; i++) if (d[o + i * 4] > 60) { if (i < a) a = i; b = i; } if (b < 0) continue; for (i = Math.max(0, k - 1); i <= Math.min(n - 1, k + 1); i++) { L[i] = Math.min(L[i], Math.max(0, a / w - .02)); R[i] = Math.max(R[i], Math.min(1, (b + 1) / w + .02)); } top = k; }
    if (!top) return F; top = Math.min(1, (top + 2) / n); var b0 = y0 || 0;
    function side(E, s, ym) { var bb = null, ba = 1e9, q, j; for (q = 0; q <= 32; q++) { var m = q / 32, lo = s ? 0 : 1, hi = lo, ok = true; for (j = 0; j < n; j++) { if (R[j] <= L[j]) continue; for (var e = 0; e < 2; e++) { var y = (j + e) / n, t, v; if (y < b0 || y > top) continue; if (y <= ym) { t = (ym - y) / (ym - b0); } else t = (y - ym) / (top - ym); if (t < .02) { if (s ? E[j] > m : E[j] < m) { ok = false; break; } continue; } v = m + (E[j] - m) / t; if (y <= ym) lo = s ? Math.max(lo, v) : Math.min(lo, v); else hi = s ? Math.max(hi, v) : Math.min(hi, v); } if (!ok) break; } if (!ok || lo < 0 || lo > 1 || hi < 0 || hi > 1) continue; var ar = (s ? 1 : -1) * ((lo + m) * (ym - b0) + (m + hi) * (top - ym)); if (ar < ba) { ba = ar; bb = [lo, m, hi]; } } return bb && [ba, bb]; }
    for (j = 2; j < 15; j++) { var ym = b0 + (top - b0) * j / 16, l = side(L, 0, ym), r = side(R, 1, ym); if (l && r && l[0] + r[0] < best) { best = l[0] + r[0]; out = [[b0, l[1][0], r[1][0]], [ym, l[1][1], r[1][1]], [top, l[1][2], r[1][2]]]; } } return out; }
  function hullU(a) { var v = [], i, j; for (i = 0; i < a.length; i++) for (j = 0; j < 3; j++) v.push(new THREE.Vector3(a[i][j][0], a[i][j][1], a[i][j][2])); return v; }

  TR.util = { leaf: leaf, rgbs: rgbs, mul: mul, mix: mix, bleed: bleed, mipTex: mipTex };   // plant.js 가 함께 쓴다

  // ───────── 2. 가까운 나무 모양: 줄기·가지(관) + 잎가지 카드 ─────────
  function Geo() { this.p = []; this.n = []; this.c = []; this.u = []; this.f = []; }
  Geo.prototype.v = function (p, n, c, u, v, f) { this.p.push(p[0], p[1], p[2]); this.n.push(n[0], n[1], n[2]); this.c.push(c[0], c[1], c[2]); this.u.push(u, v); this.f.push(f[0], f[1], f[2]); };
  function nrm(a) { var l = Math.sqrt(a[0] * a[0] + a[1] * a[1] + a[2] * a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; }
  function crs(a, b) { return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]; }
  var Z0 = [0, 0, 0], FULL = false; function LO() { return !FULL && Q.density < .5; }   // 임포스터는 저화질에서도 온전한 나무로 굽는다
  // 관: pts = [[x,y,z,반지름],…]. strip = 껍질 줄(0~3)
  Geo.prototype.tube = function (pts, n, strip, k) { k = k || 1; var tl = 0, ac = 0, z; for (z = 1; z < pts.length; z++) tl += Math.abs(pts[z][1] - pts[z - 1][1]) + Math.abs(pts[z][0] - pts[z - 1][0]) + .01; for (var i = 0; i < pts.length - 1; i++) { var A = pts[i], B = pts[i + 1], d = nrm([B[0] - A[0], B[1] - A[1], B[2] - A[2]]), s = nrm(crs(d, Math.abs(d[1]) > .9 ? [1, 0, 0] : [0, 1, 0])), t = crs(d, s), v0 = .02 + ac / tl * .46, v1 = .02 + (ac += Math.abs(B[1] - A[1]) + Math.abs(B[0] - A[0]) + .01) / tl * .46, j;
    for (j = 0; j < n; j++) { var q = [], e; for (e = 0; e < 4; e++) { var jj = j + (e === 1 || e === 2 ? 1 : 0), P = e < 2 ? A : B, a = jj / n * PI2, ca = Math.cos(a), sa = Math.sin(a), nn = [s[0] * ca + t[0] * sa, s[1] * ca + t[1] * sa, s[2] * ca + t[2] * sa]; q.push([[P[0] + nn[0] * P[3], P[1] + nn[1] * P[3], P[2] + nn[2] * P[3]], nn, .75 + (strip * .25 + .015 + jj / n * .22) * .25, (e < 2 ? v0 : v1)]); }
      var C = [k, k, k], g = this; [0, 2, 1, 0, 3, 2].forEach(function (m) { g.v(q[m][0], q[m][1], C, q[m][2], q[m][3], Z0); }); } } };
  // 카드: 중심 p, 바라보는 방향 d, 눕힘 roll, 크기 w×h, 칸, 수관 정보 cr{c 중심, r 반지름들}
  Geo.prototype.card = function (p, d, roll, w, h, cell, cr, tint) { d = nrm(d); var s = crs([0, 1, 0], d); if (s[0] * s[0] + s[2] * s[2] < .01) s = [1, 0, 0]; s = nrm(s); var t = crs(d, s), cx = Math.cos(roll), sx = Math.sin(roll), S = [s[0] * cx + t[0] * sx, s[1] * cx + t[1] * sx, s[2] * cx + t[2] * sx], T = crs(d, S), ci = cell % 4, cj = 1 - (cell / 4 | 0), m = .012, g = this, V = [];
    [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(function (e) { var P = [p[0] + S[0] * e[0] * w / 2 + T[0] * e[1] * h / 2, p[1] + S[1] * e[0] * w / 2 + T[1] * e[1] * h / 2, p[2] + S[2] * e[0] * w / 2 + T[2] * e[1] * h / 2];
      var q = [(P[0] - cr.c[0]) / cr.r[0], (P[1] - cr.c[1]) / cr.r[1], (P[2] - cr.c[2]) / cr.r[2]], l = Math.sqrt(q[0] * q[0] + q[1] * q[1] + q[2] * q[2]), nn = nrm([q[0], q[1] * .7 + .62, q[2]]), ao = cl(.5 + l * .42 + q[1] * .12, .52, 1.06) * (tint || 1);   // 안쪽·아래쪽은 어둡게
      V.push([P, nn, [ao, ao, ao], ((e[0] + 1) / 2 * (1 - 2 * m) + m + ci) / 4, ((e[1] + 1) / 2 * (1 - 2 * m) + m + cj) / 2]); });
    [0, 1, 2, 0, 2, 3].forEach(function (i) { var a = V[i]; g.v(a[0], a[1], a[2], a[3], a[4], d); }); };

  // 활엽수: 줄기 → 굵은 가지(bough)마다 잎가지 카드 뭉치. o: H 높이, R 수관 반지름, y0 수관 아래, th 갈라지는 높이, nb 가지 수, m 가지당 카드, s 카드 크기, vase 위로 벌어짐, flat 우산형
  function broadTree(o) { var g = new Geo(), r = JRD.rng(o.seed), lo = LO(), nb = o.nb, md = !FULL && Q.density < .9, m = lo ? Math.ceil(o.m * .5) : md ? Math.round(o.m * .72) : o.m, sz = o.s * (lo ? 1.3 : md ? 1.12 : 1), Ry = (o.H - o.y0) / 2, cy = o.y0 + Ry, ln = o.lean || 0, cr = { c: [ln, cy - Ry * .12, 0], r: [o.R, Ry * 1.05, o.R] }, a0 = r() * 6, i, k, st = o.bark || 0, tr = o.tr, LB = [], fk = [ln * .5, o.th, 0, tr * .74];
    g.tube([[0, -.3, 0, tr * 1.45], [0, .35, 0, tr * 1.04], fk], lo ? 4 : 7, st, o.bk);
    for (i = 0; i < nb; i++) { var h = nb > 1 ? i / (nb - 1) : 1, hy = o.flat ? (i ? -.5 + .85 * ((i * .618) % 1) : .62) : -.72 + 1.56 * h, ring = o.prof ? o.prof((hy + 1) / 2) : Math.sqrt(Math.max(.08, 1 - hy * hy * .9)), a = a0 + i * 2.39996 + (r() - .5) * .5, rb = o.R * (o.rb || .46) * (.82 + r() * .36); if (o.flat) ring = i === 0 ? .05 : i < 4 ? .62 : .84 + .16 * ((i * .382) % 1); else if (i === nb - 1) ring = .3; if (o.flat && i) a = a0 + (i < 4 ? i * 2.094 : (i - 4) / (nb - 4) * PI2);
      var d = Math.max(0, o.R * ring - rb * .62), B = [ln + Math.cos(a) * d, cy + hy * Ry * .78, Math.sin(a) * d]; if (B[1] > o.H - rb * .5) B[1] = o.H - rb * .5;
      if (o.lead) { var y1 = cl(B[1] - o.R * .55, o.th * .7, o.H), w0 = tr * .3 * (1 - h * .25); if (!lo || i % 2 === 0) g.tube([[ln * .5, y1 - .1, 0, w0], [B[0] * .5, y1 + (B[1] - y1) * .5, B[2] * .5, w0 * .62], [B[0], B[1], B[2], w0 * .22]], lo ? 3 : 4, st, (o.bk || 1) * .86); }   // 원줄기에서 바로 나온 가지
      else LB.push([B, h]);
      var out = nrm([B[0] - ln, (B[1] - cy) * .7, B[2]]), tn = .93 + r() * .14;
      for (k = 0; k < m; k++) { var u = 1 - 2 * (k + .5) / m, w = Math.sqrt(1 - u * u), b = k * 2.39996 + i, D = nrm([Math.cos(b) * w + out[0] * .55, u * (o.flat ? .7 : 1) + .22 + out[1] * .3, Math.sin(b) * w + out[2] * .55]), P = [B[0] + D[0] * rb * .72, B[1] + D[1] * rb * (o.flat ? .5 : .66), B[2] + D[2] * rb * .72], f = sz * (.82 + r() * .36);
        g.card(P, [D[0] + (r() - .5) * .8, D[1] * .75 + (r() - .5) * .5, D[2] + (r() - .5) * .8], (r() - .5) * 1.1, f, f, o.cell, cr, tn); } }
    // 큰 가지 3~4개로 먼저 갈라지고, 거기서 잎 뭉치마다 다시 갈라진다
    if (!o.lead) { var np = lo ? 3 : o.np || 4, G = [], pa = a0 + .4; for (i = 0; i < np; i++) G.push([]); LB.forEach(function (q) { var b = Math.atan2(q[0][2], q[0][0] - ln), best = 0, bd = 9, j, d; for (j = 0; j < np; j++) { d = Math.abs(Math.atan2(Math.sin(b - pa - j * PI2 / np), Math.cos(b - pa - j * PI2 / np))); if (d < bd) { bd = d; best = j; } } G[best].push(q[0]); });
      G.forEach(function (L, j) { if (!L.length) return; var M = [0, 0, 0], kf = o.vase ? .42 : .5; L.forEach(function (q) { M[0] += q[0] / L.length; M[1] += q[1] / L.length; M[2] += q[2] / L.length; }); var w = tr * .56, mm = [fk[0] + (M[0] - fk[0]) * kf + (r() - .5) * o.R * .1, o.th + (M[1] - o.th) * (o.vase ? .5 : .42), M[2] * kf + (r() - .5) * o.R * .1, w * .66];
        g.tube([[fk[0], o.th - .12, 0, w], [fk[0] + (mm[0] - fk[0]) * .42, o.th + (mm[1] - o.th) * (o.flat ? .34 : .52), mm[2] * .42, w * .84], mm], lo ? 3 : 5, st, (o.bk || 1) * .92);
        L.forEach(function (B, n) { if (lo && n % 2) return; var e = mm[3] * .72; g.tube([mm.slice(0, 3).concat(e), [mm[0] + (B[0] - mm[0]) * .5 + (r() - .5) * .3, mm[1] + (B[1] - mm[1]) * .62, mm[2] + (B[2] - mm[2]) * .5 + (r() - .5) * .3, e * .6], [B[0], B[1], B[2], e * .2]], 3, st, (o.bk || 1) * .82); }); }); }
    if (o.lead) g.tube([fk, [ln, o.H * .72, 0, tr * .3], [ln, o.H * .94, 0, .02]], 4, st, (o.bk || 1) * .8);
    if (o.fruit && !lo) for (k = 0; k < 16; k++) { var fa = r() * 6.28, fd = o.R * (.8 + r() * .25), fy = o.y0 + .5 + r() * 1.8, c1 = [ln + Math.cos(fa) * fd, fy, Math.sin(fa) * fd]; for (i = 0; i < 2; i++) { var e = i ? [.06, 0] : [0, .06], F = [1.75, .62, .1], q4 = [[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]]; q4.forEach(function (z) { g.v([c1[0] + z[0] * e[0], c1[1] + z[1] * .06, c1[2] + z[0] * e[1]], [0, .7, .7], F, .75 + .125 * .25 + .06, .3, Z0); }); } }
    return g; }
  // 삼나무(스기): 곧은 줄기 + 층층이 늘어진 잎다발. y0 = 잎이 시작하는 높이, R = 가장 넓은 반지름
  function sugi(o) { var g = new Geo(), r = JRD.rng(o.seed), lo = LO(), H = o.H, y0 = o.y0, n = o.n * (lo ? .5 : !FULL && Q.density < .9 ? .72 : 1) | 0, k, cr = { c: [0, y0 + (H - y0) * .3, 0], r: [o.R, (H - y0) * .72, o.R] }, tr = H * .0095 + .04;
    g.tube([[0, -.4, 0, tr * 1.35], [0, .5, 0, tr], [0, y0 + (H - y0) * .35, 0, tr * .6], [0, H - 1, 0, .03]], lo ? 4 : 7, 3, 1);
    if (!lo) for (k = 0; k < 4; k++) { var b = r() * 6.28, yb = y0 - .4 - r() * y0 * .22; g.tube([[0, yb, 0, .045], [Math.cos(b) * (.6 + r() * .7), yb + .1 - r() * .3, Math.sin(b) * (.6 + r() * .7), .015]], 3, 3, .8); }   // 마른 잔가지
    for (k = 0; k < n; k++) { var t = Math.pow((k + .5) / n, 1.02), y = y0 + (H - y0) * t * .97, rr = o.R * (t < .14 ? .6 + t / .14 * .4 : Math.pow(1 - (t - .14) / .86, .95)) * (.78 + r() * .44), a = k * 2.39996 + (r() - .5) * .7, s = (o.s * (1 - t * .6)) * (lo ? 1.35 : !FULL && Q.density < .9 ? 1.13 : 1) * (.85 + r() * .3), D = [Math.cos(a), .1 + r() * .4, Math.sin(a)];
      g.card([Math.cos(a) * rr * .62, y, Math.sin(a) * rr * .62], [D[0] + (r() - .5) * .9, D[1], D[2] + (r() - .5) * .9], (r() - .5) * .5, s, s * 1.25, CELL.sugi, cr, .92 + r() * .16); }
    g.card([0, H - .9, 0], [1, 0, .3], 0, 0.8, 2.8, CELL.sugi, cr); g.card([0, H - .9, 0], [-.3, 0, 1], 0, 0.8, 2.8, CELL.sugi, cr); return g; }
  // 정원 소나무: 굽은 줄기 + 층층이 떨어진 납작한 잎 판
  function matsu(o) { var g = new Geo(), r = JRD.rng(o.seed), lo = LO(), S = [[0, -.2, 0, .2], [.12, .9, .05, .15], [.55, 1.9, -.1, .12], [.35, 2.9, .1, .09], [.7, 3.9, 0, .05]], P = [[-.95, 1.75, .35, 1.0], [1.65, 2.05, -.35, 1.05], [.1, 2.55, -1.15, .95], [-.55, 3.1, .5, .95], [1.35, 3.3, .5, .85], [.65, 4.15, 0, .95]], i, k; g.tube(S, lo ? 4 : 6, 0, .95);
    P.forEach(function (q, i) { var s = S[1 + Math.min(3, i * .6 | 0)], cr = { c: [q[0], q[1] - .35, q[2]], r: [q[3], .8, q[3]] }; if (i < 5) g.tube([[s[0], s[1], s[2], .06], [q[0], q[1] - .12, q[2], .025]], 3, 0, .8);
      for (k = 0; k < (lo ? 4 : 8); k++) { var a = k * 2.4 + i, d = q[3] * (k ? .5 : 0); g.card([q[0] + Math.cos(a) * d, q[1] + (r() - .5) * .14, q[2] + Math.sin(a) * d], [Math.cos(a), k % 3 === 0 ? 1.5 : .35, Math.sin(a)], (r() - .5) * .3, q[3] * 1.35, q[3] * (k % 3 === 0 ? 1.2 : .72), CELL.matsu, cr); } }); return g; }
  // 대나무 한 무더기: 휘어진 줄기 + 위쪽 절반에 늘어진 잎
  function bamboo(o) { var g = new Geo(), r = JRD.rng(o.seed), lo = LO(), i, k, cr = { c: [0, 6.5, 0], r: [2.6, 6, 2.6] }; for (i = 0; i < (lo ? 3 : 7); i++) { var a = i * 2.4 + r() * .8, d = .2 + i * .17, x = Math.cos(a) * d, z = Math.sin(a) * d, h = o.H * (.8 + r() * .2), lx = Math.cos(a) * (.5 + r() * .8), lz = Math.sin(a) * (.5 + r() * .8);
      g.tube([[x, -.2, z, .06], [x + lx * .2, h * .5, z + lz * .2, .05], [x + lx, h * .97, z + lz, .015]], 3, 1, .82); for (k = 0; k < (lo ? 5 : 9); k++) { var t = .4 + .6 * (k + .5) / 9 * (lo ? 1.8 : 1), q = t < .5 ? .2 * t * 2 : .2 + (t - .5) * 1.6, s = (lo ? 2.9 : 2.35) * (1.2 - t * .45), b = r() * 6.28; g.card([x + lx * q + Math.cos(b) * .4, h * t, z + lz * q + Math.sin(b) * .4], [Math.cos(b), .2, Math.sin(b)], (r() - .5) * .7, s, s, CELL.bamboo, cr, .9 + r() * .2); } } return g; }

  // ───────── 3. 종류 표(치수 m. 실제 크기 = 표 × 배율) ─────────
  function K(H, hw, f, o) { o.H = H; return { H: H, hw: hw, f: f, o: o }; }
  var E = function (p) { return function (t) { return p[0] + (p[1] - p[0]) * Math.min(1, t / p[2]) - (t > p[2] ? (t - p[2]) / (1 - p[2]) * (p[1] - p[3]) : 0); }; };
  var KIND = {
    keyakiS: K(10, 3.1, broadTree, { seed: 5, R: 2.5, y0: 3.4, th: 2.9, tr: .16, nb: 9, m: 8, s: 1.75, vase: 1, cell: 0, rb: .5, prof: E([.55, 1, .68, .55]) }),            // 가로수 느티: 위로 벌어진 빗자루형
    keyakiS2: K(9.4, 3.1, broadTree, { seed: 23, R: 2.45, y0: 3.1, th: 2.7, tr: .15, nb: 9, m: 8, s: 1.7, vase: 1, cell: 0, rb: .5, prof: E([.6, 1, .6, .5]) }),
    ginkgo: K(10.5, 2.5, broadTree, { seed: 31, R: 1.85, y0: 2.6, th: 2.6, tr: .15, nb: 12, m: 7, s: 1.45, lead: 1, cell: 2, rb: .5, prof: E([.8, 1, .22, .28]) }),           // 가로수 은행: 좁은 원뿔, 곧은 원줄기
    plane: K(9.4, 2.9, broadTree, { seed: 44, R: 2.25, y0: 3.0, th: 2.9, tr: .19, bark: 1, nb: 8, m: 8, s: 1.75, lead: 1, cell: 1, rb: .54, prof: E([.7, 1, .45, .5]) }),       // 플라타너스: 얼룩 껍질
    keyaki: K(11, 5.0, broadTree, { seed: 11, R: 4.3, y0: 3.3, th: 2.6, tr: .3, nb: 13, m: 9, s: 2.5, vase: 1, cell: 0, rb: .42, prof: E([.55, 1, .6, .55]) }),
    kusu: K(8.6, 4.5, broadTree, { seed: 12, R: 3.8, y0: 1.9, th: 1.8, tr: .36, nb: 12, m: 9, s: 2.3, cell: 1, rb: .44 }),
    zouki: K(6.2, 2.9, broadTree, { seed: 13, R: 2.3, y0: 1.2, th: 1.1, tr: .13, nb: 8, m: 8, s: 1.65, cell: 1, rb: .5 }),
    momiji: K(5.6, 3.1, broadTree, { seed: 21, R: 2.6, y0: 1.6, th: 1.3, tr: .13, nb: 9, m: 7, s: 1.6, cell: 0, rb: .42, flat: 1 }),
    persim: K(5.2, 2.7, broadTree, { seed: 43, R: 2.1, y0: 1.5, th: 1.4, tr: .14, nb: 7, m: 8, s: 1.5, cell: 1, rb: .5, fruit: 1 }),
    sakura: K(7.6, 4.8, broadTree, { seed: 61, R: 3.9, y0: 2.5, th: 1.7, tr: .27, bark: 2, nb: 13, m: 9, s: 1.9, cell: 3, rb: .4, flat: 1 }),                               // 소메이요시노: 낮게 갈라진 우산형
    sakura2: K(7.0, 4.7, broadTree, { seed: 77, R: 3.8, y0: 2.4, th: 1.5, tr: .25, bark: 2, nb: 12, m: 9, s: 1.9, cell: 3, rb: .42, flat: 1 }),
    matsu: K(5.0, 2.9, matsu, { seed: 41 }),
    sugiA: K(24, 3.2, sugi, { seed: 1, R: 2.8, y0: 10.5, n: 60, s: 2.7 }), sugiB: K(23, 3.2, sugi, { seed: 2, R: 2.7, y0: 8, n: 66, s: 2.6 }),
    sugiS: K(21, 4.2, sugi, { seed: 4, R: 3.9, y0: 1.8, n: 74, s: 3.2 }), bamboo: K(12.5, 3.2, bamboo, { seed: 7 })
  }, KEYS = Object.keys(KIND);
  TR.KIND = KIND; TR.list = list;

  // ───────── 4. 재질 ─────────
  // 잎은 빛이 비쳐 지나간다: 해 반대쪽도 완전히 어두워지지 않게 감싸는 빛(wrap)
  var WRAP = null;
  var UH = { value: null }; function patch(sh, isNear) { sh.uniforms.uH = UH; WRAP = WRAP || THREE.ShaderChunk.lights_lambert_vertex.replace(/vLightFront \+= saturate\( dotNL \)/g, 'vLightFront += max(0., (dotNL + .55) / 1.55)');
    sh.vertexShader = 'attribute float iF;\nvarying float vF;\n' + (isNear ? 'attribute vec3 cn;\n' : 'attribute vec4 iU;\nattribute float iC;\nuniform vec3 uH[48];\nvec2 hq() { int k = int(floor(min(iU.x, iU.x + iU.z) * 8. + .1) + floor(iU.y * 2. + .1) * 8. + .5) * 3; if (position.y > 2.5) return vec2(position.x * .5 + .5, position.y > 3.5 ? iC : 0.); vec3 h = uH[k + int(position.y + .5)]; float x = position.x < -.5 ? h.y : position.x > .5 ? h.z : (h.y + h.z) * .5; return vec2(iU.z < 0. ? 1. - x : x, h.x); }\n') + sh.vertexShader.replace('#include <lights_lambert_vertex>', WRAP)
      .replace('#include <uv_vertex>', isNear ? '#include <uv_vertex>' : 'vec2 q = hq(); vUv = iU.xy + q * iU.zw;').replace('#include <beginnormal_vertex>', isNear ? '#include <beginnormal_vertex>' : 'vec2 hn = hq(); vec3 objectNormal = normalize(vec3((hn.x * 2. - 1.) * .7, .62 + hn.y * .4, .5));')
      .replace('#include <begin_vertex>', isNear ? '#include <begin_vertex>' : 'vec2 hp = hq(); vec3 transformed = vec3(hp.x * 2. - 1., hp.y, 0.);')
      .replace('#include <project_vertex>', '#include <project_vertex>\n vF = iF;' + (isNear ? '\n if (dot(cn, cn) > .1) { vec3 wn = normalize((modelViewMatrix * vec4(mat3(instanceMatrix) * cn, 0.)).xyz); vF *= smoothstep(.18, .42, abs(dot(normalize(mvPosition.xyz), wn))); }' : ''));   // 옆으로 선 카드는 사라지게(얇은 선 방지)
    sh.fragmentShader = 'varying float vF;\n' + sh.fragmentShader.replace(/gl_FrontFacing/g, 'true').replace('#include <lights_lambert_fragment>', '#include <lights_lambert_fragment>')
      .replace('#include <alphatest_fragment>', 'float aa = clamp((diffuseColor.a - .5) / max(fwidth(diffuseColor.a), .02) + .5, 0., 1.) * vF; if (aa < .06) discard; diffuseColor.a = aa;'); JRD.BAKE.patchV(sh, true);
  }
  function mkMat(map, isNear) { var m = new THREE.MeshLambertMaterial({ map: map, vertexColors: true, side: THREE.DoubleSide }); m.alphaToCoverage = true; m.extensions = { derivatives: true }; m.onBeforeCompile = function (sh) { patch(sh, isNear); }; m.customProgramCacheKey = function () { return isNear ? 'treeN' : 'treeI'; }; return m; }

  // ───────── 5. 배치 기록 ─────────
  TR.reset = function () { list.length = 0; near = {}; imp = null; grp = null; };
  TR.add = function (kind, x, y, z, ry, sx, sy) { var k = KIND[kind], h = JRD.W.hash(x * .37, z * .53), h2 = JRD.W.hash(z * .71, x * .29), f = (.9 + h * .2) * (kind.indexOf('sakura') ? 1 : .88), hv = kind.indexOf('sakura') ? .1 : .03; if (!k) return; sx = sx || 1; sy = sy || sx; list.push({ far: kind === 'sugiA' || kind === 'sugiB' ? 95 + JRD.W.hash(x * 1.7, z * 2.3) * 520 : 9999, k: kind, x: x, y: y, z: z, c: Math.cos(ry || 0), s: Math.sin(ry || 0), sx: sx, sy: sy, r: Math.max(k.hw * sx, k.H * sy * .5) * 1.12, hy: k.H * sy * .5, cr: f * (1.01 - hv * .5 + h2 * hv), cg: f, cb: f * (.98 + hv * .5 - h2 * hv) }); };
  // 템플릿 흉내: W.stamp(B, tpl, …) 로 그대로 찍을 수 있다. shadow = 접지 그림자 크기
  TR.tpl = function (kind, sc, shadow) { var B = new JRD.Builder(), k = KIND[kind]; B.tree = kind; B.tsc = sc || 1; B.shadow = shadow === undefined ? { r: k.o.R ? k.o.R * .8 * B.tsc : 1.4, h: k.H * .45 * B.tsc } : shadow; return B; };

  // ───────── 6. 마무리: 텍스처·모양·임포스터 굽기 ─────────
  function toGeo(g) { var b = new THREE.BufferGeometry(); b.setAttribute('position', new THREE.Float32BufferAttribute(g.p, 3)); b.setAttribute('normal', new THREE.Float32BufferAttribute(g.n, 3)); b.setAttribute('color', new THREE.Float32BufferAttribute(g.c, 3)); b.setAttribute('uv', new THREE.Float32BufferAttribute(g.u, 2)); b.setAttribute('cn', new THREE.Float32BufferAttribute(g.f, 3)); return b; }
  function inst(geo, mat, cap) { var m = new THREE.InstancedMesh(geo, mat, cap); m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); m.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(cap * 3).fill(1), 3); m.instanceColor.setUsage(THREE.DynamicDrawUsage); m.fa = new THREE.InstancedBufferAttribute(new Float32Array(cap), 1); m.fa.setUsage(THREE.DynamicDrawUsage); geo.setAttribute('iF', m.fa); m.frustumCulled = false; m.matrixAutoUpdate = false; m.count = 1; m.renderOrder = .5; m.cap = cap;   /* 건물·땅을 먼저 그려 가려진 잎은 색칠하지 않게 */ m.n = 0; return m; }
  function bake(renderer, geos, used) { var lo = Q.density < .5, w = lo ? 1024 : 2048, h = w / 2, rt = new THREE.WebGLRenderTarget(w, h, { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, format: THREE.RGBAFormat }), sc = new THREE.Scene(), cam, px = new Uint8Array(w * h * 4), old = renderer.getRenderTarget(), oc = new THREE.Color(), oa = renderer.getClearAlpha(); renderer.getClearColor(oc);
    var m = new THREE.ShaderMaterial({ uniforms: { map: { value: LEAF } }, side: THREE.DoubleSide, vertexShader: 'attribute vec3 cn; attribute vec3 color; varying vec2 u; varying vec3 c; varying float e; void main(){ u = uv; c = color * (.88 + .2 * normal.y + .05 * normal.z); e = dot(cn,cn) < .1 ? 1. : smoothstep(.18,.42,abs(cn.z)); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }', fragmentShader: 'uniform sampler2D map; varying vec2 u; varying vec3 c; varying float e; void main(){ vec4 t = texture2D(map,u); if (t.a * e < .45) discard; gl_FragColor = vec4(t.rgb * c, 1.); }' });
    renderer.setRenderTarget(rt); renderer.setClearColor(0x4a5a34, 0); renderer.clear(); renderer.autoClear = false; KEYS.forEach(function (k, i) { if (!used[k]) return; var D = KIND[k], me = new THREE.Mesh(geos[k], m); cam = new THREE.OrthographicCamera(-D.bw, D.bw, D.bh, -.1, -40, 40); sc.add(me); rt.viewport.set(i % 8 * w / 8 + 2, (i / 8 | 0) * h / 2 + 1, w / 8 - 4, h / 2 - 3); renderer.setRenderTarget(rt); renderer.render(sc, cam); sc.remove(me); });
    renderer.autoClear = true; renderer.readRenderTargetPixels(rt, 0, 0, w, h, px); renderer.setRenderTarget(old); renderer.setClearColor(oc, oa); rt.dispose(); m.dispose(); bleed(px, w, h, 8, 2); TR.impPix = { d: px, w: w, h: h }; return mipTex(px, w, h, 8, 2); }
  TR.finish = function (scene, q) { Q = q; if (!list.length) return; var renderer = JRD.main.get().renderer, used = {}, geos = {}, cnt = {}; list.forEach(function (t) { used[t.k] = 1; }); nearD = Q.density < .5 ? 24 : Q.density < .9 ? 36 : 46; band = nearD * .24;
    LEAF = leafTex(); var nm = mkMat(LEAF, true); grp = new THREE.Group(); grp.matrixAutoUpdate = false; var dm = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: LEAF, alphaTest: .5, side: THREE.DoubleSide });
    var full = {}; KEYS.forEach(function (k) { if (!used[k]) return; var D = KIND[k], g = D.f(D.o), i; geos[k] = toGeo(g); D.tris = g.p.length / 9; FULL = true; g = D.f(D.o); FULL = false; full[k] = toGeo(g); D.bh = D.bw = 0; D.cb = 99; for (i = 0; i < g.p.length; i += 3) { if (g.f[i] || g.f[i + 1] || g.f[i + 2]) D.cb = Math.min(D.cb, g.p[i + 1]); D.bh = Math.max(D.bh, g.p[i + 1]); D.bw = Math.max(D.bw, Math.abs(g.p[i])); } D.bh *= 1.005; D.cb = Math.max(0, D.cb / D.bh - .01); });
    var IT = bake(renderer, full, used); for (var fk in full) full[fk].dispose();
    // 가까운 나무가 동시에 몇 그루까지 되는지 미리 세어 버퍼 크기를 정한다
    list.forEach(function (t) { var n = 0; list.forEach(function (o) { if (o.k === t.k && Math.abs(o.x - t.x) < nearD * 2 && Math.abs(o.z - t.z) < nearD * 2) n++; }); if (!(cnt[t.k] >= n)) cnt[t.k] = n; });
    KEYS.forEach(function (k) { if (!used[k]) return; var m = near[k] = inst(geos[k], nm, cnt[k] + 1); m.castShadow = !!Q.shadows; m.customDepthMaterial = dm; grp.add(m); });
    // 임포스터 판 = 수관(가로 2칸) + 좁은 줄기 1칸. y = -1 은 수관 아래 높이(iC). 빈 곳을 안 그려 겹쳐 칠하기를 줄인다(가운데 정점 법선은 앞, 양끝은 옆을 보게 해 둥글게 빛을 받는다)
    var G = { p: [], n: [], c: [], u: [], f: [] }; /* y = 0~2: 수관 윤곽의 높이 칸, 3·4: 줄기 아래·위 */ [[-1, 0, 0, 1], [0, 1, 0, 1], [-1, 0, 1, 2], [0, 1, 1, 2], [-.3, .3, 3, 4]].forEach(function (s) { [[s[0], s[2]], [s[1], s[2]], [s[1], s[3]], [s[0], s[2]], [s[1], s[3]], [s[0], s[3]]].forEach(function (e) { var n = nrm([e[0] * .7, .62 + Math.max(0, e[1]) * .4, .5]); G.p.push(e[0], e[1], 0); G.n.push(n[0], n[1], n[2]); G.c.push(1, 1, 1); G.u.push((e[0] + 1) / 2, e[1]); G.f.push(0, 0, 0); }); });
    imp = inst(toGeo(G), mkMat(IT, false), list.length + 1); imp.geometry.deleteAttribute('cn'); imp.ua = new THREE.InstancedBufferAttribute(new Float32Array((list.length + 1) * 4), 4); imp.ua.setUsage(THREE.DynamicDrawUsage); imp.geometry.setAttribute('iU', imp.ua); imp.ca = new THREE.InstancedBufferAttribute(new Float32Array(list.length + 1), 1); imp.ca.setUsage(THREE.DynamicDrawUsage); imp.geometry.setAttribute('iC', imp.ca); grp.add(imp);
    var IP = TR.impPix, ha = []; KEYS.forEach(function (k, i) { ha[i] = used[k] ? hull(IP.d, IP.w, IP.h, Math.round((i % 8 / 8 + .002) * IP.w), Math.round(((i / 8 | 0) / 2 + .001) * IP.h), Math.round((1 / 8 - .004) * IP.w), Math.round((.5 - .003) * IP.h), KIND[k].cb) : [[0, 0, 1], [.5, 0, 1], [1, 0, 1]]; }); UH.value = hullU(ha); TR.hulls = ha; if (!window.__KEEP) TR.impPix = null; KEYS.forEach(function (k, i) { KIND[k].uv = [i % 8 / 8 + .002, (i / 8 | 0) / 2 + .001, 1 / 8 - .004, .5 - .003]; }); scene.add(grp); };

  // ───────── 7. 매 프레임: 화면 안 나무만 골라 행렬을 채운다(할당 0) ─────────
  var fr = null, pm = null, VB = [], VD, SO, MARK, CNT = new Int32Array(66);
  function put(m, t, c, s, sx, sy, y, f) { var i = m.n++, a = m.instanceMatrix.array, o = i * 16, b = m.instanceColor.array; a[o] = c * sx; a[o + 1] = 0; a[o + 2] = -s * sx; a[o + 3] = 0; a[o + 4] = 0; a[o + 5] = sy; a[o + 6] = 0; a[o + 7] = 0; a[o + 8] = s * sx; a[o + 9] = 0; a[o + 10] = c * sx; a[o + 11] = 0; a[o + 12] = t.x; a[o + 13] = y; a[o + 14] = t.z; a[o + 15] = 1; b[i * 3] = t.cr; b[i * 3 + 1] = t.cg; b[i * 3 + 2] = t.cb; m.fa.array[i] = f; return i; }
  function done(m) { m.count = m.n; m.visible = m.n > 0; if (!m.n) return; var A = m.instanceMatrix, C = m.instanceColor; A.updateRange.count = m.n * 16; C.updateRange.count = m.n * 3; m.fa.updateRange.count = m.n; A.needsUpdate = C.needsUpdate = m.fa.needsUpdate = true; if (m.ua) { m.ua.updateRange.count = m.n * 4; m.ua.needsUpdate = true; m.ca.updateRange.count = m.n; m.ca.needsUpdate = true; } }
  TR.update = function (cam) { if (!grp || !cam) return; if (!fr) { fr = new THREE.Frustum(); pm = new THREE.Matrix4(); }
    cam.updateMatrixWorld(); pm.copy(cam.matrixWorld).invert(); pm.premultiply(cam.projectionMatrix); fr.setFromProjectionMatrix(pm); var P = fr.planes, cx = cam.matrixWorld.elements[12], cz = cam.matrixWorld.elements[14], far = Q.drawDist + 5, far2 = far * far, i, j, k, sh = Q.shadows, ox = nearD - band, om = nearD - band * .5;
    for (k in near) near[k].n = 0; imp.n = 0;
    // ① 화면 안 나무를 거리 칸(가까울수록 촘촘)으로 나누고 ② 가까운 칸부터 채운다 — 앞 나무가 뒤 나무를 가려 겹쳐 칠하기가 준다
    var N = list.length, nv = 0, b; if (VB.length < N) { VB = new Uint8Array(N); VD = new Float32Array(N); SO = new Int32Array(N); MARK = new Uint8Array(N); } CNT.fill(0);
    for (i = 0; i < N; i++) { var t = list[i], dx = cx - t.x, dz = cz - t.z, d2 = dx * dx + dz * dz; if (d2 > far2) continue; var ok = true, yc = t.y + t.hy; for (j = 0; j < 4; j++) { var p = P[j], n = p.normal; if (n.x * t.x + n.y * yc + n.z * t.z + p.constant < -t.r) { ok = false; break; } } if (!ok && !(sh && d2 < 1156)) continue;
      var d = Math.sqrt(d2); b = d < 128 ? d / 4 | 0 : 32 + Math.min(31, (d - 128) / 16 | 0); VB[i] = b; VD[i] = d; CNT[b + 1]++; nv++; MARK[i] = 1; }
    for (b = 0; b < 64; b++) CNT[b + 1] += CNT[b]; for (i = 0; i < N; i++) if (MARK[i]) { MARK[i] = 0; SO[CNT[VB[i]]++] = i; }
    for (var q = 0; q < nv; q++) { i = SO[q]; t = list[i]; d = VD[i]; if (d > t.far + 20) continue;   // 숲 나무는 멀수록 솎는다(95m 부터 조금씩, 20m 에 걸쳐 흐려짐)
      var K0 = KIND[t.k], fN = d < om ? 1 : d < nearD ? (nearD - d) / (nearD - om) : 0, fI = d > t.far ? 1 - (d - t.far) / 20 : d > om ? 1 : d > ox ? (d - ox) / (om - ox) : 0;
      if (fN > 0) { var m = near[t.k]; if (m.n < m.cap) put(m, t, t.c, t.s, t.sx, t.sy, t.y, fN); }
      if (fI > 0) { j = put(imp, t, (cz - t.z) / d, (cx - t.x) / d, K0.bw * t.sx, (K0.bh + .1) * t.sy, t.y - .1 * t.sy, fI); var u = imp.ua.array; imp.ca.array[j] = K0.cb; j *= 4; if ((i & 1)) { u[j] = K0.uv[0] + K0.uv[2]; u[j + 2] = -K0.uv[2]; } else { u[j] = K0.uv[0]; u[j + 2] = K0.uv[2]; } u[j + 1] = K0.uv[1]; u[j + 3] = K0.uv[3]; } }
    for (k in near) done(near[k]); done(imp); };
})();
