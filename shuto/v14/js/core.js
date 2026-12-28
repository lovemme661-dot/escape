// core.js — 공용 기반: 네임스페이스, 화질 프리셋, 난수, 지오메트리 병합 도구, 공용 재질
// 모든 파일은 전역 JRD 하나만 쓴다. (three.js r128, 일반 <script>)
var JRD = window.JRD = {};
JRD.VERSION = '수도고 v14';

// ── 화질 프리셋 ─────────────────────────────────────────────
// density: 풍경 물체 수 배율 / drawDist: 안개 끝(m) = 청크 표시 거리 / carDetail: 0·1·2
JRD.QUALITY = {
  low:  { name:'low',  label:'저화질', pixelScale:0.75, maxDPR:1.5, maxPixels:1.0e6, antialias:true, shadows:false, shadowSize:0,
          drawDist:260, density:0.4, carDetail:0, traffic:2, grass:false },
  mid:  { name:'mid',  label:'중화질', pixelScale:1.0, maxDPR:2, maxPixels:2.1e6, antialias:true, shadows:false, shadowSize:0,
          drawDist:420, density:0.75, carDetail:1, traffic:4, grass:true },
  high: { name:'high', label:'고화질', pixelScale:1.0, maxDPR:2, maxPixels:3.4e6, antialias:true,  shadows:true,  shadowSize:1024,
          drawDist:600, density:1.0, carDetail:2, traffic:6, grass:true }
};
JRD.Q = JRD.QUALITY.mid;

// ── v11: 그래픽 카드 등급. lite = 내장·휴대기기(셰이더 절약 + 중·저화질은 그리기도 가볍게), full = v10 그대로. 주소 ?tier=lite|full 로 강제(시험용)
JRD.LITE = false; JRD.LITE_DRAW = false;
JRD.classifyGPU = function (n, mobile) {
  if (!n || /^(webkit webgl|unknown|\?)$/i.test(n)) return null;
  if (/swiftshader|llvmpipe|software|basic render/i.test(n)) return 'lite';
  if (/geforce|quadro|\brtx\b|\bgtx\b|radeon (rx|pro)\b|arc\(tm\) a\d|arc a\d/i.test(n)) return 'full';
  if (/intel.*(u?hd graphics|iris|graphics)|\bu?hd graphics\b|radeon(\(tm\))? graphics|radeon(\(tm\))? (rx )?vega( \d+)? graphics|vega \d+ graphics|mali|adreno|powervr/i.test(n)) return 'lite';
  if (/apple/i.test(n)) return mobile ? 'lite' : 'full';
  return 'full';
};
JRD.gpuTier = function () {
  if (JRD.tierInfo) return JRD.tierInfo;
  var name = '', tier = null, how = 'name', gl = null;
  var mobile = typeof navigator !== 'undefined' && (/iphone|ipad|android/i.test(navigator.userAgent) || (navigator.maxTouchPoints > 1 && /macintosh/i.test(navigator.userAgent)));
  try { var c = document.createElement('canvas'); gl = c.getContext('webgl2', { powerPreference: 'high-performance' }); var x = gl && gl.getExtension('WEBGL_debug_renderer_info'); name = gl ? String(gl.getParameter(x ? x.UNMASKED_RENDERER_WEBGL : gl.RENDERER)) : ''; } catch (e) {}
  var m = typeof location !== 'undefined' && /[?&]tier=(lite|full)/.exec(location.search);
  if (m) { tier = m[1]; how = 'forced'; } else tier = JRD.classifyGPU(name, mobile);
  if (!tier) { how = 'bench'; tier = gl && JRD.fillBench(gl) > 7 ? 'lite' : 'full'; }   // 이름을 못 읽을 때: 짧은 채우기 시험
  try { var l = gl && gl.getExtension('WEBGL_lose_context'); if (l) l.loseContext(); } catch (e) {}
  JRD.LITE = tier === 'lite';
  return (JRD.tierInfo = { tier: tier, name: name, how: how });
};
// 1024² 화면을 그림 읽기 8번짜리 셰이더로 12번 칠하는 시간(ms)
JRD.fillBench = function (gl) {
  try {
    var sh = function (t, s) { var o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); return o; }, p = gl.createProgram(), px = new Uint8Array(4), i;
    gl.canvas.width = gl.canvas.height = 1024; gl.viewport(0, 0, 1024, 1024);
    gl.attachShader(p, sh(gl.VERTEX_SHADER, '#version 300 es\nvoid main(){vec2 q=vec2((gl_VertexID<<1)&2,gl_VertexID&2);gl_Position=vec4(q*2.-1.,0.,1.);}'));
    gl.attachShader(p, sh(gl.FRAGMENT_SHADER, '#version 300 es\nprecision highp float;uniform sampler2D t;out vec4 o;void main(){vec4 c=vec4(0.);for(int i=0;i<8;i++)c+=texture(t,gl_FragCoord.xy/97.+float(i)*.13+c.xy*.01);o=c/8.;}'));
    gl.linkProgram(p); gl.useProgram(p); var tx = gl.createTexture(), d = new Uint8Array(256 * 256 * 4); for (i = 0; i < d.length; i++) d[i] = i * 73 & 255; gl.bindTexture(gl.TEXTURE_2D, tx); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 256, 256, 0, gl.RGBA, gl.UNSIGNED_BYTE, d); gl.generateMipmap(gl.TEXTURE_2D);
    gl.drawArrays(gl.TRIANGLES, 0, 3); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px);
    var t0 = performance.now(); gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); for (i = 0; i < 12; i++) gl.drawArrays(gl.TRIANGLES, 0, 3); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); return performance.now() - t0;
  } catch (e) { return 0; }
};
// lite 중·저화질: 안쪽 해상도 상한(1600x900 / 1280x720)
JRD.applyTier = function (Q) { JRD.gpuTier(); JRD.LITE_DRAW = JRD.LITE && Q.name !== 'high'; if (JRD.LITE_DRAW) Q.maxPixels = Q.name === 'mid' ? 1.44e6 : 1152 * 648; return Q; };

