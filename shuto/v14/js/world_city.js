// world_city.js — JRD.WCity (1/3): 도심 건물. 유형별 입면(잡거빌딩·맨션·사무실·점포주택·호텔·단지)과 배치 슬롯. 이어서 world_city2.js(가로 시설) → world_city3.js(강·철도·fill).
// v1.8: 모든 면은 "입면 틀" F(면의 왼쪽 아래 점 + 오른쪽 방향 + 바깥 방향)로 그린다. 좌표 a = 면을 따라(밖에서 볼 때 왼→오른쪽), y = 높이, o = 벽에서 밖으로(음수 = 안쪽으로 파임).
(function () {
  var C = JRD.WCity = {}, W, T, Q, TP, S = {}, O = { x: 0, z: 0, tx: 0, tz: 0, nx: 0, nz: 0, hw: 3, zone: '' }, sh = JRD.shade, slots = [], gaps = [], IX = [], SF = JRD.SURF, GL = SF.glass, CD = JRD.DIM.city;
  // ── 색 ── 벽 [색, 재질]. 흰·옅은 회색·베이지·적갈 타일·짙은 회색을 섞고, 차례로 돌려 써서 이웃끼리 같은 색이 안 나온다
  var WZ = [[0xe9e8e2, SF.tile], [0x8a5646, SF.tile], [0xc9ccca, SF.tileBig], [0xddd2bd, SF.mortar], [0x63686b, SF.tileBig], [0xf0efea, SF.mortar], [0xb4b4ae, SF.concrete], [0xd6c8ae, SF.tile], [0xdfe2e2, SF.tileBig], [0x74493c, SF.tile], [0xc2c4c0, SF.tile], [0xa89a86, SF.tileBig], [0xeeeae0, SF.tile]];
  var WM = [[0xf0eee7, SF.tile], [0xdccfb8, SF.tile], [0x96614e, SF.tile], [0xe6e6e2, SF.tileBig], [0xc4bcae, SF.tile], [0xf2efe6, SF.mortar]], WO = [[0xd6d9d9, SF.tileBig], [0x4f565b, SF.tileBig], [0xe8e8e4, SF.tileBig], [0xb9ab98, SF.tileBig], [0x9ea5a8, SF.tileBig]];
  var WK = [[0xe4dcc8, SF.mortar], [0xd9d8d0, SF.mortar], [0x7fa08f, SF.trutan], [0xcfc2a6, SF.mortar], [0xaeb4b2, SF.mortar], [0xe9e5da, SF.siding], [0x9a6a52, SF.tile], [0xc7ced0, SF.trutan], [0x5a4536, SF.board]];
  var GLASS = [0x33424d, 0x3b4a54, 0x2f3c46, 0x415058], CURT = [0xd9d3c3, 0xc9d0d0, 0xe4e0d4, 0xc8b99c, 0xb7c3bd], SASH = [0xc3c7c8, 0xe6e7e4, 0x33383b, 0xaeb3b5, 0x5a4a3e];
  C.WALL = [0xe6e4dc, 0xc9ccca, 0xd9cdb6, 0xdedfdc];
  // 가로 간판(h_*) 바탕색 — 간판 상자를 같은 색으로 칠하고 글자 조각(4:1)을 가운데 붙인다
  var HBG = { sake: 0xf3efe2, kusuri: 0xffffff, ramen: 0xc8281e, soba: 0x2b2a55, sushi: 0xf3efe2, kissa: 0x5a3a22, hon: 0x1f55a5, riyo: 0xffffff, clean: 0xe9f4fb, yaoya: 0x2f8f4a, niku: 0xffffff, sakana: 0x1f55a5, pan: 0xf0dcae, hana: 0xfbe6ee, kome: 0xf3efe2,
    izakaya: 0x2a2320, yakiniku: 0x1a1a1a, shika: 0xffffff, fudosan: 0xf4c81e, juku: 0x1f55a5, koban: 0xf6f6f0, yubin: 0xf6f6f0, ginko: 0x0f5a3a, hotel: 0x3a2a55, karaoke: 0xe9452c, laundry: 0xe9f4fb, denki: 0xffffff, megane: 0xffffff, '100': 0xf4c81e, drug: 0xe9452c, parking: 0x1f55a5, shokudo: 0xf3efe2 };
  var REST = { ramen: 1, soba: 1, sushi: 1, izakaya: 1, yakiniku: 1, shokudo: 1 }, OPENF = { yaoya: 1, sakana: 1, niku: 1, hana: 1 };
  var AWN = [0x8f3f38, 0x35597a, 0x3f7a55, 0xb08a3c, 0xd9d3c4, 0x9a5a34, 0x4a5a50];
  var SH_DT = ['drug', 'kissa', 'ramen', 'megane', 'fudosan', 'izakaya', 'hon', 'shika', 'karaoke', 'soba', '100', 'pan', 'juku', 'yakiniku', 'clean', 'kusuri', 'denki', 'sushi', 'hana', 'laundry', 'riyo'];
  var SH_UP = ['shika', 'juku', 'karaoke', 'fudosan', 'izakaya', 'megane', 'yakiniku', 'kissa', 'hon', 'riyo', 'kusuri'];
  var SH_ST = ['yaoya', 'kissa', 'niku', 'soba', 'kusuri', 'sakana', 'clean', 'ramen', 'kome', 'riyo', 'hana', 'shokudo', 'sake', 'pan', 'denki', 'sushi', 'hon', 'megane', '100', 'izakaya'];
  var VS = ['izakaya', 'karaoke', 'shika', 'ramen', 'mahjong', 'eikaiwa', 'kusuri', 'yakiniku', 'juku', 'kissa', 'fudosan', 'seikotsu', 'snack', 'shichi', 'ganka', 'sushi', 'igo', 'bar', 'riyo', 'uranai', 'manga', 'sake'];
  // 건물 종류: [폭, 폭 변동, 위층 수(1층 제외), 변동] — zak 잡거빌딩 · pen 연필빌딩 · man 맨션 · off 사무실 · kan 점포주택(2~3층) · hot 비즈니스호텔 · gin 은행 · yub 우체국 · kob 交番 · park 코인주차장
  var KIND = { zak: [6, 2.4, 4, 4], pen: [4.8, 1.2, 6, 3], man: [13, 5, 7, 5], off: [13, 5, 6, 4], kan: [5.2, 1.8, 1, 2], hot: [11, 2, 9, 3], gin: [14, 0, 3, 1], yub: [10, 0, 1, 1], kob: [5.5, 0, 1, 1], park: [12, 2, 0, 1] };
  var SEQ = ['zak', 'kan', 'pen', 'man', 'zak', 'zak', 'off', 'kan', 'kan', 'zak', 'pen', 'park', 'zak', 'hot', 'kan', 'zak', 'man', 'pen', 'zak', 'gin', 'zak', 'kan', 'off', 'pen', 'zak', 'yub', 'kan', 'zak', 'man', 'kob', 'pen', 'zak'];
  C.pick = function (r, a) { return a[Math.floor(r() * a.length) % a.length]; }; var pick = C.pick;
  C.O = O; C.sh = sh;
  C.frame = function (s) { T.sample(s, S); O.x = S.x; O.z = S.z; O.tx = S.tx; O.tz = S.tz; O.nx = S.nx; O.nz = S.nz; O.hw = S.width / 2; O.zone = S.zone; O.y = S.y; return O; };
  var px = C.px = function (u, v) { return O.x + O.tx * u + O.nx * v; }, pz = C.pz = function (u, v) { return O.z + O.tz * u + O.nz * v; };
  C.fq = function (B, c, x0, z0, x1, z1, y0, y1, ox, oz, off) { var nx = -(z1 - z0), nz = x1 - x0, t; if (nx * ox + nz * oz < 0) { t = x0; x0 = x1; x1 = t; t = z0; z0 = z1; z1 = t; }
    if (off) { x0 += ox * off; x1 += ox * off; z0 += oz * off; z1 += oz * off; } W.quad(B, c, x0, y0, z0, x1, y0, z1, x1, y1, z1, x0, y1, z0); };
  var hq = C.hq = function (B, c, ax, az, bx, bz, cx, cz, dx, dz, y) { if ((bz - az) * (cx - ax) - (bx - ax) * (cz - az) < 0) W.quad(B, c, ax, y, az, dx, y, dz, cx, y, cz, bx, y, bz); else W.quad(B, c, ax, y, az, bx, y, bz, cx, y, cz, dx, y, dz); };
  C.oq = function (B, c, a, b, d, e, nx, ny, nz) { var ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = d[0] - a[0], vy = d[1] - a[1], vz = d[2] - a[2];
    if ((uy * vz - uz * vy) * nx + (uz * vx - ux * vz) * ny + (ux * vy - uy * vx) * nz < 0) { var t = b; b = e; e = t; } W.quad(B, c, a[0], a[1], a[2], b[0], b[1], b[2], d[0], d[1], d[2], e[0], e[1], e[2]); };
  function RY() { return Math.atan2(O.tx, O.tz); }   // box: w = lat 방향, d = 도로 방향
  C.shBox = function (u0, u1, vF, vB, L, mu, mv, yo) { if (!W.shOn) return; var su = (.7071 * O.tx - .7071 * O.tz) * L, sv = (.7071 * O.nx - .7071 * O.nz) * L, va = Math.min(vF, vB), vb = Math.max(vF, vB),
      a0 = u0 - mu + Math.min(0, su), a1 = u1 + mu + Math.max(0, su), b0 = va - mv + Math.min(0, sv), b1 = vb + mv + Math.max(0, sv), uc = (a0 + a1) / 2, vc = (b0 + b1) / 2;
    W.shRect(px(uc, vc), pz(uc, vc), b1 - b0, a1 - a0, RY(), yo); };

  // ══ 입면 틀과 기본 도형 ══
  function mk(u, v, ox, oz, L, fr) { var q = Math.max(0, .15 - (oz - ox) * .57) / .72; return { x: px(u, v), z: pz(u, v), ox: ox, oz: oz, ax: oz, az: -ox, L: L, ry: Math.atan2(ox, oz), fr: fr, g: q > .02 ? [1 + .2 * q, 1 + .24 * q, 1 + .33 * q] : null }; }   // g: 해를 등진 면은 건너편 거리의 반사광만큼 밝고 푸르게(정점색 배율)
  // 상자 건물의 네 면: f 정면, m 뒤(-t)를 보는 옆면(운전자가 다가가며 보는 면), p 앞(+t)을 보는 옆면, b 뒷면. fr=1 이면 a=L 쪽이 정면 모서리
  function vol(u0, u1, vF, vB, sd) { var w = u1 - u0, d = Math.abs(vB - vF), p = sd > 0, nx = O.nx, nz = O.nz, tx = O.tx, tz = O.tz;
    return { w: w, d: d, f: p ? mk(u0, vF, -nx, -nz, w, 0) : mk(u1, vF, nx, nz, w, 0), m: mk(u0, p ? vB : vF, -tx, -tz, d, p ? 1 : 0), p: mk(u1, p ? vF : vB, tx, tz, d, p ? 0 : 1), b: p ? mk(u1, vB, nx, nz, w, 0) : mk(u0, vB, -nx, -nz, w, 0) }; }
  function pt(F, a, y, o) { return [F.x + F.ax * a + F.ox * o, y, F.z + F.az * a + F.oz * o]; }
  function fd(F, d) { return F.fr ? F.L - d : d; }   // 정면 모서리에서 안쪽으로 d → a
  function rc(B, c, F, a0, a1, y0, y1, o, sf) { var x = F.x + F.ox * o, z = F.z + F.oz * o, t; if (a0 > a1) { t = a0; a0 = a1; a1 = t; } B.surf(sf || 0);
    W.quad(B, c, x + F.ax * a0, y0, z + F.az * a0, x + F.ax * a1, y0, z + F.az * a1, x + F.ax * a1, y1, z + F.az * a1, x + F.ax * a0, y1, z + F.az * a0);
    if (F.g) { var g = F.g, q = B.c, n = q.length, i; for (i = n - 18; i < n; i += 3) { q[i] *= g[0]; q[i + 1] *= g[1]; q[i + 2] *= g[2]; } } }
  function grd(B, kb, kt) { var c = B.c, n = c.length - 18, i, k; for (i = 0; i < 6; i++) { k = i === 2 || i > 3 ? kt : kb; c[n + i * 3] *= k; c[n + i * 3 + 1] *= k; c[n + i * 3 + 2] *= k; } }   // 방금 넣은 rc 의 아래/위 밝기
  function vq(B, c, A, b, d, e) { W.quad(B, c, A[0], A[1], A[2], b[0], b[1], b[2], d[0], d[1], d[2], e[0], e[1], e[2]); }
  // 벽에 붙은 상자. m: 1 앞 2 왼쪽 4 오른쪽 8 윗면 16 아랫면
  function bf(B, c, F, a0, a1, y0, y1, o0, o1, m, sf) { m = m || 31; if (m & 1) rc(B, c, F, a0, a1, y0, y1, o1, sf); else B.surf(sf || 0);
    if (m & 2) vq(B, c, pt(F, a0, y0, o0), pt(F, a0, y0, o1), pt(F, a0, y1, o1), pt(F, a0, y1, o0)); if (m & 4) vq(B, c, pt(F, a1, y0, o1), pt(F, a1, y0, o0), pt(F, a1, y1, o0), pt(F, a1, y1, o1));
    if (m & 8) vq(B, c, pt(F, a0, y1, o1), pt(F, a1, y1, o1), pt(F, a1, y1, o0), pt(F, a0, y1, o0)); if (m & 16) vq(B, c, pt(F, a0, y0, o0), pt(F, a1, y0, o0), pt(F, a1, y0, o1), pt(F, a0, y0, o1)); }
  function ts(nm, F, ac, yc, w, h, o) { var p = pt(F, ac, yc, o); W.ctx.t.quad(nm, w, h, p[0], yc, p[2], F.ry); }
  // 창: 새시 틀 + 유리 np 장. 커튼·블라인드가 섞인다. 저화질은 유리 한 장
  function win(D, F, a0, a1, y0, y1, np, o, k) { var B = D.B, r = D.r, i, q = r(), g = pick(r, GLASS), cw, c; if (D.lo) { rc(B, q < .2 ? 0x8d9494 : g, F, a0, a1, y0, y1, o + .02, GL); return; }
    rc(W.ctx.n, D.fr, F, a0 - .06, a1 + .06, y0 - .08, y1 + .06, o); cw = (a1 - a0) / np; c = pick(r, CURT); k = k == null ? .24 : k;
    rc(B, g, F, a0, a1, y0, y1, o + .025, GL); if (q < k) { i = Math.floor(q * 997) % np; rc(B, c, F, a0 + cw * i, a0 + cw * Math.min(np, i + Math.max(1, np >> 1)), y0, y1, o + .045, GL); }   // 커튼 친 칸
    for (i = 1; i < np; i++) rc(W.ctx.n, D.fr, F, a0 + cw * i - .03, a0 + cw * i + .03, y0, y1, o + .065);
    if (q > 1 - k * .7) rc(W.ctx.n, sh(c, .92), F, a0 + .03, a1 - .03, y1 - (y1 - y0) * (.3 + r() * .4), y1, o + .045, GL); }
  // 껍데기: 옆면 2 + (뒷면) + 옥상. 정면은 유형이 그린다. 옆면은 위(난간벽)와 아래가 살짝 어둡다
  function shell(D, H, par, back) { var B = D.B, V = D.V, wc = D.wall, sf = D.sf, sc = D.sw || wc, ss = D.ss == null ? sf : D.ss, Ht = H + par, y = D.y0 || 0;
    if (!D.cm) { rc(B, sc, V.m, 0, V.d, y, Ht, 0, ss); grd(B, .84, .97); } if (!D.cp) { rc(B, sc, V.p, 0, V.d, y, Ht, 0, ss); grd(B, .84, .97); } if (back) rc(B, sc, V.b, 0, V.w, y, Ht, 0, ss);
    B.surf(SF.concrete); hq(B, 0x9a9c99, px(D.u0, D.vF), pz(D.u0, D.vF), px(D.u1, D.vF), pz(D.u1, D.vF), px(D.u1, D.vB), pz(D.u1, D.vB), px(D.u0, D.vB), pz(D.u0, D.vB), H); B.surf(0);
    if (!D.lo && par > .2) { rc(B, 0xc3c6c5, V.m, 0, V.d, Ht - .1, Ht + .06, .05); rc(B, 0xc3c6c5, V.p, 0, V.d, Ht - .1, Ht + .06, .05); } }   // 두겁(笠木)
  function front(D, F, a0, a1, y0, Ht) { rc(D.B, D.wall, F, a0, a1, y0, Ht, 0, D.sf); if (y0 < .1) grd(D.B, .86, 1); if (!D.lo) rc(D.B, 0xc3c6c5, F, a0, a1, Ht - .1, Ht + .06, .06); }
  // 옆벽: 이웃보다 높아 드러난 부분(hN 위)에만 작은 창·배관·환기구·벽면 광고
  function sideW(D, F, hN, gh, n, fh, H, ad) { var B = D.B, N = W.ctx.n, r = D.r, f, y, a, i, d1 = F.L * (.4 + r() * .15), nc = F.L > 11 ? 2 : 1, off = r() < .5;
    if (D.lo) { if (F === D.V.p) return; for (f = 0; f < n; f++) { y = gh + f * fh; if (y > hN) { a = fd(F, d1); rc(B, GLASS[1], F, a - .5, a + .5, y + 1.1, y + 2.1, .02, GL); } } return; }
    var fr = D.fr; for (f = 0; f < n; f++) { y = gh + f * fh; if (y + .6 < hN) continue;
      for (i = 0; i < nc; i++) { a = fd(F, d1 + i * 3.4); rc(N, fr, F, a - .43, a + .43, y + 1.05, y + 2.1, .02); rc(B, i ? 0xa9b6b6 : 0x44525a, F, a - .37, a + .37, y + 1.12, y + 2.04, .04, GL); }
      a = fd(F, d1 - 1.3); bf(N, 0xd4d5d0, F, a - .13, a + .13, y + 2.2, y + 2.46, 0, .12, 31);   // 환기구
      if (off && f % 2 === 0) { a = fd(F, d1 + 1.7); bf(N, 0xd7d8d2, F, a - .4, a + .4, y + .15, y + .75, .03, .32, 31); } }
    a = fd(F, d1 - 1.3); bf(N, sh(D.sw || D.wall, .8), F, a + .3, a + .4, 0, H, 0, .1, 7); a = fd(F, F.L - .5); bf(N, 0x8f9392, F, a - .05, a + .05, 0, H, 0, .1, 7);
    if (ad && H - hN > 5.5) { var ah = Math.min(T.real ? 9.2 : 6.4, H - hN - 1.2), aw = ah / 4; a = fd(F, 1 + aw / 2); rc(B, 0x54585a, F, a - aw / 2 - .08, a + aw / 2 + .08, H - .6 - ah - .08, H - .52, .1); ts('v_' + VS[(D.idx * 3 + 1) % VS.length], F, a, H - .6 - ah / 2, aw, ah, .13); } }
  // ── 1층 가게 ── st: 0 유리 가게, 1 열린 가게(청과·생선), 2 셔터, 3 음식점(판자벽·노렌·제등)
  function awning(B, F, a0, a1, ya, col, dp) { dp = dp || .95; B.surf(0); vq(B, col, pt(F, a0, ya - .5, dp), pt(F, a1, ya - .5, dp), pt(F, a1, ya, 0), pt(F, a0, ya, 0)); rc(B, sh(col, .85), F, a0, a1, ya - .72, ya - .5, dp);
    vq(B, sh(col, .55), pt(F, a0, ya - .02, 0), pt(F, a1, ya - .02, 0), pt(F, a1, ya - .52, dp), pt(F, a0, ya - .52, dp)); }
  function eave(B, F, a0, a1, y0, dp, rise, col, sf) { B.surf(sf || SF.kawara); vq(B, col, pt(F, a0, y0, dp), pt(F, a1, y0, dp), pt(F, a1, y0 + rise, 0), pt(F, a0, y0 + rise, 0)); B.surf(0); rc(B, sh(col, .75), F, a0, a1, y0 - .1, y0, dp); vq(B, 0x5b4a3c, pt(F, a0, y0 - .02 + rise * .9, 0), pt(F, a1, y0 - .02 + rise * .9, 0), pt(F, a1, y0 - .1, dp), pt(F, a0, y0 - .1, dp)); }   // 짧은 기와 처마(庇)
  function tenant(D, F, a0, a1, gh, nm, st, noren) { var B = D.B, N = W.ctx.n, r = D.r, lo = D.lo, w = a1 - a0, fh = Math.min(1, gh * .25), fy = gh - fh - .05, gt = Math.min(2.55, fy - .12), ac = (a0 + a1) / 2, fa = a0 + .18, fb = a1 - .18, i, a, b, c, q;
    if (nm && st !== 3) { c = HBG[nm]; bf(B, c, F, a0 + .08, a1 - .08, fy, fy + fh, 0, .24, lo ? 1 : 23); ts('h_' + nm, F, ac, fy + fh / 2, Math.min(fh * 4, w - .3), fh, .265); }
    if (st === 2) { rc(B, pick(r, [0xb9bdbc, 0xa9b4b0, 0xc4c0b4]), F, fa, fb, .04, gt + .1, .03, SF.shutter); rc(B, 0x8f9493, F, fa, fb, gt + .1, fy, .06); if (!lo) { bf(N, 0x9a9f9e, F, fa, fb, gt - .02, gt + .3, 0, .2, 25); rc(N, 0xf2f0e6, F, ac - .2, ac + .2, 1.35, 1.9, .05); rc(N, 0xc8403a, F, ac - .2, ac + .2, 1.78, 1.9, .055); bf(N, 0xb9b4a6, F, a0 + .02, a0 + .17, 0, gt, 0, .1, 7); bf(N, 0xc23a30, F, fb - .5, fb - .1, .9, 1.2, .03, .2, 31); } return; }
    if (st === 3) { var wd = pick(r, [0x5a4030, 0x6b4c36, 0x3f3029, 0x7a5a40]), dk = r() < .5 ? fa + 1.25 : fb - 1.25; rc(B, wd, F, a0 + .05, a1 - .05, 0, gh - .05, .03, SF.board);
      rc(B, 0x241d18, F, dk - 1.0, dk + 1.0, .02, 2.25, .05); rc(B, 0xe6d9b4, F, dk - .88, dk - .03, .5, 2.0, .07, 0); rc(B, 0xe6d9b4, F, dk + .03, dk + .88, .5, 2.0, .07, 0);   // 격자문(창호지 빛)
      if (!lo) for (i = 0; i < 4; i++) rc(N, 0x3b2c22, F, dk - .72 + i * .48 - .02, dk - .72 + i * .48 + .02, .05, 2.05, .09);
      q = noren || (nm === 'ramen' ? 'norenRamen' : nm === 'soba' ? 'noren' : null); if (q) ts(q, F, dk, 1.95, 2.0, .62, .14); else for (i = 0; i < 3; i++) rc(B, i % 2 ? 0x24386a : 0x203260, F, dk - .95 + i * .64, dk - .34 + i * .64, 1.66, 2.26, .14);
      if (w > 4) { b = dk < ac ? dk + 1.3 : a0 + .4; c = dk < ac ? a1 - .4 : dk - 1.3; if (c - b > .8) { rc(B, 0xefe2bc, F, b, c, 1.1, 2.0, .06, GL); if (!lo) for (i = 0; i <= 5; i++) rc(N, 0x35281f, F, b + (c - b) * i / 5 - .03, b + (c - b) * i / 5 + .03, 1.05, 2.05, .08); } }
      eave(B, F, a0 + .05, a1 - .05, 2.62, .8, .38, r() < .6 ? 0x474c52 : 0x5a4a40, r() < .7 ? SF.kawara : SF.metal);
      if (nm) { fh = Math.min(.9, gh - 3.15); if (fh > .5) { bf(B, HBG[nm], F, a0 + .3, a1 - .3, 3.08, 3.08 + fh, 0, .14, 23); ts('h_' + nm, F, ac, 3.08 + fh / 2, Math.min(fh * 4, w - .7), fh, .165); } }
      if (!lo) { a = dk + (dk < ac ? 1.35 : -1.35); b = pt(F, a, 0, .45); B.surf(0); B.cyl(.19, .19, .5, 7, 0xd8382c, b[0], 2.1, b[2]); B.cyl(.12, .12, .58, 6, 0x222222, b[0], 2.1, b[2]); }
      return; }
    if (st === 1) { rc(B, 0x2c3033, F, fa, fb, 0, fy, .03); rc(B, 0x8a7a5e, F, fa + .15, fb - .15, .9, 1.15, .05); rc(B, 0x9a8a6c, F, fa + .15, fb - .15, 1.6, 1.8, .05); rc(B, 0xf6ecc8, F, fa + .3, fb - .3, fy - .35, fy - .2, .05);
      var FR = [0xd2572f, 0x6fa344, 0xe0b63a, 0xb8382f, 0x8fbf5a, 0xe89a3a, 0x7a4a7a], nk = lo ? 2 : Math.max(2, Math.floor((fb - fa) / 1.0)), cw = (fb - fa) / nk; if (!lo) for (i = 0; i < nk * 2; i++) rc(B, pick(r, FR), F, fa + cw * i / 2 + .06, fa + cw * (i + 1) / 2 - .06, 1.15, 1.42, .06);
      for (i = 0; i < nk; i++) { a = fa + cw * i + .05; b = a + cw - .1; bf(B, i % 2 ? 0xb99a66 : 0x4f7fb0, F, a, b, .12, .55, .1, .95, 7); B.surf(0); vq(B, pick(r, FR), pt(F, a, .55, .95), pt(F, b, .55, .95), pt(F, b, .82, .1), pt(F, a, .82, .1)); }
      awning(B, F, a0 + .06, a1 - .06, fy, pick(r, AWN), 1.15); return; }
    // 유리 가게: 새시 틀 + 유리(위쪽은 켜진 천장등, 아래는 진열)
    var fr = lo ? 0x3b4347 : pick(r, [0xb9bebf, 0x2f3437, 0xd9dbd8, 0x5a4a3e, 0x2f3437]), np = Math.max(2, Math.round((fb - fa) / 1.25)), pw = (fb - fa) / np, dr = Math.floor(r() * (np - 1));
    rc(B, fr, F, fa - .06, fb + .06, .02, gt + .12, .03); rc(B, 0x77797a, F, a0 + .02, a1 - .02, gt + .12, fy, .02);
    pic(B, SF[SPIC[nm] || 'sGoods'], 0xffffff, F, fa, fb, .06, gt, .055);
    if (!lo) { if (r() < .5) { a = fa + pw * ((dr + 2) % np) + .1; ts(r() < .5 ? 'n_sale' : 'n_open', F, a + .2, 1.5, .34, 1.36, .09); } bf(N, 0x9aa0a0, F, fa + pw * dr + pw - .16, fa + pw * dr + pw - .12, .9, 1.4, .06, .12, 7); }
    if (r() < .5) awning(B, F, a0 + .06, a1 - .06, fy + .02, pick(r, AWN), .85); }
  // 가게 앞 물건(낮은 것 0.8m 이하, 벽에서 0.8m 안쪽): 메뉴판·화분·자전거·상자·실외기
  function goods(D, F, a0, a1, nm) { if (D.lo || OPENF[nm]) return; var N = W.ctx.n, r = D.r, k, a = a0 + .5, p, c, t; while (a < a1 - .5) { t = r();
      if (t < .3) { for (k = 0; k < 2 + (r() * 3 | 0); k++) { bf(N, pick(r, [0xa8583a, 0xe6e2d8, 0x5a5f62]), F, a, a + .34, .15, .42, .1, .42, 15); bf(N, pick(r, [0x4f7a3a, 0x5f8a44, 0x3f6a36]), F, a - .04, a + .38, .42, .72 + r() * .08, .06, .46, 15, SF.leaf); a += .48; } a += .2; }
      else if (t < .45) { p = [pt(F, a, .15, .75), pt(F, a + .5, .15, .75), pt(F, a + .5, .94, .55), pt(F, a, .94, .55)]; N.surf(0); vq(N, 0x2a3a30, p[0], p[1], p[2], p[3]); rc(N, 0xe8e2d0, F, a + .08, a + .42, .5, .82, .68); a += .9; }   // 메뉴 칠판
      else if (t < .58 && TP.bike) { p = pt(F, a + .4, 0, .85); N.surf(0); W.stamp(N, TP.bike, p[0], .15, p[2], F.ry + .2, 1); a += 1.0; }
      else if (t < .7) { bf(N, 0xdcdcd6, F, a, a + .8, .2, .78, .06, .36, 31); rc(N, 0x5a5e60, F, a + .12, a + .56, .28, .7, .375); a += 1.1; }   // 실외기
      else if (t < .78 && nm) { bf(N, pick(r, [0xe3c23a, 0xd23c30, 0x3c6cb0]), F, a, a + .5, .15, .47, .1, .5, 15); bf(N, pick(r, [0xe3c23a, 0xd23c30, 0x3c6cb0]), F, a, a + .5, .48, .8, .1, .5, 15); a += .8; }   // 맥주 상자
      else a += 1.3; } }
  function flag(D, F, a, nm) { var p = pt(F, a, 0, .42), q = pt(F, a, 0, .14), N = W.ctx.n; if (D.lo) return; N.surf(0); N.cyl(.018, .018, 2.6, 4, 0xe4e4e0, p[0], 1.45, p[2]); N.box(.34, .14, .34, 0x55585a, p[0], .2, p[2], F.ry); W.ctx.t.quad2(nm, .5, 1.95, q[0], 1.75, q[2], F.ry + Math.PI / 2); }
  // ── 세로 간판(袖看板) ── 벽에 직각, 양면. m 0: 층마다 v_* 한 장, 1: 층별 안내판(h_* 를 층마다) — 雑居ビル
  function blade(D, F, a, y0, y1, m, fixed, one) { var B = D.B, t = W.ctx.t, h = y1 - y0, i, n, bw, p, q, ph, nm, ry = F.ry + Math.PI / 2, ax = F.ax, az = F.az; if (h < 1.5) return;
    if (m === 1) { bw = 1.25; n = Math.max(3, Math.floor(h / .62)); if (n > 9) n = 9; h = n * .6; y0 = y1 - h; } else { n = one ? 1 : Math.max(1, Math.round(h / 3.3)); ph = h / n; bw = Math.min(one ? 2.2 : .95, ph / 3.6); }
    ph = h / n; p = pt(F, a, 0, .22 + bw / 2); B.surf(0); B.box(bw + .1, h + .1, .2, m === 1 ? 0xe9e9e4 : 0x3f4447, p[0], y0 + h / 2, p[2], ry);
    if (!D.lo) { bf(W.ctx.n, 0x55595b, F, a - .04, a + .04, y0 + .3, y0 + .4, 0, .3, 23); bf(W.ctx.n, 0x55595b, F, a - .04, a + .04, y1 - .4, y1 - .3, 0, .3, 23); }
    for (i = 0; i < n; i++) { q = y0 + ph * (i + .5); nm = fixed || (m === 1 ? 'h_' + SH_UP[(D.idx * 3 + i * 4) % SH_UP.length] : 'v_' + VS[(D.idx * 5 + i * 7) % VS.length]); t.quad(nm, bw, ph - .05, p[0] + ax * .115, q, p[2] + az * .115, ry); t.quad(nm, bw, ph - .05, p[0] - ax * .115, q, p[2] - az * .115, ry + Math.PI); } }
  // ── 옥상 ── 탑옥·물탱크(FRP 크림색/원통)·큐비클·실외기·난간·안테나·광고판
  function roof(D, H, par, bb) { var B = D.B, N = W.ctx.n, r = D.r, sd = D.sd, w = D.u1 - D.u0, dp = D.V.d, ry = RY(), u, v, k, Ht = H + par, F = D.V.f; B.surf(0);
    function b(du, h, dv, c, uu, vv, y, sf, BB) { BB = BB || B; BB.surf(sf || 0); BB.box(dv, h, du, c, px(uu, D.vF + sd * vv), y + h / 2, pz(uu, D.vF + sd * vv), ry); BB.surf(0); }
    var bg = w > 18 && H > 16, xh = bg ? 3.6 : 2.7;
    if (bg) { u = D.u0 + w * (.35 + r() * .3); v = dp * .5; b(w * .36, xh, Math.min(9, dp * .4), D.wall, u, v, H, D.sf); if (!D.lo) { bf(B, 0x8d9496, F, F.L / 2 - w * .4, F.L / 2 + w * .4, H + .1, H + 2.6, -dp * .24, -dp * .2, 1, SF.trutan);   // 설비 가림벽(루버) + 냉각탑
        for (k = 0; k < 3; k++) { b(2.6, 2.2, 2.6, 0xd3d6d2, D.u0 + w * (.12 + k * .13), dp * .72, H); B.cyl(.9, .9, .4, 8, 0x6a7073, px(D.u0 + w * (.12 + k * .13), D.vF + sd * dp * .72), H + 2.4, pz(D.u0 + w * (.12 + k * .13), D.vF + sd * dp * .72)); } } }
    if (H > (D.lo ? 23 : 9) && w > 4.4) { if (!bg) { u = D.u0 + 1.7 + r() * Math.max(0, w - 3.4); v = dp * (.35 + r() * .2); b(2.8, 2.7, 3.2, D.wall, u, v, H, D.sf); }
      if (r() < (D.lo ? .3 : .6)) { if (r() < .5) { b(1.5, .5, 1.5, 0x7a7f82, u, v, H + xh); b(1.8, 1.6, 1.8, 0xe6dfc4, u, v, H + xh + .5); if (!D.lo) { b(1.84, .06, 1.84, 0xb8b196, u, v, H + xh + 1.25); } } else { B.cyl(.8, .8, 1.7, 8, 0xe2dfd2, px(u, D.vF + sd * v), H + xh + 1.1, pz(u, D.vF + sd * v)); b(1.2, .3, 1.2, 0x7a7f82, u, v, H + xh); } }
      if (!D.lo && r() < .55) { N.surf(0); var ax = px(u + 1, D.vF + sd * (v - 1)), az = pz(u + 1, D.vF + sd * (v - 1)); N.cyl(.03, .04, 4.5, 4, 0xb0b4b5, ax, H + 5, az); for (k = 0; k < 4; k++) N.box(.9 - k * .12, .03, .03, 0xb0b4b5, ax, H + 6.9 - k * .22, az, ry); N.box(.03, .03, 1.2, 0xb0b4b5, ax, H + 6.5, az, ry); } }
    if (!D.lo) { if (w > 8) { u = D.u0 + 1.8; b(2.6, 1.9, 1.4, 0xcfd2c8, u, dp * .7, H); } for (k = 0; k < Math.min(4, w / 1.8); k++) if (r() < .7) b(.95, 1.2, .5, 0xd6d8d3, D.u0 + 1 + k * 1.3, 2.4, H, 0, N);   // 큐비클·실외기 줄
      if (par < .5) { N.surf(0); for (k = 0; k < 2; k++) bf(N, 0xaeb3b4, F, .1, w - .1, Ht + .45 + k * .5, Ht + .5 + k * .5, -.2, -.15, 9); var np = Math.max(2, Math.round(w / 1.6)); for (k = 0; k <= np; k++) bf(N, 0xaeb3b4, F, .1 + (w - .24) * k / np, .14 + (w - .24) * k / np, Ht, Ht + 1, -.2, -.15, 7); } }
    if (bb) { var bw = Math.min(bg ? 13 : 8, w - .5), bh = Math.min(bg ? 3.4 : 2, bw / 3.4), y0 = Ht + (D.lo ? .4 : 1.1), c = F.L / 2; bf(B, 0xd8dad6, F, c - bw / 2 - .08, c + bw / 2 + .08, y0 - .08, y0 + bh + .08, -.75, -.5, 23); ts('h_' + bb, F, c, y0 + bh / 2, bw, bh, -.47);
      if (!D.lo) for (k = 0; k <= 4; k++) bf(N, 0x6a7073, F, c - bw / 2 + bw * k / 4 - .05, c - bw / 2 + bw * k / 4 + .05, H, y0 + bh, -.85, -.75, 7); } }

  // ══ (a) 잡거빌딩·연필빌딩 ══
  // 위층 입면 한 면(a0..a1): st 0 가로 연속창 · 1 두 짝 새시 여러 개 · 2 층 전체 유리 · 3 기둥+큰 창 · 4 돌출 창 상자
  function zup(D, F, a0, a1, gh, n, fh, st, Ht) { var B = D.B, N = W.ctx.n, r = D.r, L = a1 - a0, f, y, i, k, a, b, c, lo = D.lo, nm, m = .35, x0 = a0 + m, x1 = a1 - m, w = x1 - x0;
    if (st === 3) { k = Math.max(1, Math.round(L / 3.4)); for (i = 0; i <= k; i++) { a = a0 + (L - .55) * i / k; bf(B, D.wall, F, a, a + .55, gh, Ht, 0, .28, lo ? 1 : 7, D.sf); } }
    for (f = 0; f < n; f++) { y = gh + f * fh; nm = !lo && r() < (st === 1 ? .1 : .3) && f < 5 ? SH_UP[(D.idx * 3 + f * 5) % SH_UP.length] : null;
      if (st === 0) { win(D, F, x0, x1, y + .95, y + 2.4, Math.max(2, Math.round(w / 1.25)), .02); if (nm) { b = Math.min(w - .2, 3.6); rc(B, HBG[nm], F, x0, x1, y + 1.45, y + 1.5 + b / 4.6 + .05, .06); ts('h_' + nm, F, (x0 + x1) / 2, y + 1.5 + b / 9.2, b, b / 4.6, .08); } if (!lo) bf(N, sh(D.wall, .93), F, x0 - .1, x1 + .1, y + .72, y + .84, 0, .12, 25); }
      else if (st === 1) { k = Math.max(1, Math.round(w / 2.5)); for (i = 0; i < k; i++) { c = x0 + w * (i + .5) / k; b = Math.min(1.75, w / k - .35) / 2; win(D, F, c - b, c + b, y + .9, y + 2.2, 2, .02, .4); if (!lo) { bf(N, 0xb9bdbd, F, c - b - .1, c + b + .1, y + 2.3, y + 2.36, 0, .3, 25); if (r() < .3) { bf(B, 0xdfe0db, F, c + b - .8, c + b, y + .1, y + .68, .04, .34, 31); rc(N, 0x6a6e70, F, c + b - .7, c + b - .28, y + .18, y + .6, .36); } } } }
      else if (st === 2) { rc(B, D.fr, F, x0 - .06, x1 + .06, y + .1, y + fh - .28, .02); k = Math.max(2, Math.round(w / 1.3)); if (lo) k = 1; c = pick(r, GLASS); rc(B, sh(c, .8), F, x0, x1, y + .15, y + .95, .045, GL); rc(B, c, F, x0, x1, y + 1.0, y + fh - .34, .045, GL); for (i = 0; i < k; i++) { a = x0 + w * i / k; b = x0 + w * (i + 1) / k; if (i) rc(N, D.fr, F, a - .035, a + .035, y + .15, y + fh - .34, .085); if (r() < .16) rc(B, pick(r, CURT), F, a, b, y + 1.0, y + fh - .34, .065, GL); }
        if (nm) { b = Math.min(w - .3, 4); rc(B, HBG[nm], F, x0 + .05, x1 - .05, y + .18, y + .92, .07); ts('h_' + nm, F, (x0 + x1) / 2, y + .55, Math.min(b, 3), .72, .09); } }
      else if (st === 3) { k = Math.max(1, Math.round(L / 3.4)); for (i = 0; i < k; i++) { a = a0 + (L - .55) * i / k + .62; b = a0 + (L - .55) * (i + 1) / k - .07; win(D, F, a, b, y + .55, y + 2.65, Math.max(2, Math.round((b - a) / 1.1)), .02); } }
      else { bf(B, sh(D.wall, .98), F, x0, x1, y + .45, y + 2.75, 0, .4, lo ? 1 : 31, 0); win(D, F, x0 + .15, x1 - .15, y + .85, y + 2.45, Math.max(2, Math.round(w / 1.4)), .41); if (nm) { b = Math.min(w - .4, 3.2); ts('h_' + nm, F, (x0 + x1) / 2, y + 1.65, b, b / 4.4, .47); } } } }
  // 바깥 계단 칸(폭 2.3m, 1.3m 파임): 층마다 난간벽 + 비스듬한 계단 + 천장
  function stairs(D, F, a0, a1, gh, n, fh, Ht) { var B = D.B, f, y, d = -1.3, c = D.stc, back = sh(D.wall, .62); rc(B, back, F, a0, a1, 0, Ht - .9, d, D.sf); bf(B, D.wall, F, a0, a1, Ht - 1.0, Ht, d, 0, 17, D.sf); B.surf(D.sf);
    vq(B, sh(D.wall, .8), pt(F, a1, 0, d), pt(F, a1, 0, 0), pt(F, a1, Ht, 0), pt(F, a1, Ht, d)); vq(B, sh(D.wall, .8), pt(F, a0, 0, 0), pt(F, a0, 0, d), pt(F, a0, Ht, d), pt(F, a0, Ht, 0));
    for (f = -1; f < n; f++) { y = f < 0 ? 0 : gh + f * fh; var y1 = gh + (f + 1) * fh, up = f % 2 ? 1 : -1, s0 = up > 0 ? a0 + .1 : a1 - .1, s1 = up > 0 ? a1 - .1 : a0 + .1;
      if (f >= 0) { bf(B, c, F, a0, a1, y - .12, y + 1.05, -.06, .03, 1, D.sts); B.surf(0); vq(B, 0x8d908e, pt(F, a0, y - .12, d), pt(F, a1, y - .12, d), pt(F, a1, y - .12, .03), pt(F, a0, y - .12, .03)); }
      if (f < n - 1 && !D.lo) { B.surf(0); C.oq(B, 0xa7abaa, pt(F, s0, y, -.55), pt(F, s1, y1, -.55), pt(F, s1, y1 + .3, -.55), pt(F, s0, y + .3, -.55), F.ox, 0, F.oz); rc(B, 0x5a6268, F, (a0 + a1) / 2 - .42, (a0 + a1) / 2 + .42, y + .02, y + 2.0, d + .03); } } }
  // 엘리베이터 탑: 다른 재질의 좁은 세로 벽(0.35 돌출, 옥상 위로 2.6m)
  function eltower(D, F, a0, a1, gh, n, fh, Ht) { var B = D.B, f, c = (a0 + a1) / 2; bf(B, D.c2, F, a0, a1, 0, Ht + 2.4, 0, .3, 7, D.s2); B.surf(0); vq(B, 0x9a9c99, pt(F, a0, Ht + 2.4, .3), pt(F, a1, Ht + 2.4, .3), pt(F, a1, Ht + 2.4, -2.4), pt(F, a0, Ht + 2.4, -2.4)); B.surf(D.s2); vq(B, D.c2, pt(F, a0, Ht, -2.4), pt(F, a0, Ht, .3), pt(F, a0, Ht + 2.4, .3), pt(F, a0, Ht + 2.4, -2.4)); vq(B, D.c2, pt(F, a1, Ht, .3), pt(F, a1, Ht, -2.4), pt(F, a1, Ht + 2.4, -2.4), pt(F, a1, Ht + 2.4, .3));
    for (f = 0; f < n; f++) rc(B, 0x46545c, F, c - .28, c + .28, gh + f * fh + .9, gh + f * fh + 2.2, .32, GL); rc(B, 0x2f3437, F, a0 + .2, a1 - .2, .02, 2.5, .32); rc(B, 0x8d8a78, F, a0 + .3, a1 - .3, .08, 2.3, .34, GL); bf(B, 0xe0e0da, F, a0 + .05, a1 - .05, 2.6, 2.75, .3, 1.0, 23); }
  function split(D, F, a0, a1, gh, base) { var L = a1 - a0, k = Math.max(1, Math.round(L / 5.6)), i, nm, w = L / k; for (i = 0; i < k; i++) { nm = SH_DT[(base + i * 4 + (i / 3 | 0) * 3) % SH_DT.length]; tenant(D, F, a0 + w * i, a0 + w * (i + 1), gh, nm, REST[nm] ? 3 : D.r() < .04 ? 2 : 0); if (F === D.V.f) { goods(D, F, a0 + w * i, a0 + w * (i + 1), nm); if (D.r() < .4) flag(D, F, a0 + w * i + .35, nm === 'ramen' ? 'n_ramen' : D.r() < .5 ? 'n_open' : 'n_sale'); } } }
  function zak(D, e) { var B = D.B, r = D.r, V = D.V, F = V.f, gh = CD.floor1, fh = 3.25, n = e.n, H = gh + n * fh, par = r() < .35 ? .3 : .95, Ht = H + par, w = V.w, k = e.kind, pal = WZ[(e.idx * 5 + (D.sd > 0 ? 0 : 3)) % WZ.length], st = k === 'pen' ? [0, 2, 1][e.idx % 3] : [0, 3, 1, 4, 2][(e.idx * 2 + (D.sd > 0 ? 0 : 1)) % 5];
    if (w > 12 && (st === 1 || st === 4 || st === 2)) st = e.idx % 2 ? 3 : 0; D.wall = pal[0]; D.sf = pal[1]; if (r() < .45) { D.sw = pick(r, [0xd4d2ca, 0xc6c7c3, 0xe2dfd6]); D.ss = SF.mortar; } D.c2 = pick(r, [0x5a5f62, 0x8a5646, 0xd9dbd8, 0xb9ac98]); D.s2 = pick(r, [SF.tileBig, SF.tile]); D.stc = pick(r, [0xc9ccca, 0xe6e4dc, 0x9aa8a4, D.wall]); D.sts = 0;
    var cS = D.cm ? V.m : D.cp ? V.p : null, tw = w >= 6.3 ? [2, 1, 0][e.idx % 3] : 0, endHi = r() < .5; if (cS) { tw = 0; } shell(D, H, par, e.al || e.open);
    var a0 = 0, a1 = w, ts0 = endHi ? 0 : w - 2.3; if (tw) { if (endHi) a0 = 2.3; else a1 = w - 2.3; } front(D, F, a0, a1, 0, Ht); if (tw === 1) stairs(D, F, ts0, ts0 + 2.3, gh, n, fh, Ht); if (tw === 2) { rc(B, D.wall, F, ts0, ts0 + 2.3, 0, Ht, 0, D.sf); eltower(D, F, ts0, ts0 + 2.3, gh, n, fh, Ht); }
    zup(D, F, a0, a1, gh, n, fh, st, Ht); split(D, F, a0, a1, gh, e.idx * 5 + (D.sd > 0 ? 0 : 9));
    if (cS) { front(D, cS, 0, cS.L, 0, Ht); zup(D, cS, 0, cS.L, gh, n, fh, st, Ht); split(D, cS, .2, cS.L - .2, gh, e.idx * 5 + 3); blade(D, cS, fd(cS, .35), gh + .3, Math.min(H - .3, gh + 10.5), 0); }
    if (!D.cm) sideW(D, V.m, e.hm, gh, n, fh, H, e.idx % 3 === 1); if (!D.cp) sideW(D, V.p, e.hp, gh, n, fh, H, e.idx % 4 === 2);
    // 袖看板: 운전자 쪽 모서리. 층마다 쌓거나(0) 층별 안내판(1)
    var near = D.sd > 0 ? .3 : w - .3; if (tw && Math.abs(near - ts0 - 1.15) < 1.3) near = D.sd > 0 ? a0 + .3 : a1 - .3; blade(D, F, near, gh + .35, Math.min(H - .2, gh + 3.3 * (2 + (e.idx % 4))), e.idx % 3 === 2 ? 1 : 0);
    roof(D, H, par, r() < .34 ? SH_DT[(e.idx * 5 + 13) % SH_DT.length] : null); }

  // ══ (b) 베란다(맨션·단지 공용) ══ 벽을 rec 만큼 파고, 난간·바닥판·천장·칸막이판·미닫이창·빨래. o: ri 난간 종류(0 벽 재질, 1 흰 콘크리트, 2 유리·철)
  function balcony(D, F, y0, n, fh, uw, ri, rec, Ht) { var B = D.B, r = D.r, L = F.L, nu = Math.max(1, Math.round((L - .4) / uw)), cw = (L - .4) / nu, f, i, y, a, b, lo = D.lo, H = y0 + n * fh, d = -rec, WHT = 0xf0efe9, inn = W.mixHex(D.wall, 0xe6e5df, .5), q, c;
    rc(B, sh(inn, .9), F, .2, L - .2, y0, H, d, 0); bf(B, D.wall, F, 0, .2, y0, Ht, d, 0, 5, D.sf); bf(B, D.wall, F, L - .2, L, y0, Ht, d, 0, 3, D.sf); bf(B, D.wall, F, .2, L - .2, H - .25, Ht, d, 0, 17, D.sf);
    for (i = 1; i < nu; i++) { a = .2 + cw * i; bf(B, WHT, F, a - .04, a + .04, y0, H - .25, d, -.12, 7); if (!lo) rc(W.ctx.n, 0xdadbd6, F, a + .1, a + .2, y0, H, .03); }   // 칸막이판 + 홈통
    for (f = 0; f < n; f++) { y = y0 + f * fh; if (f) { B.surf(0); vq(B, 0xd8d8d2, pt(F, .2, y - .2, d), pt(F, L - .2, y - .2, d), pt(F, L - .2, y - .2, 0), pt(F, .2, y - .2, 0)); }
      if (ri === 2) { rc(B, WHT, F, .2, L - .2, y - .2, y + .12, 0); rc(B, 0x8fa6a6, F, .2, L - .2, y + .15, y + 1.08, .01, GL); if (!lo) { bf(B, 0xc9cdcd, F, .2, L - .2, y + 1.08, y + 1.15, -.04, .04, 9); for (i = 0; i <= nu * 2; i++) rc(W.ctx.n, 0xc9cdcd, F, .2 + (L - .46) * i / nu / 2, .26 + (L - .46) * i / nu / 2, y + .12, y + 1.1, .03); } }
      else { rc(B, ri ? WHT : D.wall, F, .2, L - .2, y - .2, y + 1.12, 0, ri ? SF.mortar : D.sf); if (!lo) bf(W.ctx.n, 0xc9cbc8, F, .2, L - .2, y + 1.12, y + 1.18, -.12, .04, 9); if (ri && !lo) rc(W.ctx.n, 0xb9bab5, F, .2, L - .2, y - .04, y + .02, .015); }
      for (i = 0; i < nu; i++) { a = .2 + cw * i; q = (cw - .5) * .56; win(D, F, a + .22, a + .22 + q, y + .7, y + 2.1, 2, d + .02, .5); if (lo) { continue; } win(D, F, a + .5 + q, a + cw - .25, y + .95, y + 2.05, 2, d + .02, .5); c = r();
        if (c < .26) { b = a + .4 + r() * .8; bf(B, 0xb9bdbd, F, b - .2, b + 2.0, y + 1.98, y + 2.02, -.5, -.46, 1); for (q = 0; q < 4; q++) if (r() < .85) rc(B, pick(r, [0xf2f2ee, 0x7fa0c4, 0xd98f8f, 0xe9e2c8, 0x4f5f78, 0xf2f2ee]), F, b + q * .5, b + q * .5 + .42, y + 1.25 - r() * .2, y + 1.98, -.45); }   // 빨래
        else if (c < .36) { b = a + .5 + r() * (cw - 2.6); bf(B, pick(r, [0xe6e0d4, 0xd9b8bc, 0xb9cbd9, 0xe4d9b0]), F, b, b + 1.3, y + .32, y + 1.2, 0, .07, 13); }   // 이불
        else if (c < .56) bf(W.ctx.n, 0xdcddd8, F, a + cw - 1.0, a + cw - .22, y + 1.2, y + 1.78, d, d + .3, 31); } } }   // 실외기(벽걸이)
  function man(D, e) { var B = D.B, r = D.r, V = D.V, F = V.f, gh = 3.7, fh = 2.95, n = e.n, H = gh + n * fh, par = .5, Ht = H + par, pal = WM[(e.idx * 5 + (D.sd > 0 ? 0 : 2)) % WM.length], ri = [2, 0, 1, 2][(e.idx * 3) % 4], i; D.wall = pal[0]; D.sf = pal[1]; if (pal[0] === 0x96614e) ri = 1; D.fr = 0xd9dcdb;
    var cS = D.cm ? V.m : D.cp ? V.p : null; shell(D, H, par, e.al || e.open); rc(B, D.wall, F, 0, F.L, 0, gh, 0, D.sf); balcony(D, F, gh, n, fh, 6, ri, 1.35, Ht);
    if (cS) { front(D, cS, 0, cS.L, 0, Ht); for (i = 0; i < n; i++) { var y = gh + i * fh; [2.4, cS.L * .5, cS.L - 2.6].forEach(function (d) { var a = fd(cS, d); win(D, cS, a - .8, a + .8, y + .9, y + 2.1, 2, .02, .5); }); } split(D, cS, .2, cS.L * .55, gh, e.idx + 6); }
    else D.bands = 1; if (!D.cm) sideW(D, V.m, e.hm, gh, n, fh, H, false); if (!D.cp) sideW(D, V.p, e.hp, gh, n, fh, H, false);
    // 1층: 현관(차양·타일·유리문) + 가게
    var en = D.sd > 0 ? .2 : Math.max(.2, F.L - 3.4); rc(B, 0x4c4640, F, en, en + 3.2, 0, gh - .2, .03, SF.tileBig); rc(B, 0xd9dcdb, F, en + .7, en + 2.5, .02, 2.45, .05); rc(B, 0xb9a878, F, en + .78, en + 1.57, .08, 2.37, .07, GL); rc(B, 0xb9a878, F, en + 1.63, en + 2.42, .08, 2.37, .07, GL); bf(B, 0xe6e6e0, F, en + .2, en + 3, 2.7, 2.88, 0, 1.1, 31);
    if (F.L < 6.2) { } else if (D.sd > 0) split(D, F, 3.6, F.L - .15, gh, e.idx * 3 + 2); else split(D, F, .15, F.L - 3.6, gh, e.idx * 3 + 2);
    roof(D, H, par, null); }

  // ══ (c) 사무실 ══ 유리 커튼월 / 가로 연속창, 1층 로비
  // 면에 맞춘 그림(창·가게 안쪽, surf.js S.at)
  function pic(B, k, c, F, a0, a1, y0, y1, o) { rc(B, c, F, a0, a1, y0, y1, o, SF.at(k, F.x + F.ax * a0, y0, F.z + F.az * a0, F.ox, F.oz)); B.surf(0); }
  var SPIC = { kissa: 'sCafe', pan: 'sCafe', shokudo: 'sCafe', megane: 'sWear', hana: 'sWear', riyo: 'sWear', fudosan: 'sLobby', shika: 'sLobby', juku: 'sLobby', clean: 'sLobby', karaoke: 'sLobby', yubin: 'sLobby', laundry: 'sLobby' };
  function offUp(D, F, gh, n, fh, st, Ht) { var B = D.B, L = F.L, lo = D.lo, k = ['fBand', 'fCurt', 'fPair', 'fFin'][(D.idx * 3 + st) % 4], bay = k === 'fPair' ? 3.2 : 1.6, w = Math.floor((L - .5) / bay) * bay, u = (L - w) / 2, j; if (w <= 0) return;
    pic(B, SF[k], k === 'fCurt' ? 0xf2f4f4 : D.wall, F, u, u + w, gh + .1, gh + .1 + n * 3.6 - (fh === 3.6 ? .1 : 0), .04);
    if (!lo && (k === 'fPair' || k === 'fBand')) for (j = 0; j <= w / bay; j += k === 'fPair' ? 1 : 3) bf(B, sh(D.wall, .94), F, Math.max(0, u + j * bay - .24), Math.min(L, u + j * bay + .24), gh - .1, Ht - .4, 0, .3, 7, D.sf);
    if (!lo) { bf(B, sh(D.wall, 1.05), F, 0, L, gh - .25, gh + .1, 0, .42, 25); bf(B, sh(D.wall, .9), F, 0, L, Ht - .45, Ht, 0, .25, 25); } }
  // 사무동 1층: 6m 칸마다 가운데는 입구 로비, 나머지는 가게
  function lobby(D, F, gh) { var B = D.B, L = F.L, n = Math.max(1, Math.round((L - .6) / 6)), w = (L - .6) / n, i, a, b, nm, en = n >> 1, lo = D.lo; rc(B, sh(D.wall, .6), F, 0, L, 0, gh - .2, .02, SF.tileBig);
    for (i = 0; i < n; i++) { a = .3 + i * w + .25; b = a + w - .5; if (i === en) { pic(B, SF.sLobby, 0xffffff, F, a, b, .08, 2.95, .06); bf(B, 0xd9dcdb, F, a - .1, b + .1, 3.0, 3.22, 0, 1.4, 31); if (!lo) { bf(W.ctx.n, 0x8d8f8c, F, a, a + 1.2, .1, .5, .15, .6, 15); bf(W.ctx.n, 0x4f7a3a, F, a + .04, a + 1.16, .5, .85, .18, .57, 15, SF.leaf); } continue; }
      nm = SH_DT[(D.idx * 5 + i * 4 + 2) % SH_DT.length]; pic(B, SF[SPIC[nm] || (REST[nm] ? 'sCafe' : 'sGoods')], 0xffffff, F, a, b, .08, 2.75, .06); bf(B, HBG[nm], F, a - .1, b + .1, 2.85, 3.7, 0, .18, lo ? 1 : 23); ts('h_' + nm, F, (a + b) / 2, 3.27, Math.min(3.3, w - .7), Math.min(3.3, w - .7) / 4, .21); if (!lo && D.r() < .4) awning(B, F, a, b, 2.85, pick(D.r, AWN), .9); } }
  function sd4(D, F) { return D.sd > 0 ? .3 : F.L - .3; }
  function off(D, e) { var r = D.r, V = D.V, F = V.f, gh = CD.floor1, fh = 3.6, n = e.n, H = gh + n * fh, par = 1, Ht = H + par, st = e.idx % 2, pal = WO[(e.idx * 3 + (D.sd > 0 ? 0 : 1)) % WO.length], cS = D.cm ? V.m : D.cp ? V.p : null, i, ff; D.wall = pal[0]; D.sf = pal[1]; D.fr = r() < .5 ? 0x33383b : 0xc3c7c8; D.gl = pick(r, [0x3a4f5c, 0x34474f, 0x44606a, 0x3d4a52]);
    shell(D, H, par, e.al || e.open); ff = e.open ? [F, V.m, V.p] : cS ? [F, cS] : [F]; for (i = 0; i < ff.length; i++) { front(D, ff[i], 0, ff[i].L, 0, Ht); offUp(D, ff[i], gh, n, fh, st, Ht); lobby(D, ff[i], gh, Math.max(3, Math.round(ff[i].L / 2.6))); }
    if (!e.open) { if (!D.cm) sideW(D, V.m, e.hm, gh, n, fh, H, false); if (!D.cp) sideW(D, V.p, e.hp, gh, n, fh, H, false); } else if (!D.lo) offUp(D, V.b, gh, n, fh, 1, Ht);
    if (V.w > 18 && n > 4) blade(D, F, sd4(D, F), H - Math.min(H * .4, 9), H - .6, 0, 'v_' + ['eikaiwa', 'ganka', 'juku', 'karaoke'][e.idx % 4], 1);
    roof(D, H, par, e.open && r() < .55 ? SH_DT[(e.idx * 5 + 3) % SH_DT.length] : null); }

  // ══ (e) 비즈니스호텔 ══ 작은 창 격자 + 꼭대기 세로 간판
  function hot(D, e) { var B = D.B, r = D.r, V = D.V, F = V.f, gh = 4.2, fh = 2.9, n = e.n, H = gh + n * fh, par = 1, Ht = H + par, k, f, i, a, y, cS = D.cm ? V.m : D.cp ? V.p : null, FF = cS ? [F, cS] : [F], j; D.wall = [0xe4ded0, 0xcfd2d0][e.idx % 2]; D.sf = SF.tile; D.fr = 0x4a4f52; shell(D, H, par, e.al || e.open);
    for (j = 0; j < FF.length; j++) { var G = FF[j]; k = Math.round((G.L - .6) / (D.lo ? 3.9 : 1.95)); front(D, G, 0, G.L, 0, Ht); for (f = 0; f < n; f++) { y = gh + f * fh; for (i = 0; i < k; i++) { a = .3 + (G.L - .6) * (i + .5) / k; if (!D.lo) rc(W.ctx.n, D.fr, G, a - .56, a + .56, y + .82, y + 2.18, .02); rc(B, r() < .4 ? pick(r, CURT) : GLASS[(i + f) % 4], G, a - .5, a + .5, y + .88, y + 2.12, .045, GL); } }
      for (i = 0; i <= k; i += 2) rc(B, 0x8d7a68, G, Math.max(0, .3 + (G.L - .6) * i / k - .22), Math.min(G.L, .3 + (G.L - .6) * i / k + .22), gh, H, .015, SF.tile); lobby(D, G, gh, 5); }
    a = D.sd > 0 ? .4 : F.L - .4; y = JRD.clamp(H * .24, 3, 9.5); blade(D, F, a, Math.max(gh + .3, H - .4 - y), H - .4, 0, 'v_hotel', 1); a = Math.min(3.2, F.L - 1); ts('h_hotel', F, F.L / 2, 3.55, a, a / 4, .3); if (!D.cm) sideW(D, V.m, e.hm, gh, n, fh, H, false); if (!D.cp) sideW(D, V.p, e.hp, gh, n, fh, H, false); roof(D, H, par, 'hotel'); }

  // ══ (d) 점포주택(看板建築·町家) ══ 2~3층. v 0 평평한 간판벽, 1 기와 처마(平入り), 2 박공 정면(妻入り)
  function sash(D, F, c, y, w2) { var N = W.ctx.n, i, b = w2; win(D, F, c - b, c + b, y + .85, y + 2.0, 2, .03, .45); if (D.lo) return; rc(D.B, 0xb9bdbc, F, c - b, c + b, y + 2.0, y + 2.08, .09);   // 두 짝 새시 + 창 난간 + 두껍닫이
    if (D.r() < .7) { bf(N, 0xd3d6d4, F, c - b - .05, c + b + .05, y + 1.18, y + 1.24, .05, .28, 25); bf(N, 0xd3d6d4, F, c - b - .05, c + b + .05, y + .72, y + .78, .05, .28, 25); for (i = 0; i <= 6; i++) bf(N, 0xd3d6d4, F, c - b + (2 * b - .04) * i / 6, c - b + (2 * b - .04) * i / 6 + .04, y + .78, y + 1.18, .24, .28, 1); } }
  function kan(D, e) { var B = D.B, r = D.r, V = D.V, F = V.f, sd = D.sd, L = F.L, st = e.type === 'shop', gh = 3.55, fh = 2.85, n = e.n, H = gh + n * fh, k = (e.idx * 3 + (sd > 0 ? 0 : 1)) % 7, v = k < 3 ? 0 : k < 6 ? 1 : 2, pal = WK[(e.idx * 4 + (sd > 0 ? 0 : 5)) % WK.length], par = v ? 0 : .7 + r() * .7, f, i, c, y, m = V.m, p = V.p, d = V.d, lo = D.lo;
    if (v === 1 && pal[1] === SF.tile) pal = WK[0]; D.wall = pal[0]; D.sf = pal[1]; D.fr = pick(r, [0xc3c7c8, 0xc3c7c8, 0xe6e7e4, 0x6a5a4c]); D.sw = pick(r, [0xb9b6aa, 0xc9c0ac, 0x8f9a98, 0x6a5444, 0xd6d1c4]); D.ss = D.sw === 0x6a5444 ? SF.board : D.sw === 0x8f9a98 ? SF.trutan : SF.mortar;
    var rf = pick(r, [[0x4a5056, SF.kawara], [0x565b60, SF.kawara], [0x5f6d78, SF.metal], [0x7d5a48, SF.kawara], [0x4f7a78, SF.metal]]), rc0 = rf[0], rs = rf[1], ry = d / 2, rh = v === 2 ? L * .3 : d * .24, ov = v === 1 ? .75 : 0, hb = H;
    rc(B, D.sw, m, 0, d, 0, H, 0, D.ss); grd(B, .84, 1); rc(B, D.sw, p, 0, d, 0, H, 0, D.ss); grd(B, .84, 1); if (e.al) rc(B, D.sw, V.b, 0, L, 0, H, 0, D.ss); front(D, F, 0, L, 0, H + par);
    B.surf(rs); if (v === 2) { var top = H + rh, o1 = .45; vq(B, rc0, pt(F, -.2, H - .12, o1), pt(F, L / 2, top, o1), pt(F, L / 2, top, -d), pt(F, -.2, H - .12, -d)); vq(B, rc0, pt(F, L / 2, top, o1), pt(F, L + .2, H - .12, o1), pt(F, L + .2, H - .12, -d), pt(F, L / 2, top, -d)); B.surf(D.sf); var A = pt(F, 0, H, 0), E = pt(F, L, H, 0), G = pt(F, L / 2, top - .06, 0); W.tri(B, D.wall, A[0], A[1], A[2], E[0], E[1], E[2], G[0], G[1], G[2]); B.surf(0); vq(B, 0xe6e4dc, pt(F, -.2, H - .3, o1), pt(F, L / 2, top - .2, o1), pt(F, L / 2, top, o1), pt(F, -.2, H - .12, o1)); vq(B, 0xe6e4dc, pt(F, L / 2, top - .2, o1), pt(F, L + .2, H - .3, o1), pt(F, L + .2, H - .12, o1), pt(F, L / 2, top, o1)); }
    else { vq(B, rc0, pt(F, 0, H - ov * .45, ov), pt(F, L, H - ov * .45, ov), pt(F, L, H + rh, -ry), pt(F, 0, H + rh, -ry)); vq(B, rc0, pt(F, L, H, -d), pt(F, 0, H, -d), pt(F, 0, H + rh, -ry), pt(F, L, H + rh, -ry)); B.surf(0); if (!lo) bf(B, sh(rc0, .8), F, 0, L, H + rh - .05, H + rh + .22, -ry - .16, -ry + .16, 15);   // 용마루
      B.surf(D.ss); var a0 = pt(F, 0, H, 0), a1 = pt(F, 0, H, -d), aT = pt(F, 0, H + rh, -ry), b0 = pt(F, L, H, 0), b1 = pt(F, L, H, -d), bT = pt(F, L, H + rh, -ry); W.tri(B, D.sw, a1[0], a1[1], a1[2], a0[0], a0[1], a0[2], aT[0], aT[1], aT[2]); W.tri(B, D.sw, b0[0], b0[1], b0[2], b1[0], b1[1], b1[2], bT[0], bT[1], bT[2]); B.surf(0);
      if (ov) { rc(B, 0xc9c4b6, F, 0, L, H - ov * .45 - .14, H - ov * .45, ov); vq(B, 0x6a5442, pt(F, 0, H - .05, 0), pt(F, L, H - .05, 0), pt(F, L, H - ov * .45 - .12, ov), pt(F, 0, H - ov * .45 - .12, ov)); } }
    for (f = 0; f < n; f++) { y = gh + f * fh; if (L < 4.7) sash(D, F, L / 2, y, Math.min(1.1, L * .3)); else if (L > 8) { k = Math.round(L / 3); for (i = 0; i < k; i++) sash(D, F, L * (i + .5) / k, y, .9); } else { sash(D, F, L * .27, y, Math.min(.9, L * .16)); sash(D, F, L * .73, y, Math.min(.9, L * .16)); }
      if (!lo) { if (r() < .5) { c = L / 2; bf(B, 0xdfe0db, F, c - .38, c + .38, y + .12, y + .7, .04, .33, 31); rc(B, 0x6a6e70, F, c - .3, c + .1, y + .2, y + .62, .35); } if (f === 0 && r() < .35) rc(B, 0x9a8a72, F, L * .27 + Math.min(.9, L * .16) + .06, L * .27 + Math.min(.9, L * .16) + .8, y + .8, y + 2.08, .08, SF.trutan); } }
    if (v === 0 && !lo) { bf(B, sh(D.wall, .82), F, 0, L, H + .02, H + .16, 0, .14, 25); if (r() < .5) bf(B, sh(D.wall, .9), F, 0, L, gh + .05, gh + .22, 0, .16, 25); }
    if (!lo) { bf(W.ctx.n, 0x8a8580, F, .08, .17, 0, H, 0, .1, 7); }
    var nm = st ? SH_ST[(e.idx * 3 + (sd > 0 ? 0 : 7)) % SH_ST.length] : SH_DT[(e.idx * 5 + (sd > 0 ? 2 : 11)) % SH_DT.length], yu = st && e.idx % 23 === 11 && sd > 0, cl = r() < .05; if (L > 9) split(D, F, 0, L, gh, e.idx * 3 + 1); else tenant(D, F, 0, L, gh, yu ? null : nm, yu ? 3 : cl ? 2 : REST[nm] ? 3 : OPENF[nm] ? 1 : 0, yu ? 'norenYu' : null);
    if (yu) { i = pt(F, L / 2, 0, -8); B.surf(SF.concrete); B.cyl(.32, .46, 13, 8, 0xc4beb0, i[0], H + 3.5, i[2]); B.surf(0); }
    if (!cl && L <= 9) goods(D, F, .2, L - .2, nm); if (!cl && e.idx % 2 === 0) flag(D, F, L - .35, nm === 'ramen' ? 'n_ramen' : r() < .5 ? 'n_open' : 'n_sale'); if (r() < .6) blade(D, F, sd > 0 ? .25 : L - .25, gh + .1, gh + 2.9, 0);
    if (!lo && r() < .5) { i = pt(F, L * .7, 0, -ry); var N = W.ctx.n; N.surf(0); N.cyl(.025, .025, 2.4, 4, 0xa9adad, i[0], H + rh + 1.1, i[2]); for (c = 0; c < 4; c++) N.box(1 - c * .15, .03, .03, 0xa9adad, i[0], H + rh + 2.2 - c * .16, i[2], F.ry + .4); }
    if (e.hm < H - 1.5) sideK(D, m, H); if (e.hp < H - 1.5) sideK(D, p, H); }
  function sideK(D, F, H) { if (D.lo) return; var i, a; for (i = 0; i < 2; i++) { a = fd(F, 2.6 + i * 3.6); win(D, F, a - .4, a + .4, H - 1.9, H - 1.0, 1, .02, .5); } a = fd(F, 4.4); bf(W.ctx.n, 0xb9b8b0, F, a - .05, a + .05, 0, H, 0, .09, 7); }

  // 은행(석조풍)·우체국·交番
  function ginko(D, e) { var B = D.B, V = D.V, F = V.f, gh = 4.8, fh = 3.6, n = e.n, H = gh + n * fh, Ht = H + 1, i, f, a, y, L = F.L; D.wall = 0xd2cdc0; D.sf = SF.tileBig; D.fr = 0x4a4640; shell(D, H, 1, true); front(D, F, 0, L, 0, Ht); rc(B, 0x6f6c66, F, 0, L, 0, .9, .02, SF.tileBig); bf(B, 0xe0dccf, F, 0, L, gh - .2, gh + .15, 0, .3, 25);
    for (i = 0; i <= 5; i++) { a = (L - .8) * i / 5; bf(B, 0xdcd7ca, F, a, a + .8, .9, H, 0, .3, 7, SF.tileBig); if (i < 5) { var b0 = a + 1.0, b1 = a + (L - .8) / 5 - .2; for (f = 0; f < n; f++) { y = gh + f * fh; win(D, F, b0, b1, y + .7, y + 2.9, 2, .02); } if (i === 2) { rc(B, 0x2f3437, F, b0, b1, 0, 2.9, .03); rc(B, 0x8f8a70, F, b0 + .1, b1 - .1, .08, 2.5, .05, GL); } else win(D, F, b0, b1, 1.1, 3.0, 2, .02); } }
    bf(B, 0x0f5a3a, F, L / 2 - 3.2, L / 2 + 3.2, 3.35, 4.6, .3, .42, 23); ts('h_ginko', F, L / 2, 3.98, 4.8, 1.2, .45); sideW(D, V.m, e.hm, gh, n, fh, H); sideW(D, V.p, e.hp, gh, n, fh, H); roof(D, H, 1, null); }
  function yubin(D, e) { var B = D.B, V = D.V, F = V.f, L = F.L, gh = 4, fh = 3.3, H = gh + e.n * fh, i; D.wall = 0xe9e6dc; D.sf = SF.tile; D.fr = 0xb9bebf; shell(D, H, .8, true); front(D, F, 0, L, 0, H + .8); rc(B, 0xd23a30, F, 0, L, H + .25, H + .5, .03); for (i = 0; i < e.n; i++) win(D, F, .5, L - .5, gh + i * fh + 1, gh + i * fh + 2.4, 6, .02); tenant(D, F, 0, L, gh, 'yubin', 0);
    var p = pt(F, L - 1.2, 0, .5), q = pt(F, L - 1.2, 0, .73); B.surf(0); B.box(.2, .3, .2, 0x55585a, p[0], .3, p[2], F.ry); B.box(.46, .78, .44, 0xc92a22, p[0], .84, p[2], F.ry); W.ctx.t.quad('postFront', .4, .54, q[0], .88, q[2], F.ry); sideW(D, V.m, e.hm, gh, e.n, fh, H); sideW(D, V.p, e.hp, gh, e.n, fh, H); }
  function koban(D, e) { var B = D.B, V = D.V, F = V.f, L = F.L, H = 6.4, p; D.wall = 0xe6e4da; D.sf = SF.tileBig; D.fr = 0x9aa0a2; shell(D, H, .4, true); front(D, F, 0, L, 0, H + .4); rc(B, 0x2f3437, F, .3, L - .3, .02, 2.6, .03); rc(B, 0xb8ae8a, F, .45, L / 2 - 1.0, .5, 2.45, .05, GL); rc(B, 0xb8ae8a, F, L / 2 + 1.0, L - .45, .5, 2.45, .05, GL); rc(B, 0xc9bf9a, F, L / 2 - .9, L / 2 - .03, .06, 2.35, .05, GL); rc(B, 0xc9bf9a, F, L / 2 + .03, L / 2 + .9, .06, 2.35, .05, GL);
    bf(B, 0xc9ccca, F, 0, L, 2.7, 2.9, 0, 1.2, 31); ts('h_koban', F, L / 2, 3.4, 3.2, .8, .05); p = pt(F, L / 2, 0, .9); W.ctx.g.cyl(.14, .14, .28, 7, 0xe23a2a, p[0], 3.05, p[2]); win(D, F, .7, L - .7, 4.3, 5.5, 3, .02); [V.m, V.p].forEach(function (G) { win(D, G, G.L * .3, G.L * .7, 1.0, 2.2, 2, .02); win(D, G, G.L * .3, G.L * .7, 4.3, 5.5, 2, .02); }); }
  // 코인 주차장(빈 터 + 차 + P 간판 + 정산기 + 자판기)
  function lot(D, e) { var B = D.B, P = W.ctx.p, r = D.r, sd = D.sd, u0 = D.u0, u1 = D.u1, vF = D.vF, F = D.V.f, vb = vF + sd * 12, ry = RY(), i, nb = Math.floor((e.w - 1.2) / 2.6), x, z, bx, bz; P.surf(SF.asphalt);
    hq(P, 0x5f6264, px(u0, vF), pz(u0, vF), px(u1, vF), pz(u1, vF), px(u1, vb), pz(u1, vb), px(u0, vb), pz(u0, vb), .05); P.surf(0);
    for (i = 0; i <= nb; i++) { var ul = u0 + .6 + i * 2.6, va = vF + sd * 5.5, vc = vF + sd * 10.5; hq(P, 0xe6e6e0, px(ul - .06, va), pz(ul - .06, va), px(ul + .06, va), pz(ul + .06, va), px(ul + .06, vc), pz(ul + .06, vc), px(ul - .06, vc), pz(ul - .06, vc), .08);
      if (i < nb) { hq(P, 0xd9b62a, px(ul + .5, vF + sd * 8.8), pz(ul + .5, vF + sd * 8.8), px(ul + 2.1, vF + sd * 8.8), pz(ul + 2.1, vF + sd * 8.8), px(ul + 2.1, vF + sd * 9.1), pz(ul + 2.1, vF + sd * 9.1), px(ul + .5, vF + sd * 9.1), pz(ul + .5, vF + sd * 9.1), .1); if (r() < .7) C.pcar(P, px(ul + 1.3, vF + sd * 8), .05, pz(ul + 1.3, vF + sd * 8), ry + Math.PI / 2, Math.floor(r() * 40)); } }
    B.surf(SF.block); B.box(.15, 1.5, e.w, 0xb4b2ab, px(0, vb), .75, pz(0, vb), ry); B.surf(0);
    x = px(u0 + .5, vF + sd * .4); z = pz(u0 + .5, vF + sd * .4); bx = px(u0 + .5, vF + sd * .95); bz = pz(u0 + .5, vF + sd * .95); B.box(.12, 6.3, .12, 0x9a9ea0, x, 3.15, z); B.box(.9, 3.3, .16, 0x1f4a9a, bx, 4.6, bz, ry);
    W.ctx.t.quad('v_parking', .8, 3.2, bx + O.tx * .09, 4.6, bz + O.tz * .09, ry); W.ctx.t.quad('v_parking', .8, 3.2, bx - O.tx * .09, 4.6, bz - O.tz * .09, ry + Math.PI);
    bf(B, 0xe9c22e, F, F.L * .5 - 1.7, F.L * .5 + 1.7, 2.4, 3.3, -.35, -.25, 23); ts('h_parking', F, F.L * .5, 2.85, 3.2, .8, -.22); bf(B, 0x8a8e90, F, F.L * .5 - 1.5, F.L * .5 - 1.42, 0, 2.4, -.34, -.26, 7); bf(B, 0x8a8e90, F, F.L * .5 + 1.42, F.L * .5 + 1.5, 0, 2.4, -.34, -.26, 7); bf(B, 0xe9e4cf, F, F.L - 1.6, F.L - 1.0, .1, 1.6, -1.2, -.7, 15); rc(B, 0x33424d, F, F.L - 1.5, F.L - 1.1, .95, 1.4, -.68, GL); }

  // ══ 먼 건물(뒷줄·고층·고가 옆 먼 줄·강 건너) ══ 싸게: 층마다 띠 + 세로 기둥. st 0 가로창, 1 창 격자, 2 베란다 맨션
  function farF(D, F, n, fh, st) { var B = D.B, r = D.r, L = F.L, f, y, i, k, g = D.gl; if (D.lo && n > 9) { n = Math.ceil(n / 2); fh *= 2; }
    for (f = 0; f < n; f++) { y = f * fh; if (st === 2) { rc(B, 0x6a7378, F, .3, L - .3, y + 1.0, y + fh - .1, .04, GL); rc(B, D.rail, F, .1, L - .1, y - .15, y + 1.0, .3); } else rc(B, g, F, .4, L - .4, y + .95, y + (st ? 2.2 : 2.5), .04, GL); }
    if (st !== 0 || D.lo === false) { k = Math.max(1, Math.round(L / (st === 2 ? 6 : st === 1 ? 2.4 : 4.2))); for (i = 0; i <= k; i++) { var w = st === 1 ? .75 : st === 2 ? .3 : .35, a = (L - w) * i / k; rc(B, D.wall, F, a, a + w, 0, n * fh, st === 2 ? .33 : .07, st === 2 ? 0 : D.sf); } } }
  function farb(D, e) { var B = D.B, r = D.r, V = D.V, tw = e.type === 'tower', fh = 3.2, n = e.n, H = n * fh, pal = (tw ? WO : WZ)[(e.idx * 5 + n) % (tw ? WO : WZ).length], st = D.lo ? 0 : tw ? (r() < .5 ? 0 : 2) : Math.floor(r() * 3), i; D.wall = pal[0]; D.sf = pal[1]; D.gl = pick(r, GLASS); D.rail = W.mixHex(D.wall, 0xf0efe9, .6); shell(D, H, .8, true); rc(B, D.wall, V.f, 0, V.w, 0, H + .8, 0, D.sf);
    if (st !== 2) { var kd = ['tBand', 'tGrid', 'tFin', 'tGlass'][(e.idx + n) % (tw ? 4 : 2)], pf = function (F) { var m = Math.floor(H / 3.6), w = Math.max(1, Math.floor((F.L - .8) / 1.6)) * 1.6, a = (F.L - w) / 2, p = pt(F, a, .5, .05), q0 = pt(F, a, .5, 1.05); rc(B, D.wall, F, a, a + w, .5, .5 + m * 3.6 - (H < m * 3.6 + .5 ? 3.6 : 0), .05, SF.at(SF[kd], p[0], .5, p[2], q0[0] - p[0], q0[2] - p[2])); }; pf(V.f); pf(V.m); if (!e.noP && !(D.lo && e.type === 'back')) pf(V.p); if (!D.lo && e.type !== 'back') pf(V.b); } else {
    farF(D, V.f, n, fh, st); farF(D, V.m, n, fh, st === 2 ? 1 : st); if (!e.noP && !(D.lo && e.type === 'back')) farF(D, V.p, n, fh, st === 2 ? 1 : st); if (!D.lo && e.type !== 'back') farF(D, V.b, n, fh, st === 2 ? 1 : st); }
    B.surf(D.sf); B.box(e.d * .35, 3, e.w * .35, D.wall, px(0, (D.vF + D.vB) / 2), H + 1.5, pz(0, (D.vF + D.vB) / 2), RY()); B.surf(0); if (!D.lo && r() < .5) B.box(1.8, 1.6, 1.8, 0xe2dcc6, px(e.w * .25, (D.vF + D.vB) / 2), H + .9, pz(e.w * .25, (D.vF + D.vB) / 2), RY()); }
  // ══ 단지(団地) ══ 5층, 흰·크림색. 베란다 쪽 / 계단실 쪽을 번갈아. 박공벽에 큰 동 번호
  var SEG = [0x77, 0x24, 0x5d, 0x6d, 0x2e, 0x6b, 0x7b, 0x25, 0x7f, 0x6f];   // 비트: 위 1, 왼위 2, 오위 4, 가운데 8, 왼아래 16, 오아래 32, 아래 64
  function num(D, F, str, ac, yb, h, c) { var i, w = h * .52, t = h * .15, a = ac - (str.length * w * 1.35 - w * .35) / 2, m, o = .05, q = h / 2; for (i = 0; i < str.length; i++, a += w * 1.35) { m = SEG[+str[i]];
      if (m & 1) rc(D.B, c, F, a, a + w, yb + h - t, yb + h, o); if (m & 8) rc(D.B, c, F, a, a + w, yb + q - t / 2, yb + q + t / 2, o); if (m & 64) rc(D.B, c, F, a, a + w, yb, yb + t, o); if (m & 2) rc(D.B, c, F, a, a + t, yb + q, yb + h, o); if (m & 4) rc(D.B, c, F, a + w - t, a + w, yb + q, yb + h, o); if (m & 16) rc(D.B, c, F, a, a + t, yb, yb + q, o); if (m & 32) rc(D.B, c, F, a + w - t, a + w, yb, yb + q, o); } }
  function danchi(D, e) { var B = D.B, V = D.V, F = V.f, L = F.L, fh = 2.75, n = e.n, y0 = .6, H = y0 + n * fh, i, f, a, y, k, lo = D.lo, no = String(e.idx + 3); D.wall = [0xf2efe4, 0xeceade, 0xf0e8d6][e.idx % 3]; D.sf = SF.mortar; D.fr = 0xc9cdcd; shell(D, H, .25, true); rc(B, 0xa9a79e, F, 0, L, 0, y0, .03, SF.concrete);
    if (e.idx % 2 === 0) { rc(B, D.wall, F, 0, L, 0, H + .25, 0, D.sf); k = Math.max(2, Math.round(L / 13)); for (i = 0; i < k; i++) { a = L * (i + .5) / k;   // 계단실 쪽: 층 사이 어긋난 창 + 현관 + 부엌 창
        bf(B, D.wall, F, a - 1.5, a + 1.5, 0, H + .9, 0, .9, 15, D.sf); rc(B, 0x3b4347, F, a - .9, a + .9, .1, 2.4, .92); bf(B, 0xd9d8d0, F, a - 1.6, a + 1.6, 2.5, 2.68, .9, 1.9, 31); num(D, F, String(i + 1), a, 2.95, .8, 0x35589a); for (f = 1; f < n; f++) { y = y0 + f * fh; rc(B, 0x5d6a70, F, a - .8, a + .8, y - .5, y + .9, .93, GL); if (!lo) rc(B, D.wall, F, a - .04, a + .04, y - .5, y + .9, .95); }
        for (f = 0; f < n; f++) { y = y0 + f * fh; win(D, F, a - 3.6, a - 2.1, y + 1, y + 2, 2, .02, .5); win(D, F, a + 2.1, a + 3.6, y + 1, y + 2, 2, .02, .5); if (!lo) { win(D, F, a - 5.6, a - 4.7, y + 1.1, y + 1.9, 1, .02, .5); win(D, F, a + 4.7, a + 5.6, y + 1.1, y + 1.9, 1, .02, .5); } } } }
    else { rc(B, D.wall, F, 0, L, 0, y0, .0, D.sf); balcony(D, F, y0, n, fh, 6.4, 1, 1.3, H + .25); }
    for (i = 0; i < 2; i++) { var G = i ? V.p : V.m, g; rc(B, W.mixHex(D.wall, [0xe0b48a, 0x9fc0b4, 0xa9bcd6][e.idx % 3], .55), G, 0, G.L, H - 2.6 * 1.6 - .6, H + .25, .02, D.sf); num(D, G, no, G.L / 2, H - 3.9, 2.8, 0x35506a); if (!lo) for (f = 0; f < n - 1; f++) { g = fd(G, 3); win(D, G, g - .4, g + .4, y0 + f * fh + 1.1, y0 + f * fh + 2, 1, .02, .5); } }
    B.surf(0); B.cyl(1.1, 1.1, 2.2, 8, 0xe4e0d0, px(e.w * .3, (D.vF + D.vB) / 2), H + 2.7, pz(e.w * .3, (D.vF + D.vB) / 2)); B.box(1.2, 1.5, 1.2, 0x8a8c8a, px(e.w * .3, (D.vF + D.vB) / 2), H + .75, pz(e.w * .3, (D.vF + D.vB) / 2), RY()); }
  // 옛 형식 유지(world_city2 편의점, world_city3 공원 뒤 맨션): o: u0,u1,vF,vB, y0, n, fh, wall, side, sw, back, g
  C.block = function (B, o, r) { var D = { B: B, r: r, sd: o.side, u0: o.u0, u1: o.u1, vF: o.vF, vB: o.vB, lo: Q.density < .5, wall: o.wall, sf: o.n > 1 ? SF.tile : SF.tileBig, fr: 0xc3c7c8, V: vol(o.u0, o.u1, o.vF, o.vB, o.side), idx: 1, gl: GLASS[0], rail: 0xf0efe9 }, H = o.y0 + o.g + o.n * o.fh; if (o.n > 1) { shell(D, H, .4, true); balcony(D, D.V.f, .3, o.n, o.fh, 6, 2, 1.3, H + .4); sideW(D, D.V.m, 0, .3, o.n, o.fh, H); sideW(D, D.V.p, 0, .3, o.n, o.fh, H); roof(D, H, .4, null); } else { shell(D, H, 0, true); rc(B, o.wall, D.V.f, 0, D.V.w, 0, H, 0, D.sf); } B.surf(0); return H; };

  // ══ 슬롯(결정적, 한 번 생성) ══
  var sp = C.sp = [];
  function blockedBy(sc, w, side) { var i; for (i = 0; i < sp.length; i++) if (sp[i].side === side && Math.abs(sp[i].s - sc) < sp[i].h + w / 2) return true; for (i = 0; i < IX.length; i++) if (Math.abs(IX[i].s - sc) < IX[i].crossWidth / 2 + 2.4 + w / 2) return true; for (i = 0; i < gaps.length; i++) if (Math.abs(gaps[i] - sc) < 1.7 + w / 2) return true; return false; }
  function room(s, side, e) { var q = s; while (q < e && q < s + 24 && !blockedBy(q, 0, side)) q += .2; return q - s; }
  function setback(s, side) { return (C.OB2 && Math.abs(s - C.OB2) < 21) || (C.OB && side < 0 && Math.abs(s - C.OB) < 21) ? 3.6 : 0; }   // 육교 계단 옆은 건물을 물린다
  function hOf(e) { return e.kind === 'park' ? 0 : e.kind === 'kan' ? 3.55 + e.n * 2.85 : e.kind === 'man' ? 3.7 + e.n * 2.95 : e.kind === 'off' ? 4 + e.n * 3.6 : e.kind === 'hot' ? 4.2 + e.n * 2.9 : 4 + e.n * 3.25; }
  // 도심 거리 벽: 빈 길이에 맞춰 폭을 정해 모서리까지 꽉 채운다
  function genRow(zn, side, rng, seq, o) { var s = zn.s0 + 1, e = zn.s1 - 1, cnt = 0, kn, K, w, rm, k, n, cor, big;
    while (s < e - 4) { if (blockedBy(s, 0, side)) { s += .3; continue; } rm = room(s, side, e); if (rm < 4.2) { s += rm + .2; continue; }
      kn = seq[(cnt + (side > 0 ? 0 : 13)) % seq.length]; K = KIND[kn]; w = K[0] + rng() * K[1]; k = T.curvature(s + w / 2); big = K[0] > 9; if (Math.abs(k) > .012 && big) { kn = 'zak'; K = KIND.zak; w = 6 + rng() * 1.5; }
      cor = IX.some(function (x) { return Math.abs(Math.abs(x.s - s) - x.crossWidth / 2 - 2.4) < 1 || Math.abs(Math.abs(x.s - s - rm) - x.crossWidth / 2 - 2.4) < 1 && rm < w + 4.4; }); if (cor && (kn === 'kan' || kn === 'park' || kn === 'pen' || kn === 'kob' || kn === 'yub' || kn === 'gin') && o.type === 'bld') { kn = ['zak', 'off', 'zak', 'man'][cnt % 4]; K = KIND[kn]; w = kn === 'zak' ? 8 : 12; }
      if (w > rm) { w = rm; if (w < 9 && big && kn !== 'yub') { kn = w < 5.4 ? 'pen' : 'zak'; K = KIND[kn]; } } else if (rm - w < 4.4) w = rm - w < 2.2 || rm > 15 ? Math.min(rm, w + 4.4) : rm - 4.5;
      if (o.type === 'shop') w = Math.min(w, rm);
      n = K[2] + Math.floor(rng() * K[3]); if (kn === 'kan') n = rng() < .28 ? 2 : 1;
      slots.push({ s: s + w / 2, w: w - (o.gap || .3) * (.6 + rng() * .8), side: side, zone: zn.zone, v0: o.v0 + setback(s + w / 2, side), d: kn === 'kob' ? 7 : k * side > .012 ? 8 : kn === 'kan' ? 10 + rng() * 2 : 13 + rng() * 4, n: n, seed: Math.floor(rng() * 1e9), type: o.type, kind: kn, idx: cnt }); cnt++; s += w; } }
  function gen(zn, side, rng, o) { var s = zn.s0 + rng() * 3, e = zn.s1 - 2, sc, w, k, cnt = 0;
    while (s < e) { w = o.w0 + rng() * o.wr; if (s + w > e) w = e - s; if (w < 4) break; sc = s + w / 2; if (o.ix && IX.some(function (x) { return Math.abs(x.s - sc) < 19 + w / 2; })) { s += 3; continue; } if (!o.ix && blockedBy(sc, w, side)) { s += 3; continue; }
      k = T.curvature(sc); if (Math.abs(k) > .0045 && k * side > 0) { s += w; continue; }
      slots.push({ s: sc, w: w, side: side, zone: zn.zone, v0: o.v0 + (o.vr ? rng() * o.vr : 0), d: o.d + rng() * (o.dr || 0), n: o.n0 + Math.floor(rng() * o.nr), seed: Math.floor(rng() * 1e9), type: o.type, kind: o.kinds ? o.kinds[cnt % o.kinds.length] : null, idx: cnt, open: !!o.open });
      cnt++; s += w + (o.gap ? rng() * o.gap : 0); } }
  var P0 = null;
  C.gen = gen;
  C.bind = function () { W = JRD.W; T = JRD.track; Q = W.Q; TP = JRD.WP.TP(); };   // draw() 만 따로 쓰는 코스(course_real)용
  C.init = function () {
    C.bind(); if (P0) return; P0 = 1; var F = T.features, i, k, z, rng = JRD.rng(4242), sd; IX = F.intersections || [];
    z = W.zr('downtown'); for (k = 0; z.s0 + 40 + 77 * k < z.s1 - 30; k++) { var sl = z.s0 + 40 + 77 * k, ok = true; for (i = 0; i < IX.length; i++) if (Math.abs(IX[i].s - sl) < 34) ok = false; if (ok) gaps.push(sl); }
    C.OB = 415; C.OB2 = 548; if (C.pre) C.pre();
    for (sd = -1; sd <= 1; sd += 2) { z = W.zr('downtown'); genRow(z, sd, rng, SEQ, { v0: 3.5, type: 'bld', gap: .4 });
      genRow(W.zr('shotengai'), sd, rng, ['kan', 'kan', 'kan', 'zak', 'kan', 'kan', 'pen', 'kan', 'kan', 'kan', 'kan', 'zak'], { v0: 2.5, type: 'shop', gap: .12 });
      gen(z, sd, rng, { w0: 11, wr: 7, v0: 23, vr: 3, d: 11, n0: 4, nr: 7, type: 'back', gap: 5, ix: 1 }); gen(W.zr('shotengai'), sd, rng, { w0: 12, wr: 8, v0: 20, vr: 5, d: 11, n0: 3, nr: 6, type: 'back', gap: 16, ix: 1 });
      W.zones.filter(function (q) { return q.zone === 'ramp' || q.zone === 'elevated'; }).forEach(function (zz) { gen(zz, sd, rng, { w0: 14, wr: 8, v0: 13, vr: 5, d: 14, n0: 3, nr: 5, type: 'el', gap: 5, kinds: ['off', 'man', 'zak', 'off', 'hot', 'man'], open: 1 }); gen(zz, sd, rng, { w0: 18, wr: 12, v0: 36, vr: 14, d: 18, n0: 9, nr: 8, type: 'el2', gap: 14 }); });
      z = W.zr('downtown'); var s = z.s0 + 20 + (sd > 0 ? 25 : 0); while (s < z.s1 - 30) { slots.push({ s: s, w: 20, side: sd, zone: 'downtown', v0: 42 + rng() * 22, d: 20, n: 14 + Math.floor(rng() * 11), seed: Math.floor(rng() * 1e9), type: 'tower', idx: slots.length }); s += 58 + rng() * 24; } }
    // 교차로 골목(양쪽 40m) 안쪽 건물: 모서리 건물 뒤로 두 채씩, 골목을 본다
    IX.forEach(function (x, q) { for (var dr = -1; dr <= 1; dr += 2) for (var a = -1; a <= 1; a += 2) { var l = 7 + 3.5 + 17.6, j = 0; while (l < 47) { var kn = ['kan', 'zak', 'kan', 'kan', 'zak'][(q * 3 + j + (a > 0 ? 1 : 0) + (dr > 0 ? 2 : 0)) % 5], w = kn === 'man' ? 11 : 6 + rng() * 2; slots.push({ s: x.s, w: w - .4, side: a, v0: 2.2, al: { d: dr, l: l + w / 2 }, d: 9.5, n: kn === 'kan' ? 1 + (j & 1) : 3 + Math.floor(rng() * 3), seed: Math.floor(rng() * 1e9), type: 'al', kind: kn, idx: q * 7 + j * 3 + (a > 0 ? 1 : 0) }); l += w; j++; } } });
    if (C.init2) C.init2(rng, gen, slots);
  };
  // 이웃 높이(옆벽이 어디부터 드러나는가). 모서리면 -1
  function nb(e, dir) { var ed = e.s + dir * e.w / 2, i, q; for (i = 0; i < IX.length; i++) if (e.type === 'bld' && Math.abs(Math.abs(IX[i].s - ed) - IX[i].crossWidth / 2 - 2.4) < 1.6 && (IX[i].s - ed) * dir > 0) return -1;
    for (i = 0; i < slots.length; i++) { q = slots[i]; if (q === e || q.side !== e.side || (q.type !== 'bld' && q.type !== 'shop')) continue; if (Math.abs(q.s - dir * q.w / 2 - ed) < 1.3) return Math.abs(q.v0 - e.v0) > 2 ? 0 : hOf(q); } return 0; }
  function draw(ctx, e) { if (!W || Q !== JRD.W.Q) C.bind(); var r = JRD.rng(e.seed), sd = e.side, v0, vF, vB, u0 = -e.w / 2, u1 = e.w / 2, k, x, n0, fo = C.frame(e.s);
    if (fo && fo !== O) { O.x = fo.x; O.z = fo.z; O.tx = fo.tx; O.tz = fo.tz; O.nx = fo.nx; O.nz = fo.nz; O.hw = fo.hw; }   // C.frame 이 바꿔치기돼 다른 객체를 돌려줘도 된다
    if (e.al) { x = e.al.d * e.al.l; O.x += O.nx * x; O.z += O.nz * x; O.tx = e.al.d * O.nx; O.tz = e.al.d * O.nz; O.nx = O.tz; O.nz = -O.tx; O.hw = 5; }
    v0 = O.hw + e.v0; vF = sd * v0; vB = sd * (v0 + e.d);
    var cs = [[u0, vF], [u1, vF], [u1, vB], [u0, vB]]; for (k = 0; k < 4; k++) if (!W.far(px(cs[k][0], cs[k][1]), pz(cs[k][0], cs[k][1]), 0, e.type === 'tower' ? 3 : e.type === 'shop' ? .9 : 1.9)) return; if (C.dry && !C.dry(cs, px, pz)) return;
    if (e.hm === undefined) { if (e.type === 'bld' || e.type === 'shop') { e.hm = nb(e, -1); e.hp = nb(e, 1); } else e.hm = e.hp = e.al ? 5 : 0; }
    var D = { B: ctx.c, r: r, sd: sd, u0: u0, u1: u1, vF: vF, vB: vB, lo: Q.density < .5, wall: 0xcccccc, sf: 0, fr: pick(r, SASH), V: vol(u0, u1, vF, vB, sd), idx: e.idx || 0, cm: e.hm < 0, cp: e.hp < 0 }, kd = e.kind;
    n0 = ctx.c.p.length; if (e.type === 'dan') danchi(D, e); else if (e.type === 'back' || e.type === 'tower' || e.type === 'el2' || e.type === 'far') farb(D, e);
    else if (kd === 'park') lot(D, e); else if (kd === 'kob') koban(D, e); else if (kd === 'gin') ginko(D, e); else if (kd === 'yub') yubin(D, e); else if (kd === 'man') man(D, e); else if (kd === 'off') off(D, e); else if (kd === 'hot') hot(D, e); else if (kd === 'kan') kan(D, e); else zak(D, e);
    if (C.cnt) { var ky = e.type + '/' + kd, cc = C.cnt[ky] || (C.cnt[ky] = [0, 0]); cc[0]++; cc[1] += (ctx.c.p.length - n0) / 9; }
    ctx.c.surf(0); ctx.n.surf(0); ctx.p.surf(0);
    if (kd !== 'park') { if (e.type === 'bld' || e.type === 'shop' || e.al) C.shBox(u0, u1, vF, vB, .5, .12, .7, .23); else if (e.type === 'el') C.shBox(u0, u1, vF, vB, 2.2, .4, .4, .07); else C.shBox(u0, u1, vF, vB, 3.5, .6, .6, .07); } }
  C.draw = draw;
  C.blocked = function (s) { return blockedBy(s, 2, 0) || blockedBy(s, 2, 1) || blockedBy(s, 2, -1); };
  C.slots = function () { return slots; };
})();
