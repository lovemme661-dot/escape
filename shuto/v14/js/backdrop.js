// backdrop.js — JRD.BACK: 먼 배경 그림. 로딩 때 한 번 계산해 텍스처 2장(산·시가지 띠, 구름)으로 만든다. 달릴 때는 드로콜 2개뿐.
// 띠(band): 카메라 둘레 360° 를 칸마다 가까운 곳 → 먼 곳으로 훑어 지형(능선 잡음)을 투영한다. 비탈 방향 × 해 방향으로 밝기를 주고 멀수록 하늘빛에 묻는다.
//   아래쪽은 안개색과 같게 해서, 안개에 묻힌 가까운 나무·집이 산기슭에 자연스럽게 녹는다(안개색이 산보다 밝으면 나무가 하얀 유령처럼 보인다).
// 구름(cloud): 무리마다 바닥이 평평한 뭉게구름 + 높은 새털구름. 숫자 계산만 하므로 node 에서도 그려 볼 수 있다(_test/back.js).
(function () {
  'use strict';
  var BK = JRD.BACK = { Y0: -.02, Y1: .195, E0: .02, E1: .8 }, T = new Float32Array(65536), P2 = Math.PI * 2;   // Y: 띠의 tan(고도), E: 구름 고도(라디안)
  (function () { var r = JRD.rng(4711); for (var i = 0; i < 65536; i++) T[i] = r(); })();
  function noise(x, y) { var i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v); var a = (j & 255) << 8, b = ((j + 1) & 255) << 8, c = i & 255, d = (i + 1) & 255, p = T[a + c], q = T[b + c]; p += (T[a + d] - p) * u; q += (T[b + d] - q) * u; return p + (q - p) * v; }
  function ridge(x, y, n) { var s = 0, a = .5, w = 1, i, r; for (i = 0; i < n; i++) { r = 1 - Math.abs(2 * noise(x, y) - 1); r *= r; s += a * r * w; w = Math.min(1, r * 1.6); a *= .5; var t = x * 1.6 - y * 1.2; y = x * 1.2 + y * 1.6 + 7.3; x = t + 3.1; } return s; }
  function fbm(x, y, n) { var s = 0, a = .5, i; for (i = 0; i < n; i++) { s += a * noise(x, y); a *= .5; x = x * 2.03 + 17.1; y = y * 2.03 + 5.7; } return s; }
  function ss(a, b, t) { t = (t - a) / (b - a); t = t < 0 ? 0 : t > 1 ? 1 : t; return t * t * (3 - 2 * t); }
  function rgb(h) { return [h >> 16 & 255, h >> 8 & 255, h & 255]; }

  // o: { w, h, city, fog:[0..1]*3, sun:{x,y,z} } → Uint8Array RGBA (아래줄부터)
  BK.band = function (o) {
    var W = o.w, H = o.h, city = o.city, out = new Uint8Array(W * H * 4), ns = o.steps || 130, D0 = 1.25, D1 = 30, k = Math.pow(D1 / D0, 1 / (ns - 1)), D = [], i, j, s, fog = o.fog.map(function (v) { return v * 255; }), hz = rgb(city ? 0xb6c6d3 : 0xa8c0d4);
    for (s = 0; s < ns; s++) D.push(D0 * Math.pow(k, s));
    var A = new Float32Array(ns), B = new Float32Array(ns), first, A0, conA = rgb(0x34503a), brd = rgb(0x587346), brd2 = rgb(0x748c54), rockC = rgb(0x6f7a78), px = (BK.Y1 - BK.Y0) / H, amp = city ? .55 : 1;
    var wNear = [], wFar = [], base = []; for (s = 0; s < ns; s++) { var d = D[s]; wNear.push(city ? 0 : ss(1.7, 3.8, d) * (1 - .6 * ss(6, 10, d))); wFar.push(ss(6, 15, d)); base.push(city ? 0 : .062 * ss(1.3, 2.2, d)); }
    function col(i, R) { var a = i / W * P2, ca = Math.cos(a), sa = Math.sin(a), s, d, x, z, h; for (s = 0; s < ns; s++) { d = D[s]; x = ca * d + 41; z = sa * d + 67; h = base[s];
        if (wNear[s] > 0) h += wNear[s] * ((.30 * ridge(x * .7, z * .7, 4) + .40 * fbm(x * 1.15 + 5, z * 1.15, 4)) * (.10 + 1.15 * noise(x * .27 + 9, z * .27)));
        if (wFar[s] > 0) h += wFar[s] * amp * 2.5 * ridge(x * .115, z * .115, 6) * (.35 + 1.0 * noise(x * .06 + 31, z * .06 + 4)); R[s] = h; } }
    col(0, A); A0 = A.slice(0);
    for (i = 0; i < W; i++) { if (i === W - 1) B.set(A0); else col(i + 1, B); var a = (i + .5) / W * P2, ca = Math.cos(a), sa = Math.sin(a), top = 0, q = 0, ph = 0, pl = -1, pc = [0, 0, 0], c = [0, 0, 0], jag = T[(i * 7 + 13) & 65535] , jag2 = noise(i * .31, 3.5);
      // 바닥(지평선 아래)
      for (j = 0; j < H && BK.Y0 + (j + .5) * px <= 0; j++) { q = (j * W + i) * 4; out[q] = fog[0]; out[q + 1] = fog[1]; out[q + 2] = fog[2]; out[q + 3] = 255; } var j0 = j, jt = j0; top = 0;
      for (s = 1; s < ns; s++) { d = D[s]; var h = A[s], tree = d < 5 ? (.010 + .012 * jag * jag2) * (1 - ss(3, 5, d)) : 0, y = (h + tree - .004) / d; if (y <= top) continue;
        // 비탈의 밝기
        var dr = (A[s] - A[s - 1]) / (D[s] - D[s - 1]), dt = (B[s] - A[s]) / (d * P2 / W), ex = d > 7 ? 1.7 : 1.9, gx = (dr * ca - dt * sa) * ex, gz = (dr * sa + dt * ca) * ex, l = Math.sqrt(1 + gx * gx + gz * gz), lm = (-gx * o.sun.x + o.sun.y - gz * o.sun.z) / l; lm = .30 + .98 * (lm < 0 ? 0 : lm);
        var x = ca * d + 41, z = sa * d + 67, n1 = fbm(x * 3.1, z * 3.1, 3), n2 = noise(x * 5.3, z * 5.3), pn = ss(.40, .50, n1 + (n2 - .5) * .22), ks = d > 7 ? ss(.9, 1.9, h) * .6 : 0;   // 삼나무 조림지(어두운 덩어리) ↔ 잡목림
        for (var e = 0; e < 3; e++) { var g = brd[e] + (brd2[e] - brd[e]) * n2; g += (conA[e] - g) * pn; g += (rockC[e] - g) * ks; c[e] = Math.min(255, g * lm); }
        var t = 1 - Math.exp(-(d - .2) / (city ? 7 : 7.5)); t = .16 + .78 * t; for (e = 0; e < 3; e++) c[e] += (hz[e] - c[e]) * t;
        var y1 = Math.min(H, (y - BK.Y0) / px), yb = (top - BK.Y0) / px, span = y1 - yb, tex = d < 6 ? .11 * (1 - ss(2, 6, d)) + .025 : .025;
        if (pl < 0 || s - pl > 1) { pc[0] = c[0]; pc[1] = c[1]; pc[2] = c[2]; }
        for (j = jt; j < y1; j++) { var f = Math.min(1, Math.max(0, (j + .5 - yb) / span)), cov = Math.min(1, y1 - j), el = BK.Y0 + (j + .5) * px, m = 1 + (T[((j * 5 & 255) << 8) + (i & 255)] * .5 + noise(i * .37, j * .43) - .75) * tex * 2, ft = city ? 1 - ss(0, .035, el) * .75 : 1 - ss(-.004, .046, el); q = (j * W + i) * 4;
          var old = out[q + 3] / 255; for (e = 0; e < 3; e++) { g = (pc[e] + (c[e] - pc[e]) * f) * m; g += (fog[e] - g) * ft; out[q + e] = Math.min(255, old > 0 && old < 1 ? out[q + e] * old + g * (1 - old) : g); } out[q + 3] = Math.max(out[q + 3], cov * 255); }
        jt = Math.max(jt, Math.floor(y1)); top = y; pl = s; pc[0] = c[0]; pc[1] = c[1]; pc[2] = c[2]; }
      // 능선 위 빈칸에도 능선 색을 넣어 가장자리에 검은 테가 안 생기게
      var qt = (Math.max(0, Math.min(H - 1, jt - 1)) * W + i) * 4, c0 = out[qt], c1 = out[qt + 1], c2 = out[qt + 2]; for (j = jt; j < H; j++) { q = (j * W + i) * 4; if (!out[q + 3]) { out[q] = c0; out[q + 1] = c1; out[q + 2] = c2; } }
      var sw = A; A = B; B = sw; }
    if (city) skyline(out, W, H, px, fog, hz); return out;
  };
  // 시가지 윤곽: 먼 겹 → 가까운 겹. 두 면(볕/그늘)·층마다 창 줄·옥상 구조물
  function skyline(out, W, H, px, fog, hz) {
    var r = JRD.rng(77), S = W / 8192, WALL = [0xcfc8ba, 0xb9b4aa, 0xd8d6d0, 0xa89c8e, 0x9aa4ac, 0x8f7468, 0xc3b8a4, 0xaeb6ba], LAY = [{ hz: .80, w0: 14, w1: 22, h0: .012, h1: .030, p: .10, fl: 3, big: 2.2 }, { hz: .64, w0: 18, w1: 34, h0: .008, h1: .024, p: .08, fl: 4, big: 2.4 }, { hz: .46, w0: 22, w1: 46, h0: .004, h1: .013, p: .05, fl: 5, big: 2.2 }];
    function put(x, y, R, G, B2, a) { if (y < 0 || y >= H) return; x = ((x % W) + W) % W; var q = (y * W + x) * 4, el = BK.Y0 + (y + .5) * px, ft = (1 - ss(0, .016, el)) * .85; R += (fog[0] - R) * ft; G += (fog[1] - G) * ft; B2 += (fog[2] - B2) * ft; var o = out[q + 3] / 255; if (a >= 1 || o === 0) { out[q] = R; out[q + 1] = G; out[q + 2] = B2; } else { out[q] += (R - out[q]) * a; out[q + 1] += (G - out[q + 1]) * a; out[q + 2] += (B2 - out[q + 2]) * a; } out[q + 3] = Math.max(out[q + 3], a * 255); }
    var y0 = Math.floor(-BK.Y0 / px);
    LAY.forEach(function (L, li) { var x = 0, xe = W; while (x < xe) { var w = Math.max(4, Math.round((L.w0 + r() * L.w1) * S)), tall = noise(x / W * 256 * .09 + li * 40, 5) , h = L.h0 + r() * r() * L.h1 + Math.max(0, tall - .55) * L.h1 * 1.5; if (r() < L.p) { h *= L.big; w = Math.round(w * .8); }
        var c = rgb(WALL[(r() * WALL.length) | 0]), sp = Math.round(w * (.25 + r() * .5)), hp = Math.round(h / px), st = r(), fl = Math.max(2, Math.round(L.fl * (H / 256) * (.85 + r() * .4))), bay = 2 + (r() * 3 | 0), i, j, e, lit = r() < .5 ? 1 : 0;
        for (i = 0; i < w; i++) { var side = (i < sp) === !!lit ? 1.02 : .70, roof = i > w * .3 && i < w * .62 && r() < 2 ? Math.max(1, Math.round(hp * .05)) + 1 : 0; for (j = 0; j < hp + roof; j++) { var win = j < hp - 1 && j % fl >= fl * .45 && (st < .45 || i % (bay + 1) !== 0) ? (st > .8 ? .62 : .74) : 1, m = side * win * (j >= hp ? .85 : 1), R = c[0] * m, G = c[1] * m, Bc = c[2] * m; if (win < 1) { Bc += 10; G += 4; } R += (hz[0] - R) * L.hz; G += (hz[1] - G) * L.hz; Bc += (hz[2] - Bc) * L.hz; put(x + i, y0 + j, R, G, Bc, 1); } }
        x += w + (r() < .3 ? Math.round(r() * 10 * S) : 0); }
      if (li === 0) { var cx = Math.round(2.4 / P2 * W), ht = .105, n = Math.round(ht / px), jj; for (jj = 0; jj < n; jj++) { var f = jj / n, hw = (.0105 * Math.pow(1 - f, 1.7) + .0007) / P2 * W, rd = Math.floor(f * 9) % 2 ? rgb(0xeee9e2) : rgb(0xcf4c36), deck = (f > .42 && f < .455) || (f > .70 && f < .72); if (deck) hw = hw * 1.5 + 1; for (var xx = Math.floor(-hw); xx <= Math.ceil(hw); xx++) { var ed = Math.abs(Math.abs(xx) - hw) < 1.1, dg = ((xx + jj) % 7 === 0 || (xx - jj) % 7 === 0), al = deck ? 1 : ed ? .95 : dg ? .7 : hw < 2.5 ? .9 : .28; if (Math.abs(xx) > hw + .6) continue; put(cx + xx, y0 + jj, rd[0] + (hz[0] - rd[0]) * .38, rd[1] + (hz[1] - rd[1]) * .38, rd[2] + (hz[2] - rd[2]) * .38, al); } } } });
  }

  // 구름: { w, h, sky(x,y,z,out) , sun } → RGBA
  BK.cloud = function (o) {
    var W = o.w, H = o.h, out = new Uint8Array(W * H * 4), r = JRD.rng(o.seed || 23), de = (BK.E1 - BK.E0) / H, i, j, n, sk = [0, 0, 0], K = H / 512, a1 = Math.atan2(o.sun.z, o.sun.x);
    var RS = []; for (j = 0; j < H; j++) { var e = BK.E0 + (j + .5) * de, row = []; for (i = 0; i < 64; i++) { var a = i / 64 * P2, t = [0, 0, 0]; o.sky(Math.cos(a) * Math.cos(e), Math.sin(e), Math.sin(a) * Math.cos(e), t); row.push(t); } RS.push(row); }
    // 새털구름: 높은 판을 비스듬히 본 것(지평선으로 갈수록 눌린다)
    for (j = 0; j < H; j++) { e = BK.E0 + (j + .5) * de; var ce = Math.cos(e) / (Math.sin(e) + .06), fa = ss(.10, .32, e) * (1 - ss(.70, .79, e)); for (i = 0; i < W; i++) { var q = (j * W + i) * 4, c = RS[j][i * 64 / W | 0]; out[q] = out[q + 1] = out[q + 2] = 250; if (fa <= 0) continue; a = i / W * P2; var x = Math.cos(a) * ce, z = Math.sin(a) * ce, u = x * .8 + z * .6, v = z * .8 - x * .6; var w = noise(u * .5 + 7, v * .9 + 2), f = fbm(u * 1.1 + w * 1.5, v * 5.5 + w * 2, 4); out[q + 3] = 255 * .42 * fa * ss(.47, .74, f) * ss(.42, .68, w); } }
    // 뭉게구름: 크고 작은 공을 쌓고(아래는 평평하게 자른다) 공의 면 방향으로 볕을 준다. 가장자리는 잔잡음으로 뜯는다
    var N = 17; for (n = 0; n < N; n++) { var az = (n + .5 + (r() - .5) * .8) / N * P2, far = r(), el = .040 + far * far * .25, sz = (.050 + el * .50) * (.65 + r() * .8), wd = sz * (1.0 + r() * .9), sd = r() * 200, lp = [], nl = 9 + (r() * 7 | 0), hzf = 1 - ss(.03, .20, el), sx = Math.sin(a1 - az) * .75, sf = Math.cos(a1 - az), m, pk = (r() - .5) * .8;
      for (m = 0; m < nl; m++) { var u0 = (r() * 2 - 1), prof = Math.max(.12, 1 - Math.pow(Math.abs(u0 - pk) / (1 + Math.abs(pk)), 1.5)), rr = sz * (.16 + .30 * prof * (.6 + .6 * r())); lp.push([u0 * wd, rr * .25 + r() * r() * prof * sz * .62, rr]); if (r() < .7) lp.push([u0 * wd + (r() - .5) * rr * 1.6, rr * .7 + prof * sz * .45 * r(), rr * (.4 + r() * .3)]); }
      lp.push([-wd * .75, sz * .06, sz * .15], [wd * .7, sz * .06, sz * .16], [0, sz * .12, sz * .3]);
      var x0 = Math.floor((az - wd - sz * .5) / P2 * W), x1 = Math.ceil((az + wd + sz * .5) / P2 * W), jb = Math.floor((el - sz * .12 - BK.E0) / de), jt = Math.min(H - 1, Math.ceil((el + sz * 1.25 - BK.E0) / de)), ct = Math.cos(el);
      for (i = x0; i <= x1; i++) { var U = ((i + .5) / W * P2 - az) * ct, ii = ((i % W) + W) % W; for (j = Math.max(0, jb); j <= jt; j++) { var V = BK.E0 + (j + .5) * de - el, nu = U / sz, nv = V / sz, w1 = fbm(nu * 3.2 + sd, nv * 3.2, 3) - .44, w2 = fbm(nu * 9 + sd, nv * 9 + 40, 3) - .44, qx = U + w1 * sz * .30, qy = V + (noise(nu * 3 + sd + 50, nv * 3) - .5) * sz * .22, best = -9, sum = 0, nx = 0, ny = 0, nz = 0;
          for (m = 0; m < lp.length; m++) { var P = lp[m], dx = (qx - P[0]) / P[2], dy = (qy - P[1]) / P[2], d2 = 1 - dx * dx - dy * dy; if (d2 > best) best = d2; if (d2 > 0) { var wt = d2 * d2 * P[2]; sum += wt; nx += dx * wt; ny += dy * wt; nz += Math.sqrt(d2) * wt; } }
          var al = ss(-.04, .34, best + w2 * .75) * ss(-.035, .05, nv + w2 * .10); if (al <= .004) continue; if (sum > 0) { nx /= sum; ny /= sum; nz /= sum; } else { nx = 0; ny = .3; nz = .4; }
          var L = .50 + .42 * (nx * sx + ny * .75 + (nz - .5) * (-sf) * .10) + w2 * .42 + .20 * ss(0, .75, nv) - .20 * (1 - ss(-.02, .22, nv)) ; L = Math.max(0, Math.min(1, L * 1.12));
          q = (j * W + ii) * 4; c = RS[j][ii * 64 / W | 0]; var hzz = .08 + .50 * hzf, C = [158 + 96 * L, 173 + 80 * L, 194 + 57 * L]; al *= .98 - .25 * hzf;
          for (e = 0; e < 3; e++) { var g = C[e] + (c[e] * 255 - C[e]) * hzz; g = Math.max(0, Math.min(255, g)); var ob = out[q + 3] / 255, na = al + ob * (1 - al); out[q + e] = na > 0 ? (g * al + out[q + e] * ob * (1 - al)) / na : g; if (e === 2) out[q + 3] = na * 255; } } } }
    return out;
  };

  // ── three.js 붙이기 ──
  function tex(d, w, h) { var t = new THREE.DataTexture(d, w, h, THREE.RGBAFormat, THREE.UnsignedByteType); t.wrapS = THREE.RepeatWrapping; t.wrapT = THREE.ClampToEdgeWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true; return t; }
  // 깊이를 맨 끝(먼 평면)에 붙인다
  BK.far = function (m) { m.onBeforeCompile = function (sh) { sh.vertexShader = sh.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\n gl_Position.z = gl_Position.w * .999999;'); }; m.customProgramCacheKey = function () { return 'far'; }; };
  function mat(t) { return new THREE.MeshBasicMaterial({ map: t, side: THREE.DoubleSide, depthWrite: false, fog: false, transparent: false, blending: THREE.CustomBlending, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendEquation: THREE.AddEquation }); }   // 불투명 목록의 맨 끝(renderOrder 100 부근)에 그린다
  function shell(R, n, rows) { var p = [], u = [], ix = [], i, j, k = rows.length; for (j = 0; j < k; j++) for (i = 0; i <= n; i++) { var a = i / n * P2; p.push(Math.cos(a) * rows[j][0] * R, rows[j][1] * R, Math.sin(a) * rows[j][0] * R); u.push(i / n, rows[j][2]); } for (j = 0; j < k - 1; j++) for (i = 0; i < n; i++) { var q = j * (n + 1) + i; ix.push(q, q + 1, q + n + 1, q + 1, q + n + 2, q + n + 1); } var g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); g.setIndex(ix); return g; }
  BK.make = function (add, o) { var low = o.low, mx = 8192; try { mx = JRD.main.get().renderer.capabilities.maxTextureSize; } catch (e) { } var w = low || mx < 8192 ? 4096 : 8192, h = w / 32, cw = low ? 2048 : 4096, rows = [], j;
    for (j = 0; j <= 8; j++) { var e = BK.E0 + (BK.E1 - BK.E0) * j / 8; rows.push([Math.cos(e), Math.sin(e), j / 8]); }
    add(shell(95, 64, rows), -99.5, mat(tex(BK.cloud({ w: cw, h: cw / 8, sky: o.sky, sun: o.sun }), cw, cw / 8)));
    add(shell(95, 72, [[1, BK.Y0, 0], [1, BK.Y1, 1]]), -99, mat(tex(BK.band({ w: w, h: h, city: o.city, fog: o.fog, sun: o.sun }), w, h))); };
})();
