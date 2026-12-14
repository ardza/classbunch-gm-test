/* Offline support for the dashboard and countdown (scope = this folder). Quiet Time has its own service worker in /quiet-water/. */
const CACHE = 'ma-site-v102';   // Judge, 2026-12-13: bumped for style refresh areas 1+2+3 (claude/refresh-area3 92638e0 (Areas 1+2+3), incl. settings-concepts a562869): css/refresh.css?v=1 + Area 1 settings-panes.css/js ?v=1 added, site.css v71, theme.js v54, season.js v53, settings-page.js v51, tools.css v58, group-maker.css v4 (Area 3). Earlier: Judge, 2026-12-13: bumped for the bottom band (judge/bottom-band-1212 94067a7) + Today's focus slider (judge/focus-fit-1212 6388af7): site.css v70, season.js v52, dashboard.js v70. Earlier: Judge, 2026-12-12: bumped for BunchMaker stations (claude/group-maker-stations 0f53e51) + BunchMaker rename / Tools dropdown move (judge/group-maker-tools-dropdown-1212)
const ASSET_V = '6';
const FILES = ['./', 'index.html', 'privacy.html', 'terms.html', 'student-privacy.html', 'accessibility.html', 'contact.html', 'countdown/', 'settings/', 'classroom-tools/', 'classroom-tools/base-ten/', 'classroom-tools/fractions/', 'classroom-tools/number-line/', 'classroom-tools/ten-frame/', 'classroom-tools/hundred-chart/', 'classroom-tools/scoreboard/', 'classroom-tools/xy-axis/', 'classroom-tools/pie-chart/', 'classroom-tools/group-maker/', 'classroom-tools/spinner/', 'classroom-tools/dice/', 'classroom-tools/manipulatives/', 'classroom-tools/document/', 'classroom-tools/whiteboard/', 'games/', 'games/matching/', 'games/password/', 'games/hangman/', 'games/scramble/',
  'css/refresh.css?v=1', 'css/settings-panes.css?v=1', 'js/settings-panes.js?v=1', 'css/site.css?v=71', 'css/shortcut-picker.css?v=1', 'js/nav-menu.js?v=46', 'css/tools.css?v=58', 'css/games.css?v=60', 'css/game-tug-of-war.css?v=60', 'css/game-cactus-garden.css?v=60', 'css/math-games-present.css?v=1', 'js/games-present.js?v=54', 'js/math-games-present.js?v=1', 'js/games-data.js?v=44', 'js/define.js?v=46', 'js/games-common.js?v=56', 'js/game-picker.js?v=6', 'js/game-matching.js?v=56', 'js/game-password.js?v=50', 'js/game-hangman.js?v=51', 'js/game-scramble.js?v=51', 'js/lava-bg.js?v=44', 'js/lava-float.js?v=60', 'js/lava-float-app.js?v=60', 'css/lava-float.css?v=60', 'js/noise-climber.js?v=59', 'css/noise-climber.css?v=59', 'js/teacher-name.js?v=55', 'js/tools-common.js?v=44', 'js/usage.js?v=44', 'js/tool-base-ten.js?v=44', 'js/tool-fractions.js?v=44', 'js/tool-number-line.js?v=44', 'js/tool-ten-frame.js?v=44', 'js/tool-hundred-chart.js?v=44', 'js/tool-scoreboard.js?v=50', 'js/tool-xy-axis.js?v=44', 'js/tool-spinner.js?v=51', 'js/tool-dice.js?v=50', 'js/tool-icons.js?v=55', 'js/tool-document.js?v=54', 'js/tool-whiteboard.js?v=55', 'js/tool-whiteboard-live.js?v=53', 'classroom-tools/group-maker/group-maker.css?v=4', 'classroom-tools/group-maker/group-maker-core.js?v=4', 'classroom-tools/group-maker/group-maker-stations.js?v=1', 'classroom-tools/group-maker/group-maker.js?v=4',
  'js/theme.js?v=54', 'js/settings-page.js?v=51', 'js/season.js?v=53',
  'js/calendar-data.js?v=44', 'js/countdown-core.js?v=44', 'js/countdown-view.js?v=44',
  'js/countdown-page.js?v=51', 'js/weather.js?v=45', 'js/lunch.js?v=44', 'js/district.js?v=44', 'js/lunch-ramona.js?v=44', 'js/classes.js?v=50', 'js/spin-wheel.js?v=1', 'images/wheel/wheel-needle.svg', 'brand/logo/logo-icon.svg', 'js/dashboard.js?v=70',
  'icon.svg', 'favicon-32.png', 'apple-touch-icon.png', 'site.webmanifest'];
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('ma-site-') && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  if (/^\/(admin-console-[0-9]+|_test-accounts)\//.test(u.pathname) || /\/api\//.test(u.pathname)) return;   // admin pages and account API calls are never cached here
  if (u.pathname.startsWith(new URL('quiet-water/', self.registration.scope).pathname)) return;   // Quiet Time manages itself
  const isAsset = /\.(js|css|html)$/.test(u.pathname) || u.pathname.endsWith('/') || /index\.html$/.test(u.pathname);
  e.respondWith((async () => {
    try {
      const r = await fetch(e.request, isAsset ? { cache: 'no-store' } : {});
      if (r.ok) { const copy = r.clone(); caches.open(CACHE).then(c => c.put(e.request, copy)); }
      return r;
    } catch (err) {
      const m = await caches.match(e.request) || await caches.match(e.request, { ignoreSearch: true });
      return m || caches.match('./');
    }
  })());
});
