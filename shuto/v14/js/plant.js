// plant.js — JRD.PLANT: 땅에 붙은 식물(풀·모·고사리·조릿대·생울타리와 철쭉의 잎 가장자리·꽃). v2.1
//   그림 1장(4×4 칸)에서 칸을 골라 십자로 세운 카드 2장(삼각형 4개)으로 그린다. 코스 전체가 InstancedMesh 1개 = 드로콜 1.
//   카메라가 2m 움직이거나 4° 돌 때만 둘레의 칸(10m 격자)을 다시 모은다. 먼 카드는 키가 0 으로 줄어들며 사라진다(튀어나오지 않게).
// 쓰기: JRD.PLANT.add(종류, x, y, z, 회전, 가로, 높이, 세로(생략=가로), 색 hex 배율(생략))
// 텍스처·밉맵·알파 처리는 tree.js 의 것을 함께 쓴다(JRD.TREE.util).
(function () {
  'use strict';
  var PL = JRD.PLANT = {}, U, Q, list = [], mesh = null, cells = null, D = null, RMAX = 0, UK = { value: 1 }, draw0 = 0, vis = [], near = function (a, b) { return a.r - b.r; }, last = { x: 1e9, z: 0, a: 0 }, CS = 10, N = 256;
  // 칸 번호, 보이는 거리(중화질 m)
  var K = PL.KIND = { grass: [0, 62], grassDry: [1, 62], flower: [2, 50], weed: [3, 40], fern: [4, 46], sasa: [5, 52], rice: [6, 60], hedge: [7, 64], azalea: [8, 56], azaleaF: [9, 56], reed: [10, 80], bed: [11, 50], crop: [12, 60], lawn: [13, 36] };

  // ───────── 그림 ─────────
  function rnd(r, a, b) { return a + (b - a) * r(); }
  // 풀잎 한 장: 밑(x) 에서 높이 h, 끝이 lean 만큼 쏠려 휜다. 밑동은 어둡고 끝은 밝다
  function blade(c, x, y, h, lean, w, col, k) { k = k || 1; var G = c.createLinearGradient(0, y, 0, y - h); G.addColorStop(0, U.rgbs(U.mul(col, .7 * k))); G.addColorStop(.4, U.rgbs(U.mul(col, .92 * k))); G.addColorStop(1, U.rgbs(U.mul(col, 1.16 * k))); c.fillStyle = G; c.beginPath(); c.moveTo(x - w, y); c.quadraticCurveTo(x - w * .7 + lean * .15, y - h * .6, x + lean, y - h); c.quadraticCurveTo(x + w * .9 + lean * .25, y - h * .5, x + w, y); c.fill(); }
  function tuft(c, r, n, h0, h1, w, c0, c1, sp, lean) { for (var ly = 0; ly < 3; ly++) for (var i = 0; i < n; i++) { var x = 128 + (r() - .5) * 2 * sp, e = 1 - Math.pow(Math.abs(x - 128) / 128, 3); blade(c, x, 258, rnd(r, h0, h1) * (.55 + .45 * e) * [1, .86, .66][ly], (r() - .5) * 2 * lean * .7 + (x - 128) * (112 - sp) / sp * .95, w * rnd(r, .7, 1.3), U.mix(c0, c1, r()), [.66, .86, 1.04][ly]); } }
  function leaves(c, r, n, f, l0, l1, wd, c0, c1) { for (var ly = 0; ly < 3; ly++) for (var i = 0; i < n; i++) { var p = f(r, ly); if (p) U.leaf(c, p[0], p[1], r() * 6.28, rnd(r, l0, l1), rnd(r, l0, l1) * wd, U.mul(U.mix(c0, c1, r()), [.5, .76, 1.06][ly] * rnd(r, .86, 1.14) * (1.1 - p[1] / 256 * .3))); } }
  function dot(c, x, y, s, col) { c.fillStyle = U.rgbs(col); c.beginPath(); c.arc(x, y, s, 0, 7); c.fill(); }
  function dome(r, ly) { var x = rnd(r, 10, 246), t = Math.sqrt(Math.max(0, 1 - Math.pow((x - 128) / 122, 2))), top = 256 - t * 226; return [x, rnd(r, top + (2 - ly) * 6, 256)]; }
  var G0 = [116, 128, 72], G1 = [160, 166, 104], H0 = [140, 134, 82], H1 = [184, 172, 116];
  var DRAW = [
    function (c, r) { tuft(c, r, 46, 120, 240, 3.4, G0, G1, 44, 46); },
    function (c, r) { tuft(c, r, 28, 100, 210, 3, G0, H0, 44, 44); tuft(c, r, 18, 120, 226, 2.5, H0, H1, 40, 50); for (var i = 0; i < 13; i++) { var x = rnd(r, 96, 160), h = rnd(r, 170, 238), l = (x - 128) * 1.7 + rnd(r, -26, 26); c.strokeStyle = U.rgbs([168, 156, 104]); c.lineWidth = 1.8; c.beginPath(); c.moveTo(x, 256); c.quadraticCurveTo(x, 256 - h * .6, x + l, 256 - h); c.stroke(); for (var k = 0; k < 9; k++) U.leaf(c, x + l * (1 - k * .06), 256 - h + k * 5, -1.5 + (k % 2 ? .5 : -.5), 10, 3, [196, 178, 128]); } },
    // 개망초: 가는 줄기 끝에 흰 꽃(노란 속)
    function (c, r) { tuft(c, r, 34, 70, 150, 3, G0, G1, 46, 38); for (var i = 0; i < 17; i++) { var x = rnd(r, 84, 172), h = rnd(r, 130, 236), l = (x - 128) * 1.2 + rnd(r, -18, 18), k; c.strokeStyle = U.rgbs([104, 124, 64]); c.lineWidth = 2; c.beginPath(); c.moveTo(x, 256); c.quadraticCurveTo(x, 256 - h * .5, x + l, 256 - h); c.stroke(); for (k = 0; k < 3; k++) { var fx = x + l + rnd(r, -16, 16), fy = 256 - h + rnd(r, -6, 16); for (var a = 0; a < 9; a++) dot(c, fx + Math.cos(a * .7) * 5, fy + Math.sin(a * .7) * 3.4, 2.1, [238, 236, 228]); dot(c, fx, fy, 2.7, [222, 186, 66]); } } },
    // 넓은 잎 잡초 + 민들레
    function (c, r) { leaves(c, r, 60, function (r, ly) { var x = rnd(r, 14, 242); return [x, 256 - rnd(r, 4, 86 - ly * 12) * (1 - Math.pow(Math.abs(x - 128) / 128, 2) * .6)]; }, 18, 36, .3, [84, 112, 56], [128, 148, 80]); tuft(c, r, 14, 60, 150, 2.6, G0, G1, 60, 34); for (var i = 0; i < 6; i++) { var x = rnd(r, 30, 226), h = rnd(r, 90, 170); c.strokeStyle = U.rgbs([124, 136, 78]); c.lineWidth = 2.4; c.beginPath(); c.moveTo(x, 256); c.lineTo(x, 256 - h); c.stroke(); dot(c, x, 256 - h, 6.5, [226, 184, 52]); dot(c, x, 254 - h, 3.5, [240, 208, 88]); } },
    // 고사리: 밑에서 활처럼 휘어 나온 잎줄기, 양쪽으로 갈래잎이 끝으로 갈수록 짧아진다
    function (c, r) { for (var ly = 0; ly < 3; ly++) for (var i = 0; i < 7; i++) { var a = -Math.PI / 2 + (i - 3) * .36 + rnd(r, -.12, .12), L = rnd(r, 150, 200) * [1, .92, .76][ly], x = 128 + rnd(r, -8, 8), y = 254, sd = Math.cos(a) >= 0 ? 1 : -1, n = 20, k, m = [.55, .8, 1.06][ly] * rnd(r, .9, 1.1), st = L / n; for (k = 0; k < n; k++) { var t = k / n; x += Math.cos(a) * st; y += Math.sin(a) * st; a += sd * .062 * (.4 + t * 1.5); if (y > 252) break; if (k < 2) continue; var pl = 34 * Math.sin(Math.PI * (.2 + t * .8)); for (var q = -1; q <= 1; q += 2) U.leaf(c, x, y, a + q * 1.15, pl, pl * .3, U.mul(U.mix([72, 104, 48], [116, 146, 72], t), m * (q < 0 ? 1.08 : .9))); } } },
    // 조릿대(笹): 넓고 뾰족한 잎이 층층이
    function (c, r) { for (var ly = 0; ly < 3; ly++) for (var i = 0; i < 46; i++) { var x = rnd(r, 24, 232), y = 256 - rnd(r, 26, 214) * (1 - Math.pow(Math.abs(x - 128) / 128, 4) * .5), a = (r() < .5 ? 0 : Math.PI) + rnd(r, -.7, .5), l = rnd(r, 38, 60), m = [.5, .78, 1.05][ly] * (1.12 - y / 256 * .3); U.leaf(c, x, y, a, l, l * .2, U.mul(U.mix([80, 112, 56], [126, 148, 80], r()), m)); if (r() < .3) { c.strokeStyle = U.rgbs(U.mul([188, 186, 134], m), .7); c.lineWidth = 1.2; c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); c.stroke(); } } },
    // 모: 30cm 간격 8포기
    function (c, r) { for (var i = 0; i < 8; i++) for (var k = 0; k < 9; k++) { var x = 16 + i * 32; blade(c, x + rnd(r, -3, 3), 257, rnd(r, 150, 246), (k - 4) * 3.6 + rnd(r, -4, 4), 1.7, U.mix([110, 146, 62], [156, 184, 92], r()), k % 2 ? .82 : 1.05); } },
    // 생울타리 윗변: 아래는 꽉 차고 위는 새순이 삐죽
    function (c, r) { leaves(c, r, 330, function (r, ly) { return [rnd(r, -4, 260), 256 - Math.pow(r(), .8) * (168 - ly * 14)]; }, 13, 22, .42, [66, 94, 48], [112, 138, 72]); for (var i = 0; i < 30; i++) { var x = rnd(r, 4, 252), h = rnd(r, 150, 226), k; for (k = 0; k < 6; k++) U.leaf(c, x + rnd(r, -4, 4), 256 - h + k * 9, -1.57 + (k % 2 ? .8 : -.8), 17, 6, U.mul([134, 160, 84], rnd(r, .85, 1.1))); } },
    function (c, r) { leaves(c, r, 330, dome, 12, 20, .42, [66, 94, 48], [114, 140, 74]); },
    function (c, r) { leaves(c, r, 260, dome, 12, 20, .42, [66, 94, 48], [108, 134, 70]); for (var ly = 0; ly < 2; ly++) for (var i = 0; i < 210; i++) { var p = dome(r, 2), m = [.8, 1.02][ly] * rnd(r, .9, 1.08), s = rnd(r, 4.4, 6.6), b = r() * 6; for (var a = 0; a < 5; a++) dot(c, p[0] + Math.cos(b + a * 1.257) * s, p[1] + Math.sin(b + a * 1.257) * s, s * .72, U.mul([206, 98, 144], m)); dot(c, p[0], p[1], s * .4, U.mul([168, 58, 104], m)); } },
    function (c, r) { tuft(c, r, 40, 150, 250, 2.6, [128, 138, 78], [176, 170, 110], 80, 44); for (var i = 0; i < 10; i++) { var x = rnd(r, 70, 186), h = rnd(r, 190, 244), l = rnd(r, -34, 34); c.strokeStyle = U.rgbs([184, 168, 122]); c.lineWidth = 1.6; c.beginPath(); c.moveTo(x, 256); c.quadraticCurveTo(x, 256 - h * .6, x + l, 256 - h); c.stroke(); for (var k = 0; k < 14; k++) U.leaf(c, x + l * (1 - k * .05), 258 - h + k * 3, 1.2 + rnd(r, -.8, .8), 13, 2.4, [206, 192, 154]); } },
    // 화단 꽃(여러 색)
    function (c, r) { leaves(c, r, 130, function (r) { return [rnd(r, 6, 250), 256 - rnd(r, 0, 120)]; }, 14, 26, .4, [70, 100, 50], [116, 142, 74]); var F = [[212, 74, 78], [236, 196, 70], [226, 222, 214], [158, 98, 182], [232, 140, 170]]; for (var i = 0; i < 60; i++) { var x = rnd(r, 10, 246), y = 256 - rnd(r, 70, 170), f = F[Math.floor(x / 52) % 5], b = r() * 6, a, s = rnd(r, 5, 7.5); for (a = 0; a < 5; a++) dot(c, x + Math.cos(b + a * 1.257) * s, y + Math.sin(b + a * 1.257) * s * .8, s * .75, U.mul(f, rnd(r, .84, 1.06))); dot(c, x, y, s * .4, [238, 208, 96]); } },
    // 밭·다 자란 벼: 빽빽한 줄
    function (c, r) { for (var ly = 0; ly < 3; ly++) for (var i = 0; i < 110; i++) blade(c, rnd(r, 0, 256), 258, rnd(r, 150, 246) * [1, .9, .74][ly], rnd(r, -34, 34), 2.8, U.mix([116, 134, 66], [160, 172, 96], r()), [.62, .84, 1.05][ly]); },
    // 잔디 새순(낮고 촘촘)
    function (c, r) { for (var ly = 0; ly < 3; ly++) for (var i = 0; i < 90; i++) { var q = (r() + r() - 1), x = 128 + q * 84; blade(c, x, 258, rnd(r, 90, 236) * (1 - q * q * .7) * [1, .85, .66][ly], q * 60 + rnd(r, -36, 36), 2.6, U.mix(G0, G1, r()), [.7, .88, 1.05][ly]); } }
  ];
  function tex() { var lo = Q.density < .5, sc = lo ? .5 : 1, S = N * sc, cv = document.createElement('canvas'); cv.width = cv.height = S * 4; var c = cv.getContext('2d', { willReadFrequently: true }), k;
    for (k = 0; k < DRAW.length; k++) { c.save(); c.scale(sc, sc); c.translate(k % 4 * N, (k >> 2) * N); c.beginPath(); c.rect(1, 1, N - 2, N - 1); c.clip(); c.lineCap = 'round'; DRAW[k](c, JRD.rng(4100 + k * 13)); c.restore(); }
    var w = cv.width, im = c.getImageData(0, 0, w, w).data, out = new Uint8Array(im.length), y; for (y = 0; y < w; y++) out.set(im.subarray((w - 1 - y) * w * 4, (w - y) * w * 4), y * w * 4);
    U.bleed(out, w, w, 4, 4); PL.canvas = cv; return U.mipTex(out, w, w, 4, 4); }

  // ───────── 배치 ─────────
  PL.reset = function () { list.length = 0; if (mesh && mesh.parent) mesh.parent.remove(mesh); mesh = cells = D = null; last.x = 1e9; PL.on = true; };
  PL.add = function (kind, x, y, z, ry, w, h, d, tint) { list.push([K[kind], x, y, z, ry || 0, w, h, d || w, tint || 0]); };
  // 재질: 땅과 같은 밝기(법선 = 위). 위에서 내려다보면 카드가 얇아지니 살짝 눕히지 않고 그대로 둔다
  function mat(t) { var m = new THREE.MeshLambertMaterial({ map: t, side: THREE.DoubleSide }); m.alphaToCoverage = true; m.extensions = { derivatives: true };
    m.onBeforeCompile = function (sh) { sh.uniforms.uK = UK; sh.vertexShader = 'uniform float uK;\nattribute vec3 iU;\n' + sh.vertexShader.replace('#include <uv_vertex>', 'vUv = iU.xy + vec2(uv.x * .242 + .004, uv.y * .244 + .003);')
        .replace('#include <begin_vertex>', 'vec3 transformed = position; { vec3 cp = -(transpose(mat3(viewMatrix)) * viewMatrix[3].xyz); float dc = distance(cp.xz, instanceMatrix[3].xz); transformed.y *= 1. - smoothstep(iU.z * uK * .72, iU.z * uK, dc); }');
      sh.fragmentShader = sh.fragmentShader.replace(/gl_FrontFacing/g, 'true').replace('#include <alphatest_fragment>', 'float aa = clamp((diffuseColor.a - .5) / max(fwidth(diffuseColor.a), .02) + .5, 0., 1.); if (aa < .06) discard; diffuseColor.a = aa;'); JRD.BAKE.patchV(sh); };
    m.customProgramCacheKey = function () { return 'plant'; }; return m; }
  PL.finish = function (scene, q) { Q = q; draw0 = Q.drawDist; UK.value = 1; U = JRD.TREE.util; if (!list.length) return; var lo = Q.density < .5, hi = Q.density > .9, rk = lo ? .5 : hi ? .95 : .75, n = list.length, i, j, key = {}, ks = [], o, g = new THREE.BufferGeometry(), p = [], u = [], nm = [];
    RMAX = 0; list.forEach(function (o) { var k = Math.floor(o[1] / CS) + ',' + Math.floor(o[3] / CS); if (!key[k]) { key[k] = []; ks.push(k); } key[k].push(o); RMAX = Math.max(RMAX, o[0][1] * rk); });
    D = { m: new Float32Array(n * 16), c: new Float32Array(n * 3), u: new Float32Array(n * 3) }; cells = []; i = 0;
    ks.forEach(function (k) { var a = key[k], s = k.split(','), c = { x: (+s[0] + .5) * CS, z: (+s[1] + .5) * CS, y: 0, i: i, n: a.length }; a.sort(function (e, f) { return f[0][1] - e[0][1]; });   // 멀리까지 보이는 것부터: 먼 칸은 앞부분만 쓴다
      a.forEach(function (o) { var cs = Math.cos(o[4]), sn = Math.sin(o[4]), M = D.m, e = i * 16, h1 = JRD.W.hash(o[1] * .77, o[3] * .39), h2 = JRD.W.hash(o[3] * .91, o[1] * .23), f = .86 + h1 * .26, T = o[8] ? JRD.W.rgb(o[8]) : [1, 1, 1], ci = o[0][0];
        M[e] = cs * o[5]; M[e + 2] = -sn * o[5]; M[e + 5] = o[6]; M[e + 8] = sn * o[7]; M[e + 10] = cs * o[7]; M[e + 12] = o[1]; M[e + 13] = o[2]; M[e + 14] = o[3]; M[e + 15] = 1;
        D.c[i * 3] = f * T[0] * (.97 + h2 * .07); D.c[i * 3 + 1] = f * T[1]; D.c[i * 3 + 2] = f * T[2] * (1.02 - h2 * .07); D.u[i * 3] = ci % 4 / 4; D.u[i * 3 + 1] = 1 - ((ci >> 2) + 1) / 4; D.u[i * 3 + 2] = o[0][1] * rk; c.y += o[2] / a.length; i++; }); cells.push(c); });
    [[.5, 0], [0, .5]].forEach(function (d) { [[-1, 0], [1, 0], [1, 1], [-1, 0], [1, 1], [-1, 1]].forEach(function (v) { p.push(d[0] * v[0], v[1], d[1] * v[0]); u.push((v[0] + 1) / 2, v[1]); nm.push(0, 1, 0); }); });
    g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nm, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2));
    // 동시에 모일 수 있는 최대 개수로 버퍼를 잡는다(칸 중심에서 본 앞쪽만이라 전체의 일부)
    var cap = 0, r2 = (RMAX + CS) * (RMAX + CS); cells.forEach(function (a) { var s = 0; cells.forEach(function (b) { var dx = a.x - b.x, dz = a.z - b.z; if (dx * dx + dz * dz < r2) s += b.n; }); cap = Math.max(cap, s); }); cap = Math.min(n, cap) + 1;
    mesh = new THREE.InstancedMesh(g, mat(tex()), cap); mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage); mesh.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(cap * 3), 3); mesh.instanceColor.setUsage(THREE.DynamicDrawUsage); mesh.ua = new THREE.InstancedBufferAttribute(new Float32Array(cap * 3), 3); mesh.ua.setUsage(THREE.DynamicDrawUsage); g.setAttribute('iU', mesh.ua);
    mesh.cap = cap; mesh.frustumCulled = false; mesh.matrixAutoUpdate = false; mesh.renderOrder = .4; mesh.count = 0; mesh.visible = false; mesh.receiveShadow = !!Q.shadows; scene.add(mesh); PL.stats = { total: n, cells: cells.length, cap: cap, shown: 0 }; list.length = 0; };
  PL.update = function (cam) { if (!mesh || !cam) return; var e = cam.matrixWorld.elements, x = e[12], z = e[14], fx = -e[8], fz = -e[10], a = Math.atan2(fx, fz), da = Math.abs(a - last.a); if (da > Math.PI) da = 6.2832 - da; var kn = Math.max(.45, Math.min(1, Q.drawDist / draw0)); if (kn !== UK.value) { UK.value = kn; last.x = 1e9; }   // 렉 보호(perf.js)가 시야를 줄이면 풀 거리도 같이 줄인다
    var dx = x - last.x, dz = z - last.z; if (dx * dx + dz * dz < 4 && da < .07) return;
    last.x = x; last.z = z; last.a = a; var l = Math.sqrt(fx * fx + fz * fz) || 1, i, c, n = 0, r, d2, kq = UK.value, lim = RMAX * kq + CS, hf = Math.tan(cam.fov * .00873) * cam.aspect, co = Math.cos(Math.min(1.5, Math.atan(hf) + .16)), A = mesh.instanceMatrix.array, B = mesh.instanceColor.array, C = mesh.ua.array; fx /= l; fz /= l;
    vis.length = 0; for (i = 0; i < cells.length; i++) { c = cells[i]; dx = c.x - x; dz = c.z - z; d2 = dx * dx + dz * dz; if (d2 > lim * lim) continue; r = Math.sqrt(d2); if (r > 18 && (dx * fx + dz * fz + 8) < r * co) continue; c.r = r; vis.push(c); }
    vis.sort(near);   // 가까운 칸부터 그려 뒤에 가려진 풀은 계산하지 않게
    for (i = 0; i < vis.length; i++) { c = vis[i]; r = c.r; var m = c.n, k; if (r > CS) while (m > 0 && D.u[(c.i + m - 1) * 3 + 2] * kq < r - CS) m--;   // 이 거리에서 안 보이는 종류(뒤쪽)는 뺀다
      if (n + m > mesh.cap) m = mesh.cap - n; if (m <= 0) continue; k = c.i * 16; var j, E = m * 16, o = n * 16; for (j = 0; j < E; j++) A[o + j] = D.m[k + j]; k = c.i * 3; E = m * 3; o = n * 3; for (j = 0; j < E; j++) { B[o + j] = D.c[k + j]; C[o + j] = D.u[k + j]; } n += m; }
    mesh.count = n; mesh.visible = n > 0; PL.stats.shown = n; if (!n) return; mesh.instanceMatrix.updateRange.count = n * 16; mesh.instanceColor.updateRange.count = mesh.ua.updateRange.count = n * 3; mesh.instanceMatrix.needsUpdate = mesh.instanceColor.needsUpdate = mesh.ua.needsUpdate = true; };

  // ───────── 묶음 도우미 ─────────
  // 낮은 생울타리·철쭉 띠: 속(잎 재질 상자) + 윗변 잎 카드. (x,z) = 가운데, ry = 길이 방향, l 길이 · w 폭 · h 높이
  PL.strip = function (B, x, y, z, ry, l, w, h, c, kind, open) { var SF = JRD.SURF.leaf, dx = Math.sin(ry) * l / 2, dz = Math.cos(ry) * l / 2; var q = JRD.WCity.oq, ax = Math.cos(ry) * w * .47, az = -Math.sin(ry) * w * .47, y1 = y + h, P = function (i, j, t) { return [x + dx * i + ax * j, t ? y1 : y - .1, z + dz * i + az * j]; }, k;   // 밑면은 안 보이므로 안 만든다. open = 양 끝도 생략(이어지는 울타리)
    B.surf(SF); q(B, c, P(-1, -1, 1), P(1, -1, 1), P(1, 1, 1), P(-1, 1, 1), 0, 1, 0); for (k = -1; k <= 1; k += 2) { q(B, c, P(-1, k, 0), P(1, k, 0), P(1, k, 1), P(-1, k, 1), ax * k, 0, az * k); if (!open) q(B, c, P(k, -1, 0), P(k, 1, 0), P(k, 1, 1), P(k, -1, 1), dx * k, 0, dz * k); } B.surf(0); if (Q0().density >= .5) PL.fringe(x - dx, y + h - .14, z - dz, x + dx, y + h - .14, z + dz, .3, w * 1.14, kind || 'hedge', 0, .9); };
  function Q0() { return JRD.W.Q; }
  // 선을 따라 잎 가장자리: 생울타리 윗변·앞면
  PL.fringe = function (ax, ay, az, bx, by, bz, h, t, kind, tint, step) { var dx = bx - ax, dz = bz - az, l = Math.sqrt(dx * dx + dz * dz); if (l < .2) return; var n = Math.max(1, Math.round(l / (step || 1.1))), ry = Math.atan2(-dz, dx), i; for (i = 0; i < n; i++) { var q = (i + .5) / n; PL.add(kind || 'hedge', ax + dx * q, ay + (by - ay) * q, az + dz * q, ry, l / n * 1.16, h * (.85 + JRD.W.hash(ax + i * 1.7, az) * .3), t, tint); } };
})();
