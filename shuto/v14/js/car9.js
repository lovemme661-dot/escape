// car9.js — M9 자동차: car9_data.js(tools/car_bl.py)의 모양 + 차 전용 재질. JRD.makeCar 계약은 carskin_make.js 와 같다.
//   드로콜: 차체 1(도장·플라스틱·고무·램프 속·번호판·바퀴까지 재질 번호로) + 유리 1. 바퀴 각·켜진 등은 carpaint 처럼 modelMatrix 맨 아랫줄에 싣는다.
(function () {
  'use strict';
  var D = JRD.CAR9DATA; if (!D || !JRD.CARP || window.__NOCAR9) return;
  var oldMake = JRD.makeCar, geoC = {}, matC = {}, glassM = null, plateT = null, blobM = null, PI = Math.PI;
  function bytes(s) { var b = atob(s), a = new Uint8Array(b.length); for (var i = 0; i < b.length; i++) a[i] = b.charCodeAt(i); return a; }
  // 번호판 그림(가상 지명): 0 흰(자가용) 1 초록(영업용) 2 노랑(경차)
  function plates() {
    var c = document.createElement('canvas'), x = c.getContext('2d'); c.width = 256; c.height = 384;
    [['#eeeee6', '#1d5a3c', '緑川 500', 'さ 12-34'], ['#1f6b45', '#f2f2ea', '緑川 500', 'あ 56-78'], ['#e8c21c', '#1c1c1c', '緑川 580', 'く 30-92']].forEach(function (p, i) {
      var y = i * 128; x.fillStyle = p[0]; x.fillRect(0, y, 256, 128); x.strokeStyle = p[1]; x.lineWidth = 3; x.strokeRect(6, y + 6, 244, 116); x.fillStyle = p[1]; x.textAlign = 'center'; x.textBaseline = 'middle';
      var f = '"Noto Sans JP","Noto Sans CJK JP","Yu Gothic","Malgun Gothic",sans-serif'; x.font = '700 32px ' + f; x.fillText(p[2], 128, y + 32); x.font = '700 62px ' + f; x.fillText(p[3], 128, y + 86);
      x.fillStyle = '#8d9096'; x.beginPath(); x.arc(30, y + 30, 5, 0, 7); x.arc(226, y + 30, 5, 0, 7); x.fill(); });
    var t = new THREE.CanvasTexture(c); t.anisotropy = 4; return t;
  }
  function decode(M, d, type) {
    var n = M.n, p16 = new Int16Array(bytes(M.p).buffer), oc = new Int8Array(bytes(M.o).buffer), ex = bytes(M.e), P = new Float32Array(n * 3), N = new Float32Array(n * 3), K = new Float32Array(n * 2), Wh = new Float32Array(n * 3), UV = new Float32Array(n * 2), i, q = 0;
    var row = type === 'taxi' || type === 'truck' ? 1 : type === 'kei' || type === 'keitruck' ? 2 : 0;
    for (i = 0; i < n; i++) {
      for (var k = 0; k < 3; k++) P[i * 3 + k] = p16[i * 3 + k] / 4096;
      var u = oc[i * 2] / 127, v = oc[i * 2 + 1] / 127, z = 1 - Math.abs(u) - Math.abs(v); if (z < 0) { var t = (1 - Math.abs(v)) * (u >= 0 ? 1 : -1); v = (1 - Math.abs(u)) * (v >= 0 ? 1 : -1); u = t; }
      var L = Math.hypot(u, v, z) || 1; N[i * 3] = u / L; N[i * 3 + 1] = v / L; N[i * 3 + 2] = z / L;
      var m = ex[i * 3], a = ex[i * 3 + 1] / 255; K[i * 2] = m; K[i * 2 + 1] = a * a;
      var w = ex[i * 3 + 2]; if (w) { Wh[i * 3] = d.R; Wh[i * 3 + 1] = d.ax[w === 1 || w === 3 ? 0 : d.ax.length - 1]; Wh[i * 3 + 2] = w; }
      if (m === 18) { var c = q++ % 4; UV[i * 2] = c === 1 || c === 2 ? 1 : 0; UV[i * 2 + 1] = 1 - (row + (c < 2 ? 1 : 0)) / 3; }
    }
    var ib = bytes(M.i), I = new Uint16Array(M.ni), at = 0, prev = 0;
    for (i = 0; i < M.ni; i++) { var s = 0, val = 0, b; do { b = ib[at++]; val |= (b & 127) << s; s += 7; } while (b & 128); prev += (val & 1) ? -((val + 1) >> 1) : (val >> 1); I[i] = prev; }
    var g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 3)); g.setAttribute('km', new THREE.BufferAttribute(K, 2)); g.setAttribute('wh', new THREE.BufferAttribute(Wh, 3)); g.setAttribute('uv', new THREE.BufferAttribute(UV, 2)); g.setIndex(new THREE.BufferAttribute(I, 1));
    g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, d.H / 2, 0), d.L * .62); g.boundingBox = new THREE.Box3(new THREE.Vector3(-d.W / 2, 0, -d.L / 2), new THREE.Vector3(d.W / 2, d.H, d.L / 2)); g.userData.fit = true; return g;
  }
  // ───── 운전석 실내(시점 3에서만 그린다. 차체와 같은 드로콜) ─────
  function cockpit(g) {
    var P = [], N = [], K = [], W = [], I = [], base = g.attributes.position.count, V3 = THREE.Vector3;
    // 격자 면: f(i, j) → [x, y, z]. 법선은 계산하고 toward(눈 쪽 점)를 향하게 뒤집는다
    function grid(ni, nj, f, m, toward, wh) {
      var o = base + P.length / 3, i, j, pts = [], nr = [];
      for (i = 0; i <= ni; i++) for (j = 0; j <= nj; j++) pts.push(new V3().fromArray(f(i, j)));
      var at = function (i, j) { return pts[i * (nj + 1) + j]; };
      for (i = 0; i <= ni; i++) for (j = 0; j <= nj; j++) {
        var du = at(Math.min(ni, i + 1), j).clone().sub(at(Math.max(0, i - 1), j)), dv = at(i, Math.min(nj, j + 1)).clone().sub(at(i, Math.max(0, j - 1))), n = du.cross(dv).normalize(), p = at(i, j);
        var t = typeof toward === 'function' ? toward(i, j, p) : new V3().fromArray(toward).sub(p); if (n.dot(t) < 0) n.negate();
        nr.push(n); P.push(p.x, p.y, p.z); N.push(n.x, n.y, n.z); K.push(m, 1); W.push(wh ? wh[0] : 0, wh ? wh[1] : 0, wh ? wh[2] : 0);
      }
      for (i = 0; i < ni; i++) for (j = 0; j < nj; j++) {
        var a = i * (nj + 1) + j, b = a + nj + 1, q = [a, b, b + 1, a, b + 1, a + 1];
        for (var t3 = 0; t3 < 6; t3 += 3) { var A = pts[q[t3]], B = pts[q[t3 + 1]], C = pts[q[t3 + 2]], fn = B.clone().sub(A).cross(C.clone().sub(A)); if (fn.lengthSq() < 1e-12) continue;
          if (fn.dot(nr[q[t3]]) < 0) I.push(o + q[t3], o + q[t3 + 2], o + q[t3 + 1]); else I.push(o + q[t3], o + q[t3 + 1], o + q[t3 + 2]); }
      }
    }
    var EYE = [.34, 1.18, .29];
    // 길쭉한 막대·고리: path 점들을 따라 타원 단면
    function tube(path, ra, rb, n, m, wh) {
      grid(path.length - 1, n, function (i, k) { var p = new V3().fromArray(path[i]), t = new V3().fromArray(path[Math.min(path.length - 1, i + 1)]).sub(new V3().fromArray(path[Math.max(0, i - 1)])).normalize();
        var a = new V3().fromArray(EYE).sub(p); a.addScaledVector(t, -a.dot(t)).normalize(); var b = t.clone().cross(a), q = k / n * PI * 2; return p.addScaledVector(b, Math.cos(q) * ra).addScaledVector(a, Math.sin(q) * rb).toArray(); }, m,
        function (i, k, p) { return p.clone().sub(new V3().fromArray(path[i])); }, wh);
    }
    // 1) 대시보드: 앞유리 밑(가운데가 앞으로 볼록) → 윗면 → 둥근 턱 → 앞면 → 바닥. 양 끝은 문까지
    var prof = [[0, .915], [.22, .935], [.55, .955], [.85, .962], [1, .952], [1.06, .930], [1.03, .895]], XW = .89, NX = 22;
    grid(NX, prof.length - 1, function (i, j) { var x = -XW + 2 * XW * i / NX, far = -.93 + .14 * Math.pow(x / .86, 2), t = prof[j][0]; return [x, prof[j][1] - .012 * Math.pow(x / XW, 6), far + (-.42 - far) * t]; }, 34, [0, 3, 0]);
    grid(NX, 3, function (i, j) { var x = -XW + 2 * XW * i / NX, q = [[-.402, .895], [-.40, .80], [-.45, .62], [-.62, .20]][j]; return [x, q[1] - .012 * Math.pow(x / XW, 6), q[0]]; }, 37, EYE);
    // 2) 계기판 덮개(둥근 챙) + 그 아래 계기
    grid(16, 5, function (i, j) { var u = i / 16 * 2 - 1, h = Math.pow(Math.max(0, 1 - u * u * u * u), .5), t = [0, .3, .62, .86, 1, .99][j]; return [.34 + u * .215, .935 + h * ([.02, .052, .064, .056, .042, .028][j]) - (j === 5 ? .004 : 0), -.55 + .24 * t]; }, 34, [.34, 3, 0]);
    grid(16, 1, function (i, j) { var u = i / 16 * 2 - 1, h = Math.pow(Math.max(0, 1 - u * u * u * u), .5); return [.34 + u * .205, j ? .945 + h * .030 : .835, -.355]; }, 36, EYE);
    [-.092, .092].forEach(function (dx) {
      var cx = .34 + dx, cy = .905;
      grid(20, 1, function (i, j) { var a = PI * (1.25 - 1.5 * i / 20), r = j ? .060 : .0562; return [cx + r * Math.cos(a), cy + r * Math.sin(a), -.353]; }, 38, EYE);
      for (var k = 0; k < 7; k++) { var a = PI * (1.25 - 1.5 * k / 6); grid(1, 1, function (i, j) { var r = i ? .052 : .040, w = (j - .5) * .004; return [cx + r * Math.cos(a) - w * Math.sin(a), cy + r * Math.sin(a) + w * Math.cos(a), -.352]; }, 38, EYE); }
      var b = dx < 0 ? PI * 1.02 : PI * .72; grid(1, 1, function (i, j) { var r = i ? .044 : .006, w = (j - .5) * (i ? .002 : .006); return [cx + r * Math.cos(b) - w * Math.sin(b), cy + r * Math.sin(b) + w * Math.cos(b), -.350]; }, 38, EYE);
    });
    // 3) 둥근 핸들(32각): 뒤로 22° 누운 고리 + 안쪽 바늘땀 + 살 3개 + 가운데 판
    var HC = [.34, .795, -.20], R = .185, ct = .9287, st = .3709, wh = [HC[1], HC[2], 5];
    function hp(a, r, lift) { var x = r * Math.sin(a), y = r * Math.cos(a); return [HC[0] + x, HC[1] + y * ct + lift * st, HC[2] - y * st + lift * ct]; }
    function ring(r, lift) { var o = []; for (var i = 0; i <= 32; i++) o.push(hp(i / 32 * PI * 2, r, lift)); return o; }
    tube(ring(R, 0), .017, .019, 6, 35, wh);
    tube(ring(R - .0125, .0150), .0017, .0017, 3, 39, wh);
    [PI / 2 + .12, -PI / 2 - .12, PI].forEach(function (a) { tube([hp(a, .045, -.022), hp(a, .11, -.012), hp(a, R - .008, 0)], a === PI ? .024 : .020, .010, 6, 35, wh); });
    grid(20, 3, function (i, j) { var a = i / 20 * PI * 2, r = [0, .045, .068, .074][j]; return hp(a, r * (1 + .12 * Math.abs(Math.sin(a))), [.012, .008, -.004, -.04][j]); }, 35, EYE, wh);
    tube([hp(0, 0, -.04), [HC[0], .76, -.40]], .035, .035, 8, 37);
    // 4) 가운데 화면(꺼진 유리)
    function slab(cx, cy, cz, w, h, yaw, r, m, lift) { var c = Math.cos(yaw), s = Math.sin(yaw);
      grid(16, 1, function (i, j) { var a = i / 16 * 2 - 1, x = a * w / 2, e = Math.abs(x) - (w / 2 - r), hh = h / 2 - (e > 0 ? r - Math.sqrt(Math.max(0, r * r - e * e)) : 0); return [cx + x * c + lift * s, cy + (j ? hh : -hh), cz - x * s + lift * c]; }, m, EYE); }
    slab(-.01, .978, -.50, .270, .112, .22, .018, 37, 0); slab(-.01, .978, -.50, .254, .096, .22, .011, 36, .004);
    tube([[-.012, .945, -.515], [-.012, .975, -.515]], .03, .008, 6, 37);
    // 5) A필러(오른쪽은 가깝고 왼쪽은 멀다) + 지붕 앞단 + 천장
    tube([[.95, .89, -.82], [.945, 1.06, -.62], [.925, 1.28, -.36], [.86, 1.50, -.10]], .028, .026, 8, 37);
    tube([[-.89, .89, -.82], [-.67, 1.16, -.60], [-.48, 1.36, -.44], [-.25, 1.53, -.27]], .022, .022, 8, 37);
    var roof = [[-.13, 1.432, 0], [-.11, 1.458, 0], [.05, 1.50, 0], [.75, 1.56, 0]];
    grid(16, 3, function (i, j) { var u = i / 16 * 2 - 1; return [u * .90, roof[j][1] - .045 * u * u * u * u, roof[j][0] + .05 * u * u]; }, 37, [0, .9, .6]);
    // 6) 룸미러
    slab(-.02, 1.40, -.36, .178, .056, .40, .024, 37, 0); slab(-.02, 1.40, -.36, .164, .044, .40, .019, 40, .004);
    tube([[-.02, 1.42, -.375], [-.038, 1.545, -.27]], .009, .009, 6, 37);
    // 7) 양쪽 문 안쪽 판·창턱, 바닥
    [-1, 1].forEach(function (sd) {
      var z = [-.82, -.5, -.1, .4, 1.1];
      grid(z.length - 1, 3, function (i, j) { var q = [[.86, .20], [.85, .80], [.852, .925], [.90, .935]][j]; return [sd * q[0], q[1], z[i]]; }, 37, [0, 1.2, 0]);
      tube([[sd * .865, .925, -.80], [sd * .862, .93, -.1], [sd * .862, .93, 1.1]], .018, .018, 6, 34);
    });
    grid(1, 1, function (i, j) { return [i ? .9 : -.9, .20, j ? 1.1 : -.65]; }, 37, [0, 2, 0]);

    [-1, 1].forEach(function (sd) { tube([[sd * .86, .925, -.66], [sd * .915, .955, -.645], [sd * .975, .975, -.635]], .022, .016, 6, 37); });
    var mz = -.569; tube([[.905, .979, mz], [1.077, .979, mz], [1.082, 1.063, mz], [.900, 1.063, mz], [.905, .979, mz]], .006, .006, 4, 37);   // 문 거울 테두리
    var seam = []; for (var q = 0; q <= 14; q++) { var sx = -.86 + 1.72 * q / 14, far = -.93 + .14 * Math.pow(sx / .86, 2); seam.push([sx, .958 - .012 * Math.pow(sx / XW, 6), far + (-.42 - far) * .55]); }
    tube(seam, .0035, .0035, 3, 37);
    [-.62, -.12, .02, .70].forEach(function (vx) { slab(vx, .835, -.392, .115, .050, 0, .012, 34, 0); slab(vx, .835, -.392, .098, .034, 0, .006, 36, .003); });
    var A = g.attributes, add = function (name, arr, size) { var old = A[name].array, a = new Float32Array(old.length + arr.length); a.set(old); a.set(arr, old.length); g.setAttribute(name, new THREE.BufferAttribute(a, size)); };
    var ix = g.index.array, all = new Uint16Array(ix.length + I.length); all.set(ix); all.set(I, ix.length);
    add('position', P, 3); add('normal', N, 3); add('km', K, 2); add('wh', W, 3); add('uv', new Array(P.length / 3 * 2).fill(0), 2);
    g.setIndex(new THREE.BufferAttribute(all, 1)); g.userData.kitTris = I.length / 3; return I.length;
  }
  // 등 자리(번짐용): 가까운 모양의 등 꼭짓점 평균
  function lampAt(g, a, b, mats) { var p = g.attributes.position.array, k = g.attributes.km.array, x = 0, y = 0, z = 0, n = 0, ix = g.index.array; for (var j = a; j < b; j++) { var i = ix[j]; if (mats.indexOf(k[i * 2]) >= 0 && Math.abs(p[i * 3]) > .3) { x += Math.abs(p[i * 3]); y += p[i * 3 + 1]; z += p[i * 3 + 2]; n++; } } return n ? [x / n, y / n, z / n] : null; }
  function shape(type) {
    var c = geoC[type]; if (c) return c; var d = D[type]; c = geoC[type] = { d: d, B: decode(d.B, d, type), G: d.G ? decode(d.G, d, type) : null }; if (type === 'player') c.kit = cockpit(c.B);
    var r = d.rb[0]; c.h = lampAt(c.B, r[0], r[0] + r[1], [11, 12, 27, 28]); c.b = lampAt(c.B, r[0], r[0] + r[1], [13, 14]); return c;
  }

  // ───── 재질 ─────
  var VS = ['in vec2 km; in vec3 wh;', 'out vec3 vP, vN, vL; out vec2 vU; out float vAO; flat out int vM; flat out float vB; flat out vec3 vE, vO;',
    'void main() { vec3 p = position, n = normal; mat4 M = modelMatrix;',
    ' if (wh.z > 4.5) { float a = clamp(M[1][3] * 6., -2.6, 2.6), c = cos(a), s = sin(a); vec3 ax = vec3(0., .3709, .9287), o = vec3(.34, wh.xy), q = p - o; p = o + q * c + cross(ax, q) * s + ax * dot(ax, q) * (1. - c); n = n * c + cross(ax, n) * s + ax * dot(ax, n) * (1. - c); }',
    ' else if (wh.z > .5) { float x0 = sign(p.x) * M[2][3]; if (wh.z < 2.5) { float a = M[0][3], c = cos(a), s = sin(a); vec2 q = p.yz - wh.xy; p.yz = vec2(q.x * c - q.y * s, q.x * s + q.y * c) + wh.xy; n.yz = vec2(n.y * c - n.z * s, n.y * s + n.z * c); }',
    '  if (abs(wh.z - 2.) > .5 && wh.z < 3.5) { float a = M[1][3], c = cos(a), s = sin(a); vec2 q = vec2(p.x - x0, p.z - wh.y); p.x = q.x * c + q.y * s + x0; p.z = -q.x * s + q.y * c + wh.y; n.xz = vec2(n.x * c + n.z * s, -n.x * s + n.z * c); } }',
    ' mat3 R = mat3(M); vec3 w = R * p + M[3].xyz; vP = w; vN = R * n; vL = position; vU = uv; vAO = km.y; vM = int(km.x + .5); vB = floor((M[3][3] - 1.) * .5 + .5); vO = M[3].xyz; vE = transpose(R) * (cameraPosition - M[3].xyz);',
    ' gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.);', ' if ((vB >= 16. && (vM == 8 || vM == 9)) || (vM >= 34 && vB < 32.) || (vM == 2 && vB >= 32.)) gl_Position = vec4(2., 2., 2., 1.); }'].join('\n');
  function frag(glass, night) {
    return ['precision highp float; precision highp int;', JRD.LITE ? '#define LITE' : '', night ? '#define NIGHT' : '', glass ? '#define GLASS' : '',
      'uniform sampler2D bkT, skT, nlT, plT, dkW; uniform vec4 bkM, fog, hl, rd, rn, dkWM; uniform vec2 bkY; uniform vec3 sun, sunC, ambC, fogC, paint; uniform vec4 uBr[4]; uniform vec3 uBc[4]; uniform float useDk;',
      'in vec3 vP, vN, vL; in vec2 vU; in float vAO; flat in int vM; flat in float vB; flat in vec3 vE, vO; out vec4 o;',
      // 하늘 파노라마(city.js 의 sky 와 같은 자리). 지평선 띠가 어깨선을 따라 넓게 흐르도록 높이를 조금 늘여 읽는다
      'vec3 sky(vec3 d, float lod) { float y = clamp(d.y * 1.25, -1., 1.), el = y * (.66 + .34 * y * y); vec3 c = textureLod(skT, vec2(atan(d.x, -d.z) * .159155, clamp(.125 + max(el, .004) * .875, .003, .997)), lod).rgb; return c * c; }',
      // 비침: 하늘 + 길 양옆의 낮은 어두운 건물 띠 하나 + 어두운 노면. 잘게 갈라진 조각 없음
      'vec3 env(vec3 R, float lod, float soft) { vec3 c = sky(R, lod); float side = smoothstep(.25, .85, abs(dot(R.xz, rn.xy)));',
      ' float wall = side * (1. - smoothstep(.065 - soft, .11 + soft, R.y)); vec3 wc = vec3(.060, .050, .052) * (ambC * 1.6 + sunC * .25); c = mix(c, wc, wall * .92);',
      ' vec3 g = mix(vec3(.22, .13, .085), vec3(.050, .048, .050), smoothstep(-.02, -.30, R.y)) * (ambC * .7 + sunC * .30); return mix(c, g, 1. - smoothstep(-.09 - soft, .02 + soft, R.y)); }',
      'void main() { vec3 V = vP - cameraPosition; float dist = length(V); V /= dist; vec3 N = normalize(vN); if (dot(N, V) > 0.) N = normalize(N - V * dot(N, V) * 1.03);',
      '#ifdef LITE', ' float sh, op = .86; if (useDk > .5) sh = texture(dkW, (vP.xz - dkWM.xy) * dkWM.zw).r; else { vec4 bk = texture(bkT, (vP.xz - bkM.xy) * bkM.zw); sh = bk.r; }', '#else',
      ' vec4 bk = texture(bkT, (vP.xz + N.xz * .5 - bkM.xy) * bkM.zw); float h = vP.y - bk.a * bkY.y - bkY.x; vec4 q = clamp(vec4(h, h - bk.g * 127.5, h, -h) * vec4(2.2, 1.35, .062, 1.) + vec4(-.5, 1.2, 0., -1.2), 0., 1.);',
      ' float sh = mix(bk.r, q.y, q.x) * (1. - q.w), op = .28 + .72 * (bk.b + (1. - bk.b) * q.z * .85 - q.w * .1); if (useDk > .5) sh = texture(dkW, (vP.xz - dkWM.xy) * dkWM.zw).r;', '#endif',
      ' float nv = max(0., -dot(N, V)), f1 = 1. - nv, fr = f1 * f1; fr *= fr; vec3 R = reflect(V, N); float ao = vAO, bz = min(.3, length(fwidth(R)) * 1.5);',
      '#ifdef NIGHT', ' vec3 n0 = texture(nlT, (vP.xz - bkM.xy) * bkM.zw).rgb; vec3 L = n0 * n0 * 1.9 * max(0., .5 + .5 * N.y) + ambC * op * .9; float nl = 0.; sh = 0.;',
      ' { vec2 cr = vP.xz - hl.xy; float cf = dot(cr, hl.zw), cs = abs(dot(cr, vec2(-hl.w, hl.z))); L += vec3(2.2, 2., 1.7) * smoothstep(2.2, 5., cf) * exp(-cf * .05) * smoothstep(.5, .1, cs / (cf + 2.5)) * max(0., -dot(N.xz, hl.zw)) * smoothstep(1.7, .7, vL.y); }',
      '#else', ' float nl = max(0., dot(N, sun)); vec3 L = ambC * op * mix(.55, 1.06, N.y * .5 + .5) + vec3(.13, .12, .11) * (ambC + sunC * sh) * max(0., -N.y * .5 + .5) + sunC * nl * sh;', '#endif',
      ' L *= mix(.18, 1., ao);',
      ' for (int i = 0; i < 4; i++) { if (uBc[i].r + uBc[i].g < .01) break; vec3 e = uBr[i].xyz - vP; float d2 = dot(e, e); L += uBc[i] * smoothstep(2.9, 3.4, distance(uBr[i].xz, vO.xz)) * max(0., dot(N, e) / sqrt(d2 + .01) * .8 + .2) / (1. + d2 * .55); }',
      ' float rs = max(0., dot(R, sun)); vec3 c; float al = 1.; int m = vM;',
      '#ifdef GLASS',
      ' float F = .07 + .86 * fr; vec3 e = env(R, .6 + bz * 3., .02) * F;',
      ' if (m == 30) { al = .40 + .5 * F; c = e * 1.15 + vec3(.010, .014, .017) * L * al; }',
      ' else if (m == 33) { al = .025 + .22 * F; c = e * .55; }',
      ' else if (m == 32) { al = .26 + .4 * F; c = e * .8 + vec3(.20, .006, .004) * (L * .6 + .1) * al; }',
      ' else { al = .06 + .5 * F; c = e * .8; }',
      ' c += sunC * sh * pow(rs, 500.) * 7.;',
      '#else',
      ' vec3 a; float gl = 0., metal = 0.;',
      ' if (m == 0 || m == 19) {',   // 도장: 금속 펄 바탕 + 투명 칠
      '  vec3 pc = m == 0 ? paint : vec3(.80, .80, .78); a = pc * pc; float lum = dot(a, vec3(.3, .59, .11));',
      '  vec3 tint = a / max(max(a.r, max(a.g, a.b)), 1e-3); vec3 base = a * L * mix(.60, 1.20, nv * nv);',
      '  if (m == 0) { float g = max(0., dot(R, sun)); base += (tint * .030 + a * .25) * (mix(vec3(.10, .075, .09), vec3(.42, .26, .24), clamp(N.y + .3, 0., 1.)) * (ambC + sunC * .3) + sunC * sh * pow(g, 8.) * .55) * ao; }',
      '  float F = .085 + .80 * f1 * f1 * f1; float inC = step(16., vB); vec3 e = env(R, .4 + bz * 4. + inC * 4., .012 + bz * .2 + inC * .05); c = base * (1. - F) + e * F * (.35 + .65 * ao) * (m == 19 ? .45 : 1.);',
      '  if (inC < .5) c += sunC * sh * (pow(rs, 650.) * 6. + pow(rs, 40.) * .06) * smoothstep(.2, .55, N.y);',
      '  else { float de = R.y - sun.y, da = dot(normalize(R.xz), normalize(sun.xz)); c += vec3(1., .66, .30) * sh * .20 * exp(-de * de * 28. - (1. - da) * 5.) * smoothstep(.2, .55, N.y); } }',
      ' else if (m == 23 && vB >= 32.) { c = mix(vec3(.028, .025, .028), sky(vec3(.3, .10, 1.), 4.) * .40, smoothstep(.99, 1.06, vL.y)); }',
      ' else if (m >= 34) {',   // 운전석 실내: 무광 대시(34)·가죽(35)·꺼진 화면(36)·기둥과 천장(37)·눈금(38)·바늘땀(39)
      '  vec3 amb = ambC * .85 + sunC * .10; float up = max(0., N.y);',
      '  if (m == 34) { a = vec3(.235, .228, .232); c = a * a * (amb * (.45 + .75 * up * up)) + sunC * .006 * pow(rs, 5.) * up + ambC * .004 * fr; }',
      '  else if (m == 35) { a = vec3(.092, .078, .072); c = a * a * (amb * (.6 + .7 * up) + .05) + sunC * (.020 * pow(rs, 14.) + .004) + sky(vec3(R.x, abs(R.y), R.z), 5.) * (.006 + .05 * fr); }',
      '  else if (m == 36) { c = vec3(.0035, .0045, .006) + sky(vec3(R.x, abs(R.y), R.z), 5.) * (.012 + .10 * fr); }',
      '  else if (m == 37) { a = vec3(.125, .121, .130); c = a * a * (amb * (.6 + .5 * up) + .05); }',
      '  else if (m == 38) { c = vec3(.34, .27, .19); }',
      '  else if (m == 40) { c = mix(vec3(.030, .027, .030), sky(vec3(0., .10, 1.), 4.) * .34, smoothstep(-.012, .014, vL.y - 1.40)) + vec3(.004); }',
      '  else { c = vec3(.050, .037, .026); } }',
      ' else if (m == 26) { a = vec3(.125, .141, .165); c = a * a * (min(L, vec3(.8)) + .08) + env(R, 2.5, .08) * (.012 + .05 * fr) * ao; }',
      ' else if (m == 27) { float r = clamp(vAO, 0., 1.); vec3 Ll = L / mix(.18, 1., vAO); a = mix(vec3(.64, .67, .72), vec3(.36, .39, .44), smoothstep(.0, .55, r)); a = mix(a, vec3(.17, .19, .23), smoothstep(.52, .98, r)); c = a * a * (min(Ll, vec3(.8)) * .7 + .12) + env(R, .8, .04) * (.08 + .4 * fr) + vec3(.30, .31, .34) * pow(max(0., dot(N, normalize(vec3(0., .42, 0.) - V))), 60.);',
      '#ifdef NIGHT', '  c += vec3(1.5, 1.42, 1.25) * (1. - smoothstep(.0, .9, r));', '#endif', ' }',
      ' else if (m == 28) { c = vec3(.86, .70, .48) * (L * .12 + .60); }',
      ' else if (m == 18) { a = texture(plT, vU).rgb; c = a * a * (min(L, vec3(.75)) * .55 + .05); c += env(R, 3., .1) * (.03 + .25 * fr); }',
      ' else if (m == 22) { c = vec3(.95, .80, .52) * (L * .25 + .55); }',
      ' else if (m >= 10 && m <= 17 || m == 25) {',   // 램프 속: 비늘 반사판 + LED
      '  vec3 d = normalize(vL - vE), p = vL + d * .035; float gy = abs(fract(p.y * 34.) - .5), gx = abs(fract((abs(p.x) + p.z * .5) * 17.) - .5); float fw = clamp(fwidth(p.y) * 34., 0., 1.); float cell = mix(.55 + .65 * smoothstep(.42, .14, gy) * (.7 + .3 * smoothstep(.5, .2, gx)), .9, fw);',
      '  float bb = vB; bool brk = mod(bb, 2.) >= 1., bl = mod(floor(bb / 2.), 2.) >= 1., br = mod(floor(bb / 4.), 2.) >= 1., rv = mod(floor(bb / 8.), 2.) >= 1.;',
      '  float nt = 0.;', '#ifdef NIGHT', '  nt = 1.;', '#endif',
      '  vec3 base, glow = vec3(0.);',
      '  if (m == 10) { base = vec3(.52, .56, .60); }',
      '  else if (m == 11) { base = vec3(.42, .45, .48); glow = vec3(1.6, 1.5, 1.3) * nt; }',
      '  else if (m == 25) { base = vec3(.16, .010, .012); }',
      '  else if (m == 12) { base = vec3(.7); glow = vec3(1.15, 1.18, 1.22); }',
      '  else if (m == 13) { base = vec3(.22, .012, .010); glow = vec3(.22, .012, .008) + (brk ? vec3(1.7, .07, .04) : vec3(0.)) + vec3(.25, .01, .0) * nt; }',
      '  else if (m == 14) { base = vec3(.20, .012, .010); glow = brk ? vec3(1.9, .09, .05) : vec3(.020, .001, .001) + vec3(.22, .01, .0) * nt; }',
      '  else if (m == 15 || m == 16) { base = vec3(.30, .19, .09); glow = (m == 15 ? bl : br) ? vec3(2.4, 1.05, .08) : vec3(0.); }',
      '  else { base = vec3(.38, .39, .40); glow = rv ? vec3(2.) : vec3(0.); }',
      '  if (m == 10) cell = .9; c = base * (L * .9 + .08) * cell + env(R, 1.5, .08) * base * (.5 + .5 * cell) * .8 + glow * (.65 + .45 * cell) + (m == 10 ? base * ambC * .25 : vec3(0.)); }',
      ' else if (m == 30) { float F = .09 + .85 * fr; c = env(R, .8 + bz * 3., .02) * F * 1.2 + vec3(.010, .014, .019) * (L + .35) + sunC * sh * pow(rs, 500.) * 6.; }',
      ' else {',
      '  if (m == 1) { a = vec3(.050, .052, .056); gl = 1.; } else if (m == 2) a = vec3(.085, .087, .092); else if (m == 3) a = vec3(.094, .094, .102); else if (m == 4) { a = vec3(.66, .68, .71); metal = 1.; } else if (m == 5) { a = vec3(.19, .20, .22); metal = .5; }',
      '  else if (m == 6) { a = vec3(.80, .81, .83); metal = 1.; } else if (m == 7) a = mix(vec3(.022, .023, .026), paint * .9, smoothstep(5., 16., dist)); else if (m == 8) a = vec3(.19, .185, .19); else if (m == 9) a = vec3(.15, .155, .17); else if (m == 20) a = vec3(.04); else if (m == 21) { a = vec3(.36, .37, .40); metal = .4; } else if (m == 23) { a = vec3(.6, .64, .7); metal = 1.; } else if (m == 24) { vec2 g = vec2(vL.x + vL.y, vL.x - vL.y) * 45.; vec2 f = abs(fract(g) - .5); float w = clamp(length(fwidth(g)), 0., 1.); a = vec3(mix(mix(.025, .11, smoothstep(.32, .42, max(f.x, f.y))), .055, w)); } else if (m == 29) { vec2 g = vec2(vL.x + vL.y, vL.x - vL.y) * 105.; vec2 f = abs(fract(g) - .5); float w = clamp(length(fwidth(g)) * 1.3, 0., 1.); a = vec3(mix(mix(.018, .070, smoothstep(.32, .44, max(f.x, f.y))), .032, w)); } else a = vec3(.3);',
      '  vec3 al2 = a * a; c = al2 * L * (1. - .6 * metal);',
      '  if (metal > 0.) { vec3 e = env(R, 2.2, .1); c += al2 * (e * 1.3 + sunC * sh * pow(rs, 30.) * .5) * metal * (.3 + .7 * ao) + al2 * ambC * .25 * metal * ao; }',
      '  else if (gl > .5) { float F = .045 + .55 * fr; c += env(R, .8, .02) * F * ao + sunC * sh * pow(rs, 500.) * 4.; }',
      '  else if (m == 3 || m == 2) c += sky(vec3(R.x, abs(R.y), R.z), 4.) * (.012 + .07 * fr) * ao; }',
      '#endif',
      ' c = max(c, 0.); float k = al; c /= max(k, .001); c = c * (1. + c * .12) / (1. + c * .62) * 1.06; c = sqrt(c);',
      ' float fg = clamp((dist - fog.x) * fog.y, 0., 1.); fg = fg * fg * fog.z; c = mix(c, fogC, fg); o = vec4(c, al); }'].join('\n');
  }
  function make(glass, color) {
    var U = JRD.CARP.uni, B = JRD.BAKE.uni, CW = JRD.SHUTO && JRD.SHUTO.carLight, night = !!(JRD.track.baked && JRD.CITY.night), u = { bkT: B.bkT, bkM: B.bkM, bkY: B.bkY, paint: { value: new THREE.Vector3((color >> 16 & 255) / 255, (color >> 8 & 255) / 255, (color & 255) / 255) } }, k;
    for (k in U) u[k] = U[k];
    if (!plateT) plateT = plates(); u.plT = { value: plateT }; u.useDk = { value: CW && CW.t.value ? 1 : 0 }; u.dkW = CW ? CW.t : { value: null }; u.dkWM = CW && CW.m.value ? CW.m : { value: new THREE.Vector4() };
    return new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: VS, fragmentShader: frag(glass, night), uniforms: u, transparent: glass, depthWrite: !glass, blending: THREE.NormalBlending });
  }
  // 거리별 모양 + 바퀴 각·등 상태 싣기
  function draw(r, sc, cam, g) {
    var U = this.userData.U, S = this.userData.S, d = S.d, lv = 0, e = this.matrixWorld.elements;
    if (!U.me) { var c = cam.matrixWorld.elements, x = c[12] - e[12], y = c[13] - e[13], z = c[14] - e[14], q = x * x + y * y + z * z; lv = JRD.LITE_DRAW ? q < 21 * 21 ? 0 : q < 45 * 45 ? 1 : 2 : q < 26 * 26 ? 0 : q < 90 * 90 ? 1 : 2; }
    var rr = this.name === 'glass' ? d.rg[lv] : d.rb[lv]; g.setDrawRange(rr[0], rr[1] + (S.kit && this.name === 'body' && (!JRD.LITE_DRAW || JRD.cam.view === 3) ? S.kit : 0));
    var L = U.lights, w = U.me ? U.wheels[0] : null, b = L.brake.color, rv = L.reverse.color;
    e[3] = w ? w.spin.rotation.x : U.spin || 0; e[7] = w ? w.steer.rotation.y : U.turn || 0; e[11] = d.xw;
    e[15] = 1 + 2 * ((b.r > .95 && b.g < .25 ? 1 : 0) + (L.blinkL.color.r > .95 ? 2 : 0) + (L.blinkR.color.r > .95 ? 4 : 0) + (rv.r > .95 ? 8 : 0) + (U.isPlayer && JRD.cam.view === 2 ? 16 : U.isPlayer && JRD.cam.view === 3 ? 32 : 0));
    if (this.material.uniformsNeedUpdate !== undefined) this.material.uniformsNeedUpdate = true;
  }
  var OFF = 0xb8781f, ON = 0xffb52e;
  function tick(grp) { var U = grp.userData; if (!U.isPlayer || !JRD.car.state) return; var S = JRD.car.state, t = window.__JRD_MANUAL ? S.lapTime : performance.now() / 1000, L = U.lights;
    var w = Math.abs(S.steer) > .45 && Math.abs(S.speed) < 10 ? (S.steer > 0 ? 1 : -1) : 0; if (w) { if (U.bw !== w) U.bt = t; U.bw = w; U.be = t + 1.1; } else if (U.bw && (t > U.be || t < U.bt)) U.bw = 0;
    var on = U.bw && ((t - U.bt) / .36 | 0) % 2 === 0 ? U.bw : 0; if (on !== U.bo) { U.bo = on; L.blinkL.color.setHex(on > 0 ? ON : OFF); L.blinkR.color.setHex(on < 0 ? ON : OFF); } }
  function flag(c) { var on = false; return { get visible() { return on; }, set visible(v) { on = v; c.setHex(v ? ON : OFF); } }; }
  function blob(d) { if (!blobM) { var c = document.createElement('canvas'), x = c.getContext('2d'); c.width = c.height = 64; var g = x.createRadialGradient(32, 32, 8, 32, 32, 32); g.addColorStop(0, 'rgba(0,0,0,.7)'); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); blobM = new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }); }
    var m = new THREE.Mesh(new THREE.PlaneGeometry(d.W * 1.4, d.L * 1.25), blobM); m.rotation.x = -PI / 2; m.position.y = .03; m.renderOrder = 1; return m; }
  function one() { return 1; }

  JRD.makeCar = function (opts) {
    opts = opts || {}; var type = opts.type || 'hatch', dt = opts.detail | 0;
    if (!JRD.SHUTO || JRD.__noNew || !D[type] || opts.still || !dt && opts.plate === undefined && !opts.mergeWheels && !opts.lite) return oldMake(opts);
    var me = !opts.mergeWheels && !opts.lite && (dt > 0 || !!opts.plate), key = me && type === 'sedan' ? 'player' : type, S = shape(key), d = S.d, col = opts.color != null ? opts.color : 0xd8d8d8;
    var grp = new THREE.Group(), body = new THREE.Group(), U = grp.userData, C = function (h) { return new THREE.Color(h); };
    var L = { head: { color: C(0xe4e6dc) }, brake: { color: C(0x9a2018) }, reverse: { color: C(0xd8d8d2) }, blinkL: { color: C(OFF) }, blinkR: { color: C(OFF) } };
    function mesh(geo, mat, name) { var m = new THREE.Mesh(geo, mat); m.name = name; m.userData.U = U; m.userData.S = S; m.onBeforeRender = draw; m.matrixWorld.determinant = one; body.add(m); return m; }
    var bm = mesh(S.B, matC[col] || (matC[col] = make(false, col)), 'body'); bm.castShadow = true;
    if (S.G) { var gm = mesh(S.G, glassM || (glassM = make(true, 0)), 'glass'); gm.renderOrder = 2; }
    bm.updateMatrixWorld = function (f) { tick(grp); THREE.Object3D.prototype.updateMatrixWorld.call(this, f); };
    grp.add(body);
    var ws = []; [d.ax[0], d.ax[d.ax.length - 1]].forEach(function (z) { [-d.xw, d.xw].forEach(function (x) { var st = new THREE.Object3D(), sp = new THREE.Object3D(); st.position.set(x, d.R, z); st.add(sp); grp.add(st); ws.push({ steer: st, spin: sp }); }); });
    if (opts.blob !== false) { var bl = blob(d); grp.add(bl); U.blob = bl; }
    U.me = me; U.xw = d.xw; U.spin = U.turn = U.level = 0; U.geos = [0]; U.lod = function () {};
    U.wheels = ws; U.body = body; U.lights = L; U.blinkMesh = { L: flag(L.blinkL.color), R: flag(L.blinkR.color) }; U.dims = { length: d.L, width: d.W, height: d.H, wheelbase: d.wb, track: d.xw * 2, wheelR: d.R }; U.type = type; U.detail = dt; U.glow = S.h && S.b ? { h: S.h, b: S.b } : null; return grp;
  };
})();
