// world_props.js — JRD.WP: 소품 템플릿(집·나무·자판기·표지판·도리이…) + 마을/숲/강 구역 배치 + 전봇대/풀. (논은 world_sky.js의 JRD.WPaddy)
(function () {
  var WP = JRD.WP = {}, W, T, PAL = JRD.PAL, TP = null, ico = null, S = {}, poleSt = {}, mirrors = [], Q;
  var NB = function () { return new JRD.Builder(); }, sh = JRD.shade;
  var WH = JRD.WH, WI = JRD.WI, hip = WH.hip, house = WH.house, shed = WH.shed, green = WH.green, hut = WH.hut, shop = WH.shop, kura = WH.kura;
  var vend = WI.vend, sign = WI.sign, mirror = WI.mirror, bus = WI.bus, postbox = WI.postbox, bike = WI.bike, lantern = WI.lantern, torii = WI.torii, jizo = WI.jizo, shrine = WI.shrine, scare = WI.scare, shelter = WI.shelter, stand = WI.stand, keitruck = WI.keitruck, marker = WI.marker;
  var DM = JRD.DIM, PG = DM.pole.gap; // 전봇대 간격(35m) — getPole(k) 의 s = k * PG
  // 나무는 js/tree.js(JRD.TREE)가 만든다. 여기서는 TREE.tpl 을 템플릿처럼 찍기만 한다.
  var RAG = null; // 울퉁불퉁하게 찌그러뜨린 정이십면체 4종(잎 덩어리)
  function rag(k) { if (!RAG) { RAG = []; for (var q = 0; q < 4; q++) { var g = new THREE.IcosahedronGeometry(1, 0).toNonIndexed(), p = g.attributes.position, i; for (i = 0; i < p.count; i++) { var x = p.getX(i), y = p.getY(i), z = p.getZ(i), f = .78 + .46 * W.hash(Math.round(x * 9) * 3.1 + q * 5.3 + Math.round(y * 9), Math.round(z * 9) * 1.7 + q); p.setXYZ(i, x * f, y * f, z * f); } g.deleteAttribute('normal'); g.computeVertexNormals(); RAG.push(g); } } return RAG[(k | 0) & 3]; }
  // ── 마당 소품(이 파일 전용 작은 템플릿) ──
  JRD.bakeCar = function (c, ty) { return bake(c, ty); };   // 도심 주차장도 같이 쓴다
  function parked(c, ty) { if (JRD.makeCar && Q.density >= .5) return bake(c, ty); var B = NB(), i; B.box(1.46, .72, 3.36, c, 0, .62, 0); B.box(1.4, .68, 2.3, c, 0, 1.3, -.3); B.box(1.42, .42, 2.0, 0x2c3a44, 0, 1.3, -.25); B.box(1.2, .42, 2.32, 0x2c3a44, 0, 1.3, -.3); B.box(1.42, .1, 2.34, sh(c, .93), 0, 1.6, -.3); // 주차된 경차 3.4×1.48×1.64 (앞=+Z)
    B.box(1.3, .16, .06, 0xf4f0d8, 0, .72, 1.69); B.box(1.3, .16, .06, 0xb8322a, 0, .78, -1.69); for (i = 0; i < 4; i++) B.cyl(.27, .27, .2, 7, 0x1c1c1c, (i % 2 ? .66 : -.66), .27, (i < 2 ? 1.1 : -1.1), 0, 0, 1.5708); return B; }
  // 진짜 차 모델(carmodel)을 템플릿 하나로 굽는다(앞 = +Z 로 돌림)
  function bake(c, ty) { var B = NB(), g = JRD.makeCar({ type: ty || 'kei', color: c, detail: 0 }), m = new THREE.Matrix4().makeRotationY(Math.PI), n3 = new THREE.Matrix3(), v = new THREE.Vector3(); g.updateMatrixWorld(true);
    g.traverse(function (o) { if (!o.isMesh || !o.geometry.attributes.color) return; var G = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry, A = G.attributes, M = new THREE.Matrix4().multiplyMatrices(m, o.matrixWorld), k = o.material.color || { r: 1, g: 1, b: 1 }, i, sf = A.surf; n3.getNormalMatrix(M);
      for (i = 0; i < A.position.count; i++) { if (i % 3 === 0) { v.set(0, 0, 0); for (var q = 0; q < 3; q++) v.add(new THREE.Vector3().fromBufferAttribute(A.normal, i + q)); if (v.applyMatrix3(n3).normalize().y < -.75) { i += 2; continue; } } // 세워 둔 차의 밑면은 안 보이므로 뺀다
        B.surf(sf ? Math.round(sf.getX(i)) : 0); v.fromBufferAttribute(A.position, i).applyMatrix4(M); B.p.push(v.x, v.y, v.z); v.fromBufferAttribute(A.normal, i).applyMatrix3(n3).normalize(); B.n.push(v.x, v.y, v.z); B.c.push(A.color.getX(i) * k.r, A.color.getY(i) * k.g, A.color.getZ(i) * k.b); } });
    B.surf(0); B.shadow = { w: 1.7, d: 3.7, h: 1.5, rect: 1 }; return B; }
  function laundry() { var B = NB(), i, cs = [0xf4f4f0, 0x9cc4e4, 0xf0c0c8, 0xf4f4f0, 0xe8d890]; B.box(.06, 1.9, .06, 0x9aa0a4, -1.5, .95, 0); B.box(.06, 1.9, .06, 0x9aa0a4, 1.5, .95, 0); B.box(3.3, .04, .04, 0xb8c0c4, 0, 1.82, 0); B.box(.5, .12, .4, 0x8a8a84, -1.5, .06, 0); B.box(.5, .12, .4, 0x8a8a84, 1.5, .06, 0); // 빨래 건조대(物干し)
    for (i = 0; i < 5; i++) B.box(.42 + (i % 2) * .12, .55 + (i % 3) * .14, .03, cs[i], -1.15 + i * .58, 1.5 - (i % 3) * .07, 0); return B; }
  function sluice() { var B = NB(); B.box(.2, 1.5, .25, 0xb5b3ac, -.55, .55, 0); B.box(.2, 1.5, .25, 0xb5b3ac, .55, .55, 0); B.box(1.4, .16, .3, 0xa5a39c, 0, 1.3, 0); B.box(.9, .7, .06, 0x4a6a8a, 0, .25, 0); B.box(.05, .7, .05, 0x555a5e, 0, .95, 0); B.cyl(.2, .2, .05, 6, 0xc8392b, 0, 1.52, 0); B.box(.05, .2, .05, 0x555a5e, 0, 1.42, 0); return B; } // 수로 수문(水門): 기둥·철판·붉은 손잡이
  function pot(c, f) { var B = NB(), k; B.cyl(.19, .13, .3, 6, f ? 0xa2674a : 0x8a8d88, 0, .15, 0); B.surf(JRD.SURF.leaf); B.add(rag(1), c, W.M(0, .46, 0, 0, .26, .24, .26)); B.surf(0); if (f) for (k = 0; k < 4; k++) B.box(.09, .07, .09, f, Math.cos(k * 1.7) * .17, .58 + (k % 2) * .06, Math.sin(k * 1.7) * .17, k); return B; }
  function rock(c) { var B = NB(); ico = ico || new THREE.IcosahedronGeometry(1, 0); B.add(ico, c, W.M(0, .35, 0, .5, .9, .6, .8)); return B; }
  function reed() { var B = NB(), r = JRD.rng(4), k; for (k = 0; k < 5; k++) { var h = 1.3 + r() * 1.0; W.cone(B, W.mixHex(0xb5a56a, 0x8c9a52, r()), (r() - .5) * .6, 0, (r() - .5) * .6, .09, h, 3, k); } return B; }
  function init() {
    if (TP) return; W = JRD.W; T = JRD.track; Q = W.Q; var r = JRD.rng(11), i; ico = new THREE.IcosahedronGeometry(1, 0);
    var TH = DM.tree.cedar; // 24m
    var TT = JRD.TREE.tpl; TP = { cedar: [TT('sugiA', .92), TT('sugiB', 1), TT('sugiA', 1), TT('sugiB', 1.08)], cedarS: [TT('sugiS', .86), TT('sugiS', 1), TT('sugiS', .92), TT('sugiS', 1.06)], cedarLow: [TT('sugiB', 1, false), TT('sugiA', .9, false)], round: [TT('keyaki'), TT('kusu'), TT('zouki')],
      maple: [TT('momiji'), TT('momiji', 1.12)], cherry: [TT('sakura'), TT('sakura2')], yard: [TT('matsu', .92), TT('zouki', .9), TT('persim'), TT('matsu')], bamboo: [TT('bamboo'), TT('bamboo', .92), TT('bamboo', 1.08)], bambooLo: [TT('bamboo', .95), TT('bamboo', 1.04)], houses: [], vend: [vend(PAL.vendWhite), vend(PAL.vendRed), vend(PAL.vendBlue)],
      sign: { stop: sign('stop'), blue: sign('blue'), limit: sign('limit') }, mirror: mirror(), bus: bus(), post: postbox(), bike: bike(), pots: [pot(0x587842), pot(0x64824a, 0xd58aa0), pot(0x64824a, 0xe8e4d8)], rocks: [rock(0x8a867c), rock(0x777368), rock(0x9a948a)], reed: reed(), lantern: lantern(), torii: torii(), jizo: jizo(), shrine: shrine(),
      shed: [shed(0), shed(1), shed(2)], green: green(), egret: WI.egret(), taue: WI.taue(), tiller: WI.tiller(), board: WI.board(), hose: WI.hoseBox(), yagura: WI.yagura(), scare: scare(), hut: hut(), shop: shop(), hedge: null,
      cars: [parked(0xe8e8e2, 'kei'), parked(0xb9bcc0, 'hatch'), parked(0x2c2f36, 'van'), parked(0x9cb8cc, 'kei'), parked(0xd8cfae, 'kei')], truck: Q.density >= .5 && JRD.makeCar ? bake(0xf0f0ec, 'keitruck') : keitruck(), laundry: laundry(), sluice: sluice() };
    TP.reed.shadow = TP.sluice.shadow = false; TP.cedarN = TP.cedar; TP.bamboo.forEach(function (b) { b.shadow = { r: 1.3, h: 6 }; }); // 그림자 크기 지정(나머지는 shOf 가 크기 상자로 정한다)
    TP.bike.shadow = { r: .28, rz: .75, h: .9 }; TP.torii.shadow = { w: 3.6, d: .7, h: 2.5, rect: 1 }; TP.lantern.shadow = { r: .45, h: 1.5 }; TP.jizo.shadow = { r: .6, h: 1 };

    // 집: 실제 2층 목조 9×7.3 안팎(8.5~11 × 6.5~8). 2층집이 많고 단층이 섞인다. (집 작업자가 B.foot={w,d} 를 달면 그것을 쓴다)
    for (i = 0; i < 12; i++) TP.houses.push(house(i)); TP.carport = WH.carport();
    plan(); EV = W.city ? [] : events();
  }
  function foot(tpl) { return tpl.foot || tpl.dims; }
  // ── v1.6 값싼 접지 그림자(중화질 전용 W.blob / W.shRect). 템플릿의 shadow: {r[,rz],h[,cx]} 타원 · {w,d,h[,cx,cz]} 사각 · false 없음.
  //    없으면 foot(집: 바닥 +0.8m 사각) → 크기 상자(작으면 타원, 크면 사각)로 한 번 정해 둔다. 그림자 중심은 해 반대쪽(월드 +x, -z)으로 높이의 0.12~0.2 밀린다.
  function bbox(t) { var p = t.p, i, a = [1e9, -1e9, 1e9, -1e9, 1e9, -1e9]; for (i = 0; i < p.length; i += 3) { if (p[i] < a[0]) a[0] = p[i]; if (p[i] > a[1]) a[1] = p[i]; if (p[i + 1] < a[2]) a[2] = p[i + 1]; if (p[i + 1] > a[3]) a[3] = p[i + 1]; if (p[i + 2] < a[4]) a[4] = p[i + 2]; if (p[i + 2] > a[5]) a[5] = p[i + 2]; } return a; }
  function shOf(t) { if (t.shadow !== undefined) return t.shadow; var m, f = t.foot, b, w, d;
    if (f) m = { w: f.w + .8, d: f.d + .8, h: 5, rect: 1 };
    else { b = bbox(t); w = b[1] - b[0]; d = b[5] - b[4]; m = Math.max(w, d) < 1.05 ? { r: Math.max(.28, Math.max(w, d) * .55), h: b[3] } : { w: w + .4, d: d + .4, h: b[3], cx: (b[0] + b[1]) / 2, cz: (b[4] + b[5]) / 2, rect: 1 }; }
    return (t.shadow = m); }
  function shd(t, x, z, ry, sc) { if (!W.shOn || !t) return; if (!t.p && t[0]) t = t[0]; var m = shOf(t); if (!m) return; sc = sc || 1; ry = ry || 0;
    var c = Math.cos(ry), s = Math.sin(ry), lx = (m.cx || 0) * sc, lz = (m.cz || 0) * sc, o = Math.min(1.6, m.h * sc * (m.rect ? .12 : .2)) * .7071;
    x += lx * c + lz * s + o; z += -lx * s + lz * c - o;
    if (m.rect) W.shRect(x, z, m.w * sc, m.d * sc, ry, .08); else W.blob(x, z, m.r * sc, (m.rz || m.r) * sc, ry, .07); }
  function ST(B, tpl, x, y, z, ry, sx, sy, sz) { W.stamp(B, tpl, x, y, z, ry, sx, sy, sz); shd(tpl, x, z, ry, sx); } // 찍기 + 그림자
  // 집 놓을 높이: 기초가 지면 아래 0.6m 까지만 내려가므로 네 귀 중 높은 쪽에 맞추되 낮은 쪽이 0.55m 넘게 뜨면 낮춘다. 경사가 1.1m 넘으면 놓지 않는다(null)
  function seat(x, z, f, ry) { var c = Math.cos(ry), s = Math.sin(ry), i, lo = 1e9, hi = -1e9; for (i = 0; i < 4; i++) { var a = (i % 2 ? 1 : -1) * f.w / 2, b = (i < 2 ? 1 : -1) * f.d / 2, y = W.gy(x + a * c + b * s, z - a * s + b * c); lo = Math.min(lo, y); hi = Math.max(hi, y); }
    return hi - lo > 1.1 ? null : Math.min(hi, lo + .55); }
  // ── 마을 대지(敷地) 계획: 길 양쪽을 폭 13~17m 대지로 죽 나눈다. 골목·가게 자리는 비운다 ──
  var LOTS = [], LANES = [], SHOP = null;
  function gapLot(s0, s1, side, n) { var g = s1 - s0; if (g >= 7) LOTS.push({ s: s0 + g / 2, side: side, lw: g, ti: 0, kind: g > 11 ? 'park' : 'field', g: 1, n: n, wall: .5 }); } // 골목·가게 앞에 남는 자투리 땅
  var HSEQ = [1, 0, 6, 4, 8, 9, 5, 3, 2, 11, 7, 10]; // 같은 집이 이웃하지 않게 도는 순서
  function plan() { var vz = W.zr('village'), L = vz.s1 - vz.s0, side, i, q, n = 0; if (W.city || L < 40) return;
    for (i = 0; i < 2; i++) { var sl = vz.s0 + L * (i ? .72 : .22), sdl = i ? -1 : 1, w2l = P0w(sl); LANES.push({ s: sl, side: sdl }); for (q = 0; q < 9; q++) { var Pq = W.P(sl, sdl * (w2l + 4 + q * 3.6)); W.block(Pq.x, Pq.z, 3.2); } }
    SHOP = { s: vz.s0 + L * .42, side: 1, w: 24 };
    for (side = -1; side <= 1; side += 2) { var s = vz.s0 + 6; while (s < vz.s1 - 18) { var ti = HSEQ[(n + (side > 0 ? 4 : 0)) % 12], f = foot(TP.houses[ti]), lw = Math.max(13, f.w + (WH.HTYPE[ti] === 'new' ? 6.4 : 4.8) + W.hash(n, 4.4) * 2.2), kc = T.curvature(s + 7) * side, sc, skip = false, kind = 'house'; n++;
        if (kc > 0) lw /= Math.max(.6, 1 - kc * 22); sc = s + lw / 2; // 굽은 길 안쪽은 뒤로 갈수록 좁아지므로 대지를 넓게 잡는다
        for (i = 0; i < LANES.length; i++) if (LANES[i].side === side && Math.abs(sc - LANES[i].s) < lw / 2 + 3.2) { gapLot(s, LANES[i].s - 3.2, side, n); s = LANES[i].s + 3.4; skip = true; }
        if (!skip && SHOP.side === side && Math.abs(sc - SHOP.s) < lw / 2 + SHOP.w / 2) { gapLot(s, SHOP.s - SHOP.w / 2, side, n); s = SHOP.s + SHOP.w / 2 + .5; skip = true; }
        if (skip) continue; var h = W.hash(n * 5.3, side * 2.1); if (h > .86) kind = h > .93 ? 'park' : 'field';
        LOTS.push({ s: sc, side: side, lw: lw, ti: ti, kind: kind, g: W.hash(n, 8.8) < .5 ? -1 : 1, n: n, wall: W.hash(n, 9) }); s += lw; } }
    for (i = 0; i < LOTS.length; i++) { var a = LOTS[i], b = LOTS[i + 1]; lotGeo(a); a.endWall = !(b && b.side === a.side && Math.abs(b.s - b.lw / 2 - a.s - a.lw / 2) < .5 && b.kind === 'house'); }
  }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function pick(r, a) { return a[Math.floor(r() * a.length) % a.length]; }
  // ── 전봇대 ──
  // 전봇대(DIM.pole): 지상 11m 콘크리트주, 고압 가로대 10.4(3선) · 저압 8.6 · 통신선 다발 6.0, 3대마다 변압기, 일부 가로등. 간격 PG=35m. 도로 왼쪽 가장자리에서 2.7m
  var POFF = [0, 5, -5, 9, -9, 13]; // v1.6: ±9·13m 자리도 찾아 빠진 경간을 줄인다
  function getPole(k) { var st = poleSt[k]; if (st) return st; st = poleSt[k] = { ok: false, k: k }; var br = W.bridge, c, s, P, sy;
    for (c = 0; c < POFF.length; c++) { s = k * PG + POFF[c]; if (s > T.length - PG * .6) return st; if (br && s > br.s0 - 14 && s < br.s1 + 14) continue; T.sample(s, S); sy = S.y; P = W.P(s, S.width / 2 + (S.zone === 'village' ? 1.95 : 2.7));
      if ((P.zone === 'village' && inDrive(s, 1)) || Math.abs(P.y - sy) > 1.0 || rail(P.x, P.z, .4) || !W.take(P.x, P.z, .5, .35)) continue; st.ok = true; st.s = s; st.x = P.x; st.y = Math.min(P.y, sy); st.z = P.z; st.nx = P.nx; st.nz = P.nz; st.tx = P.tx; st.tz = P.tz; st.zone = P.zone; return st; } return st; }
  function pole(ctx, st) { var B = ctx.c, D = DM.pole, x = st.x, y = st.y, z = st.z, nx = st.nx, nz = st.nz, tx = st.tx, tz = st.tz, ry = Math.atan2(tx, tz), low = Q.density < .5, k = st.k, vil = st.zone === 'village', i, steel = 0x8f9496;
    B.cyl(D.rTop, D.rBase, D.h + .5, 6, PAL.pole, x, y + D.h / 2 - .25, z); W.blob(x + .3, z - .3, .42, .42, 0, .07);
    B.box(1.8, .09, .09, steel, x, y + D.armHV, z, ry); for (i = -1; i <= 1; i++) B.box(.1, .2, .1, 0xe6e4dc, x + nx * i * .75, y + D.armHV + .14, z + nz * i * .75);            // 고압 가로대 + 애자 3
    B.box(.55, .07, .07, steel, x - nx * .22, y + D.armLV, z - nz * .22, ry); if (!low) B.box(.07, .5, .07, 0xe6e4dc, x - nx * .45, y + D.armLV - .15, z - nz * .45);                  // 저압 랙(도로 쪽)
    B.box(.16, .26, .3, 0x2a2c2e, x + nx * .2, y + D.cable, z + nz * .2, ry);                                                                                                       // 통신선 금구
    if (k % 3 === 0) { B.cyl(D.trafoD / 2, D.trafoD / 2, D.trafoH, 7, 0x9a9e9d, x + tx * .46, y + D.trafoY, z + tz * .46); B.box(.1, .08, 1.1, steel, x + tx * .3, y + D.trafoY - .45, z + tz * .3, ry);   // 변압기 + 받침 + 컷아웃
      if (!low) { B.box(1.3, .07, .07, steel, x, y + 9.45, z, ry); for (i = -1; i <= 1; i += 2) B.box(.09, .3, .09, 0xe6e4dc, x + nx * i * .5, y + 9.25, z + nz * i * .5); B.cyl(.07, .07, .16, 5, 0xe6e4dc, x + tx * .46, y + D.trafoY + .48, z + tz * .46); } }
    if (vil ? k % 2 === 0 : k % 4 === 1) { var ryn = Math.atan2(nx, nz); B.box(.06, .06, 1.7, steel, x - nx * .85, y + D.lampY, z - nz * .85, ryn); B.box(.24, .1, .6, 0xd8dadb, x - nx * 1.75, y + D.lampY - .02, z - nz * 1.75, ryn); (low ? B : ctx.g).box(.16, .03, .46, 0xfff6d8, x - nx * 1.75, y + D.lampY - .085, z - nz * 1.75, ryn); } // 가로등(팔 5.5m)
    if (!low && vil) { B.cyl(.19, .19, .3, 6, 0xe9b824, x, y + .75, z); B.cyl(.19, .19, .3, 6, 0x24262a, x, y + 1.05, z); B.cyl(.19, .19, .3, 6, 0xe9b824, x, y + 1.35, z); }                 // 밑동 노랑/검정 띠 3칸
    if (vil && ctx.t && !low) { var fy = Math.atan2(-tx, -tz), nm = k % 2 ? 'p_ad1' : 'p_ad2', bx = x + nx * .34, bz = z + nz * .34; if (k % 3 !== 1) { B.box(.34, 1.26, .03, 0xf0f0ea, bx, y + 2.2, bz, fy); B.box(.06, .05, .3, steel, x + nx * .16, y + 2.7, z + nz * .16, Math.atan2(nx, nz)); B.box(.06, .05, .3, steel, x + nx * .16, y + 1.7, z + nz * .16, Math.atan2(nx, nz));
        ctx.t.quad(nm, .3, 1.2, bx - tx * .022, y + 2.2, bz - tz * .022, fy); ctx.t.quad(nm, .3, 1.2, bx + tx * .022, y + 2.2, bz + tz * .022, fy + Math.PI); }                         // 돌출 광고판 0.3×1.2 (눈높이 1.6~2.8)
      ctx.t.quad('p_addr', .15, .6, x - nx * .185 - tx * .0, y + 1.95, z - nz * .185, Math.atan2(-nx, -nz)); }                                                                       // 주소판(도로 쪽)
    var prev = poleSt[k - 1], guy = (prev && !prev.ok) || k % 6 === 2; if (guy && !low) { var gx = x - tx * 4.2, gz = z - tz * 4.2, gy = W.gy(gx, gz), mx = lerp(gx, x, .22), mz = lerp(gz, z, .22), my = lerp(gy, y + 8.4, .22); if (W.far(gx, gz, .2) && !W.occupied(gx, gz, .3)) { W.wire(ctx.p, steel, mx, my, mz, x, y + 8.4, z, .035); W.wire(ctx.p, 0xe9b824, gx, gy, gz, mx, my, mz, .065); } } // 지지선(支線) + 노란 보호관
  }
  function span(B, a, b, off, h, sag, th, col, seg) { var ax = a.x + a.nx * off, az = a.z + a.nz * off, ay = a.y + h, bx = b.x + b.nx * off, bz = b.z + b.nz * off, by = b.y + h, px = ax, py = ay, pz = az, j;
    for (j = 1; j <= seg; j++) { var t = j / seg, qx = lerp(ax, bx, t), qz = lerp(az, bz, t), qy = lerp(ay, by, t) - sag * 4 * t * (1 - t); W.wire(B, col, px, py, pz, qx, qy, qz, th); px = qx; py = qy; pz = qz; } }
  function poles(ctx) { var k, k0 = Math.ceil((ctx.s0 - 9) / PG), D = DM.pole, low = Q.density < .5, hi = Q.density > .9, seg = low ? 2 : hi ? 5 : 4, i;
    for (k = k0; k * PG - 9 < ctx.s1; k++) { var a = getPole(k); if (!a.ok || a.s < ctx.s0 || a.s >= ctx.s1) continue; pole(ctx, a); var b = getPole(k + 1), d; if (!b.ok) b = getPole(k + 2); if (!b.ok) continue; d = Math.hypot(b.x - a.x, b.z - a.z); if (d > 50 || !W.far((a.x + b.x) / 2, (a.z + b.z) / 2, 0, -1.2)) continue; // v1.6: 50m 넘는 경간·도로 위를 가로지르는 경간은 전선 생략
      var f = (d / PG) * (d / PG), wc = 0x4a4e52; // 처짐은 경간의 제곱에 비례(35m 에 0.6~0.9m)
      for (i = -1; i <= 1; i += low ? 2 : 1) span(ctx.n, a, b, i * .75, D.armHV + .26, .6 * f, .045, wc, seg);
      if (!low) { span(ctx.n, a, b, -.45, D.armLV + .05, .7 * f, .05, wc, seg); if (hi) span(ctx.n, a, b, -.45, D.armLV - .32, .72 * f, .05, wc, seg); }
      span(ctx.n, a, b, .22, D.cable, .85 * f, .045, 0x25282b, seg); if (hi) span(ctx.n, a, b, .22, D.cable - .32, .9 * f, .035, 0x25282b, seg); // 통신선 다발(굵은 검은 선)
      if (!low && k % 2) { var cx = lerp(a.x, b.x, .06) + a.nx * .22, cz = lerp(a.z, b.z, .06) + a.nz * .22; ctx.n.box(.2, .2, .7, 0x1e2022, cx, lerp(a.y, b.y, .06) + D.cable - .85 * f * .23 - .12, cz, Math.atan2(b.x - a.x, b.z - a.z)); } } } // 통신 접속함(검은 상자)
  WP.pole = { get: getPole, draw: pole, gap: PG };
  // 길가 풀숲 띠(plant.js 카드): 노면 옆은 낮고 멀어질수록 키가 큰 풀, 마을은 담 밑 잡초, 숲은 고사리·조릿대
  function tufts(ctx) { var r = JRD.rng(9100 + ctx.ci * 17), s, side, low = Q.density < .5, hi = Q.density > .9, st = low ? 2.4 : hi ? .62 : .85, PA = JRD.PLANT.add, k, P, w, zn, x, z, i, nv = low ? 1 : hi ? 9 : 6;
    function ok(P, pad) { return Math.abs(T.locate(P.x, P.z, P.s0).lat) > P0w(P.s0) + pad && !rail(P.x, P.z, -2.4); }
    for (s = ctx.s0; s < ctx.s1; s += st) for (side = -1; side <= 1; side += 2) { var w2 = P0w(s); zn = S.zone; var vil = zn === 'village', fo = zn === 'forest'; if (vil && r() < .62) continue;
      var v = vil ? 1.42 + r() * .1 : .62 + r() * .5; P = W.P(s + r() * st, side * (w2 + v)); P.s0 = s; if (ok(P, .5)) { w = vil ? .3 + r() * .16 : .34 + r() * .2; PA(vil && r() < .4 ? 'weed' : 'lawn', P.x, P.y + (vil ? .06 : -.02), P.z, r() * 3, w, vil ? .13 + r() * .1 : .2 + r() * .14); }
      if (vil) continue;
      for (i = 0; i < nv; i++) { var vq = .35 + r() * 2.9; P = W.P(s + r() * st, side * (w2 + vq)); P.s0 = s; if (!ok(P, .3)) continue; w = .3 + r() * .24; PA(r() < .82 ? 'lawn' : 'weed', P.x, P.y - .02, P.z, r() * 3, w, (.12 + .07 * vq) * (.75 + r() * .5), 0, fo ? 0xd4d8c4 : 0); }   // 빈틈을 메우는 낮은 풀(노면에 가까울수록 짧다)
      for (k = 0; k < (low ? 1 : 3); k++) { P = W.P(s + r() * st, side * (w2 + 1.2 + r() * 1.7)); P.s0 = s; if (!ok(P, 1.05)) continue; var q = r(); w = .48 + r() * .36; PA(q < .5 ? 'grass' : q < .78 ? 'grassDry' : q < .9 ? 'weed' : 'flower', P.x, P.y - .03, P.z, r() * 3, w, .32 + r() * .28); }
      if (fo) for (k = 0; k < (low ? 2 : hi ? 14 : 9); k++) { P = W.P(s + r() * st, side * (w2 + 2.6 + r() * (.4 + r()) * 12)); x = P.x; z = P.z; if (!W.far(x, z, 0, .6) || rail(x, z, 0) || W.occupied(x, z, .1)) continue; var n = W.noise(x * .13, z * .13); q = r(); w = n > .55 ? 1.1 + r() * .7 : 1 + r() * .7; PA(n > .55 ? 'sasa' : q < .62 ? 'fern' : 'grass', x, P.y - .04, z, r() * 3, w, n > .55 ? .45 + r() * .4 : q < .62 ? .4 + r() * .35 : .3 + r() * .2, 0, n > .55 ? 0 : 0xd8dcc8); }
      else if (r() < (low ? .3 : .6)) { P = W.P(s + r(), side * (w2 + 2.9 + r() * 1.4)); if (W.far(P.x, P.z, 0, 0) && !rail(P.x, P.z, 0) && !W.occupied(P.x, P.z, .1)) PA(r() < .55 ? 'grass' : 'grassDry', P.x, P.y - .03, P.z, r() * 3, 1.1 + r() * .7, .42 + r() * .3); } } }
  function P0w(s) { T.sample(s, S); return S.width / 2; }
  // ── 도로변 울타리(블록담/생울타리) ──
  // 대지 좌표계: 도로 가장자리의 한 점 기준 (u: 길 따라, v: 길 밖으로). 도로 끝 4m 안에는 0.8m 넘는 것을 두지 않으므로 담은 v=4.5 부터.
  function frame(s, side) { var w2 = P0w(s), P = W.P(s, side * w2); return { x: P.x, z: P.z, y: P.y, tx: P.tx, tz: P.tz, ox: side * P.nx, oz: side * P.nz, side: side, s: s }; }
  // (u,v) 는 길을 따라 휘는 좌표다(굽은 길 안쪽에서 대지끼리 겹치지 않게). LX 가 x·z 를 함께 계산하고 LZ 는 바로 뒤에 불러 z 를 받는다.
  function LX(F, u, v) { T.sample(F.s + u, S); var l = F.side * (S.width / 2 + v); F._z = S.z + S.nz * l; return S.x + S.nx * l; } function LZ(F) { return F._z; }
  function put(B, F, tpl, u, v, rot, sc, dy) { var x = LX(F, u, v), z = LZ(F, u, v); ST(B, tpl, x, W.gy(x, z) + (dy || 0), z, rot, sc || 1); }
  // 원하는 바깥쪽(w)을 보도록 감기를 맞추는 사각형
  function Qn(B, c, a, b, d, e, wx, wy, wz) { var ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = d[0] - a[0], vy = d[1] - a[1], vz = d[2] - a[2];
    if ((uy * vz - uz * vy) * wx + (uz * vx - ux * vz) * wy + (ux * vy - uy * vx) * wz >= 0) W.quad(B, c, a[0], a[1], a[2], b[0], b[1], b[2], d[0], d[1], d[2], e[0], e[1], e[2]); else W.quad(B, c, a[0], a[1], a[2], e[0], e[1], e[2], d[0], d[1], d[2], b[0], b[1], b[2]); }
  var SF = JRD.SURF, GRAV = 0xa7a196, CONCR = 0xbab6ac, ASPH = 0x6c6d6d, EARTH = 0x7f6850, LAWN = 0x7a8f50;
  // 바닥 깔개. 땅 기울기를 따라 나눈다(v 5m, u 는 굽은 길에서만 4m). sf: 재질
  function pad(B, F, c, u0, v0, u1, v1, dy, sf) { var k, j, n = Math.max(1, Math.round(Math.abs(v1 - v0) / 5)), m = Math.max(1, Math.round((u1 - u0) / (Math.abs(T.curvature(F.s)) > .002 ? 4 : 9))), X = []; dy = dy || .05;
    if (sf === undefined) sf = SF.soil; for (k = 0; k <= n; k++) { X.push([]); for (j = 0; j <= m; j++) { var x = LX(F, lerp(u0, u1, j / m), lerp(v0, v1, k / n)), z = F._z; X[k].push([x, W.gy(x, z) + dy, z]); } }
    var b0 = B.sk; B.surf(sf); for (k = 0; k < n; k++) for (j = 0; j < m; j++) Qn(B, c, X[k][j], X[k][j + 1], X[k + 1][j + 1], X[k + 1][j], 0, 1, 0); B.surf(b0); }
  // 이어지는 담(앞·뒤·윗면 + 양 끝): 높이 h, 두께 t. o: {top 갓돌 색, step 토막 길이, jit 윗면 울퉁불퉁(산울타리), y0 바닥 띄움, bk 뒷면 생략}
  function vwall(B, F, u0, v0, u1, v1, h, t, c, sf, o) { o = o || {}; var len = Math.hypot(u1 - u0, v1 - v0), straight = u0 === u1 || Math.abs(T.curvature(F.s)) < .002, n = Math.max(1, Math.round(len / (o.step || (straight ? 7 : 3.5)))), i, P = [], b0 = B.sk, r = JRD.rng(Math.floor(F.s * 7 + u0 * 13 + v0));
    var ax = LX(F, u0, v0), az = F._z, bx = LX(F, u1, v1), bz = F._z, dx = bx - ax, dz = bz - az, l = Math.hypot(dx, dz) || 1, nx = -dz / l, nz = dx / l;
    for (i = 0; i <= n; i++) { var x = LX(F, lerp(u0, u1, i / n), lerp(v0, v1, i / n)), z = F._z, y = W.gy(x, z), j = o.jit ? (r() - .5) * o.jit : 0, tt = t * (o.jit ? .9 + r() * .3 : 1) / 2, tb = tt * (o.jit ? .82 : 1); P.push([[x + nx * tb, y - .25 + (o.y0 || 0), z + nz * tb], [x + nx * tt, y + h + j, z + nz * tt], [x - nx * tt, y + h + j, z - nz * tt], [x - nx * tb, y - .25 + (o.y0 || 0), z - nz * tb]]); }
    B.surf(sf || 0); for (i = 0; i < n; i++) { var a = P[i], b = P[i + 1]; Qn(B, c, a[0], b[0], b[1], a[1], nx, 0, nz); if (!o.bk) Qn(B, c, a[3], b[3], b[2], a[2], -nx, 0, -nz); if (!o.top) Qn(B, o.jit ? sh(c, 1.1) : c, a[1], b[1], b[2], a[2], 0, 1, 0); }
    Qn(B, c, P[0][0], P[0][1], P[0][2], P[0][3], -dx, 0, -dz); Qn(B, c, P[n][0], P[n][1], P[n][2], P[n][3], dx, 0, dz); B.surf(0);
    if (sf === SF.leaf && Q.density >= .5) for (i = 0; i < n; i++) { var g0 = P[i], g1 = P[i + 1], tall = h > .55, hd = (g0[1][1] + g1[1][1]) / 2; JRD.PLANT.fringe((g0[1][0] + g0[2][0]) / 2, g0[1][1] - (tall ? .16 : .2), (g0[1][2] + g0[2][2]) / 2, (g1[1][0] + g1[2][0]) / 2, g1[1][1] - (tall ? .16 : .2), (g1[1][2] + g1[2][2]) / 2, tall ? .36 : .34, t * 1.12, tall ? 'hedge' : 'weed', 0, tall ? .95 : .8); }
    if (o.top) { var e = o.ov || .04, ch = .06; for (i = 0; i < n; i++) { a = P[i]; b = P[i + 1]; var A = up(a[1], nx * e, 0, nz * e), A2 = up(a[1], nx * e, ch, nz * e), Bb = up(b[1], nx * e, 0, nz * e), B2 = up(b[1], nx * e, ch, nz * e), C = up(a[2], -nx * e, 0, -nz * e), C2 = up(a[2], -nx * e, ch, -nz * e), Dd = up(b[2], -nx * e, 0, -nz * e), D2 = up(b[2], -nx * e, ch, -nz * e);
      Qn(B, o.top, A, Bb, B2, A2, nx, 0, nz); Qn(B, o.top, A2, B2, D2, C2, 0, 1, 0); if (!o.bk) Qn(B, o.top, C, Dd, D2, C2, -nx, 0, -nz); } } B.surf(b0); return P; }
  function up(p, x, y, z) { return [p[0] + x, p[1] + y, p[2] + z]; }
  // 높은 담(도로 끝 4m 밖): 0 블록담 1.6(투각 블록 한 줄 + 갓돌) · 1 산울타리 1.6 · 2 판자담(焼杉 + 기와 갓) · 3 회벽 담(기와 갓)
  function wall(ctx, F, u0, v0, u1, v1, type) { var B = ctx.p, len = Math.hypot(u1 - u0, v1 - v0), low = Q.density < .5, i, x, z; if (len < .3) return;
    if (W.shOn) { x = LX(F, (u0 + u1) / 2, (v0 + v1) / 2); z = F._z; var xa = LX(F, u0, v0), za = F._z, xb = LX(F, u1, v1), zb = F._z; W.shRect(x + .25, z - .25, type === 1 ? 1.3 : .7, Math.hypot(xb - xa, zb - za), Math.atan2(xb - xa, zb - za), .08); }
    if (type === 1) { vwall(B, F, u0, v0, u1, v1, 1.6, .75, 0x54743f, SF.leaf, { jit: .16, step: 2.2 }); return; }
    if (type === 2) { vwall(B, F, u0, v0, u1, v1, 1.62, .1, 0x54463b, SF.board, { top: 0x5d6266, ov: .16 }); return; }
    if (type === 3) { vwall(B, F, u0, v0, u1, v1, .5, .3, 0x8f8b82, SF.block, { step: 7 }); vwall(B, F, u0, v0, u1, v1, 1.6, .2, 0xe6e2d6, SF.mortar, { top: 0x666b70, ov: .2 }); return; }
    vwall(B, F, u0, v0, u1, v1, 1.55, .14, 0xc0bdb4, SF.block, { top: 0xa9a69d, ov: .03 });
    if (!low && u1 !== u0) { var sgn = -1; for (i = u0 + .9; i < u1 - .5; i += 1.6) { x = LX(F, i, v0 - .085); z = F._z; var y = W.gy(x, z) + 1.2, tx = F.tx * .19, tz = F.tz * .19; Qn(ctx.n, 0x5f5e58, [x - tx, y - .085, z - tz], [x + tx, y - .085, z + tz], [x + tx, y + .085, z + tz], [x - tx, y + .085, z - tz], sgn * F.ox, 0, sgn * F.oz); x -= F.ox * .01; z -= F.oz * .01; Qn(ctx.n, 0xc9c6bd, [x - tx * .15, y - .085, z - tz * .15], [x + tx * .15, y - .085, z + tz * .15], [x + tx * .15, y + .085, z + tz * .15], [x - tx * .15, y + .085, z - tz * .15], sgn * F.ox, 0, sgn * F.oz); } } } // 透かしブロック
  function gatePost(ctx, F, u, v, k) { var x = LX(F, u, v), z = LZ(F, u, v), y = W.gy(x, z), ry = Math.atan2(F.tx, F.tz), p = ctx.p; p.surf(k ? SF.mortar : SF.concrete); p.box(k ? .2 : .34, 2.0, k ? 1.1 : .34, k ? 0xe2ddd0 : 0xa9a69c, x, y + .6, z, ry); p.surf(0);
    if (!k) p.box(.44, .08, .44, 0x8f8d86, x, y + 1.63, z, ry); else { p.box(.24, .16, .36, 0x35383a, x, y + 1.2, z, ry); p.box(.22, .14, .4, 0xd9d9d3, x, y + .8, z, ry); } }
  // 길가 띠: 도로 끝 → 측구 덮개(U자구 뚜껑) → 좁은 포장. u0~u1
  function gutter(ctx, F, u0, u1, c2, sf2, v2) { pad(ctx.p, F, CONCR, u0, .34, u1, .86, .15, SF.mortar); pad(ctx.p, F, c2 || 0x8c8a84, u0, .86, u1, v2 || 1.5, .11, sf2 === undefined ? SF.asphalt : sf2); if (Q.density < .5) return;
    for (var u = Math.ceil((F.s + u0) / 2) * 2 - F.s; u < u1; u += 2) { var k = Math.round((F.s + u) / 2) % 5 === 0; pad(ctx.n, F, k ? 0x4d5052 : 0x8b877e, u, .36, u + (k ? .5 : .035), .84, .165, 0); } } // 뚜껑 이음 · 10m 마다 철 그레이팅
  // 도로 끝 4m 안 화단(0.8m 이하). kind 0 콘크리트 옹벽+철쭉 · 1 돌축대+잔디·철쭉 · 2 낮은 산울타리+자갈 · 3 낮은 블록담+자갈
  var BEDS = [];
  function inDrive(s, side) { for (var i = 0; i < LOTS.length; i++) { var L = LOTS[i]; if (L.side === side && L.kind === 'house' && s > L.s + L.lo - .5 && s < L.s + L.hi + .5) return true; } return false; }
  function bedAt(s, side) { for (var i = 0; i < BEDS.length; i++) { var b = BEDS[i]; if (b[0] === side && s > b[1] && s < b[2]) return b[3]; } return 0; }
  function bed(ctx, F, u0, u1, v1, kind, r) { if (u1 - u0 < .6) return; var p = ctx.p, low = Q.density < .5, h = [.45, .55, 0, 0, .3][kind], u, i, n = 0, half = .5;
    if (kind === 4) { vwall(p, F, u0, 1.6, u1, 1.6, .38, .14, 0xd9d4c8, SF.tileBig, { bk: 1 }); pad(p, F, LAWN, u0, 1.62, u1, v1, .3, SF.grass); vwall(p, F, u0, v1, u1, v1, .3, .12, 0xb9b6ad, SF.mortar, {}); if (!low) for (u = u0 + 1.2; u < u1 - 1; u += 2.6) bush(ctx, F, u, 4.4, .3, .4, .3, r); return; }
    if (kind < 2) { vwall(p, F, u0, 1.6, u1, 1.6, h, .22, kind ? 0x9c968a : 0xb7b3a9, kind ? SF.block : SF.concrete, { bk: 1, top: kind ? 0 : 0xc4c1b8, ov: .02 });
      for (i = 0; i < 2; i++) { var ue = i ? u1 : u0; vwall(p, F, ue, 1.6, ue, v1, h, .16, 0xaaa69c, SF.concrete, {}); } pad(p, F, kind ? LAWN : 0x8a7a5e, u0, 1.62, u1, v1, h - .05, kind ? SF.grass : SF.soil); }
    else if (kind === 2) { vwall(p, F, u0, 1.95, u1, 1.95, .7, .6, 0x5d7d42, SF.leaf, { jit: .08, step: 1.8 }); pad(p, F, GRAV, u0, 2.1, u1, v1, .08); return; }
    else { vwall(p, F, u0, 1.62, u1, 1.62, .6, .14, 0xc0bdb4, SF.block, { top: 0xa9a69d, ov: .03 }); pad(p, F, GRAV, u0, 1.62, u1, v1, .08); if (low) return; for (u = u0 + 1; u < u1 - .6; u += 2.2 + r() * 2) bush(ctx, F, u, 2.4, .08, .42, .5, r); return; }
    for (u = u0 + .8; u < u1 - .5; u += (low ? 3 : 1.25) + r() * .9) { bush(ctx, F, u, 2.25 + r() * .3, h - .05, .5 + r() * .15, h, r); if (!low && r() < .5) bush(ctx, F, u + .5, 3.5 + r() * .5, h - .05, .5, h, r); } }
  var AZ = [0x55753c, 0x4c6b38, 0x62803f];
  var HEMI = null;
  function bush(ctx, F, u, v, dy, rad, h, r) { var x = LX(F, u, v), z = F._z, y = W.gy(x, z) + dy, fl = r() < .3, low = Q.density < .5, c = fl ? 0xb0587c : pick(r, AZ), p = Q.density > .9 || low ? ctx.p : ctx.n, i0 = p.n.length, hh = Math.min(.5, .8 - dy); HEMI = HEMI || new THREE.SphereGeometry(1, 8, 3, 0, 6.2832, 0, 1.62).toNonIndexed(); p.surf(SF.leaf); /* 중화질은 가까울 때만 */
    p.add(HEMI, c, p.mat(rad * 1.06, hh * .92, rad * .96, x, y - .02, z, 0, r() * 6)); p.surf(0); tilt(p, i0, .45); JRD.PLANT.add(fl ? 'azaleaF' : 'azalea', x, y - .03, z, r() * 3, rad * 2.5, hh * 1.16, rad * 2.3); if (!low) JRD.PLANT.add(fl ? 'azaleaF' : 'azalea', x + F.ox * -.3 * rad, y - .03, z + F.oz * -.3 * rad, Math.atan2(-F.tz, F.tx), rad * 2.1, hh * .9, .5); } // 둥글게 깎은 철쭉: 속(반구) + 잎·꽃 가장자리 카드
  function tilt(B, i0, k) { var n = B.n, i, x, y, z, l; for (i = i0; i < n.length; i += 3) { x = n[i] * (1 - k); y = n[i + 1] * (1 - k) + k; z = n[i + 2] * (1 - k); l = Math.sqrt(x * x + y * y + z * z) || 1; n[i] = x / l; n[i + 1] = y / l; n[i + 2] = z / l; } }
  // 골목(마을길 폭 4.5m, 중앙선 없음) + 나오는 차를 위한 止まれ
  function lane(ctx, s, sd) { var F = frame(s, sd), hw = DM.lane.villageRoad / 2, p = ctx.p; pad(p, F, ASPH, -hw - 1.2, .34, hw + 1.2, 1.6, .13, SF.asphalt); pad(p, F, ASPH, -hw, 1.6, hw, 36, .1, SF.asphalt);
    if (Q.density >= .5) { pad(p, F, 0xe6e6e0, -hw + .5, 2.3, 0, 2.75, .12, 0); for (var k = -1; k <= 1; k += 2) { pad(p, F, CONCR, k > 0 ? hw : -hw - .45, 1.6, k > 0 ? hw + .45 : -hw, 36, .14, SF.mortar); } } // 정지선 0.45 + 측구 덮개
    var x = LX(F, -hw - .7, 2.6), z = LZ(F, -hw - .5, 2.6); ST(p, sg('stop'), x, W.gy(x, z), z, Math.atan2(F.ox, F.oz), 1); put(p, F, TP.jizo, hw + .95, 4.7, Math.atan2(-F.ox, -F.oz), 1.1, .1); }
  function village(ctx, a, b, zn) {
    var i; for (i = 0; i < LANES.length; i++) if (LANES[i].s >= a && LANES[i].s < b) lane(ctx, LANES[i].s, LANES[i].side);
    for (i = 0; i < LOTS.length; i++) if (LOTS[i].s >= a && LOTS[i].s < b) { lot(ctx, LOTS[i]); backRow(ctx, LOTS[i]); }
    if (SHOP && SHOP.s >= a && SHOP.s < b) { shopLot(ctx); backRow(ctx, { s: SHOP.s, side: SHOP.side, lw: SHOP.w, n: 97, kind: 'field' }); }
  }
  var V0 = 4.5, DEP = 13.5; // 담 위치(도로 끝에서), 대지 깊이
  function stampV(ctx, v, x, y, z, ry) { shd(v, x, z, ry, 1); if (v.p) { W.stamp(ctx.p, v, x, y, z, ry, 1); return; } var m = W.M(x, y, z, ry, 1); ctx.p.addBuilder(v[0], m); ctx.g.addBuilder(v[1], m); for (var q = 0; q < 2; q++) { if (v[q].tex) ctx.t.addBuilder(v[q].tex, m); if (v[q].texg) ctx.tg.addBuilder(v[q].texg, m); } if (v.tex) ctx.t.addBuilder(v.tex, m); if (v.texg) ctx.tg.addBuilder(v.texg, m); }
  // 대지마다 진입로 범위·화단 종류를 미리 정한다(전봇대·표지가 bedAt 으로 높이를 맞춘다)
  function lotGeo(L) { if (L.lo !== undefined) return L; var hw = L.lw / 2, st = L.st = WH.HTYPE[L.ti], w = st === 'new' ? 2.7 : 1.55; L.ug = L.g * (hw - w - .4); L.lo = L.ug - w; L.hi = L.ug + w; if (L.g > 0) L.hi = Math.min(L.hi, hw - .25); else L.lo = Math.max(L.lo, -hw + .25);
    L.bk = st === 'new' ? (L.wall < .5 ? 2 : 4) : st === 'farm' ? 1 : Math.floor(L.wall * 7.99) % 4; if (L.kind === 'house') { var h = [.45, .55, 0, 0, .3][L.bk]; BEDS.push([L.side, L.s - hw, L.s + L.lo, h], [L.side, L.s + L.hi, L.s + hw, h]); } return L; }
  function lot(ctx, L) { var F = frame(L.s, L.side), r = JRD.rng(900 + L.n * 7 + (L.side > 0 ? 1 : 0)), p = ctx.p, hw = L.lw / 2, low = Q.density < .5, g = L.g, i, x, z, face = Math.atan2(-F.ox, -F.oz), along = Math.atan2(F.tx, F.tz), nb = Q.density > .9 ? p : ctx.n;
    lotGeo(L); x = LX(F, 0, V0 + 6); z = LZ(F, 0, V0 + 6); if (!W.far(x, z, 9) || rail(x, z, 9)) return; // 코스의 다른 구간·철로와 겹치면 비운다
    if (L.kind === 'house') { var tpl = TP.houses[L.ti], f = foot(tpl), nw = L.st === 'new', wt = nw ? -1 : L.st === 'farm' ? 3 : [0, 1, 2, 0, 1][Math.floor(L.wall * 4.99)], uH = -g * (hw - f.w / 2 - 1.1), vH = V0 + 3.2 + f.d / 2, lo = L.lo, hi = L.hi;
      x = LX(F, uH, vH); z = LZ(F, uH, vH); gutter(ctx, F, -hw, hw); if (W.occupied(x, z, f.w * .42)) { pad(p, F, EARTH, -hw, 1.5, hw, V0 + 8, .08); return; } // 자리가 없으면 빈 밭
      T.sample(L.s + uH, S); face = Math.atan2(-L.side * S.nx, -L.side * S.nz); var hy = seat(x, z, f, face); if (hy === null) { pad(p, F, EARTH, -hw, 1.5, hw, V0 + 8, .08); return; } W.block(x, z, Math.max(f.w, f.d) * .5); ST(ctx.c, tpl, x, hy, z, face, 1);
      bed(ctx, F, -hw + .08, lo, V0 - (nw ? -1 : .05), L.bk, r); bed(ctx, F, hi, hw - .08, V0 - (nw ? -1 : .05), L.bk, r);
      if (wt >= 0) { if (lo + hw > .4) wall(ctx, F, -hw, V0, lo, V0, wt); if (hw - hi > .4) wall(ctx, F, hi, V0, hw, V0, wt); gatePost(ctx, F, lo, V0); gatePost(ctx, F, hi, V0);
        wall(ctx, F, -hw, V0 + .1, -hw, V0 + DEP, wt === 1 ? 1 : 0); if (L.endWall) wall(ctx, F, hw, V0 + .1, hw, V0 + DEP, wt === 1 ? 1 : 0); }
      else { gatePost(ctx, F, g > 0 ? lo - .5 : hi + .5, 4.4, 1); vwall(p, F, -hw, 1.7, -hw, V0 + DEP, .75, .12, 0xc0bdb4, SF.block, { top: 0xa9a69d, ov: .02 }); }
      pad(p, F, nw ? 0xb9b6ad : GRAV, -hw + .1, V0, hw - .1, vH - f.d / 2 + .6, .06, nw ? SF.mortar : SF.soil); // 앞마당 자갈 / 콘크리트
      pad(p, F, nw ? 0xbcb8ae : CONCR, lo, 1.45, hi, V0 + 5.2, .12, SF.mortar); if (nw && !low) pad(nb, F, LAWN, (lo + hi) / 2 - .12, 1.5, (lo + hi) / 2 + .12, V0 + 5, .14, SF.grass); // 진입로 + 주차 자리(신축은 잔디 줄)
      var uc = nw ? L.ug + g * 1.25 : L.ug; if (nw && L.wall < .7) put(ctx.c, F, TP.carport, uc, V0 + 3.0, face);
      if (r() < (low ? .5 : .8)) put(Q.density > .9 || low || L.n % 2 ? p : nb, F, !nw && r() < .35 ? TP.truck : pick(r, TP.cars), uc, V0 + 2.9, face + (r() < .3 ? Math.PI : 0) + (r() - .5) * .06);
      var yt = nw ? TP.yard[1] : pick(r, TP.yard); if (r() < .8) put(p, F, yt, -g * (hw - 2.0), V0 + 1.7 + r() * .4, r() * 6, nw ? .6 : .85 + r() * .2); // 마당 나무
      var np = low ? 1 : 1 + Math.floor(r() * 2.6); for (i = 0; i < np; i++) put(low ? p : nb, F, pick(r, TP.pots), uH + (r() - .5) * f.w * .7, V0 + 2.05, 0, .9 + r() * .4);
      if (!low && r() < .25) put(nb, F, TP.bike, uH + g * (f.w / 2 + .45), vH - 1.5 + r(), along + (r() - .5) * .3);
      if (!low && !nw && r() < .45) put(nb, F, TP.laundry, uH - g * (.5 + r()), V0 + 1.3, along);
    } else if (L.kind === 'field') { gutter(ctx, F, -hw, hw, EARTH, SF.soil, 1.8); vwall(p, F, -hw, 1.5, hw, 1.5, .28, .16, 0xb3afa5, SF.concrete, {}); pad(p, F, EARTH, -hw + .1, 1.5, hw - .1, V0 + 9.5, .1); var nr = Math.floor((L.lw - 1.6) / 1.25), VG = [0x5f8040, 0x728f4a, 0x88a05a, 0x4f7038], sk = L.n % nr; // 텃밭: 길 바로 옆부터 이랑
      for (i = 0; i < nr; i++) { if (low && i % 2) continue; var uu = -hw + 1.1 + i * 1.25, hr = i % 4 === 3 ? .22 : .38; if (i === sk || i === sk + 1) hr = .5; vwall(p, F, uu, 2.2, uu, V0 + 9, hr, .62, VG[(i + L.n) % 4], SF.leaf, { jit: .14, step: 2.4 }); if ((i === sk || i === sk + 1) && !low) for (var q = 0; q < 5; q++) { x = LX(F, uu, 4.6 + q * 2); z = F._z; ctx.n.box(.03, 1.7, .03, 0x8f9a7c, x, W.gy(x, z) + .85, z); } }
      if (L.lw > 9) put(ctx.c, F, TP.shed[L.n % 3], hw - 3.2, V0 + 12.5, face, .8); put(p, F, TP.tiller, hw - 1.2, V0 + 1, along + .4, 1, .1); put(p, F, TP.hose, -hw + .5, 4.4, face, 1, .1);
    } else { if (L === LOTS.filter(function (q) { return q.kind === 'park' && q.lw > 13 && q.side > 0; })[0]) put(ctx.c, F, TP.yagura, hw - 1.8, V0 + 6.6, face, 1, .1); gutter(ctx, F, -hw, hw); pad(p, F, L.n % 2 ? GRAV : ASPH, -hw, 1.5, hw, V0 + 8.5, .1, L.n % 2 ? SF.soil : SF.asphalt); vwall(p, F, -hw, V0 + 8.6, hw, V0 + 8.6, 1.2, .14, 0xc0bdb4, SF.block, { top: 0xa9a69d, ov: .02 }); var nc = Math.floor((L.lw - 2) / 2.7); // 월정액 주차장(月極)
      for (i = 0; i < nc; i++) { if (!low) pad(p, F, 0xdedcd4, -hw + .85 + i * 2.7, V0, -hw + .97 + i * 2.7, V0 + 5, .125, 0); if (r() < .5) continue; put(Q.density > .9 || low || i % 3 === 0 ? p : ctx.n, F, r() < .25 ? TP.truck : pick(r, TP.cars), -hw + 2.2 + i * 2.7, V0 + 2.9, face + (r() < .5 ? Math.PI : 0)); }
      x = LX(F, -hw + 1.3, V0 + .2); z = LZ(F, -hw + 1.3, V0 + .2); var y = W.gy(x, z); p.box(.06, 2.0, .06, 0x8d8a84, x - F.tx * .6, y + 1, z - F.tz * .6); p.box(.06, 2.0, .06, 0x8d8a84, x + F.tx * .6, y + 1, z + F.tz * .6); p.box(1.5, .42, .04, 0xf0f0ea, x, y + 1.75, z, face); ctx.t.quad('h_tsuki', 1.44, .36, x - F.ox * .03, y + 1.75, z - F.oz * .03, face); }
  }
  // 가게 대지: 앞마당(손님 주차) + 자판기 3대 + 우체통 + 깃발(のぼり) + 자전거
  function shopLot(ctx) { var F = frame(SHOP.s, SHOP.side), p = ctx.p, f = foot(TP.shop) || { w: 9.5, d: 6.5 }, hw = SHOP.w / 2, face = Math.atan2(-F.ox, -F.oz), along = Math.atan2(F.tx, F.tz), i, x, z, vS = V0 + 2.6 + f.d / 2, nb = ['n_open', 'n_sale', 'n_shinmai'];
    gutter(ctx, F, -hw, hw); pad(p, F, ASPH, -hw, 1.5, hw, vS - f.d / 2 + .2, .1, SF.asphalt); pad(p, F, GRAV, -hw, vS - f.d / 2, hw, vS + 5, .06); x = LX(F, 0, vS); z = LZ(F, 0, vS); W.block(x, z, 5.5); ST(ctx.c, TP.shop, x, Math.max(W.gy(x, z), F.y - .3), z, face, 1);
    for (i = 0; i < 3; i++) { x = LX(F, -hw + 1.6 + i * 1.12, V0 + .5); z = LZ(F, -hw + 1.6 + i * 1.12, V0 + .5); stampV(ctx, TP.vend[i], x, W.gy(x, z) + .1, z, face); }
    put(p, F, TP.post, -hw + 5.6, V0 + .4, face, 1, .1); for (i = 0; i < 2; i++) put(p, F, TP.bike, hw - 1.5 - i * .6, V0 + .8, along + i * .2, 1, .1);
    put(p, F, TP.board, hw - 1.8, V0 + .3, face, 1, .1);
    if (WI.nobori) for (i = 0; i < 3; i++) put(p, F, WI.nobori(nb[i]), 1.5 + i * 2.6, V0 - .25, face, 1, .1);
    if (WI.hinoyojin) put(p, F, WI.hinoyojin(), -f.w / 2 + .45, vS - f.d / 2 - .04, face, 1, .9); /* 火の用心: 가게 앞벽에 붙인다 */ if (WI.cone && Q.density >= .5) for (i = 0; i < 2; i++) put(p, F, WI.cone(), hw - 4 - i * 1.2, 2.2, 0, 1, .1);
    put(p, F, pick(ctx.r, TP.cars), hw - 4.5, V0 + .6, along, 1, .1); wall(ctx, F, -hw, V0, -hw, V0 + DEP, 0); wall(ctx, F, hw, V0, hw, V0 + DEP, 0);
    var sb = SHOP.s + 38, Bs = W.P(sb, -(P0w(sb) + 2.4)); if (W.take(Bs.x, Bs.z, .6, .5)) ST(p, TP.bus, Bs.x, Bs.y + bedAt(sb, -1), Bs.z, Math.atan2(Bs.nx, Bs.nz), 1); // 버스 정류장: 마을 42% + 38m 오른쪽(노면 バス 글자와 짝 — 이 식은 바꾸지 말 것)
  }
  // ── 표지·길가 소품 계획(코스 전체, 한 번만 계산) ──
  var SG = {}, SIGNS = null;
  function sg(kind, need) { var t = SG[kind] || (SG[kind] = sign(kind)); return need && !t.tex ? null : t; } // need: 새 종류(아틀라스 표지)가 아직 없으면 세우지 않는다
  function wi(name, arg) { var k = name + (arg || ''); if (!WI[name]) return null; return SG[k] || (SG[k] = WI[name](arg)); }
  function signPlan() { var A = [], s, o = {}, pl = null, f = T.features || {}, i, vz = W.zr('village'), fz = W.zr('forest'), L = T.length, last = -999, tab = T._tab;
    function add(s, k, side, opt) { var e = opt || {}; e.s = W.wrap(s); e.k = k; e.side = side || 1; A.push(e); }
    for (s = 0; s < L; s += 4) { T.sample(s, o); if (o.limit !== pl) { add(s + 9, 'limit' + o.limit); pl = o.limit; last = s; } else if (s - last > 420) { add(s, 'limit' + o.limit); last = s; } }
    var st = f.stopLines || [], cw = f.crosswalkS == null ? [] : [].concat(f.crosswalkS); for (i = 0; i < st.length; i++) add((typeof st[i] === 'number' ? st[i] : st[i].s) - 1.2, 'stop');
    for (i = 0; i < cw.length; i++) { add(cw[i] - 2.6, 'blue', 1, { lat: 2.3 }); add(cw[i] + 2.6, 'blue', -1, { back: true, lat: 2.3 }); if (i === 0) add(cw[i] - 38, 'school', 1, { need: true }); add(cw[i] - 7, 'tobidashi', -1, { wi: true, lat: 1.5 }); }
    var on = false, lw = -999; for (s = 0; s < L; s += 4) { var k = T.curvature(s), ak = Math.abs(k); T.sample(s, o); // 굽은 길: 경고 표지(40m 앞) · 시선유도표(바깥쪽 12m 간격) · 커브 미러
      if (ak > .0065 && !on) { on = true; if (s - lw > 130 && o.zone !== 'village') { add(s - 40, k > 0 ? 'warnL' : 'warnR', 1, { need: true }); lw = s; } } else if (ak < .003) on = false;
      if (ak > .006 && s % 12 === 0 && o.zone !== 'village') { var sd = k > 0 ? -1 : 1, gi = tab ? Math.round(s / tab.ds) : 0; if (!(tab && (sd > 0 ? tab.GL : tab.GR)[gi])) add(s, 'delineator', sd, { wi: true, lat: 1.0, low: true }); }
      if (s % 8 === 0 && ((o.zone === 'village' && ak > .004) || ak > .012)) { var okm = true; for (i = 0; i < mirrors.length; i++) if (Math.abs(mirrors[i] - s) < 110) okm = false; if (okm) { mirrors.push(s); add(s, 'mirror', k > 0 ? -1 : 1, { mir: true, lat: 2.0 }); } } }
    if (vz.s1 - vz.s0 > 40) { var VL = vz.s1 - vz.s0; add(vz.s0 - 24, 'slogan', 1, { wi: true, lat: 3.0 }); add(vz.s1 + 20, 'slogan', -1, { wi: true, lat: 3.0, back: true }); add(vz.s0 + VL * .3, 'hydrant', 1, { wi: true }); add(vz.s0 + VL * .8, 'hydrant', -1, { wi: true, back: true });
      for (i = 0; i < LANES.length; i++) { add(LANES[i].s - 4.2, 'tobidashi', LANES[i].side, { wi: true, lat: 1.4, back: LANES[i].side < 0 }); add(LANES[i].s, 'mirror', -LANES[i].side, { mir: true, lat: 1.8 }); } }
    if (fz.s1 - fz.s0 > 100) { var FL = fz.s1 - fz.s0, rr = [.18, .5, .78]; add(fz.s0 + 46, 'kuma', 1, { wi: true, lat: 2.6 }); add(fz.s0 + FL * .62, 'kuma', -1, { wi: true, lat: 2.6, back: true }); for (i = 0; i < 3; i++) add(fz.s0 + FL * rr[i] - 22, 'warnExcl', 1, { need: true, plate: 'h_rakuseki' }); }
    return A; }
  function signs(ctx) { if (!SIGNS) SIGNS = signPlan(); var i, low = Q.density < .5;
    for (i = 0; i < SIGNS.length; i++) { var e = SIGNS[i]; if (e.s < ctx.s0 || e.s >= ctx.s1 || (e.low && low)) continue; var tpl = e.mir ? TP.mirror : e.wi ? wi(e.k) : sg(e.k, e.need); if (!tpl) continue;
      var P = W.P(e.s, e.side * (P0w(e.s) + (e.lat || 1.8))), ry = e.mir ? Math.atan2(-e.side * P.nx, -e.side * P.nz) : e.back ? Math.atan2(P.tx, P.tz) : Math.atan2(-P.tx, -P.tz), x = P.x, z = P.z, y = P.y;
      if (rail(x, z, .3) || !W.take(x, z, .3, e.low ? 0 : .22)) { P = W.P(e.s + 2.4, e.side * (P0w(e.s) + (e.lat || 1.8) + .5)); x = P.x; z = P.z; y = P.y; if (rail(x, z, .3) || !W.take(x, z, .3, e.low ? 0 : .22)) continue; }
      if (P.zone === 'village') y += bedAt(e.s, e.side); ST(ctx.p, tpl, x, y, z, ry, 1); if (e.plate) { ctx.p.box(.66, .24, .03, 0xf2f2ec, x, y + 1.7, z, ry); ctx.t.quad(e.plate, .62, .2, x + Math.sin(ry) * .03, y + 1.7, z + Math.cos(ry) * .03, ry); } } }
  function paddyRoad(ctx) { var pz = W.zr('paddy'), s, n = 0, low = Q.density < .5; // 논 구간: 농로 입구(흙길) + 수로 수문
    for (s = pz.s0 + 70; s < pz.s1 - 30; s += 95, n++) { if (s < ctx.s0 || s >= ctx.s1) continue; 
      var P = W.P(s + 31, -(P0w(s + 31) + 2.1)); if (!low && W.far(P.x, P.z, .5, .2) && !rail(P.x, P.z, .8)) W.stamp(ctx.p, TP.sluice, P.x, P.y - .05, P.z, P.ry, .52); } }
  function forest(ctx, a, b, zn) {
    var r = ctx.r, p = ctx.p, s, side, row, i, len = zn.s1 - zn.s0, sT = zn.s0 + len * .35, sB = zn.s0 + len * .1;
    if (sT >= a && sT < b) { var w2 = P0w(sT), G = W.P(sT, w2 + 8.5), pf = [G.nx, G.nz], ry = Math.atan2(pf[0], pf[1]);
      for (i = -1; i <= 1; i += 2) { var lx = G.x + G.tx * i * 1.9, lz = G.z + G.tz * i * 1.9; W.take(lx, lz, .45, .45); } ST(p, TP.torii, G.x, W.gy(G.x, G.z), G.z, ry, 1);
      for (i = 0; i < 12; i++) { var d = 1.8 + i * .95, x = G.x + pf[0] * d, z = G.z + pf[1] * d, y = W.gy(x, z); p.surf(SF.concrete); p.box(3.2, .8, 1.0, 0xb0aea4, x, y - .1, z, ry); p.surf(0); if (i === 2 || i === 7) for (var sd = -1; sd <= 1; sd += 2) ST(p, TP.lantern, x + G.tx * sd * 2.5, W.gy(x + G.tx * sd * 2.5, z + G.tz * sd * 2.5), z + G.tz * sd * 2.5, ry, 1); }
      var sx = G.x + pf[0] * 15, sz = G.z + pf[1] * 15; ST(p, TP.shrine, sx, W.gy(sx, sz) - .2, sz, ry + Math.PI, 1); for (i = 0; i < 6; i++) W.block(G.x + pf[0] * (3 + i * 2.6), G.z + pf[1] * (3 + i * 2.6), 3.2);
      var J = W.P(sT + 7, -(w2 + 6.5)); if (W.take(J.x, J.z, .6, .6)) ST(p, TP.jizo, J.x, J.y, J.z, Math.atan2(-J.nx, -J.nz), 1); }
    var bz = null; if (sB < zn.s1) bz = { a: sB, b: sB + 46 }, nfar = Q.density < .5 ? 5 : 7, keepN = Q.density < .5 ? .7 : Math.min(1, Q.density * 1.2);
    for (side = -1; side <= 1; side += 2) { // 길가 6~8m는 성긴 줄, 9m 이후 빽빽한 스기, 30m 이후는 2단 저폴리
      for (s = a; s < b; s += 3.8 / Math.min(1.15, Q.density + .4)) for (row = 0; row < (Q.density > .9 ? 5 : 4); row++) { var w3 = P0w(s), lat = row === 0 ? w3 + 6.3 + r() * 1.6 : w3 + 9 + (row - 1) * (Q.density > .9 ? 4.4 : 5.6) + r() * 2.2, Pt /* v1.7: 중·저화질은 4줄을 더 넓게(먼 숲 삼각형 절약, 뒤는 2단 저폴리가 채움) */ = W.P(s + r() * 3, side * lat);
        if (r() > (row === 0 ? keepN * .35 : keepN)) continue; if (bz && side < 0 && s > bz.a && s < bz.b && lat < 30) continue; var tp = r() < .025 ? pick(r, TP.maple) : pick(r, row === 0 || (row === 1 && (Q.density > .9 || r() < .4)) ? TP.cedarN : TP.cedar), sc = .86 + r() * .24;
        if (!W.take(Pt.x, Pt.z, 1.3, .55)) continue; (row < 2 ? ST : W.stamp)(p, tp, Pt.x, Pt.y - .1, Pt.z, r() * 6.28, tp === TP.maple[0] || tp === TP.maple[1] ? .9 + r() * .5 : sc); }
      for (s = a; s < b; s += 9 / Math.min(1, Q.density + .3)) for (row = 0; row < nfar; row++) { var lat2 = 31 + row * 9.5 + r() * 5, Pf = W.P(s + r() * 6, side * lat2); if (r() < (Q.density > .9 ? .12 : .3) || !W.far(Pf.x, Pf.z, 2)) continue; W.stamp(p, pick(r, TP.cedarLow), Pf.x, Pf.y - .2, Pf.z, r() * 6, 1.15 + r() * .5, .85 + r() * .3, 1.15 + r() * .5); } }
    if (bz) for (s = Math.max(a, bz.a); s < Math.min(b, bz.b); s += 2.9) for (row = 0; row < 5; row++) { var lat3 = P0w(s) + 6.5 + row * 3.2 + r() * 1.5, Pg = W.P(s + r(), -lat3); if (r() > Q.density + .1 || !W.take(Pg.x, Pg.z, .9, .3)) continue; (row === 0 ? ST : W.stamp)(p, pick(r, row < 1 ? TP.bamboo : TP.bambooLo), /* v1.7: 앞 1줄만 온전한 대나무, 뒤쪽 4줄은 가벼운 대나무(84삼각), 6→5줄 — 숲 청크 1.7만→약 1만 */ Pg.x, Pg.y - .1, Pg.z, r() * 6, .9 + r() * .4); }
    for (s = Math.ceil(a / 2.2) * 2.2; s < b; s += 2.2) { var w3 = P0w(s), Pw = W.P(s, w3 + 4); T.sample(s, S); if (Pw.y - S.y < 1.6) continue; var rel = (s - zn.s0) / len, conc = (rel > .18 && rel < .18 + 55 / len) || (rel > .5 && rel < .5 + 55 / len) || (rel > .78 && rel < .78 + 55 / len);
      if (conc) { if (Math.round(s / 2.2) % 2) continue; var cp = W.P(s, w3 + 4.8); if (!W.take(cp.x, cp.z, 1.0, 1.0)) continue; var hh = 2.4, fp = W.P(s, w3 + 4.5), k2;
        p.surf(SF.concrete); p.box(.5, hh, 4.3, 0xb4b2aa, cp.x, cp.y + hh / 2 - .3, cp.z, cp.ry); for (k2 = 0; k2 < 3; k2++) p.box(.1, .16, 4.3, 0x8f8d86, fp.x, cp.y + .2 + k2 * .8, fp.z, cp.ry); for (k2 = -1; k2 <= 1; k2++) p.box(.1, hh, .16, 0x8f8d86, fp.x + fp.tx * k2 * 1.4, cp.y + hh / 2 - .3, fp.z + fp.tz * k2 * 1.4, cp.ry); p.surf(0); continue; }
      var h = 1.2 + r() * 1.0, st = W.P(s, w3 + 4.6 + r() * .3); if (!W.take(st.x, st.z, .85, 1.0)) continue;
      p.surf(SF.concrete); p.box(1.5, h, 2.0, W.jit(0x8d8a82, r, .12), st.x, st.y + h / 2 - .2, st.z, st.ry + r() * .3); var s2 = W.P(s, w3 + 6.0); p.box(1.8, h + 1.0, 2.1, W.jit(0x7f7c74, r, .12), s2.x, s2.y + (h + 1.0) / 2 - .3, s2.z, s2.ry + r() * .3); p.surf(0);
      if (r() < .18) { var fr = W.P(s + .5, w3 + 2.4); if (W.far(fr.x, fr.z, .45)) ST(p, pick(r, TP.rocks), fr.x, fr.y - .1, fr.z, r() * 6, .45 + r() * .25); } }
  }
  function river(ctx, a, b) {
    var rv = JRD.WSky.rv, p = ctx.p, r = JRD.rng(77), i, j, u, v, sd, Q_ = Q; if (!rv) return; var mid = (W.bridge.s0 + W.bridge.s1) / 2; if (!(mid >= ctx.s0 && mid < ctx.s1)) return; var half = rv.half, WS = JRD.WSky, bh = rv.bhalf || half, bk = (rv.reach > 100 ? 4 : 4);
    function X(u, v) { return [rv.x + rv.tx * u + rv.nx * v, rv.z + rv.tz * u + rv.nz * v]; }
    function mine(x, z, rad) { if (!W.far(x, z, rad)) return false; return true; }
    p.surf(SF.concrete); for (sd = -1; sd <= 1; sd += 2) { // 콘크리트 호안
      for (v = 7; v < 100; v += 6) for (var vs = -1; vs <= 1; vs += 2) { var vv = vs * v, pts = [], uu; var okk = true;
        for (uu = 0; uu <= 4; uu++) { var xz = X(sd * (half + uu * 3.2), vv), xz2 = X(sd * (half + uu * 3.2), vv + vs * 6); pts.push([xz[0], W.gy(xz[0], xz[1]) + .15, xz[1], xz2[0], W.gy(xz2[0], xz2[1]) + .15, xz2[1]]); }
        for (uu = 0; uu < 4; uu++) { var c = 0xb9b7ae; if (sd * vs > 0) W.quad(p, c, pts[uu][0], pts[uu][1], pts[uu][2], pts[uu + 1][0], pts[uu + 1][1], pts[uu + 1][2], pts[uu + 1][3], pts[uu + 1][4], pts[uu + 1][5], pts[uu][3], pts[uu][4], pts[uu][5]); else W.quad(p, c, pts[uu][3], pts[uu][4], pts[uu][5], pts[uu + 1][3], pts[uu + 1][4], pts[uu + 1][5], pts[uu + 1][0], pts[uu + 1][1], pts[uu + 1][2], pts[uu][0], pts[uu][1], pts[uu][2]); } } }
    p.surf(0); for (i = 0; i < 70; i++) { sd = r() < .5 ? -1 : 1; u = half + 1 + r() * 6; v = (r() < .5 ? -1 : 1) * (10 + r() * 66); var xz = X(sd * u, v); if (mine(xz[0], xz[1], .4)) W.stamp(p, TP.reed, xz[0], W.gy(xz[0], xz[1]) - .1, xz[1], r() * 6, .8 + r() * .6); }
    for (i = 0; i < 22; i++) { sd = r() < .5 ? -1 : 1; u = half + 1 + r() * 5; v = (r() < .5 ? -1 : 1) * (9 + r() * 50); var xr = X(sd * u, v); if (mine(xr[0], xr[1], .6)) ST(p, pick(r, TP.rocks), xr[0], W.gy(xr[0], xr[1]) - .15, xr[1], r() * 6, .7 + r() * 1.3); }
    for (i = 0; i < 16; i++) { sd = i % 2 ? -1 : 1; u = half + 15 + r() * 3; v = (i % 4 < 2 ? -1 : 1) * (12 + (i >> 2) * 14 + r() * 4); var xc = X(sd * u, v); if (W.take(xc[0], xc[1], 2.5, .5)) ST(p, pick(r, TP.cherry), xc[0], W.gy(xc[0], xc[1]) - .1, xc[1], r() * 6, .9 + r() * .25); }
    var xh = X(half + 17, 26); if (W.take(xh[0], xh[1], 3)) ST(p, TP.hut, xh[0], W.gy(xh[0], xh[1]), xh[1], Math.atan2(-rv.tx, -rv.tz), 1);
    var wy = JRD.W.waterY, xw = X(0, 78); p.box(2 * half + 8, .8, 1.2, 0xb5b3ac, xw[0], wy - .1, xw[1], Math.atan2(rv.nx, rv.nz) + 1.5708); p.box(2 * half + 8, .12, 3.2, 0xe8f2f4, xw[0] + rv.nx * 2, wy + .03, xw[1] + rv.nz * 2, Math.atan2(rv.nx, rv.nz) + 1.5708);
    // 다리 아래: 상판 보, 교대, 교각
    var dk = rv.y, dep = rv.dep, w = rv.w + .8, ry = Math.atan2(rv.tx, rv.tz), bed = dk - dep - .5;
    p.surf(SF.concrete); p.box(w, .7, 2 * bh + .4, 0x9a9890, rv.x, dk - .95, rv.z, ry);
    for (sd = -1; sd <= 1; sd += 2) { var xp = X(sd * half * .45, 0); p.box(w * .7, dep - .5, 1.4, 0xa8a69e, xp[0], bed + (dep - .5) / 2, xp[1], ry); } p.surf(0);
  }
  function dry(x, z, rad) { if (W.waterY == null) return true; for (var k = 0; k < 9; k++) { var a = k * .785, d = k < 8 ? rad : 0; if (W.gy(x + Math.cos(a) * d, z + Math.sin(a) * d) < W.waterY + .6) return false; } return true; } // 강물 위에 집·나무를 놓지 않는다
  function wetAt(x, z) { var l = T.locate(x, z); return inPaddy(l.s, l.lat); }   // 논 한가운데에는 나무·집을 두지 않는다
  function scatter(ctx, a, b) { var r = ctx.r, p = ctx.p, s, side, kd = Math.min(1, .5 + Q.density * .6);
    for (s = a; s < b; s += 13) for (side = -1; side <= 1; side += 2) { if (r() > kd) continue; var w2 = P0w(s), t = r();
      if (t < .12) { var tpl = pick(r, TP.houses), f = foot(tpl), F = frame(s, side), vh = 9.5 + r() * 4 + f.d / 2, x = LX(F, 0, vh), z = LZ(F), face = Math.atan2(-F.ox, -F.oz); // 외딴집: 진입로 + 차 + 생울타리 + 마당 나무
        var hy = null, ul = -f.w / 2 - 2.6, dl = f.w / 2 + .6, dr = f.w / 2 + 3.6, ur = f.w / 2 + 4.4, vf = 5, vb = vh + f.d / 2 + 2.2, lowQ = Q.density < .5, alg = Math.atan2(F.tx, F.tz), wt = r() < .6 ? 1 : 0, q;
        if (clear(F, ul, vf, ur, vb) && !wetAt(LX(F, 0, vf), LZ(F)) && !wetAt(LX(F, ul, vh), LZ(F)) && !wetAt(LX(F, ur, vh), LZ(F)) && dry(x, z, Math.max(f.w, f.d) * .5 + 6) && !rail(x, z, Math.max(f.w, f.d) * .5 + 5) && W.take(x, z, Math.max(f.w, f.d) * .6) && (hy = seat(x, z, f, face)) !== null) { ST(ctx.c, tpl, x, hy, z, face, 1); // v1.6 외딴집 대지: 담(앞은 진입로만 비움)·양옆·뒤 + 문기둥 + 진입로·앞마당 + 차 + 마당 나무 + 빨래·가스통·화분·창고
          for (q = 0; q < 3; q++) W.block(LX(F, [ul + 1.5, dr - 1.5, (ul + ur) / 2][q], [vf + 2, vf + 2, vb - 1][q]), LZ(F), 2.6);
          pad(p, F, 0xb3b1a9, dl, .9, dr, vh, .06); pad(p, F, 0xa49f92, ul + .3, vf + .3, dl - .05, vh - f.d / 2 - .1, .05);
          wall(ctx, F, ul, vf, dl - .25, vf, wt); wall(ctx, F, dr + .25, vf, ur, vf, wt); gatePost(ctx, F, dl - .25, vf); gatePost(ctx, F, dr + .25, vf);
          wall(ctx, F, ul, vf + .1, ul, vb, wt); wall(ctx, F, ur, vf + .1, ur, vb, wt); wall(ctx, F, ul + .1, vb, ur - .1, vb, wt);
          put(p, F, r() < .4 ? TP.truck : pick(r, TP.cars), f.w / 2 + 2.1, vh - 2.5, face); put(p, F, pick(r, TP.yard), ul + 1.7, vf + 2.1, r() * 6, .9);
          if (!lowQ) { put(p, F, TP.laundry, -f.w / 4, vf + 1.7, alg); put(ctx.c, F, TP.shed[Math.floor(r() * 3)], f.w / 2 + 2.4, vh + f.d / 2 - 1.6, face, .7);
            if (WI.gasCyl) { var gc = TP.gas || (TP.gas = WI.gasCyl()); for (q = 0; q < 2; q++) put(p, F, gc, -f.w / 2 - .32, vh + .6 + q * .45, face); }
            for (q = 0; q < 2; q++) put(p, F, pick(r, TP.pots), -f.w / 2 + 1.2 + q * 1.1, vh - f.d / 2 - .5, 0, 1); } } }
      else if (t < .78) { var P2 = W.P(s + r() * 8, side * (w2 + 7 + r() * 22)), tp = pick(r, t < .62 ? TP.round : TP.yard); if (!wetAt(P2.x, P2.z) && dry(P2.x, P2.z, 2.5) && !rail(P2.x, P2.z, 2.5) && W.take(P2.x, P2.z, 1.6, .5)) ST(p, tp, P2.x, P2.y - .1, P2.z, r() * 6, .75 + r() * .45); }
      else if (t < .86) { var k, P3 = W.P(s + r() * 8, side * (w2 + 16 + r() * 18)), cx = P3.x, cz = P3.z; for (k = 0; k < 4; k++) { var ax = cx + (r() - .5) * 9, az = cz + (r() - .5) * 9; if (!wetAt(ax, az) && dry(ax, az, 2) && !rail(ax, az, 2) && W.take(ax, az, 1.3, .5)) ST(p, pick(r, TP.cedarS), ax, W.gy(ax, az) - .1, az, r() * 6, .8 + r() * .25); } } } } // 삼나무는 외따로 두지 않고 서너 그루씩 모아 심는다

  // ── 논 구역 소품(농가·창고·신사 숲·감나무·버스 쉼터·무인판매대·경트럭) ──
  var EV = null;
  function events() { var pz = W.zr('paddy'), L = pz.s1 - pz.s0, ev = [], i, j, fr = [.14, .37, .6, .84];
    for (i = 0; i < 4; i++) { var s = Math.round((pz.s0 + L * fr[i]) / 104) * 104 + 1.4, side = i % 2 ? -1 : 1, w2 = P0w(s), P = W.P(s, side * (w2 + 34 + W.hash(i, 3) * 12)); if (!W.far(P.x, P.z, 24) || rail(P.x, P.z, 24)) continue; W.block(P.x, P.z, 19); ev.push({ t: 'farm', v: 34 + W.hash(i, 3) * 12, s: s, side: side, x: P.x, z: P.z, y: P.y, nx: P.nx, nz: P.nz, tx: P.tx, tz: P.tz, w2: w2, i: i }); }
    var gs = pz.s0 + L * .5, G = W.P(gs, -(P0w(gs) + 52)); if (W.far(G.x, G.z, 16) && !rail(G.x, G.z, 16)) { W.block(G.x, G.z, 16); ev.push({ t: 'grove', s: gs, x: G.x, z: G.z, y: G.y, nx: G.nx, nz: G.nz, tx: G.tx, tz: G.tz }); }
    var vf = [.25, .72]; for (i = 0; i < 2; i++) { var sv = pz.s0 + L * vf[i], sdv = i ? -1 : 1, Pv = W.P(sv, sdv * (P0w(sv) + 30)); if (L > 200 && W.far(Pv.x, Pv.z, 20) && !rail(Pv.x, Pv.z, 20) && !W.occupied(Pv.x, Pv.z, 20)) { W.block(Pv.x, Pv.z, 19); ev.push({ t: 'vinyl', s: sv, side: sdv, x: Pv.x, z: Pv.z, nx: Pv.nx, nz: Pv.nz, tx: Pv.tx, tz: Pv.tz }); } } // 비닐하우스 단지
    ev.push({ t: 'shelter', s: pz.s0 + L * .3 }, { t: 'stand', s: pz.s0 + L * .55 });
    for (s = pz.s0 + 60; s < pz.s1 - 30; s += 140) ev.push({ t: 'marker', s: s + (W.hash(s, 2) - .5) * 40, side: Math.round(s / 140) % 2 ? 1 : -1 }); return ev; }
  // 들판 끝 산자락 마을(집 4~5채 + 뒤쪽 屋敷林). 논 칸(최대 lat 약 113)보다 바깥
  function hamlets(ctx) { var z = W.zr('paddy'), s, i, low = Q.density < .5, KD = [3, 9, 0, 2, 8, 7]; if (!z || W.city) return;
    for (s = z.s0 + 45; s < z.s1 - 20; s += 118) { if (s < ctx.s0 || s >= ctx.s1) continue; var n = Math.round(s / 118), sd = n % 2 ? 1 : -1, r = JRD.rng(n * 71 + 9), F = frame(s, sd), fc = Math.atan2(-F.ox, -F.oz), nh = low ? 3 : 5;
      for (i = 0; i < nh; i++) { var t = TP.houses[KD[(i + n) % 6]], f = foot(t), u = (i - (nh - 1) / 2) * 17 + (r() - .5) * 5, v = 122 + (i % 2) * 13 + r() * 4, x = LX(F, u, v), zz = LZ(F), rad = Math.max(f.w, f.d) * .6; if (!W.far(x, zz, rad, 20) || rail(x, zz, rad) || !dry(x, zz, rad)) continue; var y = seat(x, zz, f, fc); if (y !== null && W.take(x, zz, rad)) W.stamp(ctx.c, t, x, y, zz, fc + (r() - .5) * .3, 1); }
      for (i = 0; i < (low ? 7 : 16); i++) { var x2 = LX(F, (i / (low ? 6 : 15) - .5) * 96 + r() * 4, 146 + r() * 12), z2 = LZ(F); if (W.far(x2, z2, 3, 20) && !rail(x2, z2, 3) && dry(x2, z2, 2) && W.take(x2, z2, 2)) W.stamp(ctx.p, i % 4 === 2 ? pick(r, TP.round) : pick(r, TP.cedarS), x2, W.gy(x2, z2) - .2, z2, r() * 6, .7 + r() * .3); } } }
  function paddyExtras(ctx) { if (!TP.x) { TP.x = { persim: [JRD.TREE.tpl('persim'), JRD.TREE.tpl('persim', 1.08)], kura: kura(), shelter: shelter(), stand: stand(), truck: TP.truck, marker: marker() }; }
    var p = ctx.p, r = ctx.r, i, j, X = TP.x; hamlets(ctx);
    for (i = 0; i < EV.length; i++) { var e = EV[i]; if (e.s < ctx.s0 || e.s >= ctx.s1) continue; var w2 = P0w(e.s), P;
      if (e.t === 'farm') { var fx = -e.side * e.nx, fz = -e.side * e.nz, ry = Math.atan2(fx, fz), tt = [-15, -1, 14.5] /* 구라 4.2 · 안채(농가 13×8) · 별채 — 중심 간격 14m 이상 */, tp = [X.kura, TP.houses[3], TP.houses[[9, 2, 11, 7][e.i % 4]]];
          for (j = 0; j < 3; j++) { var hx = e.x + e.tx * tt[j], hz = e.z + e.tz * tt[j], hy = seat(hx, hz, foot(tp[j]) || { w: 5, d: 6 }, ry); if (hy !== null) ST(ctx.c, tp[j], hx, hy, hz, ry, 1); }
          for (j = 0; j < 7; j++) { var a = j / 7 * 3.4 - .13 + Math.atan2(e.side * e.nz, e.side * e.nx) - 1.57, tx = e.x + Math.cos(a) * (20.5 + r() * 2.5), tz = e.z + Math.sin(a) * (20.5 + r() * 2.5); if (!rail(tx, tz, 2)) ST(p, j % 3 ? X.persim[j % 2] : TP.round[0], tx, W.gy(tx, tz), tz, r() * 6, .8 + r() * .4); }
          var Fy = frame(e.s, e.side), al = Math.atan2(e.tx, e.tz); pad(p, Fy, GRAV, -18, e.v - 11, 17, e.v + 4, .09); pad(p, Fy, GRAV, -1.5, 19, 1.5, e.v - 11, .12); if (!rail(LX(Fy, 6, e.v - 8), LZ(Fy), 2)) put(p, Fy, X.truck, 6, e.v - 8, al, 1, .1); put(p, Fy, TP.tiller, -7, e.v - 7.5, al + .6, 1, .1); // 앞마당 + 경트럭·경운기(농로는 world_sky 가 그린다)
        } else if (e.t === 'grove') { var gx = -e.nx, gz = -e.nz; W.blob(e.x + .5, e.z - .5, 10.5, 10.5, 0, .07); /* 숲 전체에 그림자 하나(나무마다 달면 겹쳐 진해진다) */ for (j = 0; j < 16; j++) { var ga = j / 16 * 6.28 + r() * .4, gr = 3 + r() * 6.5, x = e.x + Math.cos(ga) * gr, z = e.z + Math.sin(ga) * gr; W.stamp(p, j % 3 ? pick(r, TP.cedarS) : pick(r, TP.round), x, W.gy(x, z), z, r() * 6, .75 + r() * .4); }
          var tx = e.x + e.nx * 2.2, tz = e.z + e.nz * 2.2; W.stamp(p, TP.torii, tx, W.gy(tx, tz), tz, Math.atan2(e.nx, e.nz), .55); W.stamp(p, TP.shrine, e.x - e.nx * 1.5, W.gy(e.x, e.z) - .1, e.z - e.nz * 1.5, Math.atan2(e.nx, e.nz), .55);
        } else if (e.t === 'shelter') { P = W.P(e.s, -(w2 + 6.8)); if (!rail(P.x, P.z, 1.7) && W.take(P.x, P.z, 1.7, 1.4)) { W.block(P.x, P.z, 4); ST(p, X.shelter, P.x, P.y, P.z, Math.atan2(P.nx, P.nz), 1); }
        } else if (e.t === 'stand') { P = W.P(e.s, w2 + 6.8); if (!rail(P.x, P.z, 1.3) && W.take(P.x, P.z, 1.3, 1.1)) { W.block(P.x, P.z, 4); ST(p, X.stand, P.x, P.y, P.z, Math.atan2(-P.nx, -P.nz), 1); }
        } else if (e.t === 'vinyl') { var gf = foot(TP.green) || { w: 6.4, d: 11 }, gp = gf.w + 1.4; for (j = -1; j <= 1; j++) { var vx = e.x + e.nx * j * gp, vz = e.z + e.nz * j * gp; ST(p, TP.green, vx, W.gy(vx, vz) + .05, vz, Math.atan2(e.tx, e.tz), 1); }
        } else if (e.t === 'marker') { P = W.P(e.s, e.side * (w2 + 2.7)); if (!rail(P.x, P.z, .45) && W.take(P.x, P.z, .45, .4)) ST(p, X.marker, P.x, P.y, P.z, P.ry, .75); } } }
  // ── v1.7 빈 땅 채우기: 마을 2열째(뒷길·뒷집·텃밭·창고·감나무) + 그 뒤 밭 띠 / 강 구간 논·밭 띠·농가(屋敷)·방풍림·비닐하우스 ──
  function rail(x, z, r) { return !!(JRD.WRail && JRD.WRail.hit && JRD.WRail.hit(x, z, r || 0)); } // 철로 회랑(작업자 F, 중심선 ±6m) 안이면 true → 건너뛴다
  var CROP = [0x7f9f4a, 0x86a24e, 0x748f46, 0x8a7558, 0xb59d5e, 0x5f7c3c, 0x8aa552]; // 벼·풀·흙·보리·채소
  function inPaddy(s, l) { var al = Math.abs(l), sd = l > 0 ? 1 : -1, d, k, C; for (d = -2; d <= 2; d += 4) { C = JRD.WPaddy.cells(Math.floor(W.wrap(s + d) / 26), sd); for (k = 0; k < C.length; k++) if (al > C[k].l0 - 1.5 && al < C[k].l1 + .5) return true; } return false; }
  // (u,v) 네 귀 + 가운데가 모두 비어 있는지: 코스 다른 구간·철로·강물·논 칸. 통과하면 W.gx/W.gz 에 가운데 좌표
  function clear(F, u0, v0, u1, v1, pd) { var P = [[u0, v0], [u1, v0], [u1, v1], [u0, v1], [(u0 + u1) / 2, (v0 + v1) / 2]], k, x, z; for (k = 0; k < 5; k++) { x = LX(F, P[k][0], P[k][1]); z = LZ(F); if (!W.far(x, z, 0, pd === undefined ? .6 : pd) || inPaddy(W.lastS, W.lat) || rail(x, z, 1) || !dry(x, z, .5)) return false; } W.gx = x; W.gz = z; return true; }
  function sbox(B, F, c, u0, v0, u1, v1, w, h) { var xa = LX(F, u0, v0), za = LZ(F), xb = LX(F, u1, v1), zb = LZ(F), y = Math.min(W.gy(xa, za), W.gy(xb, zb)); B.box(w, h, Math.hypot(xb - xa, zb - za), c, (xa + xb) / 2, y + h / 2 - .14, (za + zb) / 2, Math.atan2(xb - xa, zb - za)); } // 땅에 묻히게(뜨지 않게) 놓는 긴 상자
  // 밭·논 한 판: 땅을 따르는 깔개 + 앞(길 쪽)·한쪽 옆 두렁(높이 0.3, 저대비). near: 가까운 판은 이랑(ctx.n)
  function plot(ctx, F, u0, v0, u1, v1, seed, near) { if (!clear(F, u0, v0, u1, v1)) return false; var x = W.gx, z = W.gz, rr = Math.min(u1 - u0, v1 - v0) / 2; if (W.occupied(x, z, rr * .6)) return false;
    var hc = W.hash(seed, 1.3), c = CROP[Math.floor(hc * CROP.length) % CROP.length], lc = W.mixHex(0x748049, 0x857c5a, W.hash(seed, 2.2) * .8), um = (u0 + u1) / 2, lo = Q.density < .5; pad(ctx.p, F, c, u0, v0, u1, v1, .07); W.block(x, z, rr * .7);
    if (!lo && near !== -1) { sbox(ctx.p, F, lc, u0 - .2, v0 - .3, um, v0 - .3, .5, .34); sbox(ctx.p, F, lc, um, v0 - .3, u1 + .2, v0 - .3, .5, .34); sbox(ctx.p, F, lc, u1 + .3, v0, u1 + .3, v1, .5, .34); } // near -1: 두렁 없이(마을 뒤 밭 — 집에 가려 안 보임)
    if (near && !lo && (c === CROP[5] || c === CROP[3])) { var k, n = Math.floor((v1 - v0 - 1) / 1.6); for (k = 0; k < n; k++) sbox(ctx.n, F, c === CROP[5] ? 0x6d8a44 : 0x7b6a50, u0 + .8, v0 + 1.2 + k * 1.6, u1 - .8, v0 + 1.2 + k * 1.6, .45, .38); } // 이랑(채소·흙 판만, 1.6m 간격·저대비)
    return true; }
  // 마을 2열째: 대지 뒤 담 바깥에 뒷길(2.5m) → 뒷집 / 텃밭 / 감나무·창고 / 창고+경트럭, 그 뒤로 밭 띠
  var VB = V0 + DEP + 3.2;
  function backRow(ctx, L) { var F = frame(L.s, L.side), r = JRD.rng(4400 + L.n * 13 + (L.side > 0 ? 7 : 0)), p = ctx.p, hw = L.lw / 2, low = Q.density < .5, kc = T.curvature(L.s) * L.side, vl = kc > 0 ? Math.min(58, .6 / kc - 3) : 58, h = W.hash(L.n * 2.3, L.side * 5.7), x, z, i, face, along = Math.atan2(F.tx, F.tz), vEnd = VB + 9;
    if (vl < VB + 8) return; T.sample(L.s, S); face = Math.atan2(-L.side * S.nx, -L.side * S.nz);
    if (clear(F, -hw + .3, V0 + DEP + .4, hw - .3, V0 + DEP + 2.9, .3) && !W.occupied(W.gx, W.gz, 1.2)) pad(p, F, 0x9a9384, -hw, V0 + DEP + .4, hw, V0 + DEP + 2.9, .05); // 뒷길(흙·자갈, 마을길과 이어짐)
    var k = L.kind !== 'house' ? (h < .55 ? 'gd' : 'or') : h < (low ? .22 : .42) ? 'bh' : h < .7 ? 'gd' : h < .86 ? 'or' : 'pk';
    if (k === 'bh') { var ti = [6, 7, 9, 2, 6, 11][L.n % 6], tpl = TP.houses[ti], f = foot(tpl), g = W.hash(L.n, 3.1) < .5 ? -1 : 1, uH = g * Math.max(0, hw - f.w / 2 - 1.2) * W.hash(L.n, 6.2), vH = VB + 4.2 + f.d / 2, hy = null;
      if (vH + f.d / 2 + 1 < vl && clear(F, uH - f.w / 2, vH - f.d / 2, uH + f.w / 2, vH + f.d / 2) && !W.occupied(W.gx, W.gz, f.w * .45)) { x = W.gx; z = W.gz; T.sample(L.s + uH, S); var fc = Math.atan2(-L.side * S.nx, -L.side * S.nz); hy = seat(x, z, f, fc);
        if (hy !== null) { W.block(x, z, Math.max(f.w, f.d) * .55); ST(ctx.c, tpl, x, hy, z, fc, 1); pad(p, F, 0xa8a59b, uH - f.w / 2 - .4, VB + .2, uH + f.w / 2 + .4, vH - f.d / 2 + .3, .06); // 앞마당(자갈)
          if (r() < (low ? .4 : .75)) put(Q.density > .9 || low ? p : ctx.n, F, r() < .35 ? TP.truck : pick(r, TP.cars), /* 뒷집 차는 가까울 때만(중화질) */ uH - g * (f.w / 2 - 2.2), VB + 1.5, along + (r() < .5 ? Math.PI : 0));
          if (!low) { if (r() < .7) put(p, F, pick(r, TP.yard), uH + g * (f.w / 2 + 1.3), VB + 1.8 + r() * 2, r() * 6, .85 + r() * .2); }
          vEnd = vH + f.d / 2 + 2.4; } }
      if (hy === null) k = 'gd'; }
    if (k === 'gd') { var v1 = Math.min(vl, VB + 8.5 + r() * 2.5), u0 = -hw + .9, u1 = hw - .9; // 텃밭(家庭菜園): 흙 + 이랑 + 지주(支柱) + 작은 창고
      if (clear(F, u0, VB + .3, u1, v1) && !W.occupied(W.gx, W.gz, 2.5)) { pad(p, F, 0x7c664a, u0, VB + .3, u1, v1, .06); W.block(W.gx, W.gz, 2.4); var nr = Math.floor((v1 - VB - 1) / 1.5), sk = Math.floor(r() * nr);
        for (i = 0; i < nr && !low; i++) { var vv = VB + 1.2 + i * 1.5, cg = i % 3 === 1 ? 0x6a8743 : 0x55733b; sbox(p, F, cg, u0 + 1, vv, u1 - 2.6, vv, .42, .42);
          if (i === sk || i === sk + 1) for (var q = 0; q < 7; q++) { var uq = lerp(u0 + 1.2, u1 - 2.8, q / 6), xs = LX(F, uq, vv), zs = LZ(F), ys = W.gy(xs, zs); ctx.n.box(.035, 1.75, .035, 0x8f8a6c, xs, ys + .8, zs); if (q % 2 === 0) ctx.n.add(ico, i === sk ? 0x4f7a36 : 0x5d8a3c, W.M(xs, ys + .9, zs, q, .22, .45, .22)); } } // 지주 + 덩굴(오이·토마토)
        if (r() < .6) put(ctx.c, F, TP.shed[L.n % 3], (r() < .5 ? -1 : 1) * (hw - 2.2), v1 - 1.4, face + Math.PI / 2, .55); vEnd = v1 + 1.2; } }
    if (k === 'or') { var nt = low ? 1 : 2; for (i = 0; i < nt; i++) { var ut = lerp(-hw + 2.5, hw - 2.5, nt > 1 ? i / (nt - 1) : .5) + (r() - .5) * 1.5, vt = VB + 3 + r() * 3; x = LX(F, ut, vt); z = LZ(F); if (W.far(x, z, 2) && !rail(x, z, 2) && W.take(x, z, 2)) ST(p, TP.yard[2], x, W.gy(x, z) - .1, z, r() * 6, .9 + r() * .25); } // 감나무 밭(柿)
      x = LX(F, hw - 3, VB + 8); z = LZ(F); if (!low && W.far(x, z, 2.5) && !rail(x, z, 2) && W.take(x, z, 2.4)) ST(ctx.c, TP.shed[(L.n + 1) % 3], x, W.gy(x, z), z, face, .7); vEnd = VB + 11; }
    if (k === 'pk') { if (clear(F, -hw + 1, VB + .2, hw - 1, VB + 8) && !W.occupied(W.gx, W.gz, 3)) { pad(p, F, 0x9d9a90, -hw + 1, VB + .2, hw - 1, VB + 8, .05); x = LX(F, -hw + 4, VB + 5); z = LZ(F); W.block(x, z, 3.2); ST(ctx.c, TP.shed[L.n % 3], x, W.gy(x, z), z, face, 1); // 농기구 창고(納屋) + 경트럭
        put(p, F, TP.truck, hw - 3, VB + 3.6, face + (r() < .5 ? Math.PI : 0)); if (!low) for (i = 0; i < 3; i++) put(ctx.n, F, TP.rocks[i], hw - 6 - i * .7, VB + 7, r() * 6, .5); } vEnd = VB + 9; } // 쌓아 둔 돌·자재
    var v2 = Math.max(vEnd, VB + 6) + .8, v3 = Math.min(vl, v2 + 13 + W.hash(L.n, 11.1) * 9); if (v3 - v2 > 6 && !low) plot(ctx, F, -hw + .4, v2, hw - .4, v3, L.n * 3.1 + L.side, -1); // 그 뒤 밭 띠
  }
  // 강 구간 계획(코스 전체 1번): 길 양쪽을 45~85m 토막으로 — 밭 띠 / 농가(屋敷) / 방풍림 / 비닐하우스. 다리 앞뒤 50m(제방·벚나무)는 비운다
  var RPL = null;
  function riverPlan() { var rz = W.zr('river'), A = [], side, s, n = 0, br = W.bridge, mid = br ? (br.s0 + br.s1) / 2 : -1e9, nf = 0; if (W.city || rz.s1 - rz.s0 < 80) return A;
    for (side = -1; side <= 1; side += 2) { s = rz.s0 + 6 + (side > 0 ? 0 : 22); while (s < rz.s1 - 25) { var len = 46 + W.hash(n, 7.7) * 38, h = W.hash(n * 3.7 + 1, side * 1.9), e; n++;
        if (s < mid + 50 && s + len > mid - 50) { if (mid - 50 - s < 30) { s = mid + 50; continue; } len = mid - 50 - s; }
        e = { s0: s, s1: Math.min(s + len, rz.s1 - 12), side: side, n: n, t: (h < .2 && nf < 2) ? 'farm' : h < .38 ? 'vinyl' : h < .6 ? 'wind' : 'field' }; if (e.t === 'farm') nf++; A.push(e); s += len + 3; } }
    return A; }
  function riverLand(ctx, a, b) { if (!RPL) RPL = riverPlan(); var i, j, c, e, low = Q.density < .5, COL = low ? [[5, 19], [20.5, 34]] : [[5, 19], [20.5, 35], [36.5, 50]];
    for (i = 0; i < RPL.length; i++) { e = RPL[i]; if (e.s1 <= a || e.s0 >= b) continue; var len = e.s1 - e.s0, np = Math.max(1, Math.round(len / 22)), pl = len / np, sm = (e.s0 + e.s1) / 2;
      if (e.ok === undefined) { var q, uw = e.t === 'farm' ? 17 : (len > 60 ? 4 : 3) * 3.6, SH = [0, -14, 14, -24, 24]; e.ok = e.t !== 'farm' && e.t !== 'vinyl'; e.sm = sm; // 농가·비닐하우스: 토막 안에서 자리를 옮겨 보고, 안 되면 그 토막은 밭으로
        for (q = 0; q < 5 && !e.ok; q++) { var so = sm + SH[q], Fo = frame(so, e.side); if (so - uw < e.s0 - 4 || so + uw > e.s1 + 4) continue; e.ok = e.t === 'farm' ? clear(Fo, -uw, 13, uw, 40) && !W.occupied(W.gx, W.gz, 12) : clear(Fo, -uw, 6, uw, 36); if (e.ok) e.sm = so; } }
      sm = e.sm; if (sm >= a && sm < b && e.ok) { var Fm = frame(sm, e.side); if (e.t === 'farm') farmstead(ctx, Fm, e); else if (e.t === 'vinyl') vinyls(ctx, Fm, e, len); }
      for (j = 0; j < np; j++) { var sc = e.s0 + (j + .5) * pl; if (sc < a || sc >= b) continue; var F = frame(sc, e.side), hu = pl / 2 - .7;
        for (c = 0; c < COL.length; c++) { if (e.t === 'wind' && c === 2) continue; if (e.ok && (e.t === 'farm' || e.t === 'vinyl') && Math.abs(sc - sm) < (e.t === 'farm' ? 26 : 16) && c < 2 + (e.t === 'farm' ? 1 : 0)) continue; plot(ctx, F, -hu, COL[c][0], hu, COL[c][1], e.n * 17 + j * 5 + c, c === 0); }
        if (e.t === 'wind') windbreak(ctx, F, -pl / 2, pl / 2, 37.5, e.n * 7 + j); } } }
  // 방풍림(防風林): 밭 뒤에 삼나무 한 줄(3.4m 간격) + 앞쪽에 낮은 잡목 몇 그루
  function windbreak(ctx, F, u0, u1, v, seed) { var r = JRD.rng(seed * 31 + 3), u, x, z; for (u = u0 + 1.7; u < u1; u += 3.4) { var vv = v + (r() - .5) * 1.2; x = LX(F, u, vv); z = LZ(F); if (!W.far(x, z, 1.5) || rail(x, z, 1.5) || !dry(x, z, 1.5) || !W.take(x, z, 1.3)) continue; ST(ctx.p, pick(r, TP.cedarS), x, W.gy(x, z) - .1, z, r() * 6, .62 + r() * .22); }
    if (Q.density >= .5) for (u = u0 + 3; u < u1; u += 9) { if (r() < .5) continue; x = LX(F, u, v - 3.2); z = LZ(F); if (W.far(x, z, 2) && !rail(x, z, 2) && W.take(x, z, 1.8)) ST(ctx.p, pick(r, TP.round), x, W.gy(x, z) - .1, z, r() * 6, .6 + r() * .2); } }
  // 비닐하우스 3~4동(5.5×30, 길에 수직) + 흙 바닥 + 작업 창고
  function vinyls(ctx, F, e, len) { var n = len > 60 ? 4 : 3, i, u, gf = foot(TP.green) || { w: 5.5, d: 30 }, v0 = 6, v1 = v0 + gf.d, face = Math.atan2(-F.ox, -F.oz), uw = n * 7.2 / 2;
    if (!clear(F, -uw, v0, uw, v1)) return; pad(ctx.p, F, 0x857258, -uw, v0 - .5, uw, v1 + .5, .05);
    for (i = 0; i < n; i++) { u = -uw + 3.6 + i * 7.2; var xa = LX(F, u, v0), za = LZ(F), xb = LX(F, u, v1), zb = LZ(F), x = LX(F, u, (v0 + v1) / 2), z = LZ(F); W.block(x, z, 3); ST(ctx.p, TP.green, x, Math.min(W.gy(xa, za), W.gy(xb, zb), W.gy(x, z)) + .04, z, Math.atan2(xa - xb, za - zb), 1); }
    var x2 = LX(F, uw + 3.2, v0 + 3), z2 = LZ(F); if (W.far(x2, z2, 3) && !rail(x2, z2, 3) && W.take(x2, z2, 3)) { ST(ctx.c, TP.shed[e.n % 3], x2, W.gy(x2, z2), z2, face, 1); x2 = LX(F, uw + 3, v0 - 1.8); z2 = LZ(F); if (W.far(x2, z2, 1.5)) ST(ctx.p, TP.truck, x2, W.gy(x2, z2), z2, face + 1.5708, 1); } }
  // 농가 屋敷: 안채(13×8) + 구라 + 헛간 + 생울타리 + 앞마당 + 경트럭 + 감나무 + 뒤쪽 屋敷林(삼나무 줄)
  function farmstead(ctx, F, e) { if (!TP.x) return; var p = ctx.p, r = JRD.rng(e.n * 53 + 1), face = Math.atan2(-F.ox, -F.oz), along = Math.atan2(F.tx, F.tz), vf = 13, vb = 36, U = 17, i, x, z, hy, f;
    if (!clear(F, -U, vf, U, vb + 4)) return; W.block(W.gx, W.gz, 16);
    var parts = [[TP.houses[3], 0, vf + 4 + 4.3, face], [TP.x.kura, -12.8, vf + 6 + 3, face + 1.5708], [TP.shed[e.n % 3], 12.6, vf + 5.5, face - 1.5708]];
    for (i = 0; i < 3; i++) { var t = parts[i]; f = foot(t[0]) || { w: 5, d: 6 }; x = LX(F, t[1], t[2]); z = LZ(F); hy = seat(x, z, f, t[3]); if (hy !== null) ST(ctx.c, t[0], x, hy, z, t[3], 1); }
    pad(p, F, 0xaaa597, -10, vf + .6, 10, vf + 4, .06); pad(p, F, 0x9a8a68, -1.6, .4, 1.6, vf + .6, .08); // 앞마당(자갈) + 진입 흙길
    wall(ctx, F, -U, vf, -2.4, vf, 1); wall(ctx, F, 2.4, vf, U, vf, 1); wall(ctx, F, -U, vf + .1, -U, vb - 6, 1); wall(ctx, F, U, vf + .1, U, vb - 6, 1);
    put(p, F, TP.truck, 6, vf + 2.2, along + .1); for (i = 0; i < 2; i++) put(p, F, TP.x.persim[i], i ? 15 : -15.5, vf + 2.2, r() * 6, .95);
    for (i = 0; i < 11; i++) { var uu = -U + 1.6 + i * 3.1, vv = vb - 2 + (i % 2) * 1.6; x = LX(F, uu, vv); z = LZ(F); if (W.far(x, z, 1.5) && !rail(x, z, 1.5) && W.take(x, z, 1.2)) ST(p, i % 4 === 1 ? TP.round[1] : TP.cedarS[i % 4], x, W.gy(x, z) - .1, z, r() * 6, i % 4 === 1 ? .8 : .8 + r() * .2); } } // 屋敷林
  WP.fill = function (ctx) {
    init(); var i, z, a, b; paddyExtras(ctx); paddyRoad(ctx); poles(ctx); signs(ctx); tufts(ctx);
    for (i = 0; i < W.zones.length; i++) { z = W.zones[i]; a = Math.max(z.s0, ctx.s0); b = Math.min(z.s1, ctx.s1); if (b <= a) continue; if (z.zone === 'village') village(ctx, a, b, z); else if (z.zone === 'forest') forest(ctx, a, b, z); else if (z.zone === 'river') { riverLand(ctx, a, b); scatter(ctx, a, b); river(ctx, a, b); } }
  };
  WP.TP = function () { init(); return TP; };
  WP.plan = function () { return { lots: LOTS, river: RPL, inPaddy: inPaddy, dry: dry }; }; // 시험용(읽기만)
})();
