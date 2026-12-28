// world.js — JRD.world: 청크 관리 + 지형 + 공용 헬퍼(JRD.W). 하늘·논·강물은 world_sky.js, 마을·숲·강 소품은 world_props.js.
// 스크립트 순서: track.js → world.js → world_sky.js → world_props.js  (build()가 불릴 때 셋 다 로드돼 있으면 됨)
(function () {
  var W = JRD.W = {}, world = JRD.world = {}, T, Q, m4, qq, ee, v3a, v3s, S = {}, cacheRGB = {};
  var chunks = [], nVis = 0, nTris = 0;
  W.hash = function (x, z) { var h = Math.sin(x * 127.1 + z * 311.7) * 43758.5453; return h - Math.floor(h); };
  W.noise = function (x, z) { var ix = Math.floor(x), iz = Math.floor(z), fx = x - ix, fz = z - iz; fx = fx * fx * (3 - 2 * fx); fz = fz * fz * (3 - 2 * fz);
    var a = W.hash(ix, iz), b = W.hash(ix + 1, iz), c = W.hash(ix, iz + 1), d = W.hash(ix + 1, iz + 1); return a + (b - a) * fx + (c - a) * fz + (a - b - c + d) * fx * fz; };
  W.rgb = function (h) { var c = cacheRGB[h]; if (!c) c = cacheRGB[h] = [(h >> 16 & 255) / 255, (h >> 8 & 255) / 255, (h & 255) / 255]; return c; };
  W.mixHex = function (a, b, t) { var A = W.rgb(a), B = W.rgb(b); return ((A[0] + (B[0] - A[0]) * t) * 255 << 16) | ((A[1] + (B[1] - A[1]) * t) * 255 << 8) | ((A[2] + (B[2] - A[2]) * t) * 255 | 0); };
  W.jit = function (h, r, a) { return JRD.shade(h, 1 + (r() - .5) * 2 * a); };
  W.M = function (x, y, z, ry, sx, sy, sz) { sx = sx || 1; ee.set(0, ry || 0, 0, 'YXZ'); qq.setFromEuler(ee); v3a.set(x, y, z); v3s.set(sx, sy || sx, sz || sx); return m4.compose(v3a, qq, v3s); };
  W.stamp = function (B, tpl, x, y, z, ry, sx, sy, sz) { if (tpl.tree) { sx = (sx || 1) * tpl.tsc; JRD.TREE.add(tpl.tree, x, y, z, ry, sx, sy ? sy * tpl.tsc : sx); return B; } var m = W.M(x, y, z, ry, sx, sy, sz); B.addBuilder(tpl, m); if (W.ctx) { if (tpl.tex) W.ctx.t.addBuilder(tpl.tex, m); if (tpl.texg) W.ctx.tg.addBuilder(tpl.texg, m); } return B; }; // tpl.tex/texg(TexBuilder)가 달려 있으면 청크의 간판 메쉬에도 같이 찍는다
  W.tri = function (B, c, ax, ay, az, bx, by, bz, cx, cy, cz) {
    var ux = bx - ax, uy = by - ay, uz = bz - az, vx = cx - ax, vy = cy - ay, vz = cz - az, nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx, l = Math.sqrt(nx * nx + ny * ny + nz * nz) || 1, k = W.rgb(c);
    nx /= l; ny /= l; nz /= l; B.p.push(ax, ay, az, bx, by, bz, cx, cy, cz); B.n.push(nx, ny, nz, nx, ny, nz, nx, ny, nz); B.c.push(k[0], k[1], k[2], k[0], k[1], k[2], k[0], k[1], k[2]); };
  W.quad = function (B, c, ax, ay, az, bx, by, bz, cx, cy, cz, dx, dy, dz) { W.tri(B, c, ax, ay, az, bx, by, bz, cx, cy, cz); W.tri(B, c, ax, ay, az, cx, cy, cz, dx, dy, dz); };
  W.cone = function (B, c, x, y, z, r, h, seg, ph, c2) { // 바닥 없는 원뿔(seg 삼각형). c2: 아랫면 색(선택)
    ph = ph || 0; for (var k = 0; k < seg; k++) { var a0 = ph + k / seg * 6.2832, a1 = ph + (k + 1) / seg * 6.2832;
      W.tri(B, c, x, y + h, z, x + Math.cos(a1) * r, y, z + Math.sin(a1) * r, x + Math.cos(a0) * r, y, z + Math.sin(a0) * r); } };
  W.prism = function (B, c, x, y, z, r0, r1, h, seg, ph, lx, lz) { // 가는 기둥(위쪽이 lx,lz만큼 기울 수 있음), 바닥/윗면 없음
    ph = ph || 0; lx = lx || 0; lz = lz || 0; for (var k = 0; k < seg; k++) { var a0 = ph + k / seg * 6.2832, a1 = ph + (k + 1) / seg * 6.2832, c0 = Math.cos(a0), s0 = Math.sin(a0), c1 = Math.cos(a1), s1 = Math.sin(a1);
      W.quad(B, c, x + c1 * r0, y, z + s1 * r0, x + c0 * r0, y, z + s0 * r0, x + lx + c0 * r1, y + h, z + lz + s0 * r1, x + lx + c1 * r1, y + h, z + lz + s1 * r1); } };
  W.wire = function (B, c, ax, ay, az, bx, by, bz, th) { var dx = bx - ax, dy = by - ay, dz = bz - az, hz = Math.sqrt(dx * dx + dz * dz), l = Math.sqrt(hz * hz + dy * dy);
    B.box(th, th, l, c, (ax + bx) / 2, (ay + by) / 2, (az + bz) / 2, Math.atan2(dx, dz), -Math.atan2(dy, hz)); };
  // ── 값싼 접지 그림자(진짜 그림자가 꺼진 중화질 전용, 청크당 드로콜 +1). 지면을 따라 깔리는 어두운 반투명 면. yo: 지면 위 높이(보도 위면 0.2 등) ──
  // W.blob(x, z, rx, rz, ry, yo): 타원(나무·기둥·소품 밑). W.shRect(x, z, w, d, ry, yo): 사각(집·건물 밑, 바닥보다 0.4~0.8m 크게). 겹치면 더 어두워지니 한 물체에 하나만.
  // 정점색 r = 가운데 1 → 가장자리 0(셰이더가 부드럽게 흐린다), g = 1 이면 나뭇잎 사이로 비치는 얼룩
  function shv(B, x, z, yo, v, k) { B.p.push(x, W.gy(x, z) + (yo || .06), z); B.n.push(0, 1, 0); B.c.push(v ? 1 : 0, k ? 1 : 0, 0); }
  W.blob = function (x, z, rx, rz, ry, yo) { if (!W.shOn || !W.ctx) return; var B = W.ctx.sh, c = Math.cos(ry || 0), sn = Math.sin(ry || 0), k, n = 8, dp = rx > .9; rz = rz || rx; rx *= 1.22; rz *= 1.22;
    for (k = 0; k < n; k++) { var a0 = k / n * 6.2832, a1 = (k + 1) / n * 6.2832, x0 = Math.cos(a0) * rx, z0 = Math.sin(a0) * rz, x1 = Math.cos(a1) * rx, z1 = Math.sin(a1) * rz;
      shv(B, x, z, yo, 1, dp); shv(B, x + x1 * c + z1 * sn, z - x1 * sn + z1 * c, yo, 0, dp); shv(B, x + x0 * c + z0 * sn, z - x0 * sn + z0 * c, yo, 0, dp); } };
  W.shRect = function (x, z, w, d, ry, yo) { if (!W.shOn || !W.ctx) return; w += .3; d += .3; var B = W.ctx.sh, c = Math.cos(ry || 0), sn = Math.sin(ry || 0), P = [[-w / 2, -d / 2], [w / 2, -d / 2], [w / 2, d / 2], [-w / 2, d / 2]], k;
    for (k = 0; k < 4; k++) { var a = P[k], b = P[(k + 1) % 4]; shv(B, x, z, yo, 1); shv(B, x + b[0] * c + b[1] * sn, z - b[0] * sn + b[1] * c, yo); shv(B, x + a[0] * c + a[1] * sn, z - a[0] * sn + a[1] * c, yo); } };
  W.gy = function (x, z) { var y = T.groundY(x, z); return W.carve ? y - W.carve(x, z) : y; };
  W.P = function (s, lat) { var o = W.po || (W.po = {}); T.sample(s, S); o.x = S.x + S.nx * lat; o.z = S.z + S.nz * lat; o.y = W.gy(o.x, o.z); o.tx = S.tx; o.tz = S.tz; o.nx = S.nx; o.nz = S.nz; o.w = S.width; o.zone = S.zone; o.limit = S.limit; o.ry = Math.atan2(S.tx, S.tz); return o; };
  // 코스 전체 기준 여유 검사: 도로 가장자리에서 1.2m + pad 이상 떨어져야 함
  var occ = {};
  W.far = function (x, z, r, pad) { var L = T.locate(x, z); var al = Math.abs(L.lat); W.lat = L.lat; W.lastS = L.s; W.edgeD = al - L.width / 2; return al - r >= L.width / 2 + 1.2 + (pad || 0); };
  W.take = function (x, z, r, solidR) { // 코스 여유 + 다른 물체와 겹침 없을 때 등록. solidR>0 이고 도로 6m 안이면 충돌원 추가
    if (!W.far(x, z, r)) return false; var cx = Math.floor(x / 10), cz = Math.floor(z / 10), i, j, k, a, d;
    for (i = -1; i <= 1; i++) for (j = -1; j <= 1; j++) { a = occ[(cx + i + 500) * 2000 + cz + j + 500]; if (a) for (k = 0; k < a.length; k += 3) { d = a[k + 2] + r; if ((a[k] - x) * (a[k] - x) + (a[k + 1] - z) * (a[k + 1] - z) < d * d) return false; } }
    W.block(x, z, r);
    if (solidR > 0 && W.edgeD - solidR <= 6) T.solids.push({ x: x, z: z, r: solidR }); return true; };
  W.block = function (x, z, r) { var key = (Math.floor(x / 10) + 500) * 2000 + Math.floor(z / 10) + 500; (occ[key] || (occ[key] = [])).push(x, z, r); };
  W.occupied = function (x, z, r) { var cx = Math.floor(x / 10), cz = Math.floor(z / 10), i, j, k, a, d; for (i = -2; i <= 2; i++) for (j = -2; j <= 2; j++) { a = occ[(cx + i + 500) * 2000 + cz + j + 500]; if (a) for (k = 0; k < a.length; k += 3) { d = a[k + 2] + r; if ((a[k] - x) * (a[k] - x) + (a[k + 1] - z) * (a[k + 1] - z) < d * d) return true; } } return false; };
  W.solid = function (x, z, r) { T.solids.push({ x: x, z: z, r: r }); };
  W.zr = function (zone) { for (var i = 0; i < W.zones.length; i++) if (W.zones[i].zone === zone) return W.zones[i]; return { s0: 0, s1: 0 }; };
  W.wrap = function (s) { var L = T.length; s %= L; return s < 0 ? s + L : s; };

  // ── 지형 ──
  var C = {}; function col(n, h) { C[n] = W.rgb(h); }
  function mixC(o, c, q) { o[0] += (c[0] - o[0]) * q; o[1] += (c[1] - o[1]) * q; o[2] += (c[2] - o[2]) * q; }
  // 넓은 단색 면 깨기: 20~60m 낮은 주파수의 밝기(±8% 안쪽)·색(마른 풀 얼룩) 변화. 촘촘한 무늬는 만들지 않는다(멀미).
  function lowVar(o, x, z, amp) { var f = 1 + ((W.noise(x / 42 + 3.1, z / 42 - 7.7) - .5) * .17 + (W.noise(x / 19 - 2.3, z / 19 + 4.4) - .5) * .05) * amp; o[0] *= f; o[1] *= f; o[2] *= f; }
  function tcol(zone, aw, w, y, ny, n, n2, o, x, z) {
    if (W.city) { W.cityTcol(zone, aw, w, y, ny, n, n2, o); if (x !== undefined) lowVar(o, x, z, .5); return; }
    var a, b, P = JRD.PAL, e = aw - w / 2;
    if (zone === 'paddy') { a = C.paddy; b = n2 > .55 ? C.paddyW : C.grass; } else if (zone === 'village') { a = C.grass; b = C.dry; } else if (zone === 'forest') { a = C.floor; b = C.floor2; } else { a = C.grass; b = C.dry; }
    var t = n; o[0] = a[0] + (b[0] - a[0]) * t; o[1] = a[1] + (b[1] - a[1]) * t; o[2] = a[2] + (b[2] - a[2]) * t;
    if (x !== undefined && zone !== 'forest') { var hn = W.noise(x / 55 + 11, z / 55 - 3); if (hn > .52) mixC(o, C.hay, Math.min(.32, (hn - .52) * 1.3)); else if (hn < .42) mixC(o, C.lush, Math.min(.3, (.42 - hn) * 1.3)); // 마른 풀 얼룩 / 짙은 풀 얼룩(넓게, 낮은 대비)
      if (zone === 'paddy' && e > 4) { var ln = W.noise(x / 24 - 5, z / 24 + 8); if (ln > .55) mixC(o, C.soil, Math.min(.35, (ln - .55) * 1.4)); } } // 논두렁·밭 경계 근처 흙빛
    if (zone === 'forest' && aw > 45) mixC(o, C.canopy, Math.min(1, (aw - 45) / 50) * .85);
    var sl = ny < .88 ? Math.min(1, (.88 - ny) * 5) : 0; if (sl > 0) mixC(o, C.rock, sl * .7); // 비탈: 풀 사이로 흙·돌
    if (W.waterY != null && y < W.waterY + .5) mixC(o, C.bed, Math.min(1, (W.waterY + .5 - y) / .8));
    if (zone === 'village' && aw < 26) mixC(o, C.soil, (1 - aw / 26) * .45);
    // 도로 가장자리: 자갈·흙(1.2m) → 마른 풀 띠(~3.5m) → 서서히 원래 풀
    if (e < 5.5) { if (e < 1.2) mixC(o, C.grav, 1); else if (e < 2.8) { mixC(o, C.dry2, .7); mixC(o, C.grav, (2.8 - e) / 1.6 * .5); } else mixC(o, C.dry2, .7 * (5.5 - e) / 2.7); }
    if (x !== undefined) lowVar(o, x, z, zone === 'forest' ? .7 : 1);
  }
  var ZC = { paddy: 0, village: 0, forest: 0, river: 0 };
  function terrain(ci, s0, cl) {
    var lats = W.lats, nl = lats.length, ds = cl / Math.ceil(cl / W.sStep), ns = Math.round(cl / ds) + 1, rows = ns + 2, i, j, k;
    var pos = new Float32Array(rows * nl * 3), zs = [], ws = [];
    for (i = 0; i < rows; i++) { var s = W.wrap(s0 + (i - 1) * ds); T.sample(s, S); var kc = T.curvature(s), lim = Math.abs(kc) > 1e-4 ? .8 / Math.abs(kc) : 1e9; zs.push(S.zone); ws.push(S.width);
      for (j = 0; j < nl; j++) { var lat = lats[j]; if (lat * kc > 0 && Math.abs(lat) > lim) lat = lat > 0 ? lim : -lim; var x = S.x + S.nx * lat, z = S.z + S.nz * lat, y = W.gy(x, z), al = Math.abs(lat); if (al > 110) { var tt = Math.min(1, (al - 110) / 40); y += (W.baseY - y) * tt * tt * (3 - 2 * tt); }
        if (Math.abs(lat) <= S.width / 2 + 1.7 ) y -= .12; if (T.real && al > 14) y -= T.realDip(x, z, s); k = (i * nl + j) * 3; pos[k] = x; pos[k + 1] = y; pos[k + 2] = z; } }
    var vp = new Float32Array(ns * nl * 3), vn = new Float32Array(ns * nl * 3), vc = new Float32Array(ns * nl * 3), o = [0, 0, 0], idx = new Uint16Array((ns - 1) * (nl - 1) * 6), ii = 0;
    for (i = 1; i <= ns; i++) { var sRow = s0 + (i - 1) * ds, zn = [zs[i], zs[Math.max(0, i - 6)], zs[Math.min(rows - 1, i + 6)]];
      for (j = 0; j < nl; j++) { var a = ((i + 1) * nl + j) * 3, b = ((i - 1) * nl + j) * 3, jn = j < nl - 1 ? j + 1 : j, jp = j > 0 ? j - 1 : j, c = (i * nl + jn) * 3, d = (i * nl + jp) * 3, p = (i * nl + j) * 3;
        var ux = pos[a] - pos[b], uy = pos[a + 1] - pos[b + 1], uz = pos[a + 2] - pos[b + 2], vx = pos[c] - pos[d], vy = pos[c + 1] - pos[d + 1], vz = pos[c + 2] - pos[d + 2];
        var nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx, l = Math.sqrt(nx * nx + ny * ny + nz * nz); if (l < 1e-4) { nx = 0; ny = 1; nz = 0; l = 1; } else if (ny < 0) l = -l; nx /= l; ny /= l; nz /= l;
        var q = ((i - 1) * nl + j) * 3, X = pos[p], Y = pos[p + 1], Z = pos[p + 2]; vp[q] = X; vp[q + 1] = Y; vp[q + 2] = Z; vn[q] = nx; vn[q + 1] = ny; vn[q + 2] = nz;
        var n1 = W.noise(X * .06, Z * .06) * .7 + W.noise(X * .31, Z * .31) * .3, n2 = W.noise(X * .02 + 9, Z * .02);
        tcol(zn[0], Math.abs(lats[j]), ws[i], Y, ny, Math.abs(lats[j]) < ws[i] / 2 + 6 ? .5 : Math.abs(lats[j]) < 60 ? W.noise(X * .05, Z * .05) : n1, n2, o, X, Z); // 구역 경계는 앞뒤 구역 색을 섞는다
        if (zn[1] !== zn[0] || zn[2] !== zn[0]) { var o2 = [0, 0, 0]; tcol(zn[1] !== zn[0] ? zn[1] : zn[2], Math.abs(lats[j]), ws[i], Y, ny, n1, n2, o2, X, Z); o[0] = (o[0] + o2[0]) / 2; o[1] = (o[1] + o2[1]) / 2; o[2] = (o[2] + o2[2]) / 2; }
        var sh = Math.abs(lats[j]) < 60 ? 1 : 1 + (W.hash(Math.floor(X * 3), Math.floor(Z * 3)) - .5) * .05; vc[q] = o[0] * sh; vc[q + 1] = o[1] * sh; vc[q + 2] = o[2] * sh; } }
    for (i = 0; i < ns - 1; i++) for (j = 0; j < nl - 1; j++) { var A = i * nl + j, B = (i + 1) * nl + j, Cc = i * nl + j + 1, D = (i + 1) * nl + j + 1; idx[ii++] = A; idx[ii++] = B; idx[ii++] = Cc; idx[ii++] = B; idx[ii++] = D; idx[ii++] = Cc; }
    var g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(vp, 3)); g.setAttribute('normal', new THREE.BufferAttribute(vn, 3)); g.setAttribute('color', new THREE.BufferAttribute(vc, 3)); g.setIndex(new THREE.BufferAttribute(idx, 1));
    var sfa = new Float32Array(ns * nl).fill(T.real ? JRD.SURF.asphalt : W.city ? JRD.SURF.asphalt : JRD.SURF.grass); g.setAttribute('surf', new THREE.BufferAttribute(sfa, 1));
    g.computeBoundingSphere(); return g;
  }

  // 작은 부품 솎기: 삼각형을 굵은 것 → 가는 것 순으로 다시 놓고, 멀어질수록 앞쪽만 그린다(drawRange).
  // 화면에서 1픽셀도 안 되는 창틀·난간·살만 빠지고, 거리에 따라 조금씩 빠져서 튀어 보이지 않는다. 드로콜은 그대로.
  var NB = 40, LOD0 = .01;   // 굵기 칸: 1cm 부터 칸마다 1.19배
  function slim(g) {
    var P = g.attributes.position.array, n = P.length / 9, i, k, o, b = new Uint8Array(n), cnt = new Uint32Array(NB + 1), at = new Uint32Array(NB), th; if (g.index || n < 200) return null;
    for (i = 0; i < n; i++) { o = i * 9; var ax = P[o + 3] - P[o], ay = P[o + 4] - P[o + 1], az = P[o + 5] - P[o + 2], bx = P[o + 6] - P[o], by = P[o + 7] - P[o + 1], bz = P[o + 8] - P[o + 2], cx = bx - ax, cy = by - ay, cz = bz - az, u = ay * bz - az * by, v = az * bx - ax * bz, w = ax * by - ay * bx;
      th = Math.sqrt((u * u + v * v + w * w) / Math.max(ax * ax + ay * ay + az * az, bx * bx + by * by + bz * bz, cx * cx + cy * cy + cz * cz, 1e-9));   // 가장 긴 변에서 잰 높이 = 굵기
      k = NB - 1 - Math.max(0, Math.min(NB - 1, Math.floor(Math.log(Math.max(th, 1e-6) / LOD0) * 4 / Math.LN2))); b[i] = k; cnt[k + 1]++; }
    for (k = 0; k < NB; k++) { cnt[k + 1] += cnt[k]; at[k] = cnt[k]; }
    var to = new Uint32Array(n); for (i = 0; i < n; i++) to[i] = at[b[i]]++;
    for (var nm in g.attributes) { var A = g.attributes[nm], src = A.array, st = A.itemSize * 3, dst = new src.constructor(src.length); for (i = 0; i < n; i++) { var f = i * st, t = to[i] * st; for (k = 0; k < st; k++) dst[t + k] = src[f + k]; } A.array = dst; }
    cnt.map = to; return cnt;
  }
  // 꼭짓점 줄이기: 사각형 하나의 겹치는 꼭짓점 2개를 합치고(색인), 법선·색을 1바이트로. 꼭짓점 셰이더 약 1/3, 메모리 약 절반
  function pack(g) {
    var A = g.attributes, P = A.position.array, N = A.normal.array, C = A.color.array, F = A.surf ? A.surf.array : null, n = P.length / 3, i, j, k, m = 0, map = new Uint32Array(n), big = 0; if (g.index || !n || window.__NOBAKE) return;
    for (i = 0; i < n; i++) { var hit = -1, a = i * 3; for (j = i - 1; j >= 0 && j >= i - 5; j--) { var b = j * 3; if (P[a] === P[b] && P[a + 1] === P[b + 1] && P[a + 2] === P[b + 2] && N[a] === N[b] && N[a + 1] === N[b + 1] && N[a + 2] === N[b + 2] && C[a] === C[b] && C[a + 1] === C[b + 1] && C[a + 2] === C[b + 2] && (!F || F[i] === F[j])) { hit = map[j]; break; } } map[i] = hit < 0 ? m++ : hit; }
    for (i = 0; i < C.length; i++) if (C[i] > 1.004) { big = 1; break; }
    var p = new Float32Array(m * 3), q = new Int8Array(m * 4), c = big ? new Float32Array(m * 3) : new Uint8Array(m * 4), f = F && new Float32Array(m), st = big ? 3 : 4;
    for (i = 0; i < n; i++) { k = map[i]; for (j = 0; j < 3; j++) { p[k * 3 + j] = P[i * 3 + j]; q[k * 4 + j] = Math.round(N[i * 3 + j] * 127); c[k * st + j] = big ? C[i * 3 + j] : Math.round(C[i * 3 + j] * 255); } if (F) f[k] = F[i]; }
    g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.InterleavedBufferAttribute(new THREE.InterleavedBuffer(q, 4), 3, 0, true)); g.setAttribute('color', big ? new THREE.BufferAttribute(c, 3) : new THREE.InterleavedBufferAttribute(new THREE.InterleavedBuffer(c, 4), 3, 0, true)); if (F) g.setAttribute('surf', new THREE.BufferAttribute(f, 1));
    g.setIndex(new THREE.BufferAttribute(m > 65535 ? map : new Uint16Array(map), 1)); }
  world.pack = pack;
  // 굵기 m 미만은 안 그린다
  function cut(L, m) { var k = m <= LOD0 ? NB : NB - Math.min(NB, Math.floor(Math.log(m / LOD0) * 4 / Math.LN2)); if (k !== L.k) { L.k = k; L.g.setDrawRange(0, L.c[k] * 3); } }

  // 구간별 보이는 면(PVS): 색인 버퍼 뒤에 구간마다 [보이는 면만, 가까운 것부터, 1픽셀보다 가는 것 빼고] 이어 붙여 두고, 달릴 때는 drawRange 만 옮긴다.
  // 가려진 건물을 아예 안 그리고, 앞에서 뒤로 그려 겹쳐 칠하지 않는다. 계산은 로딩 때 한 번.
  var PV = null, pvS = [], OD = null, OC = null;
  function segs(L) {
    var V = PV && PV.k[L.key], g = L.g, map = L.map, n = map.length, I = g.index.array, P = g.attributes.position.array, i, j, k, t; L.map = null; if (!V) return; if (V[0] !== n) { world.visMiss = (world.visMiss || 0) + 1; return; }
    var bin = atob(V[3]), rb = n + 7 >> 3, ns = V[2], lk = lodK() * world.lodPx, th = new Float32Array(n), st = new Int32Array(ns + 1), tot = 0, B = new Uint8Array(bin.length), u = 0;
    for (i = 0; i < bin.length; i++) { k = B[i] = bin.charCodeAt(i); while (k) { tot += k & 1; k >>= 1; } }
    for (k = 0; k < NB; k++) for (i = L.c[k]; i < L.c[k + 1]; i++) th[i] = LOD0 * Math.pow(2, (NB - k) / 4);   // 이 면의 굵기(칸의 위쪽 끝)
    if (!OD || OD.length < n) { OD = new Uint16Array(n); OC = new Uint32Array(1026); }
    var out = new (I instanceof Uint32Array ? Uint32Array : Uint16Array)(n * 3 + tot * 3), ids = new Uint32Array(n), w = n * 3; out.set(I);
    for (j = 0; j < ns; j++) { var c = pvS[(V[1] + j) % PV.seg], r0 = j * rb, m = 0; st[j] = w; OC.fill(0);
      for (i = 0; i < n; i++) if (B[r0 + (i >> 3)] >> (i & 7) & 1) { t = map[i]; var d = 1e9; for (k = 0; k < 3; k++) { var a = I[t * 3 + k] * 3, dx = P[a] - c.x, dz = P[a + 2] - c.z, e = dx * dx + dz * dz; if (e < d) d = e; } d = Math.sqrt(d); if (th[t] < (d - 74) * lk) continue; k = OD[t] = d * 2 > 1023 ? 1023 : d * 2 | 0; OC[k + 1]++; ids[m++] = t; }
      for (k = 0; k < 1024; k++) OC[k + 1] += OC[k]; for (i = 0; i < m; i++) { t = ids[i]; u = w + OC[OD[t]]++ * 3; out[u] = I[t * 3]; out[u + 1] = I[t * 3 + 1]; out[u + 2] = I[t * 3 + 2]; } w += m * 3; }
    st[ns] = w; g.setIndex(new THREE.BufferAttribute(out.slice(0, w), 1)); L.st = st; L.s0 = V[1]; L.n = n; g.setDrawRange(0, n * 3); }
  function lodK() { return (Q.density < .5 ? 1.6 : 1) * 2 * Math.tan(60 * Math.PI / 360) / 720; }
  function pvInit() { var o = {}, i; PV = window.__NOPVS ? null : JRD.BAKE.on && JRD.BAKE.pv; JRD.BAKE.pv = null; pvS = []; if (PV) for (i = 0; i < PV.seg; i++) { T.sample((i + .5) * T.length / PV.seg, o); pvS.push({ x: o.x, z: o.z }); } }
  // 카메라가 구워 둔 눈 자리 범위 안이면 구간 번호, 아니면 -1(예전 방식)
  var pE = 0; function pvSeg(cam, s) { if (!PV) return -1; var l = T.locate(cam.x, cam.z, s), a = l.lat, h = cam.y - l.y, q = l.s, e = T.edge(q), w = l.width / 2 + 3; if (a > Math.min(e.left + 1, w) || -a > Math.min(Math.abs(e.right) + 1, w) || h < .7 || h > 7) return -1; return Math.min(PV.seg - 1, Math.floor(q / T.length * PV.seg)); }

  // 도로 어디에서도 안 보이는 삼각형을 뺀다(목록은 _test/bake/vis.js 가 미리 구해 저장). 개수가 다르면 = 세계가 바뀌었으면 건드리지 않는다
  function cull(g, key) {
    var V = JRD.BAKE.vis && JRD.BAKE.vis[key], n = g.attributes.position.count / 3, i, k, m = 0, nm; if (!V || g.index) return; if (V[0] !== n) { world.visMiss = (world.visMiss || 0) + 1; return; }
    var s = atob(V[1]), on = new Uint8Array(n); for (i = 0; i < n; i++) if (s.charCodeAt(i >> 3) >> (i & 7) & 1) { on[i] = 1; m++; }
    for (nm in g.attributes) { var A = g.attributes[nm], st = A.itemSize * 3, src = A.array, dst = new src.constructor(m * st), o = 0; for (i = 0; i < n; i++) if (on[i]) { for (k = 0; k < st; k++) dst[o++] = src[i * st + k]; } g.setAttribute(nm, new THREE.BufferAttribute(dst, A.itemSize, A.normalized)); } }
  function mkMesh(grp, B, mat, cast, lod, key) {
    if (!B.p.length) return 0; var m = new THREE.Mesh(B.build ? B.build() : B, mat); m.userData.key = key; cull(m.geometry, key); if (!m.geometry.attributes.position.count) return 0; if (window.__PVSX && lod) window.__PVSX[key] = m.geometry.attributes.position.array.slice(); if (window.__NOBAKE) lod = null; if (lod) { var sc = slim(m.geometry); if (sc) lod.push({ g: m.geometry, c: sc, k: -1, m: m, key: key, map: sc.map }); } m.receiveShadow = Q.shadows; m.castShadow = !!cast && Q.shadows; m.matrixAutoUpdate = false; m.updateMatrix(); grp.add(m); var nt = m.geometry.attributes.position.count / 3; if (mat === JRD.mat.vc || mat === JRD.mat.vcDouble) pack(m.geometry); if (lod && lod.length && lod[lod.length - 1].m === m) segs(lod[lod.length - 1]); return nt;
  }
  function buildChunk(ci) {
    var cl = W.cl, s0 = ci * cl, grp = new THREE.Group(), tris = 0, lod = [];
    var g = terrain(ci, s0, cl), tm = new THREE.Mesh(g, JRD.mat.vc); tm.receiveShadow = Q.shadows; tm.matrixAutoUpdate = false; tm.updateMatrix(); grp.add(tm); tris += g.index.count / 3;
    var ctx = { p: new JRD.Builder(), d: new JRD.Builder(), g: new JRD.Builder(), c: new JRD.Builder(), n: new JRD.Builder(), t: new JRD.TexBuilder(), tg: new JRD.TexBuilder(), sh: new JRD.Builder(), r: JRD.rng(7001 + ci * 131), s0: s0, s1: s0 + cl, ci: ci, Q: Q };
    W.ctx = ctx; if (W.city) WX.fill(ctx); else { if (JRD.WPaddy && JRD.WPaddy.fill) JRD.WPaddy.fill(ctx); if (JRD.WP) JRD.WP.fill(ctx); }
    if (!Q.shadows) { ctx.p.append(ctx.c); ctx.c = new JRD.Builder(); }
    tris += mkMesh(grp, ctx.c, JRD.mat.vc, true, lod, ci + 'c') + mkMesh(grp, ctx.p, JRD.mat.vc, false, lod, ci + 'p') + mkMesh(grp, ctx.d, JRD.mat.vcDouble, false, lod, ci + 'd') + mkMesh(grp, ctx.g, JRD.mat.glow, false, null, ci + 'g') + mkMesh(grp, ctx.t, JRD.mat.tex, false, null, ci + 't') + mkMesh(grp, ctx.tg, JRD.mat.texGlow, false, null, ci + 'q'); if (ctx.sh.p.length) { var sm = new THREE.Mesh(ctx.sh.build(), JRD.mat.shadow); sm.matrixAutoUpdate = false; sm.updateMatrix(); sm.renderOrder = 1; sm.visible = !Q.shadows; world.shMeshes.push(sm); grp.add(sm); tris += ctx.sh.p.length / 9; } W.ctx = null;
    var nm = null; if (ctx.n.p.length) { nm = new THREE.Mesh(ctx.n.build(), JRD.mat.vcDouble); nm.userData.key = ci + 'n'; cull(nm.geometry, ci + 'n'); nm.matrixAutoUpdate = false; nm.updateMatrix(); grp.add(nm); tris += nm.geometry.attributes.position.count / 3; pack(nm.geometry); } // 가까울 때만 보이는 가는 물체(전선·풀)
    T.sample(s0 + cl / 2, S); var ch = { lod: lod, near: nm, grp: grp, x: S.x, z: S.z, vis: true, tris: tris, s: s0 + cl / 2 }; chunks.push(ch); world.scene.add(grp); grp.visible = false; ch.vis = false;
  }

  var WX = null;   // 지금 코스의 도시 채우기(WCity 또는 WReal)
  world.lodPx = .7;   // 720줄 화면 기준 몇 픽셀보다 가는 것을 뺄지
  world.sun = null; world.hemi = null; world.chunks = chunks;
  world.build = function (scene, q, onProgress) {
    Q = q || JRD.Q; JRD.Q = Q; T = JRD.track; W.Q = Q; W.T = T; world.scene = scene; if (!JRD.mat.vc) JRD.initMaterials(); W.shOn = Q.name !== 'low' && !JRD.BAKE.on; world.shMeshes = [];   // 가짜 그림자는 저화질 빼고 늘 만들어 두고, 진짜 그림자가 켜져 있을 때만 숨긴다(perf.js 가 실행 중 진짜 그림자를 끄면 다시 보인다)
    if (!JRD.mat.shadow) JRD.mat.shadow = new THREE.MeshBasicMaterial({ color: 0x18201a, transparent: true, opacity: .26, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1, vertexColors: true }), JRD.mat.shadow.onBeforeCompile = function (sh) {
      sh.vertexShader = 'varying vec2 vXZ;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vXZ = position.xz;');
      sh.fragmentShader = 'varying vec2 vXZ;\nfloat hs(vec2 p) { return fract(sin(dot(p, vec2(12.99, 78.23))) * 43758.5); }\nfloat ns(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(hs(i), hs(i + vec2(1., 0.)), f.x), mix(hs(i + vec2(0., 1.)), hs(i + vec2(1., 1.)), f.x), f.y); }\n' + sh.fragmentShader.replace('#include <color_fragment>',
        'float sv = vColor.r; if (vColor.g > .5) { vec2 q = mod(vXZ, 200.); sv += (ns(q * 1.1) - .5) * .55 + (ns(q * 3.7) - .5) * .3; diffuseColor.a *= smoothstep(.06, .5, sv) * 1.12; } else diffuseColor.a *= smoothstep(0., .22, sv);'); };
    m4 = new THREE.Matrix4(); qq = new THREE.Quaternion(); ee = new THREE.Euler(); v3a = new THREE.Vector3(); v3s = new THREE.Vector3();
    WX = T.real ? JRD.WReal : JRD.WCity; W.city = T.city && !!WX; var P = JRD.PAL; col('paddy', P.paddy); col('paddyW', 0x899a70); col('grass', P.grass); col('dry', 0x7f8a52); col('floor', 0x4a5032); col('floor2', 0x463f2c); col('rock', 0x7d7262); col('grav', 0x8f8a78); col('bed', 0x77735f); col('soil', 0x8f816a); col('canopy', 0x2a3a2a); col('hay', 0x929058); col('lush', 0x557a40); col('dry2', 0x8e8e5a);
    var low = Q.density < .5, hi = Q.density > .9, near = low ? 8 : hi ? 4 : 6, far = low ? 24 : 12, lats = [], v; W.sStep = low ? 8 : hi ? 5 : 6;
    for (v = 0; v <= 36; v += near) lats.push(v); for (v = 36 + far; v <= 150; v += far) lats.push(v); var pos = lats.slice(1), neg = []; for (v = pos.length - 1; v >= 0; v--) neg.push(-pos[v]); W.lats = neg.concat(lats);
    var n = Math.max(1, Math.round(T.length / 120)); W.n = n; W.cl = T.length / n; chunks.length = 0; var idx = -1; occ = {};
    W.zones = []; var z0 = null, s; for (s = 0; s <= T.length; s += 4) { T.sample(Math.min(s, T.length - .01), S); if (!z0 || z0.zone !== S.zone) { if (z0) z0.s1 = s; z0 = { zone: S.zone, s0: s, s1: T.length }; W.zones.push(z0); } }
    var br = T.features && T.features.bridge; W.bridge = br ? { s0: br.s0, s1: br.s1 } : null;
    JRD.TREE.reset(); JRD.PLANT.reset(); pvInit(); return function step() { idx++;
      if (idx === 0) { if (W.city) WX.setup(W); if (JRD.WSky) JRD.WSky.setup(scene, Q, W); } else buildChunk(idx - 1);
      if (idx >= n) { JRD.TREE.finish(scene, Q); JRD.PLANT.finish(scene, Q); } if (onProgress) onProgress(Math.min(1, (idx + 1) / (n + 1))); return idx >= n; };
  };
  world.buildAll = function (scene, q) { var st = world.build(scene, q), g = 0; while (!st() && g++ < 9999); };
  world.update = function (camPos, s) {
    if (JRD.SURF.uni.uCam.value) JRD.SURF.uni.uCam.value.copy(camPos);   // 셰이더의 카메라 자리(꼭짓점마다 계산하지 않게)
    var lim = Q.drawDist * (world.showMul || (T && T.city ? (T.real || Q.density < .5 ? 1 : 1.15) : 1.3)) + 60, l2 = lim * lim, i, c, dx, dz, vis, sg = world.seg = pvSeg(camPos, s), lodK = world.lodPx * (Q.density < .5 ? 1.6 : 1) * 2 * Math.tan(JRD.main.get().camera.fov * Math.PI / 360) / 720; nVis = 0; nTris = 0;
    for (i = 0; i < chunks.length; i++) { c = chunks[i]; dx = c.x - camPos.x; dz = c.z - camPos.z; vis = dx * dx + dz * dz < l2; if (c.vis !== vis) { c.vis = vis; c.grp.visible = vis; } if (vis) { var jz = Math.sqrt(dx * dx + dz * dz) - W.cl * .5, gc = c.grp.children, gi; for (gi = 0; gi < gc.length; gi++) gc[gi].jz = gi ? jz : jz + 5000; nVis++; nTris += c.tris; if (c.lod.length) { var th = Math.max(0, Math.sqrt(dx * dx + dz * dz) - W.cl * .62) * lodK; for (var q = 0; q < c.lod.length; q++) { var L = c.lod[q]; if (sg < 0 || !L.st) { if (!L.m.visible) L.m.visible = true; cut(L, th); } else { var j = (sg - L.s0 + PV.seg) % PV.seg, on = j < L.st.length - 1 && L.st[j + 1] > L.st[j]; if (L.m.visible !== on) L.m.visible = on; if (on) { L.k = -1; L.g.setDrawRange(L.st[j], L.st[j + 1] - L.st[j]); } } } } if (c.near) { var nv = dx * dx + dz * dz < 12100; if (c.near.visible !== nv) c.near.visible = nv; } } }
    if (JRD.WSky) JRD.WSky.update(camPos); if (W.city) WX.update(camPos); JRD.TREE.update(JRD.main.get().camera); JRD.PLANT.update(JRD.main.get().camera); };
  // 가까운 구역부터 그린다: 청크 메쉬는 모두 원점에 있어 three 의 기본 정렬로는 앞뒤를 모른다. 가려질 건물·땅을 먼저 칠하는 낭비를 없앤다(땅은 맨 나중)
  world.sort = function (a, b) { var A = a.object.jz, B = b.object.jz; return a.groupOrder - b.groupOrder || a.renderOrder - b.renderOrder || (a.program !== b.program && a.program && b.program ? a.program.id - b.program.id : 0) || a.material.id - b.material.id || (A === undefined ? 4000 : A) - (B === undefined ? 4000 : B) || a.z - b.z || a.id - b.id; };
  world.fakeShadows = function (on) { var a = world.shMeshes || [], i; for (i = 0; i < a.length; i++) a[i].visible = on; };
  world.stats = function () { return { chunks: chunks.length, visible: nVis, tris: nTris }; };
  world.updateShadow = function (t) { if (JRD.WSky) JRD.WSky.updateShadow(t); };
})();
