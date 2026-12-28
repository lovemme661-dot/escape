// main.js — 시작 화면 → 로딩 → 주행 루프(고정 120Hz 물리 + 보간 렌더). JRD.main.frame(nowMs) 로 헤드리스 테스트가 직접 구동 가능.
(function () {
  var M = JRD.main = { state: 'menu', ready: false, manual: !!window.__JRD_MANUAL, frames: 0 };
  var H = 1 / 120, renderer = null, scene = null, camera = null, acc = 0, lastT = null, raf = 0, shadowK = 0, lastShadowMoved = false;
  var pace = null, recal = null, pr = 1, prBase = 1, distK = 1, fog0 = null, draw0 = 0, shadowsOn = false, sun = null, sv = null, perfAcc = 0, perfFrames = 0, fpsShown = 0;
  var native4 = false, rt = null, qScene = null, qCam = null, aa = 0, gfx = null;
  var playT = 0, playN = 0, tmpV = null, cpuMs = 0, worst = 0, worstT = 0, worstShown = 0, slow = 0, slowShown = 0;
  // v12 lite: 캔버스는 계단 완화 없이 만들고, 필요하면 다중표본 그림판에 그린 뒤 1:1 로 옮긴다(크기 늘리기는 화면이 한다)
  function setAA(n) {
    if (native4) { aa = 4; return; }   // 캔버스 자체가 4배
    if (n === aa && (rt || n || !JRD.LITE_DRAW)) return; aa = n; if (rt) { rt.dispose(); rt = null; }
    if (!n && !JRD.LITE_DRAW) return;
    // v13: 계단 완화 0 인 lite 후보는 가장자리만 부드럽게 하는 한 번짜리 셰이더(FXAA 계열, 읽기 9회)로 옮긴다
    var cv = renderer.domElement; if (n) { rt = new THREE.WebGLMultisampleRenderTarget(cv.width, cv.height, { format: THREE.RGBAFormat }); rt.samples = n; } else rt = new THREE.WebGLRenderTarget(cv.width, cv.height, { format: THREE.RGBAFormat, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter });
    if (!qScene) { qScene = new THREE.Scene(); qCam = new THREE.Camera(); var q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3));
      var mm = new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, uniforms: { t: { value: null } }, vertexShader: 'void main() { gl_Position = vec4(position.xy, 0., 1.); }', fragmentShader: 'uniform sampler2D t; out vec4 o; void main() { o = texelFetch(t, ivec2(gl_FragCoord.xy), 0); }', depthTest: false, depthWrite: false });
      var fx = new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, uniforms: { t: { value: null } }, vertexShader: 'void main() { gl_Position = vec4(position.xy, 0., 1.); }', fragmentShader: FXAA, depthTest: false, depthWrite: false });
      var me = new THREE.Mesh(q, mm); me.frustumCulled = false; me.userData = { copy: mm, fxaa: fx }; qScene.add(me); }
    var qm = qScene.children[0]; qm.material = n ? qm.userData.copy : qm.userData.fxaa; qm.material.uniforms.t.value = rt.texture;
  }
  var FXAA = ['uniform sampler2D t; out vec4 o;', 'float L(vec3 c) { return dot(c, vec3(.299, .587, .114)); }',
    'void main() { vec2 px = 1. / vec2(textureSize(t, 0)), uv = gl_FragCoord.xy * px; vec3 m = textureLod(t, uv, 0.).rgb;',
    ' vec3 q0 = textureLod(t, uv + vec2(-.5, -.5) * px, 0.).rgb, q1 = textureLod(t, uv + vec2(.5, -.5) * px, 0.).rgb, q2 = textureLod(t, uv + vec2(-.5, .5) * px, 0.).rgb, q3 = textureLod(t, uv + vec2(.5, .5) * px, 0.).rgb; float a = L(q0), b = L(q1), c = L(q2), d = L(q3), l = L(m);',
    ' float lo = min(l, min(min(a, b), min(c, d))), hi = max(l, max(max(a, b), max(c, d))); if (hi - lo < max(.045, hi * .125)) { o = vec4(m, 1.); return; }',
    ' vec2 dir = vec2(-((a + b) - (c + d)), (a + c) - (b + d)); dir = clamp(dir / (min(abs(dir.x), abs(dir.y)) + max((a + b + c + d) * .03125, .0078125)), -6., 6.) * px;',
    ' vec3 A = .5 * (textureLod(t, uv - dir / 6., 0.).rgb + textureLod(t, uv + dir / 6., 0.).rgb), B = .5 * A + .25 * (textureLod(t, uv - dir * .5, 0.).rgb + textureLod(t, uv + dir * .5, 0.).rgb);',
    ' float lb = L(B), sp = clamp(abs((a + b + c + d) * .25 - l) / (hi - lo) * 2., 0., 1.); o = vec4(mix(lb < lo || lb > hi ? A : B, (q0 + q1 + q2 + q3) * .25, sp * .7), 1.); }'].join('\n');
  M.draw = function () {
    if (!renderer.info.autoReset) renderer.info.reset();
    if (!rt) { renderer.render(scene, camera); return; }
    renderer.setRenderTarget(rt); renderer.render(scene, camera); renderer.setRenderTarget(null); renderer.render(qScene, qCam);
  };
  M.get = function () { return { renderer: renderer, scene: scene, camera: camera }; };
  function $(id) { return document.getElementById(id); }

  M.init = function () {
    JRD.menu.initStart(M.start);
    JRD.menu.initPause({ resume: function () { M.pause(false); }, home: function () { JRD.menu.pauseMsg('처음 화면을 여는 중이에요'); setTimeout(function () { JRD.menu.pauseMsg('화면이 그대로면 F5 키나 새로 고침을 눌러 주세요'); }, 4000); location.reload(); }, restart: function () { JRD.car.reset('start'); M.pause(false); } });
    JRD.input.on('pause', function () { if (M.state === 'play') M.pause(true); else if (M.state === 'pause') M.pause(false); });
    document.addEventListener('visibilitychange', function () { if (document.hidden && M.state === 'play') M.pause(true); lastT = null; JRD.perf.hold(3); });
    window.addEventListener('focus', function () { lastT = null; JRD.perf.hold(2); });
    window.addEventListener('resize', function () { onResize(); JRD.perf.hold(2); });
  };
  M.home = function () { if (M.state === 'play') M.pause(true, 'home'); };   /* 바로 나가지 않고 멈춤 화면에서 한 번 더 고른다 */
  M.pause = function (on, pick) {
    if (M.state !== 'play' && M.state !== 'pause') return;
    M.state = on ? 'pause' : 'play'; if (!on) recal = { a: [], prev: null }; JRD.menu.showPause(on, pick); if (on) gpuLine(); JRD.input.setEnabled(!on); lastT = null; JRD.perf.hold(1);
  };
  // 멈춤 화면 아래 한 줄(읽어서 알려 주기용)
  function gpuName(n) { var m = /^ANGLE \((.*)\)$/.exec(n || ''); if (m) { var p = m[1].split(', '); n = p.length > 1 ? p[1] : p[0]; } return String(n || '알 수 없음').replace(/ANGLE Metal Renderer: /, '').replace(/ \(0x[0-9a-f]+\)/i, '').replace(/ (Direct3D|OpenGL|vs_\d).*$/, '').slice(0, 48); }
  function gpuLine() {
    var box = $('pause').querySelector('.pa-in'); if (!box || !renderer) return; var el = box.querySelector('.pa-gpu');
    if (!el) { el = document.createElement('p'); el.className = 'pa-gpu'; el.style.cssText = 'margin:0;font-size:12px;opacity:.85;background:rgba(10,20,16,.85);padding:2px 8px;border-radius:8px;position:relative;z-index:1;max-width:min(80vw,420px);align-self:center;line-height:1.4'; box.appendChild(el); }
    var cv = renderer.domElement; el.textContent = '그래픽: ' + gpuName(JRD.tierInfo && JRD.tierInfo.name) + ' · ' + cv.width + '×' + cv.height + (JRD.LITE_DRAW ? (aa ? ' · 계단 완화 ' + aa + '배' : ' · 가장자리 부드럽게') : '') + (gfx && gfx.f30 ? ' · 30 고정' : '') + ' · 평균 ' + (playT > 0 ? Math.round(playN / playT) : 0) + ' FPS' + (JRD.LITE ? ' · 가벼운 모드' : '');
  }
  // 배경 버퍼를 정수 픽셀로 맞춰 (소수 크기로 인한 재샘플링 흔들림 방지), 종횡비는 실제 버퍼 기준
  // v1.4 기준 배율: 기기 픽셀 그대로(배율 125%·150% 화면에서 늘려 그리지 않음), 단 총 픽셀 수 상한
  M.basePR = function (p) {
    var d = Math.min(window.devicePixelRatio || 1, p.maxDPR) * p.pixelScale, px = window.innerWidth * window.innerHeight * d * d;
    if (p.maxPixels && px > p.maxPixels) d *= Math.sqrt(p.maxPixels / px);
    return d;
  };
  function onResize() {
    if (!renderer) return; var w = Math.round(window.innerWidth), h = Math.round(window.innerHeight);
    var r = Math.max(0.3, Math.round(w * pr) / w); renderer.setPixelRatio(r); renderer.setSize(w, h);
    var cv = renderer.domElement; if (rt) rt.setSize(cv.width, cv.height); JRD.cam.aspect(cv.width / cv.height);
  }
  M.setPR = function (v) { pr = v; onResize(); };
  M.setShadows = function (on) {
    JRD.Q.shadows = on; shadowsOn = on && !!sun; renderer.shadowMap.enabled = shadowsOn; if (sun) sun.castShadow = shadowsOn; if (on) renderer.shadowMap.needsUpdate = true; if (JRD.world && JRD.world.fakeShadows) JRD.world.fakeShadows(!shadowsOn);
  };
  M.setDist = function (d) {
    var k = d / draw0; JRD.Q.drawDist = d; distK = k;
    if (scene.fog && fog0) { scene.fog.near = fog0.near * k; scene.fog.far = fog0.far * k; }
  };

  // ── 시작: 화질 확정 → 단계별(setTimeout) 구성 ──
  M.start = function (name, course) {
    if (M.state !== 'menu') return; M.state = 'loading';
    course = course || (JRD.menu && JRD.menu.course) || 'rural'; M.course = course; JRD.store.set('course', course);
    if (JRD.GAME) JRD.GAME.prepare(course);   // 고른 놀이와 차(game.js)
    window.removeEventListener('keydown', JRD.menu._key); JRD.menu.hideStart(); JRD.menu.loading(true, 0, '불러오는 중');
    var C = JRD.track.courses && JRD.track.courses[course]; if (C && C.files && !C.got) { C.got = true; JRD.need(C.files, function () { begin(name, course); }); } else begin(name, course);
  };
  function begin(name, course) {
    if (JRD.track.use && JRD.track.defs && JRD.track.defs[course]) JRD.track.use(course);
    var preset = JRD.QUALITY[name] || JRD.QUALITY.mid, Q = JRD.Q = {}; for (var k in preset) Q[k] = preset[k];
    JRD.store.set('quality', preset.name); M.quality = preset.name; JRD.applyTier(Q); playT = playN = 0; JRD.BAKE.load(course, preset.name);
    var stages = [
      function () {
        renderer = new THREE.WebGLRenderer({ antialias: Q.antialias && (!JRD.LITE_DRAW || (native4 = nativeFour())), powerPreference: 'high-performance', alpha: false }); if (renderer.setOpaqueSort) renderer.setOpaqueSort(function (a, b) { return JRD.world.sort(a, b); });
        aa = 0; rt = qScene = null; gfx = null; if (!JRD.LITE_DRAW) native4 = false; if (JRD.LITE_DRAW) renderer.info.autoReset = false;
        prBase = M.basePR(Q); pr = prBase;
        $('game').appendChild(renderer.domElement); onResize();
        renderer.shadowMap.type = THREE.PCFShadowMap; renderer.shadowMap.autoUpdate = false;
        scene = new THREE.Scene(); camera = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, 1.0, 900);
        JRD.cam.init(camera); tmpV = new THREE.Vector3(); return 'init';
      },
      function () { var w0 = performance.now(), at = 0; return function () { var n = performance.now(); if (n - at > 200) { at = n; JRD.menu.loading(true, AT[1] + (AT[2] - .01 - AT[1]) * (1 - Math.exp(-(n - w0) / 2500)), '도시 불러오는 중'); } return JRD.BAKE.state !== 'wait'; }; },   // 구워 둔 빛 파일을 기다린다
      function () { JRD.BAKE.init(renderer.capabilities.maxTextureSize); if (JRD.BAKE.on || window.__NOBAKE) Q.shadows = false; JRD.initMaterials(); return '재질'; },
      function () { if (JRD.track.build) JRD.track.build(scene, Q); return '도로'; },
      function () { var W = JRD.world; if (!W) return '세계'; var st = W.build ? W.build(scene, Q, function (f) { JRD.menu.loading(true, AT[4] + (AT[5] - AT[4]) * f, '풍경 만드는 중'); }) : (W.buildAll ? W.buildAll(scene, Q) : null); return typeof st === 'function' ? st : '세계'; },
      function () { JRD.car.attach(scene, Q); JRD.traffic.init(scene, Q); return '차'; },
      function () { finishBuild(); return '준비'; }
    ];
    var i = 0, step = null;
    function run() {
      try {
        if (typeof step === 'function') { var t0 = performance.now(), fin = false; while (performance.now() - t0 < 12) { if (step()) { fin = true; break; } if (i === 2) break; } if (fin) step = null; }
        else { JRD.menu.loading(true, AT[i], i >= 6 ? '화면 맞추는 중' : i === 4 ? '풍경 만드는 중' : '만드는 중'); var r = stages[i++](); if (typeof r === 'function') { step = r; } }
      } catch (e) { console.error('build error', e && e.stack || e); }
      if (i < stages.length || step) next(run);
    }
    function next(f) { if (M.manual || document.hidden) setTimeout(f, 0); else requestAnimationFrame(function () { setTimeout(f, 0); }); }   // 막대를 한 번 그린 뒤 다음 단계
    var AT = [.02, .04, .24, .27, .30, .66, .72, .90];
    setTimeout(run, 30);
  }

  function finishBuild() {
    var Q = JRD.Q, W = JRD.world || {}; sun = W.sun || null;
    if (!scene.fog) scene.fog = new THREE.Fog(JRD.PAL.fog, Q.drawDist * 0.5, Q.drawDist);
    var hasLight = false; scene.traverse(function (o) { if (o.isLight) hasLight = true; });
    if (!hasLight) { scene.add(new THREE.HemisphereLight(JRD.PAL.hemiSky, JRD.PAL.hemiGround, 0.9)); var dl = new THREE.DirectionalLight(JRD.PAL.sun, 0.8); dl.position.set(40, 80, 30); scene.add(dl); }
    if (!scene.background) scene.background = new THREE.Color(JRD.PAL.skyHorizon);
    fog0 = { near: scene.fog.near, far: scene.fog.far }; draw0 = Q.drawDist; distK = 1;
    shadowsOn = !!(Q.shadows && sun);
    if (sun) { sun.castShadow = shadowsOn; if (shadowsOn && sun.shadow.mapSize.x < Q.shadowSize) { sun.shadow.mapSize.set(Q.shadowSize, Q.shadowSize); } }
    renderer.shadowMap.enabled = shadowsOn; renderer.shadowMap.autoUpdate = false; if (W.fakeShadows) W.fakeShadows(!shadowsOn);
    JRD.hud.init($('hud')); JRD.hud.show(false);
    onResize();
    if (JRD.FX) JRD.FX.build(scene, Q);   // 차 그림자·등불 빛·낙엽·연기·자국(fx.js)
    if (JRD.LIVE) JRD.LIVE.build(scene, Q);   // 새·콘·건너는 사람·가게 문(live.js)
    if (JRD.AMB) JRD.AMB.build(scene, Q);   // 꽃잎·새·고이노보리(ambient.js)
    if (JRD.GAME) JRD.GAME.build(scene, Q);   // 놀이 표시(자리·빛기둥·손님)도 미리 만든다
    if (JRD.WRail) JRD.WRail.update(0);   // 철도도 출발 전에 만든다(달리기 시작할 때 끊기지 않게)
    // 워밍업: 모든 청크/물체를 켜고 컴파일 + 2프레임 렌더(주행 중 셰이더·지오메트리 업로드 끊김 방지)
    if (JRD.LITE_DRAW && Q.name === 'low') lowTrim();
    var unwarm = JRD.CITY && JRD.CITY.on && JRD.CITY.prewarm ? JRD.CITY.prewarm() : null;
    var objs = [], vis = [], cull = [];
    scene.traverse(function (o) { objs.push(o); vis.push(o.visible); cull.push(o.frustumCulled); o.visible = true; o.frustumCulled = false; });
    JRD.car.render(1); JRD.cam.update(0); camera.updateMatrixWorld(true);
    try { renderer.compile(scene, camera); } catch (e) { console.warn('compile', e); }
    if (shadowsOn) renderer.shadowMap.needsUpdate = true;
    renderer.render(scene, camera); if (shadowsOn) renderer.shadowMap.needsUpdate = true; renderer.render(scene, camera);
    for (var i = 0; i < objs.length; i++) { objs[i].visible = vis[i]; objs[i].frustumCulled = cull[i]; }
    if (unwarm) unwarm();
    if (JRD.LITE_DRAW) chooseGfx();
    JRD.perf.attach({ Q: Q, getPR: function () { return pr; }, setPR: M.setPR, setShadows: M.setShadows, getDist: function () { return Q.drawDist; }, setDist: M.setDist, toast: JRD.hud.toast, halveTraffic: function (on) { JRD.traffic.setCount(on ? Math.ceil(JRD.traffic.cars.length / 2) : JRD.traffic.cars.length); } });
    // v1.1 시작 벤치마크: 실제 그리기 시간을 재서(readPixels 동기화) 느리면 출발 전에 미리 가볍게
    try {   // 시작 벤치마크: 6프레임 중 느린 2개를 버리고 평균(readPixels 동기 비용은 빼서 계산), 24ms 넘으면 같은 순서로 미리 낮춤
      var gl = renderer.getContext(), px = new Uint8Array(4), one = function () {
        if (shadowsOn) renderer.shadowMap.needsUpdate = true; var t0 = performance.now(); M.draw(); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); return performance.now() - t0; };
      var bench1 = function () {
        var c0 = performance.now(); for (var k = 0; k < 3; k++) gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); var rp = (performance.now() - c0) / 3;
        var w = Math.max(0, one() - rp); if (w > 40) return w; var a = Math.max(0, one() - rp), b = Math.max(0, one() - rp); return (a + b) / 2;
      };
      var bench = function () { var m = 0, t0 = performance.now(); for (var j = 0; j < SPOTS.length && (j === 0 || performance.now() - t0 < 600); j++) { place(SPOTS[j]); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); m = Math.max(m, bench1()); } return m; };
      JRD.car.render(1); JRD.cam.update(0); if (W.update) W.update(camera.position, JRD.car.state.s);
      var calm = function () { var b0 = bench(); if (b0 > 30) return b0; var a = [b0, bench(), bench()]; a.sort(function (x, y) { return x - y; }); return a[0] * 1.6 < a[1] ? a[0] : a[1]; };   // 세 번 재서 가운데 값. 창을 여는 동안 튄 값은 버린다
      one(); one(); JRD.perf.quiet = true; M.benchMs = bench(); if (M.benchMs > 11) M.benchMs = calm(); JRD.store.set('ms_' + Q.name, M.benchMs.toFixed(1));   // 다음에 켤 때 화질 추천에 쓴다
      // 해상도를 반으로 줄여 다시 재서 픽셀이 병목인지 가른다(1 = 전부 픽셀 탓). 픽셀이 병목이면 해상도부터, 아니면 거리부터 줄인다
      var pr0 = pr, half = M.benchMs; if (!JRD.LITE_DRAW) { M.setPR(pr0 * .5); half = bench(); M.setPR(pr0); one(); } M.pxShare = JRD.clamp((M.benchMs - half) / (M.benchMs * .75), 0, 1); JRD.perf.pxFirst = M.pxShare > .45;
      for (var bi = 0; !JRD.LITE && bi < 8 && M.benchMs > 15; bi++) { var lv = JRD.perf.level; JRD.perf.down(); if (JRD.perf.level === lv) break; one(); M.benchMs = calm(); }
      JRD.perf.quiet = false;
    } catch (e) { JRD.perf.quiet = false; }
    place(null);
    try { var ge = renderer.getContext(), gx = ge.getExtension('WEBGL_debug_renderer_info'); M.gpu = String(gx ? ge.getParameter(gx.UNMASKED_RENDERER_WEBGL) : ge.getParameter(ge.RENDERER)); } catch (e) { M.gpu = '?'; }
    M.soft = /swiftshader|llvmpipe|software|basic render/i.test(M.gpu);
    JRD.hud.setBadge(Q.label);
    JRD.hud.show(true); JRD.menu.loading(true, .92, '거의 다 됐어요');
    M.state = 'play'; M.ready = true; acc = 0; lastT = null; if (JRD.GAME) JRD.GAME.begin();
    if (M.manual) { JRD.menu.loading(false); JRD.input.setEnabled(true); M.revealed = true; } else { veil = { n: 0, ok: 0, prev: null, t0: 0 }; JRD.input.setEnabled(false); startLoop(); }
  }
  // v13: 막 뒤에서 실제 루프를 20장 이상 돌려 간격이 고르게 된 뒤 0.6초 동안 걷는다(길어도 4초)
  var veil = null;
  function warm(t) {
    var v = veil, want = pace.k * pace.vs * 1000; if (v.prev !== null) { v.ok = Math.abs(t - v.prev - want) < want * .3 ? v.ok + 1 : 0; } else v.t0 = t; v.prev = t; v.n++;
    JRD.menu.loading(true, .92 + .08 * Math.min(1, v.n / 20), '거의 다 됐어요');
    if (v.n < 20 || v.ok < 8 && t - v.t0 < 4000) return;
    veil = null; M.revealed = true; pace.hold(3); JRD.perf.hold(3); JRD.menu.reveal(); JRD.hud.helpAgain(); JRD.input.setEnabled(true);
    if (M.soft) setTimeout(function () { JRD.hud.toast('그래픽 가속이 꺼져 있어 느려요. 브라우저 설정 → 시스템 → 그래픽 가속을 켜 주세요', 9000); }, 900);
  }
  // v12: 출발 자리에서 후보를 실제로 그려 재고 고른다. 같은 그래픽·창 크기·판이면 저장해 둔 값을 쓴다
  function prFor(w, h) { var d = Math.min(window.devicePixelRatio || 1, JRD.Q.maxDPR), px = window.innerWidth * window.innerHeight * d * d; return px > w * h ? d * Math.sqrt(w * h / px) : d; }
  function gfxKey() { return [(JRD.tierInfo || {}).name, window.innerWidth, window.innerHeight, window.devicePixelRatio, JRD.VERSION].join('|'); }
  function gfxForced() { return typeof location !== 'undefined' && /[?&]gfx=(\d)/.exec(location.search); }
  function gfxSaved() { try { var s = JSON.parse(JRD.store.get('gfx', 'null')); return s && s.key === gfxKey() && JRD.GFX_C[s.i] ? s : null; } catch (e) { return null; } }
  // 지난번에 중화질 4배를 골랐으면 캔버스를 4배로 만들어 옮겨 붙이는 비용을 없앤다
  function nativeFour() { if (JRD.Q.name !== 'mid') return false; var f = gfxForced(), s = f ? { i: +f[1] } : gfxSaved(); return !!(s && JRD.GFX_C[s.i] && JRD.GFX_C[s.i][2] === 4); }
  function useGfx(w, h, n) { prBase = prFor(w, h); setAA(0); M.setPR(prBase); setAA(n); }
  var SPOTS = [210, 500, 800];
  function place(s) { if (s === null) JRD.car.reset('start'); else JRD.car.teleport(s, 0, 0); JRD.cam.snap(); JRD.car.render(1); JRD.cam.update(0); if (JRD.world.update) JRD.world.update(camera.position, JRD.car.state.s); }
  function chooseGfx() {
    var Q = JRD.Q, gl = renderer.getContext(), px = new Uint8Array(4), force = gfxForced();
    if (Q.name === 'low') {   // 저화질: 1152x648 고정. 계단 완화 2배는 13 ms 안에 그려질 때만
      var f = /[?&]aa=(\d)/.exec(location.search), n = f ? +f[1] : 0;
      if (!f && !M.manual) { useGfx(1152, 648, 2); var worst3 = 0, T0 = performance.now(); for (var j = 0; j < SPOTS.length && worst3 <= 13 && performance.now() - T0 < 1500; j++) { place(SPOTS[j]); var a = []; for (var i = 0; i < 4; i++) { var t0 = performance.now(); M.draw(); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); var d = performance.now() - t0; if (i) a.push(d); if (d > 60) { if (!i) a.push(d); break; } } a.sort(function (x, y) { return x - y; }); worst3 = Math.max(worst3, a[a.length >> 1]); } place(null); n = worst3 <= 13 ? 2 : 0; }
      useGfx(1152, 648, n); return;
    }
    var key = gfxKey(), saved = gfxSaved();
    if (force) gfx = { i: +force[1], ms: 0, f30: false };
    else if (saved) gfx = saved;
    else {
      var sync = function () { gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); }, one = function () { var t = performance.now(); M.draw(); sync(); return performance.now() - t; };
      try {
        gfx = JRD.pickGfx(function (c) { useGfx(c[0], c[1], c[2]); var slow3 = 0; for (var j = 0; j < SPOTS.length; j++) { place(SPOTS[j]); var w = one(); if (w > 120) return w; var a = [one()]; while (a.length < 3 && a[0] <= 40) a.push(one()); a.sort(function (x, y) { return x - y; }); slow3 = Math.max(slow3, a[a.length >> 1]); if (slow3 > 26) break; } return slow3; }, function () { return performance.now(); });
        gfx.key = key; if (!M.manual) JRD.store.set('gfx', gfx.i === 0 && !gfx.f30 ? JSON.stringify(gfx) : 'null');   // 가장 좋은 후보일 때만 기억. 낮게 나오면 켤 때마다 다시 잰다
      } catch (e) { console.warn('gfx', e); gfx = { i: 0, ms: 0, f30: false }; }
      place(null);
    }
    var C = JRD.GFX_C[gfx.i]; useGfx(C[0], C[1], C[2]); M.gfx = gfx;
  }
  // v12 lite 저화질: 화면을 많이 덮는 셰이더의 반사·법선을 끄고, 먼 것을 안개로 가리고, 주변 차는 간략 모양
  function lowTrim() {
    var SH = JRD.SHUTO, U = JRD.CITY && JRD.CITY.U, seen = [], NPm = [];
    function cut(mat, a, b) { if (mat.fragmentShader.indexOf(a) >= 0) { mat.fragmentShader = mat.fragmentShader.split(a).join(b); mat.needsUpdate = true; } }
    scene.traverse(function (o) {
      if (!o.isMesh) return; var mm = o.material;
      if (o.name === 'shuto-nippon') NPm.push(o);
      var S = o.userData.S; if (S && S.d && o.userData.U && !o.userData.U.me && S.d.rb && !S.d.low12) { S.d.low12 = 1; S.d.rb = [S.d.rb[1], S.d.rb[1], S.d.rb[2]]; S.d.rg = [S.d.rg[1], S.d.rg[1], S.d.rg[2]]; }
      if (!mm.fragmentShader || seen.indexOf(mm) >= 0) return; seen.push(mm);
      cut(mm, '#define NDIST 20.', '#define NDIST 0.');
      cut(mm, ' if (gm > .01) { float f', ' if (gm > 9.) { float f');
      cut(mm, ' if (vM.z > 0. && N.y < .5', ' if (false && vM.z > 0. && N.y < .5');
      cut(mm, ' else if (gz > 0. && dist < 200.) {', ' else if (false) {');
    });
    if (U) { U.wet.value = 0; U.fog.value.set(60, 1 / 420, .86, U.fog.value.w); }
    if (SH && SH.camT && NPm.length) { var W = JRD.world, up = W.update; W.update = function (cam) { up.apply(W, arguments); var t = SH.camT(cam.x, cam.z), i; for (i = 0; i < NPm.length; i++) if (NPm[i].userData.t !== undefined) { var d = NPm[i].userData.t - t; NPm[i].visible = d > -190 && d < 110; } }; }
  }
  function loop(t) {
    if (!M.manual) raf = requestAnimationFrame(loop);
    if (recal) {   // 멈춤을 푼 직후: 그리지 않는 주기 20번으로 화면 주기를 다시 잰다(다른 모니터로 옮겼을 수 있다)
      if (recal.prev !== null) recal.a.push((t - recal.prev) / 1000); recal.prev = t; if (recal.a.length < 20) return;
      var v0 = pace.vs; pace.calibrate(recal.a.slice(4)); if (Math.abs(pace.vs / v0 - 1) < .05) pace.vs = v0; pace.start(pace.ms0); pace.hold(1);   /* 60↔30 은 멈춤 뒤에만 다시 판단 */ recal = null; lastT = null; return;
    }
    var p = pace.tick(t / 1000, M.state === 'play'); if (!p) return;   // k 주기 중 건너뛰는 주기
    if (p.down) { JRD.perf.noRes = !veil; JRD.perf.down(p.down); JRD.perf.noRes = false; }
    M.frame(t, p.dt);   // 입력(키 상태)은 이 안의 물리 스텝에서, 그리기 바로 앞에 읽는다
    if (veil) warm(t);
  }
  // 출발 전에 화면 주기를 잰다(아무것도 그리지 않는 rAF 24번)
  function startLoop() {
    pace = JRD.perf.pace = JRD.makePace(); var a = [], prev = null, skip = 4;
    raf = requestAnimationFrame(function cal(t) {
      if (prev !== null) { if (skip > 0) skip--; else a.push((t - prev) / 1000); } prev = t;
      if (a.length < 24) { raf = requestAnimationFrame(cal); return; }
      pace.calibrate(a);
      var ms = M.benchMs || 0, i; if (gfx) {   // v12 lite 중화질: 시작 때 고른 값 그대로. 30 고정이면 해상도를 더 낮추지 않고 2주기로
        pace.resN = gfx.f30 ? 2 : 0; ms = gfx.f30 ? Math.max(gfx.ms, pace.vs * 1000) : Math.min(gfx.ms, .8 * pace.vs * 1000);
      } else if (pace.slow) { for (i = 0; i < 2 && ms > .9 * pace.vs * 1000; i++) { JRD.perf.down('res'); ms *= .75; } pace.resN = i; } else for (i = 0; i < 4 && ms > .9 * pace.kMax * pace.vs * 1000; i++) { JRD.perf.down(); ms *= .85; }
      pace.ms0 = ms; pace.start(ms); lastT = null; raf = requestAnimationFrame(loop);
    });
  }

  // ── 프레임: 고정 물리 스텝 + 보간 ──
  M.frame = function (now, paceDt) {
    if (!M.ready) return; var cpu0 = performance.now();
    var dtReal = lastT === null ? 0 : (now - lastT) / 1000; lastT = now; if (dtReal < 0) dtReal = 0;
    var dt = paceDt !== undefined ? paceDt : dtReal > 0.1 ? 0.1 : dtReal;   // 달릴 때는 조절기가 준 고른 시간, 시험(직접 구동)은 실제 간격
    if (M.state === 'play') {
      JRD.perf.push(dtReal); acc += dt; if (dtReal > 0 && dtReal < .5) { playT += dtReal; playN++; }
      while (acc >= H) { JRD.car.step(H); JRD.traffic.step(H); acc -= H; }
      if (JRD.signals) JRD.signals.update(dt);
      if (JRD.WRail) JRD.WRail.update(dt);   // 시골 철도·건널목·열차(world_rail.js)
      if (JRD.AMB) JRD.AMB.update(dt);
      if (JRD.track.baked && JRD.CITY.walk) JRD.CITY.walk(dt);
      if (JRD.LIVE) JRD.LIVE.update(dt);
      if (JRD.DRESS) JRD.DRESS.update();
      if (JRD.audio) JRD.audio.update(JRD.car.state.speed, JRD.input.up, false);
    } else if (JRD.audio) JRD.audio.update(0, false, true);
    var alpha = acc / H;
    JRD.car.render(alpha); JRD.traffic.render(alpha); JRD.cam.update(M.state === 'play' ? dt : 0);
    var S = JRD.car.state, W = JRD.world; JRD.CARP.update(dt); if (JRD.FX) JRD.FX.update(M.state === 'play' ? dt : 0);
    if (W) {
      if (W.update) W.update(camera.position, S.s);
      if (shadowsOn && W.updateShadow) { var moved = W.updateShadow(JRD.car.group.position); shadowK++; if (moved === true || (shadowK & 1) === 0) renderer.shadowMap.needsUpdate = true; }
      else if (shadowsOn) { shadowK++; if ((shadowK & 1) === 0) renderer.shadowMap.needsUpdate = true; }
    }
    if (M.state === 'play') { JRD.hud.update(dt); if (JRD.GAME) JRD.GAME.update(dt); }
    gpuBegin(); M.draw(); gpuEnd(); M.frames++;
    cpuMs += (performance.now() - cpu0 - cpuMs) * .1; if (dtReal > 0 && dtReal < 1) { if (dtReal * 1000 > worst) worst = dtReal * 1000; if (dtReal * 1000 > 34) slow++; worstT += dtReal; if (worstT > 5) { worstShown = worst; slowShown = slow; worst = slow = worstT = 0; } }
    perfAcc += dtReal; perfFrames++;
    if (perfAcc >= 0.5) { fpsShown = perfFrames / perfAcc; perfAcc = 0; perfFrames = 0; if (JRD.hud.perfOn()) JRD.hud.perfText(statsText()); }
  };
  // 그래픽 카드가 한 장 그리는 데 쓴 시간(P 를 눌러 보고 있을 때만, 되는 브라우저에서만)
  var gx = null, gq = null, gst = 0, gpuMs = 0;
  function gpuBegin() { var gl = renderer.getContext(); if (gx === null) gx = gl.createQuery && gl.getExtension('EXT_disjoint_timer_query_webgl2') || false; if (!gx) return;
    if (gst === 2) { if (!gl.getQueryParameter(gq, gl.QUERY_RESULT_AVAILABLE)) return; if (!gl.getParameter(gx.GPU_DISJOINT_EXT)) { var v = gl.getQueryParameter(gq, gl.QUERY_RESULT) / 1e6; gpuMs += (v - gpuMs) * (gpuMs ? .3 : 1); if (pace) pace.gpu(v); } gst = 0; }
    if (gst !== 0 || M.frames % 30 && !(JRD.hud.perfOn && JRD.hud.perfOn())) return;   // 가끔만 잰다(P 표시 중에는 계속)
    gq = gq || gl.createQuery(); gl.beginQuery(gx.TIME_ELAPSED_EXT, gq); gst = 1; }
  function gpuEnd() { if (gst !== 1) return; renderer.getContext().endQuery(gx.TIME_ELAPSED_EXT); gst = 2; }
  function stats() {
    var inf = renderer.info.render, ws = (JRD.world && JRD.world.stats) ? JRD.world.stats() : null;
    return { fps: fpsShown, ms: JRD.perf.ema, calls: inf.calls, tris: inf.triangles, quality: M.quality, level: JRD.perf.level, pr: pr, shadows: shadowsOn, world: ws, geometries: renderer.info.memory.geometries };
  }
  function statsText() { var s = stats(); return 'px ' + pr.toFixed(2) + ' · ' + renderer.domElement.width + '×' + renderer.domElement.height + ' · fps ' + s.fps.toFixed(0) + ' · ' + s.ms.toFixed(1) + 'ms · 드로콜 ' + s.calls + ' · 삼각형 ' + s.tris + ' · ' + s.quality + (JRD.LITE ? ' lite' : '') + ' L' + s.level + '\n계산 ' + cpuMs.toFixed(1) + 'ms' + (gpuMs ? ' · 그래픽 ' + gpuMs.toFixed(1) + 'ms' : '') + ' · 최근 5초 최악 ' + Math.max(worst, worstShown).toFixed(0) + 'ms, 끊김 ' + Math.max(slow, slowShown) + '번 · 시작 때 ' + (M.benchMs || 0).toFixed(1) + 'ms(픽셀 ' + Math.round((M.pxShare || 0) * 100) + '%) · 구운 빛 ' + (JRD.BAKE.on ? '켬' : '없음') + (pace ? '\n화면 ' + Math.round(1 / pace.vs) + 'Hz · 목표 ' + Math.round(1 / pace.vs / pace.k) + 'fps · 놓침 ' + Math.round(pace.miss * 100) + '%' : '') + '\n' + M.gpu + ' · ' + JRD.VERSION; }

  JRD.debug = {
    teleport: function (s, lat, speed) { JRD.car.teleport(s, lat, speed); },
    setQuality: function (name) { var p = JRD.QUALITY[name]; if (!p || !renderer) return; M.setPR(M.basePR(p)); M.setShadows(p.shadows); M.setDist(p.drawDist); JRD.hud.setBadge(p.label); },
    stats: function () { return stats(); }, main: M
  };
  window.addEventListener('DOMContentLoaded', M.init);
})();
