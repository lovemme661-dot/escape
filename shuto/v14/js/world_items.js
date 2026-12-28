// world_items.js — JRD.WI: 소품 템플릿(자판기·표지판·커브미러·버스정류장·우체통·자전거·석등·도리이·지장·신사·허수아비·쉼터·무인판매대·경트럭·표석). 원점=바닥 중심, 정면=+Z.
(function () {
  var W = JRD.W, PAL = JRD.PAL, ico = null, NB = function () { return new JRD.Builder(); }, NT = function () { return new JRD.TexBuilder(); }, sh = JRD.shade;
  var D = JRD.DIM, PI = Math.PI, H = PI / 2, STEEL = 0xb4b6b4, BACK = 0x9a9c9c, WOOD = PAL.wallWood, STONE = 0x9a9a92, TIN = 0x7d8a92, WHITE = 0xf2f2ec, CIRC = [], NOB = {}, i0;
  for (i0 = 0; i0 < 12; i0++) CIRC.push([.5 + Math.cos(i0 / 12 * 6.2832) * .5, .5 + Math.sin(i0 / 12 * 6.2832) * .5]);
  function asp(n) { var r = JRD.atlas.regs[n]; return r ? r.aspect : 1; }
  function icoG() { return ico || (ico = new THREE.IcosahedronGeometry(1, 0)); }
  // 뒤(-Z)를 보는 다각형 판(표지 뒷면). pts 는 TexBuilder.poly 와 같은 0..1 좌표
  function backPoly(B, c, pts, w, h, x, y, z) { for (var i = 1; i < pts.length - 1; i++) { var a = pts[0], b = pts[i + 1], d = pts[i];
      W.tri(B, c, x + (a[0] - .5) * w, y + (a[1] - .5) * h, z, x + (b[0] - .5) * w, y + (b[1] - .5) * h, z, x + (d[0] - .5) * w, y + (d[1] - .5) * h, z); } }
  // 한 면짜리 네모(dir 0:+Z 1:-Z 2:+X 3:-X), w = 가로 길이
  function pl(B, c, x, y, z, w, h, dir) { var a = w / 2, b = h / 2;
    if (dir === 0) W.quad(B, c, x - a, y - b, z, x + a, y - b, z, x + a, y + b, z, x - a, y + b, z);
    else if (dir === 1) W.quad(B, c, x + a, y - b, z, x - a, y - b, z, x - a, y + b, z, x + a, y + b, z);
    else if (dir === 2) W.quad(B, c, x, y - b, z + a, x, y - b, z - a, x, y + b, z - a, x, y + b, z + a);
    else W.quad(B, c, x, y - b, z - a, x, y - b, z + a, x, y + b, z + a, x, y + b, z - a); }
  function fan(B, c, x, y, z, r, n, back) { for (var k = 0; k < n; k++) { var a0 = k / n * 6.2832, a1 = (k + 1) / n * 6.2832, x0 = x + Math.cos(a0) * r, y0 = y + Math.sin(a0) * r, x1 = x + Math.cos(a1) * r, y1 = y + Math.sin(a1) * r;
      if (back) W.tri(B, c, x, y, z, x1, y1, z, x0, y0, z); else W.tri(B, c, x, y, z, x0, y0, z, x1, y1, z); } }
  // 받침 판 + 앞뒤 양면 글자
  function board2(B, t, name, w, h, x, y, z, th, c) { B.box(w + .04, h + .04, th, c, x, y, z); t.quad(name, w, h, x, y, z + th / 2 + .006); t.quad(name, w, h, x, y, z - th / 2 - .006, PI); }

  // 자판기 1.0×1.83×0.72 + 옆에 재활용 통. [B, G] 반환(B.texg = 앞면 그림, 스스로 빛남)
  function vend(col, glowC) { var B = NB(), G = NB(), t = B.texg = NT(), V = D.vend, w = V.w, h = V.h, d = V.d, zf = d / 2;
    var name = col === PAL.vendRed ? 'vendR' : col === PAL.vendBlue ? 'vendB' : 'vendW', fw = w - .08, fh = Math.min(fw / asp(name), h - .16), fy = h - .05 - fh / 2;
    B.box(w - .06, .08, d - .06, 0x33363a, 0, .04, 0); B.box(w, h - .08, d, col, 0, .08 + (h - .08) / 2, 0);
    pl(G, glowC || 0xf2f6f8, 0, fy, zf + .008, fw, fh, 0); t.quad(name, fw, fh, 0, fy, zf + .03);
    var bx = w / 2 + .27, bz = zf - .2; B.box(.4, .76, .38, 0xd9dcdc, bx, .38, bz); B.box(.42, .06, .4, 0x3f78b8, bx, .79, bz);
    pl(B, 0x26282a, bx - .09, .6, bz + .195, .1, .1, 0); pl(B, 0x26282a, bx + .09, .6, bz + .195, .1, .1, 0); return [B, G]; }
  // 표지: 'stop' 'slow' 'blue'(횡단보도) 'school'(횡단보도+通学路) 'limit'(=40) 'limit30|40|50|60|80' 'noentry' 'warnL' 'warnR' 'warnExcl'. 아랫면 1.9
  function sign(kind) { var B = NB(), t = B.tex = NT(), S = D.sign, TB = JRD.TexBuilder, z = .045, name, pts = CIRC, w = S.discD, h = S.discD, sub = null, m = /^limit(\d*)$/.exec(kind || 'limit');
    var warn = { warnL: 'warnCurveL', warnR: 'warnCurveR', warnExcl: 'warnExcl', warnSignal: 'warnSignal', warnRail: 'warnRail' };
    if (m) name = 'lim' + (m[1] && JRD.atlas.regs['lim' + m[1]] ? m[1] : 40);
    else if (kind === 'stop' || kind === 'slow') { name = kind; pts = TB.TRI_DOWN; w = S.stopSide; h = w * .866; }
    else if (kind === 'blue' || kind === 'school') { name = 'xwalk'; pts = TB.PENTA; w = h = .66; if (kind === 'school') sub = 'h_tsugaku'; }
    else if (warn[kind]) { name = warn[kind]; pts = TB.DIAMOND; w = h = S.warnSide * 1.414; }
    else name = JRD.atlas.regs[kind] ? kind : 'lim40';
    var y0 = S.bottom + (sub ? .26 : 0), cy = y0 + h / 2, r = S.postD / 2;
    B.cyl(r, r, cy + h * .3, 5, STEEL, 0, (cy + h * .3) / 2, 0); B.box(.09, .05, .03, STEEL, 0, cy, .03);
    backPoly(B, BACK, pts, w, h, 0, cy, z); t.poly(name, pts, w, h, 0, cy, z + .004, 0);
    if (sub) { var sw = .6, shh = sw / asp(sub); pl(B, BACK, 0, S.bottom + shh / 2, z, sw, shh, 1); t.quad(sub, sw, shh, 0, S.bottom + shh / 2, z + .004); }
    return B; }
  // 커브 미러: 거울 지름 0.8, 중심 2.7, 주황 기둥·주황 후드
  function mirror() { var B = NB(), M = D.mirror, r = M.d / 2, cy = M.center, O = 0xe0761f, i;
    B.cyl(M.postD / 2, M.postD / 2, M.postH, 5, O, 0, M.postH / 2, 0);
    B.cyl(r + .03, r + .03, .07, 10, O, 0, cy, .075, H); B.cyl(r, r, .02, 10, 0xc4dbe6, 0, cy, .12, H);
    fan(B, 0xe4f0f4, -.06, cy + .1, .132, r * .55, 6, false);
    B.box(.46, .03, .22, O, 0, cy + r + .035, .16); for (i = -1; i <= 1; i += 2) B.box(.32, .03, .22, O, i * .35, cy + r - .07, .16, 0, 0, -i * .72);
    B.box(.36, .14, .02, WHITE, 0, cy - r - .2, .05); return B; }
  // 버스정류장: 콘크리트 받침 + 기둥 2.5 + 원판 0.48(양면) + 시간표 판(양면). 뒤(-Z)에 벤치 0.42
  function bus() { var B = NB(), t = B.tex = NT(), S = D.busStop, dd = S.discD, cy = S.h - dd / 2, th = .5, tw = th * asp('busTime'), bz = -.95, bx = .95, i;
    B.cyl(.2, .24, .22, 6, PAL.concrete, 0, .11, 0); B.cyl(.03, .03, S.h - dd - .2, 5, WHITE, 0, .2 + (S.h - dd - .2) / 2, 0);
    B.cyl(dd / 2 + .015, dd / 2 + .015, .03, 12, 0xd8632a, 0, cy, 0, H); t.disc('busDisc', dd, 0, cy, .021, 0); t.disc('busDisc', dd, 0, cy, -.021, PI);
    board2(B, t, 'busTime', tw, th, 0, 1.45, 0, .08, WHITE);
    B.box(1.5, .05, .38, 0x4a7ab0, bx, D.bench.h - .025, bz); B.box(1.5, .28, .04, 0x4a7ab0, bx, .7, bz - .19);
    for (i = -1; i <= 1; i += 2) B.box(.05, .84, .36, 0x55585a, bx + i * .65, .42, bz - .02); return B; }
  // 우체통: 다리 달린 네모난 빨간 우체통 0.5×1.2×0.45
  function postbox() { var B = NB(), t = B.tex = NT(), P = D.postbox, R = 0xd0302a, bh = .74, fw = .42, fh = fw / asp('postFront');
    B.box(.3, .03, .3, sh(R, .7), 0, .015, 0); B.cyl(.07, .07, P.h - bh - .05, 6, sh(R, .85), 0, (P.h - bh - .05) / 2, 0);
    B.box(P.w, bh, P.d, R, 0, P.h - .04 - bh / 2, 0); B.box(P.w + .03, .04, P.d + .03, sh(R, .85), 0, P.h - .02, 0);
    t.quad('postFront', fw, Math.min(fh, bh - .06), 0, P.h - .04 - bh / 2, P.d / 2 + .012); return B; }
  // 자전거(마마챠리): 26인치 바퀴, 앞바구니, 짐받이. 길이 방향 = Z
  function bike() { var B = NB(), F = 0x8a98a4, K = 0x26282a, R = .33;
    // 바퀴: 속이 빈 고리(타이어 + 안쪽 림, 양면) + 살 2줄
    for (var i = -1; i <= 1; i += 2) { for (var k = 0; k < 12; k++) for (var e = -1; e <= 1; e += 2) { var a0 = k / 12 * 6.2832, a1 = (k + 1) / 12 * 6.2832, pt = function (a, r) { return [e * .016, R + Math.cos(a) * r, i * .56 + Math.sin(a) * r]; }, p0 = pt(a0, R), p1 = pt(a1, R), p2 = pt(a1, R - .055), p3 = pt(a0, R - .055); if (e < 0) { var tt = p1; p1 = p3; p3 = tt; } W.quad(B, K, p0[0], p0[1], p0[2], p3[0], p3[1], p3[2], p2[0], p2[1], p2[2], p1[0], p1[1], p1[2]); }
      for (k = 0; k < 2; k++) { var ca = Math.cos(k * 1.57 + .5) * .29, sa = Math.sin(k * 1.57 + .5) * .29; W.wire(B, 0xa4aaae, 0, R - ca, i * .56 - sa, 0, R + ca, i * .56 + sa, .014); } }
    W.wire(B, F, 0, R, .56, 0, 1.0, .4, .035); W.wire(B, F, 0, .85, .42, 0, .32, .02, .04); W.wire(B, F, 0, .32, .02, 0, .88, -.22, .035); W.wire(B, F, 0, .32, .02, 0, R, -.56, .03);
    B.box(.52, .03, .03, K, 0, 1.02, .38); B.box(.15, .06, .26, K, 0, .91, -.25); B.box(.32, .22, .26, 0xb8bab6, 0, .86, .74); return B; }
  // 석등 2.0
  function lantern() { var B = NB(), c = STONE, c2 = sh(STONE, .9); B.surf(JRD.SURF.concrete);
    B.box(.62, .15, .62, c2, 0, .075, 0); B.box(.44, .12, .44, c, 0, .21, 0); B.cyl(.1, .13, .85, 6, c, 0, .695, 0); B.box(.52, .12, .52, c2, 0, 1.18, 0);
    B.box(.34, .3, .34, c, 0, 1.39, 0); B.box(.14, .17, .36, 0x2a2a28, 0, 1.39, 0); B.box(.36, .17, .14, 0x2a2a28, 0, 1.39, 0);
    B.box(.74, .05, .74, c2, 0, 1.565, 0); W.cone(B, c, 0, 1.59, 0, .5, .27, 4, .785); B.cyl(.02, .07, .14, 5, c2, 0, 1.93, 0); B.surf(0); return B; }
  // 도리이(明神鳥居): 높이 4.6, 통로 3.2, 기둥 지름 0.34. 笠木 양끝이 들리고, 島木·貫·편액(양면)
  function torii() { var B = NB(), t = B.tex = NT(), T = D.torii, r = PAL.toriiRed, K = 0x2a2624, pr = T.postD / 2, px = T.clearW / 2 + pr, ph = T.h - .56, i;
    for (i = -1; i <= 1; i += 2) { W.prism(B, r, i * px, 0, 0, pr, pr * .88, ph, 7); B.cyl(pr + .04, pr + .05, .4, 7, K, i * px, .2, 0);
      B.box(1.0, .18, .44, K, i * 2.27, ph + .39, 0, 0, 0, i * .16); }
    B.box(4.9, .22, .32, r, 0, ph + .11, 0); B.box(3.6, .18, .44, K, 0, ph + .31, 0); B.box(4.5, .2, .15, r, 0, ph - .74, 0);
    B.box(.48, .64, .08, K, 0, ph - .32, 0); t.quad('plaque', .44, .58, 0, ph - .32, .046); t.quad('plaque', .44, .58, 0, ph - .32, -.046, PI);
    B.cyl(.06, .06, 2 * (px - pr), 6, 0xd9c27a, 0, ph - 1.02, 0, 0, 0, H); for (i = -1; i <= 1; i++) { pl(B, WHITE, i * .8, ph - 1.22, .02, .11, .3, 0); pl(B, WHITE, i * .8, ph - 1.22, -.02, .11, .3, 1); } // 注連縄(지름 0.12) + 紙垂
    return B; }
  // 지장 0.75(빨간 턱받이·빨간 모자) + 작은 나무 집
  function jizo() { var B = NB(), s = 0xa3a39b, R = 0xd0302a, Wd = 0x5a463a, i;
    B.box(.44, .1, .36, 0x8a8a84, 0, .05, 0); B.cyl(.09, .15, .42, 6, s, 0, .31, 0); B.add(icoG(), 0xb0b0a8, W.M(0, .61, 0, 0, .115)); B.box(.22, .13, .04, R, 0, .46, .11); W.cone(B, R, 0, .68, 0, .1, .07, 6, 0);
    B.box(.06, .1, .06, WHITE, .17, .15, .12);
    B.box(.9, 1.1, .04, Wd, 0, .55, -.3); for (i = -1; i <= 1; i += 2) B.box(.05, 1.1, .05, Wd, i * .42, .55, .28);
    B.box(1.1, .03, .52, 0x4a4038, 0, 1.2, .22, 0, .5); B.box(1.1, .03, .52, 0x4a4038, 0, 1.2, -.22, 0, -.5); return B; }
  // 작은 사당(流造 맞배지붕·돌 기단·계단·새전함·굵은 금줄·편액·奉納 깃발). 정면 +Z
  function shrine() { var B = NB(), t = B.tex = NT(), Wd = 0x6b4a32, V = 0xc23a2a, RF = 0x4a7a6c, by = .7, i, sl = .38, cs = Math.cos(sl), sn = Math.sin(sl);
    B.surf(JRD.SURF.block); B.box(3.4, by, 3.0, STONE, 0, by / 2, 0); B.box(1.5, by * .6, .7, sh(STONE, .9), 0, by * .3, 1.75);
    B.surf(JRD.SURF.mortar); B.box(2.0, 1.7, 1.6, 0xe6dfd0, 0, by + .85, -.4); B.box(.9, 1.25, .05, 0x4a3324, 0, by + .7, .42);
    B.surf(0); for (i = -1; i <= 1; i += 2) { B.box(.14, 1.45, .14, V, i * .95, by + .725, 1.1); B.box(.03, 2.5, .03, WHITE, i * 1.55, by + 1.25, 1.3); t.quad2('n_hono', .45, 1.8, i * 1.8, by + 1.55, 1.3, 0); }
    B.box(2.04, .14, .12, V, 0, by + 1.36, 1.1); t.quad('plaque', .22, .29, 0, by + 1.33, 1.17);
    B.surf(JRD.SURF.metal); B.box(2.9, .08, 1.99, RF, 0, by + 2.12 - sn * .995, -.4 + cs * .995, 0, sl); B.box(2.9, .08, 1.29, RF, 0, by + 2.12 - sn * .645, -.4 - cs * .645, 0, -sl); B.box(3.0, .1, .18, 0x2f4f46, 0, by + 2.15, -.4);
    B.surf(0); W.tri(B, 0xe6dfd0, 1, by + 1.7, .4, 1, by + 1.7, -1.2, 1, by + 2.03, -.4); W.tri(B, 0xe6dfd0, -1, by + 1.7, .4, -1, by + 2.03, -.4, -1, by + 1.7, -1.2);
    B.box(.7, .38, .4, Wd, 0, by + .19, .85); B.cyl(.08, .08, 1.9, 5, 0xd9c27a, 0, by + 1.14, 1.14, 0, 0, H);
    for (i = -1; i <= 1; i++) { pl(B, WHITE, i * .5, by + .95, 1.2, .1, .24, 0); pl(B, WHITE, i * .5, by + .95, 1.2, .1, .24, 1); }
    komainu(B, -1.95, 2.6, .35); komainu(B, 1.95, 2.6, -.35); return B; }
  // 狛犬(고마이누) 실루엣: 돌 받침 0.8 + 앉은 몸 0.75(꼭대기 1.55). ry 로 참배길 쪽을 본다
  function komainu(B, x, z, ry) { var c = 0x8c8b82, cs = Math.cos(ry), sn = Math.sin(ry), i;
    function b(w, h, d, col, lx, ly, lz, rx) { B.box(w, h, d, col, x + lx * cs + lz * sn, ly, z - lx * sn + lz * cs, ry, rx || 0); }
    b(.7, .2, .78, sh(STONE, .8), 0, .1, 0); b(.5, .6, .6, sh(STONE, .95), 0, .5, 0); // 2단 받침(윗면 0.8)
    b(.36, .26, .4, c, 0, .93, -.1); b(.3, .44, .22, c, 0, 1.1, .08, -.3); for (i = -1; i <= 1; i += 2) b(.08, .34, .09, sh(c, .9), i * .1, .97, .2); // 엉덩이·가슴(뒤로 기움)·앞다리
    b(.4, .36, .16, sh(c, .78), 0, 1.38, -.02); b(.3, .26, .26, sh(c, 1.08), 0, 1.4, .14); b(.2, .05, .02, 0x4a4944, 0, 1.33, .275); b(.13, .3, .09, sh(c, .85), 0, 1.16, -.32, .4); } // 갈기·머리·입·꼬리 — 받침 포함 높이 약 1.57
  // 허수아비 1.65
  function scare() { var B = NB(), Wd = 0x7a6248, C = 0x4a6a9a, i; B.box(.06, 1.45, .06, Wd, 0, .725, 0); B.box(1.4, .05, .05, Wd, 0, 1.2, 0); B.box(.44, .6, .18, C, 0, 1.0, 0);
    for (i = -1; i <= 1; i += 2) B.box(.42, .16, .14, C, i * .43, 1.2, 0); B.add(icoG(), 0xeadfc4, W.M(0, 1.4, 0, 0, .13)); B.cyl(.03, .3, .16, 6, 0xc9a24e, 0, 1.57, 0); return B; }
  // 버스 대합실(나무 판자벽 세 면·함석 외쪽지붕·벤치·交通安全 판). 열린 쪽 = +Z
  function shelter() { var B = NB(), t = B.tex = NT(), w = 2.6, d = 1.5, c = 0x7a5d44, i;
    B.box(w + .2, .08, d + .2, PAL.concrete, 0, .04, 0); B.surf(JRD.SURF.board); B.box(w, 2.06, .06, c, 0, 1.03, -d / 2); for (i = -1; i <= 1; i += 2) { B.box(.06, 2.06, d, sh(c, .92), i * w / 2, 1.03, 0); B.box(.05, .38, .36, 0x55585a, i * .9, .19, -d / 2 + .28); }
    B.surf(JRD.SURF.trutan); B.box(w + .5, .05, d + .7, TIN, 0, 2.14, .05, 0, -.06); B.surf(0); B.box(w, .14, .06, c, 0, 2.02, d / 2); B.box(w - .3, .05, .4, 0x9a7a55, 0, D.bench.h - .025, -d / 2 + .28);
    t.quad('h_slogan', 1.8, .45, 0, 1.5, -d / 2 + .04); t.quad('h_slogan', 1.8, .45, 0, 1.5, -d / 2 - .04, PI); return B; }
  // 무인판매대(선반·채소 상자·돈통·함석 지붕·野菜 100円 판). 정면 +Z
  function stand() { var B = NB(), t = B.tex = NT(), c = 0x9a7a55, cr = [0xe0b030, 0x3f78b8, 0xe0b030], vg = [0x4f8f3a, 0xe07a28, 0xc83a2a], i;
    B.box(1.8, .05, .7, c, 0, .8, 0); for (i = -1; i <= 1; i += 2) B.box(.05, .8, .66, WOOD, i * .85, .4, 0); B.box(1.8, 1.05, .04, WOOD, 0, 1.375, -.35);
    B.box(2.1, .05, 1.1, TIN, 0, 1.95, .05, 0, .15); for (i = -1; i <= 1; i += 2) B.box(.06, 1.84, .06, WOOD, i * .97, .92, .46); B.box(1.7, .04, .6, sh(c, .9), 0, .32, 0); // 앞 기둥 2 + 아래 선반
    for (i = 0; i < 3; i++) { B.box(.42, .2, .32, cr[i], -.55 + i * .5, .925, .02); B.box(.36, .1, .26, vg[i], -.55 + i * .5, 1.05, .02); }
    B.box(.14, .18, .12, 0xb03028, .78, .915, .2); B.box(1.24, .36, .03, 0xcdb88a, 0, 1.62, .5); t.quad('h_yasai', 1.2, .32, 0, 1.62, .522); return B; }
  // 경트럭 3.395×1.475×1.78 (흰색, 캡 + 적재함, 노란 번호판). 앞 = +Z
  function keitruck() { var B = NB(), t = B.tex = NT(), K = D.car.keitruck, L = K[0], w = K[1], h = K[2], zf = L / 2, wh = K[4], c = 0xf0f0ec, c2 = 0xd8d8d2, G = 0x2c3a44, cabL = 1.05, bedL = L - cabL - .03, bz = -zf + bedL / 2, by = .64, i, fa = zf - .55;
    var lo = (W.Q || JRD.Q || {}).density < .5; // 저화질: 바퀴를 상자로(바퀴 4개 96 → 48 삼각형)
    for (i = 0; i < 4; i++) { if (lo) B.box(.17, wh * 1.8, wh * 1.8, 0x222426, (i % 2 ? 1 : -1) * (w / 2 - .09), wh, fa - (i > 1 ? K[3] : 0)); else B.cyl(wh, wh, .17, 6, 0x222426, (i % 2 ? 1 : -1) * (w / 2 - .09), wh, fa - (i > 1 ? K[3] : 0), 0, 0, H); } B.box(w - .36, .3, L - .2, 0x3a3c3e, 0, .44, 0);
    B.box(w, h - .5, cabL, c, 0, .5 + (h - .5) / 2, zf - cabL / 2); pl(B, G, 0, 1.4, zf + .006, w - .18, .5, 0); pl(B, G, 0, 1.45, zf - cabL - .006, w - .3, .36, 1);
    pl(B, G, w / 2 + .006, 1.4, zf - .48, .62, .44, 2); pl(B, G, -w / 2 - .006, 1.4, zf - .48, .62, .44, 3);
    B.box(w, .08, bedL, c2, 0, by, bz); for (i = -1; i <= 1; i += 2) { B.box(.04, .3, bedL, c, i * (w / 2 - .02), by + .19, bz); pl(B, 0xc4c8cc, i * .5, .86, zf + .006, .22, .13, 0); pl(B, 0xc8281e, i * .58, by + .2, -zf - .006, .12, .18, 1); }
    B.box(w, .3, .04, c, 0, by + .19, -zf + .02); B.box(w, .14, .06, c2, 0, .52, zf); pl(B, 0x55585a, 0, .86, zf + .006, .6, .07, 0);
    t.quad('plateY', .33, .165, 0, .53, zf + .036); t.quad('plateY', .33, .165, 0, by + .2, -zf - .008, PI); return B; }
  function marker() { var B = NB(); B.box(.4, 1.0, .3, 0x9a988e, 0, .5, 0); B.box(.5, .12, .4, 0x8a887e, 0, 1.06, 0); return B; }

  // ── 새 소품 ──
  // 飛び出し注意 세로 입간판(높이 1.2, 양면)
  function tobidashi() { var B = NB(), t = B.tex = NT(), h = 1.2, w = h * asp('v_tobidashi'); B.box(w + .12, .1, .3, PAL.concrete, 0, .05, 0); board2(B, t, 'v_tobidashi', w, h, 0, .1 + h / 2, 0, .03, 0xe8c020); return B; }
  // 交通安全 가로 입간판 2.4×0.6, 다리 2개, 아랫면 1.0(양면)
  function slogan() { var B = NB(), t = B.tex = NT(), i; board2(B, t, 'h_slogan', 2.4, .6, 0, 1.3, 0, .03, WHITE); for (i = -1; i <= 1; i += 2) B.box(.05, 1.62, .05, STEEL, i * 1.0, .81, -.045); return B; }
  // 熊出没注意 노란 판 + 기둥
  function kuma() { var B = NB(), t = B.tex = NT(), w = 1.1, h = w / asp('h_kuma'); B.cyl(.03, .03, 1.9, 5, STEEL, 0, .95, 0); board2(B, t, 'h_kuma', w, h, 0, 1.7, .055, .03, 0xe8c020); return B; }
  // 消火栓 표지: 기둥 2.5 위에 빨간 원판 0.6(양면)
  function hydrant() { var B = NB(), t = B.tex = NT(); B.cyl(.03, .03, 2.5, 5, WHITE, 0, 1.25, 0); B.cyl(.31, .31, .03, 12, 0xd0302a, 0, 2.8, 0, H); t.disc('hydrant', .6, 0, 2.8, .021, 0); t.disc('hydrant', .6, 0, 2.8, -.021, PI); return B; }
  // 깃발(のぼり) 0.45×1.8, 깃대 2.4. name = n_* 조각
  function nobori(name) { name = name || 'n_hono'; if (NOB[name]) return NOB[name]; var B = NOB[name] = NB(), t = B.tex = NT();
    B.box(.34, .1, .34, 0x4a5560, 0, .05, 0); B.cyl(.014, .014, 2.4, 4, WHITE, 0, 1.2, 0); B.box(.48, .02, .02, WHITE, .24, 2.38, 0); t.quad2(name, .45, 1.8, .255, 1.46, 0, 0); return B; }
  // 火の用心 세로 판 0.3×1.2 — 벽·기둥에 붙이는 용도: 원점 = 판 아랫변 가운데, 뒷면이 z=0, 글자는 +Z
  function hinoyojin() { var B = NB(), t = B.tex = NT(); B.box(.32, 1.22, .02, WHITE, 0, .61, .01); t.quad('v_hinoyojin', .3, 1.2, 0, .61, .026); return B; }
  // 시선유도표: 흰 기둥 1.0 + 주황 반사판(뒤는 흰 반사판)
  function delineator() { var B = NB(), h = D.delineator.h; B.cyl(.04, .04, h, 5, WHITE, 0, h / 2, 0); B.box(.09, .09, .03, 0xff8a1a, 0, h - .12, .035); B.box(.09, .09, .03, 0xdfe4e4, 0, h - .12, -.035); return B; }
  // 공사 콘 0.7
  function cone() { var B = NB(), R = 0xe0401c; B.box(.38, .03, .38, 0x2a2a2a, 0, .015, 0); B.cyl(.085, .14, .34, 6, R, 0, .2, 0); B.cyl(.06, .085, .15, 6, WHITE, 0, .445, 0); B.cyl(.025, .06, .18, 6, R, 0, .61, 0); return B; }
  // LP 가스통 1.25 × 지름 0.37
  function gasCyl() { var B = NB(), G = D.gasCyl, r = G.d / 2, c = 0xb9bdb9; W.prism(B, c, 0, 0, 0, r, r, G.h - .27, 6, .26); W.prism(B, sh(c, .93), 0, G.h - .27, 0, r, r * .55, .13, 6, .26); B.box(r * 1.1, .14, r * 1.1, sh(c, .78), 0, G.h - .07, 0, .5); return B; } // 몸통·어깨는 뚜껑 없는 6각(30 삼각형, 예전 88)
  // 건널목 경보기 4.6: 노랑/검정 기둥(큰 띠), X판, 빨간 등 2개, 踏切注意 판, 차단기(봉은 올라간 상태, 축 높이 0.95). 정면 +Z
  function fumikiri() { var B = NB(), t = B.tex = NT(), R = D.rail, h = R.crossingH, Y = 0xf0c020, K = 0x222426, i, seg = h / 5;
    for (i = 0; i < 5; i++) W.prism(B, i % 2 ? K : Y, 0, i * seg, 0, .07, .07, seg, 5);
    for (i = -1; i <= 1; i += 2) { B.box(1.3, .2, .02, K, 0, h - .5, .09, 0, 0, i * .6); B.box(1.22, .13, .03, Y, 0, h - .5, .1, 0, 0, i * .6);
      fan(B, K, i * .33, 3.2, .1, .2, 8, false); fan(B, 0xe02a20, i * .33, 3.2, .106, .11, 6, false); fan(B, K, i * .33, 3.2, .09, .2, 8, true); }
    B.box(.9, .06, .06, K, 0, 3.2, .05); B.box(.24, .84, .03, Y, 0, 2.2, .09); t.quad('v_fumikiri', .2, .8, 0, 2.2, .112);
    B.box(.28, .4, .34, 0x6a6e70, .2, R.barY, 0); for (i = 0; i < 4; i++) W.prism(B, i % 2 ? K : Y, .38 + i * .04, R.barY + i * .9, 0, .035, .035, .9, 4, 0, .04, 0); return B; }

  // 편의점 앞 소품(배치는 world_city2 몫): 차막이(輪留め) 0.6×0.1×0.12 두 개(간격 1.0, 주차 칸 끝에서 0.9 안쪽), 정면 +Z = 차 쪽
  function carStop() { var B = NB(), i; for (i = -1; i <= 1; i += 2) { B.box(.6, .12, .14, 0xc9c7bf, i * .5, .06, 0); B.box(.12, .121, .141, 0xe8c020, i * .5 + i * .2, .061, 0); } return B; }
  // 편의점 쓰레기통(분별 3칸) 1.5×1.0×0.5: 흰 몸통 + 칸마다 둥근 구멍 대신 짙은 투입구 + 색 띠(파랑 캔·초록 페트·회색 타는 쓰레기, 글자 없음)
  function trashBox() { var B = NB(), cs = [0x3f78b8, 0x4f9a5a, 0x8a8e90], i; B.box(1.5, .06, .5, 0x55585a, 0, .03, 0); B.box(1.5, .92, .48, 0xeeeeea, 0, .52, 0); B.box(1.56, .06, .54, 0xd4d4ce, 0, 1.0, 0);
    for (i = 0; i < 3; i++) { pl(B, 0x2a2c2e, (i - 1) * .5, .78, .241, .22, .14, 0); pl(B, cs[i], (i - 1) * .5, .62, .241, .4, .08, 0); } return B; }

  // 백로(シラサギ) 키 0.9
  function egret() { var B = NB(), w = 0xf4f3ee, k = 0x2a2a28, i; for (i = -1; i <= 1; i += 2) B.box(.018, .36, .018, k, i * .05, .18, 0); W.prism(B, w, 0, .34, -.18, .02, .11, .16, 5, 0, 0, .14); W.prism(B, w, 0, .5, -.04, .11, .05, .14, 5, 0, 0, .12); W.prism(B, w, 0, .62, .1, .045, .028, .24, 4, 0, 0, -.06); B.box(.055, .06, .11, w, 0, .87, .07); B.box(.02, .02, .13, 0xd8a83a, 0, .865, .18); return B; }
  // 이앙기(田植機) 2.6m: 흰·빨강 차체 + 뒤에 모판 받침(초록)
  function taue() { var B = NB(), R = 0xc23a2e, K = 0x2a2c2e, i; for (i = -1; i <= 1; i += 2) { B.cyl(.45, .45, .1, 8, K, i * .55, .4, -.35, 0, 0, H); B.cyl(.32, .32, .1, 8, K, i * .55, .3, .85, 0, 0, H); } B.box(.7, .5, 1.0, R, 0, .85, .75); B.box(.72, .08, .9, 0xe8e6de, 0, 1.14, .75); B.box(1.1, .1, 1.1, 0x9a9d9c, 0, .62, -.2); B.box(.45, .1, .42, K, 0, 1.05, -.35); B.box(.45, .45, .08, K, 0, 1.28, -.58); B.box(.05, .5, .05, K, 0, 1.3, .25, 0, -.3); B.cyl(.17, .17, .03, 7, K, 0, 1.5, .16, .5);
    B.box(1.7, .05, .95, 0xdad8d0, 0, 1.0, -1.15, 0, .85); B.surf(JRD.SURF.leaf); B.box(1.6, .08, .85, 0x7ba545, 0, 1.06, -1.13, 0, .85); B.surf(0); return B; }
  // 경운기(耕うん機) 1.7m
  function tiller() { var B = NB(), R = 0xc8382c, K = 0x2a2c2e, i; for (i = -1; i <= 1; i += 2) { B.cyl(.3, .3, .14, 7, K, i * .3, .3, .1, 0, 0, H); W.wire(B, 0x55585a, i * .2, .65, -.1, i * .3, 1.0, -.95, .035); } B.box(.4, .36, .7, R, 0, .62, .3); B.box(.3, .1, .3, 0xe8e6de, 0, .85, .3); B.box(.6, .25, .4, 0x6a6458, 0, .22, -.5); return B; }
  // 마을 게시판(掲示板): 나무 기둥 + 작은 지붕 + 초록 판 + 종이. 정면 +Z
  function board() { var B = NB(), wd = 0x5f4a38, i, cs = [0xf4f2ea, 0xf0e3a8, 0xcfe2ea, 0xf4f2ea, 0xf0c8c0]; for (i = -1; i <= 1; i += 2) B.box(.1, 1.9, .1, wd, i * .95, .95, 0); B.box(1.9, 1.0, .06, wd, 0, 1.25, 0); B.box(1.75, .86, .03, 0x4f6f58, 0, 1.25, .04); for (i = 0; i < 5; i++) pl(B, cs[i], -.65 + i * .33, 1.27 + (i % 2) * .08, .062, .24, .34, 0); B.box(2.2, .05, .4, 0x5a6268, 0, 1.93, .1, 0, .3); return B; }
  // 소화 호스 격납함(消火ホース格納箱): 빨간 상자 + 다리
  function hoseBox() { var B = NB(), R = 0xc4342a, i; for (i = -1; i <= 1; i += 2) B.box(.06, .5, .06, 0x8a8d8f, i * .24, .25, 0); B.box(.65, .85, .26, R, 0, .85, 0); B.box(.7, .04, .32, sh(R, .8), 0, 1.29, 0); pl(B, WHITE, 0, .95, .135, .42, .22, 0); pl(B, R, 0, .95, .137, .3, .05, 0); pl(B, 0x2a2a2a, .24, .75, .135, .05, .1, 0); return B; }
  // 화재 감시 망루(火の見櫓) 약 10m: 강철 다리 4 + X 가새 + 발판 + 뾰족 지붕 + 반종
  function yagura() { var B = NB(), c = 0x8f9896, h = 7.6, i, j, k, a0 = .95, a1 = .42, t = low() ? 0 : 1; function P(q, y) { var a = a0 + (a1 - a0) * y / h; return [[1, 1], [-1, 1], [-1, -1], [1, -1]][q % 4].map(function (v) { return v * a; }); }
    for (i = 0; i < 4; i++) { var p = P(i, 0), q = P(i, h); W.wire(B, c, p[0], 0, p[1], q[0], h, q[1], .09); for (j = 0; j < 4; j++) { var y0 = j * h / 4, y1 = y0 + h / 4, u = P(i, y0), v = P(i + 1, y1), u1 = P(i, y1); if (t) W.wire(B, c, u[0], y0, u[1], v[0], y1, v[1], .035); W.wire(B, c, u1[0], y1, u1[1], v[0], y1, v[1], .05); } }
    B.box(1.7, .06, 1.7, 0x7c8482, 0, h, 0); for (i = -1; i <= 1; i += 2) { B.box(1.7, .05, .05, c, 0, h + .9, i * .83); B.box(.05, .05, 1.7, c, i * .83, h + .9, 0); for (j = -1; j <= 1; j += 2) B.box(.06, 2.1, .06, c, i * .8, h + 1.05, j * .8); } W.cone(B, 0x5f7a72, 0, h + 2.05, 0, 1.45, 1.0, 4, .785); B.cyl(.13, .2, .42, 6, 0x6f6a3e, .35, h + 1.5, 0); B.box(.4, .04, .04, c, 0, h + 1.75, 0); for (k = 0; k < (t ? 14 : 0); k++) B.box(.4, .03, .03, c, 0, .4 + k * .52, .9 - k * .036); B.box(.04, h, .04, c, .2, h / 2, .7, 0, -.066); B.box(.04, h, .04, c, -.2, h / 2, .7, 0, -.066); return B; }
  function low() { var q = W.Q || JRD.Q; return !!(q && q.density < .5); }

  JRD.WI = { egret: egret, taue: taue, tiller: tiller, board: board, hoseBox: hoseBox, yagura: yagura, carStop: carStop, trashBox: trashBox, vend: vend, sign: sign, mirror: mirror, bus: bus, postbox: postbox, bike: bike, lantern: lantern, torii: torii, jizo: jizo, shrine: shrine, scare: scare, shelter: shelter, stand: stand, keitruck: keitruck, marker: marker,
    tobidashi: tobidashi, slogan: slogan, kuma: kuma, hydrant: hydrant, nobori: nobori, hinoyojin: hinoyojin, delineator: delineator, cone: cone, gasCyl: gasCyl, fumikiri: fumikiri };
})();
