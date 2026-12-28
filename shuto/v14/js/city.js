// city.js (수도고 새 엔진 v1 판: hookGeo·skyHook·onBuilt·dusk 고리 추가) — 구워 둔 실제 도시(오사카·삿포로·도쿄, 낮/밤). 만드는 법은 _test/city/README.txt
// 도시 전체가 메쉬 2개(건물·길·간판 / 나무·난간)이고, 길 24m 구간마다 "그 구간에서 보이는 면" 만 색인에 넣어 그린다(드로콜 2).
// 그림은 512² 층을 쌓은 배열 텍스처 1장, 빛은 땅 지도 1~2장(낮: 그늘·하늘 열림, 밤: 불빛 색)을 픽셀마다 읽는다. 실시간 광원 없음.
(function () {
  'use strict';
  var C = JRD.CITY = { on: false, night: false }, G = null, X = null, T = JRD.track, U = null, parts = [], seg = -1, sky = null, group = null, sunL = null, hemi = null, uT = { value: 0 };
  var isCity = function () { return !!T.baked; };
  // ── 1. 불러오기: 고른 도시·시간대만 ──
  function script(id, bad) { var s = document.createElement('script'), em = document.getElementById(id); if (em) { s.textContent = em.textContent; document.head.appendChild(s); return; } s.src = 'js/' + id + '.js'; s.onerror = bad; document.head.appendChild(s); }
  function bytes(b) { var s = atob(b), n = s.length, a = new Uint8Array(n); for (var i = 0; i < n; i++) a[i] = s.charCodeAt(i); return a; }
  function inflate(b) { return new Response(new Blob([bytes(b)]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer().then(function (r) { return new Uint8Array(r); }); }
  function img(b, png) { return new Promise(function (ok, no) { var m = new Image(); m.onload = function () { ok(m); }; m.onerror = no; m.src = 'data:image/webp;base64,' + b; }); }
  function undelta32(P, n, k) { var o = new Int32Array(n * k), i, j, a, w = n; for (j = 0; j < k; j++) { a = 0; var q = j * 4 * n; for (i = 0; i < n; i++) { a = (a + (P[q + i] | P[q + w + i] << 8 | P[q + 2 * w + i] << 16 | P[q + 3 * w + i] << 24)) | 0; o[i * k + j] = a; } } return o; }
  function geom(o) {
    return Promise.all([inflate(o.p), inflate(o.r), inflate(o.i), inflate(o.vis), inflate(o.vis2), inflate(o.vis1 || o.vis)]).then(function (a) {
      var n = o.nv, q = undelta32(a[0], n, 3), nx = n + (n >> 5) + 64, pos = new Float32Array(nx * 3), rest = new Uint8Array(nx * 12), i, j, v, idx; for (i = 0; i < n * 3; i++) pos[i] = q[i] / 256;
      for (j = 0; j < 12; j++) { v = 0; for (i = 0; i < n; i++) { v = v + a[1][j * n + i] & 255; rest[i * 12 + j] = v; } }
      idx = undelta32(a[2], o.nt * 3, 1); var g = new THREE.BufferGeometry(), I16 = new THREE.InterleavedBuffer(new Int16Array(rest.buffer), 6), I8 = new THREE.InterleavedBuffer(rest, 12);
      g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('cuv', new THREE.InterleavedBufferAttribute(I16, 2, 0, false)); g.setAttribute('ccol', new THREE.InterleavedBufferAttribute(I8, 4, 4, true)); g.setAttribute('cmt', new THREE.InterleavedBufferAttribute(I8, 4, 8, false));
      g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 5000);
      // 면 방향을 셰이더가 픽셀마다 구하지 않게(도시 비용의 1/10) 면의 마지막 꼭짓점에 적어 둔다. 그 꼭짓점을 방향이 다른 면이 이미 쓰면 차례를 돌려 다른 꼭짓점에 적는다
      var fn = new Int8Array(nx * 4), miss = 0; function face(t, x, y, z) { var X = Math.round(x * 127), Y = Math.round(y * 127), Z = Math.round(z * 127), k, q, a, best = -9, bk = 2, d; for (k = 0; k < 3; k++) { q = idx[t * 3 + (k + 2) % 3] * 4; if (!fn[q + 3]) { fn[q] = X; fn[q + 1] = Y; fn[q + 2] = Z; fn[q + 3] = 1; break; } d = (fn[q] * x + fn[q + 1] * y + fn[q + 2] * z) / 127; if (d > .9995) break; if (d > best) { best = d; bk = k; } }
        if (k === 3) { k = bk; if (best < .9995 && n + miss < nx) { q = t * 3 + (k + 2) % 3; a = idx[q]; d = n + miss++; idx[q] = d; pos.copyWithin(d * 3, a * 3, a * 3 + 3); rest.copyWithin(d * 12, a * 12, a * 12 + 12); d *= 4; fn[d] = X; fn[d + 1] = Y; fn[d + 2] = Z; fn[d + 3] = 1; } }   /* 셋 다 남이 쓰면 꼭짓점을 하나 복사한다 */ if (k) { q = t * 3; a = [idx[q], idx[q + 1], idx[q + 2]]; idx[q] = a[k % 3]; idx[q + 1] = a[(k + 1) % 3]; idx[q + 2] = a[(k + 2) % 3]; } }
      g.setAttribute('cn', new THREE.BufferAttribute(fn, 4, true));
      var cx = new Float32Array(o.nt), cz = new Float32Array(o.nt), cr = new Float32Array(o.nt), late = new Uint8Array(o.nt), ar = new Float32Array(o.nt), pl = new Float32Array(o.nt * 4), i0, i1, i2; for (i = 0; i < o.nt; i++) { i0 = idx[i * 3]; i1 = idx[i * 3 + 1]; i2 = idx[i * 3 + 2]; cx[i] = (pos[i0 * 3] + pos[i1 * 3] + pos[i2 * 3]) / 3; cz[i] = (pos[i0 * 3 + 2] + pos[i1 * 3 + 2] + pos[i2 * 3 + 2]) / 3; cr[i] = Math.sqrt(Math.max(Math.pow(pos[i0 * 3] - cx[i], 2) + Math.pow(pos[i0 * 3 + 2] - cz[i], 2), Math.pow(pos[i1 * 3] - cx[i], 2) + Math.pow(pos[i1 * 3 + 2] - cz[i], 2), Math.pow(pos[i2 * 3] - cx[i], 2) + Math.pow(pos[i2 * 3 + 2] - cz[i], 2))); var ux = pos[i1 * 3] - pos[i0 * 3], uy = pos[i1 * 3 + 1] - pos[i0 * 3 + 1], uz = pos[i1 * 3 + 2] - pos[i0 * 3 + 2], wx = pos[i2 * 3] - pos[i0 * 3], wy = pos[i2 * 3 + 1] - pos[i0 * 3 + 1], wz = pos[i2 * 3 + 2] - pos[i0 * 3 + 2], ex = uy * wz - uz * wy, ey = uz * wx - ux * wz, ez = ux * wy - uy * wx, el = Math.sqrt(ex * ex + ey * ey + ez * ez) || 1; ar[i] = Math.sqrt(el * 3e5); pl[i * 4] = ex /= el; pl[i * 4 + 1] = ey /= el; pl[i * 4 + 2] = ez /= el; pl[i * 4 + 3] = ex * pos[i0 * 3] + ey * pos[i0 * 3 + 1] + ez * pos[i0 * 3 + 2]; face(i, ex, ey, ez);   /* 면의 방향: 이 구간 어디서도 뒷면만 보이는 면은 담지 않는다 */
        j = rest[i0 * 12 + 11]; late[i] = j === 11 ? 2 : j === 5 || j === 12 || j === 14 ? 1 : 0; }   // 바닥·창 뒤 벽(1)·밑판(2)은 건물 뒤에 그린다: 가려질 곳을 칠하지 않게
      return { g: g, miss: miss, idx: idx, nt: o.nt, vis: a[3], vis2: a[4], vis1: a[5], row: o.nt + 7 >> 3, cx: cx, cz: cz, cr: cr, late: late, pl: pl, ar: ar };
    });
  }
  C.load = function (name, q, night) {
    var K = JRD.BAKE, left = 2, fail = function () { K.state = 'fail'; K.on = false; C.err = '도시 자료를 읽지 못했어요'; }; K.state = 'wait'; C.name = name; C.night = night; G = X = null; C.on = false;
    C.got = function (kind, o) { if (kind === 'geo') G = o; else X = o; if (--left === 0) prep(q).then(function () { C.on = true; X.light.a = X.light.a; K.got(X.light); }).catch(function (e) { console.error('city', e); fail(); }); };
    script('city_' + name + '_geo', fail); script('city_' + name + '_' + (night ? 'night' : 'day'), fail);
  };
  function prep() {
    var jobs = [geom(G.m), geom(G.t), img(X.cut), img(X.sky), X.nl ? img(X.nl) : null].concat(X.sheets.concat(C.moreSheets || []).map(function (b) { return img(b); }));   // v2: moreSheets = 덧붙인 그림판(수도고 노면 등)
    return Promise.all(jobs).then(function (r) { C.geo = [r[0], r[1]]; C.cut = r[2]; C.skyI = r[3]; C.nlI = r[4]; C.sheets = r.slice(5); if (JRD.DRESS) { JRD.DRESS.gap(C.geo[1], C.name); JRD.DRESS.vary(C.geo[0]); } if (C.skyHook) C.skyI = C.skyHook(); var w = C.hookGeo ? C.hookGeo(C.geo, G, X) : null; if (JRD.SCALE && C.hookGeo) JRD.SCALE.apply(C.geo, C.name); C.extra = JRD.DRESS ? JRD.DRESS.signs(C.name) : null; return w; });
  }
  var load0 = JRD.BAKE.load; JRD.BAKE.load = function (course, q) { var d = T.defs[course]; if (d && d.baked) { C.load(d.baked, q, JRD.store.get('tod', 'day') === 'night'); return; } load0(course, q); };

  // ── 2. 그림 배열(raw WebGL2): 층마다 올리고 바로 버린다 ──
  function arrayTex(R, sheets, n, cols, size, alpha) {
    var gl = R.getContext(), t = new THREE.DataTexture2DArray(null, size, size, n), h = gl.createTexture(), cv = document.createElement('canvas'), x, i, lv = Math.floor(Math.log2(size)) + 1; cv.width = cv.height = size; x = cv.getContext('2d', { willReadFrequently: true }); x.imageSmoothingQuality = 'high';
    R.state.activeTexture(gl.TEXTURE0); R.state.bindTexture(gl.TEXTURE_2D_ARRAY, h); gl.texStorage3D(gl.TEXTURE_2D_ARRAY, lv, gl.RGBA8, size, size, n); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4);
    var per = cols * cols; for (i = 0; i < n; i++) { var s = alpha ? sheets[0] : sheets[Math.floor(i / per)], j = alpha ? i : i % per, W = 512, st = alpha ? 512 : 528, gp = alpha ? 0 : 8; x.clearRect(0, 0, size, size); x.drawImage(s, (alpha ? j : j % cols) * st + gp, alpha ? 0 : Math.floor(j / cols) * st + gp, W, W, 0, 0, size, size); var d = x.getImageData(0, 0, size, size).data;
      if (alpha) bleed(d, size); else if (C.night) for (j = 0; j < d.length; j += 4) { if (Math.max(d[j], d[j + 1], d[j + 2]) > 132) { d[j] >>= 1; d[j + 1] >>= 1; d[j + 2] >>= 1; } else d[j + 3] = 0; }   // 밤: 알파 = 스스로 빛나는 칸(밝기 절반으로 저장)
      gl.texSubImage3D(gl.TEXTURE_2D_ARRAY, 0, 0, 0, i, size, size, 1, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(d.buffer)); }
    gl.generateMipmap(gl.TEXTURE_2D_ARRAY); gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_MAG_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_WRAP_S, gl.REPEAT); gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_WRAP_T, gl.REPEAT);
    var e = R.extensions.get('EXT_texture_filter_anisotropic'); if (e) gl.texParameterf(gl.TEXTURE_2D_ARRAY, e.TEXTURE_MAX_ANISOTROPY_EXT, alpha ? 1 : Math.min(R.capabilities.getMaxAnisotropy(), { low: 2, mid: 4, high: 8 }[JRD.Q.name] || 2));
    var p = R.properties.get(t); p.__webglInit = true; p.__webglTexture = h; p.__version = t.version = 0; R.state.bindTexture(gl.TEXTURE_2D_ARRAY, null); return t;
  }
  function bleed(d, n) { var i, r = 0, g = 0, b = 0, c = 0; for (i = 0; i < d.length; i += 4) if (d[i + 3] > 128) { r += d[i]; g += d[i + 1]; b += d[i + 2]; c++; } if (!c) return; r /= c; g /= c; b /= c; for (i = 0; i < d.length; i += 4) if (d[i + 3] < 40) { d[i] = r; d[i + 1] = g; d[i + 2] = b; } }

  // ── 3. 셰이더 ──
  var VS = ['uniform vec4 me, bkM; uniform vec2 bkY; uniform sampler2D bkT, skT; flat out vec3 vS, vT;', 'in vec2 cuv; in vec4 ccol; in vec4 cmt; in vec4 cn;', 'flat out vec3 vF; out vec3 vP; out vec2 vU; out vec4 vC; flat out vec4 vM;', 'void main() { vP = position; vU = cuv / 1024.; vC = vec4(ccol.rgb * 1.275, ccol.a); vM = cmt; vF = normalize(cn.xyz); vec3 p = position;',
    ' { vec3 d = normalize(vec3(vF.x, .30, vF.z) + vec3(0., 1e-4, 0.)); vec3 k = textureLod(skT, vec2(.5 + .25 * d.x, clamp(.125 + d.y * (.557 + .318 * d.y * d.y), .003, .997)), 3.5).rgb; vS = k * k; }',
    ' { vec2 p = vec2(cmt.y, 19.); vec3 a = fract(vec3(p.xyx) * .1031); a += dot(a, a.yzx + 33.33); vec2 r = vec2(fract((a.x + a.y) * a.z)); p.y = 23.; a = fract(vec3(p.xyx) * .1031); a += dot(a, a.yzx + 33.33); r.y = fract((a.x + a.y) * a.z); vT = mix(vec3(1.04, .995, .955), vec3(.96, .99, 1.04), r.x) * (.93 + .14 * r.y); }', '#ifdef CUT', ' if (cmt.w == 8.) { vec4 gb = textureLod(bkT, (p.xz - bkM.xy) * bkM.zw, 0.); float hh = p.y - (gb.a * bkY.y + bkY.x), kk = smoothstep(1.6, 4.5, hh);',
    // 같은 그림의 나무라도 선 자리에 따라 키와 윤곽이 다르다(둥근 공처럼 보이지 않게). 바람과 지나가는 차에 흔들린다
    '  p.y += kk * hh * .17 * sin(p.x * .13 + p.z * .19) + kk * .42 * sin(p.x * 1.15 + p.z * .85 + 1.); p.xz += kk * .46 * vec2(sin(p.y * 1.25 + p.x * .8 + p.z * .5), sin(p.y * 1.05 + p.z * .9 - p.x * .4 + 2.));',
    '  vec2 g = p.xz - me.xy; float gu = min(1., abs(me.z) / 12.) * exp(-dot(g, g) * .006), a = me.w * 1.15 + p.x * .21 + p.z * .17; p.xz += (vec2(sin(a) + .5 * sin(a * 2.3 + p.y), cos(a * .8) + .5 * sin(a * 1.9 + p.y * 1.3)) * (.035 + .05 * gu)) * clamp(hh * .3 - .3, 0., 1.); p.y += kk * sin(a * 2.7 + p.x * 1.7) * .02; }', '#endif', ' gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.); }'].join('\n');
  function mkFS() { return ['precision highp float; precision highp sampler2DArray;', 'uniform sampler2DArray tx; uniform sampler2D bkT, nlT, skT; uniform vec4 bkM; uniform vec2 bkY; uniform vec3 sun, sunC, ambC, fogC; uniform vec4 fog, hl, me, dr[3], dq[3]; uniform float wet; uniform sampler2D rdT; uniform vec4 rdM; uniform vec3 skA, skB;',
    'flat in vec3 vF; flat in vec3 vS, vT; in vec3 vP; in vec2 vU; in vec4 vC; flat in vec4 vM; out vec4 o;',
    '#define WL(t) (dot(t.rgb, vec3(.33)))',
    'float hash(vec2 p) { vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }',
    'vec3 sky(vec3 d) { float el = asin(clamp(d.y, -1., 1.)) * .63662; return textureLod(skT, vec2(atan(d.x, -d.z) * .159155, clamp(.125 + el * .875, .003, .997)), 3.5).rgb; }',
    'vec3 skyw(vec3 d) { return textureLod(skT, vec2(.5 + .25 * d.x, clamp(.125 + d.y * (.557 + .318 * d.y * d.y), .003, .997)), 3.5).rgb; }',   // 벽 유리용: 역삼각함수 없이 하늘을 읽는다
    'void main() {', ' vec2 uu = vU; float ly = vM.x, gl0 = 1.; vec2 dx = dFdx(vU), dy = dFdy(vU), fwU = abs(dx) + abs(dy);',
    // 건물 외벽 그림은 한 단계쯤 흐리게 읽는다(창틀 모서리가 달릴 때 지지직거리지 않게). 간판·길·나무는 그대로
    ' if (ly < 31.5) { dx *= 1.6; dy *= 1.6; }',
    '#ifdef LITE', ' dx *= 1.27; dy *= 1.27;', '#endif',
    '#ifdef LITE', ' if (ly < 31.5) { float ax = max(dot(dx, dx), 1e-12), ay = max(dot(dy, dy), 1e-12); if (ax > 4. * ay) dy *= sqrt(ax / ay) * .5; else if (ay > 4. * ax) dx *= sqrt(ay / ax) * .5; }', '#endif',
    '#ifndef CUT',
    // 살아 있는 면(live.js): 큰 화면·광고판은 9초마다 옆으로 쓸리며 다음 그림으로 넘어간다(그림 8장, 자리마다 다른 차례)
    ' if (ly > 31.5 && ly < 98.5) { if (vM.w == 2.) { if (ly > 86.5 && ly < 98.5) { float c = me.w / 8. + vM.y * .137, n = floor(c), e = clamp((fract(c) - .84) * 6.25, 0., 1.); e = e * e * (3. - 2. * e) * 1.04 - .02; float d = fract(uu.x) - e; ly = 87. + mod(ly - 87. + n * 5. + (d < 0. ? 5. : 0.), 12.); gl0 = 1. + .35 * smoothstep(.02, .0, abs(d)) * step(.001, e) * step(e, .999); uu = (uu - .5) * (.985 - .015 * sin(me.w * .35 + vM.y)) + .5; }',
    '#ifdef NIGHT', ' else gl0 = 1. + .16 * smoothstep(.75, 1., sin(vP.y * .55 - me.w * 1.1 + vM.y));', '#endif', ' }',
    // 가게 앞: 열리는 문, 바람에 흔들리는 포렴·종이
    ' else if (vM.w == 1.) { vec2 p = fract(uu); float hf = step(.5, p.y) * .5, y = p.y - hf;',
    '  for (int i = 0; i < 3; i++) if (dr[i].z > .004 && abs(dr[i].w - hf) < .1 && y > .118 && y < .486) { vec2 g = vP.xz - dr[i].xy; float x = p.x - dq[i].x, w = dq[i].y; if (dot(g, g) < 7. && abs(x) < w) { float o = dr[i].z * .86; if (dq[i].z < 1.5) { float a = abs(x), s = x < 0. ? -1. : 1.; if (a < w * o) { gl0 = 1.75; uu.x += (dq[i].x - w * .55 + x * .3) - p.x; } else uu.x -= s * w * o; } else { float a = w - x; if (a < 2. * w * o) { gl0 = 1.75; uu.x += dq[i].x - w * .2 + x * .25 - p.x; } else uu.x += 2. * w * o; } } }',
    '  if (ly == 33. || ly == 34. || ly == 46. && hf > .2) { float cl = step(.545, p.x) * step(p.x, .885), k = clamp((y - .055) / .13, 0., 1.) * step(y, .19); vec2 g = vP.xz - me.xy; float gu = min(1., abs(me.z) / 11.) * exp(-dot(g, g) * .008), ph = me.w * 1.7 + vM.y + p.x * 11.; k *= cl + (1. - cl) * step(p.x, .5) * .5; uu.x += k * (.005 + .010 * gu) * sin(ph + gu * me.w * 6.); uu.y += k * k * (.004 + .035 * gu) * (.6 + .4 * sin(ph * 1.3)); gl0 = 1. + k * .10 * sin(ph * 2. + 1.); } }',
    ' else if (ly == 80. && uu.x < .545 && uu.y < .305 && uu.y > 0.) { vec2 g = vP.xz - me.xy; gl0 = 1. + .75 * smoothstep(260., 50., dot(g, g)); } }',
    '#endif', ' vec4 t = textureGrad(tx, vec3(uu, ly), dx, dy); t.rgb *= gl0;',
    '#ifdef CUT', ' if (t.a < .4) discard; float eg = 0.; if (vM.w == 8.) { vec3 gn = cross(dFdx(vP), dFdy(vP)), gv = vP - cameraPosition; eg = 1. - smoothstep(.40, .66, abs(dot(gn, gv)) / (length(gn) * length(gv) + 1e-6)); } if (t.a < mix(.4, 1.01, eg)) discard;', '#endif',
    ' vec3 V = vP - cameraPosition; float dist = length(V); V /= dist; vec3 N = vF;',
    ' vec3 R = reflect(V, N);',
    // 외벽(그림 0~31): 창 깊이, 내린 블라인드·커튼, 켜진 방. 유리는 어둡고 고르게, 창마다의 문턱은 화소 크기에 맞춰 흐리게
    ' float wn = 0., bd = 0.; vec2 ce = floor(vU * 4.);', '#ifndef CUT', ' if (ly < 31.5 && abs(N.y) < .5' + (C.night ? ' && dist < 48.' : '') + ') { wn = smoothstep(.50, .22, WL(t)); vec2 f = vU * 4. - ce;',
    '#ifndef NIGHT', '  t.rgb = mix(t.rgb, vec3(.17, .21, .27), wn * .6);', '#endif',
    '#ifdef LITE', '#define WDIST 130.', '#else', '#define WDIST 260.', '#endif', '  if (wn > .03 && dist < WDIST) { float r = hash(ce + vM.y * 7.), lv = r > .74 ? .15 + .6 * hash(ce.yx + vM.y + 3.) : 0., ew = max(.006, fwU.y * 4.), vis = 1. - smoothstep(.12, .45, fwU.y * 4.);',
    '   bd = wn * smoothstep(lv + ew, lv - ew, f.y) * step(.001, lv) * ((ly > 6.5 && ly < 9.5) || ly > 29.5 ? .6 : 1.) * (1. - .6 * smoothstep(120., 260., dist)) * vis; vec3 cu = vec3(.43, .45, .48);', '#ifdef LITE', '   bd *= smoothstep(WDIST, WDIST * .6, dist);', '#endif',
    '   float sf = 1. - smoothstep(.12, .3, fwU.y * 95.); cu *= 1. - .08 * sf * (.5 + .5 * sin(f.y * 150.));',
    '#ifdef NIGHT', '  t.a *= 1. - .35 * bd;', '#else', '  t.rgb = mix(t.rgb, cu, bd * .3);', '#endif', ' } }', '#endif',
    '#ifdef CUT', ' N = vec3(0., 1., 0.);', '#endif',
    // 땅 지도(0.5 m 칸, 그늘 높이): 벽은 4 m 밉을 건물 밖으로 띄워 읽고 경계를 수 m 에 걸쳐 푼다(누런 조각 방지). 바닥은 그대로
    ' vec2 uv = (vP.xz + N.xz * 1.1 - bkM.xy) * bkM.zw; bool wall = false; vec4 bk;',
    '#ifndef CUT', ' wall = abs(N.y) < .5;', '#endif',
    ' if (wall) bk = textureLod(bkT, (vP.xz + N.xz * 3.2 - bkM.xy) * bkM.zw, ' + (JRD.Q.name === 'low' ? '2.' : '3.') + '); else bk = texture(bkT, uv); float h = vP.y - (bk.a * bkY.y + bkY.x);',
    ' vec4 q = clamp(vec4(h, h - bk.g * ' + (127.5 * (JRD.SCALE ? JRD.SCALE.k : 1)).toFixed(3) + ', h, -h) * vec4(2.2, 1.35, .062, 1.) + vec4(-.5, 1.2, 0., -1.2), 0., 1.);',
    ' if (wall) q.y = smoothstep(-4.5, 3.5, h - bk.g * ' + (127.5 * (JRD.SCALE ? JRD.SCALE.k : 1)).toFixed(3) + ');',
    '#ifdef CUT', ' float sh = mix(.45, 1., q.y);', '#else', ' float sh = N.y > .5 ? mix(bk.r, q.y, q.x) : q.y;', '#endif',
 ' sh *= 1. - q.w; float op = .3 + .7 * (bk.b + (1. - bk.b) * q.z * .9 - q.w * .3); if (N.y < -.5) op *= .55;',
    // 삿포로 차로: 바퀴가 지난 두 줄은 녹아 젖은 아스팔트, 가운데와 차선 옆에는 다져진 눈(길 지도 rdT: 길 가운데에서의 거리, 반폭, 덮임)
    JRD.track.baked === 'sapporo' ? '#ifndef CUT\n#define RUT ' + { low: '42.', mid: '42.', high: '46.' }[JRD.Q.name] + '\n#define RN1 (.45 + .20 * sin(vP.x * 1.7 + 2. * sin(vP.z * .9)) * sin(vP.z * 1.3 + vP.x * .6) + .12 * sin(vP.x * 5.3 + 2. * sin(vP.z * 2.9)) * sin(vP.z * 5.9))' + '\n if (N.y > .9 && dist < RUT && ly != 113. && ly != 114. && ly > 98.5) { vec4 rd = texture(rdT, (vP.xz - rdM.xy) * rdM.zw); rd.xy = vec2(rd.x * 20. - 10., rd.y * 10.); if (rd.z > .01 && abs(rd.x) < rd.y + .1 && h < .1) { float n1 = RN1, n2 = t.g, lw = (rd.y * 2. - .7) / (rd.y > 6.2 ? 4. : rd.y > 4.3 ? 3. : 2.), x = (fract((rd.x + rd.y - .35) / lw) - .5) * lw, tr = abs(abs(x) - .74 + .08 * sin((vP.x + vP.z) * .06)), kb = rd.w * smoothstep(rd.y - 1.5, rd.y - .5, abs(rd.x)), sn = smoothstep(.20, .58, tr + (n1 - .45) * .55) * (.40 + .60 * smoothstep(.25, .6, n1 + .16 * sin((vP.x - vP.z) * .11) + .10)); sn = max(sn * .62, kb * (.55 + .5 * n1)); float wt = smoothstep(.26, .10, tr) * .28, m = max(sn, wt), al = min(m, .92) * smoothstep(0., .5, rd.z - (1. - n1) * .55 + .1) * mix(smoothstep(rd.y, rd.y - .9, abs(rd.x)), 1., rd.w) * smoothstep(RUT, RUT * .66, dist);\n#ifdef NIGHT\n al *= .8; t.a *= 1. - al; t.rgb = mix(t.rgb, mix(vec3(.026), vec3(.30, .31, .33), sn / max(.001, m)) / max(vC.rgb, .3), al);\n#else\n t.rgb = mix(t.rgb, mix(vec3(.055, .06, .068), vec3(.80, .83, .87) * (.80 + .5 * n2), sn / max(.001, m)) / max(vC.rgb, .3), al);\n#endif\n } }\n#endif' : '',
    '#ifndef NIGHT', ' vec3 a = t.rgb * vC.rgb; a *= a; float nl = max(0., dot(N, sun));',
    '#ifndef CUT', ' if (ly < 31.5 && abs(N.y) < .5 || ly > 118.5 && ly < 126.5) a = mix(vec3(dot(a, vec3(.3, .55, .15))), a, .45);', '#endif',   // 콘크리트·타일·유리의 차분한 톤 JRD.track.baked === 'osaka' ? '#ifdef CUT\n if (vM.w == 8. && vM.x < 2.) a *= clamp((a.r + a.g) * 1.02, .2, 1.12);\n#endif' : '',
    '#ifdef CUT', ' nl = .62; if (vM.w == 8. && vM.x < 2.5) { float cl = sin(vP.x * 2.1 + vP.y * 1.3) * sin(vP.y * 2.3 - vP.z * 1.1) * sin(vP.z * 2.2 + vP.x * .7); a *= .92 + .55 * cl; nl *= 1. + .5 * cl; }', '#endif',
    '#ifndef CUT', ' float dk = N.y < .5 && N.y > -.5 ? 1. - smoothstep(0., .12, nl * sh) : 0.; op *= 1. + .26 * dk;', '#else', ' float dk = 0.;', '#endif',   // 그늘진 벽: 하늘빛을 조금 더 받는다(회색으로 뭉치지 않게)
    ' vec3 c = a * (ambC * op * vC.a + sunC * nl * sh);',
    C.dusk ? '#ifndef CUT\n if (N.y > .5 && ly > 127.5) { float lu = dot(c, vec3(.42, .43, .15)); c = mix(c, vec3(lu) * vec3(1.06, 1., .95), .16); }\n#endif' : '',   // v3: 고가 노면 — 햇빛 받은 곳이 모래색이 되지 않게 색을 조금 빼고 어둡게(금빛 윤기는 뒤에서 더한다)
    C.dusk ? '#ifndef CUT\n if (N.y > .5) { vec3 Rr = reflect(V, N); float sd = max(dot(Rr, normalize(sun)), 0.), gl = (pow(sd, 7.) * .15 + pow(sd, 40.) * 1.1) * (.30 + vM.z / 255. * 3.2) * (.65 + .7 * t.g); c += (sunC * vec3(.55, .60, .72) + vec3(.22, .15, .08)) * gl * sh * .46; }\n#endif' : '',   // 석양(v2): 해 쪽을 볼 때 해가 비치는 노면에 번지는 윤기(그늘에서는 없다)
    JRD.Q.name === 'low' ? ' if (vM.z > 0. && N.y < .5' + (C.dusk ? ' && ly > 31.5' : '') + ') { float f = 1. + dot(N, V); f *= f; f *= f; vec3 r = mix(vec3(.60, .66, .73), vec3(.19, .33, .57), clamp(V.y * 1.4, 0., 1.)); c += r * ((.08 + .8 * f) * min(1., vM.z * .0157) * clamp((.60 - t.g) * 3.2, 0., 1.) * op); }' :
    ' if (vM.z > 0. && \n#ifdef LITE\n (N.y > .5 || dist < 130.) && \n#endif\n ' + (C.dusk ? '(ly > 31.5 || N.y > .5)' : '(ly > 31.5 || wn > .03 || N.y > .5)') + ') { float l = dot(t.rgb, vec3(.33)), g = vM.z / 255., f = 1. - abs(dot(N, V)); f *= f; f *= f; if (N.y > .5) c += skA * skA * f * (g * .9 + wet) * op * .5; else if (l < .6 && (.08 + .8 * f) * g * (.62 - l) > .0012) { vec3 r = ' + (JRD.Q.name === 'high' ? 'skyw(R)' : 'mix(skA, skB, clamp(R.y * 1.5, 0., 1.))') + '; r *= r; c += r * (.08 + .8 * f) * min(1., g * 4.) * smoothstep(.62, .25, l) * op\n#ifdef LITE\n * smoothstep(130., 80., dist)\n#endif\n ; } }',
    C.dusk ? '#ifndef CUT\n if (abs(N.y) < .5) { float bl = 1. - smoothstep(0., .10, nl * sh); float fw = ly < 31.5 ? 1. : .55; c += a * vS * op * .15 * bl * fw; if (h < 45.) c += a * vec3(.30, .15, .065) * exp(-max(h, 0.) * .075) * op * (.45 + .55 * bl) * fw;' +
      ' if (ly < 31.5) { c *= mix(vec3(1.), vT, .4) * vec3(1.07, 1.025, .89) * mix(.62, 1., smoothstep(3., 10., h));' +
      '\n#ifdef LITE\n#define GDIST 130.\n#else\n#define GDIST 300.\n#endif\n if (wn > .03 && dist < GDIST) { float fr = 1. - abs(dot(N, V)); fr *= fr; fr *= fr; vec3 rs = mix(skA, skB, smoothstep(0., .7, R.y)); rs = mix(vec3(dot(rs, vec3(.3, .55, .15))) * vec3(.88, .97, 1.12), rs, .5); rs *= rs; c += rs * wn * (.12 + .8 * fr) * (.6 + .4 * bl) * smoothstep(GDIST, GDIST * .73, dist); } } }\n#endif' : '',   // v4 석양: 해 등진 벽 — 앞 하늘빛, 길에서 올라오는 따뜻한 빛, 유리에 비친 하늘과 맞은편 건물(하늘은 한 번만 읽는다)
    '#else',
'#ifdef CUT', ' float m = max(t.r, max(t.g, t.b)), k = smoothstep(.49, .56, m); vec3 em = t.rgb;', '#else', ' float k = t.a; vec3 em = t.rgb * 2.;', '#endif',
    ' if (vM.x < 32. && vM.w < .5) { vec2 ce = floor(vU * vec2(4., -4.)); float r = hash(ce + vM.y * 7.), fl = hash(vec2(ce.y, vM.y * 3.)), ho = (vM.x > 3.5 && vM.x < 5.5) || (vM.x > 13.5 && vM.x < 21.5) ? 1. : 0.; float on = step(.56, mix(r * .22 + fl * .84, r * .8 + fl * .25, ho)); em *= on * (.62 + .38 * mix(fl, r, ho)); if (on < .5) { t.rgb = mix(t.rgb, vec3(.085, .10, .145), smoothstep(0., .45, k)); k = 0.; } }',
    ' vec3 a = min(t.rgb, .5) * 2.08 * vC.rgb; a *= a; vec3 n = texture(nlT, uv).rgb; n = n * n * 2.2; { vec2 cr = vP.xz - hl.xy; float cf = dot(cr, hl.zw), cs = abs(dot(cr, vec2(-hl.w, hl.z))); if (cf > 1.5 && cf < 130. && h < 5. && cs < .56 * (cf + 2.5)) { float hq = 1. - cs / (.56 * (cf + 2.5)); n += vec3(2.5, 2.3, 1.95) * (smoothstep(1., 13., cf) * exp(-cf * .036) * hq * hq * (1.6 - .6 * hq) * exp(-max(h, 0.) * 1.3)); } } n /= 1. + .35 * max(n.r, max(n.g, n.b)); float fall = exp(-max(h, 0.) * .13); if (N.y < -.5) fall *= .6;',
    ' vec3 c = a * (n * fall * vC.a + ambC * op * .5) * (1. - k) + em * em * k * (vM.w == 2. ? 1.25 : 1.);', ' if (vM.w == 13.) c = a * (.62 + .30 * dot(N, normalize(vec3(-V.x, .6, -V.z))));',
    ' if (vM.w == 7.) c = vec3(1.6, 1.45, 1.2);',
    ' if (N.y > .6 && vM.z > 0.) { float f = pow(1. - abs(V.y), 5.) * (vM.z / 255. * 1.6 + wet); if (f > .03 || vM.z > 250.) { f = max(0., f - .03) * 1.1; vec2 d = normalize(V.xz); vec3 w = vec3(0.); { vec3 s = texture(nlT, uv + d * 8. * bkM.zw).rgb; w = s * s * 2.2; s = texture(nlT, uv + d * 19. * bkM.zw).rgb; w += s * s * 2.2; } c += w * f * .42; if (vM.z > 250.) { vec3 r = sky(reflect(V, N)); c += r * r * .5 + w * .16; } } }',
    '#endif',
    '#ifndef NIGHT', ' c = max(c, 0.); c /= 1. + .20 * c * c;', '#endif', ' c = sqrt(max(c, 0.)); float fg = clamp((dist - fog.x) * fog.y, 0., 1.); fg = fg * fg * fog.z; ' + (C.dusk ? 'float sg = pow(max(dot(V, normalize(sun)), 0.), 5.); vec3 fC = mix(fogC, vec3(1.0, .66, .40), sg * .85); fg = min(1., fg * (1. + sg * .7) + sg * smoothstep(80., 600., dist) * .20); c = mix(c, fC, fg); float sd2 = max(dot(V, normalize(sun)), 0.), sg2 = pow(sd2, 60.) * .50 + pow(sd2, 14.) * .14; c = mix(c, vec3(1.08, .84, .58), min(.8, sg2) * smoothstep(12., 200., dist));' : 'c = mix(c, fogC, fg);') + ' o = vec4(c, 1.); }'].join('\n'); }
  function mat(cut, tx) {
    var m = new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: VS, fragmentShader: (cut ? '#define CUT\n' : '') + (C.night ? '#define NIGHT\n' : '') + (JRD.LITE ? '#define LITE\n' : '') + mkFS(), side: cut ? THREE.DoubleSide : THREE.FrontSide, extensions: { derivatives: true } });
    m.uniforms = { tx: { value: tx }, bkT: JRD.BAKE.uni.bkT, bkM: JRD.BAKE.uni.bkM, bkY: JRD.BAKE.uni.bkY, nlT: U.nl, skT: U.sk, sun: U.sun, sunC: U.sunC, ambC: U.ambC, fogC: U.fogC, fog: U.fog, wet: U.wet, hl: U.hl, me: U.me, dr: U.dr, dq: U.dq, rdT: U.rdT, rdM: U.rdM, skA: U.skA, skB: U.skB }; return m;
  }
  var LOOK = {   // 도시·시간대별 빛: 햇빛 색, 하늘빛 색, 안개 색, 안개 [시작, 1/길이, 세기], 젖음
    osaka: { day: [[1.86, 1.66, 1.30], [.42, .485, .60], 0xcdd8e0, [120, 1 / 900, .75], .02], night: [[0, 0, 0], [.10, .105, .15], 0x2c2b36, [80, 1 / 800, .6], .10] },
    sapporo: { day: [[.98, .92, .80], [.60, .66, .76], 0xdbe0e6, [90, 1 / 800, .8], .12], night: [[0, 0, 0], [.12, .125, .17], 0x3a3a46, [70, 1 / 700, .65], .16] },
    tokyo: { dusk: [[2.45, 1.22, .52], [.235, .235, .35], 0xc99888, [70, 1 / 600, .85], .0], day: [[1.2, 1.13, 1.0], [.50, .58, .68], 0xc6d6e2, [140, 1 / 950, .7], .0], night: [[0, 0, 0], [.10, .105, .15], 0x292a36, [80, 1 / 800, .6], .08] }
  };
  C.LOOK = LOOK; C.liveU = function () { return U; }; C.WK = function () { return WK; }; C.strip = function (s, sd) { return strip(s, sd); }; C.ixs = function () { return G.ix; };
  C.allFaces = function () { var p = parts[0], r = seg * p.row, V = JRD.Q.name === 'low' ? p.vis2 : JRD.Q.name === 'mid' ? p.vis1 : p.vis, o = [], t; for (t = 0; t < p.idx.length / 3; t++) if (V[r + (t >> 3)] >> (t & 7) & 1) o.push(p.idx[t * 3], p.idx[t * 3 + 1], p.idx[t * 3 + 2]); return new Uint32Array(o); };   // 시험용
  function tex(im, mip) { var t = new THREE.Texture(im); t.flipY = false; t.wrapS = THREE.RepeatWrapping; t.wrapT = THREE.ClampToEdgeWrapping; t.generateMipmaps = !!mip; t.minFilter = mip ? (JRD.Q.name === 'high' ? THREE.LinearMipmapLinearFilter : THREE.LinearMipmapNearestFilter) : THREE.LinearFilter; t.needsUpdate = true; return t; }
  // 밤 길 빛: 구운 빛지도에 덧붙인 간판(js/signs.js)의 색만 더한다(구운 간판의 색은 light.py 가 이미 넣었다)
  function pools(im) { var w = im.width, h = im.height, c = document.createElement('canvas'), x, d, i, m, I, SP = C.extra ? spill(w, h) : []; c.width = w; c.height = h; x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(im, 0, 0);
    { var t = document.createElement('canvas'), y = t.getContext('2d'), tw = t.width = Math.ceil(w / 40), th = t.height = Math.ceil(h / 40); y.imageSmoothingQuality = 'high'; y.filter = 'blur(1px)'; y.drawImage(im, 0, 0, tw, th); y.filter = 'none'; y.globalAlpha = .38; y.fillStyle = '#000'; y.fillRect(0, 0, tw, th); x.globalCompositeOperation = 'lighten'; x.imageSmoothingQuality = 'high'; x.drawImage(t, 0, 0, w, h); x.globalCompositeOperation = 'source-over'; }   // 등이 없는 넓은 교차로·다리 가운데가 새까맣게 끊기지 않게 둘레 평균을 바닥으로 깐다
    { var LP = { osaka: [[524, 11], [524, -11], [541, 11], [541, -11], [558, 11], [558, -11], [575, 11], [575, -11]] }[C.name] || [], bm = JRD.BAKE.uni.bkM.value, e = {};   // 가로등 빛이 없던 다리 위: 은은한 흰빛 웅덩이 [s, lat]
      x.globalAlpha = 1; x.globalCompositeOperation = 'lighter'; LP.forEach(function (q) { T.sample(q[0], e); var px = (e.x + e.nx * q[1] - bm.x) * bm.z * w, py = (e.z + e.nz * q[1] - bm.y) * bm.w * h, r = 17 * bm.z * w, gr = x.createRadialGradient(px, py, 0, px, py, r); gr.addColorStop(0, 'rgba(92,90,84,1)'); gr.addColorStop(.45, 'rgba(46,45,42,1)'); gr.addColorStop(1, 'rgba(0,0,0,1)'); x.fillStyle = gr; x.fillRect(px - r, py - r, 2 * r, 2 * r); }); x.globalCompositeOperation = 'source-over'; }
    if (C.extra) { I = x.getImageData(0, 0, w, h); d = I.data; for (i = 0; i < w * h; i++) for (m = 0; m < 3; m++) if (SP[i * 3 + m] > .002) { var v = d[i * 4 + m] / 255; d[i * 4 + m] = Math.min(255, Math.sqrt(v * v + SP[i * 3 + m] * .7) * 255); } x.putImageData(I, 0, 0); } return c; }
  // 켜진 간판·전광판·가게 앞: 그 그림의 평균색을 앞 바닥에 번지게 한다(면마다 1번, 로딩 때 한 번)
  function spill(w, h) { var N = new Float32Array(w * h * 3); one(C.extra); function one(o) { var A = o.g.attributes, P = A.position.array, M = A.cmt, V = A.cuv, I = o.idx, px = C.sheets.map(function (s) { var c = document.createElement('canvas'), x; c.width = c.height = 132; x = c.getContext('2d', { willReadFrequently: true }); x.imageSmoothingQuality = 'high'; x.drawImage(s, 0, 0, 132, 132); return x.getImageData(0, 0, 132, 132).data; }), b = JRD.BAKE.uni.bkM.value, sx = b.z * w, sz = b.w * h, t, k;
    for (t = 0; t < o.nt; t++) { var i = I[t * 3], kd = M.getW(i); if (kd !== 1 && kd !== 2 && kd !== 3) continue; var j = I[t * 3 + 1], q = I[t * 3 + 2], ax = P[j * 3] - P[i * 3], ay = P[j * 3 + 1] - P[i * 3 + 1], az = P[j * 3 + 2] - P[i * 3 + 2], cx = P[q * 3] - P[i * 3], cy = P[q * 3 + 1] - P[i * 3 + 1], cz = P[q * 3 + 2] - P[i * 3 + 2], nx = ay * cz - az * cy, ny = az * cx - ax * cz, nz = ax * cy - ay * cx, l = Math.sqrt(nx * nx + ny * ny + nz * nz), ar = l / 2; if (ar < .5 || Math.abs(ny) > l * .4) continue;
      var x = o.cx[t], z = o.cz[t], y = (P[i * 3 + 1] + P[j * 3 + 1] + P[q * 3 + 1]) / 3 - JRD.track.groundY(x, z); if (y > 32 || y < 0) continue; var ly = M.getX(i), S = px[ly >> 4]; if (!S) continue; var u = [i, j, q].map(function (e) { var a = V.getX(e) / 1024; return a; }), v = [i, j, q].map(function (e) { return V.getY(e) / 1024; }), r = 0, g = 0, B = 0, n = 0, e, f; for (e = 1; e < 6; e++) for (f = 1; f < 6 - e; f++) { var a1 = e / 6, a2 = f / 6, U1 = u[0] + (u[1] - u[0]) * a1 + (u[2] - u[0]) * a2, V1 = v[0] + (v[1] - v[0]) * a1 + (v[2] - v[0]) * a2; U1 -= Math.floor(U1); V1 -= Math.floor(V1); k = (((ly >> 2 & 3) * 33 + 1 + (V1 * 31 | 0)) * 132 + (ly & 3) * 33 + 1 + (U1 * 31 | 0)) * 4; r += S[k] * S[k]; g += S[k + 1] * S[k + 1]; B += S[k + 2] * S[k + 2]; n++; }
      n *= 65025; r /= n; g /= n; B /= n; var m = (r + g + B) / 3, st = kd === 1 ? 1.25 : 1.8; r = Math.max(0, m + (r - m) * st); g = Math.max(0, m + (g - m) * st); B = Math.max(0, m + (B - m) * st); var d = kd === 1 ? 2.6 : 2 + y * .55, X = (x + nx / l * d - b.x) * sx, Z = (z + nz / l * d - b.y) * sz, R = kd === 1 ? 7 : Math.min(26, 7 + y * .9), pw = kd === 1 ? Math.min(.5, ar * .05) : Math.min(1.1, ar * .16) / (1 + y * .10), hh = kd === 1 ? 2.4 : 2.5 + y * .7; R *= sx; hh *= sx;
      for (e = Math.max(0, Z - R | 0); e <= Math.min(h - 1, Z + R); e++) for (f = Math.max(0, X - R | 0); f <= Math.min(w - 1, X + R); f++) { var dd = (f + .5 - X) * (f + .5 - X) + (e + .5 - Z) * (e + .5 - Z), qq = 1 - dd / (R * R); if (qq <= 0) continue; qq *= pw * hh * hh / (hh * hh + dd); k = (e * w + f) * 3; N[k] += r * qq; N[k + 1] += g * qq; N[k + 2] += B * qq; } } }
    var k, m;
    for (k = 0; k < N.length; k += 3) { m = 1 / (1 + (N[k] + N[k + 1] + N[k + 2]) * .9); var l = (N[k] + N[k + 1] + N[k + 2]) / 3 * .32; N[k] = (N[k] * .68 + l) * m; N[k + 1] = (N[k + 1] * .68 + l) * m; N[k + 2] = (N[k + 2] * .68 + l) * m; } return N; }
  // 하늘 그림의 띠 평균색(유리 반사용: 지평선 쪽·위쪽)
  function skc(y0, y1) { var c = document.createElement('canvas'), x, d, i, r = [0, 0, 0]; c.width = 32; c.height = 32; x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(C.skyI, 0, C.skyI.height * y0, C.skyI.width, C.skyI.height * (y1 - y0), 0, 0, 32, 32); d = x.getImageData(0, 0, 32, 32).data; for (i = 0; i < 4096; i++) if ((i & 3) < 3) r[i & 3] += d[i] / 255 / 1024; return r; }
  function build(scene, Q) {
    var R = JRD.main.get().renderer, L = (LOOK[C.name] || LOOK.osaka)[C.night ? 'night' : C.dusk ? 'dusk' : 'day'], v3 = function (a) { return { value: new THREE.Vector3(a[0], a[1], a[2]) }; }, fc = new THREE.Color(L[2]), su = C.sunDir || G.sun;
    var st = tex(C.skyI, true); st.flipY = true; U = { sk: { value: st }, nl: { value: C.nlI ? tex(pools(C.nlI), true) : null }, sun: v3(su), sunC: v3(L[0]), ambC: v3(L[1]), fogC: v3([fc.r, fc.g, fc.b]), fog: v3(L[3]), wet: { value: L[4] }, hl: { value: new THREE.Vector4(0, 0, 0, 0) }, me: { value: new THREE.Vector4(0, 0, 0, 0) }, skA: v3(skc(.62, .84)), skB: v3(skc(.08, .38)), rdT: { value: null }, rdM: { value: new THREE.Vector4(0, 0, 1, 1) }, dr: { value: [0, 1, 2].map(function () { return new THREE.Vector4(); }) }, dq: { value: [0, 1, 2].map(function () { return new THREE.Vector4(); }) } }; U.fog.value = new THREE.Vector4(L[3][0], L[3][1], L[3][2], 0); JRD.CARP.city(U);
    var size = Q.name === 'low' ? 256 : 512, tx = arrayTex(R, C.sheets, G.nl + (C.moreLayers || 0), 4, size), ct = arrayTex(R, [C.cut], 6, 6, size, true); C.sheets = C.cut = null; C.tx = function () { return tx; }; group = new THREE.Group(); scene.add(group); parts = [];
    if (JRD.DRESS) JRD.DRESS.build(group, tx);
    C.geo.forEach(function (o, i) { var m = new THREE.Mesh(o.g, mat(i === 1, i ? ct : tx)); m.frustumCulled = false; m.matrixAutoUpdate = false; if (i) m.renderOrder = -1;   /* 나무를 먼저: 잎에 가려질 건물을 칠하지 않는다 */ if (i && Q.antialias) m.material.alphaToCoverage = false;
      var mx = 0, s, k, b, n; for (s = 0; s < G.seg; s++) { n = 0; for (k = 0; k < o.row; k++) { b = o.vis[s * o.row + k]; while (b) { n += b & 1; b >>= 1; } } if (n > mx) mx = n; }
      o.ids = new Uint32Array(mx); o.d = new Uint16Array(mx); o.m = m; group.add(m); parts.push(o); C.parts = parts; });
    if (C.extra) { var xm = new THREE.Mesh(C.extra.g, parts[0].m.material); xm.frustumCulled = false; xm.matrixAutoUpdate = false; xm.renderOrder = -.5; group.add(xm); if (JRD.LITE_DRAW) cells(group, xm); }   // 덧붙인 간판(dress.js)
    // 하늘: 파노라마 돔(카메라를 따라다닌다)
    var g = new THREE.SphereBufferGeometry(500, 48, 24), sm = new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, uniforms: { skT: U.sk }, side: THREE.BackSide, depthWrite: false, depthTest: true,
      vertexShader: 'out vec2 vD; void main() { vD = vec2(-uv.x - .25, uv.y * 1.75 - .75); vec4 p = projectionMatrix * vec4(mat3(viewMatrix) * position, 1.); gl_Position = p.xyww; }', fragmentShader: 'uniform sampler2D skT; in vec2 vD; out vec4 o; void main() { vec2 w = vec2(vD.x, clamp(vD.y, .003, .997)); o = vec4(textureLod(skT, w, 0.).rgb, 1.); }' });
    sky = new THREE.Mesh(g, sm); sky.frustumCulled = false; sky.renderOrder = 50; group.add(sky);
    // 차·사람용 빛(정적 도시는 안 쓴다)
    sunL = new THREE.DirectionalLight(C.night ? 0x8fa0c8 : 0xfff2dc, C.night ? .10 : 1.0); sunL.position.set(su[0] * 100, su[1] * 100, su[2] * 100); hemi = new THREE.HemisphereLight(C.night ? 0xffe2b8 : 0xdfe9f4, C.night ? 0x5a4c3c : 0x8f8f8c, C.night ? .82 : .86); scene.add(sunL, sunL.target, hemi); W.sun = sunL;
    scene.fog = new THREE.Fog(L[2], L[3][0] + 60, 900); scene.background = null; C.U = U; if (C.onBuilt) C.onBuilt(group, parts, U); mkLists(); seg = -1; C.builds = 0; C.setSeg(0); mkWalk(scene, Q);
  }
  // v11 lite: 덧붙인 간판을 100 m 칸으로 나눠 화면 밖은 거른다(그림은 같다)
  function cells(group, m) {
    var g = m.geometry, P = g.attributes.position.array, I = g.index.array, B = {}, t, v = new THREE.Vector3(), box = new THREE.Box3();
    for (t = 0; t < I.length; t += 3) { var k = Math.floor(P[I[t] * 3] / 100) + ',' + Math.floor(P[I[t] * 3 + 2] / 100); (B[k] || (B[k] = [])).push(I[t], I[t + 1], I[t + 2]); }
    Object.keys(B).forEach(function (k) { var a = B[k], s = new THREE.BufferGeometry(), n, i; for (n in g.attributes) s.setAttribute(n, g.attributes[n]); s.setIndex(new THREE.BufferAttribute(new Uint32Array(a), 1)); box.makeEmpty(); for (i = 0; i < a.length; i++) box.expandByPoint(v.fromArray(P, a[i] * 3)); s.boundingSphere = box.getBoundingSphere(new THREE.Sphere());
      var c = new THREE.Mesh(s, m.material); c.matrixAutoUpdate = false; c.renderOrder = m.renderOrder; group.add(c); });
    group.remove(m);
  }
  // 구간이 바뀌거나 보는 방향이 12° 넘게 돌았을 때만: 보이는 면을 가까운 것부터 색인에 담는다.
  // 화면 밖(화면 반각 + 16° 바깥, 구간 안에서 카메라가 움직이는 만큼 rad(18m~) 여유)의 면은 담지 않는다
  var R0 = 30;
  // 구간 s 에서 보일 수 있는 면(방향과 무관한 것만 거른다)을 가까운 것부터. 로딩 때 구간마다 한 번 만들어 두면 달리는 동안 전체 비트(51만 면)를 훑지 않는다
  function segList(p, s, r0) {
    var n = 0, k, b, j, r = s * p.row, H = C._h || (C._h = new Uint32Array(386)), F = p.m.renderOrder === 0 ? p.pl : null, o = {}; T.sample((s + .5) * T.length / G.seg, o); var oy = T.groundY ? T.groundY(o.x, o.z) : 0, V = JRD.Q.name === 'low' ? p.vis2 : JRD.Q.name === 'mid' ? p.vis1 : p.vis; H.fill(0);
    for (k = 0; k < p.row; k++) { b = V[r + k]; if (!b) continue; for (j = 0; j < 8; j++) if (b >> j & 1) { var t = k * 8 + j, dx = p.cx[t] - o.x, dz = p.cz[t] - o.z; if (F) { var t4 = t * 4, ny = F[t4 + 1]; if (F[t4] * o.x + F[t4 + 2] * o.z + ny * (oy + (ny > 0 ? 16 : -4)) + Math.sqrt(1 - Math.min(1, ny * ny)) * r0 < F[t4 + 3]) continue; } var ds = Math.sqrt(dx * dx + dz * dz); if (F && ds > 60 && p.ar[t] < ds - r0) continue; if (F && JRD.LITE_DRAW && ds > 45 && p.ar[t] < (ds - r0) * 2.6) continue;   /* 화면에서 넓이가 1픽셀도 안 되는 먼 조각 */ var d = Math.min(127, ds / 5 | 0) + (p.late[t] | 0) * 128; p.ids[n] = t; p.d[n] = d; H[d + 1]++; n++; } }
    for (k = 0; k < 384; k++) H[k + 1] += H[k];
    var out = new Uint32Array(n); for (k = 0; k < n; k++) out[H[p.d[k]]++] = p.ids[k]; return out;
  }
  // v13: 구간별 색인 버퍼를 로딩 때 만들어 두고, 달리는 동안에는 바꿔 끼우기만 한다(다시 채우기·올리기 없음). 화면 밖 면은 그래픽 카드가 버린다
  // 구간마다 둘: 전 방향(all), 길 방향을 볼 때 쓰는 것(fwd: 화면 반각 + 0.3 rad 밖을 뺀다)
  var built = 0, hd = [];
  function halfA() { var c = JRD.main.get().camera, up = Math.abs(c.matrixWorld.elements[9]); return Math.atan(Math.tan(c.fov * Math.PI / 360) * Math.max(1, c.aspect) / Math.max(.2, Math.cos(Math.asin(Math.min(1, up)) + c.fov * Math.PI / 360))) + .28; }
  function mkGeo(p, L) { var A = new Uint32Array(L.length * 3), I = p.idx, k, t, g = new THREE.BufferGeometry(), n; for (k = 0; k < L.length; k++) { t = L[k] * 3; A[k * 3] = I[t]; A[k * 3 + 1] = I[t + 1]; A[k * 3 + 2] = I[t + 2]; } for (n in p.g.attributes) g.setAttribute(n, p.g.attributes[n]); g.setIndex(new THREE.BufferAttribute(A, 1)); g.boundingSphere = p.g.boundingSphere; return g; }
  function mkLists() {
    var o = {}; built = Math.min(1.45, halfA() + .3); var ca = Math.cos(built), sa = Math.sin(built);
    parts.forEach(function (p) { p.all = []; p.fwd = []; for (var s = 0; s < G.seg; s++) { var L = segList(p, s, R0); T.sample((s + .5) * T.length / G.seg, o); var fl = Math.sqrt(o.tx * o.tx + o.tz * o.tz) || 1, fx = o.tx / fl, fz = o.tz / fl, ax = fx * sa + fz * ca, az = fz * sa - fx * ca, bx = fx * sa - fz * ca, bz = fz * sa + fx * ca; hd[s] = Math.atan2(fx, fz);
      p.all[s] = mkGeo(p, L); p.fwd[s] = mkGeo(p, L.filter(function (t) { var dx = p.cx[t] - o.x, dz = p.cz[t] - o.z, rr = -p.cr[t] - R0; return dx * ax + dz * az >= rr && dx * bx + dz * bz >= rr; })); } });
  }
  // 시작 준비 그리기 때 모든 구간 버퍼를 한 번에 올린다. 돌려주는 함수로 치운다
  C.prewarm = function () { var l = []; parts.forEach(function (p) { (p.all || []).concat(p.fwd || []).forEach(function (g) { var m = new THREE.Mesh(g, p.m.material); m.frustumCulled = false; group.add(m); l.push(m); }); }); return function () { l.forEach(function (m) { group.remove(m); }); }; };
  C.resetSeg = function () { seg = -1; };
  C.setSeg = function (s) { if (s !== seg) { seg = s; C.builds = (C.builds || 0) + 1; if (JRD.signals.range) JRD.signals.range((s + .5) * T.length / G.seg); }
    var e = JRD.main.get().camera.matrixWorld.elements, dy = Math.atan2(-e[8], -e[10]) - hd[s], front = e[8] * e[8] + e[10] * e[10] > .09 && Math.abs(Math.atan2(Math.sin(dy), Math.cos(dy))) + halfA() <= built;
    for (var i = 0; i < parts.length; i++) { var p = parts[i], g = front ? p.fwd[s] : p.all[s]; if (p.m.geometry !== g) { p.m.geometry = g; p.ix = g.index; p.n = g.index.count / 3; } } };
  // 보도를 걷는 사람(InstancedMesh 1개 = 드로콜 1): 차 앞뒤 100m 안에서만 돌려 쓴다. 자리는 구울 때 잰 보도 폭(G.walk, 4m 마다)
  var WK = [], walkers = null, wt = 0, wo = {}, m4 = new THREE.Matrix4(), qa = new THREE.Quaternion(), v3a = new THREE.Vector3(), v3b = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0);
  function mkWalk(scene, Q) { WK = []; walkers = null; if (!G.walk || !JRD.PEOPLE) return; var n = Q.name === 'low' ? 6 : Q.name === 'mid' ? 24 : 34, r = JRD.rng(7), i; walkers = JRD.PEOPLE.make(n, 41, Q.name !== 'high'); for (i = 0; i < n; i++) WK.push({ o: ((i + .5) / n - .5) * 200, sd: r() < .5 ? 0 : 1, f: r(), v: (r() < .5 ? -1 : 1) * (.95 + r() * .5), h: .92 + r() * .13, w: 0, s: null }); scene.add(walkers); C.walkers = walkers; }
  function strip(s, sd) { var n = G.walk.length / 4, i = Math.floor(s / 4) % n, j = (i + sd * n) * 2, a = G.walk[j], b = G.walk[j + 1], k = ((i + 1) % n + sd * n) * 2, u = s / 4 - Math.floor(s / 4); if (!b) return null; if (!G.walk[k + 1]) return [a, b]; return [a + (G.walk[k] - a) * u, b + (G.walk[k + 1] - b) * u]; }
  var see = [];
  C.walk = function (dt) { if (!walkers) return; var P = JRD.car.state, L = T.length, i, o, d, w, l, g, y, nx; wt += dt; walkers.P.time(wt * 6.4);
    var e = JRD.main.get().camera.matrixWorld.elements, fl = Math.sqrt(e[8] * e[8] + e[10] * e[10]) || 1;
    for (i = 0; i < WK.length; i++) { o = WK[i]; if (o.s === null) o.s = ((P.s + o.o) % L + L) % L; d = o.s - P.s; d -= Math.round(d / L) * L; if (d > 140 || d < -140) { o.s = ((P.s + o.o) % L + L) % L; o.lat = undefined; o.w = 0; o.job = null; o.look = 0; } else if (d > 104 || d < -104) { o.job = null; o.s = ((P.s + (d > 0 ? -100 : 100)) % L + L) % L; o.lat = undefined; o.w = 0; }
      var J = o.job, kk = 1; if (o.look > 0) { o.look -= dt; kk = 0; } else if (J) { kk = JRD.LIVE.job(o, dt, P); J = o.job; } else if (o.w > 0) { o.w -= dt; if (o.w <= 0) o.v = -o.v; } else { nx = ((o.s + o.v * dt) % L + L) % L; w = strip(nx, o.sd); if (w || !strip(o.s, o.sd)) o.s = nx; else o.w = 3 + (i % 5) * 2.5; }
      w = strip(o.s, o.sd); if (!w && !J) { m4.makeScale(0, 0, 0); walkers.P.put(i, m4); o.lat = undefined; o.px = undefined; see[i] = false; continue; }
      if (J) l = J.lat; else { l = (w[0] + (w[1] - w[0]) * o.f) / 100; if (o.lat === undefined) o.lat = l; if (!(o.look > 0)) o.lat += Math.max(-.5 * dt, Math.min(.5 * dt, l - o.lat)); l = (o.sd ? -1 : 1) * o.lat; } T.sample(o.s, wo); g = o.v > 0 ? 1 : -1; v3a.set(wo.x + wo.nx * l, 0, wo.z + wo.nz * l); o.px = v3a.x; o.pz = v3a.z; y = T.groundY(v3a.x, v3a.z) + .15 * (J ? Math.max(0, Math.min(1, Math.max(l - J.a, J.b - l) * 3)) : 1); if (o.w > 0 && !J) kk = 0; walkers.P.walk(i, kk); v3a.y = y + (!(kk & 1) ? 0 : Math.abs(Math.cos(wt * 6.4 + i)) * .025);
      d = Math.atan2(wo.tx * g, wo.tz * g); if (o.look > 0) d = Math.atan2(JRD.car.R.x - o.px, JRD.car.R.z - o.pz); else if (J) d = Math.atan2(wo.tx * (J.fs || 0) + wo.nx * (J.fl || 0), wo.tz * (J.fs || 0) + wo.nz * (J.fl || 0)); o.y = o.y === undefined ? d : o.y + Math.atan2(Math.sin(d - o.y), Math.cos(d - o.y)) * Math.min(1, dt * 4); qa.setFromAxisAngle(UP, o.y); v3b.set(o.h, o.h, o.h); m4.compose(v3a, qa, v3b); walkers.P.put(i, m4); see[i] = Math.abs(e[9]) > .7 || ((o.px - e[12]) * e[8] + (o.pz - e[14]) * e[10]) / fl < 2.5; }
    walkers.P.pack(see); };
  // ── 4. 신호 렌즈(signals.js 가 부른다) ──
  C.stopS = function (i, dir) { var q = G.ix[i]; return dir === -1 ? q.s + q.z + 4.2 : q.s - q.z - 4.2; };
  C.lamps = function (B, i, put, man, ST, WK) {
    G.sig.forEach(function (q) { if (q.i !== i) return; var a = q.a, ca = Math.cos(a), sa = Math.sin(a), p = q.p, k, r = .15;
      if (q.t === 2) { put(q.g, function () { man(B, p[0], p[1] + .17, p[2], a, ST); }); put(q.g + 1, function () { man(B, p[0], p[1] - .17, p[2], a, WK); }); return; }
      for (k = 0; k < 3; k++) (function (k) { var u = q.t ? 0 : (k - 1) * .38, v = q.t ? (k - 1) * .38 : 0, x = p[0] + ca * u, z = p[2] - sa * u, y = p[1] + v; put(q.g + k, function () { B.cyl(r, r, .006, 14, 0, x, y, z, Math.PI / 2, a); }); put(q.g + k, function () { B.cyl(r * .62, r * .62, .004, 10, 0, x + sa * .006, y, z + ca * .006, Math.PI / 2, a); }, 1); })(k);
    }); };
  // ── 5. 엔진에 끼우기 ──
  var W = JRD.world, w0 = {}; ['build', 'update', 'stats', 'updateShadow', 'fakeShadows', 'sort'].forEach(function (k) { w0[k] = W[k]; });
  var tb = T.build; T.build = function (s, Q) { if (!isCity()) return tb && tb.apply(T, arguments); };
  W.build = function (s, Q, p) { if (!isCity()) return w0.build.apply(W, arguments); JRD.Q.shadows = false; var k = 0; return function () { if (k++ === 0) { p && p(.4); return false; } if (!C.on) throw new Error(C.err || 'city'); build(s, Q); return true; }; };
  W.update = function (cam, s) { if (!isCity()) return w0.update.apply(W, arguments); if (!parts.length) return; var l = T.locate(cam.x, cam.z, s); if (C.night) C.beam(JRD.car.R); JRD.main.get().camera.updateMatrixWorld();   /* 순간이동 직후 첫 프레임: 지난 프레임의 방향으로 면을 고르지 않게 */ C.setSeg(Math.min(G.seg - 1, Math.floor(l.s / T.length * G.seg))); };
  // 밤: 내 차 전조등이 비추는 길. 셰이더의 계산 한 줄이라 광원·드로콜이 늘지 않는다
  C.beam = function (c) { if (U && U.hl) U.hl.value.set(c.x, c.z, -Math.sin(c.yaw), -Math.cos(c.yaw)); };
  W.stats = function () { return isCity() ? { seg: seg, tris: parts.map(function (p) { return p.n; }) } : w0.stats ? w0.stats.apply(W, arguments) : null; };
  W.updateShadow = function () { return isCity() ? false : w0.updateShadow && w0.updateShadow.apply(W, arguments); };
  W.fakeShadows = function () { return isCity() ? 0 : w0.fakeShadows && w0.fakeShadows.apply(W, arguments); };
  W.sort = function (a, b) { return isCity() ? (a.renderOrder - b.renderOrder || a.z - b.z || a.id - b.id) : w0.sort(a, b); };
})();
