// atlas.js — JRD.atlas: 일본어 간판·표지판·노면 글자를 캔버스 1장에 그려 텍스처 1장으로 쓴다(외부 파일 0).
// JRD.TexBuilder: 아틀라스 조각을 붙인 쿼드를 병합(청크당 드로콜 +1). 사용법은 docs/ATLAS.md.
(function () {
  var A = JRD.atlas = { regs: {}, size: 2048, tex: null, canvas: null }, PAD = 4;
  var FONT = '"Yu Gothic","Meiryo","MS Gothic","Hiragino Kaku Gothic ProN","Noto Sans CJK JP","IPAGothic","Malgun Gothic",sans-serif';
  var RED = '#d6232a', BLUE = '#1b4fa3', GBLUE = '#1f55a5', GGREEN = '#0f7a4a', YEL = '#f4c81e', WH = '#f6f6f0', BK = '#1a1a1a', LY = '#e9b824';
  var L = [];   // [name, w, h, drawFn]
  function reg(n, w, h, f) { L.push([n, w, h, f]); }
  // 글자: 폭에 맞춰 줄임. al: 'center'|'left'|'right'
  function tx(c, s, x, y, px, col, maxW, al, wt) {
    c.font = (wt || 'bold') + ' ' + px + 'px ' + FONT; c.textAlign = al || 'center'; c.textBaseline = 'middle'; c.fillStyle = col;
    var m = c.measureText(s).width; if (maxW && m > maxW) { c.save(); c.translate(x, y); c.scale(maxW / m, 1); c.fillText(s, 0, 0); c.restore(); } else c.fillText(s, x, y);
  }
  function vtx(c, s, x, y0, y1, px, col) { // 세로쓰기(ー 는 돌린다)
    var n = s.length, st = (y1 - y0) / n, i; px = Math.min(px, st * .96);
    for (i = 0; i < n; i++) { var ch = s[i], cy = y0 + st * (i + .5); if (ch === 'ー' || ch === '〜') { c.save(); c.translate(x, cy); c.rotate(Math.PI / 2); tx(c, ch, 0, 0, px, col); c.restore(); } else tx(c, ch, x, cy, px, col); }
  }
  function bg(c, w, h, col) { c.fillStyle = col; c.fillRect(-PAD, -PAD, w + 2 * PAD, h + 2 * PAD); }
  function arrow(c, x, y, len, ang, lw, col) { c.save(); c.translate(x, y); c.rotate(ang); c.strokeStyle = c.fillStyle = col; c.lineWidth = lw; c.lineCap = 'butt';
    c.beginPath(); c.moveTo(0, len / 2); c.lineTo(0, -len / 2 + lw * 1.4); c.stroke(); c.beginPath(); c.moveTo(0, -len / 2); c.lineTo(lw * 1.6, -len / 2 + lw * 2.2); c.lineTo(-lw * 1.6, -len / 2 + lw * 2.2); c.closePath(); c.fill(); c.restore(); }
  // ── 가게 간판(v2.9) ── 이름마다 그림 3벌(n, n~1, n~2). TexBuilder 가 놓이는 자리로 골라, 같은 업종이 이어져도 다른 가게로 보인다. 상호는 모두 지어낸 흔한 말이다.
  var MIN = '"Yu Mincho","MS PMincho","Hiragino Mincho ProN","Noto Serif CJK JP","IPAPMincho",serif';
  var SHOP = {   // 이름: [아이콘, 바탕색 3벌, 글자색 3벌, 작은 글, 상호 3개, 붓글씨풍 1]
    kusuri: ['cross', ['#ffffff', '#1f7f4e', '#fdf6e4'], ['#cf2a2c', '#ffffff', '#1f7f4e'], '処方せん受付', ['みどり', 'さくら', '桜台']], ramen: ['bowl', ['#b9261d', '#1d1a19', '#f6ead0'], ['#ffe7a0', '#f2c14a', '#b9261d'], '自家製麺', ['一番星', '山ちゃん', '麺屋みなと'], 1],
    soba: ['bowl', ['#26284e', '#efe6d2', '#4a3626'], ['#f3ecd9', '#2a2622', '#f3ecd9'], '手打ち', ['山川庵', '藤の家', '川辺屋'], 1], sushi: ['fish', ['#efe7d4', '#1d2a4a', '#7a2320'], ['#1d1a18', '#f3ecd9', '#f6ead0'], '出前承ります', ['浜の家', '富士見', '魚よし'], 1],
    kissa: ['cup', ['#4b2f1e', '#efe2c6', '#23402f'], ['#efd9ab', '#4b2f1e', '#efe2c6'], 'COFFEE & TOAST', ['こもれび', '珈琲館 森', 'ひだまり']], hon: ['book', ['#1f4f97', '#f4f1e6', '#7a2b2b'], ['#ffffff', '#1f4f97', '#f7ecd2'], '新刊・文庫・コミック', ['みどり書店', '桜台書房', 'ふたば']],
    riyo: ['pole', ['#ffffff', '#1c3f7d', '#e8eef2'], ['#1c3f7d', '#ffffff', '#b32a2a'], 'HAIR SALON', ['やまだ', 'スズラン', 'みなみ']], clean: ['shirt', ['#e6f2f8', '#2478b4', '#fff7d9'], ['#1e6fa8', '#ffffff', '#1e6fa8'], '朝10時→夕方5時', ['白ゆり', 'しろくま', 'わかば']],
    yaoya: ['leaf', ['#2c8246', '#f7f3df', '#e6b32e'], ['#ffffff', '#2c8246', '#23502f'], '産地直送', ['八百竹', '畑の里', '丸三']], niku: ['flag', ['#fffaf2', '#a8231e', '#2a1f1c'], ['#b3261f', '#fff3e0', '#f2c9a0'], '手作りコロッケ', ['肉のおおの', '高橋', 'まる福']], sakana: ['fish', ['#1f4c86', '#f2f6f8', '#14354f'], ['#ffffff', '#1f4c86', '#bfe0ee'], '本日入荷', ['魚よし', '浜田', '港屋']],
    pan: ['bread', ['#efdcb4', '#6e4526', '#f8f3e8'], ['#6e4526', '#f8e7c4', '#b0622a'], '焼きたて', ['こむぎ', '森のパン', 'ひばり']], hana: ['flower', ['#f8e6ea', '#2f5a45', '#fffdf6'], ['#ae3a66', '#f7e3ea', '#2f5a45'], 'FLOWER', ['すみれ', 'はなみずき', 'れんげ']], kome: ['leaf', ['#efe7d4', '#6e4526', '#f7f3df'], ['#1d1a18', '#f8e7c4', '#23502f'], '精米したて', ['山川', '田中', '稲穂']],
    izakaya: ['lantern', ['#241d1a', '#8e231d', '#efe3c8'], ['#f0c964', '#fbeccb', '#241d1a'], '焼鳥・地酒', ['たぬき', '五右衛門', '赤ちょうちん'], 1], yakiniku: ['flame', ['#171514', '#8e231d', '#f3e7cd'], ['#e2492f', '#ffe08a', '#8e231d'], '炭火', ['炎', '大門', '牛若'], 1], shika: ['tooth', ['#ffffff', '#2c8a8c', '#eaf5f4'], ['#26807f', '#ffffff', '#2f5f8c'], '予約制 1F受付', ['ひまわり', '桜台', 'あおば']],
    fudosan: ['house', ['#f0c227', '#ffffff', '#1c3f7d'], ['#1c1a18', '#b32a2a', '#ffffff'], '賃貸・売買・管理', ['緑川ホーム', '桜台住宅', 'まちの']], juku: ['pen', ['#1f4f97', '#f0c227', '#ffffff'], ['#ffe663', '#1c3f7d', '#b32a2a'], '小・中・高 無料体験', ['桜台ゼミ', '青空', '山手']], hotel: ['moon', ['#30264a', '#efe6d2', '#14354f'], ['#ecd9ab', '#5a4526', '#f3ecd9'], 'HOTEL', ['桜台', 'みなと', '緑川']],
    karaoke: ['mic', ['#d43a2c', '#2c2a6c', '#f4c22e'], ['#fff19a', '#ff8fc4', '#a8231e'], '朝5時まで', ['歌ごえ', '歌の森', 'メロディ']], laundry: ['shirt', ['#e6f2f8', '#1f5aa0', '#ffffff'], ['#1f5aa0', '#ffffff', '#2c8a8c'], '24時間', ['しゃぼん', 'あわあわ', 'ふわり']], denki: ['bolt', ['#ffffff', '#1c3f7d', '#f0c227'], ['#d96f1c', '#ffffff', '#a8231e'], '修理・工事', ['街の', 'まつもと', 'ひかり']], megane: ['glasses', ['#ffffff', '#1f1f22', '#2c6f73'], ['#232326', '#ffffff', '#ffffff'], 'OPTICAL', ['みるみる', '光学', 'レンズ工房']],
    '100': ['', ['#f0c227', '#ffffff', '#d43a2c'], ['#c42a26', '#d43a2c', '#fff6c8'], 'なんでも揃う', ['', '', '']], drug: ['cross', ['#d43a2c', '#1f5aa0', '#fff4c4'], ['#ffffff', '#ffe663', '#c42a26'], '化粧品・日用品・食品', ['', '', '']], shokudo: ['bowl', ['#efe3c8', '#7a2320', '#2f4a3a'], ['#7a2320', '#f6ead0', '#f3ecd9'], '日替わり定食', ['みなと', 'おふくろ', '三福'], 1], sake: ['lantern', ['#efe7d4', '#1d2a4a', '#5b1f1c'], ['#7a2320', '#f3ecd9', '#f3ddb0'], '地酒・焼酎', ['山川', '丸三', '升屋'], 1],
    mahjong: ['', ['#1f5f3a', '#f2ecd9', '#26284e'], ['#ffffff', '#1f5f3a', '#f0c964'], '', ['東風', '南荘', '平和']], eikaiwa: ['book', ['#1f4f97', '#ffffff', '#b32a2a'], ['#ffffff', '#1f4f97', '#ffffff'], 'ENGLISH', ['', '', '']], shichi: ['', ['#1c3f7d', '#b32a2a', '#f4f1e6'], ['#ffffff', '#ffffff', '#b32a2a'], '高価買取', ['', '', '']], seikotsu: ['cross', ['#eaf4e6', '#2c8246', '#ffffff'], ['#2c8246', '#ffffff', '#1f5aa0'], '保険取扱', ['', '', '']],
    ganka: ['glasses', ['#ffffff', '#2478b4', '#eaf3f8'], ['#1e6fa8', '#ffffff', '#26807f'], '診療中', ['', '', '']], igo: ['', ['#efe7d4', '#4a3626', '#ffffff'], ['#1d1a18', '#f3ecd9', '#1d1a18'], '初心者歓迎', ['', '', ''], 1], snack: ['moon', ['#4d1c40', '#1c1a2c', '#efe0e8'], ['#ffc9e4', '#c9a6f0', '#7a2450'], '', ['', '', '']], bar: ['cup', ['#1a1817', '#3a1c1c', '#e9dfc9'], ['#ecc968', '#f3ddb0', '#3a1c1c'], 'WHISKY', ['', '', '']],
    uranai: ['moon', ['#33204c', '#1c1a2c', '#f0e6f4'], ['#f0c964', '#c9a6f0', '#33204c'], '手相・タロット', ['', '', '']], manga: ['book', ['#f0c227', '#d43a2c', '#ffffff'], ['#c42a26', '#fff19a', '#1f4f97'], '24時間', ['', '', '']] };
  function pathFill(c, a, col) { c.fillStyle = col; c.beginPath(); for (var i = 0; i < a.length; i += 2) c[i ? 'lineTo' : 'moveTo'](a[i], a[i + 1]); c.closePath(); c.fill(); }
  // 아이콘: 가운데 (x,y), 크기 r. f 그림색, b 바탕색
  function icon(c, k, x, y, r, f, b) { var i; c.save(); c.translate(x, y); c.scale(r, r); c.fillStyle = c.strokeStyle = f; c.lineWidth = .16; c.lineCap = c.lineJoin = 'round'; function el(X, Y, A, B, col) { c.fillStyle = col || f; c.beginPath(); c.ellipse(X, Y, A, B, 0, 0, 7); c.fill(); } function rc(X, Y, W, H, col) { c.fillStyle = col || f; c.fillRect(X, Y, W, H); } function ln(a) { c.beginPath(); for (var j = 0; j < a.length; j += 2) c[j ? 'lineTo' : 'moveTo'](a[j], a[j + 1]); c.stroke(); }
    if (k === 'cross') { rc(-.28, -.85, .56, 1.7); rc(-.85, -.28, 1.7, .56); } else if (k === 'bowl') { c.beginPath(); c.arc(0, -.05, .85, 0, Math.PI); c.fill(); rc(-.4, .72, .8, .16); for (i = -1; i < 2; i++) { c.lineWidth = .11; c.beginPath(); c.moveTo(i * .4, -.3); c.quadraticCurveTo(i * .4 + .2, -.55, i * .4, -.85); c.stroke(); } }
    else if (k === 'fish') { el(-.12, 0, .68, .4); pathFill(c, [.45, 0, .95, -.42, .95, .42], f); el(-.45, -.08, .09, .09, b); } else if (k === 'cup') { pathFill(c, [-.75, -.35, .45, -.35, .3, .7, -.6, .7], f); c.beginPath(); c.arc(.5, .05, .3, -1.4, 1.5); c.stroke(); c.lineWidth = .1; ln([-.35, -.6, -.35, -.9]); ln([.05, -.6, .05, -.9]); }
    else if (k === 'book') { pathFill(c, [-.9, -.55, -.08, -.35, -.08, .7, -.9, .45], f); pathFill(c, [.9, -.55, .08, -.35, .08, .7, .9, .45], f); } else if (k === 'pole') { rc(-.3, -.9, .6, 1.8, '#fff'); c.save(); c.beginPath(); c.rect(-.3, -.9, .6, 1.8); c.clip(); for (i = -3; i < 4; i++) { c.lineWidth = .17; c.strokeStyle = i & 1 ? '#c42a2a' : '#1f4f97'; ln([-.5, i * .42 + .3, .5, i * .42 - .3]); } c.restore(); }
    else if (k === 'shirt') pathFill(c, [-.35, -.75, .35, -.75, .95, -.35, .7, .05, .5, -.08, .5, .8, -.5, .8, -.5, -.08, -.7, .05, -.95, -.35], f); else if (k === 'leaf') { c.rotate(.6); el(0, 0, .42, .85); c.strokeStyle = b; c.lineWidth = .08; ln([0, -.6, 0, .85]); } else if (k === 'flag') { rc(-.8, -.6, 1.6, 1.1); rc(-.8, .5, .14, .4); }
    else if (k === 'bread') { el(0, .1, .9, .55); c.strokeStyle = b; c.lineWidth = .12; ln([-.4, -.2, -.2, .3]); ln([0, -.25, .2, .3]); ln([.4, -.2, .55, .2]); } else if (k === 'flower') { for (i = 0; i < 5; i++) el(Math.cos(i * 1.257 - 1.57) * .5, Math.sin(i * 1.257 - 1.57) * .5, .38, .38); el(0, 0, .24, .24, b); } else if (k === 'lantern') { el(0, 0, .62, .78); rc(-.34, -.92, .68, .16); rc(-.34, .76, .68, .16); c.strokeStyle = b; c.lineWidth = .06; for (i = -2; i < 3; i++) ln([-.6, i * .26, .6, i * .26]); }
    else if (k === 'flame') { c.beginPath(); c.moveTo(0, -.95); c.bezierCurveTo(.2, -.4, .8, -.2, .65, .4); c.bezierCurveTo(.5, .95, -.5, .95, -.65, .4); c.bezierCurveTo(-.75, 0, -.35, -.1, -.35, -.45); c.bezierCurveTo(-.1, -.35, .05, -.6, 0, -.95); c.fill(); el(0, .5, .26, .32, b); } else if (k === 'tooth') { c.beginPath(); c.moveTo(-.65, -.5); c.quadraticCurveTo(-.35, -.95, 0, -.68); c.quadraticCurveTo(.35, -.95, .65, -.5); c.quadraticCurveTo(.75, 0, .4, .85); c.quadraticCurveTo(.15, .85, .12, .25); c.quadraticCurveTo(0, .05, -.12, .25); c.quadraticCurveTo(-.15, .85, -.4, .85); c.quadraticCurveTo(-.75, 0, -.65, -.5); c.fill(); }
    else if (k === 'house') { pathFill(c, [0, -.85, .95, -.05, .65, -.05, .65, .8, -.65, .8, -.65, -.05, -.95, -.05], f); rc(-.18, .2, .36, .6, b); } else if (k === 'pen') { c.rotate(.75); rc(-.2, -.9, .4, 1.3); pathFill(c, [-.2, .5, .2, .5, 0, .95], f); } else if (k === 'moon') { el(0, 0, .8, .8); el(.35, -.2, .68, .68, b); }
    else if (k === 'mic') { el(0, -.4, .4, .46); rc(-.07, .3, .14, .5); rc(-.35, .76, .7, .13); c.lineWidth = .12; c.beginPath(); c.arc(0, -.25, .6, .3, 2.84); c.stroke(); } else if (k === 'bolt') pathFill(c, [.2, -.95, -.6, .15, -.05, .15, -.2, .95, .6, -.2, .05, -.2], f); else if (k === 'glasses') { c.beginPath(); c.arc(-.5, 0, .38, 0, 7); c.moveTo(.88, 0); c.arc(.5, 0, .38, 0, 7); c.stroke(); ln([-.12, -.05, .12, -.05]); } c.restore(); }
  // 판의 질감: 안쪽 조명으로 가운데가 밝고, 테두리 틀과 이음매, 아래쪽 빗물 때
  function board(c, w, h, base, lit, seams) { bg(c, w, h, base); var G = c.createLinearGradient(0, 0, 0, h); if (lit) { G.addColorStop(0, 'rgba(0,0,0,.10)'); G.addColorStop(.3, 'rgba(255,255,255,.12)'); G.addColorStop(.7, 'rgba(255,255,255,.07)'); G.addColorStop(1, 'rgba(0,0,0,.14)'); } else { G.addColorStop(0, 'rgba(255,255,255,.07)'); G.addColorStop(1, 'rgba(0,0,0,.13)'); } c.fillStyle = G; c.fillRect(-PAD, -PAD, w + 2 * PAD, h + 2 * PAD); for (var i = 1; i < seams; i++) { c.fillStyle = 'rgba(0,0,0,.13)'; if (w > h) c.fillRect(w * i / seams, 0, 1.2, h); else c.fillRect(0, h * i / seams, w, 1.2); } }
  function rim(c, w, h, col, t) { c.strokeStyle = col; c.lineWidth = t; c.strokeRect(t / 2, t / 2, w - t, h - t); }
  function fnt(on, f) { if (!on) return f(); var o = FONT; FONT = MIN; f(); FONT = o; }
  function shopH(n, s, v, w, h) { return function (c) { var K = SHOP[n], b = K[1][v], f = K[2][v], sn = K[4][v], sub = K[3]; board(c, w, h, b, v !== 1, 3);
      if (v === 0) { var x0 = K[0] ? h * 1.02 : h * .16; if (K[0]) { c.fillStyle = f; c.beginPath(); c.arc(h * .54, h * .5, h * .37, 0, 7); c.fill(); icon(c, K[0], h * .54, h * .5, h * .25, b, f); } if (sn) tx(c, sn, x0, h * .17, h * .17, f, w * .5, 'left'); fnt(K[5], function () { tx(c, s, x0, h * (sn ? .54 : .46), h * (sn ? .47 : .56), f, w - x0 - h * .15, 'left'); }); if (sub) tx(c, sub, x0, h * .89, h * .13, f, w * .6, 'left', 'normal'); }
      else if (v === 1) { c.fillStyle = f; c.fillRect(-PAD, h * .8, w + 2 * PAD, h * .05); fnt(K[5], function () { tx(c, s, w / 2, h * .43, h * .56, f, w * .66); }); if (K[0]) { icon(c, K[0], h * .42, h * .42, h * .24, f, b); icon(c, K[0], w - h * .42, h * .42, h * .24, f, b); } tx(c, (sn ? sn + '　' : '') + sub, w / 2, h * .925, h * .12, f, w * .8, 'center', 'normal'); }
      else { c.fillStyle = f; c.fillRect(-PAD, -PAD, h * .95 + PAD, h + 2 * PAD); if (K[0]) icon(c, K[0], h * .475, h * .42, h * .28, b, f); tx(c, K[0] ? sub : '¥100', h * .475, h * (K[0] ? .86 : .5), h * (K[0] ? .11 : .32), b, h * .84, 'center', K[0] ? 'normal' : undefined); fnt(K[5], function () { tx(c, s, h * 1.1 + (w - h * 1.2) / 2, h * (sn ? .6 : .5), h * .56, f, w - h * 1.4); }); if (sn) tx(c, '〜 ' + sn + ' 〜', h * 1.1 + (w - h * 1.2) / 2, h * .17, h * .16, f, w * .5, 'center', 'normal'); }
      rim(c, w, h, 'rgba(20,22,24,.55)', 2.5); }; }
  function shopV(n, s, v, w, h) { return function (c) { var K = SHOP[n], b = K[1][v], f = K[2][v], sn = K[4][v], sub = K[3], y0 = h * .04, y1 = h * .96, fl = (n.length * 3 + v * 2) % 6 + 2, W2 = w * .82; board(c, w, h, b, 1, 4);
      if (K[0] && v !== 1) { y0 = w * 1.02; c.fillStyle = f; c.beginPath(); c.arc(w / 2, w * .54, w * .37, 0, 7); c.fill(); icon(c, K[0], w / 2, w * .54, w * .25, b, f); }
      if (v === 0) { y1 = h - w * .62; c.fillStyle = f; c.fillRect(-PAD, y1, w + 2 * PAD, w * .62 + PAD); tx(c, fl + 'F', w / 2, y1 + w * .33, w * .46, b); y1 -= h * .015; }
      else if (v === 1) { c.fillStyle = f; c.fillRect(-PAD, -PAD, w + 2 * PAD, h * .1 + PAD); if (K[0]) icon(c, K[0], w / 2, h * .05, h * .036, b, f); y0 = h * .12; c.fillRect(-PAD, h * .935, w + 2 * PAD, h * .065 + PAD); tx(c, '▲ ' + fl + '階', w / 2, h * .968, h * .04, b, w * .8); y1 = h * .92; }
      else { c.strokeStyle = f; c.lineWidth = w * .035; c.strokeRect(w * .07, w * .07, w * .86, h - w * .14); y1 = h * .95; }
      var side = (sn || sub) && s.length > 1 && s !== 'BAR'; fnt(K[5], function () { vtx(c, s, w * (side ? v === 2 ? .435 : .42 : .5), y0, y1, W2 * (side ? v === 2 ? .76 : .86 : 1), f); }); if (side) { var t = sn || sub, m = Math.min(w * .19, (y1 - y0) * .8 / t.length); if (!/^[A-Z ]+$/.test(t)) vtx(c, t, w * (v === 2 ? .82 : .87), y0 + h * .02, y0 + h * .02 + m * 1.12 * t.length, m, f); }
      rim(c, w, h, 'rgba(20,22,24,.6)', 2.5); }; }
  // ── 가로 간판 / 세로 간판 ──
  function H(n, s, b, f, o) { o = o || {}; var K = n.slice(2), v; if (SHOP[K]) { for (v = 0; v < 3; v++) reg(n + (v ? '~' + v : ''), 304, 76, shopH(K, s, v, 304, 76)); return; } reg(n, o.w || 256, o.h || 64, function (c, w, h) { bg(c, w, h, b);
    if (o.stripe) { c.fillStyle = o.stripe; c.fillRect(-PAD, h * .8, w + 2 * PAD, h * .2 + PAD); if (o.stripe2) { c.fillStyle = o.stripe2; c.fillRect(-PAD, -PAD, w + 2 * PAD, h * .14 + PAD); } }
    if (o.bd) { c.strokeStyle = o.bd; c.lineWidth = h * .07; c.strokeRect(h * .06, h * .06, w - h * .12, h - h * .12); }
    var cy = o.sub ? h * .4 : o.stripe ? h * .46 : h * .52; tx(c, s, w / 2, cy, h * (o.sub ? .52 : .66), f, w * .9);
    if (o.sub) tx(c, o.sub, w / 2, h * .82, h * .2, f, w * .9, 'center', 'normal'); }); }
  function V(n, s, b, f, o) { o = o || {}; var K = n.slice(2), v; if (n[0] === 'v' && SHOP[K]) { for (v = 0; v < 3; v++) reg(n + (v ? '~' + v : ''), 80, 320, shopV(K, s, v, 80, 320)); return; } reg(n, o.w || 64, o.h || 256, function (c, w, h) { bg(c, w, h, b);
    if (o.bd) { c.strokeStyle = o.bd; c.lineWidth = w * .07; c.strokeRect(w * .06, w * .06, w - w * .12, h - w * .12); }
    if (o.cap) { c.fillStyle = o.cap; c.fillRect(-PAD, -PAD, w + 2 * PAD, h * .1 + PAD); c.fillRect(-PAD, h * .9, w + 2 * PAD, h * .1 + PAD); }
    vtx(c, s, w / 2, h * (o.cap ? .13 : .05), h * (o.cap ? .87 : .95), w * .78, f); }); }
  // ── 규제·경계 표지 ──
  function lim(n) { reg('lim' + n, 144, 144, function (c, w, h) { bg(c, w, h, WH); c.strokeStyle = RED; c.lineWidth = w * .13; c.beginPath(); c.arc(w / 2, h / 2, w * .43, 0, 7); c.stroke(); tx(c, '' + n, w / 2, h * .53, h * .5, BLUE, w * .56); }); }
  function warn(n, f) { reg(n, 144, 144, function (c, w, h) { bg(c, w, h, YEL); c.strokeStyle = BK; c.lineWidth = 5; c.beginPath(); c.moveTo(w / 2, 9); c.lineTo(w - 9, h / 2); c.lineTo(w / 2, h - 9); c.lineTo(9, h / 2); c.closePath(); c.stroke(); f(c, w, h); }); }
  function defs() {
    [30, 40, 50, 60, 80].forEach(lim);
    reg('stop', 144, 144, function (c, w, h) { bg(c, w, h, RED); c.strokeStyle = WH; c.lineWidth = 7; c.beginPath(); c.moveTo(12, 6); c.lineTo(w - 12, 6); c.lineTo(w / 2, h - 10); c.closePath(); c.stroke(); tx(c, '止まれ', w / 2, h * .3, h * .27, WH, w * .62); tx(c, 'STOP', w / 2, h * .53, h * .13, WH, w * .3); });
    reg('slow', 144, 144, function (c, w, h) { bg(c, w, h, WH); c.strokeStyle = RED; c.lineWidth = 16; c.beginPath(); c.moveTo(4, 2); c.lineTo(w - 4, 2); c.lineTo(w / 2, h - 2); c.closePath(); c.stroke(); tx(c, '徐行', w / 2, h * .3, h * .26, BLUE, w * .5); tx(c, 'SLOW', w / 2, h * .52, h * .12, BLUE, w * .3); });
    reg('noentry', 144, 144, function (c, w, h) { bg(c, w, h, RED); c.fillStyle = WH; c.fillRect(w * .16, h * .41, w * .68, h * .18); });
    reg('noparking', 144, 144, function (c, w, h) { bg(c, w, h, BLUE); c.strokeStyle = RED; c.lineWidth = w * .12; c.beginPath(); c.arc(w / 2, h / 2, w * .43, 0, 7); c.stroke(); c.beginPath(); c.moveTo(w * .2, h * .2); c.lineTo(w * .8, h * .8); c.stroke(); });
    reg('keepL', 144, 144, function (c, w, h) { bg(c, w, h, BLUE); arrow(c, w / 2, h / 2, w * .62, -2.2, w * .11, WH); });
    reg('ahead', 144, 144, function (c, w, h) { bg(c, w, h, BLUE); arrow(c, w / 2, h / 2, w * .66, 0, w * .11, WH); });
    warn('warnCurveL', function (c, w, h) { c.strokeStyle = BK; c.lineWidth = 13; c.beginPath(); c.moveTo(w * .6, h * .76); c.quadraticCurveTo(w * .6, h * .4, w * .36, h * .36); c.stroke(); c.fillStyle = BK; c.beginPath(); c.moveTo(w * .24, h * .36); c.lineTo(w * .42, h * .24); c.lineTo(w * .42, h * .48); c.fill(); });
    warn('warnCurveR', function (c, w, h) { c.strokeStyle = BK; c.lineWidth = 13; c.beginPath(); c.moveTo(w * .4, h * .76); c.quadraticCurveTo(w * .4, h * .4, w * .64, h * .36); c.stroke(); c.fillStyle = BK; c.beginPath(); c.moveTo(w * .76, h * .36); c.lineTo(w * .58, h * .24); c.lineTo(w * .58, h * .48); c.fill(); });
    warn('warnExcl', function (c, w, h) { tx(c, '!', w / 2, h * .52, h * .56, BK); });
    warn('warnSignal', function (c, w, h) { c.fillStyle = BK; c.fillRect(w * .26, h * .4, w * .48, h * .2); ['#2aa86a', '#f2c230', '#e03a30'].forEach(function (k, i) { c.fillStyle = k; c.beginPath(); c.arc(w * (.34 + i * .16), h * .5, w * .06, 0, 7); c.fill(); }); });
    warn('warnRail', function (c, w, h) { c.fillStyle = BK; c.fillRect(w * .3, h * .36, w * .4, h * .26); c.fillRect(w * .36, h * .28, w * .28, h * .1); c.fillStyle = YEL; c.fillRect(w * .35, h * .4, w * .12, h * .1); c.fillRect(w * .53, h * .4, w * .12, h * .1); c.fillStyle = BK; c.beginPath(); c.arc(w * .38, h * .66, w * .05, 0, 7); c.arc(w * .62, h * .66, w * .05, 0, 7); c.fill(); });
    reg('xwalk', 144, 144, function (c, w, h) { bg(c, w, h, BLUE); c.fillStyle = WH; c.beginPath(); c.moveTo(w * .5, h * .14); c.lineTo(w * .86, h * .86); c.lineTo(w * .14, h * .86); c.closePath(); c.fill(); c.fillStyle = BLUE; c.beginPath(); c.arc(w * .5, h * .42, w * .055, 0, 7); c.fill(); c.strokeStyle = BLUE; c.lineWidth = 8; c.lineCap = 'round';
      c.beginPath(); c.moveTo(w * .5, h * .5); c.lineTo(w * .5, h * .66); c.lineTo(w * .4, h * .8); c.moveTo(w * .5, h * .66); c.lineTo(w * .6, h * .8); c.moveTo(w * .4, h * .58); c.lineTo(w * .6, h * .58); c.stroke(); });
    reg('oneway', 320, 100, function (c, w, h) { bg(c, w, h, BLUE); c.save(); arrow(c, w / 2, h / 2, w * .84, -Math.PI / 2, h * .3, WH); c.restore(); tx(c, '一方通行', w * .56, h / 2, h * .2, BLUE, w * .4); });
    reg('route', 144, 144, function (c, w, h) { bg(c, w, h, GBLUE); tx(c, '国道', w / 2, h * .24, h * .2, WH); tx(c, '7', w / 2, h * .56, h * .46, WH); tx(c, 'ROUTE', w / 2, h * .86, h * .1, WH); });
    reg('hydrant', 144, 144, function (c, w, h) { bg(c, w, h, RED); c.strokeStyle = WH; c.lineWidth = 5; c.beginPath(); c.arc(w / 2, h / 2, w * .44, 0, 7); c.stroke(); tx(c, '消火栓', w / 2, h * .52, h * .26, WH, w * .7); });
    reg('busDisc', 144, 144, function (c, w, h) { bg(c, w, h, WH); c.strokeStyle = '#d2562a'; c.lineWidth = w * .1; c.beginPath(); c.arc(w / 2, h / 2, w * .44, 0, 7); c.stroke(); tx(c, 'バス', w / 2, h * .36, h * .22, '#d2562a'); tx(c, '桜台', w / 2, h * .62, h * .22, BK); });
    reg('busTime', 96, 160, function (c, w, h) { bg(c, w, h, WH); c.fillStyle = '#d2562a'; c.fillRect(0, 0, w, h * .16); tx(c, '時刻表', w / 2, h * .09, h * .1, WH); c.fillStyle = '#888'; for (var i = 0; i < 9; i++) c.fillRect(w * .1, h * (.24 + i * .08), w * (.5 + (i * 37 % 30) / 100), 3); });
    // 안내 표지(청색 일반도로 / 녹색 고속도로)
    function guide(n, col, rows, title) { reg(n, 360, 180, function (c, w, h) { bg(c, w, h, col); c.strokeStyle = WH; c.lineWidth = 6; c.strokeRect(8, 8, w - 16, h - 16); var y0 = title ? h * .3 : h * .08, rh = (h * .92 - y0) / rows.length;
      if (title) { tx(c, title[0], w / 2, h * .16, h * .15, WH, w * .8); if (title[1]) tx(c, title[1], w / 2, h * .27, h * .07, WH, w * .8, 'center', 'normal'); }
      rows.forEach(function (r, i) { var cy = y0 + rh * (i + .5); if (r[0] != null) arrow(c, w * .13, cy, rh * .8, r[0], rh * .16, WH); tx(c, r[1], w * .25, cy - rh * .12, rh * .56, WH, w * .5, 'left'); tx(c, r[2], w * .25, cy + rh * .32, rh * .2, WH, w * .5, 'left', 'normal'); if (r[3]) tx(c, r[3], w * .93, cy, rh * .5, WH, w * .2, 'right'); }); }); }
    guide('guideA', GBLUE, [[0, '緑川市街', 'Midorikawa'], [-1.5708, '桜台駅', 'Sakuradai Sta.'], [1.5708, '山手', 'Yamate']]);
    guide('guideB', GBLUE, [[null, '緑川', 'Midorikawa', '12km'], [null, '桜台', 'Sakuradai', '5km'], [null, '山手', 'Yamate', '2km']]);
    guide('guideC', GGREEN, [[.6, '緑川・桜台', 'Midorikawa  Sakuradai']], ['高速入口', 'EXPRESSWAY ENTRANCE']);
    guide('guideD', GGREEN, [[0, '緑川', 'Midorikawa', '8km'], [.9, '桜台出口', 'Sakuradai EXIT', '1km']]);
    reg('riverName', 320, 100, function (c, w, h) { bg(c, w, h, WH); c.strokeStyle = GBLUE; c.lineWidth = 6; c.strokeRect(5, 5, w - 10, h - 10); tx(c, '緑川', w / 2, h * .4, h * .5, GBLUE); tx(c, 'Midori River', w / 2, h * .8, h * .18, GBLUE, w * .8, 'center', 'normal'); });
    reg('xname1', 320, 100, function (c, w, h) { bg(c, w, h, WH); tx(c, '桜台一丁目', w / 2, h * .4, h * .46, GBLUE, w * .9); tx(c, 'Sakuradai 1', w / 2, h * .8, h * .2, GBLUE, w * .8, 'center', 'normal'); });
    reg('xname2', 320, 100, function (c, w, h) { bg(c, w, h, WH); tx(c, '緑川駅前', w / 2, h * .4, h * .46, GBLUE, w * .9); tx(c, 'Midorikawa Sta.', w / 2, h * .8, h * .2, GBLUE, w * .8, 'center', 'normal'); });
    reg('station', 448, 160, function (c, w, h) { bg(c, w, h, WH); c.fillStyle = '#2f8f4a'; c.fillRect(-PAD, h * .72, w + 2 * PAD, h * .1); tx(c, 'さくらだい', w / 2, h * .26, h * .34, BK, w * .8); tx(c, '桜台', w / 2, h * .57, h * .18, BK); tx(c, 'Sakuradai', w / 2, h * .9, h * .12, BK, w * .5, 'center', 'normal'); tx(c, '◀ みどりがわ', w * .04, h * .9, h * .1, '#555', w * .28, 'left', 'normal'); tx(c, 'やまて ▶', w * .96, h * .9, h * .1, '#555', w * .28, 'right', 'normal'); });
    // 가로 간판
    H('h_sake', '酒・たばこ', '#f3efe2', '#7a1f1a', { bd: '#7a1f1a' }); H('h_kusuri', 'くすり', '#fff', '#d6232a', { stripe: '#2f8f4a' }); H('h_ramen', 'ラーメン', '#c8281e', '#ffe9a0');
    H('h_soba', 'そば・うどん', '#2b2a55', '#f3efe2'); H('h_sushi', '寿司', '#f3efe2', '#1a1a1a', { bd: '#1a1a1a' }); H('h_kissa', '喫茶', '#5a3a22', '#f0dcae', { sub: 'COFFEE' });
    H('h_hon', '本', '#1f55a5', '#fff', { sub: 'BOOKS' }); H('h_riyo', '理容', '#fff', '#1b4fa3', { stripe: '#d6232a', stripe2: '#1b4fa3' }); H('h_clean', 'クリーニング', '#e9f4fb', '#1f7fbf');
    H('h_yaoya', '青果', '#2f8f4a', '#fff'); H('h_niku', '精肉', '#fff', '#c8281e', { bd: '#c8281e' }); H('h_sakana', '鮮魚', '#1f55a5', '#fff'); H('h_pan', 'パン', '#f0dcae', '#7a4a1f', { sub: 'BAKERY' });
    H('h_hana', '生花', '#fbe6ee', '#c03a6a'); H('h_kome', '米', '#f3efe2', '#1a1a1a', { bd: '#b08a3a' }); H('h_izakaya', '居酒屋', '#2a2320', '#f6d87a'); H('h_yakiniku', '焼肉', '#1a1a1a', '#e9452c');
    H('h_shika', '歯科', '#fff', '#2a8f8f', { sub: 'DENTAL CLINIC' }); H('h_fudosan', '不動産', '#f4c81e', '#1a1a1a'); H('h_juku', '学習塾', '#1f55a5', '#ffe24a'); H('h_koban', '交番', '#f6f6f0', '#1a1a1a', { sub: 'KOBAN' });
    H('h_yubin', '〒 郵便局', '#f6f6f0', '#d6232a', { stripe: '#d6232a' }); H('h_ginko', '緑川銀行', '#0f5a3a', '#fff'); H('h_hotel', 'ホテル', '#3a2a55', '#f0dcae', { sub: 'HOTEL' }); H('h_karaoke', 'カラオケ', '#e9452c', '#fff36a');
    H('h_laundry', 'コインランドリー', '#e9f4fb', '#1f55a5'); H('h_denki', 'でんき', '#fff', '#e07a1e', { stripe: '#e07a1e' }); H('h_megane', 'メガネ', '#fff', '#2a2a2a', { bd: '#2a2a2a' }); H('h_100', '100円ショップ', '#f4c81e', '#d6232a');
    H('h_drug', 'ドラッグストア', '#e9452c', '#fff'); H('h_parking', 'P 駐車場', '#1f55a5', '#fff'); H('h_tsuki', '月極駐車場', '#f6f6f0', '#1a1a1a', { bd: '#2f8f4a' }); H('h_chokubai', '農産物直売所', '#f3efe2', '#2f6a2a', { bd: '#2f6a2a' });
    H('h_shokudo', '食堂', '#f3efe2', '#7a1f1a'); H('h_tabako', 'たばこ', '#d6232a', '#fff', { w: 200 }); H('h_open', '営業中', '#7a1f1a', '#f3efe2', { w: 200 }); H('h_yasai', '野菜 100円', '#c9a871', '#3a2a16', { w: 240 });
    reg('h_street', 640, 76, function (c, w, h) { board(c, w, h, '#f4efdf', 1, 5); c.fillStyle = '#2f5a45'; c.fillRect(-PAD, h * .9, w + 2 * PAD, h * .1 + PAD); [h * .6, w - h * .6].forEach(function (x) { icon(c, 'flower', x, h * .45, h * .3, '#c9667f', '#f4efdf'); }); tx(c, '桜台中央通り商店街', w / 2, h * .46, h * .6, '#23402f', w - h * 2.6); });
    H('h_self', 'セルフ', '#e9452c', '#fff', { w: 200 }); H('h_slogan', '交通安全 スピード落とせ', '#f4c81e', '#1a1a1a', { bd: '#d6232a' }); H('h_tsugaku', '通学路', '#f4c81e', '#1a1a1a', { w: 200, bd: '#2f8f4a' });
    H('h_rakuseki', '落石注意', '#f6f6f0', '#1a1a1a', { w: 200 }); H('h_button', '押ボタン式', '#f6f6f0', '#1a1a1a', { w: 200 }); H('h_kuma', '熊出没注意', '#f4c81e', '#1a1a1a', { w: 240, bd: '#1a1a1a' });
    H('h_conv', 'さくらマート', '#fff', '#1f7a4a', { w: 512, stripe: '#e07a1e', stripe2: '#1f7a4a' }); H('h_gas', 'ガソリンスタンド', '#fff', '#d6232a', { w: 512, stripe: '#1f55a5' }); H('h_market', 'スーパー みどり', '#2f8f4a', '#fff', { w: 640 });
    // 세로 간판(袖看板)
    [['v_izakaya', '居酒屋', '#2a2320', '#f6d87a'], ['v_karaoke', 'カラオケ', '#e9452c', '#fff36a'], ['v_yakiniku', '焼肉', '#1a1a1a', '#e9452c'], ['v_ramen', 'ラーメン', '#c8281e', '#ffe9a0'], ['v_shika', '歯科', '#fff', '#2a8f8f'],
      ['v_kusuri', '薬', '#fff', '#d6232a'], ['v_mahjong', '麻雀', '#1f6a3a', '#fff'], ['v_kissa', '喫茶', '#5a3a22', '#f0dcae'], ['v_eikaiwa', '英会話', '#1f55a5', '#fff'], ['v_juku', '学習塾', '#f4c81e', '#1f55a5'],
      ['v_fudosan', '不動産', '#fff', '#1f7a4a'], ['v_hotel', 'ホテル', '#3a2a55', '#f0dcae'], ['v_shichi', '質', '#1b4fa3', '#fff'], ['v_sake', '酒', '#f3efe2', '#7a1f1a'], ['v_sushi', '寿司', '#f3efe2', '#1a1a1a'],
      ['v_riyo', '理容', '#fff', '#1b4fa3'], ['v_seikotsu', '整骨院', '#e9f4e6', '#2f8f4a'], ['v_ganka', '眼科', '#fff', '#1f7fbf'], ['v_igo', '囲碁', '#f3efe2', '#1a1a1a'], ['v_snack', 'スナック', '#5a1f4a', '#ffd0ea'],
      ['v_bar', 'BAR', '#1a1a1a', '#f6d87a'], ['v_parking', '駐車場', '#1f55a5', '#fff'], ['v_uranai', '占い', '#3a1f55', '#f6d87a'], ['v_manga', 'まんが喫茶', '#f4c81e', '#d6232a']
    ].forEach(function (a) { V(a[0], a[1], a[2], a[3], { cap: a[0].length % 3 === 0 ? a[3] : null }); });
    // 깃발(幟)·기둥 광고·신사
    V('n_open', '営業中', '#d6232a', '#fff', { w: 64, h: 256 }); V('n_sale', '大売出し', '#f4c81e', '#d6232a', { w: 64, h: 256 }); V('n_shinmai', '新米', '#fff', '#d6232a', { w: 64, h: 256, bd: '#d6232a' });
    V('n_ramen', 'ラーメン', '#c8281e', '#fff', { w: 64, h: 256 }); V('n_hono', '奉納', '#c8281e', '#fff', { w: 64, h: 256 }); V('n_anzen', '交通安全', '#f4c81e', '#1f7a4a', { w: 64, h: 256 });
    V('p_addr', '桜台二丁目', '#1f7a4a', '#fff', { w: 48, h: 192 }); V('p_ad1', '山田歯科', '#fff', '#1f55a5', { w: 48, h: 192, bd: '#1f55a5' }); V('p_ad2', '田中医院', '#f4c81e', '#1a1a1a', { w: 48, h: 192 });
    V('v_hinoyojin', '火の用心', '#fff', '#d6232a', { w: 64, h: 256, bd: '#d6232a' }); V('v_shrine', '稲荷神社', '#a9a79e', '#2a2a2a', { w: 64, h: 256 }); V('v_fumikiri', '踏切注意', '#f4c81e', '#1a1a1a', { w: 64, h: 256, bd: '#1a1a1a' });
    V('v_tobidashi', '飛び出し注意', '#f4c81e', '#d6232a', { w: 80, h: 256, bd: '#d6232a' });
    reg('plaque', 96, 128, function (c, w, h) { bg(c, w, h, '#2a2320'); c.strokeStyle = '#c9a23a'; c.lineWidth = 6; c.strokeRect(5, 5, w - 10, h - 10); vtx(c, '稲荷', w / 2, h * .12, h * .88, w * .5, '#e9c860'); });
    reg('noren', 320, 100, function (c, w, h) { bg(c, w, h, '#26335e'); c.fillStyle = '#1a2444'; for (var i = 1; i < 4; i++) c.fillRect(w * i / 4 - 2, h * .25, 4, h); ['そ', 'ば', '処'].forEach(function (s, i) { tx(c, s, w * (i * 2 + 1.5) / 6.5, h * .56, h * .56, '#f3efe2'); }); });
    reg('norenYu', 320, 100, function (c, w, h) { bg(c, w, h, '#26335e'); c.fillStyle = '#1a2444'; for (var i = 1; i < 3; i++) c.fillRect(w * i / 3 - 2, h * .25, 4, h); tx(c, 'ゆ', w / 2, h * .55, h * .7, '#f3efe2'); });
    reg('norenRamen', 320, 100, function (c, w, h) { bg(c, w, h, '#c8281e'); c.fillStyle = '#9a1c14'; for (var i = 1; i < 4; i++) c.fillRect(w * i / 4 - 2, h * .25, 4, h); tx(c, 'ラーメン', w / 2, h * .55, h * .56, '#fff', w * .86); });
    // 주유소 가격판, 편의점 기둥 간판, 우체통, 번호판
    reg('gasPrice', 192, 288, function (c, w, h) { bg(c, w, h, '#f6f6f0'); c.fillStyle = '#d6232a'; c.fillRect(-PAD, -PAD, w + 2 * PAD, h * .16 + PAD); tx(c, 'セルフ', w / 2, h * .08, h * .1, '#fff');
      [['レギュラー', '168', '#d6232a'], ['ハイオク', '179', '#e0a01e'], ['軽油', '148', '#2f8f4a']].forEach(function (r, i) { var y = h * (.2 + i * .27); c.fillStyle = r[2]; c.fillRect(8, y, w - 16, h * .07); tx(c, r[0], w / 2, y + h * .037, h * .055, '#fff', w * .8); c.fillStyle = '#1a1a1a'; c.fillRect(8, y + h * .08, w - 16, h * .15); tx(c, r[1], w / 2, y + h * .16, h * .13, '#ffd23a'); }); });
    reg('convPole', 144, 144, function (c, w, h) { bg(c, w, h, '#fff'); c.fillStyle = '#1f7a4a'; c.fillRect(-PAD, -PAD, w + 2 * PAD, h * .2 + PAD); c.fillStyle = '#e07a1e'; c.fillRect(-PAD, h * .8, w + 2 * PAD, h * .2 + PAD); tx(c, 'さくら', w / 2, h * .4, h * .22, '#1f7a4a', w * .86); tx(c, 'マート', w / 2, h * .63, h * .22, '#1f7a4a', w * .86); });
    reg('postFront', 96, 128, function (c, w, h) { bg(c, w, h, '#d2302a'); tx(c, '〒', w / 2, h * .22, h * .26, '#fff'); c.fillStyle = '#1a1a1a'; c.fillRect(w * .1, h * .42, w * .36, h * .07); c.fillRect(w * .54, h * .42, w * .36, h * .07); c.fillStyle = '#fff'; c.fillRect(w * .16, h * .6, w * .68, h * .26); tx(c, '郵便', w / 2, h * .73, h * .14, '#d2302a'); });
    reg('plateW', 128, 64, function (c, w, h) { bg(c, w, h, '#f4f4ee'); tx(c, '緑川 500', w / 2, h * .2, h * .26, '#1f6a3a', w * .7); tx(c, 'さ 12-34', w / 2, h * .64, h * .5, '#1f6a3a', w * .9); });
    reg('plateY', 128, 64, function (c, w, h) { bg(c, w, h, '#f2cf2a'); tx(c, '緑川 480', w / 2, h * .2, h * .26, '#1a1a1a', w * .7); tx(c, 'あ 56-78', w / 2, h * .64, h * .5, '#1a1a1a', w * .9); });
    // 자판기 앞면 3종
    function vend(n, body, band) { reg(n, 160, 272, function (c, w, h) { bg(c, w, h, body); c.fillStyle = band; c.fillRect(-PAD, -PAD, w + 2 * PAD, h * .09 + PAD); tx(c, 'DRINK', w / 2, h * .05, h * .05, '#fff');
      c.fillStyle = '#e8eef0'; c.fillRect(w * .06, h * .11, w * .88, h * .42); var cols = ['#d6232a', '#2a6fc8', '#2f9a4a', '#e0a01e', '#7a4a2a', '#f0f0f0', '#1a1a1a', '#e0602a'], r, k;
      for (r = 0; r < 3; r++) { for (k = 0; k < 7; k++) { var x = w * (.09 + k * .12), y = h * (.125 + r * .138); c.fillStyle = cols[(r * 3 + k * 5) % 8]; c.fillRect(x, y + h * .012, w * .08, h * .085); c.fillStyle = '#ddd'; c.fillRect(x + w * .02, y, w * .04, h * .014); }
        c.fillStyle = r === 2 ? '#d6232a' : '#2a6fc8'; c.fillRect(w * .06, h * (.228 + r * .138), w * .88, h * .022); tx(c, r === 2 ? 'あったか〜い' : 'つめた〜い', w * .3, h * (.24 + r * .138), h * .02, '#fff'); }
      c.fillStyle = '#2a2a2a'; c.fillRect(w * .62, h * .57, w * .3, h * .13); c.fillStyle = '#9aa'; c.fillRect(w * .66, h * .59, w * .1, h * .03); c.fillRect(w * .8, h * .6, w * .06, h * .08);
      c.fillStyle = 'rgba(255,255,255,.35)'; c.fillRect(w * .08, h * .57, w * .46, h * .13); tx(c, '100円', w * .31, h * .635, h * .06, band);
      c.fillStyle = '#1a1a1a'; c.fillRect(w * .12, h * .8, w * .76, h * .1); c.fillStyle = '#3a3a3a'; c.fillRect(w * .14, h * .815, w * .72, h * .07); }); }
    vend('vendR', '#d2382e', '#a01e18'); vend('vendW', '#f1f1ec', '#2a6fc8'); vend('vendB', '#2f67b8', '#1c3f7a');
    // ── 노면 표시(투명 바탕, JRD.mat.decal 로만 쓴다). 이미지 위쪽 = 진행 방향 먼 쪽 ──
    function D(n, w, h, f) { reg(n, w, h, function (c, w, h) { c.clearRect(-PAD, -PAD, w + 2 * PAD, h + 2 * PAD); f(c, w, h); }, true); }
    function stretch(c, s, x, y, w, h, col) { c.save(); c.translate(x, y); c.font = '900 100px ' + FONT; var m = c.measureText(s).width; c.scale(w / m, h / 100); c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = col; c.fillText(s, 0, 4); c.restore(); }
    D('d_tomare', 96, 384, function (c, w, h) { ['止', 'ま', 'れ'].forEach(function (s, i) { stretch(c, s, w / 2, h * (i + .5) / 3, w * .96, h / 3 * .94, WH); }); });
    [30, 40, 50, 60].forEach(function (n) { D('d_' + n, 128, 320, function (c, w, h) { stretch(c, '' + n, w / 2, h / 2, w * .98, h * .98, LY); }); });
    function dar(n, f) { D(n, 96, 384, function (c, w, h) { c.strokeStyle = c.fillStyle = WH; c.lineWidth = w * .16; f(c, w, h); }); }
    function headUp(c, x, y, s) { c.beginPath(); c.moveTo(x, y); c.lineTo(x + s * .5, y + s * 2.2); c.lineTo(x - s * .5, y + s * 2.2); c.closePath(); c.fill(); }
    // 꺾인 가지: 줄기 x0 의 높이 y 에서 옆(d)으로 비스듬히 올라가 굵은 화살촉. 길이 방향으로 4배 늘어난 글자라 세로로 길게 그린다
    function branch(c, w, h, d, x0, y) { var t = w * .14, tip = w / 2 + d * w * .48, b = w / 2 + d * w * .2, m = h * .085; pathFill(c, [x0 - d * t / 2, y + h * .06, x0 - d * t / 2, y - h * .075, b, y - h * .2, b, y - h * .115, x0 + d * t / 2, y + h * .01], WH); pathFill(c, [tip, y - h * .215, b - d * w * .015, y - h * .165 - m * 1.25, b - d * w * .015, y - h * .165 + m * 1.35], WH); }
    dar('d_arS', function (c, w, h) { c.fillRect(w * .43, h * .3, w * .14, h * .7); headUp(c, w / 2, 0, w * .56); });
    [['L', -1], ['R', 1]].forEach(function (q) { var d = q[1]; dar('d_ar' + q[0], function (c, w, h) { var x = w / 2 - d * w * .16; c.fillRect(x - w * .07, h * .42, w * .14, h * .58); branch(c, w, h, d, x, h * .44); });
      dar('d_arS' + q[0], function (c, w, h) { var x = w / 2 - d * w * .17; c.fillRect(x - w * .07, h * .28, w * .14, h * .72); headUp(c, x, 0, w * .5); branch(c, w, h, d, x, h * .72); }); });
    // 노면의 세월: 맨홀, 덧씌운 자국, 때운 금
    D('d_man', 128, 128, function (c, w) { var i, a, r = w / 2; c.fillStyle = '#2c2d2e'; c.beginPath(); c.arc(r, r, r * .96, 0, 7); c.fill(); c.fillStyle = '#57585a'; c.beginPath(); c.arc(r, r, r * .88, 0, 7); c.fill(); c.strokeStyle = '#3a3b3d'; c.lineWidth = w * .03; for (i = 0; i < 8; i++) { a = i * Math.PI / 4; c.beginPath(); c.arc(r + Math.cos(a) * r * .42, r + Math.sin(a) * r * .42, r * .3, 0, 7); c.stroke(); } c.fillStyle = '#6a6b6c'; c.beginPath(); c.arc(r, r, r * .22, 0, 7); c.fill(); c.beginPath(); c.arc(r, r, r * .7, 0, 7); c.stroke(); });
    [1, 2].forEach(function (k) { D('d_patch' + k, 192, 384, function (c, w, h) { var r = JRD.rng(k * 91), i; c.fillStyle = k === 1 ? 'rgba(24,25,27,.22)' : 'rgba(122,122,118,.20)'; c.fillRect(3, 3, w - 6, h - 6); for (i = 0; i < 900; i++) { c.fillStyle = r() < .5 ? 'rgba(10,10,12,.16)' : 'rgba(170,170,166,.12)'; c.fillRect(4 + r() * (w - 10), 4 + r() * (h - 10), 2, 2); } c.strokeStyle = 'rgba(14,14,16,.34)'; c.lineWidth = 3; c.strokeRect(4, 4, w - 8, h - 8); }); });
    D('d_crack', 192, 384, function (c, w, h) { var r = JRD.rng(17), k, x, y, i; c.lineCap = 'round'; for (k = 0; k < 3; k++) { x = w * (.3 + k * .2); y = 0; c.beginPath(); c.moveTo(x, y); for (i = 0; i < 22 - k * 5; i++) { x += (r() - .5) * w * .13; y += h / 22; c.lineTo(Math.max(6, Math.min(w - 6, x)), y); } c.strokeStyle = 'rgba(16,16,18,.36)'; c.lineWidth = 3.4 - k * .8; c.stroke(); } });
    D('d_dia', 96, 384, function (c, w, h) { c.strokeStyle = WH; c.lineWidth = w * .12; c.beginPath(); c.moveTo(w / 2, h * .02); c.lineTo(w * .9, h / 2); c.lineTo(w / 2, h * .98); c.lineTo(w * .1, h / 2); c.closePath(); c.stroke(); });
    D('d_school', 96, 384, function (c, w, h) { var s = 'スクールゾーン', i; for (i = 0; i < s.length; i++) { c.save(); if (s[i] === 'ー') { c.translate(w / 2, h * (i + .5) / 7); c.rotate(Math.PI / 2); stretch(c, s[i], 0, 0, h / 7 * .9, w * .9, WH); } else stretch(c, s[i], w / 2, h * (i + .5) / 7, w * .92, h / 7 * .92, WH); c.restore(); } });
    D('d_bus', 96, 384, function (c, w, h) { ['バ', 'ス'].forEach(function (s, i) { stretch(c, s, w / 2, h * (i + .5) / 2, w * .94, h / 2 * .9, WH); }); });
  }
  // ── 선반 채우기 + 그리기 ──
  A.init = function () {
    if (A.tex) return; defs(); var k = (JRD.Q && JRD.Q.name === 'low') ? .5 : 1;
    L.sort(function (a, b) { return b[2] - a[2] || b[1] - a[1]; }); var x = PAD, y = PAD, rowH = 0, i, cy = 0, cw = 0, G = 2 * PAD, used = {}, j, at = [], c;
    // 선반 채우기: 선반 안에서 낮은 조각은 같은 칸 아래로 쌓는다. 칸에 안 맞으면 뒤의 더 작은 조각을 먼저 끼운다.
    for (i = 0; i < L.length; i++) { if (used[i]) continue; var e = L[i], w = e[1], h = e[2];
      if (x + w + PAD > A.size) { for (j = i + 1; j < L.length; j++) if (!used[j] && L[j][2] <= rowH && x + L[j][1] + PAD <= A.size) { at.push([L[j], x, y]); used[j] = 1; x += L[j][1] + G; } x = PAD; y += rowH + G; rowH = 0; }
      if (!rowH) rowH = h; at.push([e, x, y]); used[i] = 1; cy = y + h + G; cw = w;
      for (j = i + 1; j < L.length; j++) { if (used[j]) continue; var f = L[j]; if (f[1] <= cw && cy + f[2] <= y + rowH) { at.push([f, x, cy]); used[j] = 1; cy += f[2] + G; } }
      x += cw + G; }
    var HT = A.height = Math.ceil((y + rowH + PAD) / 256) * 256, cv = document.createElement('canvas'); if (HT > 4096) console.error('atlas full'); cv.width = A.size * k; cv.height = HT * k; c = cv.getContext('2d');
    at.forEach(function (p) { var e = p[0], w = e[1], h = e[2]; c.save(); c.setTransform(k, 0, 0, k, p[1] * k, p[2] * k); c.beginPath(); c.rect(-PAD, -PAD, w + 2 * PAD, h + 2 * PAD); c.clip(); e[3](c, w, h); c.restore();
      A.regs[e[0]] = { u0: p[1] / A.size, u1: (p[1] + w) / A.size, v0: 1 - (p[2] + h) / HT, v1: 1 - p[2] / HT, w: w, h: h, aspect: w / h }; });
    A.used = (y + rowH) / HT; A.canvas = cv; var t = A.tex = new THREE.CanvasTexture(cv); t.anisotropy = 4; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter;
    JRD.mat.tex = JRD.BAKE.mat(new THREE.MeshLambertMaterial({ map: t }));                       // 불투명 간판·표지(빛 받음)
    JRD.mat.texGlow = new THREE.MeshBasicMaterial({ map: t });                     // 스스로 빛나는 간판(자판기·편의점)
    JRD.mat.decal = new THREE.MeshLambertMaterial({ map: t, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }); JRD.BAKE.mat(JRD.mat.decal); // 노면 글자(d_*)
  };
  A.has = function (n) { return !!A.regs[n]; };
  A.names = function (prefix) { var o = [], n; for (n in A.regs) if (n.indexOf('~') < 0 && (!prefix || n.indexOf(prefix) === 0)) o.push(n); return o.sort(); };
  var im = JRD.initMaterials; JRD.initMaterials = function () { im(); A.init(); };

  // ── TexBuilder ──
  var m4, e, q, v, s, n3, tmp;
  function TB() { if (!m4) { m4 = new THREE.Matrix4(); e = new THREE.Euler(); q = new THREE.Quaternion(); v = new THREE.Vector3(); s = new THREE.Vector3(1, 1, 1); n3 = new THREE.Matrix3(); tmp = new THREE.Vector3(); } this.p = []; this.n = []; this.u = []; }
  function R(n) { var r = A.regs[n]; if (!r) { if (!TB.warned) TB.warned = {}; if (!TB.warned[n]) { TB.warned[n] = 1; console.error('atlas: no region ' + n); } r = A.regs.warnExcl; } return r; }
  function pickV(n, x, z) { if (!A.regs[n + '~1']) return n; var h = Math.sin(Math.round(x / 1.5) * 12.99 + Math.round(z / 1.5) * 78.23) * 43758.5; h = Math.floor((h - Math.floor(h)) * 3); return h ? n + '~' + h : n; }
  // BL, BR, TR, TL 네 꼭짓점(월드 좌표) + 조각 안의 비율 uv(생략 = 전체). 앞면 = 반시계.
  TB.prototype.raw = function (name, ax, ay, az, bx, by, bz, cx, cy, cz, dx, dy, dz, fu0, fv0, fu1, fv1) {
    name = pickV(name, (ax + bx) / 2, (az + bz) / 2); var r = R(name), u0 = r.u0 + (r.u1 - r.u0) * (fu0 || 0), u1 = r.u0 + (r.u1 - r.u0) * (fu1 == null ? 1 : fu1), v0 = r.v0 + (r.v1 - r.v0) * (fv0 || 0), v1 = r.v0 + (r.v1 - r.v0) * (fv1 == null ? 1 : fv1);
    var ux = bx - ax, uy = by - ay, uz = bz - az, wx = dx - ax, wy = dy - ay, wz = dz - az, nx = uy * wz - uz * wy, ny = uz * wx - ux * wz, nz = ux * wy - uy * wx, l = Math.sqrt(nx * nx + ny * ny + nz * nz) || 1; nx /= l; ny /= l; nz /= l;
    this.p.push(ax, ay, az, bx, by, bz, cx, cy, cz, ax, ay, az, cx, cy, cz, dx, dy, dz); for (var i = 0; i < 6; i++) this.n.push(nx, ny, nz);
    this.u.push(u0, v0, u1, v0, u1, v1, u0, v0, u1, v1, u0, v1); return this; };
  // 볼록 다각형: pts [[u,v],…] (0..1, v 위쪽), 크기 w×h, 중심 (x,y,z), 정면 +Z 를 ry(→rx) 로 돌림
  TB.prototype.poly = function (name, pts, w, h, x, y, z, ry, rx) {
    name = pickV(name, x, z); var r = R(name), i, k; e.set(rx || 0, ry || 0, 0, 'YXZ'); q.setFromEuler(e); v.set(x, y, z); m4.compose(v, q, s); tmp.set(0, 0, 1).applyQuaternion(q); var nx = tmp.x, ny = tmp.y, nz = tmp.z;
    for (i = 1; i < pts.length - 1; i++) { var tri = [pts[0], pts[i], pts[i + 1]]; for (k = 0; k < 3; k++) { var P = tri[k]; tmp.set((P[0] - .5) * w, (P[1] - .5) * h, 0).applyMatrix4(m4); this.p.push(tmp.x, tmp.y, tmp.z); this.n.push(nx, ny, nz); this.u.push(r.u0 + (r.u1 - r.u0) * P[0], r.v0 + (r.v1 - r.v0) * P[1]); } }
    return this; };
  var QUAD = [[0, 0], [1, 0], [1, 1], [0, 1]], discs = {};
  TB.prototype.quad = function (name, w, h, x, y, z, ry, rx) { return this.poly(name, QUAD, w, h, x, y, z, ry, rx); };
  TB.prototype.quad2 = function (name, w, h, x, y, z, ry) { this.quad(name, w, h, x, y, z, ry); return this.quad(name, w, h, x, y, z, (ry || 0) + Math.PI); };   // 양면(뒷면도 같은 그림)
  TB.prototype.disc = function (name, d, x, y, z, ry, seg) { seg = seg || 12; var P = discs[seg], i; if (!P) { P = discs[seg] = []; for (i = 0; i < seg; i++) P.push([.5 + Math.cos(i / seg * 6.2832) * .5, .5 + Math.sin(i / seg * 6.2832) * .5]); } return this.poly(name, P, d, d, x, y, z, ry); };
  TB.TRI_DOWN = [[0, 1], [.5, 0], [1, 1]]; TB.DIAMOND = [[.5, 0], [1, .5], [.5, 1], [0, .5]]; TB.PENTA = [[0, 0], [1, 0], [1, .62], [.5, 1], [0, .62]];
  // 바닥에 눕힌 조각: 중심 (x,y,z), 폭 w, 길이 l, 이미지 위쪽이 (dirx,dirz) 방향
  TB.prototype.flat = function (name, w, l, x, y, z, dirx, dirz) { var d = Math.sqrt(dirx * dirx + dirz * dirz) || 1, fx = dirx / d * l / 2, fz = dirz / d * l / 2, rx = -dirz / d * w / 2, rz = dirx / d * w / 2;
    return this.raw(name, x - fx - rx, y, z - fz - rz, x - fx + rx, y, z - fz + rz, x + fx + rx, y, z + fz + rz, x + fx - rx, y, z + fz - rz); };
  TB.prototype.addBuilder = function (o, matrix) { n3.getNormalMatrix(matrix); var i;
    for (i = 0; i < o.p.length; i += 3) { tmp.set(o.p[i], o.p[i + 1], o.p[i + 2]).applyMatrix4(matrix); this.p.push(tmp.x, tmp.y, tmp.z); tmp.set(o.n[i], o.n[i + 1], o.n[i + 2]).applyMatrix3(n3).normalize(); this.n.push(tmp.x, tmp.y, tmp.z); }
    for (i = 0; i < o.u.length; i++) this.u.push(o.u[i]); return this; };
  TB.prototype.tris = function () { return this.p.length / 9; };
  TB.prototype.build = function () { var g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(this.u, 2)); g.computeBoundingSphere(); g.computeBoundingBox(); return g; };
  JRD.TexBuilder = TB;
})();
