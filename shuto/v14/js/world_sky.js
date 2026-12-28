// world_sky.js — JRD.WSky: 안개·조명·그림자·하늘돔·태양·구름·먼 산·먼 바닥·강물/다리 / JRD.WPaddy: 논 구역(논·두렁·수로·전봇대·비닐하우스·창고)
(function () {
  var WS = JRD.WSky = {}, WP = JRD.WPaddy = {}, W, T, Q, sky, water, waterMid, sunDir = null, ssx, ssy, shTmp, rt = null, up = null;
  function sm(t) { t = t < 0 ? 0 : t > 1 ? 1 : t; return t * t * (3 - 2 * t); }
  WS.setup = function (scene, q, w) {
    W = w; T = JRD.track; Q = q; var P = JRD.PAL, i, j;
    // 안개 = 하늘 지평선 색(대기 원근). main.js 는 scene.fog 가 이미 있으면 그대로 쓰고 near/far 만 비율로 줄인다.
    var FOG = T.city ? 0xb9c4ca : P.fog, HAZE = 0xc9d3d5;   // FOG = 산기슭·시가지 밑동 색(backdrop.js 가 맞춘다), HAZE = 하늘 지평선
    scene.fog = new THREE.Fog(FOG, Q.drawDist * .2, Q.drawDist); scene.background = new THREE.Color(FOG);
    // 늦은 오후: 해는 따뜻한 색, 그늘(반구광)은 위가 푸르고 아래(땅 반사)는 누런 갈색. 해:그늘 ≈ 2:1 — 그림자 없는 화질에서 그늘 면이 너무 검지도 평평하지도 않게.
    var hemi = JRD.world.hemi = JRD.BAKE.on ? new THREE.HemisphereLight(0xd6e1ee, 0xb4aca0, 1.02) : new THREE.HemisphereLight(P.hemiSky, P.hemiGround, .74); scene.add(hemi);
    var sun = JRD.world.sun = new THREE.DirectionalLight(JRD.BAKE.on ? 0xffe2b4 : 0xffdeae, JRD.BAKE.on ? .8 : .82); scene.add(sun); scene.add(sun.target);
    var EL = JRD.BAKE.el * Math.PI / 180; sunDir = new THREE.Vector3(-.7071 * Math.cos(EL), Math.sin(EL), .7071 * Math.cos(EL)).normalize();   // 구운 그림자와 같은 해 높이
    sun.position.copy(sunDir).multiplyScalar(120);
    if (Q.shadows) { sun.castShadow = true; var sc = sun.shadow.camera; sc.left = sc.bottom = -45; sc.right = sc.top = 45; sc.near = 1; sc.far = 260; sc.updateProjectionMatrix();
      sun.shadow.mapSize.set(Q.shadowSize, Q.shadowSize); sun.shadow.bias = -.0006; sun.shadow.normalBias = .04;
      rt = new THREE.Vector3().crossVectors(new THREE.Vector3(0, 1, 0), sunDir).normalize(); up = new THREE.Vector3().crossVectors(sunDir, rt).normalize(); shTmp = new THREE.Vector3(); }
    // 하늘 그룹(카메라를 따라다니고 깊이 무시 → 먼 산도 시차 없이 무한원)
    sky = new THREE.Group(); sky.frustumCulled = false; var R = 100;
    var top = W.rgb(P.skyTop), hor = W.rgb(P.skyHorizon), fg = W.rgb(HAZE), warm = W.rgb(0xeee0c8), glo = W.rgb(0xfff4e0), mid = W.rgb(0x9ab8d6);
    // 하늘색(방향 → rgb): 안개색 지평선 → 뿌연 연청 → 중간 하늘 → 천정 파랑, 해 쪽 지평선은 따뜻하게, 해 주변은 밝게 번짐
    function skyCol(x, y, z, o) { var e = y, t = e < 0 ? 0 : sm(e / .8), a = e < .07 ? sm(e / .07) : 1, k, c = o || [0, 0, 0];
      for (k = 0; k < 3; k++) { var hz = e < 0 ? fg[k] : fg[k] + (hor[k] - fg[k]) * a, m1 = hz + (mid[k] - hz) * sm(t * 2.2); c[k] = m1 + (top[k] - m1) * sm((t - .3) / .7); }
      var d = Math.max(0, x * sunDir.x + y * sunDir.y + z * sunDir.z), w1 = Math.pow(d, 3) * (1 - sm(e / .55)) * .45, w2 = Math.pow(d, 18) * .55;
      for (k = 0; k < 3; k++) { c[k] += (warm[k] - c[k]) * w1; c[k] += (glo[k] - c[k]) * w2; } return c; }
    WS.skyCol = skyCol;
    var dg = new THREE.SphereGeometry(R, 40, 20), pa = dg.attributes.position, ca = new Float32Array(pa.count * 3), sc3 = [0, 0, 0];
    for (i = 0; i < pa.count; i++) { skyCol(pa.getX(i) / R, pa.getY(i) / R, pa.getZ(i) / R, sc3); ca[i * 3] = sc3[0]; ca[i * 3 + 1] = sc3[1]; ca[i * 3 + 2] = sc3[2]; }
    dg.setAttribute('color', new THREE.BufferAttribute(ca, 3));
    var sm1 = new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide, depthWrite: false, fog: false });
    // 하늘은 불투명한 것이 다 그려진 뒤, 가장 먼 깊이로 그린다(건물 뒤 하늘을 칠하지 않는다). 순서는 그대로 하늘 → 해 → 구름 → 산
    function add(geo, order, mat) { var m = new THREE.Mesh(geo, mat || sm1); JRD.BACK.far(m.material); m.renderOrder = 200 + order; m.frustumCulled = false; m.matrixAutoUpdate = true; sky.add(m); return m; }
    add(dg, -100);
    // 해 번짐(넓고 옅게) + 해: 카메라를 보는 원판, 정점 알파
    var cp = [], cc = [], X1 = new THREE.Vector3().crossVectors(new THREE.Vector3(0, 1, 0), sunDir).normalize(), Y1 = new THREE.Vector3().crossVectors(sunDir, X1), v3 = new THREE.Vector3();
    [[22, .32, 0xfff6e6], [7, .6, 0xfffaf0], [2.6, 1, 0xfffdf6]].forEach(function (q) { var c = W.rgb(q[2]), n = 16; function v(k, f, a) { var t = k / n * 6.2832; v3.copy(sunDir).multiplyScalar(R * .955).addScaledVector(X1, Math.cos(t) * q[0] * f).addScaledVector(Y1, Math.sin(t) * q[0] * f); cp.push(v3.x, v3.y, v3.z); cc.push(c[0], c[1], c[2], a); }
      for (i = 0; i < n; i++) { v(0, 0, q[1]); v(i, .55, q[1]); v(i + 1, .55, q[1]); v(i, .55, q[1]); v(i, 1, 0); v(i + 1, 1, 0); v(i, .55, q[1]); v(i + 1, 1, 0); v(i + 1, .55, q[1]); } });
    var cg = new THREE.BufferGeometry(); cg.setAttribute('position', new THREE.Float32BufferAttribute(cp, 3)); cg.setAttribute('color', new THREE.Float32BufferAttribute(cc, 4));
    add(cg, -99.8, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide, depthWrite: false, fog: false, transparent: false, blending: THREE.CustomBlending, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendEquation: THREE.AddEquation }));
    JRD.BACK.make(add, { low: Q.density < .5, city: !!W.city, fog: W.rgb(FOG), sun: sunDir, sky: skyCol });   // 산·시가지·구름
    scene.add(sky);
    // 큰 바닥(지형 가장자리 바깥) — 안개에 묻힘
    var minY = 1e9, s, so = {}; for (s = 0; s < T.length; s += 20) { T.sample(s, so); minY = Math.min(minY, so.y); } W.baseY = W.city ? -4.7 : minY - 1.5;
    var gb = new JRD.Builder(); if (!W.city) gb.surf(JRD.SURF.field); var gc = W.city ? 0x86888b : W.mixHex(JRD.PAL.grass, JRD.PAL.fog, .3); W.quad(gb, gc, -4000, W.baseY, 4000, 4000, W.baseY, 4000, 4000, W.baseY, -4000, -4000, W.baseY, -4000);
    var gm = new THREE.Mesh(gb.build(), JRD.mat.vc); gm.receiveShadow = false; scene.add(gm);
    if (T.real) {} else if (W.city) JRD.WCity.water(scene); else setupRiver(scene);
  };
  function setupRiver(scene) {
    var br = W.bridge; W.carve = null; W.waterY = null; if (!br) return; var mid = (br.s0 + br.s1) / 2, S = {}; T.sample(mid, S); var half = (br.s1 - br.s0) / 2, Dep = 5.5, xm = S.x, zm = S.z, tx = S.tx, tz = S.tz, nx = S.nx, nz = S.nz, y0 = S.y;
    var FR = T.features.river; WS.rv = { x: xm, z: zm, tx: tx, tz: tz, nx: nx, nz: nz, half: half, bhalf: half, y: y0, w: S.width, reach: 170 };
    if (FR) { W.carve = null; W.waterY = FR.y; Object.assign(WS.rv, { x: FR.x, z: FR.z, tx: FR.tx, tz: FR.tz, nx: FR.nx, nz: FR.nz, half: FR.halfWidth, y: y0, dep: FR.depth, reach: FR.reach }); xm = FR.x; zm = FR.z; tx = FR.tx; tz = FR.tz; nx = FR.nx; nz = FR.nz; half = FR.halfWidth + 6; }
    else if (T.groundY(xm, zm) < y0 - 2) { W.waterY = T.groundY(xm, zm) + 1.4; WS.rv.dep = y0 - T.groundY(xm, zm); } // 트랙이 이미 강바닥을 파 둠
    else { WS.rv.dep = Dep; W.waterY = y0 - Dep + 1.5;
      W.carve = function (x, z) { var dx = x - xm, dz = z - zm, u = Math.abs(dx * tx + dz * tz), v = Math.abs(dx * nx + dz * nz); if (u > half + 14 || v > 170) return 0;
        var corr = u < half ? 1 : 0, tap = u < half ? 1 : 1 - (u - half) / 14, tt = sm((v - 4) / 6), a = corr * (1 - tt) + tap * tt; return Dep * a * (v < 130 ? 1 : 1 - sm((v - 130) / 40)); }; }
    var wb = new THREE.BufferGeometry(), hu = half + 12, hv = WS.rv.reach, y = W.waterY, c = [[-1, -1], [1, -1], [1, 1], [-1, 1]], pp = [], k;
    for (k = 0; k < 4; k++) pp.push(xm + tx * hu * c[k][0] + nx * hv * c[k][1], y, zm + tz * hu * c[k][0] + nz * hv * c[k][1]);
    var P = [0, 1, 2, 0, 2, 3], pos = []; for (k = 0; k < 6; k++) pos.push(pp[P[k] * 3], pp[P[k] * 3 + 1], pp[P[k] * 3 + 2]);
    wb.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); wb.setAttribute('normal', new THREE.Float32BufferAttribute([0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0], 3)); wb.computeBoundingSphere();
    // 법선 방향 보정: 위를 보도록 감기
    var m = new THREE.Mesh(JRD.SURF.waterGeo(wb), JRD.mat.water); m.receiveShadow = false; scene.add(m); water = m;
  }
  WS.update = function (cam) { if (!sky) return; sky.position.copy(cam);
    if (water) { var dx = cam.x - WS.rv.x, dz = cam.z - WS.rv.z; water.visible = dx * dx + dz * dz < (Q.drawDist + 100) * (Q.drawDist + 100); } };
  WS.updateShadow = function (t) { var sun = JRD.world.sun; if (!sun || !Q.shadows) return; var texel = 90 / Q.shadowSize, a = t.dot(rt), b = t.dot(up);
    shTmp.copy(t).addScaledVector(rt, Math.round(a / texel) * texel - a).addScaledVector(up, Math.round(b / texel) * texel - b);
    sun.target.position.copy(shTmp); sun.position.copy(shTmp).addScaledVector(sunDir, 120); sun.target.updateMatrixWorld(); };

  // ── 논 구역(초여름, 모내기 직후) ──
  // 한 칸 = 길 따라 26m × 폭 COLW. 물 댄 논은 glass 재질(하늘 반사) + 은은한 초록 세로 띠(멀면 반사에 묻혀 사라진다) + 가까운 칸에만 모 포기. 칸마다 높이가 다른 계단논.
  var PL = 26, COLW = [22, 25, 28, 28], CELLS = {}, CK = null;
  // 칸 계산(world_props 의 inPaddy 도 이것을 쓴다): [{l0,l1(중심선에서 절댓값), cx,cz,y,lo,hl,hw,c,ds}]
  WP.cells = function (a, side) { W = JRD.W; T = JRD.track; Q = W.Q; if (CK !== W.zones) { CK = W.zones; CELLS = {}; } var key = a * 2 + (side > 0 ? 1 : 0); if (CELLS[key]) return CELLS[key]; var out = CELLS[key] = [], S = {}, sc = a * PL + PL / 2, br = W.bridge, mid = br ? (br.s0 + br.s1) / 2 : -1e9, nc = Q.density < .9 ? 3 : 4, c, k, P5 = [[-1, -1], [1, -1], [1, 1], [-1, 1], [0, 0]];
    T.sample(sc, S); if (S.zone !== 'paddy' && !(S.zone === 'river' && Math.abs(sc - mid) > 120)) return out; var lane = a % 4 === 0 ? 1.7 : 0, lat0 = S.width / 2 + 3.3; // 4칸마다 농로(폭 3)
    for (c = 0; c < nc; c++) { var cw = COLW[c] + (W.hash(a >> 1, c * 3 + side) - .5) * 4, latc = side * (lat0 + cw / 2), l0 = lat0, ok = true, y1 = -1e9, y0 = 1e9, hl = (PL - 1.2) / 2 - lane; lat0 += cw + 1.1; var cx = S.x + S.nx * latc + S.tx * lane, cz = S.z + S.nz * latc + S.tz * lane;
      for (k = 0; k < 5; k++) { var qx = cx + S.tx * P5[k][0] * hl + S.nx * P5[k][1] * cw / 2, qz = cz + S.tz * P5[k][0] * hl + S.nz * P5[k][1] * cw / 2; if (!W.far(qx, qz, 0, 1.0)) { ok = false; break; } var qy = W.gy(qx, qz); y1 = Math.max(y1, qy); y0 = Math.min(y0, qy); }
      if (ok && y1 - y0 <= (c ? 1.7 : .75)) out.push({ l0: l0, l1: lat0, cx: cx, cz: cz, y: y1 + .07, lo: y0, hl: hl, hw: cw / 2, c: c, cw: cw, latc: latc }); } return out; };
  // 두렁: 윗면(풀) + 양 옆면(흙·풀). 중심 (x,z), 방향 (ux,uz), 길이 2*hl, 폭 w, 높이 y0~y1
  function levee(B, x, z, ux, uz, hl, w, y0, y1, gr) { if (gr) for (var gi = -hl; gi < hl; gi += gr) { var gh = W.hash(x + gi, z), gk = W.hash(z, x + gi * 1.3), gs = (gh - .5) * w * .7; JRD.PLANT.add(gk < .45 ? 'grass' : gk < .72 ? 'lawn' : gk < .92 ? 'grassDry' : 'flower', x + ux * gi + uz * gs, y1 - .04, z + uz * gi - ux * gs, gh * 6, .42 + gk * .26, .26 + gh * .2); } var nx = uz, nz = -ux, c = W.mixHex(0x7d8d4c, 0x8f8a5c, W.noise(x / 30, z / 30) * .8), a = w * .32, b = w * .5, sf = JRD.SURF, ax = x - ux * hl, az = z - uz * hl, bx = x + ux * hl, bz = z + uz * hl, k; B.surf(sf.grass); up4(B, c, ax - nx * a, y1, az - nz * a, bx - nx * a, y1, bz - nz * a, bx + nx * a, y1, bz + nz * a, ax + nx * a, y1, az + nz * a); var tall = y1 - y0 > .75; if (!tall) B.surf(sf.soil);
    for (k = -1; k <= 1; k += 2) out4(B, tall ? W.mixHex(c, 0x6d8044, .5) : 0x7f7658, ax + nx * a * k, y1, az + nz * a * k, bx + nx * a * k, y1, bz + nz * a * k, bx + nx * b * k, y0, bz + nz * b * k, ax + nx * b * k, y0, az + nz * b * k, nx * k, nz * k); B.surf(0); }
  function up4(B, c, ax, ay, az, bx, by, bz, cx, cy, cz, dx, dy, dz) { if ((bz - az) * (cx - ax) - (bx - ax) * (cz - az) > 0) W.quad(B, c, ax, ay, az, bx, by, bz, cx, cy, cz, dx, dy, dz); else W.quad(B, c, ax, ay, az, dx, dy, dz, cx, cy, cz, bx, by, bz); }
  function out4(B, c, ax, ay, az, bx, by, bz, cx, cy, cz, dx, dy, dz, wx, wz) { var ux = bx - ax, uy = by - ay, uz = bz - az, vx = cx - ax, vy = cy - ay, vz = cz - az; if ((uy * vz - uz * vy) * wx + (ux * vy - uy * vx) * wz >= 0) W.quad(B, c, ax, ay, az, bx, by, bz, cx, cy, cz, dx, dy, dz); else W.quad(B, c, ax, ay, az, dx, dy, dz, cx, cy, cz, bx, by, bz); }
  WP.fill = function (ctx) {
    W = JRD.W; T = JRD.track; Q = ctx.Q; var p = ctx.p, a0 = Math.ceil(ctx.s0 / PL), a, side, i, j, S = {}, TPL = JRD.WP && JRD.WP.TP ? JRD.WP.TP() : null, low = Q.density < .5, sf = JRD.SURF, br = W.bridge, mid = br ? (br.s0 + br.s1) / 2 : -1e9, rail = function (x, z, r) { return JRD.WRail && JRD.WRail.hit(x, z, r); };
    for (a = a0; a * PL < ctx.s1; a++) { var sc = a * PL + PL / 2; T.sample(sc, S); if (S.zone !== 'paddy' && !(S.zone === 'river' && Math.abs(sc - mid) > 120)) continue;
      var tx = S.tx, tz = S.tz, nx = S.nx, nz = S.nz, w2 = S.width / 2, ry = Math.atan2(tx, tz);
      // 용수로(오른쪽): 콘크리트 U자 + 물
      if (S.zone === 'paddy') for (i = 0; i < PL; i += 6.5) { var Pd = W.P(a * PL + i + 3, -(w2 + 2.0)); if (!W.far(Pd.x, Pd.z, .5, .2)) continue; p.surf(sf.concrete); for (j = -1; j <= 1; j += 2) { p.box(.16, .5, 6.6, 0xbdbab1, Pd.x + Pd.nx * .42 * j, Pd.y - .1, Pd.z + Pd.nz * .42 * j, Pd.ry); } p.surf(sf.water); up4(p, 0x5c6458, Pd.x + Pd.nx * .36 - Pd.tx * 3.3, Pd.y + .03, Pd.z + Pd.nz * .36 - Pd.tz * 3.3, Pd.x + Pd.nx * .36 + Pd.tx * 3.3, Pd.y + .03, Pd.z + Pd.nz * .36 + Pd.tz * 3.3, Pd.x - Pd.nx * .36 + Pd.tx * 3.3, Pd.y + .03, Pd.z - Pd.nz * .36 + Pd.tz * 3.3, Pd.x - Pd.nx * .36 - Pd.tx * 3.3, Pd.y + .03, Pd.z - Pd.nz * .36 - Pd.tz * 3.3); p.surf(0); }
      for (side = -1; side <= 1; side += 2) { var CL = WP.cells(a, side), q, done = 0; for (q = 0; q < CL.length; q++) { var e = CL[q], cx = e.cx, cz = e.cz, hl = e.hl, hw = e.hw, y = e.y, cw = e.cw, c = e.c; if (W.occupied(cx, cz, c ? 6 : 1.5)) continue; var hsh = W.hash(a * 1.3 + side, c * 5.1), x0 = cx, z0 = cz;
        var C4 = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(function (v) { return [cx + tx * v[0] * hl + nx * v[1] * hw, cz + tz * v[0] * hl + nz * v[1] * hw]; }), plane = function (B, col, yy) { up4(B, col, C4[0][0], yy, C4[0][1], C4[1][0], yy, C4[1][1], C4[2][0], yy, C4[2][1], C4[3][0], yy, C4[3][1]); };
        if (hsh < .06 && c > 0 && TPL && W.take(cx, cz, 7, 3)) { p.surf(sf.soil); plane(p, 0x9a8d72, y); p.surf(0); W.stamp(p, TPL.shed[Math.abs(a + c) % 3], cx, y, cz, Math.atan2(-side * nx, -side * nz), 1); continue; }
        var kind = c === 0 ? W.hash((a >> 1) * 2.9, 7 + side) * .8 : W.hash((a >> 1) * 2.9, c * 1.7 + side), yl = y + .2, y0 = Math.min(e.lo - .1, y - .15);
        if (kind < .72) { p.surf(sf.rice); plane(p, W.mixHex(0x6b6652, 0x767a62, W.noise(cx / 40, cz / 40)), y); p.surf(0); // 물 댄 논: 흙탕물빛 + 하늘 반사 + 비스듬히 볼수록 모가 덮는다(surf.js rice)
          if (c < (Q.density > .9 ? 2 : 1)) { var su = low ? 2.4 : c ? 2.4 : 1.2, cs = low ? 3.6 : 2.4, u, vv, ra = Math.atan2(-nz, nx); for (u = -hl + 1.2; u < hl - .4; u += su) for (vv = -hw + cs / 2; vv < hw - .5; vv += cs) JRD.PLANT.add('rice', cx + tx * u + nx * vv, y - .01, cz + tz * u + nz * vv, ra, cs * 1.02, .3, 2.4); } }   // 모: 30cm 간격 포기 줄
        else { var gold = kind > .9, hh = gold ? .62 : .32, col = gold ? 0xbfa35c : kind > .82 ? 0x7f8f52 : 0x7b9c46; p.surf(sf.grass); plane(p, col, y + hh - .08); if (c === 0) { var u2, v3; for (u2 = -hl + 1; u2 < hl; u2 += low ? 4 : 1.7) for (v3 = -hw + 1; v3 < hw; v3 += low ? 4 : 2) JRD.PLANT.add('crop', cx + tx * u2 + nx * v3, y + hh - .12, cz + tz * u2 + nz * v3, Math.atan2(-nz, nx) + W.hash(u2, v3) * .5, 2.2, .24, 1.9, gold ? 0xffd08a : 0); } yl = y + .22; p.surf(sf.leaf); for (i = 0; i < 4; i++) { var A = C4[i], Bb = C4[(i + 1) % 4], mx = (A[0] + Bb[0]) / 2 - cx, mz = (A[1] + Bb[1]) / 2 - cz; out4(p, JRD.shade(col, .82), A[0], y + hh, A[1], Bb[0], y + hh, Bb[1], Bb[0], y - .1, Bb[1], A[0], y - .1, A[1], mx, mz); } p.surf(0); } // 자란 벼 · 풀 · 보리(麦秋)
        var gr0 = c === 0 ? (low ? 2.6 : .8) : c === 1 && !low ? 1.6 : 0; levee(p, cx + tx * (hl + .5), cz + tz * (hl + .5), nx, nz, hw + 1, 1.3, y0, yl, gr0); levee(p, cx - tx * (hl + .5), cz - tz * (hl + .5), nx, nz, hw + 1, 1.3, y0, yl, gr0); levee(p, cx + nx * side * (hw + .5), cz + nz * side * (hw + .5), tx, tz, hl + .6, 1.3, y0, yl, gr0); if (!done || low) levee(p, cx - nx * side * (hw + .5), cz - nz * side * (hw + .5), tx, tz, hl + .6, 1.3, y0, yl, gr0); done = low ? 0 : e.y > (CL[q + 1] ? CL[q + 1].y : 0) - .1 ? 1 : 0;
        if (c === 0 && !low) { var vx = cx - nx * side * (hw + .1) + tx * hl * .8, vz = cz - nz * side * (hw + .1) + tz * hl * .8; ctx.n.box(.16, .5, .16, 0xc9c6bd, vx, yl + .1, vz); ctx.n.box(.3, .05, .05, 0x3f78b8, vx, yl + .4, vz, ry); } // 급수 밸브(給水栓)
        if (TPL && kind < .72 && !low) { if (hsh > .62 && c < 2) { for (i = 0; i < (hsh > .8 ? 2 : 1); i++) W.stamp(p, TPL.egret, cx + tx * hl * (.3 - i * .35) - nx * side * hw * .3, y, cz + tz * hl * (.3 - i * .35) - nz * side * hw * .3, hsh * 60 + i * 2, 1); } // 백로
          else if (c === 0 && ((a * 7 + (side > 0 ? 3 : 0)) % 23 === 4)) W.stamp(p, TPL.taue, cx + tx * hl * .2, y - .1, cz + tz * hl * .2, ry, 1); } } // 이앙기
        // 농로(4칸마다): 자갈길 + 가운데 풀
        if (a % 4 === 0 && CL.length) { var u, X = [], lat, sR = a * PL + 1.4; for (u = 0; u <= 8; u++) { lat = side * (w2 + .4 + u * 9.5); var Pq = W.P(sR, lat), near = CL[Math.min(CL.length - 1, Math.max(0, Math.floor((u * 9.5 - 3) / 25)))]; X.push([Pq.x, u < 1 ? Pq.y + .06 : Math.max(Pq.y + .1, near.y + .1), Pq.z]); if (u && (!W.far(Pq.x, Pq.z, 0, .8) || rail(Pq.x, Pq.z, 1) || W.occupied(Pq.x, Pq.z, 1))) { X.pop(); break; } }
          for (u = 0; u < X.length - 1; u++) { var A1 = X[u], B1 = X[u + 1]; p.surf(sf.soil); [[-1.45, -.3, 0xa79c86], [.3, 1.45, 0xa79c86], [-.3, .3, 0x7d8d4c]].forEach(function (v) { up4(p, v[2], A1[0] + tx * v[0], A1[1], A1[2] + tz * v[0], B1[0] + tx * v[0], B1[1], B1[2] + tz * v[0], B1[0] + tx * v[1], B1[1], B1[2] + tz * v[1], A1[0] + tx * v[1], A1[1], A1[2] + tz * v[1]); }); for (i = -1; i <= 1; i += 2) out4(p, 0x7f7f52, A1[0] + tx * 1.45 * i, A1[1], A1[2] + tz * 1.45 * i, B1[0] + tx * 1.45 * i, B1[1], B1[2] + tz * 1.45 * i, B1[0] + tx * 2 * i, B1[1] - .7, B1[2] + tz * 2 * i, A1[0] + tx * 2 * i, A1[1] - .4, A1[2] + tz * 2 * i, tx * i, tz * i); p.surf(0); } } } }
  };
  // 풀잎 한 장(양면 재질용): 아래 어둡고 끝이 밝다. 법선은 해와 직각인 수평(앞뒤 어느 쪽에서 봐도 밝기가 같다) + 밝기 보정
  function blade(B, c, ax, ay, az, bx, by, bz, cx, cy, cz) { var k = W.rgb(c); B.p.push(ax, ay, az, bx, by, bz, cx, cy, cz); B.n.push(.7071, 0, .7071, .7071, 0, .7071, .7071, 0, .7071); B.c.push(k[0] * 1.2, k[1] * 1.2, k[2] * 1.2, k[0] * 1.2, k[1] * 1.2, k[2] * 1.2, k[0] * 1.9, k[1] * 1.9, k[2] * 1.8); }
  WP.blade = blade;
})();
