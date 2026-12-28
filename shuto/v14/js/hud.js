// hud.js — DOM 오버레이 HUD (값이 바뀔 때만 DOM 갱신, 미니맵만 10Hz 캔버스)
(function () {
  var H = JRD.hud = {};
  var ZN = { paddy: '논길', village: '마을', forest: '삼나무 숲길', river: '강변', downtown: '도심', under: '고가 밑 국도', shotengai: '상점가', ramp: '진입로', elevated: '고가도로', riverside: '강변도로' };
  var el = {}, last = {}, mm = null, mmCtx = null, off = null, mmT = 0, txtT = 0, lastZone = null, toastT = 0, helpT = 0, bound = false, view = null, promptOn = false;
  function div(cls, parent, html) { var d = document.createElement('div'); if (cls) d.className = cls; if (html) d.innerHTML = html; (parent || el.root).appendChild(d); return d; }
  function set(k, node, v) { if (last[k] !== v) { last[k] = v; node.textContent = v; } }
  function fmt(t) { var m = Math.floor(t / 60), s = t - m * 60; return m + ':' + (s < 10 ? '0' : '') + s.toFixed(1); }

  H.init = function (root) {
    el.root = root; root.innerHTML = '';
    var tl = div('hud-lap', null, '<span><b class="a">0</b> m · <b class="b">0:00.0</b></span>');
    var hb = document.createElement('button'); hb.type = 'button'; hb.className = 'hud-home'; hb.textContent = 'Ⅱ'; hb.setAttribute('aria-label', '멈춤·처음 화면'); hb.tabIndex = -1; tl.appendChild(hb);
    hb.addEventListener('click', function () { hb.blur(); JRD.main.pause(true); });
    el.lapD = tl.querySelector('.a'); el.lapT = tl.querySelector('.b');
    var mw = div('hud-map', null); mm = document.createElement('canvas'); mm.width = 160; mm.height = 160; mw.appendChild(mm); mmCtx = mm.getContext('2d');
    var sp = div('hud-speed', null, '<div class="lim"><i>0</i></div><div class="num"><b>0</b><span>km/h</span></div><div class="gear">N</div>');
    el.limBox = sp.querySelector('.lim'); el.lim = sp.querySelector('.lim i'); el.num = sp.querySelector('.num b'); el.gear = sp.querySelector('.gear');
    el.toast = div('hud-toast', null); el.prompt = div('hud-prompt', null, 'R 키로 도로에 돌아가요');
    el.help = div('hud-help', null, '↑↓ 가속·브레이크 · ←→ 핸들 · V 시점 · Q 보조 · Esc 멈춤 · H 도움말');
    el.perf = div('hud-perf', null); el.perf.style.display = 'none';
    var touch = ('ontouchstart' in window) || (window.matchMedia && matchMedia('(pointer:coarse)').matches) || /[?&]touch=1/.test(location.search);
    document.body.classList.toggle('touch', !!touch);
    if (touch) {
      var L = div('hud-tl', null), Rr = div('hud-tr', null);
      [['left', '←', L], ['right', '→', L], ['up', '가속', Rr], ['down', '브레이크', Rr]].forEach(function (b) {
        var d = document.createElement('button'); d.className = 'tb tb-' + b[0]; d.textContent = b[1]; b[2].appendChild(d);
        var on = function (e) { e.preventDefault(); d.classList.add('on'); JRD.input.setTouch(b[0], true); };
        var offf = function (e) { e.preventDefault(); d.classList.remove('on'); JRD.input.setTouch(b[0], false); };
        d.addEventListener('pointerdown', on); d.addEventListener('pointerup', offf); d.addEventListener('pointercancel', offf); d.addEventListener('pointerleave', offf);
        d.addEventListener('contextmenu', function (e) { e.preventDefault(); });
      });
    }
    if (!bound) { bound = true;
    JRD.input.on('help', function () { helpT = 0; el.help.classList.toggle('hide'); });
    JRD.input.on('perf', function () { el.perf.style.display = el.perf.style.display === 'none' ? 'block' : 'none'; });
    JRD.input.on('lap', function (t) { H.toast('한 바퀴 완주! ' + fmt(t)); }); }
    buildMap(); lastZone = null; last = {};
    helpT = 6;
  };
  H.helpAgain = function () { if (el.help) { el.help.classList.remove('hide'); helpT = 6; } };
  var MS = 160 / 460;   // 지도 한 칸에 약 460 m
  function buildMap() {
    var T = JRD.track, n = Math.max(60, Math.min(400, Math.round(T.length / 8))), pts = [], s = {}, minx = 1e9, maxx = -1e9, minz = 1e9, maxz = -1e9;
    for (var i = 0; i < n; i++) { T.sample(T.length * i / n, s); pts.push([s.x, s.z]); minx = Math.min(minx, s.x); maxx = Math.max(maxx, s.x); minz = Math.min(minz, s.z); maxz = Math.max(maxz, s.z); }
    var pad = 8; H.map = { sc: MS, ox: pad - minx * MS, oz: pad - minz * MS };
    off = document.createElement('canvas'); off.width = Math.ceil((maxx - minx) * MS) + 2 * pad; off.height = Math.ceil((maxz - minz) * MS) + 2 * pad; var c = off.getContext('2d');
    c.lineJoin = c.lineCap = 'round'; c.beginPath(); for (i = 0; i <= n; i++) { var p = pts[i % n], X = p[0] * MS + H.map.ox, Y = p[1] * MS + H.map.oz; i ? c.lineTo(X, Y) : c.moveTo(X, Y); }
    c.strokeStyle = 'rgba(243,239,224,.85)'; c.lineWidth = 6; c.stroke();
  }
  // 안내는 한 번에 하나(새 것이 앞의 것을 바꾼다), 2초
  H.toast = function (txt, ms) { if (!el.toast) return; el.toast.textContent = txt; el.toast.classList.add('show'); toastT = (ms >= 8000 ? ms : ms === 2500 ? 2500 : 2000) / 1000; };
  H.show = function (b) { el.root.style.display = b ? 'block' : 'none'; };
  H.setBadge = function (t) { H.quality = t; };
  H.perfOn = function () { return !!el.perf && el.perf.style.display !== 'none'; };
  H.perfText = function (t) { if (el.perf && el.perf.style.display !== 'none') el.perf.textContent = t; };

  H.update = function (dt) {
    var S = JRD.car.state, kmh = Math.abs(S.speed) * 3.6;
    txtT += dt; if (txtT >= .1 || last.num === undefined) { txtT = 0; set('num', el.num, String(Math.round(kmh))); set('gear', el.gear, S.gear); set('lim', el.lim, String(S.limit));
    var over = kmh > S.limit + 10; if (last.over !== over) { last.over = over; el.limBox.classList.toggle('over', over); }
    set('lapD', el.lapD, String(Math.round(S.lapS))); set('lapT', el.lapT, fmt(S.lapTime)); }
    if (helpT > 0) { helpT -= dt; if (helpT <= 0) el.help.classList.add('hide'); }
    if (S.zone !== lastZone) { lastZone = S.zone; H.toast(ZN[S.zone] || S.zone); }
    if (toastT > 0) { toastT -= dt; if (toastT <= 0) el.toast.classList.remove('show'); }
    if (promptOn !== S.stuck) { promptOn = S.stuck; el.prompt.classList.toggle('show', S.stuck); }
    mmT += dt; if (mmT >= 0.1) { mmT = 0; var m = H.map;
      mmCtx.clearRect(0, 0, 160, 160); mmCtx.save(); mmCtx.beginPath(); mmCtx.arc(80, 80, 79, 0, 7); mmCtx.fillStyle = 'rgba(20,34,28,.28)'; mmCtx.fill(); mmCtx.clip();
      mmCtx.translate(80, 100); mmCtx.rotate(S.yaw); mmCtx.drawImage(off, -(S.x * m.sc + m.ox), -(S.z * m.sc + m.oz)); mmCtx.restore();
      mmCtx.fillStyle = '#ff5a4a'; mmCtx.strokeStyle = '#fff'; mmCtx.lineWidth = 2; mmCtx.beginPath(); mmCtx.moveTo(80, 90); mmCtx.lineTo(87, 108); mmCtx.lineTo(73, 108); mmCtx.closePath(); mmCtx.fill(); mmCtx.stroke(); }
  };
})();