// 코스 자료를 고른 뒤에만 불러오기: JRD.track.courses.이름.files = ['js/….js', …] (한 파일판에서는 같은 이름의 <script type="text/plain" id="파일이름"> 에서 꺼낸다)
JRD.need = function (files, cb) {
  var i = 0; (function next() {
    if (!files || i >= files.length) { cb(); return; } var f = files[i++], id = f.replace(/^.*\//, '').replace(/\.js$/, ''), s = document.createElement('script'), em = document.getElementById(id);
    if (em) { s.textContent = em.textContent; document.head.appendChild(s); next(); return; }
    s.src = f; s.onload = next; s.onerror = function () { console.error('course file ' + f); next(); }; document.head.appendChild(s); })();
};

// 저장(아티팩트 프레임에서는 localStorage가 막힐 수 있어 try/catch)
JRD.store = {
  get: function (k, d) { try { var v = localStorage.getItem('jrd_' + k); return v === null ? d : v; } catch (e) { return d; } },
  set: function (k, v) { try { localStorage.setItem('jrd_' + k, v); } catch (e) {} }
};

// ── 난수(시드 고정: 매번 같은 풍경) ─────────────────────────
JRD.rng = function (seed) {
  var a = seed >>> 0;
  return function () {
    a |= 0; a = a + 0x6D2B79F5 | 0;
    var t = Math.imul(a ^ a >>> 15, 1 | a);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
};
JRD.clamp = function (v, a, b) { return v < a ? a : v > b ? b : v; };
JRD.lerp = function (a, b, t) { return a + (b - a) * t; };
// 프레임률과 무관한 감쇠 계수: x += (target-x) * JRD.damp(rate, dt)
JRD.damp = function (rate, dt) { return 1 - Math.exp(-rate * dt); };

// 색 밝기 조절(hex 숫자 → hex 숫자)
JRD.shade = function (hex, f) {
  var r = Math.min(255, ((hex >> 16) & 255) * f) | 0, g = Math.min(255, ((hex >> 8) & 255) * f) | 0, b = Math.min(255, (hex & 255) * f) | 0;
  return (r << 16) | (g << 8) | b;
};

// ── Builder: 여러 도형을 정점색 하나의 BufferGeometry로 병합(드로콜 1개) ──
// 사용: var b = new JRD.Builder(); b.box(...); b.cyl(...); var mesh = new THREE.Mesh(b.build(), JRD.mat.vc);
(function () {
  var unitBox = null, cylCache = {}, m4 = null, e = null, q = null, v = null, s = null, n3 = null, tmp = null, col = null;
  function init() {
    if (unitBox) return;
    unitBox = new THREE.BoxGeometry(1, 1, 1).toNonIndexed();
    m4 = new THREE.Matrix4(); e = new THREE.Euler(); q = new THREE.Quaternion();
    v = new THREE.Vector3(); s = new THREE.Vector3(); n3 = new THREE.Matrix3(); tmp = new THREE.Vector3(); col = new THREE.Color();
  }
  function B() { init(); this.p = []; this.n = []; this.c = []; this.sk = 0; this.sr = []; }
  // 표면 재질 번호(JRD.SURF.*, 0 = 없음). 이 뒤에 넣는 면부터 적용. sr = [시작 정점, 번호, …]
  B.prototype.surf = function (k) { k = k || 0; if (k !== this.sk) { this.sr.push(this.p.length / 3, k); this.sk = k; } return this; };
  // 다른 Builder 의 재질 구간을 off 정점부터 이어 받는다(없으면 지금 재질 그대로)
  B.prototype.surfFrom = function (o, off) { if (!o.sr.length) return; var b = this.sk, i; this.sr.push(off, 0); for (i = 0; i < o.sr.length; i += 2) this.sr.push(off + o.sr[i], o.sr[i + 1]); this.sr.push(off + o.p.length / 3, b); };
  // 정점 배열을 그대로 이어 붙이기
  B.prototype.append = function (o) { this.surfFrom(o, this.p.length / 3); for (var i = 0; i < o.p.length; i++) { this.p.push(o.p[i]); this.n.push(o.n[i]); this.c.push(o.c[i]); } return this; };
  // 임의 지오메트리 추가. color: hex 숫자. matrix: THREE.Matrix4(생략 가능)
  B.prototype.add = function (geom, color, matrix) {
    var g = geom.index ? geom.toNonIndexed() : geom;
    var P = g.attributes.position, N = g.attributes.normal;
    if (!N) { g.computeVertexNormals(); N = g.attributes.normal; }
    if (matrix) n3.getNormalMatrix(matrix);
    col.setHex(color);
    for (var i = 0; i < P.count; i++) {
      tmp.fromBufferAttribute(P, i); if (matrix) tmp.applyMatrix4(matrix);
      this.p.push(tmp.x, tmp.y, tmp.z);
      tmp.fromBufferAttribute(N, i); if (matrix) tmp.applyMatrix3(n3).normalize();
      this.n.push(tmp.x, tmp.y, tmp.z);
      this.c.push(col.r, col.g, col.b);
    }
    return this;
  };
  // 위치(x,y,z)=중심, 회전(rx,ry,rz 라디안, 생략 0)
  B.prototype.mat = function (sx, sy, sz, x, y, z, rx, ry, rz) {
    e.set(rx || 0, ry || 0, rz || 0, 'YXZ'); q.setFromEuler(e); v.set(x, y, z); s.set(sx, sy, sz);
    return m4.compose(v, q, s);
  };
  B.prototype.box = function (w, h, d, color, x, y, z, ry, rx, rz) {
    return this.add(unitBox, color, this.mat(w, h, d, x, y, z, rx, ry, rz));
  };
  // 원기둥/원뿔: rt 윗반지름, rb 아랫반지름, seg 각 수(5~8 권장)
  B.prototype.cyl = function (rt, rb, h, seg, color, x, y, z, rx, ry, rz) {
    var k = rt + '_' + rb + '_' + seg, g = cylCache[k];
    if (!g) g = cylCache[k] = new THREE.CylinderGeometry(rt, rb, 1, seg).toNonIndexed();
    return this.add(g, color, this.mat(1, h, 1, x, y, z, rx, ry, rz));
  };
  // 이미 만든 Builder를 통째로 변환해서 붙이기(템플릿 재사용)
  B.prototype.addBuilder = function (o, matrix) {
    n3.getNormalMatrix(matrix); this.surfFrom(o, this.p.length / 3);
    for (var i = 0; i < o.p.length; i += 3) {
      tmp.set(o.p[i], o.p[i + 1], o.p[i + 2]).applyMatrix4(matrix); this.p.push(tmp.x, tmp.y, tmp.z);
      tmp.set(o.n[i], o.n[i + 1], o.n[i + 2]).applyMatrix3(n3).normalize(); this.n.push(tmp.x, tmp.y, tmp.z);
      this.c.push(o.c[i], o.c[i + 1], o.c[i + 2]);
    }
    return this;
  };
  B.prototype.tris = function () { return this.p.length / 9; };
  B.prototype.build = function () {
    var g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3));
    if (this.sr.length) { var nv = this.p.length / 3, a = new Float32Array(nv), r = this.sr, i, j, e; for (i = 0; i < r.length; i += 2) if (r[i + 1]) { e = i + 2 < r.length ? r[i + 2] : nv; for (j = r[i]; j < e; j++) a[j] = r[i + 1]; } g.setAttribute('surf', new THREE.BufferAttribute(a, 1)); }
    g.computeBoundingSphere(); g.computeBoundingBox();
    return g;
  };
  JRD.Builder = B;
})();

