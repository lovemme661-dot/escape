// input.js — 키보드/터치 입력. 연속키는 JRD.input.up/down/left/right/hand/horn, 한 번 누르기는 on('view'|'reset'|'restart'|'help'|'perf'|'mute'|'pause')
(function () {
  var I = JRD.input = { up: false, down: false, left: false, right: false, hand: false, horn: false, enabled: true, gesture: false };
  var held = {}, touch = {}, handlers = {};
  var MAP = { ArrowUp: 'up', KeyW: 'up', ArrowDown: 'down', KeyS: 'down', ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right', Space: 'hand', KeyB: 'horn' };
  var ACT = { KeyV: 'view', KeyH: 'help', KeyP: 'perf', KeyM: 'mute', Escape: 'pause' };
  I.on = function (n, f) { (handlers[n] = handlers[n] || []).push(f); };
  I.fire = function (n, a) { var h = handlers[n]; if (h) for (var i = 0; i < h.length; i++) h[i](a); };
  function recompute() {
    for (var k in MAP) I[MAP[k]] = false;
    for (var c in held) if (held[c]) I[MAP[c]] = true;
    for (var t in touch) if (touch[t]) I[t] = true;
    if (!I.enabled) { I.up = I.down = I.left = I.right = I.hand = I.horn = false; }
  }
  I.setTouch = function (name, on) { touch[name] = !!on; recompute(); };
  I.clear = function () { held = {}; touch = {}; recompute(); };
  I.setEnabled = function (b) { I.enabled = b; recompute(); };
  function gesture() { if (!I.gesture) { I.gesture = true; I.fire('gesture'); } }
  window.addEventListener('keydown', function (e) {
    gesture();
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    var c = e.code;
    if (MAP[c]) { if (I.enabled) e.preventDefault(); held[c] = true; recompute(); return; }
    if (e.repeat) return;
    if (c === 'KeyR') { I.fire(e.shiftKey ? 'restart' : 'reset'); return; }
    if (ACT[c]) { if (c === 'Escape' || I.enabled) I.fire(ACT[c]); }
  });
  window.addEventListener('keyup', function (e) { if (MAP[e.code]) { held[e.code] = false; recompute(); } });
  window.addEventListener('blur', I.clear);
  window.addEventListener('pointerdown', gesture);
  // 좌우 조향 축: 왼쪽 +1, 오른쪽 -1
  I.axis = function () { return (I.left ? 1 : 0) - (I.right ? 1 : 0); };
})();
