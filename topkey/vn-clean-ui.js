/* TOPKEY VN Clean UI v3 — Focus Mode Toggle (Alt+B) */
(function () {
  'use strict';
  function init() {
    if (document.getElementById('tk-vn-focus-toggle')) return;
    var btn = document.createElement('button');
    btn.id = 'tk-vn-focus-toggle';
    btn.type = 'button';
    btn.title = 'Thu gọn thanh menu trái & tiêu đề (Alt+B)';
    btn.setAttribute('aria-label', 'Thu gọn thanh menu trái và tiêu đề');
    var sync = function () {
      var active = document.body.classList.contains('tk-vn-focus');
      btn.textContent = active ? '›' : '‹';
      btn.setAttribute('aria-expanded', String(!active));
    };
    var toggle = function () {
      document.body.classList.toggle('tk-vn-focus');
      try { localStorage.setItem('tk_vn_focus', document.body.classList.contains('tk-vn-focus') ? '1' : '0'); } catch (_) {}
      sync();
    };
    btn.addEventListener('click', toggle);
    window.addEventListener('keydown', function (e) {
      if (e.altKey && (e.key === 'b' || e.key === 'B')) { e.preventDefault(); toggle(); }
    });
    try { if (localStorage.getItem('tk_vn_focus') === '1') document.body.classList.add('tk-vn-focus'); } catch (_) {}
    document.body.appendChild(btn);
    sync();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
