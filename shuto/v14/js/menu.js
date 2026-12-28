// menu.js — 시작 화면(화질 선택), 로딩 바, 일시정지 메뉴 (한국어 UI)
(function () {
  var U = JRD.menu = {};
  var $ = function (id) { return document.getElementById(id); };
  var HINTS = { low: '학교 컴퓨터용', mid: '보통', high: '좋은 컴퓨터용' };

  // 메뉴에 보이는 코스 = 구워 둔 실제 도시. 예전 코스(rural·city·real)는 파일만 남아 있고 JRD.main.start('mid', 'rural') 로 열 수 있다
  var CITIES = ['tokyo', 'osaka', 'sapporo'], CN = { tokyo: ['도쿄', '스크램블 교차로와 언덕길, 고가 밑 국도'], osaka: ['오사카', '은행나무 큰길과 운하, 고속도로 고가 밑'], sapporo: ['삿포로', '눈 쌓인 역앞 거리와 시계탑, TV탑'] };
  U.course = 'tokyo';
  // 이 컴퓨터에 맞는 화질: 지난번 출발 때 잰 그리기 시간이 있으면 그것으로, 없으면 그래픽 카드 이름으로 고른다
  U.recommend = function () {
    var ms = function (q) { return parseFloat(JRD.store.get('ms_' + q, '')) || 0; }, L = ms('low'), M = ms('mid'), H = ms('high'), n = '';
    if (H && H < 11) return 'high'; if (M) return M > 20 ? 'low' : M < 6 && !H ? 'high' : 'mid'; if (L) return L < 7 ? 'mid' : 'low';
    try { var c = document.createElement('canvas'), g = c.getContext('webgl2') || c.getContext('webgl'), x = g && g.getExtension('WEBGL_debug_renderer_info'); n = g ? String(g.getParameter(x ? x.UNMASKED_RENDERER_WEBGL : g.RENDERER)) : ''; var l = g && g.getExtension('WEBGL_lose_context'); if (l) l.loseContext(); } catch (e) {}
    U.gpu = n; if (!n || /swiftshader|llvmpipe|software|basic render/i.test(n) || (/intel/i.test(n) && !/iris|arc/i.test(n)) || /mali|adreno|powervr/i.test(n)) return 'low'; return /geforce|rtx|gtx|radeon (rx|pro)|quadro|apple m/i.test(n) ? 'high' : 'mid';
  };
  U.initStart = function (onPick) {
    var box = $('start'), rec = U.recommend(), seen = JRD.store.get('quality', ''), last = JRD.QUALITY[seen] ? seen : rec, T = JRD.track, courses = CITIES.filter(function (k) { return T.defs && T.defs[k]; });
    var lc = JRD.store.get('course', ''); U.course = courses.indexOf(lc) >= 0 ? lc : courses[0];
    box.innerHTML = '<div class="st-in"><h1>Japan Drive</h1><h2>日本ドライブ</h2>' +
      '<p class="st-sub">1. 도시와 시간을 골라요</p><div class="st-courses"></div><div class="st-row"><div class="st-seg st-tod" role="group" aria-label="시간"><button data-t="day">낮</button><button data-t="night">밤</button></div>' +
      '<div class="st-seg st-as" role="group" aria-label="주행 보조"><button data-m="0">보조 끔</button><button data-m="1">차로 유지</button><button data-m="2">자동 순항</button></div></div>' +
      '<p class="st-sub">2. 화질을 골라요 (누르면 출발!)</p><div class="st-btns"></div>' +
      '<p class="st-keys">↑ 가속 · ↓ 브레이크 · ← → 핸들 · Space 핸드브레이크 · B 경적 · Q 주행 보조<br>R 도로 복귀 · V 시점 · H 도움말 · Esc 멈춤·처음 화면</p>' +
      '<p class="st-last"></p><p class="st-src">실제 도시 자료: 3D都市モデル(Project PLATEAU, 国土交通省) 가공 · 国土地理院 지리원타일(표고·항공사진) 가공 · © OpenStreetMap contributors, Overture Maps Foundation (ODbL)<br>간판과 가게 이름은 모두 지어낸 것이에요.</p></div>';
    var cbox = box.querySelector('.st-courses'), cl = {};
    courses.forEach(function (k) {
      var b = document.createElement('button'); b.className = 'cbtn c-' + k; b.setAttribute('data-c', k);
      b.innerHTML = '<b>' + CN[k][0] + '</b><span>' + CN[k][1] + '</span>';
      b.addEventListener('click', function () { U.setCourse(k); }); cbox.appendChild(b); cl[k] = b;
    });
    U.setCourse = function (k) { U.course = k; for (var q in cl) { cl[q].classList.toggle('sel', q === k); cl[q].setAttribute('aria-pressed', q === k); } JRD.store.set('course', k); };
    U.setCourse(U.course);
    function seg(sel, attr, cur, fn) { var bs = [].slice.call(box.querySelectorAll(sel + ' button')); function set(v) { bs.forEach(function (b) { var on = b.getAttribute(attr) === v; b.classList.toggle('sel', on); b.setAttribute('aria-pressed', on); }); fn(v); } bs.forEach(function (b) { b.addEventListener('click', function () { set(b.getAttribute(attr)); }); }); set(cur); return set; }
    U.tod = 'day'; U.setTod = seg('.st-tod', 'data-t', JRD.store.get('tod', 'day') === 'night' ? 'night' : 'day', function (v) { U.tod = v; JRD.store.set('tod', v); box.classList.toggle('night', v === 'night'); });
    seg('.st-as', 'data-m', JRD.store.get('assist', '1'), function (v) { if (JRD.assist) JRD.assist.set(+v, true); });
    var btns = box.querySelector('.st-btns'), list = [], QN = ['low', 'mid', 'high'];
    QN.forEach(function (k, i) {
      var b = document.createElement('button'); b.className = 'qbtn q-' + k; b.setAttribute('data-q', k);
      b.innerHTML = '<b>' + JRD.QUALITY[k].label + '</b><span>' + HINTS[k] + '</span>' + (k === rec ? '<i>이 컴퓨터에 추천</i>' : '') + '<em>' + (i + 1) + '</em>';
      b.addEventListener('click', function () { onPick(k, U.course); });
      btns.appendChild(b); list.push(b);
    });
    var idx = Math.max(0, QN.indexOf(last)); list[idx].classList.add('last'); list[idx].focus();
    box.querySelector('.st-last').textContent = (seen ? '지난번 선택: ' : '추천: ') + JRD.QUALITY[last].label + ' (Enter 로 바로 시작) · ↑ ↓ 도시 · N 낮/밤';
    U._key = function (e) {
      if (box.style.display === 'none') return;
      if (e.repeat && /Enter|Space/.test(e.code)) { e.preventDefault(); return; }   // 앞 화면에서 누른 채 넘어온 키로 바로 출발하지 않게
      if (e.code === 'ArrowLeft' || e.code === 'ArrowRight') { idx = (idx + (e.code === 'ArrowLeft' ? 2 : 1)) % 3; list[idx].focus(); e.preventDefault(); }
      else if (e.code === 'ArrowUp' || e.code === 'ArrowDown' || e.code === 'KeyC') { var ci = (courses.indexOf(U.course) + 1) % courses.length; U.setCourse(courses[ci]); e.preventDefault(); }
      else if (e.code === 'KeyN') U.setTod(U.tod === 'day' ? 'night' : 'day');
      else if (e.code === 'Digit1' || e.code === 'Digit2' || e.code === 'Digit3') onPick(QN[+e.code.slice(5) - 1], U.course);
      else if (e.code === 'Enter' || e.code === 'NumpadEnter') { onPick(QN[idx], U.course); e.preventDefault(); }
    };
    window.addEventListener('keydown', U._key);
    box.style.display = 'flex'; U.list = list;
  };
  U.hideStart = function () { $('start').style.display = 'none'; };
  var shown = 0;
  U.loading = function (on, frac, txt) {
    var b = $('loading'); b.style.display = on ? 'flex' : 'none';
    if (on) { shown = Math.max(shown, Math.min(1, frac || 0)); $('lbar').style.transform = 'scaleX(' + shown.toFixed(3) + ')'; $('ltxt').textContent = (txt || '불러오는 중') + ' ' + Math.round(100 * shown) + '%'; }
  };
  U.reveal = function () { var b = $('loading'); b.classList.add('out'); setTimeout(function () { b.style.display = 'none'; b.classList.remove('out'); }, 650); };
  U.initPause = function (h) {
    var p = $('pause');
    p.innerHTML = '<div class="pa-in"><h2>멈춤</h2><button data-a="resume">계속</button><button data-a="restart">출발점에서 다시</button><button data-a="sound">소리</button><button data-a="home">처음 화면으로 (도시·시간·화질 고르기)</button><p class="pa-msg" role="status"></p><p class="pa-info"></p></div>';
    p.addEventListener('click', function (e) { var a = e.target.getAttribute && e.target.getAttribute('data-a'); if (a === 'sound') { JRD.input.fire('mute'); info(); } else if (a && h[a]) h[a](); });
    p.addEventListener('keydown', function (e) {
      if (p.style.display === 'none') return; var bs = p.querySelectorAll('button'), i = Array.prototype.indexOf.call(bs, document.activeElement);
      if (e.code === 'ArrowDown' || e.code === 'ArrowUp') { bs[(i + (e.code === 'ArrowDown' ? 1 : bs.length - 1)) % bs.length].focus(); e.preventDefault(); }
    });
  };
  function info() { var p = $('pause'), b = p.querySelector('[data-a="sound"]'); b.textContent = JRD.audio && JRD.audio.muted ? '소리 켜기 (M)' : '소리 끄기 (M)'; p.querySelector('.pa-info').textContent = '화질 ' + (JRD.hud.quality || '') + ' · 도움말 H · 성능 P'; }
  JRD.input.on('mute', function () { if (JRD.main.state === 'pause') setTimeout(info, 0); });
  U.pauseMsg = function (t) { $('pause').querySelector('.pa-msg').textContent = t; };
  U.showPause = function (on, pick) { var p = $('pause'); p.style.display = on ? 'flex' : 'none'; if (on) { info(); U.pauseMsg(''); (p.querySelector('[data-a="' + (pick || 'resume') + '"]')).focus(); } else if (document.activeElement && document.activeElement.blur) document.activeElement.blur(); };
})();
