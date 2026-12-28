// course_city.js — 구워 둔 실제 도시(오사카·삿포로·도쿄)의 길을 JRD.track 에 붙인다. 길 자료는 js/course_<도시>.js(자동 생성)
(function () {
  'use strict';
  var T = JRD.track; T.cities = T.cities || {};
  JRD.cityDef = function (name, o) {
    T.cities[name] = o;
    T.defs[name] = { path: o.path, ZN: o.ZN, ZWID: o.ZWID, ZLIM: o.ZLIM, city: true, real: true, baked: name, lanes: o.lanes, oneway: o.oneway,
      features: function (T, c) {
        var F = T.features, L = c.L, I = []; T.baked = name; T.oneway = !!o.oneway; T.lanes = o.lanes;
        o.ix.forEach(function (q) { var l = T.locate(q.x, q.z); var e = o.ext ? o.ext[q.leg] : q.leg === 0 && name === 'osaka' ? [16.8, 17.2] : null; I.push({ s: l.s, crossWidth: q.cw, one: q.arc ? 0 : q.one, leg: q.leg, z: q.zd, mid: q.mid, scramble: !!q.scr, ext: e }); });
        // 모퉁이(구간이 바뀌는 곳): 정지선만 있고 가로 차는 없다
        for (var i = 1; i < c.N; i++) if (c.ZO[i] !== c.ZO[i - 1] && !(o.cz && !o.cz[c.ZO[i]][0])) I.push({ s: i * c.ds, crossWidth: 24, corner: true, one: 0, leg: c.ZO[i - 1], cz: o.cz ? o.cz[c.ZO[i]] : null, scramble: !!o.opp });
        I.sort(function (a, b) { return a.s - b.s; }); F.intersections = I; F.crosswalkS = []; F.stopLines = [];
        for (i = 0; i <= c.N; i++) { var sd = o.side ? o.side[c.ZO[i]] : [0, 0]; c.EL[i] = c.W[i] / 2 + .1 + sd[0]; c.ER[i] = c.W[i] / 2 + .1 + sd[1]; }
        T.opp = o.opp || null;
      },
      ground: function (T, c) {
        var D = o.dem; T.groundY = function (x, z) {
          var u = Math.max(0, Math.min(D.w - 1.001, (x - D.x0) / D.st)), v = Math.max(0, Math.min(D.h - 1.001, (z - D.z0) / D.st)), i = u | 0, j = v | 0, k = j * D.w + i; u -= i; v -= j;
          var g = (D.y[k] * (1 - u) + D.y[k + 1] * u) * (1 - v) + (D.y[k + D.w] * (1 - u) + D.y[k + D.w + 1] * u) * v, l = T.locate(x, z), a = Math.abs(l.lat); if (a > 60) return g; var t = c.sm((a - 30) / 30); return l.y * (1 - t) + g * t; };
      } };
  };
  // 한 방향 차로 자리: 왼쪽 끝 차로 = 0
  T.lanesAt = function (w) { return T.baked && T.oneway ? (w > 12.4 ? 4 : w > 8.6 ? 3 : 2) : 0; };
  T.laneAt = function (w, ln) { var n = T.lanesAt(w); return w / 2 - .35 - (w - .7) / n * (Math.min(ln, n - 1) + .5); };
  // 차로 수가 n0 → n 으로 바뀔 때 지금 차로 i 가 이어지는 차로: 줄면 남는 끝 차로로, 늘면 가장 가까운 자리로
  T.laneNext = function (i, n0, n, lat, w) { if (n <= n0) return Math.min(i, n - 1); var b = 0, k; for (k = 1; k < n; k++) if (Math.abs(T.laneAt(w, k) - lat) < Math.abs(T.laneAt(w, b) - lat)) b = k; return b; };
  var use = T.use; T.use = function (n) { T.baked = null; T.oneway = false; T.opp = null; return use(n); };
})();
