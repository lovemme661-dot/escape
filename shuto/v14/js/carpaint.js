// carpaint.js — JRD.CARP: 자동차 전용 재질(도장·유리·바퀴·등화). 차 화소에만 드는 셰이더 1벌이라 도시 쪽 비용은 그대로, 드로콜 0 증가.
//   비침: 찍어 둔 그림이 아니라, 반사 방향으로 뻗은 선이 길 양쪽의 "건물 벽"(높이·색·창·1층 가게가 건물마다 다름), 하늘 파노라마, 노면 가운데 어디에 닿는지 계산한다.
//         벽은 땅에 붙어 있으므로 달리면 비친 건물이 차체와 유리를 타고 뒤로 흐른다. 밤에는 켜진 창·가게 빛·가로등이 흐른다.
//   유리: 안쪽 좌석·머리받침과 건너편 창 밖이 비친다(시선을 차 안으로 뻗어 앞뒤 좌석 줄·옆 좌석 평면과 만나는 자리를 구한다). 유리 정점색에 차 높이·창턱·좌석 자리를 숨겨 둔다.
//   바퀴: 한 메쉬로 합친 차도 바퀴가 돈다(정점 surf = 바퀴 반지름 mm × 10 + 축 자리 + 5, 도는 각은 modelMatrix 맨 아랫줄에 실어 보낸다).
//   빛: 앞뒤 차의 브레이크등·깜빡이(uBr 4개)와 내 전조등(hl)이 가까운 차체를 실제로 물들인다.
(function () {
  'use strict';
  var P = JRD.CARP = {}, v3 = function () { return { value: new THREE.Vector3() }; }, v4 = function () { return { value: new THREE.Vector4() }; };
  var U = P.uni = { sun: v3(), sunC: v3(), ambC: v3(), fogC: v3(), fog: v4(), skT: { value: null }, nlT: { value: null }, hl: v4(), rd: v4(), rn: v4(), wl: v4(), uBr: { value: [0, 1, 2, 3].map(function () { return new THREE.Vector4(0, -99, 0, 0); }) }, uBc: { value: [0, 1, 2, 3].map(function () { return new THREE.Vector3(); }) } };
  P.WIN = 40.4;
  var VS = ['in vec3 color; in float surf;', 'out vec3 vP; out vec3 vN; out vec3 vC; out vec3 vL; flat out vec3 vE, vO; flat out float vS;', 'void main() { vec3 p = position, n = normal; float s = surf; mat4 M = modelMatrix;',
    ' if (s > 900.) { float r = floor(s * .1) * .001, z = mod(s, 10.) - 5., a = M[0][3], c = cos(a), d = sin(a); p.yz -= vec2(r, z); p.yz = vec2(p.y * c - p.z * d, p.y * d + p.z * c); n.yz = vec2(n.y * c - n.z * d, n.y * d + n.z * c);',
    '  if (z < 0.) { a = M[1][3]; c = cos(a); d = sin(a); float x0 = p.x > 0. ? M[2][3] : -M[2][3]; p.x -= x0; p.xz = vec2(p.x * c + p.z * d, -p.x * d + p.z * c); p.x += x0; n.xz = vec2(n.x * c + n.z * d, -n.x * d + n.z * c); } p.yz += vec2(r, z); s = 0.; }',
    ' mat3 R = mat3(M); vec3 w = R * p + M[3].xyz; vP = w; vN = R * n; vC = color; vL = p; vS = s; vO = M[3].xyz; vE = transpose(R) * (cameraPosition - M[3].xyz); gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.); }'].join('\n');
  function fs(kind) { var ni = !!(JRD.track.baked && JRD.CITY.night), bk = !!JRD.track.baked, low = JRD.Q.name === 'low'; return [
    'precision highp float;', kind ? '#define ' + kind : '', ni ? '#define NIGHT' : '', bk ? '#define SKYT' : '', low ? '#define LOW' : '',
    'uniform sampler2D bkT, skT, nlT; uniform vec4 bkM, fog, hl, rd, rn, wl; uniform vec2 bkY; uniform vec3 sun, sunC, ambC, fogC, color; uniform vec4 uBr[4]; uniform vec3 uBc[4];',
    'in vec3 vP; in vec3 vN; in vec3 vC; in vec3 vL; flat in vec3 vE, vO; flat in float vS; out vec4 o;',
    'float hs(vec2 p) { vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }',
    '#ifdef SKYT', 'vec3 sky(vec3 d) { vec3 c = textureLod(skT, vec2(.5 + .25 * d.x, clamp(.125 + d.y * (.557 + .318 * d.y * d.y), .003, .997)), 2.5).rgb; return c * c; }',
    '#else', 'vec3 sky(vec3 d) { return mix(vec3(.72, .78, .80), vec3(.14, .30, .56), smoothstep(.0, .8, d.y)); }', '#endif',
    // 반사 방향 R 이 보는 것. bl = 번짐(거친 면)
    'vec3 env(vec3 P, vec3 R, float bl) { vec2 q = P.xz - rd.zw; float a = dot(q, rd.xy) + wl.z, l = dot(q, rn.xy), ra = dot(R.xz, rd.xy), rl = dot(R.xz, rn.xy), sd = rl > 0. ? 1. : 0.;',
    ' float D = min(max(.8, sd > .5 ? wl.x - l : wl.y + l) / max(abs(rl), .012), 260.), y = P.y - wl.w + R.y * D, s = a + ra * D, b = bl + D * .006;',
    ' float k = s / 15. + sd * .37, id = floor(k), f = fract(k), r = hs(vec2(id, sd * 9. + 1.)), r2 = hs(vec2(id, sd * 9. + 3.)), H = wl.x + wl.y > 60. ? -9. : 9. + 34. * r * r;',
    ' vec3 S = sky(normalize(vec3(R.x, max(R.y, .02), R.z)));',
    '#ifdef NIGHT',
    '  vec3 wc = vec3(.012, .013, .018); vec2 c = vec2(s / 2.4, (y - 3.8) / 3.5), ci = floor(c), cf = fract(c); float on = step(.55, hs(ci + id * 7.) * .5 + hs(vec2(ci.y, id)) * .5), w = smoothstep(.08, .08 + .1 + b, cf.x) * smoothstep(.94, .84 - b, cf.x) * smoothstep(.2, .3 + b, cf.y) * smoothstep(.9, .8 - b, cf.y);',
    '  wc += mix(vec3(1., .78, .46), vec3(.80, .92, 1.), step(.5, r2)) * w * on * .55 * smoothstep(3.4, 4.2, y); vec3 sc = r2 < .36 ? vec3(1.3, .78, .38) : r2 < .66 ? vec3(1.15, 1.1, .98) : r2 < .76 ? vec3(1.1, .30, .24) : r2 < .86 ? vec3(.42, .72, 1.15) : vec3(1.2, .95, .55);',
    '  wc += sc * smoothstep(.1, .5 + b, y) * smoothstep(3.5, 3. - b, y) * (.30 + .70 * smoothstep(.04, .1, f) * smoothstep(.96, .9, f)) * (.45 + .75 * smoothstep(.03, .16, abs(fract(s / 1.7) - .5)) * hs(vec2(floor(s / 1.7), 2.))) * .85; wc += sc.zxy * smoothstep(.02, .0, abs(f - .5) - .035) * smoothstep(4., 5., y) * smoothstep(13., 11., y) * step(.45, r) * .9;',
    '  float lt = R.y > .02 ? (8. - P.y + wl.w) / R.y : 1e3; vec3 lp = P + R * lt; vec2 lq = lp.xz - rd.zw; float la = dot(lq, rd.xy) + wl.z, ll = dot(lq, rn.xy); vec2 ld = vec2(mod(la + 14., 28.) - 14., abs(ll) - (wl.x + wl.y) * .5 + 5.5); S += vec3(1.5, 1.2, .8) * exp(-dot(ld, ld) * .55) * step(lt, 70.);',
    '#else',
    '  vec3 wc = r2 < .62 ? mix(vec3(.17, .14, .11), vec3(.48, .45, .40), fract(r2 * 9.7)) : r2 < .8 ? vec3(.10, .15, .21) : vec3(.26, .12, .08); float fd = 1. / (1. + b * 2.5); vec2 cf = fract(vec2(s / 2.3, (y - 3.8) / 3.5)); float w = smoothstep(.1, .2, cf.x) * smoothstep(.93, .83, cf.x) * smoothstep(.22, .32, cf.y) * smoothstep(.88, .78, cf.y);',
    '  wc *= mix(1., .28, w * fd * smoothstep(3.6, 4., y)); wc += S * .10 * w; float li = max(0., dot((sd > .5 ? -1. : 1.) * vec3(rn.x, 0., rn.y), sun)); wc *= ambC * mix(.5, 1.1, smoothstep(0., 18., y)) + sunC * li * smoothstep(5., 15., y); wc = mix(wc, mix(vec3(.05, .055, .06), vec3(.34, .31, .27), hs(vec2(floor(s / 3.1), 5.))) * ambC, smoothstep(3.6 + b, 3.2 - b, y) * .7); wc *= .55 + .45 * smoothstep(0., .035, f);',
    '  float tr = smoothstep(.62, .30, abs(fract(s / 9. + .3) - .5) * 1.5 + abs(y - 5.2) * .085 + .12 * sin(s * 3.1) * sin(y * 2.3)); wc = mix(wc, vec3(.05, .075, .03) * (ambC + sunC * .3), tr * .85);',
    '#endif',
    ' float up = smoothstep(H + .1 + b * 5., H - .1 - b * 5., y); vec3 c0 = mix(S, wc, up * smoothstep(260., 170., D));',
    ' if (R.y < .03) { float G = max(P.y - wl.w, .02) / max(-R.y, .004); vec3 g = P + R * min(G, 40.);',
    '#ifdef NIGHT', '  vec3 n = texture(nlT, (g.xz - bkM.xy) * bkM.zw).rgb; vec3 gc = .03 + n * n * .16;',
    '#else', '  vec4 bk = texture(bkT, (g.xz - bkM.xy) * bkM.zw); vec3 gc = vec3(.105, .108, .112) * (ambC * (.35 + .65 * bk.b) + sunC * bk.r * sun.y);', '#endif',
    '  gc *= mix(.12, 1., smoothstep(.15, 1.6, G)); c0 = mix(c0, gc, smoothstep(.03, -.03 - bl * .1, R.y) * smoothstep(D * 1.15, D * .85, G)); } return c0; }',
    // 창 두 겹 너머로 비치는 바깥: 어둡고 흐려서 큰 덩어리(하늘·벽·길)만 있으면 된다
    'vec3 beyond(vec3 d) { float t = smoothstep(.10, .34, d.y + abs(dot(d.xz, rd.xy)) * .12);',
    '#ifdef NIGHT', ' vec3 w = vec3(.10, .08, .06) + vec3(.55, .42, .26) * smoothstep(.13, .0, abs(d.y - .03)), g = vec3(.05, .045, .04);', '#else', ' vec3 w = vec3(.24, .22, .20) * (ambC * .8 + sunC * .15), g = vec3(.105, .108, .112) * (ambC * .8 + sunC * .3);', '#endif', ' return mix(g, mix(w, sky(d), t), smoothstep(-.05, .0, d.y)); }',
    // 차 안: 시선을 앞뒤 좌석 줄(z)과 옆 좌석(x) 평면에 부딪혀 좌석·머리받침 모양을 만든다. 아무것도 안 걸리면 건너편 창(창턱 위)으로 바깥이 보인다
    'float seat(vec2 q, float H) { q.x = abs(q.x) - .36; float w = smoothstep(.25, .22, abs(q.x)) * smoothstep(H * .60, H * .60 - .05, q.y), h = smoothstep(.135, .115, abs(q.x)) * smoothstep(H * .73, H * .73 - .03, q.y) * smoothstep(H * .60, H * .62, q.y); return max(w, h); }',
    'vec3 inside(vec3 enC, float op) { float H = vC.r * 4., bt = vC.g * 4., z0 = vC.b * 4. - 2.; vec3 d = normalize(vL - vE), p = vL; float z1 = d.z > 0. ? z0 : z0 + .85, z2 = d.z > 0. ? z0 + .85 : z0;',
    ' float adz = max(abs(d.z), .001) * (d.z < 0. ? -1. : 1.), t1 = (z1 - p.z) / adz, t2 = (z2 - p.z) / adz; vec3 q1 = p + d * t1, q2 = p + d * t2; float hf = step(abs(q1.x), .7), k1 = t1 > 0. ? seat(q1.xy, H) * hf : 0., k2 = t2 > 0. ? seat(q2.xy, H) * step(abs(q2.x), .7) : 0.;',
    ' float adx = max(abs(d.x), .001) * (d.x < 0. ? -1. : 1.), xs = d.x > 0. ? -.36 : .36, tx = (xs - p.x) / adx; vec3 qx = p + d * tx; float zz = min(abs(qx.z - z0 - .02 - (qx.y - .6) * .25), abs(qx.z - z0 - .87 - (qx.y - .6) * .25)), kx = tx > 0. && abs(d.x) > .35 ? max(smoothstep(.10, .08, zz) * smoothstep(H * .60, H * .57, qx.y), smoothstep(.07, .05, zz) * smoothstep(H * .73, H * .71, qx.y)) : 0.;',
    ' float tw = ((d.x > 0. ? .72 : -.72) - p.x) / adx, tf = ((d.z > 0. ? z0 + 1.45 : z0 - 1.15) - p.z) / adz, te = min(tw > 0. ? tw : 9., tf > 0. ? tf : 9.); float ye = p.y + d.y * te, op2 = smoothstep(bt - .02, bt + .05, ye) * smoothstep(H - .13, H - .22, ye);',
    ' float fl = smoothstep(.2, 1., p.y + d.y * min(te, 2.)); vec3 c = mix(vec3(.010, .011, .013), vec3(.035, .036, .04), fl) * (.3 + op), sc = vec3(.026, .027, .03) * (.3 + op); c = mix(c, enC * .42, op2 * .85); c = mix(c, sc, k2 * smoothstep(bt - .35, bt + .02, q2.y)); c = mix(c, sc * 1.25, max(k1 * smoothstep(bt - .35, bt + .02, q1.y), kx * smoothstep(bt - .35, bt + .02, qx.y))); return c; }',
    'void main() { vec3 V = vP - cameraPosition; float dist = length(V); V /= dist; vec3 N = normalize(vN); if (dot(N, V) > 0.) N = normalize(N - V * dot(N, V) * 1.02);',
    ' vec4 bk = texture(bkT, (vP.xz + N.xz * .5 - bkM.xy) * bkM.zw); float h = vP.y - bk.a * bkY.y - bkY.x; vec4 q = clamp(vec4(h, h - bk.g * 127.5, h, -h) * vec4(2.2, 1.35, .062, 1.) + vec4(-.5, 1.2, 0., -1.2), 0., 1.); float sh = mix(bk.r, q.y, q.x) * (1. - q.w), op = .28 + .72 * (bk.b + (1. - bk.b) * q.z * .85 - q.w * .1);',
    ' float nv = max(0., -dot(N, V)), fr = 1. - nv; fr *= fr * fr * fr * mix(1., fr, .5); vec3 R = reflect(V, N);',
    '#ifdef NIGHT', ' vec3 n0 = texture(nlT, (vP.xz - bkM.xy) * bkM.zw).rgb, n1 = texture(nlT, (vP.xz + N.xz * 5. - bkM.xy) * bkM.zw).rgb; n0 = n0 * n0 * 2.2; n1 = n1 * n1 * 2.2; vec3 L = (n0 * max(0., .35 + .65 * N.y) + n1 * (.55 - .25 * abs(N.y))) / (1. + .3 * n0.g) * .8 + ambC * op * .8; float nl = 0.;',
    ' { vec2 cr = vP.xz - hl.xy; float cf = dot(cr, hl.zw), cs = abs(dot(cr, vec2(-hl.w, hl.z))); L += vec3(2.2, 2., 1.7) * smoothstep(2.2, 5., cf) * exp(-cf * .05) * smoothstep(.5, .1, cs / (cf + 2.5)) * max(0., -dot(N.xz, hl.zw)) * smoothstep(1.7, .7, vL.y); }',
    '#else', ' float nl = max(0., dot(N, sun)); vec3 L = ambC * op * mix(.50, 1.04, N.y * .5 + .5) + vec3(.13, .12, .11) * (ambC + sunC * sh) * max(0., -N.y * .5 + .5) + sunC * nl * sh;', '#endif',
    ' for (int i = 0; i < 4; i++) { if (uBc[i].r + uBc[i].g < .01) break; vec3 e = uBr[i].xyz - vP; float d2 = dot(e, e); L += uBc[i] * smoothstep(2.9, 3.4, distance(uBr[i].xz, vO.xz)) * max(0., dot(N, e) / sqrt(d2 + .01) * .8 + .2) / (1. + d2 * .55); }',
    ' vec3 a = vC * color; float gy = smoothstep(-.05, .75, vL.y); vec3 c; float al = 1.;',
    '#ifdef LENS',   // 등화: 비늘 반사판 + 속에 든 등 + 겉유리에 비친 바깥. 켜지면 가운데가 희게 타고 가장자리로 색이 번진다
    ' vec3 d = normalize(vL - vE), p = vL + d * .035; vec2 g = abs(fract(vec2((p.x + p.z) * 26., p.y * 13.)) - .5); float cell = .35 + .65 * smoothstep(.52, .0, g.x) * smoothstep(.55, .25, g.y), mx = max(color.r, max(color.g, color.b)), on = smoothstep(.955, .99, mx); a *= a;',
    ' c = a * (L * 1.2 + .10) * (.55 + .75 * cell) + env(vP, R, .05) * (.07 + .75 * fr) * (1. - .6 * on); c = mix(c, a * (2.2 + 2.6 * cell) + vec3(.30, .20, .16) * cell * a.r, on);', '#ifdef NIGHT', ' if (on < .5 && mx > .72) c += a * .9;', '#endif',
    '#else',
    ' if (vS > 40.2 && vS < 40.7) { vec3 e = env(vP, R, .02), e2 = beyond(V); float F = .24 + .76 * fr; c = inside(e2, op) * vec3(.80, .88, .86) * (1. - F) + e * F * 1.1 * (.7 + .3 * op);',
    '#ifndef NIGHT', '  c += sunC * sh * pow(max(0., dot(R, sun)), 900.) * 14.;', '#endif', '#ifdef GLASS', '  al = .84 + .16 * F;', '#endif', ' }',
    ' else { float lum = dot(a, vec3(.3, .59, .11)); a *= a; float pt = vS > 40.8 && vS < 41.5 ? 1. : 0., gl = vS > 39.5 && vS < 40.2 ? 1. : 0.; float F = pt > .5 ? .12 + .80 * fr : gl > .5 ? .5 + .5 * fr : (.012 + .10 * smoothstep(.2, .55, lum) + .22 * fr) * step(.045, lum + fr * .02); vec3 e = F > .012 ? env(vP, R, pt + gl > .5 ? .03 : .5) : vec3(0.);',
    '  c = a * L * mix(.42, 1., pt > .5 ? gy : .5 + .5 * gy) * (1. - F) + e * F * (.55 + .45 * op) * mix(.6, 1., gy); c += e * a * pt * .16 * op;',
    '#ifndef NIGHT', '  float rs = max(0., dot(R, sun)); c += sunC * sh * (pt + gl) * (pow(rs, 700.) * 9. + pow(rs, 28.) * .07);', '#endif', ' }',
    '#endif',
    ' c = max(c, 0.); c = c * (1. + c * .12) / (1. + c * .62) * 1.06; c = sqrt(c);',
    bk ? ' float fg = clamp((dist - fog.x) * fog.y, 0., 1.); fg = fg * fg * fog.z;' : ' float fg = clamp((dist - fog.x) * fog.y, 0., 1.);',
    ' c = mix(c, fogC, fg); o = vec4(c, al); }'].join('\n'); }
  function make(kind, col) { var B = JRD.BAKE.uni, m = new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: VS, fragmentShader: fs(kind), transparent: kind === 'GLASS', depthWrite: kind !== 'GLASS' });
    m.uniforms = { bkT: B.bkT, bkM: B.bkM, bkY: B.bkY, color: { value: new THREE.Color(col === undefined ? 0xffffff : col) } }; for (var k in U) m.uniforms[k] = U[k]; m.color = m.uniforms.color.value; return m; }
  P.lens = function (col) { return make('LENS', col); };
  // 도로 자리·빛을 채운다. 도시(city.js)가 만들어질 때 낮밤 빛을, 매 프레임 길 방향을 넣는다
  P.body = function () { return P._b || (P._b = make('')); }; P.glass = function () { return P._g || (P._g = make('GLASS')); };
  P.city = function (C) { U.sun = C.sun; U.sunC = C.sunC; U.ambC = C.ambC; U.fogC = C.fogC; U.fog = C.fog; U.skT = C.sk; U.nlT = C.nl; U.hl = C.hl; };
  P.plain = function (scene) { var W = JRD.world, s = W.sun, h = null, f = scene.fog, sq = function (c, k, out) { out.set(c.r * k, c.g * k, c.b * k); }; scene.traverse(function (o) { if (o.isHemisphereLight) h = o; }); if (s) { U.sun.value.copy(s.position); if (s.target) U.sun.value.sub(s.target.position); U.sun.value.normalize(); }
    var a = U.ambC.value, b = U.sunC.value; if (h) sq(h.color, h.intensity * .86, a); else a.set(.6, .6, .6); if (s) sq(s.color, s.intensity, b); b.set(Math.pow(a.x + b.x, 2) - a.x * a.x, Math.pow(a.y + b.y, 2) - a.y * a.y, Math.pow(a.z + b.z, 2) - a.z * a.z); a.set(a.x * a.x, a.y * a.y, a.z * a.z); if (f) { U.fogC.value.set(f.color.r, f.color.g, f.color.b); U.fog.value.set(f.near, 1 / (f.far - f.near), 1, 0); } };
  var smp = {}, wL = 14, wR = 14, first = true;
  P.update = function (dt) { var T = JRD.track, S = JRD.car.state, L; T.sample(S.s, smp); U.rd.value.set(smp.tx, smp.tz, smp.x, smp.z); U.rn.value.set(smp.nx, smp.nz, 0, 0); L = (smp.width || 7) / 2; var k = first ? 1 : Math.min(1, dt * .8), t = T.baked ? L + 4.5 : T.city ? L + 5 : 40; first = false; wL += (t - wL) * k; wR += (t - wR) * k; U.wl.value.set(wL, wR, S.s, smp.y); };
})();
