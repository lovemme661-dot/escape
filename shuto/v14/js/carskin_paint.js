// carskin_paint.js — 새 차 모양(carskin_*.js)에 carpaint.js(JRD.CARP) 재질을 입힌다. 이 파일은 carpaint.js 가 있을 때만 일한다.
//   carpaint 의 셰이더 글을 그대로 가져와 세 가지만 덧붙인다: 등 칸(surf -1~-6), 내 차의 비치는 유리(SKG), 차마다 켜진 등(modelMatrix 맨 아랫줄 넷째 칸 = 1 + 2 × 켜진 등)
//   모든 차가 재질 하나를 같이 쓴다. 바퀴도 차체에 합쳐 carpaint 의 도는 바퀴를 쓴다(드로콜이 차마다 1 줄어든다)
(function () {
  'use strict';
  var P = JRD.CSP = { on: !!JRD.CARP, WIN: JRD.CARP ? JRD.CARP.WIN : 40.4 }, bM = null, gM = null; if (!P.on) return;
  function sub(s, a, b) { if (s.indexOf(a) < 0) { console.error('carskin_paint: carpaint.js 가 바뀌어 붙일 자리가 없다: ' + a.slice(0, 40)); return s; } return s.replace(a, function () { return b; }); }
  var LAMP = [' if (vS < -.5) { float k = floor(.5 - vS); vec3 lc = vec3(1.); float on = 0.;',
    '#ifdef NIGHT', '  vec3 hd = vec3(1., .97, .90), tl = vec3(.78, .14, .10); float nt = 1.;', '#else', '  vec3 hd = vec3(.89, .90, .86), tl = vec3(.60, .11, .09); float nt = 0.;', '#endif',
    '  vec4 b = step(.5, mod(floor(vB / vec4(1., 2., 4., 8.)), 2.));',
    '  if (k == 1.) { lc = hd; on = nt; } else if (k == 2.) { lc = mix(tl, vec3(1., .17, .10), b.x); on = b.x; } else if (k == 3.) { lc = vec3(.85); on = b.w; } else if (k == 4.) { lc = mix(vec3(.72, .47, .12), vec3(1., .66, .16), b.y); on = b.y; } else if (k == 5.) { lc = mix(vec3(.72, .47, .12), vec3(1., .66, .16), b.z); on = b.z; }',
    '  vec3 q = vC * lc; q *= q; vec2 g = abs(fract(vec2((vL.x + vL.z) * 26., vL.y * 13.)) - .5); float cell = k == 6. ? 1. : .55 + .45 * smoothstep(.52, .0, g.x) * smoothstep(.55, .25, g.y);',
    '  c = q * (L * 1.5 + .06) * cell + env(vP, R, .05) * (.10 + .60 * fr) * (1. - .6 * on); c = mix(c, q * (1.9 + 2.4 * cell) + vec3(.26, .17, .12) * cell * q.r, on); if (k == 2.) c += (q * 3.2 + vec3(.05, .0, .0)) * nt * (1. - on); }', ' else if (vS > 40.2 && vS < 40.7) {'].join('\n');
  // 비치는 유리: 짙을수록(정점색) 덜 비친다. 되비침은 그대로 얹는다
  var GL = [' if (vS > 39.5 && vS < 40.2) { vec3 e = env(vP, R, .02); float F = .10 + .82 * fr, t = mix(.95, .34, smoothstep(.050, .092, vC.r)); al = 1. - (1. - F) * (1. - t); c = (a * a * L * .5 * (1. - F) * t + e * F * (.7 + .3 * op)) / al;', '#ifndef NIGHT', '  c += sunC * sh * pow(max(0., dot(R, sun)), 900.) * 14.;', '#endif', ' }', ' c = max(c, 0.);'].join('\n');
  function make(glass) { var B = JRD.CARP.body(), v = B.vertexShader, f = B.fragmentShader;
    v = sub(v, 'flat out float vS;', 'flat out float vS; flat out float vB;'); v = sub(v, 'vS = s;', 'vS = s; vB = floor((modelMatrix[3][3] - 1.) * .5 + .5);');
    f = sub(f, 'flat in float vS;', 'flat in float vS; flat in float vB;'); f = sub(f, ' if (vS > 40.2 && vS < 40.7) {', LAMP);
    // 둥근 모서리에서는 비친 그림이 화소보다 잘게 접혀 점점이 튄다: 접힌 만큼 번지게 읽는다
    f = sub(f, 'env(vP, R, pt + gl > .5 ? .03 : .5)', 'env(vP, R, pt + gl > .5 ? .03 + bz : .5)'); f = sub(f, 'vec3 e = env(vP, R, .02), e2', 'vec3 e = env(vP, R, .02 + bz), e2'); f = sub(f, ' vec3 a = vC * color;', ' float bz = min(.55, length(fwidth(R)) * 5.); vec3 a = vC * color;'); f = sub(f, 'F * (.55 + .45 * op)', 'F * (1. - .55 * bz) * (.55 + .45 * op)'); if (glass) f = sub(f, ' c = max(c, 0.);', GL);
    var m = new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: v, fragmentShader: f, transparent: !!glass, depthWrite: !glass }); m.uniforms = B.uniforms; m.color = B.color; return m; }
  P.body = function () { return bM || (bM = make(false)); };
  P.glass = function () { return gM || (gM = make(true)); };
  // 바퀴 각과 켜진 등을 행렬의 빈칸에 싣는다. 행렬은 장면이 갱신될 때마다 새로 써지므로 남지 않는다
  function one() { return 1; }
  P.ready = function (m) { m.matrixWorld.determinant = one; return m; };
  P.send = function (m, U) { var e = m.matrixWorld.elements, L = U.lights, w = U.isPlayer || U.detail ? U.wheels[0] : null, b = L.brake.color, r = L.reverse.color;
    e[3] = w ? w.spin.rotation.x : U.spin || 0; e[7] = w ? w.steer.rotation.y : U.turn || 0; e[11] = U.xw;
    e[15] = 1 + 2 * ((b.r > .95 && b.g < .25 ? 1 : 0) + (L.blinkL.color.r > .95 ? 2 : 0) + (L.blinkR.color.r > .95 ? 4 : 0) + (r.r > .95 ? 8 : 0)); };
  // 유리 정점색 = 차 높이·창턱·앞좌석 자리(carpaint.js 가 차 안을 그릴 때 읽는다)
  P.windows = function (m, S) { var W = P.WIN, i, z0 = 9, y0 = 9, n = m.s.length, v; for (i = 0; i < n; i++) if (Math.abs(m.s[i] - W) < .01) { z0 = Math.min(z0, m.p[i * 3 + 2]); if (Math.abs(m.n[i * 3]) > .8) y0 = Math.min(y0, m.p[i * 3 + 1]); } if (z0 > 8) return; if (y0 > 8) y0 = S.H * .6;
    v = [S.H / 4, y0 / 4, ((S.seatZ === undefined ? z0 + 1.22 : S.seatZ) + 2) / 4].map(function (x) { return Math.max(0, Math.min(1, x)); }); for (i = 0; i < n; i++) if (Math.abs(m.s[i] - W) < .01) { m.c[i * 3] = v[0]; m.c[i * 3 + 1] = v[1]; m.c[i * 3 + 2] = v[2]; } };
})();
