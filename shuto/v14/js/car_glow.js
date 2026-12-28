// car_glow.js — v4.3 의 city_glow.js 를 갈아 끼운 것: 내 차 등도 번지고, 깜빡이 쪽은 주황이 되고, 출발 준비 때 미리 만든다. 밤에 켜진 전조등·미등 둘레의 은은한 번짐(드로콜 1, 차 한 대 삼각형 8개, 실시간 광원 없음). 길바닥에 닿는 빛은 fx.js 가 그린다
(function () {
  var N = 72, list = [], mesh = null, A = null, B = null, D = null, own = null, clean = false, mk = JRD.makeCar, night = function () { return !!(JRD.track.baked && JRD.CITY && JRD.CITY.on && JRD.CITY.night); };
  // 등화 자리: 켜진 등화 정점(재질 이름 head·brake, 한 덩어리 차는 1 넘게 칠한 정점색)에서 잰다
  function lamps(g) {
    var h = [0, 0, 0, 0], b = [0, 0, 0, 0];
    function add(o, p, i) { o[0] += Math.abs(p[i]); o[1] += p[i + 1]; o[2] += p[i + 2]; o[3]++; }
    g.traverse(function (m) {
      if (!m.isMesh || !m.geometry.attributes.position) return; var p = m.geometry.attributes.position.array, c = m.geometry.attributes.color, i;
      if (m.name === 'head' || m.name === 'brake') for (i = 0; i < p.length; i += 3) add(m.name === 'head' ? h : b, p, i);
      else if (m.name === 'body' && g.userData.lite && c) for (c = c.array, i = 0; i < p.length; i += 3) if (c[i] > 1.3) add(c[i + 1] > .8 ? h : b, p, i);
    });
    return [h, b].map(function (o) { return o[3] ? [o[0] / o[3], o[1] / o[3], o[2] / o[3]] : null; });
  }
  // 내 차: 낮은 품질에서는 car.js 가 세워 둔 차와 같은 인수로 부른다. 움직이는 차로 만들도록 plate 를 채운다(car.js opts 에 plate: true 를 넣으면 이 줄은 필요 없다)
  var at0 = JRD.car.attach, mine = false; JRD.car.attach = function (s, q) { mine = true; try { return at0.call(this, s, q); } finally { mine = false; } };
  JRD.makeCar = function (opts) {
    if (mine && !JRD.__noNew && opts && opts.plate === undefined) opts = Object.assign({}, opts, { plate: true });
    var g = mk(opts), L = g.userData.lights;
    if (JRD.SHUTO) fit(g);
    if (night()) { if (L && L.head) L.head.color.setHex(0xffffff); if (L && L.brake) L.brake.color.setHex(0xc8241a); var W = g.userData.glow, q = W ? [W.h, W.b] : opts && opts.detail ? [] : lamps(g); if (q[0] && q[1]) list.push({ g: g, h: q[0], b: q[1], w: g.userData.dims.width, m: L && L.brake, L: L && L.blinkL ? L : null }); }
    return g;
  };
  // v5: 바퀴 맨 아래가 group 원점에서 얼마나 떨어져 있는지 재서 lift 로(노면 +1 mm). 타이어 옆면은 조금 밝게, 뒤 아래 밝은 배기구는 어둡게
  function fit(g) {
    var min = 1e9, v = new THREE.Vector3(); g.updateMatrixWorld(true); var inv = new THREE.Matrix4().copy(g.matrixWorld).invert ? new THREE.Matrix4().copy(g.matrixWorld).invert() : new THREE.Matrix4().getInverse(g.matrixWorld), rel = new THREE.Matrix4();
    g.traverse(function (m) {
      if (!m.isMesh || m.geometry.type === 'PlaneGeometry' || m.geometry.type === 'PlaneBufferGeometry') return;
      var G = m.geometry, p = G.attributes.position, s = G.attributes.surf, c = G.attributes.color, i, wheel = m.parent && m.parent.parent && m.parent.parent.parent === g;
      rel.multiplyMatrices(inv, m.matrixWorld);
      for (i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); v.applyMatrix4(rel); if (v.y < min) min = v.y; }
      if (!c || G.userData.fit) return; G.userData.fit = true;
      for (i = 0; i < c.count; i++) { var w = wheel || s && s.getX(i) > 900, h = (Math.round(c.getX(i) * 255) << 16) | (Math.round(c.getY(i) * 255) << 8) | Math.round(c.getZ(i) * 255), to = 0;
        if (w) to = h === 0x313236 ? 0x55575e : h === 0x26272a ? 0x404248 : h === 0x19191b || h === 0x1b1b1d ? 0x25262a : 0; else if (h === 0x8d9296) to = 0x303236;
        if (to) c.setXYZ(i, (to >> 16) / 255, ((to >> 8) & 255) / 255, (to & 255) / 255); }
      c.needsUpdate = true;
    });
    g.userData.lift = min < 1e8 ? .004 - min : 0;
  }
  function make() {
    var G = new THREE.InstancedBufferGeometry(), P = [], I = [], k, e;   // P = (모서리 x, y, 종류 0 전조등 1 미등 2 앞 바닥 3 뒤 바닥, 좌우)
    for (k = 0; k < 4; k++) { e = k < 2 ? 0 : k < 4 ? 1 : k - 2; P.push(-1, -1, e, k & 1 ? 1 : -1, 1, -1, e, k & 1 ? 1 : -1, 1, 1, e, k & 1 ? 1 : -1, -1, 1, e, k & 1 ? 1 : -1); I.push(k * 4, k * 4 + 1, k * 4 + 2, k * 4, k * 4 + 2, k * 4 + 3); }
    G.setAttribute('q', new THREE.BufferAttribute(new Float32Array(P), 4)); G.setAttribute('position', new THREE.BufferAttribute(new Float32Array(48), 3)); G.setIndex(I);
    function at(n) { var a = new THREE.InstancedBufferAttribute(new Float32Array(N * 4), 4); a.setUsage(THREE.DynamicDrawUsage); G.setAttribute(n, a); return a; } A = at('a'); B = at('b'); D = at('c');
    mesh = new THREE.Mesh(G, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
      vertexShader: ['attribute vec4 q, a, b, c; varying vec2 vQ; varying vec3 vC;', 'void main() { vQ = q.xy; vec3 f = vec3(-sin(a.w), 0., -cos(a.w)), r = vec3(cos(a.w), 0., -sin(a.w)), p; float bk = floor(c.z / 20.), z1 = c.z - 20. * bk, pl = step(5., z1), br = z1 - 10. * pl, bs = q.z < .5 || bk < .5 ? 0. : (bk < 1.5 ? step(q.w, 0.) : step(0., q.w)), fw = q.z == 0. || q.z == 2. ? 1. : -1.;',
        ' if (q.z < 1.5) { p = a.xyz + r * q.w * (q.z < .5 ? b.x : c.x) + vec3(0., q.z < .5 ? b.y : c.y, 0.) + f * (q.z < .5 ? -b.z : -c.w);',
        '  vec3 v = cameraPosition - p; float d = length(v), k = smoothstep(.05, .65, dot(v / d, f * fw)); p += v / d * min(.45, d * .2); vec4 m = viewMatrix * vec4(p, 1.); float s = max(q.z < .5 ? .62 : .44 + .22 * br, d * (q.z < .5 ? .0125 : .0100)); m.xy += q.xy * s; gl_Position = projectionMatrix * m;',
        '  vC = (q.z < .5 ? vec3(1., .93, .78) * .95 : mix(vec3(1., .13, .07) * (.85 + 1.0 * br), vec3(1.5, .72, .10), bs)) * k * exp(-d / 420.) * smoothstep(1.5, 5., d); }',
        ' else { float ln = q.z < 2.5 ? 6.6 : 2.6; p = a.xyz + vec3(0., .03, 0.) + f * ((q.z < 2.5 ? -b.z : -c.w) + fw * (ln * .86 + q.y * ln)) + r * q.x * b.w * (q.z < 2.5 ? 1.15 : 1.0); vec3 v = cameraPosition - p; gl_Position = projectionMatrix * viewMatrix * vec4(p + normalize(v) * min(.5, length(v) * .02), 1.); vQ.y = q.y * fw;',
        '  vC = (q.z < 2.5 ? vec3(1., .90, .70) * .46 : vec3(1., .12, .07) * (.50 + .26 * br) * (.32 + .68 * smoothstep(7., 30., length(v)))) * exp(-length(v) / 260.); if (q.z > 1.5) vQ += 4.; } }'].join('\n'),
      fragmentShader: 'varying vec2 vQ; varying vec3 vC; void main() { float a; if (vQ.x > 2.) { vec2 p = vQ - 4.; a = max(0., 1. - dot(p, p)); a *= a; } else { float r = min(1., length(vQ)); a = (1. - r); a = a * a * a * .75 + smoothstep(.24, .10, r) * .7; } gl_FragColor = vec4(vC * a, 1.); }' }));
    mesh.frustumCulled = false; mesh.renderOrder = 3; mesh.name = 'carGlow';
  }
  // 출발 준비(renderer.compile) 전에 만들어 둔다
  var I0 = JRD.traffic.init; JRD.traffic.init = function (sc, Q) { var r = I0.apply(this, arguments); if (night()) { if (!mesh) make(); own = sc; sc.add(mesh); mesh.geometry.instanceCount = 1; } return r; };
  var R0 = JRD.traffic.render;
  JRD.traffic.render = function (al) {
    R0(al); if (!night() || !list.length) { if (mesh) mesh.visible = false; return; }
    var S = JRD.main.get().scene, n = 0, i, o, p; if (!mesh) make(); if (own !== S || !clean) { own = S; clean = true; S.add(mesh); list = list.filter(function (o) { return o.g.parent === S; }); }
    for (i = 0; i < list.length && n < N; i++) {
      o = list[i]; if (!o.g.visible || o.g.parent !== S) continue; p = o.g.position; var br = o.m && o.m.color.g < .2 && o.m.color.r > .95 ? 1 : 0;
      A.setXYZW(n, p.x, p.y, p.z, o.g.rotation.y); B.setXYZW(n, o.h[0], o.h[1], o.h[2], o.w); D.setXYZW(n, o.b[0], o.b[1], br + (o.g.userData.isPlayer ? 10 : 0) + (o.L ? (o.L.blinkL.color.r > .95 ? 20 : o.L.blinkR.color.r > .95 ? 40 : 0) : 0), o.b[2]); n++;
    }
    A.needsUpdate = B.needsUpdate = D.needsUpdate = true; mesh.geometry.instanceCount = n; mesh.visible = n > 0;
  };
})();
