// track_mesh.js — JRD.track.build(scene,Q): 도로면/차선/횡단보도/연석/가드레일/다리 메쉬(150m 청크 병합). track.js 다음에 로드.
(function () {
  'use strict';
  var T = JRD.track, tb, PAL = JRD.PAL;
  var A = {}, Bs = {}, cr = 0, cg = 0, cb = 0, cur = null;
  function col(hex) { cr = ((hex >> 16) & 255) / 255; cg = ((hex >> 8) & 255) / 255; cb = (hex & 255) / 255; }
  var v = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0];
  function pushTri(b, i, j, k) {
    var ax = v[i], ay = v[i + 1], az = v[i + 2], ux = v[j] - ax, uy = v[j + 1] - ay, uz = v[j + 2] - az, wx = v[k] - ax, wy = v[k + 1] - ay, wz = v[k + 2] - az;
    var nx = uy * wz - uz * wy, ny = uz * wx - ux * wz, nz = ux * wy - uy * wx, m = Math.sqrt(nx * nx + ny * ny + nz * nz) || 1;
    nx /= m; ny /= m; nz /= m;
    b.p.push(ax, ay, az, v[j], v[j + 1], v[j + 2], v[k], v[k + 1], v[k + 2]);
    b.n.push(nx, ny, nz, nx, ny, nz, nx, ny, nz); b.c.push(cr, cg, cb, cr, cg, cb, cr, cg, cb);
  }
  // 면: (sa,la,ha)-(sb,la,ha)-(sb,lb,hb)-(sa,lb,hb). lat = o + k*폭/2. 법선 = 진행 × (lat,h 변화)
  function face(b, sa, sb, ao, ak, ah, bo, bk, bh) {
    T.sample(sa, A); T.sample(sb, Bs);
    var ha = A.width * 0.5, hb = Bs.width * 0.5, la = ao + ak * ha, lb = bo + bk * ha, la2 = ao + ak * hb, lb2 = bo + bk * hb;
    v[0] = A.x + A.nx * la; v[1] = A.y + ah + 0.06; v[2] = A.z + A.nz * la;
    v[3] = Bs.x + Bs.nx * la2; v[4] = Bs.y + ah + 0.06; v[5] = Bs.z + Bs.nz * la2;
    v[6] = Bs.x + Bs.nx * lb2; v[7] = Bs.y + bh + 0.06; v[8] = Bs.z + Bs.nz * lb2;
    v[9] = A.x + A.nx * lb; v[10] = A.y + bh + 0.06; v[11] = A.z + A.nz * lb;
    pushTri(b, 0, 3, 6); pushTri(b, 0, 6, 9);
  }
  function strip(b, sa, sb, o0, k0, o1, k1, dy) { face(b, sa, sb, o0, k0, dy, o1, k1, dy); }
  // 각기둥(진행 방향 압출): lat1<lat2, h0<h1. mask 비트: 1=안쪽(−lat면) 2=윗면 4=바깥(+lat면) 8=아랫면
  function prism(b, sa, sb, o1, k1, o2, k2, h0, h1, mask) {
    if (mask & 1) face(b, sa, sb, o1, k1, h0, o1, k1, h1);
    if (mask & 2) face(b, sa, sb, o1, k1, h1, o2, k2, h1);
    if (mask & 4) face(b, sa, sb, o2, k2, h1, o2, k2, h0);
    if (mask & 8) face(b, sa, sb, o2, k2, h0, o1, k1, h0);
  }
  var wrapS = function (s, L) { return s - Math.floor(s / L) * L; };

  // ── 노면 표시 공용(치수 = JRD.DIM) ──
  var DM = JRD.DIM, LN = DM.line, DY = 0.025;
  // 세로 선: 중심 lat = o + k*폭/2, 굵기 w
  function line(b, sa, sb, o, k, w) { strip(b, sa, sb, o - w / 2, k, o + w / 2, k, DY); }
  // 점선(주기 per, 칠 on — s 기준 고정 위상)
  function dash(b, sa, sb, per, on, o, k, w) {
    for (var d = Math.floor(sa / per); d <= Math.floor(sb / per); d++) { var d0 = Math.max(sa, d * per), d1 = Math.min(sb, d * per + on); if (d1 - d0 > 0.05) line(b, d0, d1, o, k, w); }
  }
  // 횡단보도: 줄 0.45 / 간격 0.45, 폭 4m. 차도 가장자리에서 inset 만큼 안쪽까지
  function zebra(b, cs, inset) {
    var p = LN.zebraW + LN.zebraGap, w2 = T.sample(cs, A).width * 0.5 - inset, n = Math.floor((2 * w2 + LN.zebraGap) / p), l0 = -(n * p - LN.zebraGap) / 2, q;
    for (q = 0; q < n; q++) strip(b, cs - LN.crossW / 2, cs + LN.crossW / 2, l0 + q * p, 0, l0 + q * p + LN.zebraW, 0, 0.03);
  }
  // 노면 글자(아틀라스 d_*): 중심 (s,lat), 크기 w×l, dir=+1 이면 글자 위쪽이 s 증가 쪽. 노면을 따라 2~4구간으로 자른다
  function mark(t, name, s, lat, w, l, dir) {
    var n = Math.abs(T.curvature(s)) > 0.004 ? 4 : 2, h = dir * w / 2, j, y = 0.06 + 0.02;
    for (j = 0; j < n; j++) {
      T.sample(s + dir * l * (j / n - 0.5), A); T.sample(s + dir * l * ((j + 1) / n - 0.5), Bs);
      t.raw(name, A.x + A.nx * (lat + h), A.y + y, A.z + A.nz * (lat + h), A.x + A.nx * (lat - h), A.y + y, A.z + A.nz * (lat - h),
        Bs.x + Bs.nx * (lat - h), Bs.y + y, Bs.z + Bs.nz * (lat - h), Bs.x + Bs.nx * (lat + h), Bs.y + y, Bs.z + Bs.nz * (lat + h), 0, j / n, 1, (j + 1) / n);
    }
  }
  // 청크별 노면 글자 모음(글자가 있는 청크만 메쉬 1개)
  function Decals(nch, CH, L) { this.t = []; this.nch = nch; this.CH = CH; this.L = L; this.used = []; }
  Decals.prototype.free = function (s, r, dir) {
    for (var i = 0; i < this.used.length; i += 2) { var d = Math.abs(wrapS(s - this.used[i] + this.L / 2, this.L) - this.L / 2); if (d < r && (!dir || !this.used[i + 1] || this.used[i + 1] === dir)) return false; }
    return true;
  };
  // 숫자 놓을 빈 자리: 제자리 → 7m 앞 → 10m씩 뒤. ok(s) 가 거짓이면 건너뛴다. 없으면 null
  Decals.prototype.slot = function (s, dir, ok) {
    for (var i = 0, o = [0, -7, 10, 20, 30, 40, 50, 60]; i < o.length; i++) { var c = s + dir * o[i]; if (this.free(c, 8.5, dir) && (!ok || ok(c))) return c; }
    return null;
  };
  Decals.prototype.put = function (name, s, lat, w, l, dir) {
    if (!JRD.TexBuilder || !JRD.atlas || !JRD.atlas.regs || !JRD.atlas.regs[name] || !JRD.mat.decal) return false;
    s = wrapS(s, this.L); var i = Math.min(this.nch - 1, Math.floor(s / this.CH)), t = this.t[i] || (this.t[i] = new JRD.TexBuilder());
    mark(t, name, s, lat, w, l, dir); this.used.push(s, dir); return true;
  };
  Decals.prototype.flush = function (scene, name) {
    var n = 0, i, m;
    for (i = 0; i < this.nch; i++) if (this.t[i]) {
      n += this.t[i].tris(); m = new THREE.Mesh(this.t[i].build(), JRD.mat.decal); m.renderOrder = 2; m.matrixAutoUpdate = false; m.updateMatrix();
      m.name = name + i; scene.add(m); T.meshes.push(m);
    }
    return n;
  };
  // 제한속도 숫자 자리: 제한이 바뀌는 곳(들어선 뒤 14m)과 긴 구간의 중간(약 280m마다). cb(s, 제한, dir)
  function limits(cb) {
    var zr = T.zoneRanges, n = zr.length, i, j, lim = [];
    for (i = 0; i < n; i++) lim.push(T.sample((zr[i].s0 + zr[i].s1) / 2, A).limit);
    for (i = 0; i < n; i++) {
      var z = zr[i], len = z.s1 - z.s0, k = Math.round(len / 280);
      if (lim[(i + n - 1) % n] !== lim[i]) cb(z.s0 + 14, lim[i], 1);
      if (lim[(i + 1) % n] !== lim[i]) cb(z.s1 - 14, lim[i], -1);
      for (j = 1; j < k; j++) { cb(z.s0 + len * j / k, lim[i], 1); cb(z.s0 + len * j / k, lim[i], -1); }
    }
  }
  // 가드레일(흰 파형 빔 0.35, 윗면 0.8): 도로 쪽 면은 가운데 골을 한 줄 어둡게
  function guardBeam(b, sa, sb, sd) {
    var G = DM.guardrail, h1 = G.top, h0 = h1 - G.beamH, g0 = h0 + 0.135, g1 = h1 - 0.135, o = sd * 0.5, k = sd, o2 = sd * 0.56;
    col(PAL.guardrail);
    if (sd > 0) { face(b, sa, sb, o, k, h0, o, k, g0); face(b, sa, sb, o, k, g1, o, k, h1); face(b, sa, sb, o, k, h1, o2, k, h1); face(b, sa, sb, o2, k, h1, o2, k, h0); }
    else { face(b, sa, sb, o, k, g0, o, k, h0); face(b, sa, sb, o, k, h1, o, k, g1); face(b, sa, sb, o2, k, h1, o, k, h1); face(b, sa, sb, o2, k, h0, o2, k, h1); }
    col(0xb9bab6);
    if (sd > 0) face(b, sa, sb, o, k, g0, o, k, g1); else face(b, sa, sb, o, k, g1, o, k, g0);
  }
  function guardPost(b, sp, lat) { var G = DM.guardrail; b.cyl(G.postD / 2, G.postD / 2, G.top + 0.1, 5, 0xd6d6d2, sp.x + sp.nx * lat, sp.y + 0.06 + (G.top - 0.1) / 2, sp.z + sp.nz * lat); }

  // 노면의 세월: 맨홀·덧씌운 자국·때운 금을 차로 가운데에 드문드문(투명 그림, 드로콜 0). 글자·화살표가 있는 자리는 피한다. lat(s, r) = 놓을 차로
  function wear(DC, L, lat, lowQ) { var X = T.features.intersections || [], r = JRD.rng(913), s = 11; T.bumps = []; while (s < L - 11) { var q = r(), n = q < .3 ? 'd_man' : q < .55 ? 'd_patch1' : q < .75 ? 'd_patch2' : 'd_crack', l = lat(s, r) + (r() - .5) * .5, w = q < .3 ? .72 : q < .75 ? 1.5 + r() * .7 : 1.5, len = q < .3 ? .72 : q < .75 ? 3 + r() * 5 : 6, u = DC.used.length; if (DC.free(s, 8) && !X.some(function (x) { return Math.abs(x.s - s) < (x.crossWidth || 8) / 2 + 12; })) { if (n !== 'd_man' || !T.isElevated || !T.isElevated(s)) { DC.put(n, s, l, w, len, 1); if (n !== 'd_crack') T.bumps.push(n === 'd_man' ? { s: s, l: l, w: w, k: 'man' } : { s: s, l: l, w: w, len: len, k: 'patch' }); } DC.used.length = u; } s += (lowQ ? 26 : 11) + r() * 14; } }
  T._m = { wear: wear, col: col, face: face, strip: strip, prism: prism, wrapS: wrapS, line: line, dash: dash, zebra: zebra, Decals: Decals, limits: limits, guardBeam: guardBeam, guardPost: guardPost };
  var SH = [0.5, 0.4, 0.25, 0.5]; // 길어깨(포장 끝 ~ 외측선 중심): 논길, 마을길, 숲길, 강변
  T.build = function (scene, Q) {
    Q = Q || JRD.Q; tb = T._tab;
    if (T.real && T.buildReal) return T.buildReal(scene, Q);
    if (T.course !== 'rural' && T.buildCity) return T.buildCity(scene, Q);
    var L = T.length, CH = (Q || JRD.Q).density < 0.5 ? 450 : 150, nch = Math.ceil(L / CH), B = [], i, F = T.features, br = F.bridge, DC = new Decals(nch, CH, L);
    for (i = 0; i < nch; i++) B.push(new JRD.Builder());
    var CB = function (s) { return B[Math.min(nch - 1, Math.floor(wrapS(s, L) / CH))]; };
    // 적응형 분할점: 곡선 2m, 완만 3.5m, 직선 6m
    var bps = [], s = 0, nextCh;
    while (s < L - 0.5) {
      bps.push(s); var k = Math.abs(T.curvature(s)), step = k > 0.007 ? 2 : k > 0.002 ? 3.5 : 6;
      nextCh = (Math.floor(s / CH + 1e-6) + 1) * CH; s = Math.min(s + step, nextCh);
      if (nextCh - s < 0.9 && nextCh - s > 0) s = nextCh;
    }
    bps.push(L);
    var LW = 0xdcdcd6, LY = 0xd9ae2c, tmp = {}, lw = LN.w;
    var RXc = JRD.WRail && JRD.WRail.crossing ? JRD.WRail.crossing() : null, noGR = function (s) { return RXc && Math.abs(s - RXc.s) < 7; }; // 건널목(world_rail.js) 앞뒤 7m 는 가드레일을 끊는다
    for (i = 0; i < bps.length - 1; i++) {
      var sa = bps[i], sb = bps[i + 1], sm = (sa + sb) * 0.5, b = CB(sm), zi = T.zoneIndexAt(sm), inBr = sm > br.s0 && sm < br.s1, sh = SH[zi];
      // 도로면
      var pf = Math.sin(Math.floor(sm / 40) * 12.9898) * 43758.5453, f = 1 + ((pf - Math.floor(pf)) - 0.5) * 0.04;
      col(JRD.shade(zi === 1 ? PAL.asphaltOld + 0x0a0a0a : PAL.asphalt, f)); b.surf(JRD.SURF.asphalt); strip(b, sa, sb, 0, -1, 0, 1, 0); b.surf(0);
      // 외측선(굵기 0.15, 포장 끝에서 길어깨만큼 안쪽)
      col(LW); line(b, sa, sb, -sh, 1, lw); line(b, sa, sb, sh, -1, lw);
      // 중앙선: 마을길 없음 / 숲·급커브 노란 실선(추월 금지) / 그 외 흰 점선 5m·5m
      var kc = Math.abs(T.curvature(sm)), typ = zi === 1 ? 0 : inBr ? 1 : zi === 2 ? 2 : kc > 0.0065 ? 2 : 1;
      if (typ === 2) { col(LY); line(b, sa, sb, 0, 0, lw); }
      else if (typ === 1) { col(LW); dash(b, sa, sb, LN.dash + LN.gap, LN.dash, 0, 0, lw); }
      // 마을 길가 L형 측구(콘크리트, 폭 0.35)
      if (zi === 1) {
        col(PAL.curb);
        strip(b, sa, sb, 0.0, 1, 0.35, 1, 0.1); strip(b, sa, sb, -0.35, -1, 0.0, -1, 0.1);
        col(JRD.shade(PAL.curb, 0.85)); face(b, sa, sb, 0, 1, 0, 0, 1, 0.1); face(b, sa, sb, 0, -1, 0.1, 0, -1, 0);
      }
      // 가드레일 빔
      var idx = Math.min(tb.N - 1, Math.round(sm / tb.ds));
      if (!inBr && !noGR(sm)) { if (tb.GL[idx]) guardBeam(b, sa, sb, 1); if (tb.GR[idx]) guardBeam(b, sa, sb, -1); }
      // 다리
      if (inBr) {
        col(PAL.concrete); strip(b, sa, sb, 0, 1, 0.9, 1, 0); strip(b, sa, sb, -0.9, -1, 0, -1, 0);
        col(JRD.shade(PAL.concrete, 0.8));
        face(b, sa, sb, -0.9, -1, -0.9, -0.9, -1, 0); face(b, sa, sb, 0.9, 1, 0, 0.9, 1, -0.9); face(b, sa, sb, 0.9, 1, -0.9, -0.9, -1, -0.9);
        col(0xcfcfca); prism(b, sa, sb, 0.72, 1, 0.86, 1, 0.55, 0.65, 1 | 2 | 4); prism(b, sa, sb, 0.72, 1, 0.86, 1, 0.92, 1.02, 1 | 2 | 4);
        prism(b, sa, sb, -0.86, -1, -0.72, -1, 0.55, 0.65, 1 | 2 | 4); prism(b, sa, sb, -0.86, -1, -0.72, -1, 0.92, 1.02, 1 | 2 | 4);
      }
    }
    // 가드레일 기둥(4m 간격, 빔 뒤)
    for (s = 0; s < L; s += DM.guardrail.postGap) {
      var ii = Math.min(tb.N - 1, Math.round(s / tb.ds)), sp = T.sample(s, tmp), hwp = sp.width * 0.5;
      if ((s > br.s0 && s < br.s1) || noGR(s)) continue;
      if (tb.GL[ii]) guardPost(CB(s), sp, hwp + 0.64); if (tb.GR[ii]) guardPost(CB(s), sp, -(hwp + 0.64));
    }
    // 다리 난간 기둥·교각
    for (s = br.s0; s <= br.s1 + 0.01; s += 2.5) {
      var sq = T.sample(Math.min(s, br.s1), tmp), ry2 = Math.atan2(sq.tx, sq.tz), hw2 = sq.width * 0.5;
      for (var sg2 = -1; sg2 <= 1; sg2 += 2) { var lt = sg2 * (hw2 + 0.8); CB(s).box(0.14, 1.05, 0.14, 0xe6e6e0, sq.x + sq.nx * lt, sq.y + 0.52, sq.z + sq.nz * lt, ry2); }
    }
    [br.s0 + 20, br.s0 + 40].forEach(function (ps) {
      var q = T.sample(ps, tmp), gy = T.groundY(q.x, q.z), h = q.y - 0.9 - gy + 0.4, ry3 = Math.atan2(q.tx, q.tz);
      CB(ps).box(2 * (q.width * 0.5 + 0.9) - 0.6, h, 1.3, 0xa7a8a3, q.x, gy - 0.4 + h / 2, q.z, ry3);
    });
    // 시작선(체커)
    var sw = T.sample(0, tmp).width * 0.5 - SH[0], bs = B[0], c, j;
    for (c = 0, j = -sw; j < sw - 0.01; j += 0.5, c++) {
      col((c & 1) ? 0x222222 : LW); strip(bs, -0.3, 0, j, 0, j + 0.5, 0, 0.03); col((c & 1) ? LW : 0x222222); strip(bs, 0, 0.3, j, 0, j + 0.5, 0, 0.03);
    }
    // 횡단보도 + 정지선(0.45, 양방향) + 止まれ + ◇(30m·50m 앞)
    var RT = DM.roadText, laneC = function (s) { var q = T.sample(s, tmp), z = T.zoneIndexAt(s); return z === 1 ? q.width * 0.25 : (q.width * 0.5 - SH[z]) * 0.5; };
    col(LW);
    F.crosswalkS.forEach(function (cs, n) {
      zebra(CB(cs), cs, 0.3);
      DC.used.push(cs, 0); // 횡단보도·정지선 자리에는 숫자를 놓지 않는다
      var sl = F.stopLines[n], gap = cs - sl, w3 = T.sample(sl, tmp).width * 0.5 - SH[T.zoneIndexAt(sl)] - lw / 2, d;
      strip(CB(sl), sl - LN.stopW / 2, sl + LN.stopW / 2, 0, 0, w3, 0, 0.03); strip(CB(cs + gap), cs + gap - LN.stopW / 2, cs + gap + LN.stopW / 2, -w3, 0, 0, 0, 0.03);
      for (d = -1; d <= 1; d += 2) {
        var s0 = cs - d * gap;
        DC.put('d_tomare', s0 - d * (LN.stopW / 2 + 2.5 + RT.tomareL / 2), d * laneC(s0 - d * 5), RT.tomareW, RT.tomareL, d);
        DC.put('d_dia', cs - d * (30 + RT.diaL / 2), d * laneC(cs - d * 32), RT.diaW, RT.diaL, d); DC.put('d_dia', cs - d * (50 + RT.diaL / 2), d * laneC(cs - d * 52), RT.diaW, RT.diaL, d);
      }
    });
    // 건널목(world_rail.js): 양방향 정지선(차단봉 1.5m 앞, 자기 차로) + 止まれ. 건널목 판 자리에는 숫자를 놓지 않는다
    if (RXc) { DC.used.push(RXc.s, 0); col(LW);
      for (var dX = -1; dX <= 1; dX += 2) { var sX = RXc.s - dX * RXc.stop, wX = T.sample(sX, tmp).width * 0.5 - SH[T.zoneIndexAt(sX)] - lw / 2;
        strip(CB(sX), sX - LN.stopW / 2, sX + LN.stopW / 2, dX > 0 ? 0 : -wX, 0, dX > 0 ? wX : 0, 0, 0.03);
        DC.put('d_tomare', sX - dX * (LN.stopW / 2 + 2.5 + RT.tomareL / 2), dX * laneC(sX - dX * 5), RT.tomareW, RT.tomareL, dX); } }
    // 마을: スクールゾーン(양쪽 입구 쪽), 버스정류장 앞 バス(world_props 의 정류장 자리: 마을 42% + 38m, 오른쪽)
    T.zoneRanges.forEach(function (z) {
      if (z.zone !== 'village') return;
      var a = z.s0 + 72, e = z.s1 - 40, sbus = z.s0 + (z.s1 - z.s0) * 0.42 + 38;
      if (DC.free(a, 8, 1)) DC.put('d_school', a, laneC(a), 1.4, 6.5, 1);
      if (DC.free(e, 8, -1)) DC.put('d_school', e, -laneC(e), 1.4, 6.5, -1);
      if (Q.density >= 0.5 && DC.free(sbus, 8, -1)) DC.put('d_bus', sbus, -laneC(sbus), 1.4, 4.0, -1);
    });
    // 제한속도 숫자(노랑): 자기 차로 중앙, 반대 차로는 반대 방향
    limits(function (s, lim, dir) {
      s = DC.slot(s, dir); if (s === null) return;
      DC.put('d_' + lim, s, dir * laneC(s), RT.numW, RT.numL, dir);
    });
    // 메쉬화
    var tris = 0; T.meshes.length = 0;
    for (i = 0; i < nch; i++) {
      tris += B[i].tris();
      var m = new THREE.Mesh(B[i].build(), JRD.mat.vc); JRD.world.pack(m.geometry); m.receiveShadow = !!Q.shadows; m.castShadow = false; m.matrixAutoUpdate = false; m.updateMatrix();
      m.name = 'track' + i; scene.add(m); T.meshes.push(m);
    }
    wear(DC, L, function (s, r) { return (r() < .5 ? -1 : 1) * T.sample(s, {}).width * .25; }, (Q || JRD.Q).density < .5); tris += DC.flush(scene, 'trackD');
    T.stats = { tris: tris, meshes: T.meshes.length };
    return T.meshes;
  };
  // 矢羽根: 자전거가 달리는 자리를 알리는 파란 화살깃(폭 0.75 × 길이 1.6). lat = 가운데, dir = 진행 방향
  JRD.track.yabane = function (b, s, lat, dir) { var T = JRD.track, L = T.length, w = function (q) { return ((q % L) + L) % L; }, A = T.sample(w(s - dir * .8), {}), E = T.sample(w(s + dir * .8), {}), k;
    function P(o, l, t) { return [o.x + o.nx * l + (E.x - A.x) * t, o.z + o.nz * l + (E.z - A.z) * t]; }
    for (k = -1; k <= 1; k += 2) { var p = [P(A, lat + k * .38, 0), P(A, lat + k * .38, .5), P(E, lat, 0), P(A, lat, .5)], y = [A.y, (A.y + E.y) / 2, E.y, (A.y + E.y) / 2], c = [.25, .46, .68], a, I = (p[1][1] - p[0][1]) * (p[2][0] - p[0][0]) - (p[1][0] - p[0][0]) * (p[2][1] - p[0][1]) < 0 ? [0, 2, 1, 0, 3, 2] : [0, 1, 2, 0, 2, 3];
      for (a = 0; a < 6; a++) { var q = I[a]; b.p.push(p[q][0], y[q] + .085, p[q][1]); b.n.push(0, 1, 0); b.c.push(c[0], c[1], c[2]); } } };
})();
