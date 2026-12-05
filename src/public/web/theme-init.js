/* GoDatalize Secretos — synchronous pre-paint theme & motion initializer.
 * Loaded externally in <head> before stylesheets (CSP-compliant: no inline JS).
 * Default theme preference is 'auto' ("El del PC"), updating live with the OS.
 */
(function () {
  var root = document.documentElement;
  var STORAGE_KEY = 'restMode';
  var MOTION_KEY = 'godatalize-motion';
  var mq = window.matchMedia ? window.matchMedia('(prefers-color-scheme: dark)') : null;

  function readPref() {
    try {
      var raw = typeof localStorage !== 'undefined' ? localStorage.getItem(STORAGE_KEY) : null;
      if (raw === 'true' || raw === 'dark') return 'dark';
      if (raw === 'false' || raw === 'light') return 'light';
      return 'auto';
    } catch (_e) {
      return 'auto';
    }
  }

  function readMotion() {
    try {
      var m = typeof localStorage !== 'undefined' ? localStorage.getItem(MOTION_KEY) : null;
      return m === 'reduced' ? 'reduced' : 'full';
    } catch (_e) {
      return 'full';
    }
  }

  function resolveDark(pref) {
    if (pref === 'dark') return true;
    if (pref === 'light') return false;
    return !!(mq && mq.matches);
  }

  function applyTheme(isDark, pref) {
    var bg = isDark ? '#0a0e14' : '#f5f7fa';
    var fg = isDark ? '#e8edf4' : '#0a0e14';
    root.classList.toggle('dark', isDark);
    root.classList.toggle('light', !isDark);
    root.setAttribute('data-theme', isDark ? 'dark' : 'light');
    root.setAttribute('data-theme-pref', pref);
    root.style.setProperty('--bg-color', bg);
    root.style.setProperty('--text-color', fg);
  }

  var initialPref = readPref();
  applyTheme(resolveDark(initialPref), initialPref);
  root.setAttribute('data-motion', readMotion());
  window.enjoyTheVue = false;

  if (mq && mq.addEventListener) {
    mq.addEventListener('change', function (e) {
      var currentPref = readPref();
      if (currentPref !== 'auto') return;
      applyTheme(!!e.matches, 'auto');
    });
  }

  document.addEventListener('DOMContentLoaded', function () {
    var reloadBtn = document.querySelector('[data-action="reload-page"]');
    if (reloadBtn) {
      reloadBtn.addEventListener('click', function () {
        window.location.reload();
      });
    }
  });
})();
