// skyline.js (수도고 새 엔진 v3) — 자료(구운 도시 872 × 572 m) 밖 먼 시가지 띠: 낮은 상자 건물 + 몇몇 고층(시부야·신주쿠·롯폰기·산겐자야 캐럿타워 자리).
// 그리기 1번(한 덩어리). 빛은 고정(해 쪽 면은 주황 햇빛, 나머지는 하늘빛), 먼 만큼 하늘 그림의 지평선 색으로 안개가 낀다. 깜빡임·반짝임 없음.
// 깊이: 도시 모양보다 항상 뒤(0.9995~1 사이)에 두고, 그 안에서는 거리 차례로 가린다. 카메라 먼 면(900 m) 밖이어도 보인다.
(function () {
  var SH = JRD.SHUTO, CI = JRD.CITY; if (!SH || !CI) return;
  var BX0 = -566 - 120, BX1 = 306 + 120, BZ0 = -91 - 120, BZ1 = 481 + 120;   // 자료 네모 + 120 m 여유(그 안에는 세우지 않는다)
  function inside(x, z, m) { return x > BX0 - m && x < BX1 + m && z > BZ0 - m && z < BZ1 + m; }
  var boxes = [];
  function build() {
    var r = JRD.rng(9061), P = [], N = [], C = [], A = [], I = [], B = boxes = [];
    // 상자 하나: 가운데(x,z), 반폭(w,d), 회전 a, 바닥 y0, 꼭대기 y1, 색, 켜진 창 비율
    function box(x, z, w, d, a, y0, y1, col, lit) { if (JRD.SCALE && Math.hypot(x + 130, z - 195) < 1500 && y1 < 90) y1 = 28 + (y1 - 28) * JRD.SCALE.k; B.push([x, z, w, d, a, y0, y1, col, lit]); }
    function tower(x, z, w, d, a, h, col, lit, kind) {
      var g = 28; box(x, z, w, d, a, -25, g + h * (kind === 1 ? .78 : 1), col, lit);
      if (kind === 1) box(x, z, w * .72, d * .72, a, g + h * .78, g + h, col, lit);                                    // 꼭대기가 좁아지는 탑
      if (kind === 2) { box(x - Math.cos(a) * w * .5, z - Math.sin(a) * w * .5, w * .42, d * .9, a, g + h * .80, g + h, col, lit); box(x + Math.cos(a) * w * .5, z + Math.sin(a) * w * .5, w * .42, d * .9, a, g + h * .80, g + h * .96, col, lit); }   // 쌍둥이 머리(도청)
      if (kind === 3) box(x, z, w * .25, d * .25, a, g + h, g + h + h * .12, col, lit);                                  // 꼭대기 기계실
    }
    var GREY = [[.62, .62, .63], [.55, .56, .58], [.68, .66, .62], [.50, .52, .56], [.60, .58, .55], [.70, .70, .70], [.46, .48, .50]];
    function pick() { return GREY[(r() * GREY.length) | 0]; }
    // 1) 낮은 시가지 띠(자료 둘레 150~1100 m): 4~12층
    var n = 0, t;
    for (t = 0; t < 6000 && n < 900; t++) {
      var ang = r() * Math.PI * 2, rad = 470 + Math.pow(r(), 1.5) * 1500, x = -130 + Math.cos(ang) * rad * 1.25, z = 195 + Math.sin(ang) * rad;
      if (inside(x, z, 0)) continue; var w = 9 + r() * 16, d = 8 + r() * 14, h = 6 + Math.pow(r(), 1.8) * 24 + (r() < .02 ? 34 : 0);
      box(x, z, w, d, r() * .5 - .25 + (r() < .5 ? 0 : Math.PI / 2), -25, 28 + h, pick(), r() < .5 ? r() * .5 : 0); n++;
    }
    // 2) 맨션·사무동(15~25층) 드문드문
    for (t = 0, n = 0; t < 2000 && n < 120; t++) {
      var a2 = r() * Math.PI * 2, rd = 700 + r() * 1800, x2 = -130 + Math.cos(a2) * rd * 1.2, z2 = 195 + Math.sin(a2) * rd;
      if (inside(x2, z2, 60)) continue; tower(x2, z2, 12 + r() * 12, 10 + r() * 10, r() * .6 - .3, 32 + r() * 36, pick(), r() * .35, r() < .3 ? 3 : 0); n++;
    }
    // 2-1) 해 쪽(고가가 달리는 서남서) 띠: 실루엣이 겹쳐 보이게 중층을 조금 더
    for (t = 0, n = 0; t < 2000 && n < 60; t++) {
      var a3 = Math.atan2(SH.sun[2], SH.sun[0]) + (r() - .5) * 1.3, rd3 = 650 + r() * 2200, x3 = -130 + Math.cos(a3) * rd3, z3 = 195 + Math.sin(a3) * rd3;
      if (inside(x3, z3, 60)) continue; tower(x3, z3, 10 + r() * 14, 9 + r() * 12, r() * .6 - .3, 24 + Math.pow(r(), 2) * 75, pick(), r() * .3, r() < .35 ? 3 : r() < .5 ? 1 : 0); n++;
    }
    // 3) 이름 있는 고층(실제 방향과 대략의 거리, 북 = -z, 동 = +x)
    var LM = [
      [-1290, 760, 24, 22, .35, 124, [.66, .58, .50], .2, 1],          // 산겐자야 캐럿타워(서남서, 고가가 향하는 쪽)
      [-1180, 700, 14, 12, .3, 58, [.60, .60, .60], .1, 0], [-1360, 640, 16, 12, .2, 66, [.56, .58, .60], .1, 3],
      [470, 40, 30, 28, .1, 230, [.52, .58, .64], .25, 1],             // 시부야 스크램블 스퀘어(동)
      [560, -40, 26, 22, .2, 183, [.50, .55, .60], .2, 3],             // 히카리에
      [470, 260, 22, 20, -.1, 180, [.70, .70, .70], .2, 0],            // 시부야 스트림
      [700, 1350, 26, 22, .0, 167, [.66, .60, .54], .2, 1],            // 에비스 가든 플레이스 타워(남동)
      [2500, -700, 34, 30, .3, 238, [.44, .48, .54], .2, 1],           // 롯폰기 힐스(동북동)
      [2900, -1150, 30, 30, .2, 248, [.56, .60, .64], .2, 3],          // 도쿄 미드타운
      [-120, -3150, 52, 30, 0, 243, [.70, .68, .64], .15, 2],          // 도청(신주쿠, 북)
      [-260, -3000, 34, 34, .1, 235, [.50, .54, .58], .15, 1],         // 파크타워
      [60, -3300, 26, 26, 0, 204, [.48, .56, .62], .15, 1],            // 코쿤타워
      [120, -3500, 30, 30, 0, 223, [.60, .62, .64], .15, 3], [-40, -3550, 28, 26, .1, 210, [.54, .56, .60], .15, 0], [260, -3300, 26, 26, 0, 200, [.64, .64, .64], .15, 0],
      [-420, -3250, 30, 26, .2, 190, [.58, .58, .58], .15, 3], [330, -3600, 28, 28, 0, 180, [.66, .62, .58], .15, 0],
      [-1900, 1700, 26, 22, .4, 150, [.62, .62, .62], .1, 3], [-2300, 1500, 22, 22, .3, 135, [.58, .58, .60], .1, 1]   // 먼 남서(후타코타마가와 쪽)
    ];
    LM.forEach(function (q) { tower(q[0], q[1], q[2], q[3], q[4], q[5], q[6], q[7], q[8]); });
    // 가까운 것부터 그린다: 가려질 먼 상자의 화소는 깊이 검사에서 걸러져 칠하지 않는다
    B.sort(function (p, q) { return (p[0] + 130) * (p[0] + 130) + (p[1] - 195) * (p[1] - 195) - (q[0] + 130) * (q[0] + 130) - (q[1] - 195) * (q[1] - 195); });
    B.forEach(function (b) {
      var x = b[0], z = b[1], w = b[2], d = b[3], ca = Math.cos(b[4]), sa = Math.sin(b[4]), y0 = b[5], y1 = b[6], col = b[7], k = r() * .12 - .06;
      var c = [[-w, -d], [w, -d], [w, d], [-w, d]].map(function (p) { return [x + p[0] * ca - p[1] * sa, z + p[0] * sa + p[1] * ca]; }), e, cc = [col[0] + k, col[1] + k, col[2] + k];
      function quad(a, b2, c2, d2, nx, ny, nz) { var o = P.length / 3; [a, b2, c2, d2].forEach(function (v) { P.push(v[0], v[1], v[2]); N.push(nx, ny, nz); C.push(cc[0], cc[1], cc[2]); A.push(b[8]); }); I.push(o, o + 1, o + 2, o, o + 2, o + 3); }
      for (e = 0; e < 4; e++) { var p0 = c[e], p1 = c[(e + 1) % 4], nx = p1[1] - p0[1], nz = -(p1[0] - p0[0]), l = Math.hypot(nx, nz); nx /= l; nz /= l;
        if ((p0[0] + p1[0]) / 2 * nx - x * nx + ((p0[1] + p1[1]) / 2 - z) * nz < 0) { nx = -nx; nz = -nz; }
        // 바깥을 보는 감기(앞면만 그린다)
        quad([p0[0], y0, p0[1]], [p0[0], y1, p0[1]], [p1[0], y1, p1[1]], [p1[0], y0, p1[1]], nx, 0, nz); }
      quad([c[0][0], y1, c[0][1]], [c[3][0], y1, c[3][1]], [c[2][0], y1, c[2][1]], [c[1][0], y1, c[1][1]], 0, 1, 0);
    });
    var g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setAttribute('lit', new THREE.Float32BufferAttribute(A, 1));
    g.setIndex(P.length / 3 > 65535 ? new THREE.Uint32BufferAttribute(I, 1) : new THREE.Uint16BufferAttribute(I, 1)); return g;
  }
  function fixWinding(g) {   // 면의 감기를 법선에 맞춘다(뒷면 버리기가 바르게 되게)
    var P = g.attributes.position.array, Nn = g.attributes.normal.array, I = g.index.array, t;
    for (t = 0; t < I.length; t += 3) { var a = I[t] * 3, b = I[t + 1] * 3, c = I[t + 2] * 3, ux = P[b] - P[a], uy = P[b + 1] - P[a + 1], uz = P[b + 2] - P[a + 2], vx = P[c] - P[a], vy = P[c + 1] - P[a + 1], vz = P[c + 2] - P[a + 2], nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
      if (nx * Nn[a] + ny * Nn[a + 1] + nz * Nn[a + 2] < 0) { var s = I[t + 1]; I[t + 1] = I[t + 2]; I[t + 2] = s; } }
  }
  var VS = ['\n#ifdef LITE\nvarying vec3 vH;\n#endif', 'attribute float lit; varying vec3 vW, vN, vC; varying float vL; uniform sampler2D skT; varying vec3 vA;',
    'void main() { vW = position; vN = normal; vC = color; vL = lit;',
    ' { vec3 d = normalize(vec3(normal.x, .35, normal.z)); float el = asin(clamp(d.y, -1., 1.)) * .63662; vec3 k = textureLod(skT, vec2(atan(d.x, -d.z) * .159155, clamp(.125 + el * .875, .003, .997)), 3.).rgb; vA = k * k; }',
    '\n#ifdef LITE\n { vec3 V = normalize(position - cameraPosition), d = normalize(vec3(V.x, max(V.y, 0.) * .5 + .012, V.z)); float el = asin(clamp(d.y, -1., 1.)) * .63662; vH = textureLod(skT, vec2(atan(d.x, -d.z) * .159155, clamp(.125 + el * .875, .003, .997)), 3.).rgb; }\n#endif',
    ' vec4 p = projectionMatrix * viewMatrix * vec4(position, 1.);',
    ' float d = length(position - cameraPosition); p.z = (.999 + .001 * clamp((d - 300.) / 5000., 0., 1.)) * p.w; gl_Position = p; }'].join('\n');
  var FS = ['\n#ifdef LITE\nvarying vec3 vH;\n#endif', 'uniform sampler2D skT; uniform vec3 sun; varying vec3 vW, vN, vC; varying float vL; varying vec3 vA;',
    'vec3 sky(vec3 d) { float el = asin(clamp(d.y, -1., 1.)) * .63662; return texture2DLodEXT(skT, vec2(atan(d.x, -d.z) * .159155, clamp(.125 + el * .875, .003, .997)), 3.).rgb; }',
    'void main() { vec3 V = vW - cameraPosition; float dist = length(V); V /= dist; vec3 N = normalize(vN), S = normalize(sun);',
    ' vec3 a = vC * vC; float nl = max(0., dot(N, S));',
    ' vec3 amb = vA;',   // 벽이 보는 하늘빛은 꼭짓점에서
    ' vec3 c = a * (amb * .26 + vec3(.075, .075, .12) + vec3(1.25, .62, .28) * nl);',
    // 창 줄(층 3.6 m × 칸 3 m): 화면에서 한 칸이 작아지기 전에 흐려지게(먼 곳 깜빡임 없음). 해 등진 면에는 켜진 방 빛이 조금
    ' if (abs(N.y) < .5) { vec2 q = vec2(dot(vW.xz, vec2(-N.z, N.x)) / 3., vW.y / 3.6), fw = fwidth(q); float fd = 1. - smoothstep(.18, .45, max(fw.x, fw.y)); vec2 f = abs(fract(q) - .5); float win = smoothstep(.36, .30, f.x) * smoothstep(.34, .26, f.y);',
    '  c *= 1. - .30 * win * fd - .12 * (1. - fd); float on = vL * (1. - nl * 2.); if (on > 0.) c += vec3(.20, .12, .05) * on * mix(.35, win, fd); }',
    ' c = max(c, 0.); c /= 1. + .2 * c * c; c = sqrt(c);',
    // 안개: 하늘 그림의 지평선 색(그 방향). 멀수록, 낮을수록(땅 쪽 연무), 해 쪽일수록 짙다
    '\n#ifdef LITE\n vec3 hz = vH;\n#else\n vec3 hz = sky(normalize(vec3(V.x, max(V.y, 0.) * .5 + .012, V.z)));\n#endif\n float sg = pow(max(dot(V, S), 0.), 6.);',
    ' float f = 1. - exp(-dist / (1900. - 700. * sg)); f = f + (1. - f) * .35 * exp(-max(vW.y - 30., 0.) / 40.); f = min(.96, f * .9 + .04);',
    ' gl_FragColor = vec4(mix(c, hz, f), 1.); }'].join('\n');
  // v11 lite: 먼 시가지를 방위 8조각으로 나눠 보는 쪽만 그린다(깊이를 셰이더에서 눌러 쓰므로 three 의 화면 밖 거르기는 못 쓴다)
  function sectors(group, mesh) {
    var g = mesh.geometry, P = g.attributes.position.array, I = g.index.array, S = [], k, t;
    for (k = 0; k < 16; k++) S.push([]);
    for (t = 0; t < I.length; t += 3) { var x = P[I[t] * 3] + 130, z = P[I[t] * 3 + 2] - 195; S[Math.floor((Math.atan2(z, x) / (2 * Math.PI) + .5) * 16) % 16].push(I[t], I[t + 1], I[t + 2]); }
    var list = S.filter(function (a) { return a.length; }).map(function (a) { var s = new THREE.BufferGeometry(), n, x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (n in g.attributes) s.setAttribute(n, g.attributes[n]); s.setIndex(new THREE.BufferAttribute(g.attributes.position.count > 65535 ? new Uint32Array(a) : new Uint16Array(a), 1));
      a.forEach(function (i) { x0 = Math.min(x0, P[i * 3]); x1 = Math.max(x1, P[i * 3]); z0 = Math.min(z0, P[i * 3 + 2]); z1 = Math.max(z1, P[i * 3 + 2]); });
      var c = new THREE.Mesh(s, mesh.material); c.frustumCulled = false; c.matrixAutoUpdate = false; c.renderOrder = 49; c.name = 'skyline'; c.userData = { x: (x0 + x1) / 2, z: (z0 + z1) / 2, r: Math.hypot(x1 - x0, z1 - z0) / 2 }; group.add(c); return c; });
    group.remove(mesh);
    var W = JRD.world, up = W.update; W.update = function (cam) { up.apply(W, arguments); var C = JRD.main.get().camera, e = C.matrixWorld.elements, fx = -e[8], fz = -e[10], fl = Math.hypot(fx, fz) || 1, half = Math.atan(Math.tan(C.fov * Math.PI / 360) * C.aspect) + .15, i;
      for (i = 0; i < list.length; i++) { var u = list[i].userData, dx = u.x - cam.x, dz = u.z - cam.z, d = Math.hypot(dx, dz); list[i].visible = d <= u.r || Math.acos(Math.max(-1, Math.min(1, (dx * fx + dz * fz) / d / fl))) - Math.asin(u.r / d) < half; } };
  }
  // v12 lite 저화질: 먼 시가지를 하늘 그림에 한 번 그려 넣는다(그릴 때 비용 0). 보는 자리는 구간 가운데 고가 위
  function paint(group, U) {
    var sky = group.children.filter(function (o) { return o.renderOrder === 50 && o.material.uniforms && o.material.uniforms.skT; })[0], im = U.sk.value.image;
    if (!sky || !im || !im.width) return false;
    var W = im.width, H = im.height, c = document.createElement('canvas'), x, hzRow, i; c.width = W; c.height = H; x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(im, 0, 0);
    hzRow = x.getImageData(0, Math.round(H * .866), W, 1).data; build();
    for (i = boxes.length - 1; i >= 0; i--) {
      var b = boxes[i], ca = Math.cos(b[4]), sa = Math.sin(b[4]), dx = b[0] + 130, dz = b[1] - 195, dist = Math.hypot(dx, dz), a0 = Math.atan2(dx, -dz), lo = 0, hi = 0;
      [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(function (p) { var px = dx + p[0] * b[2] * ca - p[1] * b[3] * sa, pz = dz + p[0] * b[2] * sa + p[1] * b[3] * ca, d = Math.atan2(px, -pz) - a0; d = Math.atan2(Math.sin(d), Math.cos(d)); lo = Math.min(lo, d); hi = Math.max(hi, d); });
      var row = function (y) { return H * (1 - .125 - Math.atan2(y - 40, dist) / (Math.PI / 2) * .875); }, u = ((a0 / (2 * Math.PI)) % 1 + 1) % 1, k = (u * W | 0) * 4, f = Math.min(.95, 1 - Math.exp(-dist / 1500) + .2), col = b[7], rgb = [0, 1, 2].map(function (j) { return Math.round(col[j] * [128, 100, 112][j] * (1 - f) + hzRow[k + j] * f); });
      x.fillStyle = 'rgb(' + rgb.join(',') + ')'; var xa = (u + lo / (2 * Math.PI)) * W, wd = Math.max(1, (hi - lo) / (2 * Math.PI) * W), top = row(b[6]), hh = row(10) - top; if (hh <= 0) continue;
      x.fillRect(xa, top, wd, hh); if (xa < 0) x.fillRect(xa + W, top, wd, hh); if (xa + wd > W) x.fillRect(xa - W, top, wd, hh);
    }
    var t = U.sk.value.clone(); t.image = c; t.needsUpdate = true; sky.material.uniforms.skT = { value: t }; return true;
  }
  var on0 = CI.onBuilt;
  CI.onBuilt = function (group, parts, U) {
    if (on0) on0.apply(this, arguments);
    if (JRD.LITE_DRAW && JRD.Q.name === 'low' && paint(group, U)) return;
    var g = build(); fixWinding(g);
    var d = JRD.LITE ? '#define LITE\n' : '', m = new THREE.ShaderMaterial({ uniforms: { skT: U.sk, sun: U.sun }, vertexShader: d + VS, fragmentShader: d + FS, vertexColors: true, extensions: { derivatives: true, shaderTextureLOD: true }, fog: false, depthWrite: true, depthTest: true });
    var mesh = new THREE.Mesh(g, m); mesh.frustumCulled = false; mesh.matrixAutoUpdate = false; mesh.renderOrder = 49; mesh.name = 'skyline'; group.add(mesh); SH.skyline = mesh;
    if (JRD.LITE_DRAW) sectors(group, mesh);
  };
})();
