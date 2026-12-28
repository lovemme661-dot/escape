// bake.js — JRD.BAKE: 미리 계산해 저장한 빛. js/bake_코스_화질.js(그림 2장)를 읽어 텍스처 1장으로 만들고, 모든 재질이 픽셀마다 한 번만 읽는다.
//   R = 땅에 닿는 햇빛(건물·전봇대·나뭇잎 그림자, 가장자리 부드러움)  G = 그늘 높이(땅에서 몇 m 까지 그늘인지 ×4. 벽·차·사람용)  B = 하늘 열림(좁은 골목·고가 밑이 어둡다)  A = 땅 높이
//   만드는 법: _test/bake/run.sh. 건물·나무·길의 자리를 바꾸면 다시 굽는다. 파일이 없으면 그림자 없이 예전처럼 나온다.
(function () {
  'use strict';
  var K = JRD.BAKE = { on: false, el: 35, state: 'none', uni: { bkT: { value: null }, bkM: { value: null }, bkY: { value: null } } }, D = null, im = [];
  var pvOk = true, got = null;
  function done(ok) { if (K.state !== 'wait') return; if (ok === false && got === null) pvOk = true; got = ok; fin(); }
  function fin() { if (K.state !== 'wait' || got === null || !pvOk) return; K.state = got ? 'ready' : 'fail'; K.on = got; if (!got) K.pv = null; }
  // 코스·화질을 고르자마자 부른다(만드는 동안 함께 내려받는다)
  K.load = function (course, q) { if (window.__NOBAKE) { K.state = 'fail'; K.el = { real: 50, city: 46, rural: 42 }[course] || 42; return; } K.state = 'wait'; if (window.__PVSX || window.__NOPVS) pvOk = true; else pvOk = get('pvs_' + course + '_' + q, function () { pvOk = true; fin(); }); var s = document.createElement('script'), em = document.getElementById('bake_' + course + '_' + q); setTimeout(function () { done(false); }, 60000); if (em) { s.textContent = em.textContent; document.head.appendChild(s); return; }   // 내려받은 한 파일판: 안에 들어 있다
    s.src = 'js/bake_' + course + '_' + q + '.js'; s.onerror = function () { done(false); }; document.head.appendChild(s); };
  // 구간마다 보이는 면 목록(js/pvs_코스_화질.js, 만드는 법 _test/bake/pvs.sh). 없거나 세계와 안 맞으면 그 메쉬는 예전처럼 다 그린다
  K.gotPV = function (o) { K.pv = o; };
  function get(id, bad) { var s = document.createElement('script'), em = document.getElementById(id); if (em) { s.textContent = em.textContent; document.head.appendChild(s); return true; } s.src = 'js/' + id + '.js'; s.onload = s.onerror = bad; document.head.appendChild(s); return false; }
  K.got = function (o) { D = o; K.vis = o.vis || null; var n = 0; ['a', 'b'].forEach(function (k, i) { var m = im[i] = new Image(); m.onload = function () { if (++n === 2) done(true); }; m.onerror = function () { done(false); }; m.src = o[k]; }); };
  function pix(m, w, h) { var c = document.createElement('canvas'); c.width = w; c.height = h; var x = c.getContext('2d', { willReadFrequently: true }); x.imageSmoothingQuality = 'high'; x.drawImage(m, 0, 0, w, h); return x.getImageData(0, 0, w, h).data; }
  K.init = function (maxTex) {
    var U = K.uni, t, w, h; if (K.on) { var k = JRD.Q.name === 'low' || maxTex < 4096 ? .5 : 1; w = D.w * k; h = D.h * k; var a = pix(im[0], w, h), b = pix(im[1], w, h), i, n = w * h * 4; for (i = 0; i < n; i += 4) { a[i + 2] = b[i]; a[i + 3] = b[i + 1]; }
      t = new THREE.DataTexture(new Uint8Array(a.buffer), w, h, THREE.RGBAFormat, THREE.UnsignedByteType); t.minFilter = THREE.LinearMipmapNearestFilter; t.generateMipmaps = true; K.el = D.el;
      U.bkM.value = new THREE.Vector4(D.x, D.z, 1 / (D.w * D.s), 1 / (D.h * D.s)); U.bkY.value = new THREE.Vector2(D.ylo, D.yhi - D.ylo); }
    else { t = new THREE.DataTexture(new Uint8Array([255, 0, 255, 0]), 1, 1, THREE.RGBAFormat, THREE.UnsignedByteType); t.minFilter = THREE.LinearFilter; U.bkM.value = new THREE.Vector4(0, 0, 0, 0); U.bkY.value = new THREE.Vector2(-1000, 0); }
    t.magFilter = THREE.LinearFilter; t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; t.needsUpdate = true; U.bkT.value = t; im = []; D = null; };
  // 나무·풀용: 꼭짓점에서 뿌리 자리의 빛을 한 번만 읽는다(잎 카드는 겹쳐 그리는 면적이 커서 픽셀마다 읽으면 비싸다). leaf = 나무(제 그림자는 빼고 건물 그늘만)
  K.patchV = function (sh, leaf) { sh.uniforms.bkT = K.uni.bkT; sh.uniforms.bkM = K.uni.bkM; sh.uniforms.bkY = K.uni.bkY;
    sh.vertexShader = 'uniform sampler2D bkT;\nuniform vec4 bkM;\nuniform vec2 bkY;\nvarying vec2 vBk;\n' + sh.vertexShader.replace('#include <project_vertex>', ['#include <project_vertex>', '{ vec4 b0 = modelMatrix * instanceMatrix * vec4(0., 0., 0., 1.), bw = modelMatrix * instanceMatrix * vec4(transformed, 1.); vec4 bk = texture2D(bkT, (b0.xz - bkM.xy) * bkM.zw);',
      ' float h = bw.y - bkY.x - bk.a * bkY.y; vec4 q = clamp(vec4(h, h - bk.g * 127.5, h, -h) * vec4(2.2, 1.35, .062, 1.) + vec4(-.5, 1.2, 0., -1.2), 0., 1.); vBk = vec2(' + (leaf ? 'q.y' : 'mix(bk.r, q.y, q.x)') + ' * (1. - q.w) * .84 + .16, .2 + .8 * (bk.b + (1. - bk.b) * q.z * .85 - q.w * .1)); }'].join('\n'));
    var f = 'varying vec2 vBk;\n' + sh.fragmentShader.replace('reflectedLight.indirectDiffuse *= BRDF_Diffuse_Lambert( diffuseColor.rgb );', 'reflectedLight.indirectDiffuse *= BRDF_Diffuse_Lambert( diffuseColor.rgb ) * vBk.y;').replace('* getShadowMask()', '* vBk.x');
    if (f.indexOf('* vBk.x') < 0 || f.indexOf('* vBk.y') < 0) console.error('bake patch miss'); sh.fragmentShader = f; };
  // Lambert 재질에 붙인다(다른 셰이더 고치기가 끝난 뒤에). leaf = 나무(제 그림자는 빼고 건물 그늘만 받는다)
  K.patch = function (sh, leaf) { sh.uniforms.bkT = K.uni.bkT; sh.uniforms.bkM = K.uni.bkM; sh.uniforms.bkY = K.uni.bkY;
    sh.vertexShader = 'uniform vec4 bkM;\nuniform vec2 bkY;\nvarying vec3 vBk;\n' + sh.vertexShader.replace('#include <project_vertex>', ['#include <project_vertex>', '{ vec4 bw = vec4(transformed, 1.); vec3 bn = objectNormal;', '#ifdef USE_INSTANCING', ' bw = instanceMatrix * bw; bn = vec3(0.);', '#endif',
      ' bw = modelMatrix * bw; bn = mat3(modelMatrix) * bn; vBk = vec3((bw.xz + bn.xz * .9 - bkM.xy) * bkM.zw, bw.y - bkY.x); }'].join('\n'));
    var f = 'uniform sampler2D bkT;\nuniform vec2 bkY;\nvarying vec3 vBk;\nfloat bkS = 1., bkA = 1.;\n' + sh.fragmentShader;
    f = f.replace('reflectedLight.indirectDiffuse *= BRDF_Diffuse_Lambert( diffuseColor.rgb );', ['{ vec4 bk = texture2D(bkT, vBk.xy); float h = vBk.z - bk.a * bkY.y; vec4 q = clamp(vec4(h, h - bk.g * 127.5, h, -h) * vec4(2.2, 1.35, .062, 1.) + vec4(-.5, 1.2, 0., -1.2), 0., 1.);',   // x: 땅→벽, y: 그늘 높이 위, z: 높을수록 트임, w: 고가 아래
      '  bkS = ' + (leaf ? 'q.y' : 'mix(bk.r, q.y, q.x)') + ' * (1. - q.w) * .84 + .16; bkA = .2 + .8 * (bk.b + (1. - bk.b) * q.z * .85 - q.w * .1); }',
      'reflectedLight.indirectDiffuse *= BRDF_Diffuse_Lambert( diffuseColor.rgb ) * bkA;'].join('\n')).replace('* getShadowMask()', '* bkS');
    if (f.indexOf('* bkS') < 0 || f.indexOf('* bkA') < 0) console.error('bake patch miss'); sh.fragmentShader = f; };
  K.mat = function (m) { m.onBeforeCompile = function (sh) { K.patch(sh); }; m.customProgramCacheKey = function () { return 'bkPlain'; }; return m; };
})();