// ── 공용 재질(재질 수를 적게: 프로그램 컴파일·드로콜 절약) ──
JRD.mat = {};
JRD.initMaterials = function () {
  // 색 보정(비용 0): 정점색의 채도를 조금 낮춘다 — 여러 파일에 흩어진 쨍한 색(장난감 느낌)을 한꺼번에 사진 쪽으로. 간판 글자 텍스처(mat.tex)는 건드리지 않는다.
  if (JRD.SURF) JRD.SURF.init();
  function grade(sh) { if (JRD.SURF) JRD.SURF.patch(sh); sh.fragmentShader = sh.fragmentShader.replace('#include <color_fragment>',
    '#include <color_fragment>\n  { float gl = dot(diffuseColor.rgb, vec3(.299, .587, .114)); diffuseColor.rgb = mix(vec3(gl), diffuseColor.rgb, ' + JRD.GRADE.sat.toFixed(3) + '); }'); JRD.BAKE.patch(sh); }
  JRD.mat.vc = new THREE.MeshLambertMaterial({ vertexColors: true });                 // 불투명 정점색(대부분 이걸 쓴다)
  JRD.mat.vcDouble = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide });
  JRD.mat.vc.onBeforeCompile = JRD.mat.vcDouble.onBeforeCompile = grade;
  JRD.mat.glow = new THREE.MeshBasicMaterial({ vertexColors: true });                 // 조명 무시(등화, 간판 불빛)
  JRD.mat.water = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }); JRD.mat.water.onBeforeCompile = grade; // 하늘 지평선을 비추는 회청색(얕은 가장자리는 강바닥 색이 비쳐 진해 보임)
};

