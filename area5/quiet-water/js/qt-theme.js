/* js/qt-theme.js: Quiet Time shows the site theme. (Judge, 2026-12-14, Area 5.)
   Reads the theme the rest of the site already saved (localStorage "ma:settings:v1" .theme, same as js/theme.js) and sets html[data-theme] so css/qt-refresh.css
   can pick that theme's colors. Read only: it never saves anything. Loaded in <head> (no defer) so there is no flash. Default = no attribute. */
(function () {
  var KEY = 'ma:settings:v1', OK = ['fall', 'winter', 'spring', 'summer', 'ocean', 'western', 'lava'];
  function paint() {
    var t = 'default';
    try { var s = JSON.parse(localStorage.getItem(KEY) || 'null'); if (s && OK.indexOf(s.theme) >= 0) t = s.theme; } catch (e) { /* storage blocked: Default */ }
    var r = document.documentElement;
    if (t === 'default') r.removeAttribute('data-theme'); else r.setAttribute('data-theme', t);
  }
  paint();
  window.addEventListener('storage', function (e) { if (e.key === KEY) paint(); });
})();
