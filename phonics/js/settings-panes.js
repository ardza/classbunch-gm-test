/* js/settings-panes.js
   Author: Claude Code, 2026-12-13 (style refresh AREA 1, Zach picked concept 2 "Two-pane": one setting at a time).
   Settings page layout only. It builds the grouped list of settings (each row shows the setting's current value) and
   shows ONE setting at a time:
     - 900px and wider: the list stays on the left, the chosen setting shows on the right (the first one opens by default).
     - Narrower: the list is one screen; a row opens that setting as the next screen, with "Back to the list".
   Links like settings/#classListSettings open that setting directly. Every section stays a direct child of <main>
   (the account scripts and the tests rely on that). Closed settings get the class "sp-shut"; this file never touches
   a section's hidden attribute, which belongs to the account scripts. Nothing is saved here and no setting changes.
   Claude Code, 2026-12-14 (Zach's decision): Change my password, Reset my account and Delete my account have no row of
   their own. Once you are signed in they sit INSIDE "Your account" (#maAccSettings): Change my password just above
   Sign out, then a separate "Account data" part with Reset and Delete. Only where they sit changes: their ids, the
   account scripts that fill them, every control and every confirmation are the same. Links to their ids
   (settings/#maChangePassword, #maResetAccount, #maDeleteAccount, or a control inside them) open Your account at that part. */
