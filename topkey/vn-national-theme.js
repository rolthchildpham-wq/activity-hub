/* TOPKEY Vietnam Theme — Focus Mode Toggle (Alt+B) */
(function () {
  'use strict';
  function initFocusToggle() {
    if (document.getElementById('tk-vn-focus-toggle')) return;
    const btn = document.createElement('button');
    btn.id = 'tk-vn-focus-toggle';
    btn.type = 'button';
    btn.title = 'Thu gọn thanh menu trái & tiêu đề (Alt+B)';
    btn.setAttribute('aria-label', 'Thu gọn thanh menu trái và tiêu đề');
    const syncIcon = () => {
      const active = document.body.classList.contains('tk-vn-focus');
      btn.textContent = active ? '›' : '‹';
      btn.setAttribute('aria-expanded', String(!active));
    };
    const toggle = () => {
      document.body.classList.toggle('tk-vn-focus');
      try {
        localStorage.setItem('tk_vn_focus', document.body.classList.contains('tk-vn-focus') ? '1' : '0');
      } catch (_) {}
      syncIcon();
    };
    btn.addEventListener('click', toggle);
    window.addEventListener('keydown', (e) => {
      if (e.altKey && (e.key === 'b' || e.key === 'B')) {
        e.preventDefault();
        toggle();
      }
    });
    try {
      if (localStorage.getItem('tk_vn_focus') === '1') {
        document.body.classList.add('tk-vn-focus');
      }
    } catch (_) {}
    document.body.appendChild(btn);
    syncIcon();
  }
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initFocusToggle);
  } else {
    initFocusToggle();
  }
})();
