// shuto_menu.js — 시작 화면(수도고 석양 드라이브 · 새 엔진 시험 구간 v14). menu.js 의 initStart 만 바꾼다.
(function () {
  'use strict';
  var U = JRD.menu, HINT = { low: '가벼운 컴퓨터', mid: '학교 컴퓨터 보통', high: '좋은 그래픽 카드' };
  var rec0 = U.recommend;
  U.recommend = function () { if (JRD.gpuTier().tier !== 'lite') return rec0.apply(U, arguments); var M = parseFloat(JRD.store.get('ms_mid', '')) || 0, n = JRD.tierInfo.name; return /swiftshader|llvmpipe|software|basic render/i.test(n) || M > 28 ? 'low' : 'mid'; };
  U.initStart = function (onPick) {
    var box = document.getElementById('start'), rec = U.recommend ? U.recommend() : 'mid'; U.course = 'shuto';
    JRD.store.set('tod', 'day'); JRD.store.set('course', 'shuto');
    box.classList.add('shuto');
    box.innerHTML = '<div class="st-in"><h1>수도고 석양 드라이브</h1><h2>首都高 3号渋谷線</h2>' +
      '<p class="st-sub">새 엔진 시험 구간 v14 · 시부야 위 고가 약 0.85 km · 해 질 녘</p>' +
      '<div class="st-row"><div class="st-seg st-as" role="group" aria-label="주행 보조"><button data-m="0">보조 끔</button><button data-m="1">차로 유지</button><button data-m="2">자동 순항</button></div></div>' +
      '<p class="st-sub">화질을 골라요 (누르면 출발!)</p><div class="st-btns"></div>' +
      '<p class="st-keys">↑ 가속 · ↓ 브레이크 · ← → 핸들 · Space 핸드브레이크 · Q 주행 보조<br>R 도로 복귀 · V 시점 · Esc 멈춤</p>' +
      '<p class="st-src">건물·고가 모양: 3D都市モデル(Project PLATEAU, 国土交通省) 가공 · 国土地理院 표고 타일 가공 · © OpenStreetMap contributors, Overture Maps Foundation (ODbL)<br>도시 엔진: Japan Drive(사용자 작품) · 간판·표지 글은 지어낸 것이에요.</p></div>';
    var bs = [].slice.call(box.querySelectorAll('.st-as button'));
    function setA(v) { bs.forEach(function (b) { b.classList.toggle('sel', b.getAttribute('data-m') === v); }); if (JRD.assist) JRD.assist.set(+v, true); }
    bs.forEach(function (b) { b.addEventListener('click', function () { setA(b.getAttribute('data-m')); }); }); setA(JRD.store.get('assist', '1'));
    var btns = box.querySelector('.st-btns');
    ['low', 'mid', 'high'].forEach(function (k, i) {
      var b = document.createElement('button'); b.className = 'qbtn q-' + k + (k === 'mid' ? ' last' : ''); b.setAttribute('data-q', k); b.id = 'go-' + k;
      b.innerHTML = '<b>' + JRD.QUALITY[k].label + '</b><span>' + HINT[k] + '</span>' + (k === rec ? '<i>이 컴퓨터에 추천</i>' : '') + '<em>' + (i + 1) + '</em>';
      b.addEventListener('click', function () { onPick(k, 'shuto'); }); btns.appendChild(b);
    });
    U._key = function (e) { var k = { '1': 'low', '2': 'mid', '3': 'high' }[e.key]; if (k) onPick(k, 'shuto'); }; window.addEventListener('keydown', U._key);
    box.style.display = 'flex';
  };
})();