(function () {
  'use strict';
  var main = document.getElementById('main');
  if (!main || !main.classList.contains('settings')) return;

  /* Group and short label for each known section; anything new lands in "More". */
  var GROUPS = [
    { label: 'How it looks', ids: ['themeSettings', 'nameSettings'] },
    { label: 'Your school', ids: ['districtSettings', 'classListSettings'] },
    { label: 'More', ids: ['moreSettings'] },
    { label: 'Your account', ids: ['maAccSettings', 'maBugReport'] }
  ];
  /* The parts that live inside Your account. References are kept, because the account script rebuilds the card with
     innerHTML (that takes them off the page for a moment); place() puts them back in the new card. */
  var ACC = 'maAccSettings';
  var INNER = ['maChangePassword', 'maResetAccount', 'maDeleteAccount'];
  var part = {}; INNER.forEach(function (id) { part[id] = document.getElementById(id); });
  var SHORT = { nameSettings: 'Your name', districtSettings: 'District', moreSettings: 'Other settings' };
  var wideQ = window.matchMedia ? window.matchMedia('(min-width: 900px)') : { matches: true };

  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
  function heading(sec) { return sec.querySelector(':scope > h2') || sec.querySelector('h2'); }
  function each(list, fn) { Array.prototype.forEach.call(list, fn); }
  function allSections() { return Array.prototype.filter.call(main.children, function (s) { return s.tagName === 'SECTION' && s.id && INNER.indexOf(s.id) < 0 && heading(s); }); }
  /* A setting is on the page unless the account scripts hid it (hidden attribute) or a stylesheet hides it. */
  function shown(s) { return !s.hidden && (s.classList.contains('sp-shut') || getComputedStyle(s).display !== 'none'); }
  function sections() { return allSections().filter(shown); }
  function label(s) { return SHORT[s.id] || heading(s).textContent.trim(); }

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
      if (id === 'maAccSettings') { var p = document.querySelector('#maAccSettings .maAccPlan'); return p ? p.textContent.trim() : ''; }
    } catch (e) { /* a value is only a hint: never block the list */ }
    return '';
  }

  /* The old numbered-card classes are gone; sections the account scripts add later (Report a Bug) get the new class too. */
  function tidy(s) {
    if (!s.classList.contains('sp-sec')) s.classList.add('sp-sec');
    if (s.classList.contains('set-sec')) s.classList.remove('set-sec');
    if (s.classList.contains('cdp-card')) s.classList.remove('cdp-card');
  }

  /* "Account data": the calm lower part of Your account, with Reset my account and Delete my account. */
  var accData = el('div', 'sp-accdata'); accData.id = 'spAccData'; accData.setAttribute('role', 'group'); accData.setAttribute('aria-labelledby', 'spAccDataH');
  var accDataH = el('h3', null, 'Account data'); accDataH.id = 'spAccDataH';
  accData.append(accDataH, el('p', 'hint', 'Start over with an empty account, or delete it.'));
  function partOf(id) {   /* the inner part an id belongs to: one of INNER, or null */
    var t = id && document.getElementById(id);
    for (var i = 0; i < INNER.length; i++) { var p = part[INNER[i]]; if (p && (id === INNER[i] || (t && p.contains(t)))) return INNER[i]; }
    return null;
  }
  /* Put the parts where they belong: inside the card when it is on the page, otherwise back in <main> (shut, no row). */
  function place() {
    var card = document.getElementById(ACC), cp = part.maChangePassword, rs = part.maResetAccount, dl = part.maDeleteAccount;
    if (card && card.parentNode === main && !card.hidden) {
      var out = null;
      for (var c = card.firstElementChild; c; c = c.nextElementSibling) if (c.classList.contains('maAccOutRow')) { out = c; break; }
      var after = out || (accData.parentNode === card ? accData : null);   /* Change my password sits just above Sign out */
      if (cp && (cp.parentNode !== card || cp.nextElementSibling !== after)) card.insertBefore(cp, after);
      if (out ? out.nextElementSibling !== accData : accData.parentNode !== card) card.insertBefore(accData, out ? out.nextSibling : null);
      if (rs && (rs.parentNode !== accData || rs.previousElementSibling !== accData.children[1])) accData.insertBefore(rs, accData.children[2] || null);
      if (dl && (dl.parentNode !== accData || dl.previousElementSibling !== rs)) accData.insertBefore(dl, rs ? rs.nextSibling : null);
      var any = [rs, dl].some(function (x) { return x && !x.hidden; });
      if (accData.hidden === any) accData.hidden = !any;
      INNER.forEach(function (id) { var x = part[id]; if (x) { x.classList.remove('sp-shut'); x.classList.remove('sp-open'); } });
    } else {
      if (accData.parentNode) accData.parentNode.removeChild(accData);
      INNER.forEach(function (id) {
        var x = part[id]; if (!x) return;
        if (x.parentNode !== main) main.appendChild(x);
        if (!x.classList.contains('sp-shut')) x.classList.add('sp-shut');
      });
    }
  }

  var nav = el('nav', 'sp-nav'); nav.id = 'settingsNav'; nav.setAttribute('aria-label', 'Settings list');
  var back = el('button', 'sp-back', 'Back to the list'); back.type = 'button'; back.id = 'spBack';
  var openId = null;     /* the setting on show, or null for the list screen (phones) */
  var wanted = null;     /* a setting a link asked for that is not on the page yet (account sections show after sign-in) */
  var target = null;     /* a part inside Your account that a link asked for (scrolled to once Your account opens) */
  var late = null;       /* an id in the address that is not on the page yet (for example the current-password box) */
  var lastSig = '';

  function rowFor(id) { return nav.querySelector('.sp-row[data-sec="' + String(id).replace(/["\\]/g, '') + '"]'); }
  function headerH() { var h = document.getElementById('siteHeader'); return h && getComputedStyle(h).position === 'sticky' ? h.offsetHeight : 0; }

  function build() {
    place();
    if (late && document.getElementById(late)) { var w0 = resolve(late); if (w0) wanted = w0; }
    var all = allSections(); all.forEach(tidy);
    var secs = all.filter(shown), byId = {};
    secs.forEach(function (s) { byId[s.id] = s; });
    var known = {}, groups = GROUPS.map(function (g) { g.ids.forEach(function (i) { known[i] = true; }); return { label: g.label, list: g.ids.filter(function (i) { return byId[i]; }) }; });
    secs.forEach(function (s) { if (!known[s.id]) groups[2].list.push(s.id); });
    var sig = groups.map(function (g) { return g.list.map(function (i) { return i + '=' + label(byId[i]) + '|' + value(i); }).join(','); }).join(';');
    if (sig !== lastSig) {
      lastSig = sig;
      var hadFocus = nav.contains(document.activeElement) && document.activeElement.getAttribute('data-sec');
      nav.textContent = '';
      groups.forEach(function (g, gi) {
        if (!g.list.length) return;
        var gid = 'spGroup' + gi;
        var p = el('p', 'sp-group', g.label); p.id = gid;
        var ul = el('ul', 'sp-list'); ul.setAttribute('aria-labelledby', gid);
        g.list.forEach(function (id) {
          var a = el('a', 'sp-row'); a.href = '#' + id; a.setAttribute('data-sec', id); a.setAttribute('aria-controls', id);
          a.append(el('span', 'sp-name', label(byId[id])));
          var v = value(id); if (v) a.append(el('span', 'sp-val', v));
          var li = el('li'); li.appendChild(a); ul.appendChild(li);
        });
        nav.append(p, ul);
      });
      if (hadFocus) { var r = rowFor(hadFocus); if (r) r.focus({ preventScroll: true }); }
    }
    var hero = main.querySelector(':scope > .cdp-hero');
    if (nav.parentNode !== main) main.insertBefore(nav, hero ? hero.nextSibling : main.firstChild);
    if (back.previousElementSibling !== nav) main.insertBefore(back, nav.nextSibling);
    if (wanted && byId[wanted]) { var w = wanted; wanted = null; show(w, { focus: false }); return; }
    if (openId && !byId[openId]) openId = null;            /* that setting left the page (for example after signing out) */
    paint();
  }

  /* Show the open setting, shut the rest, light its row. */
  function paint() {
    var secs = sections();
    if (!openId && wideQ.matches && secs.length) openId = secs[0].id;   /* wide screens always show one setting */
    allSections().forEach(function (s) { s.classList.toggle('sp-shut', s.id !== openId); s.classList.toggle('sp-open', s.id === openId); });
    main.classList.toggle('sp-detail', !!openId);
    each(nav.querySelectorAll('.sp-row'), function (a) {
      if (a.getAttribute('data-sec') === openId) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current');
    });
    document.documentElement.style.setProperty('--sp-top', headerH() + 'px');
  }

  function show(id, opts) {
    opts = opts || {};
    var sec = document.getElementById(id);
    if (!sec || sec.parentNode !== main || sec.tagName !== 'SECTION') return false;
    if (!shown(sec)) { wanted = id; return false; }
    openId = id; paint();
    var inner = target && part[target] && sec.contains(part[target]) && !part[target].hidden ? part[target] : null;
    if (inner || id !== ACC) target = null;
    if (opts.focus !== false) {
      var h = inner ? inner.querySelector('h3') : heading(sec);
      if (h) { if (!h.hasAttribute('tabindex')) h.setAttribute('tabindex', '-1'); h.focus({ preventScroll: true }); }
    }
    if (inner) { inner.scrollIntoView({ block: 'start' }); window.scrollBy(0, -(headerH() + 12)); return true; }
    if (!wideQ.matches) window.scrollTo(0, 0);
    else { var top = main.getBoundingClientRect().top + window.pageYOffset - headerH() - 8; if (window.pageYOffset > top) window.scrollTo(0, Math.max(0, top)); }
    return true;
  }

  function toList(focusRow) {
    var was = openId; openId = null; paint();
    if (!wideQ.matches) window.scrollTo(0, 0);
    if (focusRow && was) { var r = rowFor(was) || nav.querySelector('.sp-row'); if (r) r.focus({ preventScroll: true }); }
  }

  /* Which setting does the address ask for? The id of a section, or of anything inside one. */
  function fromHash() {
    /* A broken link such as #%E0%A4 must not throw: it simply opens nothing special. */
    var id = ''; try { id = decodeURIComponent((location.hash || '').slice(1)); } catch (e) { id = ''; }
    return resolve(id);
  }
  function resolve(id) {
    late = null;
    if (!id) return null;
    if (!document.getElementById(id) && !GROUPS.some(function (g) { return g.ids.indexOf(id) >= 0; })) { late = id; return null; }   /* a control the account script has not made yet */
    var p = partOf(id); if (p) { target = p; return ACC; }   /* a part inside Your account: open Your account there */
    var t = document.getElementById(id), sec = t && t.closest ? t.closest('main.settings > section') : null;
    if (sec) return sec.id;
    return GROUPS.some(function (g) { return g.ids.indexOf(id) >= 0; }) ? id : null;
  }
  function route() {
    var id = fromHash();
    if (id) { if (id !== openId && !show(id, { focus: true })) wanted = id; return; }
    /* No setting in the address (Back to the first page of history): phones show the list, wide screens the first setting. */
    if (!wideQ.matches) { if (openId) toList(true); else paint(); return; }
    openId = null; paint();
  }

  /* A row opens its setting and adds a step to the browser history, so a phone's own Back button returns to the list. */
  nav.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('.sp-row'); if (!a) return;
    if (e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;   /* new tab or window: the browser handles it */
    e.preventDefault();
    var id = a.getAttribute('data-sec'); target = null;
    try { if (location.hash.slice(1) !== id) history.pushState({ sp: id }, '', '#' + id); } catch (err) { /* file:// or blocked: still opens */ }
    show(id, { focus: true });
  });
  back.addEventListener('click', function () {
    var st = history.state;
    if (st && st.sp && st.sp === openId) { history.back(); return; }   /* this page added that step: step back to the list */
    try { history.pushState(null, '', location.pathname + location.search); } catch (err) { /* still goes back */ }
    toList(true);
  });
  window.addEventListener('hashchange', route);
  window.addEventListener('popstate', route);

  var queued = false;
  function soon() { if (queued) return; queued = true; requestAnimationFrame(function () { queued = false; build(); }); }
  if (wideQ.addEventListener) wideQ.addEventListener('change', soon); else if (wideQ.addListener) wideQ.addListener(soon);
  window.addEventListener('resize', soon);
  ['ma:theme', 'ma:classes', 'input', 'change'].forEach(function (ev) { document.addEventListener(ev, soon); });
  window.addEventListener('storage', soon);
  /* The account scripts add, show and hide sections after sign-in; follow them. Our own class toggles are skipped. */
  if (window.MutationObserver) new MutationObserver(function (list) {
    for (var i = 0; i < list.length; i++) {
      var m = list[i], t = m.target;
      if (nav.contains(t) || t === back || t === nav) continue;
      if (m.type === 'childList' && t.id === ACC) place();   /* the card was rebuilt: put the parts back right away */
      if (m.type === 'attributes' && m.attributeName === 'class' && (t === main || (t.parentNode === main && t.tagName === 'SECTION' && !t.classList.contains('set-sec')))) continue;
      soon(); return;
    }
  }).observe(main, { childList: true, subtree: true, attributes: true, attributeFilter: ['hidden', 'class'], characterData: true });

  main.classList.add('sp-on');
  wanted = fromHash();
  build();
  window.addEventListener('load', soon);
  window.MASettingsPanes = { open: function (id) { var p = partOf(id); if (p) { target = p; id = ACC; } return show(id, { focus: true }); }, list: function () { toList(false); }, current: function () { return openId; } };
})();
