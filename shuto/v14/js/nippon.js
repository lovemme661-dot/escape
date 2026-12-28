// nippon.js (v14: 앞줄 폭·높이·색 다양화, 낮은 지붕 줄 삭제 / K8: 블렌더로 구운 입체 창 모듈 + 층 규칙 + 뒷줄) — 국도 246호 고가 양옆에 좁은 일본식 건물 한 줄. 로딩 때 한 번 만들고(결정적 난수), 그리기는 200 m 묶음. 저화질은 난간·실외기·계단을 뺀다.
(function () {
  'use strict';
  var SH = JRD.SHUTO, CI = JRD.CITY, T0 = -410;
  var W=[[11,44,99,99,99,99,99,99,99,99,99,99,24,23,23,23,28,35,41,44,99,99,99,28,26,26,26,26,26,26,26,26,26,26,26,26,26,26,27,27,27,29,29,99,99,99,43,33,27,25,24,24,24,25,26,26,26,25,25,25,26,26,26,26,25,25,25,25,25,99,27,27,27,27,27,27,27,27,26,26,26,26,26,26,26,26,26,99,25,25,25,26,26,26,26,26,26,26,25,99,99,99,27,27,27,28,28,28,28,28,28,29,32,99,99,99,99,99,99,99,99,99,99,99,99,99,99,30,30,19,19,14,22,32,45,28,17,13,18,20,17,14,18,18,24,24,11,27,27,27,28,28,28,28,99,99,99,99,99,99,99,37,30,26,20,25,26,25,25,25,26,26,26,27,28,27],[17,17,19,18,19,20,21,24,24,25,25,26,26,33,37,28,28,28,28,28,28,27,28,28,28,27,27,27,28,27,27,27,27,27,27,27,27,27,27,27,27,27,27,27,27,27,28,39,29,26,26,27,26,26,26,26,26,26,26,26,26,25,25,25,25,25,26,26,99,99,99,99,36,27,27,27,27,27,27,27,27,27,27,27,27,27,27,27,27,27,27,27,27,27,36,25,25,25,25,25,25,25,26,25,25,25,26,26,26,26,26,33,33,26,26,99,99,99,99,26,26,27,27,27,27,27,27,27,26,26,26,26,26,17,18,18,18,18,17,17,17,18,23,22,22,21,20,19,19,18,18,19,25,42,99,99,32,33,34,36,41,99,99,99,99,99,25,26,34,26,26,26,26,26,26,26]], TR=[[99,99,99,99,99,99,99,99,99,99,99,99,99,99,99,99,99,99,99,99,99,99,99,99,99,99,99,99,99,99,99,99,99,99,99,99,99,99,99,99,99,99,99,99,99,99,99,99,99,99,99,99,99,99,99,99,99,99,99,99,99,99,99,99,99,99,99,99,99,99,99,99,99,99,99,19,17,17,99,99,99,99,99,99,99,19,17,19,17,17,17,17,17,17,18,99,99,19,18,19,99,99,99,99,99,99,99,99,99,99,99,99,99,99,99,99,99,99,99,99,99,99,99,99,99,99,99,99,99,99,99,99,99,99,99,99,99,99,99,99,99,99,99,99,99,99,99,99,99,99,99,99,99,99,99,99,99,99,99,99,99,99,99,99,99,99,99,99,99,99,99,99,99,99,99,99],[99,99,99,99,99,99,99,99,99,99,99,99,99,99,99,99,99,99,99,99,99,99,99,99,99,99,99,99,99,99,99,99,99,99,99,99,99,99,99,99,99,99,99,99,99,99,99,99,99,99,99,99,20,18,18,17,17,99,99,99,18,18,18,18,19,18,18,99,99,99,99,99,99,18,18,20,99,99,17,17,18,18,18,18,18,18,18,19,99,99,18,18,18,17,17,18,18,18,18,19,17,17,18,18,18,18,18,18,18,18,18,20,99,99,99,99,99,99,99,99,99,99,18,18,20,99,99,99,99,99,99,99,99,99,99,99,99,99,99,99,99,99,99,99,99,99,99,99,99,99,99,99,99,99,99,99,99,99,99,99,99,99,99,99,99,99,99,99,99,99,99,99,99,99,99,99]]; // 5 m 칸(t=-410~)마다 기존 벽·나무의 가장 가까운 |l|. [0]=l<0, [1]=l>0
  var NP = JRD.NIPPON = { list: [] };
  // 모듈 폭(m)·층높이. 종류 ty: 0 띠창 사무 1 맨션 2 쌍창 3 작은 창 타일 4 커튼월
  var MW = [3.6, 5.7, 3.2, 2.4, 1.5], KMIN = [1, 1, 1, 2, 3], FH = [3.5, 2.95, 3.5, 3.5, 3.5], VAR = [['office0', 'office1', 'office2'], ['man0', 'man1', 'man2'], ['twin0', 'twin1'], ['small0', 'small1'], ['curt0', 'curt1']];
  var CROSS = [[[-300, -286], [-66, -54], [166, 180]], [[-182, -170], [56, 67], [256, 268], [392, 404]]];
  var BT0 = -402, BT1 = 462;
  var NEAR0 = 16.25, START = 370;   // v13: 앞줄 최소 |l|, 출발 구간(t > START)

  // ── 1. 자리 잡기 ──
  function plan() {
    var r = JRD.rng(24603), out = [];
    [0, 1].forEach(function (k) {
      var side = k ? 1 : -1, t = BT0 + r() * 4, prevN = 7, prevTy = -1, prevCol = -1, run = 0;
      var f0 = {}, sunx = SH.sun[0], sunz = SH.sun[2];
      while (t < BT1 - 5) {
        var ty; do { ty = [0, 0, 0, 1, 1, 1, 2, 3, 3, 2][r() * 10 | 0]; } while (ty === prevTy); if (out.length % 19 === 7) ty = 4;
        // v14: 연필 건물(4~6 m)만 줄지어 서면 장난감 같다 — 10채 중 4채쯤은 8~16 m 폭(사무동·맨션)
        var wt = ty !== 3 && r() < .4 ? 8 + 8 * r() : 4.4 + 2 * Math.pow(r(), 1.5);
        var mw = MW[ty], w = mw * Math.max(KMIN[ty], Math.min(Math.floor((wt > 7 ? 16.5 : 5.75) / mw), Math.round(wt / mw))), tc = t + w / 2, cr = CROSS[k].filter(function (c) { return t + w > c[0] && t < c[1]; })[0];
        if (cr) { var kk = Math.floor((cr[0] - t) / mw); if (kk >= KMIN[ty]) { w = kk * mw; tc = t + w / 2; } else { t = cr[1]; continue; } }
        var wm = 99, tm = 99, i; for (i = Math.floor((t - 1 - T0) / 5); i <= Math.floor((t + w + 1 - T0) / 5); i++) { if (W[k][i] < wm) wm = W[k][i]; if (TR[k][i] < tm) tm = TR[k][i]; }
        if (wm < 14.5) { t += 6; continue; }
        // v13: 앞줄은 뒤로(방호벽 8.75 에서 7 m 이상), 출발 자리는 더 멀리. 왼쪽(차로 쪽)은 카메라가 가까워 더 물린다
        var st = t > START, f = st ? 33 + .6 * r() : side > 0 ? 32.6 + .6 * r() : 28.5 + .8 * r();
        if (!st) f = Math.max(NEAR0, Math.min(f, Math.max(wm - .6, side > 0 ? 32 : 28)));
        if (tm < 90) f = Math.max(f, tm + 2.4);
        var back = f + 2.9 + .4 * r();
        SH.frame(tc, f0);
        var sunSide = (f0.nx * side * sunx + f0.nz * side * sunz) > 0;
        var d = 1 + (r() * 4 | 0), up = r() < .5 ? -1 : 1, n = prevN + up * d; if (n < 5 || n > (sunSide ? 9 : 11)) n = prevN - up * d; n = Math.max(5, Math.min(sunSide ? 9 : 11, n));
        var col; do { col = r() * 20 | 0; } while (prevCol >= 0 && Math.abs(LUM[col] - LUM[prevCol]) < .06);
        out.push({ k: k, side: side, t: tc, w: w, front: f, back: back, start: st, n: n, ty: ty, col: col, seed: r() * 97 | 0, sunSide: sunSide, tree: tm });
        prevN = n; prevTy = ty; prevCol = col; run++;
        var gap = .4 + .4 * r(); if (run >= 5 + (r() * 3 | 0)) { gap = 3.4 + 2 * r(); run = 0; out[out.length - 1].alley = true; }
        t += w + gap;
      }
    });
    return out;
  }

  // ── 2. 그림(512 배열). 칸 하나 = 폭 tw × 높이 th (m) 로 그려 늘어남 없이 붙인다. alpha 0 = 유리 ──
  var TS = 512, L = {}, TILE = [];
  var FONT = '"Yu Gothic","Meiryo","Hiragino Kaku Gothic ProN","Noto Sans CJK JP","Noto Sans JP",sans-serif';
  function atlas() {
    var list = [];
    function tile(name, tw, th, draw) {
      var c = document.createElement('canvas'), m = document.createElement('canvas'); c.width = c.height = m.width = m.height = TS;
      var x = c.getContext('2d', { willReadFrequently: true }), g = m.getContext('2d', { willReadFrequently: true }), r = JRD.rng(31 + list.length * 7);
      x.scale(TS / tw, TS / th); g.scale(TS / tw, TS / th);
      var P = {
        r: r, w: tw, h: th,
        box: function (a, b, w, h, col) { x.fillStyle = col; x.fillRect(a, b, w, h); g.clearRect(a, b, w, h); },
        glass: function (a, b, w, h, col) { var gr = x.createLinearGradient(0, b, 0, b + h); gr.addColorStop(0, col || '#50565c'); gr.addColorStop(1, '#31363a'); x.fillStyle = gr; x.fillRect(a, b, w, h); g.fillStyle = '#000'; g.fillRect(a, b, w, h); },
        text: function (s, cx, cy, px, col, maxW) { x.save(); x.translate(cx, cy); x.scale(.01, .01); x.font = '700 ' + (px * 100) + 'px ' + FONT; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = col; x.fillText(s, 0, 0, maxW ? maxW * 100 : undefined); x.restore(); g.clearRect(cx - (maxW || px * s.length) / 2, cy - px / 2, maxW || px * s.length, px); },
        noise: function (n, a) { for (var i = 0; i < n; i++) { x.fillStyle = 'rgba(' + (r() < .5 ? '40,34,30,' : '255,250,240,') + (a * r()).toFixed(3) + ')'; x.fillRect(r() * tw, r() * th, .06 + r() * .1, .03 + r() * .05); } },
        grid: function (sx, sy, col, lw) { x.fillStyle = col; var v; for (v = 0; v < tw - .001; v += sx) x.fillRect(v, 0, lw, th); for (v = 0; v < th - .001; v += sy) x.fillRect(0, v, tw, lw); }
      };
      draw(P, x);
      var d = x.getImageData(0, 0, TS, TS).data, md = g.getImageData(0, 0, TS, TS).data, i;
      for (i = 0; i < d.length; i += 4) d[i + 3] = 255 - md[i + 3];
      L[name] = list.length; TILE.push([tw, th]); list.push(d);
    }
    [['さくら内科', '#f4f2ec', '#1f5c3a'], ['まなび学習塾', '#274a86', '#fff6c8'], ['かえで不動産', '#8a2f28', '#fff4e4'], ['つばめ歯科', '#e8f1ea', '#215a78'], ['麺処 こまど', '#f0c34a', '#3a1c10'], ['あおば法律事務所', '#e9e6dd', '#2c2a30'], ['喫茶 こはる', '#4a3428', '#f4e6c8'], ['三軒坂整骨院', '#dfe8ee', '#1e3f63'], ['英会話 リーフ', '#2f6a68', '#f2f6ee'], ['酒処 うたまる', '#2b2830', '#ffd9a0']].forEach(function (s, i) {
      tile('sg' + i, 4.2, 3.5, function (p) { p.box(0, 0, 4.2, 3.5, '#cfcbc3'); p.noise(250, .08); p.glass(.12, .2, 3.96, 2.3); var v; for (v = 1.1; v < 4; v += .99) p.box(v, .2, .06, 2.3, '#b0b3b5');
        if (i % 3 === 2) p.box(.2, .3, 3.8, .9, '#d8d2c4'); p.text(s[0], 2.1, i % 3 === 2 ? .75 : 1.35, .42, i % 3 === 2 ? '#2b2b30' : '#f7f3e8', 3.6); p.box(0, 2.55, 4.2, .78, s[1]); p.text(s[0], 2.1, 2.95, .52, s[2], 3.9); });
    });
    // 세로 돌출 간판 0.9 x 4.5 m: 0~3 한 상호(한 색 바탕), 4~5 층별 작은 칸(흰 바탕에 색 글씨)
    [['喫茶灯台', '#ece9e0', '#5a3226'], ['そら整骨院', '#2f4560', '#f0ede4'], ['英会話ソラ', '#ece9e0', '#24504e'], ['麻雀しらかば', '#6e3530', '#f0eade'], [['内科', '学習塾', '美容室', '写真館'], '#ece9e0', ['#2b5f78', '#2d3d66', '#7a3a44', '#3a4048']], [['歯科', '不動産', '鍼灸院', '行政書士'], '#ece9e0', ['#24503f', '#7a2f28', '#3a4048', '#2d3d66']]].forEach(function (s, i) {
      tile('vsign' + i, .9, 4.5, function (p) { p.box(0, 0, .9, 4.5, '#8f9092'); p.box(.04, .04, .82, 4.42, s[1]);
        function col(str, cy, hh, c) { var ch = str.split(''), px = Math.min(.64, hh / ch.length / 1.04); ch.forEach(function (k, q) { p.text(k === 'ー' ? '｜' : k, .45, cy + (q - (ch.length - 1) / 2) * px * 1.04, px, c, .66); }); }
        if (typeof s[0] === 'string') col(s[0], 2.25, 3.9, s[2]); else s[0].forEach(function (nm, j) { if (j) p.box(.04, .04 + j * 1.105 - .02, .82, .04, '#8f9092'); col(nm, .04 + j * 1.105 + .55, .96, s[2][j]); }); });
    });
    // 옥상 간판 6 x 3 m(2:1). 지어낸 상호 8종, 글자는 폭의 70% 안팎
    [['松風不動産', '売買・賃貸のご相談', '#eeece6', '#24503f'], ['みどり歯科', '土曜日も診療', '#eeece6', '#285a72'], ['ひかり学院', '個別指導 受付中', '#eeece6', '#2d3d66'], ['ホテル汐見', 'この先 出口すぐ', '#33405a', '#ece6d6'], ['あおば設備', '給排水・空調工事', '#e9e7e0', '#3a4048'], ['こまど珈琲', '自家焙煎の店', '#5c483b', '#efe6d4'], ['月極駐車場', '三軒坂パーキング', '#eeece6', '#843a31'], ['丸北倉庫', '保管・配送・梱包', '#dfe2e0', '#33506a']].forEach(function (s, i) {
      tile('bill' + i, 6, 3, function (p) { var px = Math.min(1.0, 4.2 / s[0].length); p.box(0, 0, 6, 3, '#a9adb0'); p.box(.08, .08, 5.84, 2.84, s[2]); p.text(s[0], 3, 1.2, px, s[3], 4.3); p.box(1.1, 1.93, 3.8, .045, s[3]); p.text(s[1], 3, 2.34, .42, s[3], 4.0); });
    });
    var data = new Uint8Array(TS * TS * 4 * list.length); list.forEach(function (d, i) { data.set(d, i * TS * TS * 4); });
    var tx = new THREE.DataTexture2DArray(data, TS, TS, list.length); tx.format = THREE.RGBAFormat; tx.type = THREE.UnsignedByteType; tx.wrapS = tx.wrapT = THREE.RepeatWrapping; tx.magFilter = THREE.LinearFilter; tx.minFilter = THREE.LinearMipmapLinearFilter; tx.generateMipmaps = true; tx.unpackAlignment = 4;
    tx.anisotropy = Math.min(JRD.LITE_DRAW ? 4 : 8, JRD.main.get().renderer.capabilities.getMaxAnisotropy()); tx.needsUpdate = true; return tx;
  }

  // 구운 모듈(js/nippon_tex.js): 색 + 보조(법선·재질·덮임) 배열 2장. 칸 번호 = 100 + 순번
  function baked() {
    TILE[99] = [1, 1];
    var T = JRD.NTEX, W = T.w, H = T.h, n = T.names.length, aniso = Math.min(8, JRD.main.get().renderer.capabilities.getMaxAnisotropy());
    T.names.forEach(function (nm, i) { L[nm] = 100 + i; TILE[100 + i] = T.size[i]; }); L.plain = L.conc;
    var tex = ['c', 'a'].map(function (k) { var t = new THREE.DataTexture2DArray(new Uint8Array(W * H * 4 * n), W, H, n); t.format = THREE.RGBAFormat; t.type = THREE.UnsignedByteType; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = JRD.LITE_DRAW ? Math.min(2, aniso) : aniso; return t; });
    function fill() { ['c', 'a'].forEach(function (k, q) { var c = document.createElement('canvas'); c.width = W; c.height = H * n; var x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(T[k], 0, 0); var d = tex[q].image.data; for (var i = 0; i < n; i++) d.set(x.getImageData(0, i * H, W, H).data, i * W * H * 4); tex[q].needsUpdate = true; }); }
    if (T.n === 2) fill(); else T.ready = fill;
    return tex;
  }

  // ── 3. 모양 ──
  var TH = 0, WIN = 99;   // WIN = 셰이더가 그리는 작은 창 판
  var BODY, DET, G;   // G = 지금 만드는 곳(BODY 또는 DET)
  function Buf() { this.p = []; this.u = []; this.i = []; this.c = []; this.n = []; }
  // 네 점(아래 왼→아래 오른→위 오른→위 왼, 밖에서 본 방향)
  function quad(P, U, lay, col, ao, sun, seed, N, emit) {
    var idx = [0, 1, 2, 0, 2, 3], a = P[0], b = P[1], c = P[2];
    var ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
    if ((uy * vz - uz * vy) * N[0] + (uz * vx - ux * vz) * N[1] + (ux * vy - uy * vx) * N[2] < 0) idx = [0, 2, 1, 0, 3, 2];
    var low = cur && P[2][1] < cur.deck - 5 ? 1 : 0; for (var k = 0; k < 6; k++) { var j = idx[k], q = P[j]; G.p.push(q[0], q[1], q[2]); G.u.push(U[j][0], U[j][1]); G.i.push(lay + 1000 * (cur ? Math.round(cur.deck) : 0), seed + (emit || 0) * 128 + low * 256 + TH * 512, sun); var o = ao[j]; G.c.push(col[0] * o, col[1] * o, col[2] * o); G.n.push(N[0], N[1], N[2]); }
  }
  function hex(h, k) { k = k || 1; return [parseInt(h.substr(1, 2), 16) / 255 * k, parseInt(h.substr(3, 2), 16) / 255 * k, parseInt(h.substr(5, 2), 16) / 255 * k]; }
  // v14: 흰색·크림 일색(20 중 14)이면 종이 모형처럼 보인다 — 도쿄 가로의 타일·도장 색(회색·갈색 타일·청회색)을 섞는다
  var CH = ['#ecebe6', '#e4e2dc', '#f0eee8', '#dcdad3', '#d9cdb4', '#cdbd9f', '#c9b89a', '#b9bab6', '#a9aaa7', '#9c9d9b', '#8e8f8d', '#c4c5c2', '#a58a74', '#8f7562', '#b39c86', '#7d6b5e', '#9fa6ab', '#b2b8bb', '#77797a', '#e8e4da'];
  var LUM = CH.map(function (h) { return (parseInt(h.substr(1, 2), 16) * .3 + parseInt(h.substr(3, 2), 16) * .55 + parseInt(h.substr(5, 2), 16) * .15) / 255; });
  var COLS = CH.map(function (h) { return hex(h); });
  var cur;   // 지금 건물
  function pt(u, d, y) { var c = cur; return [c.x + c.tx * u + c.nx * d, y, c.z + c.tz * u + c.nz * d]; }   // d = 앞면에서 안쪽(+)
  function aoAt(y) { var k = Math.max(0, Math.min(1, (y - cur.g) / 17)); return .58 + .42 * k; }
  // 세운 면: (u0,d0)→(u1,d1), 바깥 법선(uu,dd)
  function wall(u0, d0, u1, d1, y0, y1, nu, nd, lay, col, o) {
    if (nd > .99 || nu < -.99) return;
    o = o || {}; var c = cur, N = [c.tx * nu + c.nx * nd, 0, c.tz * nu + c.nz * nd];
    var a = pt(u0, d0, y0), b = pt(u1, d1, y0);
    if ((b[0] - a[0]) * N[2] - (b[2] - a[2]) * N[0] < 0) { var s = a; a = b; b = s; }
    var len = Math.hypot(b[0] - a[0], b[2] - a[2]), tw = TILE[lay][0], th = o.th || TILE[lay][1];
    var rx = o.rx ? o.rx : o.fit || o.one ? 1 : o.round ? Math.max(1, Math.round(len / tw)) : len / tw;
    var sunY = o.sunY === undefined ? -1e9 : o.sunY;
    var cuts = [y0]; if (o.ao !== 0 && c.g + 17 > y0 + 1 && c.g + 17 < y1 - 1) cuts.push(c.g + 17); cuts.push(y1); cuts.sort(function (p, q) { return p - q; });
    for (var i = 0; i + 1 < cuts.length; i++) {
      var ya = cuts[i], yb = cuts[i + 1], va = o.fit ? (ya - y0) / (y1 - y0) : (ya - (o.vbase === undefined ? y0 : o.vbase)) / th, vb = o.fit ? (yb - y0) / (y1 - y0) : (yb - (o.vbase === undefined ? y0 : o.vbase)) / th;
      var aa = o.ao === 0 ? 1 : aoAt(ya), ab = o.ao === 0 ? 1 : aoAt(yb);
      if (o.grad) { aa *= .88 + .12 * Math.max(0, Math.min(1, (ya - o.grad[0]) / (o.grad[1] - o.grad[0]))); ab *= .88 + .12 * Math.max(0, Math.min(1, (yb - o.grad[0]) / (o.grad[1] - o.grad[0]))); }
      if (o.shade) { aa *= 1 - (1 - o.shade) * (ya - y0) / (y1 - y0); ab *= 1 - (1 - o.shade) * (yb - y0) / (y1 - y0); }
      quad([[a[0], ya, a[2]], [b[0], ya, b[2]], [b[0], yb, b[2]], [a[0], yb, a[2]]], [[0, va], [rx, va], [rx, vb], [0, vb]], lay, col, [aa, aa, ab, ab], Math.max(-1e4, Math.min(1e4, sunY)), o.seed === undefined ? c.seed : o.seed, N, o.emit);
    }
  }
  function flat(u0, u1, d0, d1, y, up, col, ao, lay) { var a = ao === undefined ? 1 : ao; quad([pt(u0, d0, y), pt(u1, d0, y), pt(u1, d1, y), pt(u0, d1, y)], [[0, 0], [(u1 - u0) / 2, 0], [(u1 - u0) / 2, (d1 - d0) / 2], [0, (d1 - d0) / 2]], lay === undefined ? L.plain : lay, col, [a, a, a, a], up > 0 ? -1e4 : 1e4, cur.seed, [0, up, 0]); }
  // 상자: faces 문자열 f(앞) b(뒤) l r t u(밑)
  function box(u0, u1, d0, d1, y0, y1, faces, col, lay, o) {
    lay = lay === undefined ? L.plain : lay; o = o || { ao: 0, sunY: -1e9 }; var fo = { ao: o.ao, sunY: o.sunY, fit: o.fit, emit: o.emit };
    if (faces.indexOf('f') >= 0) wall(u0, d0, u1, d0, y0, y1, 0, -1, o.front === undefined ? lay : o.front, col, fo);
    if (faces.indexOf('b') >= 0) wall(u0, d1, u1, d1, y0, y1, 0, 1, lay, col, fo);
    if (faces.indexOf('l') >= 0) wall(u0, d0, u0, d1, y0, y1, -1, 0, lay, col, fo);
    if (faces.indexOf('r') >= 0) wall(u1, d0, u1, d1, y0, y1, 1, 0, lay, col, fo);
    if (faces.indexOf('t') >= 0) flat(u0, u1, d0, d1, y1, 1, col, .85);
    if (faces.indexOf('u') >= 0 && !(cur.deck !== undefined && y0 < cur.deck + 1)) flat(u0, u1, d0, d1, y0, -1, col, .5);
  }

  // 옥상 간판(R10): 판은 건물 안(앞면·옆면과 나란히 ㄱ자), 높이 ≤ 보이는 높이의 28%(3.6 m), 폭 ≤ 앞면 x0.92, 다리 1.2 m 는 옥상 바닥 위
  function billboard(b, w, roof, nextH) {
    var S = NP.sg, c = cur, D = b.back - b.front, visH = roof - c.deck, bh = Math.floor(Math.min(3.6, .279 * visH) * 100) / 100;
    if (S.boards.length >= 6 || S.n[b.k] >= 3 || b.t - S.last[b.k] < 120 || bh < 1.75 || b.w < 9) return;
    var by = b.top + 1.2, bw = Math.min(2 * bh, b.w * .92), bws = Math.min(bw, D * .92 - .2), side = bws >= bh * 1.5 && nextH < by;
    var k = S.boards.length, bl = L['bill' + k], steel = hex('#72767c'), i0 = G.p.length / 3;
    S.n[b.k]++; S.last[b.k] = b.t;
    function panel(uc, dc, Nx, Nz, pw) {
      var o = pt(uc, dc, 0), rx = Nz, rz = -Nx, N = [Nx, 0, Nz], B = [-Nx, 0, -Nz];   // r = 보는 사람의 오른쪽
      function P(u, y, back) { return [o[0] + rx * u - Nx * back, y, o[2] + rz * u - Nz * back]; }
      function face(u0, u1, y0, y1, back, lay, col, nn, emit) { quad([P(u0, y0, back), P(u1, y0, back), P(u1, y1, back), P(u0, y1, back)], [[0, 0], [1, 0], [1, 1], [0, 1]], lay, col, [1, 1, 1, 1], -1e4, c.seed, nn, emit); }
      face(-pw / 2, pw / 2, by, by + bh, 0, bl, [.9, .9, .9], N, 1);
      face(-pw / 2, pw / 2, by, by + bh, .07, L.plain, hex('#8d949c'), B);
      [N, B].forEach(function (n) {
        [-pw / 2 + .25, 0, pw / 2 - .25].forEach(function (u) { face(u - .08, u + .08, b.top, by + bh * .8, .22, L.plain, steel, n); face(u - .05, u + .05, b.top, by + bh * .45, .8, L.plain, steel, n); face(u - .04, u + .04, by - .25, by - .15, .5, L.plain, steel, n); });
        face(-pw / 2 + .2, pw / 2 - .2, by - .25, by - .1, .16, L.plain, steel, n); face(-pw / 2 + .2, pw / 2 - .2, by + bh * .7, by + bh * .7 + .1, .16, L.plain, steel, n); });
    }
    panel(w - .12 - bw / 2, .12, -c.nx, -c.nz, bw);                 // 길 쪽(앞면과 나란히)
    if (side) panel(w - .12, .12 + bws / 2, c.tx, c.tz, bws);       // 다가오는 차 쪽(옆면과 나란히)
    S.boards.push({ g: G, i0: i0, i1: G.p.length / 3, k: b.k, t: +b.t.toFixed(1), name: k, x: c.x, z: c.z, tx: c.tx, tz: c.tz, nx: c.nx, nz: c.nz, w: b.w, D: D, top: b.top, roof: roof, deck: c.deck, bw: +bw.toFixed(2), bws: side ? +bws.toFixed(2) : 0, bh: +bh.toFixed(2), leg: +(by - b.top).toFixed(2) });
  }

  function hash(a, b) { var h = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return h - Math.floor(h); }
  // 앞면: 층 x 모듈 칸마다 따로 붙인다(칸마다 커튼·블라인드가 다르다)
  function front(w, y1, floors, ty, col, sunY, balc) {
    var mw = MW[ty], fh = FH[ty], k = Math.round(2 * w / mw), V = VAR[ty], i, j;
    for (i = 0; i < floors; i++) for (j = 0; j < k; j++) {
      var h = hash(cur.seed + i * 3.7, j + i * .31), bj = Math.floor(hash(cur.seed, i * 5.3) * k), v = ty === 4 ? (j === bj || (h < .08 && j === (bj + 1) % k) ? 1 : 0) : Math.floor(h * V.length);
      if (ty === 1 || ty === 2 || ty === 3) v = Math.floor(hash(cur.seed, j * 2.3 + .7) * V.length);
      var fy = y1 + i * fh, sd = Math.floor(hash(cur.seed + j * 7.7, i * 3.1) * 97), u0 = -w + j * mw, u1 = -w + (j + 1) * mw;
      if (balc) { wall(u0, 0, u1, 0, fy, fy + fh - .75, 0, -1, L[V[v]], col, { one: 1, sunY: sunY, th: fh, vbase: fy, seed: sd }); wall(u0, 0, u1, 0, fy + fh - .75, fy + fh, 0, -1, L[V[v]], col, { one: 1, sunY: sunY, th: fh, vbase: fy, seed: sd, shade: .55 }); }
      else wall(u0, 0, u1, 0, fy, fy + fh, 0, -1, L[V[v]], col, { one: 1, sunY: sunY, seed: sd });
    }
  }
  // 옆벽: 판 이음 + 층 줄에 맞춘 작은 창 한 줄(틀·유리·창턱을 면으로) + 배수관·배기구
  function sideWall(u, nu, D, y0, y1, floors, fh, topY, col, so, win) {
    if (nu < 0) return;
    var o = { sunY: so, th: fh, vbase: y1, grad: [cur.deck - 4, topY] }, i;
    wall(u, 0, u, D, y0, topY, nu, 0, L.blank, col, o);
    if (D < 3) return;   // -t 쪽 옆면은 달리는 방향에서 안 보인다
    function slab(out, d0, d1, ya, yb, c) { var x = u + nu * out; wall(x, d0, x, d1, ya, yb, nu, 0, L.plain, c, { ao: 0, sunY: so, rx: .2, th: 4 }); }
    var sill = hex('#e6e4de'), keep = G;
    // v12: 건물마다 창 자리·크기 4가지. 0 작은 창 둘, 1 넓은 창 한 줄, 2 좁고 긴 창(한 층 걸러), 3 창 없이 배관만
    var hv = hash(cur.seed * 1.7 + 3, D * 3.1), v = Math.floor(hv * 4), j = hash(cur.seed, D) * .12;
    var ww = [.7, 1.55, .46, 0][v], wh = [.9, 1.05, 1.5, 0][v], wy = [1.0, 1.05, .7, 0][v];
    var as = v === 0 ? [D * (.14 + j), D * (.6 + j)] : v === 1 ? [D * (.3 + 2 * j)] : [D * (.56 + 2 * j)];
    if (win && v < 3) as.forEach(function (a) { a = Math.min(a, D - ww - .4); if (a < .3) return; for (var i = v === 2 ? cur.seed % 2 : 0; i < floors; i += v === 2 ? 2 : 1) { var yb = y1 + i * fh + wy; if (yb < cur.deck - 7) continue;
      var x = u + nu * .04; wall(x, a - .05, x, a + ww + .05, yb - .07, yb + wh, nu, 0, WIN, sill, { ao: 0, sunY: so, fit: 1, rx: 1, seed: (cur.rear || v === 2) ? 1 : 0 }); } });
    G = DET; TH = 1;
    if (D > 5 && so - .5 < topY - 1.2) { var pd = D * (v === 1 ? .84 : v === 2 ? .3 : .76); box(u, u + .09, pd, pd + .1, Math.max(y0, so - .5), topY - .25, 'rf', hex('#a9aaa8'), L.conc, { ao: 0, sunY: so });
      if (v === 3) box(u, u + .07, D * .24, D * .24 + .08, Math.max(y0, so - 4), topY - .6 - 2 * j * fh, 'rf', hex('#8f918f'), L.conc, { ao: 0, sunY: so });
      TH = 0; for (i = cur.seed % 2; i < floors; i += 2) { var vy = y1 + i * fh + 2.1; if (vy > so) { slab(.04, pd - 1.3, pd - 1.0, vy, vy + .3, hex('#8f9395')); } } }
    TH = 0; G = keep;
  }
  function pane(u0, u1, d, y0, y1, lay, col, o) { wall(u0, d, u1, d, y0, y1, 0, -1, lay, col, o); wall(u0, d, u1, d, y0, y1, 0, 1, lay, col, o); }
  var WHITE = [.92, .92, .92];

  function nearFirst(g) {
    var P = g.attributes.position.array, I = g.index ? g.index.array : null, n = I ? I.length / 3 : P.length / 9, bd = (g.userData.body || n * 3) / 3, K = new Float32Array(n), t, a, b, c, q, id = [], id2 = [];
    for (t = 0; t < n; t++) { a = (I ? I[t * 3] : t * 3) * 3; b = (I ? I[t * 3 + 1] : t * 3 + 1) * 3; c = (I ? I[t * 3 + 2] : t * 3 + 2) * 3; q = SH.toTL((P[a] + P[b] + P[c]) / 3, (P[a + 2] + P[b + 2] + P[c + 2]) / 3); K[t] = -Math.round(q.t / 8) * 8 + Math.abs(q.l) * 1.5; (t < bd ? id : id2).push(t); }
    var f = function (x, y) { return K[x] - K[y] || x - y; }; id.sort(f); id2.sort(f); id = id.concat(id2);
    var o = new Uint32Array(n * 3); for (t = 0; t < n; t++) for (c = 0; c < 3; c++) o[t * 3 + c] = I ? I[id[t] * 3 + c] : id[t] * 3 + c; g.setIndex(new THREE.BufferAttribute(o, 1));
  }
  function building(b, r, prevH, nextH) {
    var f = SH.frame(b.t, {}), s = b.side;
    var c = cur = { x: f.x + f.nx * s * b.front, z: f.z + f.nz * s * b.front, tx: f.tx, tz: f.tz, nx: f.nx * s, nz: f.nz * s, seed: b.seed, rear: b.rear };
    var w = b.w / 2, D = b.back - b.front, deck = f.y, rear = b.rear;
    var g = 1e9; [[-w, 0], [w, 0], [-w, D], [w, D]].forEach(function (q) { var p = pt(q[0], q[1], 0); g = Math.min(g, SH.demY(p[0], p[2])); });
    c.g = g; c.deck = deck;
    var ty = b.ty, fh = FH[ty], hk = r(), hr = rear ? (b.bill ? 12 + 4 * r() : 4 + 18 * r() * r()) : hk < .12 ? -1.2 - 2.5 * r() : hk < .42 ? 2 + 5 * r() : hk < .8 ? 8 + 6 * r() : b.w > 7.5 ? 15 + 8 * r() : 9 + 5 * r();   // v14: 고가 위로 2~4층이 아니라 실제 246 가로처럼 3~8층 위까지 섞는다
    // v13: 지붕(난간 포함) 상한 — 방호벽 15 m 안 9 m, 30 m 안 16 m. 앞줄은 화면 위로 잘리지 않는 높이까지
    var lim = rear ? (b.front < 42 ? 26 : 34) : b.start ? 5.5 : b.front < 23.75 ? 9 : Math.min(b.w > 7.5 ? 24 : 15, 3.5 + .7 * (b.front - 4.5)); if (b.start) hr = Math.min(hr, 4);
    var y1 = g + 3.5 + (b.seed % 9) * .12;
    var floors = Math.max(2, Math.round((deck + hr - y1) / fh)), maxF = Math.floor((g + 4.5 * b.w - y1) / fh); floors = Math.max(2, Math.min(floors, maxF));
    if (Math.abs(y1 + floors * fh - prevH) < 1.6) floors += floors > 3 && (floors >= maxF || hk < .5) ? -1 : 1;
    while (floors > 1 && y1 + floors * fh > deck + lim - 1) floors--;
    var n = floors + 1, top = y1 + floors * fh, room9 = deck + lim - top;
    var col = ty === 4 ? hex('#cfd2d3') : COLS[b.col], par = .55 + .45 * r(), sunY = g + 11 + 6 * r(), i, j;
    b.n = n; b.top = top; b.g = g; b.deck = deck;
    var trim = [col[0] * .88, col[1] * .88, col[2] * .88];
    G = BODY;
    var balc = ty === 1 && !rear;
    // 1층
    var ns = Math.max(1, Math.round(2 * w / 3.6));
    for (j = 0; j < ns; j++) wall(-w + j * 2 * w / ns, 0, -w + (j + 1) * 2 * w / ns, 0, g - .8, y1, 0, -1, ty === 4 ? L.curt0 : (b.seed + j) % 2 ? L.shop0 : L.shop1, col, ty === 4 ? { one: 1, emit: 1, th: y1 - g + .8 } : { one: 1 });
    // 앞면
    var shops = !rear && b.seed % 3 === 0 && ty !== 1 ? Math.min(2, floors) : 0;
    front(w, y1, floors, ty, col, sunY, balc);
    for (i = 0; i < shops; i++) { var lo = y1 + i * fh; if (lo < deck - 5) continue; var sl = L['sg' + (b.seed + i * 3) % 10];
      wall(-w + .1, -.07, w - .1, -.07, lo + .08, lo + .72, 0, -1, sl, [.92, .92, .92], { rx: 1, th: 2.9, vbase: lo + .08 - .05 * 2.9, ao: 0, sunY: sunY }); }
    // 옆·뒤. 옆집보다 위로 나온 부분만 해를 받는다
    var scol = ty === 4 ? hex('#d3d5d5') : col;
    [[-1, prevH], [1, nextH]].forEach(function (q) { sideWall(q[0] * w, q[0], D, g - .8, y1, floors, fh, top + par, scol, q[1] + .2, ty !== 4 && (!rear || b.seed % 2)); });
    wall(-w, D, w, D, g + 4, top + par, 0, 1, L.blank, scol, { sunY: sunY, th: fh, vbase: y1 });
    // 난간벽·갓돌·옥상 바닥
    wall(-w, 0, w, 0, top, top + par, 0, -1, L.conc, col, { sunY: sunY });
    var cp = hex('#cfccc4'), py = top + par;
    box(-w - .05, w + .05, -.06, .2, py, py + .09, 'fblrtu', cp, L.conc, { ao: 0, sunY: top });
    box(-w - .05, -w + .15, .2, D + .04, py, py + .09, 'lrt', cp, L.conc, { ao: 0, sunY: top });
    box(w - .15, w + .05, .2, D + .04, py, py + .09, 'lrt', cp, L.conc, { ao: 0, sunY: top });
    flat(-w, w, 0, D, top, 1, hex(['#c4c2bc', '#9fb0a2', '#cfcac0'][b.seed % 3]), .9, L.roof);
    wall(-w, .2, w, .2, top, py, 0, 1, L.conc, trim, { ao: 0, sunY: top + .1 });
    // 옥탑: 폭 25~40 %, 높이 2.4~2.8, 앞면에서 2.5 m 이상 뒤, 옆에서 .8 m 이상 안
    var pw = Math.min(3.6, b.w * (.26 + .13 * r())), pu = -w + .8 + r() * Math.max(0, b.w - 1.6 - pw), ph = 2.4 + .4 * r(), pd = Math.max(2.5, Math.min(D - 3, D * .55)), pf = Math.min(D - .3, pd + 2.8);
    if (r() < (rear ? .45 : .7) && pf - pd > 1.2 && pw > 1.4 && room9 >= ph) {
      wall(pu, pd, pu + pw, pd, top, top + ph, 0, -1, L.pent, col, { one: 1, sunY: top });
      box(pu, pu + pw, pd, pf, top, top + ph, 'blr', col, L.conc, { ao: 0, sunY: top });
      flat(pu, pu + pw, pd, pf, top + ph, 1, trim, .9, L.roof); }
    // 층 이음 띠(얇은 돌출)
    if (!balc && !rear && (ty === 0 || ty === 2 || ty === 3) && b.seed % 2) for (i = 0; i <= floors; i++) { var yy = y1 + i * fh; TH = 1; box(-w, w, -.1, 0, yy - .09, yy + .07, 'ftu', hex('#cbc7be'), L.conc, { ao: 0, sunY: sunY }); TH = 0; }
    if (rear) { if (b.bill) billboard(b, w, top + par, nextH); b.foot = { x: c.x, z: c.z, tx: c.tx, tz: c.tz, nx: c.nx, nz: c.nz, w: w, D: D }; return; }
    var room = 2;   // v13: 앞줄이 모두 16 m 밖이라 차양·베란다가 나올 자리는 늘 있다
    // 베란다(맨션): 슬래브 150 + 난간(콘크리트 / 세로살 / 유리). 맨 위는 처마 슬래브
    if (balc) {
      var bd = Math.max(.55, Math.min(1.1, room)), rail = b.seed % 3, slab = hex('#d2cec5');
      for (i = 0; i < floors; i++) { var fy = y1 + i * fh; G = BODY;
        box(-w, w, -bd, 0, fy - .18, fy, 'frtu', slab, L.conc, { ao: 0, sunY: sunY });
        if (rail < 2) { var pc = rail ? hex('#b4b8bb') : col;
          box(-w, w, -bd, -bd + .1, fy, fy + 1.1, 'f', pc, L.conc, { ao: 0, sunY: sunY });
          [-w, w - .1].forEach(function (u) { box(u, u + .1, -bd, 0, fy, fy + 1.1, 'r', pc, L.conc, { ao: 0, sunY: sunY }); });
          box(-w, w, -bd - .03, -bd + .13, fy + 1.1, fy + 1.16, 'ftu', rail ? hex('#d4d7d9') : cp, L.conc, { ao: 0, sunY: sunY });
          box(w - .13, w + .02, -bd, 0, fy + 1.1, fy + 1.16, 'rt', rail ? hex('#d4d7d9') : cp, L.conc, { ao: 0, sunY: sunY }); }
        else { var nb = Math.round(2 * w / 1.14);
          wall(-w, -bd + .03, w, -bd + .03, fy, fy + 1.12, 0, -1, L.gpanel, WHITE, { rx: nb, sunY: sunY, th: 1.1 });
          wall(w, -bd + .03, w, 0, fy, fy + 1.12, 1, 0, L.gpanel, WHITE, { rx: 1, th: 1.1, sunY: sunY });
          wall(-w, -bd + .03, -w, 0, fy, fy + 1.12, 1, 0, L.gpanel, WHITE, { rx: 1, th: 1.1, sunY: sunY });
          box(-w, w, -bd, -bd + .07, fy + 1.12, fy + 1.17, 'ftu', hex('#c6c9cc'), L.conc, { ao: 0, sunY: sunY }); }
        if (fy < deck - 4) continue;
        G = DET;
        for (j = 0; j < Math.floor(2 * w / 2.85); j++) { var hb = hash(cur.seed + i * 7.1, j * 3.3 + 1), bu = -w + .35 + j * 2.85;
          if (hb < .09) box(bu, bu + 1.25, -bd - .1, -bd - .05, fy + .5, fy + 1.2, 'flrt', hex(['#e8e3da', '#b9c6d4', '#d8b9ae', '#c9c4a8'][j + i & 3]), L.conc, { ao: 0, sunY: sunY });
          else if (hb < .24) { TH = 1; box(bu, bu + 1.9, -bd * .5, -bd * .5 + .035, fy + 2.02, fy + 2.055, 'fu', hex('#c6c9cc'), L.conc, { ao: 0, sunY: sunY }); TH = 0;
            for (var q = 0; q < 3; q++) if (hash(j + q, i + cur.seed) < .75) wall(bu + .1 + q * .6, -bd * .5, bu + .55 + q * .6, -bd * .5, fy + 2.02 - .5 - .4 * hash(q, j + i), fy + 2.02, 0, -1, L.conc, hex(['#f0eee8', '#9db2c8', '#d9a7a0', '#8f9a8c', '#e6d9a8'][(q + i + j + cur.seed) % 5]), { ao: 0, sunY: sunY }); }
          else if (hb < .38 && rail) for (var q2 = 0; q2 < 3; q2++) { var pu2 = bu + q2 * .42; box(pu2, pu2 + .24, -bd + .1, -bd + .3, fy, fy + .24, 'flt', hex('#8a5a44'), L.conc, { ao: 0, sunY: sunY }); box(pu2 - .03, pu2 + .27, -bd + .08, -bd + .32, fy + .24, fy + .42 + .2 * hash(q2, i), 'flrt', hex('#56704a'), L.conc, { ao: 0, sunY: sunY }); } }
        TH = 1; for (j = 1; j < Math.round(2 * w / 5.7); j++) box(-w + j * 5.7 - .03, -w + j * 5.7 + .03, -bd + .1, -.02, fy, fy + fh - .15, 'flr', hex('#e2dfd8'), L.conc, { ao: 0, sunY: sunY }); TH = 0;
      }
      G = BODY; box(-w - .04, w + .04, -bd - .04, 0, top - .12, top + .06, 'flrtu', slab, L.conc, { ao: 0, sunY: top - 1 });
    }
    // 세로 돌출 간판(드물게, 한 건물 하나): 모서리에 브래킷 2개. 노면 0.8 m 위 ~ 옥상선 0.6 m 아래, 자리가 없으면 안 붙인다
    var H = top - g;
    if (ty !== 1 && r() < .26 && room > 1.0 && H > 9 && NP.sg.vs.length < 8) {
      r(); var S = NP.sg, q0 = r(), q1 = r(), su = w - .09, hi = top + par - .6, lo = Math.max(y1 + .2, deck + 1.2), sh = Math.min(4.5, hi - lo), ni = lots[lots.indexOf(b) + 1];
      var hid = ni && ni.k === b.k && ni.front < b.front - .6 && ni.t - b.t - (ni.w + b.w) / 2 < 3;
      var vi = 0, ok = false; for (var q = 0; q < 6 && !ok; q++) { vi = (S.v + q) % 6; ok = !S.vs.some(function (o) { return o.tile === vi && Math.abs(o.t - b.t) < 250; }); }   // 250 m 안에 같은 상호 없음
      if (sh >= 3.4 && !hid && ok) {
        var sy = lo + (hi - lo - sh) * (.5 + .5 * q1), vl = L['vsign' + vi], i0 = G.p.length / 3; S.v++;
        [-1, 1].forEach(function (e) { var u = su + e * .09, N = [c.tx * e, 0, c.tz * e]; var a = pt(u, -1.0, sy), bb = pt(u, -.1, sy); if ((bb[0] - a[0]) * N[2] - (bb[2] - a[2]) * N[0] < 0) { var t2 = a; a = bb; bb = t2; }
          quad([a, bb, [bb[0], sy + sh, bb[2]], [a[0], sy + sh, a[2]]], [[0, 0], [1, 0], [1, 1], [0, 1]], vl, [.9, .9, .9], [1, 1, 1, 1], -1e4, c.seed, N, 1); });
        box(su - .09, su + .09, -1.0, -.1, sy, sy + sh, 'ftu', hex('#85878c'));
        [sy + .35, sy + sh - .45].forEach(function (by) { box(su - .04, su + .04, -.1, .02, by, by + .09, 'lrtu', hex('#5f6166')); });
        S.vs.push({ t: +b.t.toFixed(1), k: b.k, tile: vi, overRoof: +(sy + sh - (top + par)).toFixed(2), aboveRoad: +(sy - deck).toFixed(2), h: +sh.toFixed(2) });
      }
    }
    // 1층 차양
    G = DET;
    if (room > .8 && r() < .65) box(-w + .2, w - .2, -.75, 0, g + 3.1, g + 3.3, 'flrtu', hex(['#3f5c52', '#8a3b32', '#41495e', '#b9ae98'][b.seed % 4]));
    // 옥상 난간: 가로대 2줄 + 기둥
    if (r() < .5) { var rc = hex('#c3c7ca'), np2 = Math.max(2, Math.round(2 * w / 1.8)); TH = 1;
      [py + .42, py + .8].forEach(function (ry) { box(-w + .05, w - .05, .08, .13, ry, ry + .06, 'ftu', rc, L.conc, { ao: 0, sunY: top }); });
      for (i = 0; i <= np2; i++) { var px = -w + .08 + i * (2 * w - .22) / np2; box(px, px + .06, .08, .13, py + .09, py + .86, 'flr', rc, L.conc, { ao: 0, sunY: top }); }
      TH = 0; }
    // 실외기 줄(받침대 위)
    var na = Math.min(3 + (r() * 3 | 0), Math.floor((2 * w - .8) / 1.05)), ad = .7 + r() * .4;
    if (D > 3) { for (i = 0; i < na; i++) { var ax = -w + .5 + i * 1.05; wall(ax, ad, ax + .85, ad, top + .3, top + .95, 0, -1, L.ac, WHITE, { one: 1, sunY: top }); box(ax, ax + .85, ad, ad + .32, top + .3, top + .95, 'blrt', hex('#d8d6cf'), L.conc, { ao: 0, sunY: top }); }
      box(-w + .4, -w + .5 + na * 1.05, ad, ad + .32, top + .22, top + .3, 'flrt', hex('#85878a'), L.conc, { ao: 0, sunY: top }); }
    if (D > 5 && hash(b.seed, 7.7) < .5) { var a2n = 2 + (b.seed % 3), a2d = ad + 1.2; for (i = 0; i < a2n && -w + 1.1 + i * .8 + .65 < w; i++) { var bx = -w + 1.1 + i * .8; wall(bx, a2d, bx + .65, a2d, top + .12, top + .62, 0, -1, L.ac, WHITE, { one: 1, sunY: top }); box(bx, bx + .65, a2d, a2d + .28, top + .12, top + .62, 'lrt', hex('#cfcec8'), L.conc, { ao: 0, sunY: top }); } }
    else if (D > 5 && hash(b.seed, 9.1) < .5) box(w - 2.4, w - .5, ad + 1.0, ad + 1.45, top + .2, top + .55, 'flrt', hex('#b9bcbc'), L.conc, { ao: 0, sunY: top });
    // 원통 물탱크 + 받침 + 사다리
    if (r() < .35 && D > 6.5 && 2 * w > 6 && room9 >= 2.7) { var tr = .75 + r() * .25, tu = pu + pw / 2 > 0 ? -w + .8 : w - .8 - 2 * tr, td = D - tr - .5, th = top + .8, tc = hex(r() < .5 ? '#d4d6d2' : '#a9b4ba'), cu = tu + tr;
      if (hash(b.seed, 2.2) < .5) { box(tu, tu + 2 * tr, td - tr * .7, td + tr * .7, top + .55, top + 1.85, 'flrt', tc, L.conc, { ao: 0, sunY: top }); box(tu - .03, tu + 2 * tr + .03, td - tr * .7 - .03, td - tr * .7, top + 1.17, top + 1.24, 'f', hex('#8d9296')); [0, 1, 2].forEach(function (q) { var lx = tu + .05 + q * (tr - .11); box(lx, lx + .12, td - tr * .6, td - tr * .6 + .12, top, top + .55, 'flr', hex('#85878a')); }); }
      else {
      for (i = 0; i < 10; i++) { var a0 = i * Math.PI / 5, a1 = a0 + Math.PI / 5, am = a0 + Math.PI / 10; wall(cu + Math.cos(a0) * tr, td + Math.sin(a0) * tr, cu + Math.cos(a1) * tr, td + Math.sin(a1) * tr, th, th + 1.8, Math.cos(am), Math.sin(am), L.conc, tc, { ao: 0, sunY: top }); }
      flat(cu - tr * .7, cu + tr * .7, td - tr * .7, td + tr * .7, th + 1.8, 1, tc, .95);
      [-.6, .6].forEach(function (e) { box(cu + e * tr - .05, cu + e * tr + .05, td - .05, td + .05, top, th, 'flr', hex('#85878a')); });
      [-.2, .2].forEach(function (e) { box(cu + e - .02, cu + e + .02, td - tr - .1, td - tr - .06, top, th + 1.95, 'flr', hex('#9a9da0')); });
      TH = 1; for (i = 1; i < 8; i++) box(cu - .2, cu + .2, td - tr - .09, td - tr - .07, top + i * .32, top + i * .32 + .035, 'ft', hex('#9a9da0')); TH = 0; } }
    // 옥상 배관·가는 안테나(10채에 1개)·모서리 배수관
    TH = 1; if (r() < .6 && D > 4) box(-w + .3, w - .3, D * .55, D * .55 + .09, top + .12, top + .21, 'ft', hex('#b4b2ad')); TH = 0;
    if (b.seed % 10 === 3 && D > 4 && room9 >= 1.6) { TH = 1; var av = D * .6, ax2 = 0, ay = top + 1.5; box(ax2, ax2 + .04, av, av + .04, top, ay, 'flr', hex('#9a9ca0')); for (i = 0; i < 4; i++) box(ax2 - .35 + i * .04, ax2 + .39 - i * .04, av, av + .025, ay - i * .16, ay - i * .16 + .025, 'f', hex('#9a9ca0')); TH = 0; }
    TH = 1; [-1, 1].forEach(function (e) { if (r() < .6) { var u0 = e * (w - .14); box(u0 - .045, u0 + .045, -.11, -.02, g, top + .05, 'flr', hex('#b9b7b1')); } }); TH = 0;
    G = BODY;
    if (b.bill !== undefined) billboard(b, w, top + par, nextH);
    b.foot = { x: c.x, z: c.z, tx: c.tx, tz: c.tz, nx: c.nx, nz: c.nz, w: w, D: D };
  }

  // 뒷줄 2열: 구운 그림만 붙인 상자
  function rearPlan() {
    var r = JRD.rng(9177), out = [];
    [0, 1].forEach(function (k) { var side = k ? 1 : -1;
      [[38, 9], [51, 10]].forEach(function (row, q) { var t = BT0 + r() * 5 + q * 3, prevTy = -1, prevCol = -1;
        while (t < BT1 - 6) { var ty; do { ty = [0, 0, 1, 1, 2, 2, 3, 3, 0, 2][r() * 10 | 0]; } while (ty === prevTy); if (out.length % 19 === 11) ty = 4;
          var mw = MW[ty], w = mw * Math.max(KMIN[ty], Math.round((7 + 6 * r()) / mw)), col; do { col = r() * 20 | 0; } while (prevCol >= 0 && Math.abs(LUM[col] - LUM[prevCol]) < .06);
          var cr = CROSS[k].filter(function (c) { return t + w > c[0] && t < c[1]; })[0]; if (cr) { t = cr[1]; continue; }
          var fr = row[0] + r() * 2.5;
          out.push({ k: k, side: side, t: t + w / 2, w: w, front: fr, back: fr + row[1], ty: ty, col: col, seed: r() * 97 | 0, rear: 1 });
          prevTy = ty; prevCol = col; t += w + .2 + (r() < .12 ? 3 : .5 * r()); } }); });
    return out;
  }

  // v12: 코스 끝. 앞줄 뒤에 한 겹 더(깊이), 끝 너머에도 건물을 깔아 끊겨 보이지 않게. 길은 늘리지 않는다
  function endPlan() {
    var r = JRD.rng(5531), out = [];
    lots.forEach(function (b) { if (b.k !== 1 || b.t > -285) return; var f = b.back + .8, d = Math.min(8, 34 - f); if (d < 5 || b.seed % 2) return;
      var low = b.top - b.deck < 2; out.push({ side: b.side, t: b.t + (r() - .5) * 2, w: b.w + r() * 2, front: f, d: d, h: low ? 3 + 5 * r() : -3 + 5 * r() }); });
    [-1, 1].forEach(function (side) {
      [17, 29, 39, 51].forEach(function (l, q) { var t = -404 - r() * 3 - (q > 1 ? -6 : 0);
        while (t > -500) { var w = 9 + 7 * r(); out.push({ side: side, t: t - w / 2, w: w, front: l + r() * 2, d: 8 + 2 * r(), h: q ? -2 + 10 * r() * r() : -7 + 4 * r() }); t -= w + .4 + (r() < .2 ? 3 : r()); } }); });
    // 길 축 위(끝에서 25 m 너머): 노면보다 낮은 지붕들
    [-12, 0].forEach(function (l) { var t = -428 - r() * 4; while (t > -500) { var w = 8 + 4 * r(); out.push({ side: 1, t: t - w / 2, w: w, front: l + r(), d: 9, h: -8 + 4 * r() }); t -= w + 1.5 + 2 * r(); } });
    // v14: v13 의 '앞줄 앞 낮은 지붕' 줄은 뺐다 — 그 자리는 실제로는 국도 246 길·보도다
    out.forEach(function (b) { b.seed = r() * 97 | 0; b.col = r() * 20 | 0; b.ty = [0, 1, 2, 3][r() * 4 | 0]; });
    return out;
  }
  function filler(b) {
    var f = SH.frame(b.t, {}), s = b.side, w = b.w / 2, D = b.d;
    var c = cur = { x: f.x + f.nx * s * b.front, z: f.z + f.nz * s * b.front, tx: f.tx, tz: f.tz, nx: f.nx * s, nz: f.nz * s, seed: b.seed, rear: 1, deck: f.y };
    var g = 1e9; [[-w, 0], [w, 0], [-w, D], [w, D]].forEach(function (q) { var p = pt(q[0], q[1], 0); g = Math.min(g, SH.demY(p[0], p[2])); }); c.g = g;
    var fh = FH[b.ty], y1 = g + 3.5, floors = Math.max(2, Math.round((f.y + b.h - y1) / fh)), top = y1 + floors * fh, col = COLS[b.col], sunY = g + 11 + b.seed % 6, lay = L[VAR[b.ty][b.seed % VAR[b.ty].length]];
    var o = { sunY: sunY, th: fh, vbase: y1 };
    wall(-w, 0, w, 0, g - .8, top, 0, -1, lay, col, o);
    wall(w, 0, w, D, g - .8, top + .5, 1, 0, b.seed % 3 ? L.small0 : L.blank, col, { sunY: sunY, th: fh, vbase: y1, rx: Math.max(1, Math.round(D / 3.2)) });
    wall(-w, 0, w, 0, top, top + .5, 0, -1, L.conc, col, { sunY: sunY });
    flat(-w, w, 0, D, top, 1, hex(['#c4c2bc', '#9fb0a2', '#cfcac0'][b.seed % 3]), .9, L.roof);
    if (b.seed % 2 && D > 5) box(-w + 1, -w + 3.6, 2.5, 4.8, top, top + 2.4, 'frt', col, L.conc, { ao: 0, sunY: top });
  }

  // ── 4. 셰이더: 구운 색 + 법선(창틀·창턱·타일 모서리가 빛을 받는다) + 유리 반사 + 안개 ──
  var VS = ['uniform sampler2D skT;', 'in vec3 aI; in vec3 aC; out vec3 vP; out vec2 vU; out vec3 vC; flat out vec3 vI, vN, vSk;',
    'void main() { vP = position; vU = uv; vC = aC; vI = aI; vN = normal;',
    ' vec3 sd = normalize(vec3(normal.x, .30, normal.z) + vec3(1e-5, 0., 0.)); vec3 k = textureLod(skT, vec2(.5 + .25 * sd.x, clamp(.125 + sd.y * (.557 + .318 * sd.y * sd.y), .003, .997)), 3.5).rgb; vSk = k * k;',
    ' gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.);',
    ' if (aI.y > 511.5 && distance(position, cameraPosition) > 47.) gl_Position = vec4(2., 2., 2., 1.); }'].join('\n');
  var FS = ['precision highp float; precision highp sampler2DArray;',
    '#ifdef LITE', '#define BIAS 1.15', '#else', '#define BIAS 1.7', '#endif',
    '#ifdef LITE', '#define NDIST 20.', '#define NNEAR 8.', '#define NEND 20.', '#else', '#define NDIST 1e9', '#define NNEAR 10.', '#define NEND 30.', '#endif', 'uniform sampler2DArray tn, tf, ta; uniform vec3 sun, sunC, ambC, fogC, skA, skB; uniform vec4 fog; uniform vec4 wr[30];',
    'in vec3 vP; in vec2 vU; in vec3 vC; flat in vec3 vI, vN, vSk; out vec4 o;',
    'void main() {', ' float ly = floor(vI.x + .5), deck = floor(ly / 1000.); ly -= deck * 1000.; float sunF = smoothstep(vI.z - 3.5, vI.z + 3.5, vP.y); bool curt = abs(ly - CURT0) < .5 || abs(ly - CURT1) < .5; vec2 uv = vec2(vU.x, -vU.y); vec3 V = vP - cameraPosition; float dist = length(V); V /= dist; vec3 N = vN, nb = N;',
    ' float seed = floor(vI.y + .5), th = step(511.5, seed); seed -= th * 512.; float low = step(255.5, seed); seed -= low * 256.; float em = step(127.5, seed); seed -= em * 128.;',
    ' if (th > .5 && dist > 45.) discard;',
    ' vec3 t, a; float gm = 0., wid = 0., xbv = 0.; float soft = smoothstep(28., 50., dist);',
    ' if (ly > 99.5) { float l = ly - 100.; bool flatc = (abs(ly - CONC) < .5 && dist > 38.) || (abs(ly - BLANK) < .5 && dist > 45.); vec4 x = vec4(.5, .5, .35, 1.); t = vec3(.845, .838, .82); if (!flatc) { t = texture(tf, vec3(uv, l), BIAS).rgb; x = texture(ta, vec3(uv, l), BIAS); if (soft > 0.) t = mix(t, textureLod(tf, vec3(.5, .5, l), 12.).rgb, .2 * soft); }',
    '  float cov = clamp(x.a, 0., 1.), far = smoothstep(7., 18., dist);',
    '  if (abs(ly - BLANK) < .5 || abs(ly - CONC) < .5) t = mix(t, vec3(.845, .838, .82), smoothstep(18., 44., dist));',
    '  if (cov < .99) { if (em > .5) { if (cov < mix(.45, .2, far) && (dist < 24. || fract(vU.y) < .9)) discard; }',
    '    else { if (cov < .45 * (1. - far)) discard; t = mix(vec3(.46, .45, .44), t, mix(1., cov, far)); } }',
    '  float xb = cov < .99 ? .35 : x.b; float wl = 1. - smoothstep(.1, .25, xb); gm = smoothstep(.45, .6, xb); wid = floor(max(0., xb - .65) / .15 + .5); xbv = xb;',
    '  a = t * mix(vec3(max(vC.r, max(vC.g, vC.b)) * .55 + .42), vC, wl);',
    '  if (abs(N.y) < .5 && cov > .99 && dist < NDIST) { vec2 n2 = (x.rg / max(x.a, .05) * 2. - 1.) * (1. - smoothstep(NNEAR, NEND, dist)); n2 *= step(.03, abs(n2)); float nz = sqrt(max(0., 1. - dot(n2, n2))); nb = normalize(vec3(N.z, 0., -N.x) * n2.x + vec3(0., n2.y, 0.) + N * nz); }',
    ' } else if (ly > 98.5) { vec2 p = vU, fw = max(fwidth(vU), vec2(1e-4));',
    '  float ins = clamp((min(p.x, 1. - p.x) - .09) / fw.x + .5, 0., 1.) * clamp((min(p.y - .08, 1. - p.y) - .07) / fw.y + .5, 0., 1.);',
    '  float mul = seed > .5 ? 0. : clamp((.03 - abs(p.x - .5)) / fw.x + .5, 0., 1.);',
    '  t = mix(vC * .9, vec3(.34, .38, .43), ins * (1. - mul)); t = mix(t, vec3(.55, .55, .55), smoothstep(.12, .35, max(fw.x, fw.y))); a = t;',
    ' } else { vec4 c4 = texture(tn, vec3(uv, ly), ly > SIGN0 - .5 ? -.35 : .9); t = c4.rgb; gm = 1. - c4.a; a = t * mix(vC, vec3(.92), gm); }',
    ' a *= mix(.6, 1., smoothstep(deck - 11., deck - 1., vP.y)); a *= a; float nl = max(0., dot(nb, sun)) * sunF;',
    ' float op = N.y < -.5 ? .36 : .86; float dk = 1. - smoothstep(0., .12, max(0., dot(N, sun)) * sunF); op *= 1. + .28 * dk * step(abs(N.y), .5);',
    ' op *= 1. + .55 * nb.y * step(abs(N.y), .5) + .22 * dot(nb - N, vec3(-N.z, 0., N.x));',
    ' vec3 amb = mix(ambC, vec3(dot(ambC, vec3(.3, .55, .15))) * vec3(1.02, 1.0, .99), .5 * dk);',
    ' vec3 c = a * (amb * mix(vec3(1.18, 1.06, .78), vec3(1.04, 1.02, 1.0), dk) * op + sunC * pow(nl, .65) * 1.1);',
    ' if (abs(N.y) < .5) { c += a * vSk * op * .04 * dk; c += a * vec3(.34, .17, .055) * op * .30 * (1. - .4 * dk); }',
    ' if (gm > .01) { float f = 1. - abs(dot(N, V)); f *= f; vec3 rf = vec3(0.);', '#ifdef LITE', ' if (dist > 90.) rf = mix(skA, skB, .5); else', '#endif', ' rf = mix(skA, skB, clamp(reflect(V, N).y * 2. + .25, 0., 1.)); rf = mix(rf, vec3(dot(rf, vec3(.3, .55, .15))) * vec3(.84, .99, 1.12), .7); c += rf * rf * (.05 + .55 * f) * gm; }',
    ' c = mix(c, vec3(dot(c, vec3(.3, .55, .15))) * vec3(.88, 1., 1.12), .7 * gm);', ' c = max(c, 0.); c /= 1. + .20 * c * c; c = mix(c, max(c, vec3(.048, .052, .064)), gm);',
    // 켜진 창(고정): 창 한 칸 전체가 부드러운 네모. 따뜻한 흰색·크림 두 톤
    ' if (ly > 99.5 && ly < 109.5 && low < .5) { vec2 f = vec2(fract(vU.x), fract(vU.y)), fw = max(fwidth(vU), vec2(.004)); int m = int(ly - 99.5) * 3;',
    '  for (int k = 0; k < 3; k++) { vec4 q = wr[m + k]; if (q.z <= q.x) continue; float h = fract(sin(dot(vec2(seed * 7.3 + float(k) * 3.7, ly * 3.1 + seed * .37), vec2(12.9898, 78.233))) * 43758.5453); if (h > .045) continue;',
    '   vec2 e = smoothstep(q.xy - fw, q.xy + fw, f) * (1. - smoothstep(q.zw - fw, q.zw + fw, f)); vec3 wc = fract(h * 977.) < .5 ? vec3(.62, .55, .42) : vec3(.60, .46, .27);',
    '   float cu = (f.x - q.x) / (q.z - q.x), fold = sin(cu * 31.4 + h * 140.) * (1. - smoothstep(.02, .06, fw.x)) + .6 * sin(cu * 12.6 + h * 900.) * (1. - smoothstep(.05, .14, fw.x));',
    '   wc *= .85 * (1. + .09 * fold) * (1. - .12 * smoothstep(.03, -.03, abs(cu - .5) - .04));',
    '   c = mix(c, wc * (.55 + .5 * dot(t, vec3(.333))), e.x * e.y * (.8 - .4 * smoothstep(25., 70., dist))); } }', ' if (ly < 99.5) c += em * t * t * .30;',
    ' c = sqrt(max(c, 0.));',
    ' if (abs(ly - BLANK) < .5 && abs(N.y) < .5) { float fz = fract(vU.y), jw = max(fwidth(vU.y), .012); float seam = 1. - smoothstep(jw * .2, jw * 2.4, min(fz, 1. - fz)); c *= (1. - .11 * seam * (1. - smoothstep(30., 90., dist))) * vec3(1.035, 1.0, .955); }',
    // 커튼월: 층마다 유리 띠 + 금속 스팬드럴 .7 m + 멀리언 1.5 m. 유리는 청회색 한 톤 + 아래→위 하늘 반사 하나, 블라인드는 칸 단위
    ' if (curt) { vec2 f = fract(vU), fw = max(fwidth(vU), vec2(1e-4));',
    '  float hh = smoothstep(-8., 24., vP.y - cameraPosition.y); vec3 g = mix(vec3(.25, .275, .31), vec3(.39, .405, .445), hh); g = mix(g, vec3(.57, .41, .36), .4 * hh * hh); float fr = 1. - abs(dot(N, V)); g += vec3(.07, .045, .035) * fr * fr;',
    '  if (em > .5) { g = mix(vec3(.25, .24, .24), vec3(.38, .33, .27), smoothstep(.3, .85, f.y)); g = mix(g, vec3(.54, .54, .54), step(.86, f.y)); }',
    '  else { float hb = fract(sin(seed * 12.9898 + ly) * 43758.5453); if (hb < .2) g = mix(g, vec3(.52, .52, .51), .4 * smoothstep(.62 - fw.y, .62 + fw.y, f.y + hb));',
    '   float sp = clamp((.2 - f.y) / fw.y + .5, 0., 1.) + clamp((f.y - 1.) / fw.y + .5, 0., 1.); g = mix(g, vec3(.50, .49, .49), mix(sp, .2, smoothstep(.2, .45, fw.y)));',
    '   float tl = clamp(1. - abs(f.y - .215) / max(.012, fw.y), 0., 1.) * (1. - smoothstep(.1, .3, fw.y)); g *= 1. - .3 * tl; }',
    '  float du = min(f.x, 1. - f.x), hw = max(.026, fw.x * .6), ml = clamp((hw - du) / (fw.x * 1.6) + .5, 0., 1.) * min(1., .05 / (hw * 1.4) + .35);',
    '  g = mix(g, vec3(.50, .50, .515), mix(ml, .08, smoothstep(.2, .45, fw.x)));',
    '  c = g + vec3(.12, .07, .025) * min(1., nl * 2.); }',
    ' c = mix(c, vec3(.55, .52, .52), .10 * soft);',
    ' float fg = clamp((dist - fog.x) * fog.y, 0., 1.); fg = fg * fg * fog.z; float sd2 = max(dot(V, sun), 0.), sg = sd2 * sd2 * sd2 * sd2 * sd2; vec3 fC = mix(fogC, vec3(1.0, .66, .40), sg * .85); fg = min(1., fg * (1. + sg * .7) + sg * smoothstep(80., 600., dist) * .20); fg = min(1., fg + .13 * smoothstep(40., 260., dist)); c = mix(c, fC, fg); float sg2 = pow(sd2, 60.) * .50 + pow(sd2, 14.) * .14; c = mix(c, vec3(1.08, .84, .58), min(.8, sg2) * smoothstep(12., 200., dist));',
    ' o = vec4(c, 1.); }'].join('\n');

  function winRects() {
    var off = [[0, .26, .333, .74], [.333, .26, .667, .74], [.667, .26, 1, .74]], tw = [[.05, .29, .47, .755], [.53, .29, .95, .755]], sm = [[.19, .315, .685, .63]];
    var m0 = [[.062, .04, .517, .72], [.64, .32, .798, .695]], m1 = [[.062, .04, .517, .72], [.605, .04, .94, .72]], out = [];
    [off, off, off, tw, tw, sm, sm, m0, m1, m1].forEach(function (L2) { for (var k = 0; k < 3; k++) { var q = L2[k] || [0, 0, 0, 0]; out.push(new THREE.Vector4(q[0], q[1], q[2], q[3])); } });
    return out;
  }
  function geom(A, B) {
    var g = new THREE.BufferGeometry(), F = Float32Array, cat = function (k) { var a = new F(A[k].length + B[k].length); a.set(A[k]); a.set(B[k], A[k].length); return a; };
    g.setAttribute('position', new THREE.BufferAttribute(cat('p'), 3)); g.setAttribute('uv', new THREE.BufferAttribute(cat('u'), 2)); g.setAttribute('aI', new THREE.BufferAttribute(cat('i'), 3)); g.setAttribute('aC', new THREE.BufferAttribute(cat('c'), 3)); g.setAttribute('normal', new THREE.BufferAttribute(cat('n'), 3));
    g.computeBoundingSphere(); g.userData.body = A.p.length / 3; return g;
  }

  // 새 건물 자리에 있던 구운 길 간판(앞 4 m 까지)은 뺀다 — 뚫고 나오거나 떠 보이지 않게
  var lots = null, DR = JRD.DRESS;
  if (DR && DR.signs) { var s0 = DR.signs; DR.signs = function (name) {
    var S = JRD.SIGNS && JRD.SIGNS[name];
    if (S && name === 'tokyo' && !S.nippon) { lots = plan(); var keep = S.filter(function (s) { var q = SH.toTL(s[1], s[3]); return !lots.some(function (b) { return Math.sign(q.l) === b.side && Math.abs(q.t - b.t) < b.w / 2 + 3 && Math.abs(q.l) > b.front - 4.5 && Math.abs(q.l) < b.back + 1; }); }); NP.signsCut = S.length - keep.length; S.length = 0; Array.prototype.push.apply(S, keep); S.nippon = 1; }
    return s0.apply(this, arguments);
  }; }

  var on0 = CI.onBuilt;
  CI.onBuilt = function (group, parts, U) {
    on0.apply(this, arguments);
    var t0 = performance.now(); if (!lots) lots = plan();
    var thin = 0; (function (p) { var P = p.g.attributes.position.array, I = p.idx; for (var t = 0; t < p.nt; t++) { var v = [I[t * 3] * 3, I[t * 3 + 1] * 3, I[t * 3 + 2] * 3], ex = 0, lo = 1e9, hi = -1e9, j; for (j = 0; j < 3; j++) { var k = v[(j + 1) % 3]; ex = Math.max(ex, Math.hypot(P[v[j]] - P[k], P[v[j] + 2] - P[k + 2])); lo = Math.min(lo, P[v[j] + 1]); hi = Math.max(hi, P[v[j] + 1]); }
      if (ex > .35 || hi - lo < 1.2) continue; var q = SH.toTL(P[v[0]], P[v[0] + 2]); if (Math.abs(q.l) < 11.5 || Math.abs(q.l) > 45 || q.t < BT0 || q.t > BT1 || hi < SH.frame(q.t, {}).y - 2) continue;
      I[t * 3 + 1] = I[t * 3 + 2] = I[t * 3]; thin++; } })(parts[0]); NP.thin = thin;
    var tx = atlas(), bk = baked(), mat = new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: VS, fragmentShader: (JRD.LITE ? '#define LITE\n' : '') + FS.replace(/CURT0/g, L.curt0.toFixed(1)).replace(/CURT1/g, L.curt1.toFixed(1)).replace(/BLANK/g, L.blank.toFixed(1)).replace(/CONC/g, L.conc.toFixed(1)).replace(/SIGN0/g, L.vsign0.toFixed(1)), uniforms: { wr: { value: winRects() }, tn: { value: tx }, tf: { value: bk[0] }, ta: { value: bk[1] }, skT: U.sk, sun: U.sun, sunC: U.sunC, ambC: U.ambC, fogC: U.fogC, fog: U.fog, skA: U.skA, skB: U.skB } });
    var r = JRD.rng(77), nb = 0, cnt = 0;
    NP.sg = { n: [0, 0], last: [-1e9, -1e9], v: 0, boards: [], vs: [] }; 
    var CH = JRD.LITE_DRAW ? 44 : 220, chunks = {}, meshes = [], dets = [];
    lots.forEach(function (b, i) {
      var key = Math.floor((b.t + 410) / CH); var C = chunks[key] || (chunks[key] = [new Buf(), new Buf()]); BODY = C[0]; DET = C[1];
      function h(o) { if (!o || o.k !== b.k || Math.abs(o.t - b.t) > (o.w + b.w) / 2 + 1.2) return -1e9; return o.top !== undefined ? o.top : SH.demY(SH.frame(o.t).x, SH.frame(o.t).z) + 4 + (o.n - 1) * 3.3; }
      building(b, r, h(lots[i - 1]), h(lots[i + 1]));
    });
    var rears = rearPlan(); rears.forEach(function (b) { if (b.front < 44 && b.w >= 9 && b.t < 400) b.bill = 1; }); rears.forEach(function (b, i) {
      var key = Math.floor((b.t + 410) / CH); var C = chunks[key] || (chunks[key] = [new Buf(), new Buf()]); BODY = C[0]; DET = C[1];
      function h(o) { return o && o.k === b.k && o.top !== undefined && Math.abs(o.t - b.t) < (o.w + b.w) / 2 + 1.2 && Math.abs(o.front - b.front) < 4 ? o.top : -1e9; }
      if (b.front < 44) { building(b, r, h(rears[i - 1]), h(rears[i + 1])); return; }
      var hh = 5 + 12 * r() * r(); if (hh < 7) return; G = BODY; filler({ side: b.side, t: b.t, w: b.w, front: b.front, d: b.back - b.front, h: hh, col: b.col, ty: b.ty, seed: b.seed });
    }); NP.rears = rears.length;
    var ends = endPlan(); ends.forEach(function (b) { var key = Math.floor((b.t + 410) / CH); var C = chunks[key] || (chunks[key] = [new Buf(), new Buf()]); BODY = C[0]; DET = C[1]; G = BODY; filler(b); }); NP.ends = ends.length;
    // 건물 사이 틈·골목은 안쪽 벽으로 막아 뒤가 뚫려 보이지 않게
    lots.forEach(function (b, i) { var q = lots[i + 1]; if (!q || q.k !== b.k) return; var gap = q.t - b.t - (q.w + b.w) / 2; if (gap > 6.5 || gap < .05) return;
      var f = b.foot, C = chunks[Math.floor((b.t + 410) / CH)]; G = C[0]; cur = { x: f.x, z: f.z, tx: f.tx, tz: f.tz, nx: f.nx, nz: f.nz, seed: b.seed, g: b.g };
      var wide = gap > 1.5, d = wide ? Math.max(3, f.D - .4) : Math.min(1.5, f.D - .4), hh = Math.min(b.top, q.top, b.deck + (wide ? 3 : 1.5)) - .3;
      var y0 = Math.min(b.g, q.g) - 2, gc = COLS[b.col], k9 = wide ? .9 : .78;
      cur.deck = b.deck; wall(f.w - .1, d, f.w + gap + .25, d, y0, hh, 0, -1, L.small0, [gc[0] * k9, gc[1] * k9, gc[2] * k9], { sunY: 1e9, th: 3.5, vbase: hh - 3.5 * 8, rx: Math.max(1, Math.round((gap + .35) / 2.4)), grad: [b.deck - 4, hh] }); });
    var tris = 0, body = 0;
    Object.keys(chunks).forEach(function (k) { var g = geom(chunks[k][0], chunks[k][1]), m = new THREE.Mesh(g, mat); m.matrixAutoUpdate = false; m.renderOrder = -.45; m.name = 'shuto-nippon'; if (JRD.Q.name === 'low') g.setDrawRange(0, g.userData.body); group.add(m); meshes.push(m); tris += g.attributes.position.count / 3; body += g.userData.body / 3; });
    // v8: 가려질 곳을 헛그리지 않게 — 차가 가는 쪽(t 감소)으로 가까운 면부터, 고가 다음에 그린다
    meshes.forEach(function (m) { nearFirst(m.geometry); });
    // v11 lite: 작은 부품(베란다 살림·실외기·배관 등)은 따로 떼어 60 m 안에서만
    if (JRD.LITE_DRAW && JRD.Q.name !== 'low') meshes.forEach(function (m) { var g = m.geometry, nb = g.userData.body, I = g.index.array; if (I.length <= nb) return; var d = new THREE.BufferGeometry(), n; for (n in g.attributes) d.setAttribute(n, g.attributes[n]); d.setIndex(new THREE.BufferAttribute(I.slice(nb), 1)); d.boundingSphere = g.boundingSphere;
      g.setDrawRange(0, nb); var c = new THREE.Mesh(d, m.material); c.matrixAutoUpdate = false; c.name = 'shuto-nippon'; group.add(c); dets.push([c, SH.toTL(g.boundingSphere.center.x, g.boundingSphere.center.z).t]); });
    var dT = function (m) { var b = m.userData.t; return b; };
    meshes.forEach(function (m) { if (!m.geometry.boundingSphere) m.geometry.computeBoundingSphere(); var c = m.geometry.boundingSphere.center; m.userData.t = SH.toTL(c.x, c.z).t; });
    var W = JRD.world, up1 = W.update; W.update = function (cam) { up1.apply(W, arguments); var fr = SH.camT(cam.x, cam.z), i; for (i = 0; i < dets.length; i++) { var d = Math.abs(dets[i][1] - fr); dets[i][0].visible = d < 66; dets[i][0].renderOrder = -.39 + Math.min(.03, d * 1e-5) + 1e-6; } meshes.forEach(function (m) { m.renderOrder = -.39 + Math.min(.03, Math.abs(dT(m) - fr) * 1e-5); }); };
    NP.meshes = meshes; NP.list = lots; NP.stat = { n: lots.length, rears: NP.rears, tris: tris, body: body, bills: NP.sg.boards.length, signsCut: NP.signsCut, ms: Math.round(performance.now() - t0) };
  };
})();
