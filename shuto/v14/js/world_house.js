// world_house.js — JRD.WH: 건물 템플릿(집·창고·구라·가게·비닐하우스·정자). 원점=바닥 중심, 정면=+Z. Builder를 돌려준다(B.tex / B.texg 에 TexBuilder를 달면 W.stamp가 같이 찍는다).
(function () {
  var W = JRD.W, PAL = JRD.PAL, D = JRD.DIM, H = D.house, NB = function () { return new JRD.Builder(); }, NT = function () { return new JRD.TexBuilder(); }, sh = JRD.shade, cl = JRD.clamp, nth = 0;
  var GL = 0x566870, GL2 = 0x6d7e84, LACE = 0xb4bab6, SHOJI = 0xe4dfcf, SASH = 0x9da1a2, BRZ = 0x4a4038, SOF = 0x5c4d3f, CONC = 0xb3b0a8, STONE = 0x918e86, PLAS = 0xe9e6dc, YAKI = 0x433931, WOODB = 0x5d4735, SF = JRD.SURF;
  var IBUSHI = 0x6d7277, IBU2 = 0x5a5f64, BROWNK = 0x6e4f42, BLUEK = 0x4a6078; // 기와: いぶし銀 · 오래된 회흑 · 적갈 유약 · 청회 유약
  function lo() { var q = W.Q || JRD.Q; return !!(q && q.density < .5); }
  // 벽면 좌표계: f=0 앞(+Z) 1 오른쪽(+X) 2 뒤 3 왼쪽. u=밖에서 봤을 때 오른쪽(+), o=벽에서 밖으로 띄운 거리. q=납작한 판(2삼각형), b=상자, p=튀어나온 판(앞+m: 1 옆 2 위 4 아래)
  function face(B, cx, cz, f, pd) { var c = [1, 0, -1, 0][f], s = [0, 1, 0, -1][f];
    function X(u, o) { return cx + u * c + (pd + o) * s; } function Z(u, o) { return cz - u * s + (pd + o) * c; }
    function V(col, a, y0, oa, b, y1, ob, c2, y2, oc, d, y3, od) { W.quad(B, col, X(a, oa), y0, Z(a, oa), X(b, ob), y1, Z(b, ob), X(c2, oc), y2, Z(c2, oc), X(d, od), y3, Z(d, od)); }
    var F = { B: B, X: X, Z: Z, V: V, q: function (col, u, y, w, h, o) { o = o || 0; var a = u - w / 2, b = u + w / 2, y0 = y - h / 2, y1 = y + h / 2; V(col, a, y0, o, b, y0, o, b, y1, o, a, y1, o); },
      p: function (col, u, y, w, h, t, m) { var a = u - w / 2, b = u + w / 2, y0 = y - h / 2, y1 = y + h / 2, k = sh(col, .9); m = m === undefined ? 3 : m; F.q(col, u, y, w, h, t);
        if (m & 1) { V(k, b, y0, t, b, y0, 0, b, y1, 0, b, y1, t); V(k, a, y0, 0, a, y0, t, a, y1, t, a, y1, 0); } if (m & 2) V(col, a, y1, t, b, y1, t, b, y1, 0, a, y1, 0); if (m & 4) V(sh(col, .7), a, y0, 0, b, y0, 0, b, y0, t, a, y0, t); },
      b: function (col, u, y, w, h, t, o) { o = o || 0; B.box(w, h, t, col, X(u, o + t / 2), y, Z(u, o + t / 2), f * Math.PI / 2); } }; return F; }
  function box4(B, cx, cz, w, d) { return [face(B, cx, cz, 0, d / 2), face(B, cx, cz, 1, w / 2), face(B, cx, cz, 2, d / 2), face(B, cx, cz, 3, w / 2)]; }
  function band(F, w, d, c, y0, y1, o, sf) { o = o || 0; var B = F[0].B; B.surf(sf || 0); for (var i = 0; i < 4; i++) F[i].q(c, 0, (y0 + y1) / 2, (i % 2 ? d : w) + 2 * o, y1 - y0, o); B.surf(0); }
  // 창: 새시 틀 + 유리 n짝(안쪽: 어두운 방 / 레이스 커튼 / 쇼지). o: {c 틀 색, k 'g'|'s'(쇼지)|'l'(커튼), sun 비늘 庇, dbl 戸袋 쪽(±1)}
  var wn = 0;
  function win(F, u, y, w, h, n, o) { var B = F.B, L = lo(), k, pw, c, sc; if (typeof o === 'number') o = { c: o }; o = o || {}; sc = o.c || SASH; if (L) { B.surf(SF.glass); F.q(GL2, u, y, w, h, .05); B.surf(0); return; }
    F.q(sc, u, y, w, h, .04); pw = (w - .1 - (n - 1) * .06) / n; wn++;
    B.surf(SF.glass); for (k = 0; k < n; k++) { c = o.k === 's' ? (k % 3 === 1 ? GL : SHOJI) : (wn * 7 + k * 5) % 4 < 2 ? LACE : k % 2 ? GL2 : GL; F.q(c, u - w / 2 + .05 + pw / 2 + k * (pw + .06), y, pw, h - .12, .08); } B.surf(0);
    if (o.sun) { var yy = y + h / 2 + .06, a = u - w / 2 - .12, b = u + w / 2 + .12, d = .42; F.V(o.sun, a, yy, d, b, yy, d, b, yy + .14, 0, a, yy + .14, 0); F.V(sh(o.sun, .8), a, yy - .06, d, b, yy - .06, d, b, yy, d, a, yy, d); F.V(SOF, a, yy + .02, 0, b, yy + .02, 0, b, yy - .06, d, a, yy - .06, d); }
    if (o.dbl) { B.surf(o.ds || 0); F.p(o.dc || 0xc9c6bc, u + o.dbl * (w / 2 + .36), y, .7, h + .1, .13, 3); B.surf(0); } }
  // 벽 한 층: P = {l, ls 아래벽 색·재질, u, us 윗벽, hk 아랫벽 높이, p 기둥 색(없으면 기둥 없음), n 기둥 칸 수(앞뒤)}
  function walls(F, w, d, y0, y1, P) { var i, k, L, B = F[0].B, yh = y0 + (P.hk || 0); if (P.hk) band(F, w, d, P.l, y0, yh, 0, P.ls); band(F, w, d, P.u, yh, y1, 0, P.us);
    if (lo() || !P.p) return P; for (i = 0; i < 4; i++) { L = (i % 2 ? d : w) / 2 - .07; F[i].q(P.p, -L, (y0 + y1) / 2, .14, y1 - y0, .025); F[i].q(P.p, L, (y0 + y1) / 2, .14, y1 - y0, .025);
      if (P.n && i % 2 === 0) for (k = 1; k < P.n; k++) F[i].q(P.p, -L + 2 * L * k / P.n, (yh + y1) / 2, .12, y1 - yh, .02); if (P.n && i % 2) F[i].q(P.p, 0, (yh + y1) / 2, .12, y1 - yh, .02); }
    if (P.hk) for (i = 0; i < 4; i += 2) F[i].q(P.p, 0, yh, w, .1, .03); return P; }
  // 지면 AO: 세운 면(벽·문·통)의 정점색을 땅 가까이일수록 어둡게(0 m 에서 약 0.8배, 2.4 m 위는 그대로). 삼각형 추가 없음
  function ao(B, k) { var p = B.p, n = B.n, c = B.c, i, y, f; k = k || .2;
    for (i = 0; i < p.length; i += 3) { if (Math.abs(n[i + 1]) > .6 || (y = p[i + 1]) >= 2.4) continue; f = 1 - k * Math.min(1, (2.4 - y) / 2.4); c[i] *= f; c[i + 1] *= f; c[i + 2] *= f; } return B; }
  // 기와지붕. 용마루는 X 방향. kind 'g' 맞배(切妻) 'h' 우진각(寄棟) 'i' 팔작(入母屋). ye=도리(벽 꼭대기) 높이, 처마 끝은 물매만큼 내려간다. 돌려주는 값=용마루 꼭대기 높이
  function roof(B, kind, cx, cz, w, d, ye, c, ov, pitch, o) { o = o || {};
    var T = o.t || .15, rs = o.rs || 1, a = w / 2 + ov, b = d / 2 + ov, yu = ye - pitch * ov, yt = yu + T, yr = yt + pitch * b, cf = sh(c, .8), c2 = c, c3 = c, cs = o.soffit || SOF, gw = o.gw || PLAS, gs = o.gs === undefined ? SF.mortar : o.gs, bf = o.bf || 0x4b4037, ms = o.m === undefined ? SF.kawara : o.m, low = lo(), rl, m, g, y1, sx, sz, tile = ms === SF.kawara;
    if (low) return liteRoof(B, kind, cx, cz, w, d, ye, c, ov, pitch, gw, gs, ms);
    function Q(col, p) { W.quad(B, col, cx + p[0], p[1], cz + p[2], cx + p[3], p[4], cz + p[5], cx + p[6], p[7], cz + p[8], cx + p[9], p[10], cz + p[11]); }
    function T3(col, p) { W.tri(B, col, cx + p[0], p[1], cz + p[2], cx + p[3], p[4], cz + p[5], cx + p[6], p[7], cz + p[8]); }
    function rib(x0, y0, z0, x1, y1, z1) { if (!low) W.prism(B, c3, cx + x0, y0 - .04, cz + z0, .15 * rs, .13 * rs, y1 - y0 + .1, 3, .5, x1 - x0, z1 - z0); }
    B.surf(tile ? ms : 0); Q(cf, [-a, yu, b, a, yu, b, a, yt, b, -a, yt, b]); Q(cf, [a, yu, -b, -a, yu, -b, -a, yt, -b, a, yt, -b]); B.surf(0); // 軒先 띠(기와 끝)
    if (!o.noGut) { var gc = o.gut || 0x4b4139, zg = b + .1, yg2 = yu + .02; Q(gc, [-a, yg2 - .06, zg, a, yg2 - .06, zg, a, yg2 + .05, zg, -a, yg2 + .05, zg]); Q(gc, [-a, yg2 - .06, b - .02, a, yg2 - .06, b - .02, a, yg2 - .06, zg, -a, yg2 - .06, zg]); } // 앞 물받이(軒樋)
    if (kind === 'g') { rl = a; B.surf(ms);
      Q(c, [-a, yt, b, a, yt, b, a, yr, 0, -a, yr, 0]); Q(c2, [a, yt, -b, -a, yt, -b, -a, yr, 0, a, yr, 0]); B.surf(0);
      Q(bf, [a, yu, b, a, yr - T, 0, a, yr, 0, a, yt, b]); Q(bf, [a, yr - T, 0, a, yu, -b, a, yt, -b, a, yr, 0]); Q(bf, [-a, yu, b, -a, yt, b, -a, yr, 0, -a, yr - T, 0]); Q(bf, [-a, yr - T, 0, -a, yr, 0, -a, yt, -b, -a, yu, -b]); // 破風
      B.surf(SF.board); Q(cs, [-a, yu, b, -a, yr - T, 0, a, yr - T, 0, a, yu, b]); Q(cs, [a, yu, -b, a, yr - T, 0, -a, yr - T, 0, -a, yu, -b]); B.surf(gs);
      T3(gw, [w / 2, ye, d / 2, w / 2, ye, -d / 2, w / 2, ye + pitch * d / 2, 0]); T3(gw, [-w / 2, ye, -d / 2, -w / 2, ye, d / 2, -w / 2, ye + pitch * d / 2, 0]); B.surf(0);
    } else { B.surf(tile ? ms : 0);
      Q(cf, [a, yu, b, a, yu, -b, a, yt, -b, a, yt, b]); Q(cf, [-a, yu, -b, -a, yu, b, -a, yt, b, -a, yt, -b]); B.surf(0);
      var wi = w / 2, di = d / 2, yi = Math.min(ye, yu + pitch * ov); B.surf(SF.board); // 처마 밑: 벽 쪽이 높은 네 면(서까래 줄 = board 무늬)
      Q(cs, [-wi, yi, di, wi, yi, di, a, yu, b, -a, yu, b]); Q(cs, [wi, yi, -di, -wi, yi, -di, -a, yu, -b, a, yu, -b]); Q(cs, [wi, yi, di, wi, yi, -di, a, yu, -b, a, yu, b]); Q(cs, [-wi, yi, -di, -wi, yi, di, -a, yu, b, -a, yu, -b]); B.surf(ms);
      if (kind === 'h') { rl = Math.max(.4, a - b);
        Q(c, [-a, yt, b, a, yt, b, rl, yr, 0, -rl, yr, 0]); Q(c2, [a, yt, -b, -a, yt, -b, -rl, yr, 0, rl, yr, 0]); T3(c3, [a, yt, b, a, yt, -b, rl, yr, 0]); T3(c3, [-a, yt, -b, -a, yt, b, -rl, yr, 0]); B.surf(0);
        for (sx = -1; sx <= 1; sx += 2) for (sz = -1; sz <= 1; sz += 2) rib(sx * a, yt, sz * b, sx * rl, yr, 0);
      } else { m = b * (o.k || .42); g = a - m; y1 = yt + pitch * m; rl = g; var e = b - m, x;
        T3(c, [-a, yt, b, a, yt, b, g, y1, e]); T3(c, [-a, yt, b, g, y1, e, g, yr, 0]); T3(c, [-a, yt, b, g, yr, 0, -g, yr, 0]); T3(c, [-a, yt, b, -g, yr, 0, -g, y1, e]);
        T3(c2, [a, yt, -b, -a, yt, -b, -g, y1, -e]); T3(c2, [a, yt, -b, -g, y1, -e, -g, yr, 0]); T3(c2, [a, yt, -b, -g, yr, 0, g, yr, 0]); T3(c2, [a, yt, -b, g, yr, 0, g, y1, -e]);
        Q(c3, [a, yt, b, a, yt, -b, g, y1, -e, g, y1, e]); Q(c3, [g, y1, e, g, y1, -e, g - .45, y1 + .2, .5 - e, g - .45, y1 + .2, e - .5]); Q(c3, [-a, yt, -b, -a, yt, b, -g, y1, e, -g, y1, -e]); Q(c3, [-g, y1, -e, -g, y1, e, .45 - g, y1 + .2, e - .5, .45 - g, y1 + .2, .5 - e]); B.surf(SF.mortar); var gi = g - .42; // 妻壁은 破風보다 0.42 안쪽(그늘) + 破風板 + 懸魚
        T3(gw, [gi, y1, e, gi, y1, -e, gi, yr - .04, 0]); T3(gw, [-gi, y1, -e, -gi, y1, e, -gi, yr - .04, 0]); B.surf(0); x = g;
        for (sx = -1; sx <= 1; sx += 2) { B.box(.03, .5, .3, bf, sx * (gi + .03) + cx, yr - .75, cz); B.box(.04, .12, 2 * (e - .55 / pitch) - .1, bf, sx * (gi + .02) + cx, y1 + .42, cz); // 懸魚·虹梁
          for (sz = -1; sz <= 1; sz += 2) { if (sx * sz > 0) Q(bf, [sx * x, y1 - .26, sz * e, sx * x, yr - .3, 0, sx * x, yr + .02, 0, sx * x, y1 + .04, sz * e]); else Q(bf, [sx * x, yr - .3, 0, sx * x, y1 - .26, sz * e, sx * x, y1 + .04, sz * e, sx * x, yr + .02, 0]); // 破風板
            if (sx * sz > 0) Q(cs, [sx * x, y1 - .26, sz * e, sx * gi, y1 - .26, sz * e, sx * gi, yr - .3, 0, sx * x, yr - .3, 0]); else Q(cs, [sx * gi, y1 - .26, sz * e, sx * x, y1 - .26, sz * e, sx * x, yr - .3, 0, sx * gi, yr - .3, 0]); } }
        for (sx = -1; sx <= 1; sx += 2) for (sz = -1; sz <= 1; sz += 2) rib(sx * a, yt, sz * b, sx * g, y1, sz * e);
      } }
    if (o.noRidge) { Q(sh(c, .9), [-rl, yr - .05, .12, rl, yr - .05, .12, rl, yr + .06, 0, -rl, yr + .06, 0]); Q(sh(c, .9), [rl, yr - .05, -.12, -rl, yr - .05, -.12, -rl, yr + .06, 0, rl, yr + .06, 0]); return yr + .06; }
    // 棟: 熨斗瓦 단(아래 넓고 위 좁음) + 둥근 冠瓦 + 양끝 鬼瓦
    var r0 = .2 * rs, r1 = .15 * rs, hN = .3 * rs, cN = sh(c, 1.08), rr = rl + .05; for (sz = -1; sz <= 1; sz += 2) { var A1 = sz > 0 ? -rr : rr; Q(cN, [A1, yr - .08, sz * r0, -A1, yr - .08, sz * r0, -A1, yr + hN, sz * r1, A1, yr + hN, sz * r1]); Q(sh(c, .72), [A1, yr + hN - .05, sz * (r1 + .05), -A1, yr + hN - .05, sz * (r1 + .05), -A1, yr + hN, sz * (r1 + .05), A1, yr + hN, sz * (r1 + .05)]); Q(cN, [A1, yr + hN, sz * (r1 + .05), -A1, yr + hN, sz * (r1 + .05), -A1, yr + hN + .1 * rs, 0, A1, yr + hN + .1 * rs, 0]); }
    if (!o.noOni) for (sx = -1; sx <= 1; sx += 2) { B.box(.13 * rs, .62 * rs, .5 * rs, cf, cx + sx * (rl + .1 * rs), yr + .2 * rs, cz); B.box(.15 * rs, .22 * rs, .2 * rs, cf, cx + sx * (rl + .1 * rs), yr + .58 * rs, cz); } // 鬼瓦
    return yr + hN; }
  function hip(B, w, d, ye, rh, c, ov, gable) { var p = rh / (d / 2 + ov); return roof(B, gable ? 'g' : 'h', 0, 0, w, d, ye + p * ov - .15, c, ov, p, { rs: cl(d / 6, .3, 1) }); } // 예전 호출 형식(ye=처마 끝, rh=지붕 높이) — world_items 가 쓴다
  function rotY(B) { var k, i, t; for (k = 0; k < 2; k++) { var a = k ? B.n : B.p; for (i = 0; i < a.length; i += 3) { t = a[i]; a[i] = -a[i + 2]; a[i + 2] = t; } } return B; } // +X 면이 +Z 를 보도록 90° 돌림
  function gas(B, x, z) { W.prism(B, 0x9ca2a6, x, 0, z, D.gasCyl.d / 2, D.gasCyl.d / 2, 1.1, 5, .3); W.cone(B, 0x858b8f, x, 1.1, z, D.gasCyl.d / 2, D.gasCyl.h - 1.1, 5, .3); }
  function antenna(B, x, y, z) { W.prism(B, 0x8a8d8f, x, y - .25, z, .028, .028, 1.75, 3); B.box(.03, .03, 1.0, 0x9a9d9f, x, y + 1.42, z); B.box(.6, .025, .025, 0x9a9d9f, x, y + 1.42, z - .38); }
  // 현관(玄関) 일본식: 앞으로 0.9 나온 칸 + 작은 기와 맞배지붕 + 격자 미닫이 2짝 + 디딤돌 + 우편함·문패. 정면(+Z) 벽 전용
  function genkan(B, F, u, y0, rc, P, mail) { var low = lo(), hw = 1.2, dp = .9, zf = F.Z(0, 0), zc = zf + dp / 2, g = face(B, u, zc, 0, dp / 2), yw = y0 + 2.35, ov = .5, k, i, wd = P.p || WOODB;
    B.surf(P.us); g.q(P.u, 0, (y0 + yw) / 2, 2 * hw, yw - y0); for (k = 1; k <= 3; k += 2) face(B, u, zc, k, hw).q(P.u, 0, (y0 + yw) / 2, dp, yw - y0); B.surf(0); g.q(CONC, 0, y0 / 2 - .3, 2 * hw, y0 + .6);
    if (low) { liteRoof(B, 'x', u, zc, 2 * hw, dp, yw, rc, ov, .55, P.u, P.us, SF.kawara); g.q(0x8a7a62, 0, y0 + 1.03, 1.75, 2.06, .06); return; }
    // 정면을 보는 작은 맞배지붕(용마루 = Z)
    var a = hw + ov, zb = zf - .9, z1 = zf + dp + .55, yu = yw - .55 * ov, yt = yu + .13, yr = yt + .55 * a, q = W.quad; B.surf(SF.kawara); q(B, rc, u + a, yt, z1, u + a, yt, zb, u, yr, zb, u, yr, z1); q(B, rc, u - a, yt, zb, u - a, yt, z1, u, yr, z1, u, yr, zb); B.surf(0);
    q(B, 0x4b4037, u - a, yu, z1, u, yr - .16, z1, u, yr, z1, u - a, yt, z1); q(B, 0x4b4037, u, yr - .16, z1, u + a, yu, z1, u + a, yt, z1, u, yr, z1); q(B, SOF, u - a, yu, zf, u, yr - .16, zf, u, yr - .16, z1, u - a, yu, z1); q(B, SOF, u + a, yu, z1, u, yr - .16, z1, u, yr - .16, zf, u + a, yu, zf);
    B.surf(SF.mortar); W.tri(B, PLAS, u - hw, yw, zf + dp, u + hw, yw, zf + dp, u, yw + .55 * hw, zf + dp); B.surf(0); B.box(.2, .26, z1 - zb, sh(rc, 1.08), u, yr + .06, (z1 + zb) / 2); B.box(.34, .42, .1, sh(rc, .8), u, yr + .12, z1);
    g.q(wd, 0, y0 + 1.1, 2.0, 2.2, .04); B.surf(SF.glass); g.q(0xc4bda8, -.46, y0 + 1.03, .84, 2.0, .08); g.q(0xb6af9b, .46, y0 + 1.03, .84, 2.0, .08); B.surf(0); for (k = -1; k <= 1; k += 2) { for (i = -1; i <= 1; i++) g.q(wd, k * .46 + i * .21, y0 + 1.03, .035, 2.0, .1); g.q(wd, k * .46, y0 + .62, .84, .05, .1); }
    B.box(2.2, .26, .6, CONC, u, .13, zf + dp + .3); g.p(mail, -1.02, y0 + 1.15, .3, .22, .14); g.q(0xe6dfcb, 1.1, y0 + 1.5, .16, .3, .05); }
  // 양식 현관: 나무색 문 + 옆 유리 + 콘크리트 처마 + 포치
  function door2(B, F, u, y0, c, hc, hy) { F.q(BRZ, u, y0 + 1.1, 1.5, 2.24, .04); B.surf(SF.board); F.q(c, u - .22, y0 + 1.08, .92, 2.12, .08); B.surf(SF.glass); F.q(LACE, u + .5, y0 + 1.08, .34, 2.05, .08); B.surf(0); if (lo()) return; F.q(0xd0d2d0, u + .14, y0 + 1.05, .05, .34, .1); F.p(hc, u, y0 + (hy || 2.5), 2.3, .14, 1.1, 7); B.surf(SF.tileBig); F.p(0xb9aea0, u, .16, 2.4, .32, 1.25); B.surf(0); }
  // 옆·뒤 벽: 창 + 실외기 + LP 가스통 + 계량기 + 급탕기 + 홈통
  function sides(B, F, w, d, y0, ye, o) { var L = lo(), R = F[1], K = F[2], Lf = F[3], yh = y0 + 1.45, A = D.aircon; o = o || {};
    win(R, -d * .2, y0 + 1.6, 1.2, .8, 2, { c: o.c }); win(Lf, d * .12, yh, 1.7, 1.1, 2, { c: o.c, sun: o.sun }); win(K, -w * .24, yh, 1.7, 1.1, 2, { c: o.c }); if (L) return;
    win(R, d * .27, y0 + 1.75, .6, .5, 1, { c: o.c }); win(K, w * .16, y0 + 1.6, 1.2, .8, 2, { c: o.c }); K.q(0x8b8f90, w * .5 - 1.0, y0 + .97, .78, 1.94, .04);
    Lf.b(0xdad8d0, -d * .26, .12 + A.h / 2, A.w, A.h, A.d, .12); Lf.q(0x4e5356, -d * .26 - .13, .12 + A.h / 2, .42, .42, .12 + A.d + .015); Lf.q(0xd8d4c8, -d * .26 + .3, y0 + 1.1, .08, 2.3, .06);
    gas(B, R.X(d * .02, .26), R.Z(d * .02, .26)); gas(B, R.X(d * .02 + .42, .26), R.Z(d * .02 + .42, .26)); R.q(0xc9c7be, d * .02 + 1.05, 1.55, .3, .42, .06); K.p(0xdcdad2, -w * .5 + .8, y0 + .85, .47, .62, .24);
    for (var u = -1; u <= 1; u += 2) W.prism(B, o.dp || 0x5d534a, u * (w / 2 - .1), 0, F[0].Z(0, .09), .04, .04, ye - .3, 3); }
  // 저화질 지붕: 물매면 + 처마 밑 한 장 + 납작한 용마루
  function liteRoof(B, kind, cx, cz, w, d, ye, c, ov, pitch, gw, gs, ms) { var x = kind === 'x', a = w / 2 + ov, b = d / 2 + ov, yu = ye - pitch * ov, q = W.quad, cr = sh(c, 1.08), yr, rl;
    if (x) { yr = yu + pitch * a; B.surf(ms); q(B, c, cx + a, yu, cz + b, cx + a, yu, cz - b, cx, yr, cz - b, cx, yr, cz + b); q(B, c, cx - a, yu, cz - b, cx - a, yu, cz + b, cx, yr, cz + b, cx, yr, cz - b); B.surf(0); W.tri(B, gw, cx - a, yu, cz + d / 2 + .02, cx + a, yu, cz + d / 2 + .02, cx, yr, cz + d / 2 + .02); return yr; }
    yr = yu + pitch * b; rl = kind === 'g' ? a : Math.max(.4, a - b * (kind === 'i' ? .75 : 1)); B.surf(ms); q(B, c, cx - a, yu, cz + b, cx + a, yu, cz + b, cx + rl, yr, cz, cx - rl, yr, cz); q(B, c, cx + a, yu, cz - b, cx - a, yu, cz - b, cx - rl, yr, cz, cx + rl, yr, cz);
    if (kind === 'g') { B.surf(gs); W.tri(B, gw, cx + w / 2, ye, cz + d / 2, cx + w / 2, ye, cz - d / 2, cx + w / 2, ye + pitch * d / 2, cz); W.tri(B, gw, cx - w / 2, ye, cz - d / 2, cx - w / 2, ye, cz + d / 2, cx - w / 2, ye + pitch * d / 2, cz); }
    else { W.tri(B, c, cx + a, yu, cz + b, cx + a, yu, cz - b, cx + rl, yr, cz); W.tri(B, c, cx - a, yu, cz - b, cx - a, yu, cz + b, cx - rl, yr, cz); }
    B.surf(0); q(B, SOF, cx - a, yu, cz - b, cx + a, yu, cz - b, cx + a, yu, cz + b, cx - a, yu, cz + b); if (ms !== SF.kawara) return yr;
    q(B, cr, cx - rl - .1, yr - .06, cz + .2, cx + rl + .1, yr - .06, cz + .2, cx + rl + .1, yr + .32, cz, cx - rl - .1, yr + .32, cz); q(B, cr, cx + rl + .1, yr - .06, cz - .2, cx - rl - .1, yr - .06, cz - .2, cx - rl - .1, yr + .32, cz, cx + rl + .1, yr + .32, cz); return yr + .32; }
  // 下屋(1층 앞 처마지붕): x xa~xb, 앞벽 z=zf, 2층 벽 z=z2. ye=1층 벽 꼭대기
  function geya(B, xa, xb, zf, z2, ye, rc, ov, pitch, P, ms) { var q = W.quad, b = zf + ov, yu = ye - pitch * ov, yt = yu + .14, yg = yt + pitch * (b - z2), cf = sh(rc, .8); ms = ms || SF.kawara; B.surf(ms); q(B, rc, xa, yt, b, xb, yt, b, xb, yg, z2, xa, yg, z2); if (ms !== SF.kawara) B.surf(0); q(B, cf, xa, yu, b, xb, yu, b, xb, yt, b, xa, yt, b); B.surf(0);
    q(B, SOF, xa, yu + .02, z2, xb, yu + .02, z2, xb, yu, b, xa, yu, b); if (lo()) return yg; q(B, 0x4b4037, xb, yu, b, xb, yg - .14, z2, xb, yg, z2, xb, yt, b); q(B, 0x4b4037, xa, yg - .14, z2, xa, yu, b, xa, yt, b, xa, yg, z2);
    q(B, 0x4b4139, xa, yu - .04, b + .1, xb, yu - .04, b + .1, xb, yu + .07, b + .1, xa, yu + .07, b + .1); q(B, sh(rc, 1.05), xa, yg - .06, z2 + .16, xb, yg - .06, z2 + .16, xb, yg + .16, z2 + .06, xa, yg + .16, z2 + .06);
    B.surf(P.us); W.tri(B, P.u, xb - .22, ye, zf, xb - .22, ye, z2, xb - .22, yg - .1, z2); W.tri(B, P.u, xa + .22, ye, z2, xa + .22, ye, zf, xa + .22, yg - .1, z2); B.surf(0); return yg; }
  // 툇마루(縁側) + 큰 미닫이 유리문 n칸(각 1.8) + 위 광창 띠 + 戸袋
  function engawa(B, F, xl, n, y0, o) { var ew = n * 1.8, xc = xl + ew / 2, i, L = lo(), zf = F.Z(0, 0); if (L) { B.surf(SF.glass); F.q(LACE, xc, y0 + 1.05, ew, 2.05, .05); B.surf(0); return xl + ew; }
    for (i = 0; i < n; i++) win(F, xl + .9 + i * 1.8, y0 + 1.0, 1.8, 1.96, 2, { c: o.c, k: o.k }); F.q(o.c || SASH, xc, y0 + 2.02, ew, .07, .1); F.q(o.tr || SHOJI, xc, y0 + 2.2, ew, .26, .05);
    B.surf(o.ds || SF.board); F.p(o.dc || WOODB, xl - .4, y0 + 1.03, .76, 2.1, .16); B.surf(0); B.surf(SF.board); F.p(0x8b7458, xc, y0 - .06, ew + .2, .1, .8, 7); B.surf(0); B.box(1.1, .22, .4, STONE, xc, .1, zf + 1.05); return xl + ew; }
  // 베란다: 앞으로 dp, 난간 1.0(판 색 c, 재질 s) + 빨래 장대·이불
  function veranda(B, F, u, yf, w, dp, c, s, fut) { var z = F.Z(0, 0), L = lo(); F.p(sh(c, .92), u, yf - .06, w, .16, dp, L ? 3 : 7); B.surf(s); F.q(c, u, yf + .5, w, 1.0, dp); B.surf(s); W.quad(B, c, u + w / 2, yf, z + dp, u + w / 2, yf, z, u + w / 2, yf + 1, z, u + w / 2, yf + 1, z + dp); W.quad(B, c, u - w / 2, yf, z, u - w / 2, yf, z + dp, u - w / 2, yf + 1, z + dp, u - w / 2, yf + 1, z); B.surf(0);
    if (L) return; W.quad(B, 0xc9cccc, u - w / 2, yf + 1.03, z + dp + .03, u + w / 2, yf + 1.03, z + dp + .03, u + w / 2, yf + 1.03, z + dp - .07, u - w / 2, yf + 1.03, z + dp - .07); F.q(0xc9cccc, u, yf + 1.0, w, .06, dp + .03);
    if (fut) { F.p(0xeeebe4, u - w * .2, yf + .74, 1.3, .62, .1 + dp, 2); F.p(0xb9cbd6, u + w * .24, yf + .8, .9, .5, .1 + dp, 2); } }
  var Y0 = .45, Y1 = 3.1, Y2 = 5.75, SHIN = { l: WOODB, ls: SF.board, hk: 1.0, u: PLAS, us: SF.mortar, p: 0x40352c, n: 4 };
  function fin(B, w, d, top) { B.foot = { w: w, d: d }; B.top = top; return ao(B, .14); }
  // A 和風 2층(入母屋): 1층 세 면 下屋 + 2층 팔작. v: {r 기와, u 벽}
  function hA(v) { var B = NB(), L = lo(), w = 9.8, d = 7.4, ov = .85, pi = .5, F = box4(B, 0, 0, w, d), f = F[0], zf = d / 2, P = { l: v.l || WOODB, ls: SF.board, hk: 1.0, u: v.u || PLAS, us: SF.mortar, p: 0x40352c, n: 4 }, r = 1.15, w2 = w - 2 * r, d2 = d - r, cz = -r / 2, F2 = box4(B, 0, cz, w2, d2), g = F2[0], z2 = cz + d2 / 2, q = W.quad, rc = v.r;
    band(F, w, d, CONC, -.6, Y0, 0, SF.concrete); walls(F, w, d, Y0, Y1, P); engawa(B, f, -w / 2 + 1.1, 3, Y0, { k: 's' }); genkan(B, f, w / 2 - 1.6, Y0, rc, P, 0xb5392f); sides(B, F, w, d, Y0, Y1, {});
    var a = w / 2 + ov, b = zf + ov, yu = Y1 - pi * ov, yt = yu + .14, yg = yt + pi * (ov + r), a2 = w2 / 2, zb = -zf, cf = sh(rc, .8), s; B.surf(SF.kawara); q(B, rc, -a, yt, b, a, yt, b, a2, yg, z2, -a2, yg, z2); q(B, rc, a, yt, b, a, yt, zb, a2, yg, zb, a2, yg, z2); q(B, rc, -a, yt, zb, -a, yt, b, -a2, yg, z2, -a2, yg, zb);
    if (!L) { q(B, cf, -a, yu, b, a, yu, b, a, yt, b, -a, yt, b); q(B, cf, a, yu, b, a, yu, zb, a, yt, zb, a, yt, b); q(B, cf, -a, yu, zb, -a, yu, b, -a, yt, b, -a, yt, zb); } B.surf(L ? 0 : SF.board); q(B, SOF, -w / 2, Y1, zf, w / 2, Y1, zf, a, yu, b, -a, yu, b); q(B, SOF, w / 2, Y1, zf, w / 2, Y1, zb, a, yu, zb, a, yu, b); q(B, SOF, -w / 2, Y1, zb, -w / 2, Y1, zf, -a, yu, b, -a, yu, zb); B.surf(0);
    if (!L) { q(B, 0x4b4139, -a, yu - .04, b + .1, a, yu - .04, b + .1, a, yu + .07, b + .1, -a, yu + .07, b + .1); W.tri(B, PLAS, a, yu, zb, a2, yu, zb, a2, yg, zb); W.tri(B, PLAS, -a2, yu, zb, -a, yu, zb, -a2, yg, zb); q(B, sh(rc, 1.08), -a2, yg - .06, z2 + .16, a2, yg - .06, z2 + .16, a2, yg + .18, z2 + .05, -a2, yg + .18, z2 + .05);
      for (s = -1; s <= 1; s += 2) W.prism(B, sh(rc, 1.05), s * a, yt - .04, b, .13, .12, yg - yt + .1, 3, .5, s * (a2 - a), z2 - b); }
    walls(F2, w2, d2, 3.2, Y2, { l: P.l, ls: SF.board, hk: 1.1, u: P.u, us: SF.mortar, p: P.p, n: 4 }); var yc = 4.85; win(g, -w2 * .23, yc, 1.7, 1.1, 2, { k: 's', dbl: -1, ds: SF.board, dc: WOODB }); win(g, w2 * .23, yc, 1.7, 1.1, 2, { dbl: 1, ds: SF.board, dc: WOODB });
    if (!L) for (s = -1; s <= 1; s += 2) { g.p(0x4a3d32, s * w2 * .23, yc - .62, 1.9, .06, .22, 7); g.q(0x4a3d32, s * w2 * .23, yc - .3, 1.9, .05, .2); }
    win(F2[1], .3, yc, 1.2, 1.0, 2); win(F2[3], -.3, yc, 1.2, 1.0, 2); win(F2[2], -w2 * .24, yc, 1.7, 1.1, 2); var top = roof(B, 'i', 0, cz, w2, d2, Y2, rc, ov, pi, { k: .42 }); if (!L) antenna(B, 1.5, top, cz); return fin(B, w, d, top); }
  // B 오래된 거리집: 焼杉 판벽 + 낮은 2층 흰 회벽 띠 + 格子 + 맞배 기와
  function hB(v) { var B = NB(), L = lo(), w = 9.4, d = 7.2, ov = .75, pi = .5, F = box4(B, 0, 0, w, d), f = F[0], zf = d / 2, z2 = zf - .8, ck = v.c || YAKI, P = { u: ck, us: SF.board, hk: 0, p: 0x2e2722 }, d2 = d - .8, cz = -.4, F2 = box4(B, 0, cz, w, d2), g = F2[0], y2 = 5.2, i, rc = v.r;
    band(F, w, d, STONE, -.6, Y0, 0, SF.concrete); walls(F, w, d, Y0, Y1, P); sides(B, F, w, d, Y0, Y1, { c: 0x5a4a3c, sun: 0x55504a });
    for (i = 0; i < 2; i++) { var u = -w / 2 + 1.7 + i * 2.7; if (L) { f.q(0x6b5642, u, Y0 + 1.2, 2.2, 1.7, .06); continue; } f.q(0x2b2520, u, Y0 + 1.25, 2.4, 1.8, .04); B.surf(SF.board); f.p(0x7a6048, u, Y0 + 1.25, 2.3, 1.7, .16, 3); B.surf(0); f.q(0x3a3029, u, Y0 + .78, 2.36, .07, .18); f.q(0x3a3029, u, Y0 + 1.72, 2.36, .07, .18); } // 格子
    genkanFlat(B, f, w / 2 - 2.0, Y0); if (!L) f.p(0xb5392f, w / 2 - .7, Y0 + 1.2, .3, .24, .14);
    geya(B, -w / 2 - .3, w / 2 + .3, zf, z2, Y1, rc, ov + .1, pi, P); walls(F2, w, d2, Y1, y2, { l: ck, ls: SF.board, hk: .95, u: PLAS, us: SF.mortar, p: 0x2e2722 }); B.surf(0);
    for (i = -1; i <= 1; i++) { win(g, i * 3, 4.62, 1.9, .8, 2, { c: 0x5a4a3c, k: 's' }); } win(F2[1], 0, 4.5, 1.2, .8, 2, { c: 0x5a4a3c }); win(F2[3], 0, 4.5, 1.2, .8, 2, { c: 0x5a4a3c }); win(F2[2], 2, 4.5, 1.7, .8, 2, { c: 0x5a4a3c });
    var top = roof(B, 'g', 0, cz, w, d2, y2, rc, ov, pi, {}); if (!L) antenna(B, -2, top, cz); return fin(B, w, d, top); }
  function genkanFlat(B, F, u, y0) { if (lo()) { F.q(0x9a8d76, u, y0 + 1.05, 1.8, 2.1, .06); return; } var i, k; F.q(0x2b2520, u, y0 + 1.15, 2.0, 2.3, .04); B.surf(SF.glass); for (k = -1; k <= 1; k += 2) F.q(k < 0 ? 0xc9c2ae : 0xbab39f, u + k * .46, y0 + 1.03, .86, 2.0, .07); B.surf(0); for (k = -1; k <= 1; k += 2) for (i = -1; i <= 1; i++) F.q(0x4d3e31, u + k * .46 + i * .2, y0 + 1.03, .045, 2.0, .09); B.box(1.9, .24, .6, STONE, u, .12, F.Z(0, 0) + .35); }
  // C 1970~80년대 2층: 모르타르 벽 + 유약 기와 寄棟/切妻 + 철제 베란다 + 알루미늄 戸袋
  function hC(v) { var B = NB(), L = lo(), w = 9.0, d = 7.2, ov = .65, pi = .45, F = box4(B, 0, 0, w, d), f = F[0], zf = d / 2, P = { l: sh(v.c, .82), ls: SF.mortar, hk: .75, u: v.c, us: SF.mortar }, z2 = zf - .9, d2 = d - .9, cz = -.45, F2 = box4(B, 0, cz, w, d2), g = F2[0], rc = v.r, ub = -1.7;
    band(F, w, d, CONC, -.6, Y0, 0, SF.concrete); walls(F, w, d, Y0, Y1, P); win(f, ub - 1.0, Y0 + 1.0, 1.75, 1.96, 2, { dbl: -1, ds: SF.shutter }); win(f, ub + 1.0, Y0 + 1.0, 1.75, 1.96, 2, {}); win(f, 1.0, Y0 + 1.5, .7, .9, 1, {}); door2(B, f, w / 2 - 1.7, Y0, 0x7a5a40, 0xcfcabd); sides(B, F, w, d, Y0, Y1, { dp: 0xb7b3a8 });
    geya(B, -w / 2 - .3, w / 2 + .3, zf, z2, Y1, rc, .6, pi, P); walls(F2, w, d2, Y1, Y2, { u: v.c, us: SF.mortar, hk: 0 });
    win(g, ub, 4.65, 2.5, 1.95, 2, { dbl: -1, ds: SF.shutter }); win(g, 2.7, 4.8, 1.7, 1.05, 2, { sun: 0x8c8f8c, dbl: 1, ds: SF.shutter }); veranda(B, g, ub, 3.72, 4.0, 1.15, v.b || 0xa9bcc0, SF.trutan, 1); if (!L) { g.b(0x9aa0a4, ub, 5.62, 4.1, .05, 1.2, 0); }
    win(F2[1], .3, 4.8, 1.2, 1.0, 2); win(F2[3], -.3, 4.8, 1.2, 1.0, 2); win(F2[2], -2, 4.8, 1.7, 1.0, 2); var top = roof(B, v.k || 'h', 0, cz, w, d2, Y2, rc, ov, pi, { gw: v.c, gut: 0xb7b3a8, bf: 0x77706a }); if (!L) antenna(B, 1.2, top, cz); return fin(B, w, d, top); }
  // D 1990년대 뉴타운: 2톤 사이딩 + 슬레이트 맞배 + 앞으로 나온 박공 칸 + 베란다
  function hD(v) { var B = NB(), L = lo(), w = 9.2, d = 6.6, ov = .5, pi = .55, F = box4(B, 0, 0, w, d), f = F[0], zf = d / 2, pw = 3.7, pd = 1.4, px = -w / 2 + pw / 2, q = W.quad, G = box4(B, px, zf + pd / 2, pw, pd), g = G[0], rc = v.r, wn2 = { c: v.sc || BRZ }, ye = Y2;
    band(F, w, d, CONC, -.6, Y0 - .05, 0, SF.concrete); walls(F, w, d, .4, ye, { l: v.c2, ls: SF.siding, hk: 2.75, u: v.c, us: SF.siding }); B.surf(SF.siding); g.q(v.c2, 0, 1.75, pw, 2.7 + .8); G[1].q(v.c2, 0, 1.75, pd, 3.5); G[3].q(v.c2, 0, 1.75, pd, 3.5); g.q(v.c, 0, (3.15 + ye) / 2, pw, ye - 3.15, .003); G[1].q(v.c, 0, (3.15 + ye) / 2, pd, ye - 3.15, .003); G[3].q(v.c, 0, (3.15 + ye) / 2, pd, ye - 3.15, .003); B.surf(0);
    if (!L) { band(F, w, d, 0xefece2, 3.08, 3.24, .03); g.p(0xefece2, 0, 3.16, pw + .06, .16, .035, 3); }
    win(g, 0, 1.55, 2.3, 1.9, 2, wn2); win(g, 0, 4.55, 1.7, 1.1, 2, wn2); door2(B, f, .7, .4, v.dr || 0x6e4a32, 0xe8e5dc); win(f, 3.2, 1.65, 1.2, 1.0, 2, wn2); veranda(B, f, w / 2 - 2.45, 3.3, 4.6, 1.15, v.c, SF.siding, 0); win(f, w / 2 - 2.6, 4.45, 2.4, 1.9, 2, wn2);
    if (!L) { B.box(.14, 2.85, .14, 0xe8e5dc, w / 2 - .25, 1.75, zf + 1.05); B.box(.14, 2.85, .14, 0xe8e5dc, -.35, 1.75, zf + 1.05); }
    sides(B, F, w, d, .4, Y1, { c: wn2.c, dp: 0xe2dfd6 }); win(F[1], 0, 4.6, 1.2, 1.0, 2, wn2); win(F[3], -.6, 4.6, 1.2, 1.0, 2, wn2); win(F[2], -2, 4.6, 1.7, 1.0, 2, wn2); win(F[2], 2, 4.6, 1.2, .8, 2, wn2);
    var ro = { m: SF.slate, gw: v.c, gs: SF.siding, bf: 0xe9e6dc, soffit: 0xc9c5ba, noRidge: 1, noOni: 1, t: .12, gut: 0xdedad0 }, top = roof(B, 'g', 0, 0, w, d, ye, rc, ov, pi, ro);
    // 앞 박공 지붕(용마루 = Z): 본채 물매 속으로 들어간다
    var a = pw / 2 + ov, z1 = zf + pd + ov, yu = ye - pi * ov, yr = yu + .12 + pi * a, yt = yu + .12, zb = -.2; B.surf(SF.slate); q(B, rc, px + a, yt, z1, px + a, yt, zb, px, yr, zb, px, yr, z1); q(B, rc, px - a, yt, zb, px - a, yt, z1, px, yr, z1, px, yr, zb); B.surf(SF.siding); W.tri(B, v.c, px - pw / 2, ye, zf + pd, px + pw / 2, ye, zf + pd, px, ye + pi * pw / 2, zf + pd); B.surf(0);
    if (!L) { q(B, 0xe9e6dc, px - a, yu - .06, z1, px, yr - .22, z1, px, yr, z1, px - a, yt, z1); q(B, 0xe9e6dc, px, yr - .22, z1, px + a, yu - .06, z1, px + a, yt, z1, px, yr, z1); q(B, 0xc9c5ba, px - a, yu, zf, px, yr - .14, zf, px, yr - .14, z1, px - a, yu, z1); q(B, 0xc9c5ba, px + a, yu, z1, px, yr - .14, z1, px, yr - .14, zf, px + a, yu, zf); g.p(0xefece2, 0, ye + .32, .5, .5, .03); antenna(B, 2.4, top, 0); }
    return fin(B, w, d + pd, top); }
  // E 2010년대: 흰·먹색 사이딩 + 얇은 금속 외쪽지붕(片流れ) + 가로로 긴 작은 창 + 나무색 현관
  function hE(v) { var B = NB(), L = lo(), w = 8.8, d = 6.6, F = box4(B, 0, 0, w, d), f = F[0], zf = d / 2, dk = v.k || 0x3c3f42, pw = 3.2, px = w / 2 - pw / 2 - .7, pd = 1.0, G = box4(B, px, zf + pd / 2, pw, pd), g = G[0], ya = 6.9, yb = 5.7, q = W.quad, c = v.c, wk = { c: 0x2c2e30 };
    band(F, w, d, CONC, -.6, .4, 0, SF.concrete); B.surf(SF.mortar); var y = .4; q(B, c, -w / 2, y, zf, w / 2, y, zf, w / 2, ya, zf, -w / 2, ya, zf); q(B, c, w / 2, y, -zf, -w / 2, y, -zf, -w / 2, yb, -zf, w / 2, yb, -zf); q(B, c, w / 2, y, zf, w / 2, y, -zf, w / 2, yb, -zf, w / 2, ya, zf); q(B, c, -w / 2, y, -zf, -w / 2, y, zf, -w / 2, ya, zf, -w / 2, yb, -zf);
    B.surf(SF.trutan); g.q(dk, 0, 3.05, pw, 6.1); G[1].q(dk, 0, 3.05, pd, 6.1); G[3].q(dk, 0, 3.05, pd, 6.1); B.surf(0); W.quad(B, dk, px - pw / 2, 6.1, zf + pd, px + pw / 2, 6.1, zf + pd, px + pw / 2, 6.1, zf, px - pw / 2, 6.1, zf);
    g.q(0x2a2c2e, -.55, 1.5, 1.75, 2.3, .03); B.surf(SF.board); g.q(0xa06f45, -.55, 1.45, 1.55, 2.15, .06); B.surf(SF.glass); g.q(LACE, 1.05, 1.6, .32, 1.7, .05); B.surf(0); if (!L) { g.p(0x2a2c2e, -.4, 2.78, 2.3, .1, .9, 7); g.q(0xd0d2d0, -.0, 1.4, .05, .6, .1); B.surf(SF.tileBig); g.p(0xa8a59c, -.4, .16, 2.2, .32, 1.2); B.surf(0); }
    win(g, .4, 4.7, 1.6, .5, 2, wk); win(f, -2.6, 1.45, 2.6, 2.0, 2, wk); win(f, -3.2, 4.5, .7, 1.2, 1, wk); win(f, -1.6, 4.9, 1.6, .5, 2, wk); 
    win(F[1], 0, 4.6, 1.2, .5, 2, wk); win(F[3], .4, 4.6, .7, 1.1, 1, wk); win(F[2], -2, 4.4, 1.7, .9, 2, wk); sides(B, F, w, d, .4, 6.6, { c: 0x2c2e30, dp: 0xd8d5cc });
    var o = .45, s = (ya - yb) / d, z1 = zf + o, z0 = -zf - o, y1 = ya + s * o, y0 = yb - s * o, a = w / 2 + .3, rc = 0x44484b; B.surf(SF.metal); q(B, rc, -a, y1 + .16, z1, a, y1 + .16, z1, a, y0 + .16, z0, -a, y0 + .16, z0); B.surf(0); q(B, 0x2f3234, -a, y1 - .04, z1, a, y1 - .04, z1, a, y1 + .16, z1, -a, y1 + .16, z1); q(B, 0x2f3234, a, y1 - .04, z1, a, y0 - .04, z0, a, y0 + .16, z0, a, y1 + .16, z1); q(B, 0x2f3234, -a, y0 - .04, z0, -a, y1 - .04, z1, -a, y1 + .16, z1, -a, y0 + .16, z0); q(B, 0x2f3234, a, y0 - .04, z0, -a, y0 - .04, z0, -a, y0 + .16, z0, a, y0 + .16, z0); q(B, 0xb9b5ab, -a, y0 - .04, z0, a, y0 - .04, z0, a, y1 - .04, z1, -a, y1 - .04, z1);
    return fin(B, w, d + pd, ya + .3); }
  // F 농가 안채(平屋 入母屋): 13×8.2, 크고 무거운 지붕 + 煙出し + 긴 툇마루
  function hF(v) { var B = NB(), L = lo(), w = 13, d = 8.2, ov = 1.05, F = box4(B, 0, 0, w, d), f = F[0], P = { l: WOODB, ls: SF.board, hk: .95, u: PLAS, us: SF.mortar, p: 0x3a3028, n: 6 }, ye = 3.25, rc = v.r, top;
    band(F, w, d, STONE, -.6, Y0, 0, SF.concrete); walls(F, w, d, Y0, ye, P); engawa(B, f, -w / 2 + 1.2, 4, Y0, { k: 's', c: 0x8d8478 }); genkan(B, f, w / 2 - 2.3, Y0, rc, P, 0x8a8e90); sides(B, F, w, d, Y0, ye, { sun: 0x55504a });
    top = roof(B, 'i', 0, 0, w, d, ye, rc, ov, .68, { k: .47 }); if (!L) { B.surf(SF.board); B.box(2.2, .7, .9, 0x4a3d32, 0, top + .1, 0); B.surf(0); roof(B, 'g', 0, 0, 2.2, .9, top + .45, rc, .35, .55, { rs: .5, noGut: 1 }); antenna(B, 4, top, 0); } return fin(B, w, d, top); }
  // G 平屋 + 골함석 덧집: 아래 판자·위 회벽, 寄棟 기와, 오른쪽에 녹슨 함석 창고 칸
  function hG(v) { var B = NB(), L = lo(), w = 8.2, d = 6.8, cx = -1.3, F = box4(B, cx, 0, w, d), f = F[0], P = { l: YAKI, ls: SF.board, hk: 1.0, u: v.u || 0xd9cdb2, us: SF.mortar, p: 0x40352c, n: 3 }, rc = v.r, E = box4(B, cx + w / 2 + 1.3, -.6, 2.6, 4.4), e, i, q = W.quad, x0 = cx + w / 2, x1 = x0 + 2.6, top;
    band(F, w, d, CONC, -.6, Y0, 0, SF.concrete); walls(F, w, d, Y0, Y1, P); engawa(B, f, -w / 2 + 1.0, 2, Y0, { k: 's' }); if (!L) { genkanFlat(B, f, w / 2 - 1.5, Y0); f.p(0x7b8085, w / 2 - 1.5, Y0 + 2.5, 2.4, .08, 1.0, 7); } else f.q(0x9a8d76, w / 2 - 1.5, Y0 + 1.05, 1.8, 2.1, .06);
    win(F[3], 0, 1.9, 1.7, 1.1, 2, { sun: 0x7b6a5c }); win(F[2], 0, 1.9, 1.7, 1.1, 2, {}); if (!L) { gas(B, x0 - 1, -d / 2 - .3); gas(B, x0 - 1.45, -d / 2 - .3); f.b(0xdad8d0, -w / 2 + .45, .4, .78, .55, .29, .12); }
    B.surf(SF.trutan); band(E, 2.6, 4.4, v.t || 0x8a6a55, -.5, 2.35, 0, SF.trutan); B.surf(SF.trutan); q(B, 0x79583f, x0 - .1, 2.95, 1.9, x1 + .3, 2.3, 1.9, x1 + .3, 2.3, -3.1, x0 - .1, 2.95, -3.1); B.surf(0); q(B, 0x4c3a2e, x0, 2.3, 1.6, x1, 2.3, 1.6, x1, 2.4, 1.6, x0, 2.85, 1.6); E[0].q(0x2b2826, .1, 1.05, 1.6, 2.1, .03);
    top = roof(B, 'h', cx, 0, w, d, Y1, rc, .75, .48, {}); if (!L) antenna(B, cx - 1, top, 0); B.shadow = undefined; return fin(B, w + 2.6, d, top); }
  // H 1960년대 平屋(文化住宅): 모르타르 + 빨간 기와가락 함석 맞배
  function hH(v) { var B = NB(), L = lo(), w = 8.4, d = 6.2, F = box4(B, 0, 0, w, d), f = F[0], top;
    band(F, w, d, CONC, -.6, Y0, 0, SF.concrete); walls(F, w, d, Y0, 3.0, { l: YAKI, ls: SF.board, hk: .9, u: v.c, us: SF.mortar }); win(f, -2.6, Y0 + 1.0, 1.8, 1.96, 2, { dbl: -1, ds: SF.board, dc: 0x6d5b4a }); win(f, -.5, Y0 + 1.0, 1.8, 1.96, 2, {}); door2(B, f, 2.4, Y0, 0x8a6b4c, 0x9b9a92, 2.3); sides(B, F, w, d, Y0, 3.0, { sun: 0x7b6a5c, dp: 0xb7b3a8 });
    top = roof(B, 'g', 0, 0, w, d, 3.0, v.r, .6, .4, { m: SF.metal, gw: v.c, bf: 0x6b5a4a, noRidge: 1, noOni: 1, t: .09, gut: 0xb7b3a8 }); if (!L) antenna(B, 1, top, 0); return fin(B, w, d, top); }
  // 종류 번호(TP.houses): 0 和風 · 1 焼杉 · 2 80년대 청기와 · 3 농가 · 4 뉴타운 · 5 현대 · 6 平屋+함석 · 7 文化住宅 · 8 和風(황토벽·적갈) · 9 80년대(회기와 맞배) · 10 현대(베이지) · 11 뉴타운(회색)
  function house(i) { switch (i) { case 0: return hA({ r: IBUSHI }); case 1: return hB({ r: IBU2 }); case 2: return hC({ c: 0xddd5c0, r: BLUEK }); case 3: return hF({ r: IBU2 }); case 4: return hD({ c: 0xe6e0d0, c2: 0xa88a6c, r: 0x5a5350 });
      case 5: return hE({ c: 0xe9e8e2 }); case 6: return hG({ r: IBUSHI }); case 7: return hH({ c: 0xd5ccb6, r: 0x8a4a3c }); case 8: return hA({ r: BROWNK, u: 0xd8c39a, l: 0x4a3b30 }); case 9: return hC({ c: 0xe4e0d6, r: IBUSHI, k: 'g', b: 0xc9b99a }); case 10: return hE({ c: 0xd6cbb6, k: 0x5a4a3e }); default: return hD({ c: 0xe4e4de, c2: 0x8e9496, r: 0x4a4e52, sc: 0xc9cccc, dr: 0x3f4a50 }); } }
  var HTYPE = ['wa', 'wa', 'old', 'farm', 'new', 'new', 'old', 'old', 'wa', 'old', 'new', 'new'];
  // 카포트: 알루미늄 기둥 4 + 옅은 회청 폴리카보네이트 곡면 지붕 2.8×5.0. 정면 +Z
  function carport() { var B = NB(), i, j, c = 0x9fb0b6, P = [[-1.45, 2.2], [-.7, 2.42], [.7, 2.42], [1.45, 2.2]]; for (i = -1; i <= 1; i += 2) for (j = -1; j <= 1; j += 2) if (!lo() || j > 0) B.box(.09, 2.25, .09, 0xb9bcbd, i * 1.35, 1.12, j * 2.2); for (i = 0; i < 3; i++) { var a = P[i], b = P[i + 1]; W.quad(B, c, a[0], a[1], 2.5, b[0], b[1], 2.5, b[0], b[1], -2.5, a[0], a[1], -2.5); W.quad(B, sh(c, .8), a[0], a[1] - .03, -2.5, b[0], b[1] - .03, -2.5, b[0], b[1] - .03, 2.5, a[0], a[1] - .03, 2.5); W.quad(B, 0xd0d3d3, a[0], a[1] - .1, 2.52, b[0], b[1] - .1, 2.52, b[0], b[1] + .02, 2.52, a[0], a[1] + .02, 2.52); } B.shadow = { w: 2.9, d: 5, h: 2.4, rect: 1 }; return B; }
  // 창고(納屋): 골함석(녹·청회) 또는 焼杉 판벽 + 함석 맞배지붕 + 반쯤 열린 큰 미닫이문. k 0 녹슨 함석 · 1 판벽 · 2 청회 함석
  function shed(k) { var B = NB(), w = 5.4, d = 3.8, ye = 2.6, F = box4(B, 0, 0, w, d), f0 = F[0], c = [0x927262, YAKI, 0x8b979b][k], ws = k === 1 ? SF.board : SF.trutan, rc = [0x7a5a48, 0x6d7277, 0x5d686e][k];
    band(F, w, d, CONC, -.5, .12, 0); band(F, w, d, c, .12, ye, 0, ws); roof(B, 'g', 0, 0, w, d, ye, rc, .4, .36, k === 1 ? { rs: .6, gw: c, gs: ws, noGut: 1 } : { t: .06, noRidge: 1, noOni: 1, noGut: 1, gw: c, gs: ws, m: SF.trutan });
    f0.q(0x232326, -.2, 1.25, 1.3, 2.2, .03); B.surf(ws); f0.q(sh(c, .85), -1.5, 1.25, 1.9, 2.24, .07); B.surf(0); f0.q(0x55504a, -.6, 2.4, 3.8, .08, .09); win(f0, 1.75, 1.6, .9, .7, 2); if (!lo()) { win(F[3], 0, 1.6, .9, .7, 2);
      B.box(.6, .34, .42, 0xb39a3e, 2.1, .17, d / 2 + .35); B.box(.6, .34, .42, 0x4f7fa6, 2.1, .51, d / 2 + .35); F[1].b(0x6f7f95, .3, .45, 1.6, .9, .7, .02); B.box(.05, 1.9, .3, 0x7a6248, -2.5, .95, d / 2 + .2, 0, -.15); }
    B.foot = { w: w, d: d }; return ao(B, .14); }
  // 비닐하우스: 폭 5.5 × 높이 3.2 × 길이 30, 반원 단면(길이 방향 = Z)
  function green() { var B = NB(), V = D.vinylHouse, L = V.l, rx = V.w / 2, ry = V.h, k, n = lo() ? 5 : 8, c = 0xdfe6e2, ce = 0xcfd8d3, j;
    for (k = 0; k < n; k++) { var a0 = k / n * Math.PI, a1 = (k + 1) / n * Math.PI, x0 = Math.cos(a0) * rx, y0 = Math.sin(a0) * ry, x1 = Math.cos(a1) * rx, y1 = Math.sin(a1) * ry;
      W.quad(B, k === 0 || k === n - 1 ? 0xb9c4bd : c, x0, y0, L / 2, x0, y0, -L / 2, x1, y1, -L / 2, x1, y1, L / 2); W.tri(B, ce, 0, 0, L / 2, x0, y0, L / 2, x1, y1, L / 2); W.tri(B, ce, 0, 0, -L / 2, x1, y1, -L / 2, x0, y0, -L / 2);
      if (!lo()) for (j = -2; j <= 2; j++) { var z = j * L / 5, e = 1.012; W.quad(B, 0xb3bbb7, x0 * e, y0 * e, z + .06, x0 * e, y0 * e, z - .06, x1 * e, y1 * e, z - .06, x1 * e, y1 * e, z + .06); } } // 파이프 골조(성긴 5줄)
    for (k = -1; k <= 1; k += 2) { var f = face(B, 0, 0, k < 0 ? 2 : 0, L / 2); f.q(0x8f9c94, 0, 1.0, 1.7, 2.0, .04); f.q(0x59635e, .3, 1.0, 1.0, 1.9, .07); }
    B.foot = { w: V.w, d: L }; return B; }
  // 강변 정자(東屋)
  function hut() { var B = NB(), wd = 0x7a5f45, sx, sz; B.box(3.4, .12, 3.4, CONC, 0, .04, 0);
    for (sx = -1; sx <= 1; sx += 2) { for (sz = -1; sz <= 1; sz += 2) B.box(.14, 2.3, .14, wd, sx * 1.4, 1.15, sz * 1.4); B.box(.4, .06, 2.2, sh(wd, 1.15), sx * 1.05, D.bench.h, 0); B.box(.3, D.bench.h - .1, 1.6, sh(wd, .8), sx * 1.05, D.bench.h / 2 - .02, 0); }
    roof(B, 'h', 0, 0, 3.3, 3.0, 2.42, 0x5f676c, .55, .5, { t: .1, rs: .5, noOni: 1, noGut: 1, m: SF.metal, soffit: sh(wd, .85) }); B.foot = { w: 3.0, d: 3.0 }; return B; }
  // 시골 잡화점(酒・たばこ): 2층 목조, 1층 전면 유리 미닫이 + 기와 下屋 위 지붕 간판 + 깃발 + 벤치
  function shop() { var B = NB(), t = B.tex = NT(), low = lo(), w = 9.0, d = 6.5, y0 = .15, ye = 3.2, pitch = H.pitch, ov = H.overhang, r = 1.1, rc = IBUSHI, i;
    var F = box4(B, 0, 0, w, d), f0 = F[0], zf = d / 2, d2 = d - r, cz2 = -r / 2, F2 = box4(B, 0, cz2, w, d2), zf2 = cz2 + d2 / 2, b = zf + ov, yt = ye - pitch * ov + .14, yc = 4.75, P = { l: YAKI, ls: SF.board, hk: 1.0, u: 0xd9d0bc, us: SF.mortar, p: 0x40352c };
    band(F, w, d, CONC, -.6, y0, 0); walls(F, w, d, y0, ye, P); walls(F2, w, d2, ye, H.eave2, { l: YAKI, ls: SF.board, hk: .95, u: 0xd9d0bc, us: SF.mortar, p: 0x40352c, n: 4 });
    f0.q(SASH, -.9, y0 + 1.2, 6.5, 2.4, .04); B.surf(SF.glass); for (i = 0; i < 4; i++) f0.q([GL, 0x8a8676, GL2, 0x9a917c][i], -.9 + (i - 1.5) * 1.58, y0 + 1.14, 1.5, 2.1, .08); B.surf(0); f0.q(SHOJI, -.9, y0 + 2.42, 6.3, .3, .1); // 유리 미닫이 4짝 + 欄間
    win(f0, 3.35, y0 + 1.45, 1.2, .8, 2); f0.b(0x40352c, 3.35, y0 + .98, 1.3, .07, .3, 0); t.quad('h_tabako', 1.1, .355, 3.35, y0 + 2.2, zf + .06, 0); // 담배 창구
    geya(B, -w / 2 - .25, w / 2 + .25, zf, zf2, ye, rc, ov, pitch, P); if (!low) { B.surf(SF.shutter); f0.q(0xc8553c, -.9, 2.52, 6.7, .42, 1.15); B.surf(0); f0.V(0xc8553c, -4.25, 2.72, 1.15, 2.45, 2.72, 1.15, 2.45, 3.0, .3, -4.25, 3.0, .3); } // 빨간 천 차양
    var zs = zf + .15, ys = yt + pitch * (b - zs) + .5; B.box(4.2, 1.1, .1, 0x4a3d33, 0, ys, zs); t.quad('h_sake', 4.0, 1.0, 0, ys, zs + .075, 0); // 지붕 간판
    win(F2[0], -w * .3, yc + .25, 1.7, H.winH, 2, { k: 's' }); win(F2[0], w * .3, yc + .25, 1.7, H.winH, 2, { dbl: 1 }); win(F2[1], 0, yc, 1.2, H.winH, 2); win(F2[3], 0, yc, 1.2, H.winH, 2); win(F2[2], -w * .22, yc, 1.7, H.winH, 2);
    sides(B, F, w, d, y0, ye, {}); roof(B, 'h', 0, cz2, w, d2, H.eave2, rc, ov, pitch, {});
    B.box(1.5, .06, .4, 0x8a6a48, 1.9, D.bench.h, zf + .75); B.box(.08, D.bench.h, .34, 0x5d4a38, 1.3, D.bench.h / 2, zf + .75); B.box(.08, D.bench.h, .34, 0x5d4a38, 2.5, D.bench.h / 2, zf + .75); // 벤치
    if (!low) { B.box(.45, .3, .34, 0xb89a2e, 3.6, .15, zf + .5); B.box(.45, .3, .34, 0xa13a30, 3.6, .45, zf + .5); antenna(B, 2, 7.85, cz2); }
    for (i = -1; i <= 1; i += 2) { var fx = i < 0 ? -4.9 : 4.7, fz = zf + 1.9; W.prism(B, 0xd8d8d4, fx, 0, fz, .022, .022, 2.75, 3); B.box(.32, .14, .32, CONC, fx, .07, fz); B.box(.52, .025, .025, 0xd8d8d4, fx + .24, 2.68, fz); t.quad2(i < 0 ? 'n_open' : 'n_sale', .45, 1.8, fx + .26, 1.76, fz, 0); } // のぼり
    B.foot = { w: w, d: d }; return ao(B, .14); }
  // 구라(蔵): 4.2×6.0, 흰 회벽 + 아래 나마코 벽(검은 평기와 + 흰 줄눈 = tileBig) + 두꺼운 지붕. 문은 박공 쪽(정면 +Z). 용마루를 X 로 지은 뒤 90° 돌린다
  function kura() { var B = NB(), K = D.kura, w = K.d, d = K.w, F = box4(B, 0, 0, w, d), R = F[1], wh = 0xf0ede4, dk = 0x4a4d52, bl = 0x2a2622, i, k, L = lo();
    band(F, w, d, STONE, -.5, .35, .05, SF.block); band(F, w, d, dk, .35, 1.6, 0); band(F, w, d, wh, 1.6, K.eave, 0, SF.mortar); band(F, w, d, wh, 1.58, 1.74, .05); band(F, w, d, wh, K.eave - .42, K.eave, .1);
    if (!L) for (i = 0; i < 4; i++) { var W2 = i % 2 ? d : w, n = Math.round(W2 / .62), s = W2 / n; for (k = 0; k < n; k++) { var u = -W2 / 2 + (k + .5) * s, G = F[i], y = .975, a = s / 2, b = .62, t = .05; G.V(wh, u - a, y - t, .015, u, y - b - t, .015, u, y - b + t, .015, u - a, y + t, .015); G.V(wh, u, y - b - t, .015, u + a, y - t, .015, u + a, y + t, .015, u, y - b + t, .015); G.V(wh, u - a, y - t, .015, u, y + b - t, .015, u, y + b + t, .015, u - a, y + t, .015); G.V(wh, u, y + b - t, .015, u + a, y - t, .015, u + a, y + t, .015, u, y + b + t, .015); } } // なまこ壁: 흰 마름모 줄눈
    roof(B, 'g', 0, 0, w, d, K.eave, IBUSHI, .5, .6, { t: .24, gw: wh, soffit: wh, bf: wh, noGut: 1 });
    R.b(wh, 0, 1.5, 1.8, 2.5, .14, 0); R.q(bl, 0, 1.42, 1.2, 2.1, .16); R.b(STONE, 0, .14, 1.6, .28, .5, 0); B.surf(SF.kawara); B.box(.95, .1, 2.3, IBUSHI, w / 2 + .42, 2.98, 0, 0, 0, -.32); B.surf(0);
    R.b(wh, 0, 3.85, .95, .95, .12, 0); R.q(bl, 0, 3.85, .5, .55, .14); if (!L) for (i = 0; i < 4; i += 2) { F[i].b(wh, w * .2, 3.5, .8, .8, .1, 0); F[i].q(bl, w * .2, 3.5, .42, .46, .12); }
    ao(B, .14); rotY(B); B.foot = { w: K.w, d: K.d }; return B; }
  JRD.WH = { hip: hip, house: house, HTYPE: HTYPE, carport: carport, shed: shed, green: green, hut: hut, shop: shop, kura: kura };
})();
