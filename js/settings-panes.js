/* js/settings-panes.js
   Author: Claude Code, 2026-12-13 (style refresh AREA 1, Zach picked concept 2 "Two-pane").
   Settings page layout only: builds the grouped list of settings (with each one's current value) and keeps it in step.
   Wide screens: the list stays on the left, the settings stay on the right, and the row for the setting you are on
   lights up. Under 900px the list sits at the top and each row jumps to its setting.
   Every section stays a direct child of <main> and stays in the page (the account scripts and the tests rely on that);
   nothing is saved here and no setting changes. Without this file the page looks and works as before. */
(function () {
  'use strict';
  var main = document.getElementById('main');
  if (!main || !main.classList.contains('settings')) return;

  /* Group and short label for each known section; anything new lands in "More". */
  var GROUPS = [
    { label: 'How it looks', ids: ['themeSettings', 'nameSettings'] },
    { label: 'Your school', ids: ['districtSettings', 'classListSettings'] },
    { label: 'More', ids: ['moreSettings'] },
    { label: 'Your account', ids: ['maAccSettings', 'maChangePassword', 'maBugReport', 'maDeleteAccount', 'maResetAccount'] }
  ];
  var SHORT = { nameSettings: 'Your name', districtSettings: 'District', moreSettings: 'Other settings' };
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
  function heading(sec) { return sec.querySelector(':scope > h2') || sec.querySelector('h2'); }
  function sections() {
    return Array.prototype.filter.call(main.children, function (s) {
      return s.tagName === 'SECTION' && !s.hidden && s.id && heading(s) && getComputedStyle(s).display !== 'none';
    });
  }

  /* Current value shown on the right of a row (plain text only). */
  function value(id) {
    try {
      if (id === 'themeSettings') { var t = document.getElementById('themeCurrentName'); return t ? t.textContent.trim() : ''; }
      if (id === 'nameSettings') { var N = window.MATeacher; return N && N.school ? N.school() : ''; }
      if (id === 'districtSettings') {
        var s = document.getElementById('districtSelect'); if (!s || s.selectedIndex < 0) return '';
        return s.options[s.selectedIndex].text.replace(/\s+(Union|Unified)?\s*School District$/i, '');
      }
      if (id === 'classListSettings') {
        var C = window.MAClasses; if (!C || !C.classes) return '';
        var list = C.classes().filter(function (c, i, all) { return !(all.length === 1 && !c.students.length && (!c.name || c.name === 'My class')); });
        return list.length ? list.length + (list.length === 1 ? ' class' : ' classes') : 'None yet';
      }
    } catch (e) { /* a value is only a hint: never block the list */ }
    return '';
  }

  var nav = el('nav', 'sp-nav'); nav.id = 'settingsNav'; nav.setAttribute('aria-label', 'Settings list');
  var lastSig = '';
  function build() {
    var secs = sections(), byId = {};
    secs.forEach(function (s) { byId[s.id] = s; });
    var known = {}, groups = GROUPS.map(function (g) { g.ids.forEach(function (i) { known[i] = true; }); return { label: g.label, list: g.ids.filter(function (i) { return byId[i]; }) }; });
    secs.forEach(function (s) { if (!known[s.id]) groups[2].list.push(s.id); });
    var sig = groups.map(function (g) { return g.list.map(function (i) { return i + '=' + (SHORT[i] || heading(byId[i]).textContent.trim()) + '|' + value(i); }).join(','); }).join(';');
    if (sig !== lastSig) {
      lastSig = sig;
      var cur = nav.querySelector('[aria-current]'), curId = cur && cur.getAttribute('data-sec');
      nav.textContent = '';
      groups.forEach(function (g, gi) {
        if (!g.list.length) return;
        var gid = 'spGroup' + gi;
        var p = el('p', 'sp-group', g.label); p.id = gid;
        var ul = el('ul', 'sp-list'); ul.setAttribute('aria-labelledby', gid);
        g.list.forEach(function (id) {
          var a = el('a', 'sp-row'); a.href = '#' + id; a.setAttribute('data-sec', id);
          a.append(el('span', 'sp-name', SHORT[id] || heading(byId[id]).textContent.trim()));
          var v = value(id); if (v) a.append(el('span', 'sp-val', v));
          if (id === curId) a.setAttribute('aria-current', 'true');
          var li = el('li'); li.appendChild(a); ul.appendChild(li);
        });
        nav.append(p, ul);
      });
    }
    /* The list fills the left column from the first row to the last (wide screens; see css/settings-panes.css). */
    var rows = Array.prototype.filter.call(main.children, function (c) { return c !== nav && c.tagName !== 'NOSCRIPT' && getComputedStyle(c).display !== 'none'; }).length;
    nav.style.setProperty('--sp-rows', String(Math.max(1, rows)));
    if (nav.parentNode !== main) { var hero = main.querySelector(':scope > .cdp-hero'); main.insertBefore(nav, hero ? hero.nextSibling : main.firstChild); }
    spy();
  }

  /* Light up the row for the setting at the top of the screen. */
  function headerH() { var h = document.getElementById('siteHeader'); return h && getComputedStyle(h).position === 'sticky' ? h.offsetHeight : 0; }
  var lockUntil = 0;
  function spy() {
    document.documentElement.style.setProperty('--sp-top', headerH() + 'px');
    var secs = sections(); if (!secs.length) return;
    var line = headerH() + Math.min(160, window.innerHeight * 0.3), pick = secs[0];
    secs.forEach(function (s) { if (s.getBoundingClientRect().top <= line) pick = s; });
    if (Date.now() < lockUntil) return;   /* just jumped from a row: that row stays lit */
    Array.prototype.forEach.call(nav.querySelectorAll('.sp-row'), function (a) {
      if (a.getAttribute('data-sec') === pick.id) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current');
    });
  }

  /* Rows jump to their setting and move keyboard focus to its heading. */
  nav.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('.sp-row'); if (!a) return;
    var sec = document.getElementById(a.getAttribute('data-sec')); if (!sec) return;
    e.preventDefault();
    lockUntil = Date.now() + 1500; setTimeout(spy, 1600);
    sec.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
    var h = heading(sec); if (h) { if (!h.hasAttribute('tabindex')) h.setAttribute('tabindex', '-1'); h.focus({ preventScroll: true }); }
    try { history.replaceState(null, '', '#' + sec.id); } catch (err) { /* file:// or blocked: the jump still works */ }
    Array.prototype.forEach.call(nav.querySelectorAll('.sp-row'), function (r) { if (r === a) r.setAttribute('aria-current', 'true'); else r.removeAttribute('aria-current'); });
  });

  var queued = false;
  function soon() { if (queued) return; queued = true; requestAnimationFrame(function () { queued = false; build(); }); }
  var scrollQ = false;
  window.addEventListener('scroll', function () { if (scrollQ) return; scrollQ = true; requestAnimationFrame(function () { scrollQ = false; spy(); }); }, { passive: true });
  window.addEventListener('resize', soon);
  ['ma:theme', 'ma:classes', 'input', 'change'].forEach(function (ev) { document.addEventListener(ev, soon); });
  window.addEventListener('storage', soon);
  /* The account scripts add, show and hide sections after sign-in; follow them. */
  if (window.MutationObserver) new MutationObserver(function (list) {
    for (var i = 0; i < list.length; i++) if (!nav.contains(list[i].target)) { soon(); return; }
  }).observe(main, { childList: true, subtree: true, attributes: true, attributeFilter: ['hidden'], characterData: true });

  main.classList.add('sp-on');
  build();
  /* Opened with a link like settings/#classListSettings: light that row, even when the page cannot scroll far enough. */
  (function () {
    var id = decodeURIComponent((location.hash || '').slice(1)), a = id && nav.querySelector('.sp-row[data-sec="' + id.replace(/"/g, '') + '"]');
    if (!a) return;
    lockUntil = Date.now() + 1500; setTimeout(spy, 1600);
    Array.prototype.forEach.call(nav.querySelectorAll('.sp-row'), function (r) { if (r === a) r.setAttribute('aria-current', 'true'); else r.removeAttribute('aria-current'); });
  })();
  window.addEventListener('load', soon);
})();