// ── 팔레트(해 질 녘 전 늦은 오후의 일본 시골) ─────────────────
// v1.6: 사진 쪽으로 — 풀·논은 채도 낮은 올리브·황록, 하늘은 지평선이 뿌연 회청, 아스팔트는 햇빛 받은 중간 회색.
JRD.PAL = {
  skyTop: 0x5d8cc2, skyHorizon: 0xd3dde0, fog: 0x8ba39d, sun: 0xfff0d8, hemiSky: 0xcfdbe6, hemiGround: 0x9b978c,
  asphalt: 0x5a5b5b, asphaltOld: 0x646361, lineWhite: 0xe8e6de, lineYellow: 0xd9ad3c, curb: 0xa8a59d,
  grass: 0x67844a, grassDark: 0x4a6236, paddy: 0x728d48, paddyWater: 0x8a9d98, soil: 0x7f6b51, levee: 0x76804c,
  cedar: 0x2e4832, cedarDark: 0x223828, trunk: 0x5a4737, bamboo: 0x768e4e, maple: 0xb65a34, cherry: 0xe6c5cb,
  wallWhite: 0xe2ddd0, wallWood: 0x684e3a, wallDark: 0x3f352c, roofKawara: 0x42484f, roofBlue: 0x3d5167, roofRed: 0x83433a,
  concrete: 0xb2aea4, guardrail: 0xdedcd4, pole: 0x8d8a84, toriiRed: 0xbf4430, vendWhite: 0xf0efea, vendRed: 0xcc4034, vendBlue: 0x3566ac
};
JRD.GRADE = { sat: 0.85 }; // 정점색 채도 배율(1 = 그대로)
