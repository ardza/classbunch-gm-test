/* Claude, 2026-12-12: Group Maker page code: class list, levels, rules, drag and drop, saved groups, Present view and print. */
/* Claude, 2026-12-13: third tab, Stations rotation (group-maker-stations.js), wired into the tabs, Present, the class print and saving. */
/* Group Maker (Classroom tools). The grouping rules live in group-maker-core.js (MAGroupCore); this file is the page.
   Students come from the site's class list (js/classes.js, ma:classes:v1) and are shown as first name + last initial only.
   Everything the teacher sets (level names, each student's reading and math level, keep-apart / stay-together rules, the groups
   on screen and the saved groups) is kept in localStorage under ma:group-maker:v1. When signed in, the accounts sync sends that key
   to the teacher's own account, so it follows her to another device. Nothing here is ever sent to Live whiteboard or any shared link.
   Present and "Print for the class": the teacher view (#gmTeacher, the only place levels are drawn) is taken OUT of the page and a
   new view is drawn from MAGroupCore.forProjector(), a copy with only names and group colors. Levels are never hidden with CSS.
   Room map: desks on a map of the room (S.room, one room for every class) and who sits where (work().seats, saved with each set).
   Its Present view and class print are drawn from MAGroupCore.forProjectorMap(): desks, names and group colors only.
   Away today: kept in this tab's sessionStorage (gm:away:v1), never in localStorage or the account; it resets each day.
   Undo: the last 30 changes to groups, seats and desks, in memory for this visit.
   For tests: window.MAGroupMaker exposes the state and a few actions. */
(function () {
  'use strict';
  var C = window.MAGroupCore, KEY = C.KEY;
  var main = document.getElementById('main'), teacher = document.getElementById('gmTeacher');
  /* finds teacher-view parts also while that view is out of the page (Present, class print) */
  function $(s) { return document.querySelector(s) || teacher.querySelector(s); }
  var S = C.normalize(null), lastRaw = null, project = null, printing = false;
  var bulk = { on: false, picked: {} };

  /* ---------- storage ---------- */
  function load() {
    var raw = null; try { raw = localStorage.getItem(KEY); } catch (e) { raw = null; }
    var v = null; try { v = JSON.parse(raw || 'null'); } catch (e) { v = null; }
    S = C.normalize(v); lastRaw = raw;
  }
  function save() {
    try { var s = JSON.stringify(S); localStorage.setItem(KEY, s); lastRaw = s; } catch (e) { /* storage blocked: keep working */ }
  }
  /* another tab, or the account sync after sign-in, changed the saved value: take it, unless the teacher is in the middle of something */
  function reloadIfChanged() {
    if (drag || mapDrag || !$('#dlg').hidden) return;
    var raw = null; try { raw = localStorage.getItem(KEY); } catch (e) { return; }
    if (raw !== lastRaw) { load(); hist = []; paint(); }
    else if (rosterSig() !== lastRosterSig) paint();
  }
  window.addEventListener('storage', function (e) { if (e.key === KEY || e.key === 'ma:classes:v1') reloadIfChanged(); });
  window.addEventListener('ma-acc-state', reloadIfChanged);
  window.addEventListener('ma:sync-pulled', reloadIfChanged);
  document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'visible') reloadIfChanged(); });
  setInterval(reloadIfChanged, 1500);

  /* ---------- the class list ---------- */
  function classList() { var m = window.MAClasses; try { return m ? m.classes() : []; } catch (e) { return []; } }
  function currentClassId() { var m = window.MAClasses; try { return m ? m.currentId() : ''; } catch (e) { return ''; } }
  function work() {
    if (!S.work) S.work = C.cleanSet({ id: C.uid('s'), name: '', classId: currentClassId(), groups: [] });
    var ids = classList().map(function (c) { return c.id; });
    if (ids.length && ids.indexOf(S.work.classId) < 0) S.work.classId = ids.indexOf(currentClassId()) >= 0 ? currentClassId() : ids[0];
    return S.work;
  }
  function theClass() { var id = work().classId; return classList().filter(function (c) { return c.id === id; })[0] || null; }
  /* everyone on the class list, and names(): the students who are here today (everyone minus "away today") */
  function everyone() { var c = theClass(); return c ? C.roster(c.students) : []; }
  function names() { var a = awayList(); return everyone().filter(function (n) { return a.indexOf(n) < 0; }); }
  /* "Away today" lives in this tab's sessionStorage only (gm:away:v1): never synced, never in localStorage, and it resets each day */
  var AWAY_KEY = 'gm:away:v1', awayMem = null;
  function today() { var d = new Date(); return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); }
  function awayAll() {
    if (!awayMem) { try { awayMem = JSON.parse(sessionStorage.getItem(AWAY_KEY) || 'null'); } catch (e) { awayMem = null; } }
    if (!awayMem || awayMem.date !== today() || !awayMem.cls || typeof awayMem.cls !== 'object') awayMem = { date: today(), cls: {} };
    /* only classes that are still on this device: after sign-out (class lists wiped) nothing is left, and the tab copy is removed */
    var ids = {}; classList().forEach(function (c) { ids[c.id] = 1; });
    Object.keys(awayMem.cls).forEach(function (k) { if (!ids[k]) delete awayMem.cls[k]; });
    if (!Object.keys(awayMem.cls).length) { try { sessionStorage.removeItem(AWAY_KEY); } catch (e) {} }
    return awayMem;
  }
  function awayList() { var l = awayAll().cls[work().classId]; return Array.isArray(l) ? l : []; }
  function setAway(list, on) {
    var v = awayAll(), cid = work().classId, cur = awayList().filter(function (x) { return list.indexOf(x) < 0; });
    v.cls[cid] = on ? cur.concat(list) : cur;
    try { sessionStorage.setItem(AWAY_KEY, JSON.stringify(v)); } catch (e) { /* kept in memory for this visit */ }
  }
  var lastRosterSig = '';
  function rosterSig() { return JSON.stringify(classList().map(function (c) { return [c.id, c.name, c.students]; })); }
  function tagsFor(cid) {
    cid = cid || work().classId || 'none';
    if (!S.classes[cid]) S.classes[cid] = { tags: {} };
    return S.classes[cid].tags;
  }
  function tag(n) { var t = tagsFor(); if (!t[n]) t[n] = { reading: '', math: '', apart: [], together: [] }; return t[n]; }
  function levelName(basis, id) { var l = S.levels[basis].filter(function (x) { return x.id === id; })[0]; return l ? l.name : ''; }
  /* the groups as they are on screen: only students who are in the class list now */
  function visibleGroups() {
    var have = {}; names().forEach(function (n) { have[n] = true; });
    return work().groups.map(function (g) {
      return { id: g.id, name: g.name, color: g.color, locked: g.locked, members: g.members.filter(function (m) { return have[m]; }), pinned: g.pinned.filter(function (m) { return have[m]; }) };
    });
  }
  function unplaced() {
    var inG = {}; visibleGroups().forEach(function (g) { g.members.forEach(function (m) { inG[m] = true; }); });
    return names().filter(function (n) { return !inG[n]; });
  }
  function colorOf(id) { return (C.COLORS.filter(function (c) { return c.id === id; })[0] || C.COLORS[0]); }

  /* ---------- small helpers ---------- */
  function el(tag, attrs, text) {
    var e = document.createElement(tag);
    if (attrs) Object.keys(attrs).forEach(function (k) { if (attrs[k] != null) e.setAttribute(k, attrs[k]); });
    if (text != null) e.textContent = text;
    return e;
  }
  function say(t) { MATools.announce(t); }
  /* undo: the last 30 changes to the groups, seats and desks (this visit only) */
  var hist = [];
  function snap(label) {
    hist.push({ label: label, work: JSON.stringify(work()), room: JSON.stringify(S.room) }); if (hist.length > 30) hist.shift();
    paintUndo();
  }
  function paintUndo() {
    ['#undoBtn'].forEach(function (id) { var b = $(id); if (!b) return; b.disabled = !hist.length; b.title = hist.length ? 'Undo ' + hist[hist.length - 1].label : 'Nothing to undo'; });
  }
  function undo() {
    var h = hist.pop(); if (!h) return;
    S.work = C.cleanSet(JSON.parse(h.work)); S.room = C.cleanRoom(JSON.parse(h.room)); warnings = []; mapNotes = []; selDesk = null;
    save(); paint(); say('Undone: ' + h.label + '.');
  }
  var NS = 'http://www.w3.org/2000/svg';
  var ICONS = {
    lock: 'M6 11h12v10H6z|M8 11V8a4 4 0 0 1 8 0v3', unlock: 'M6 11h12v10H6z|M8 11V8a4 4 0 0 1 7.6-1.8',
    edit: 'M4 20l4-1 11-11-3-3L5 16z|M14 6l3 3', warn: 'M12 3l10 18H2z|M12 10v5|M12 18v.5'
  };
  function icon(name) {
    var sv = document.createElementNS(NS, 'svg'); sv.setAttribute('viewBox', '0 0 24 24'); sv.setAttribute('aria-hidden', 'true');
    ICONS[name].split('|').forEach(function (d) { var pa = document.createElementNS(NS, 'path'); pa.setAttribute('d', d); sv.appendChild(pa); });
    return sv;
  }
  function levelRank(basis, id) { var l = S.levels[basis]; for (var i = 0; i < l.length; i++) if (l[i].id === id) return i; return -1; }
  function pill(basis, id, withLabel) {
    var r = levelRank(basis, id), name = r >= 0 ? S.levels[basis][r].name : 'not set';
    var sp = el('span', { class: 'gm-pill ' + (r >= 0 ? 'l' + (r % 8) : 'none') });
    /* in the student list the column heads say Reading and Math; the words are kept for screen readers */
    if (withLabel) sp.appendChild(el('span', { class: 'sr' }, basis === 'reading' ? 'Reading: ' : 'Math: '));
    sp.appendChild(document.createTextNode(r >= 0 ? name : withLabel ? 'not set' : name));
    return sp;
  }
  function plural(n, one, many) { return n + ' ' + (n === 1 ? one : many); }

  /* ---------- setup panel ---------- */
  function paintSetup() {
    var w = work(), sel = $('#classSel'), list = classList();
    sel.textContent = '';
    list.forEach(function (c) { var o = el('option', { value: c.id }, (c.name || 'My class') + ' (' + plural(C.roster(c.students).length, 'student', 'students') + ')'); if (c.id === w.classId) o.selected = true; sel.appendChild(o); });
    sel.disabled = list.length < 2;
    var hint = $('#classHint'); hint.textContent = '';
    if (!everyone().length) {
      hint.appendChild(document.createTextNode('No students in this class list yet. '));
      hint.appendChild(el('a', { href: '../../settings/#classListSettings' }, 'Add your students in Settings'));
    }
    [['#basisSeg', 'basis'], ['#modeSeg', 'mode'], ['#bySeg', 'by']].forEach(function (p) {
      Array.prototype.forEach.call($(p[0]).querySelectorAll('button'), function (b) { b.setAttribute('aria-pressed', b.getAttribute('data-' + p[1]) === w[p[1]] ? 'true' : 'false'); });
    });
    var hint2 = ({ similar: 'Students at about the same level work together.', mixed: 'Each group gets a mix of levels.', random: 'Levels are not used. Rules still are.' })[w.mode];
    var setN = names().filter(function (n) { return levelRank(w.basis, (tagsFor()[n] || {})[w.basis]) >= 0; }).length;
    if (w.mode !== 'random' && names().length && setN < names().length) hint2 = setN ? hint2 + ' ' + (names().length - setN) + ' students have no ' + w.basis + ' level yet, so they count as middle.' : 'No ' + w.basis + ' levels are set yet, so these groups will be random. Tap names in Students to set levels.';
    $('#modeHint').textContent = hint2;
    $('#modeHint').classList.toggle('gm-nudge', w.mode !== 'random' && names().length > 0 && setN < names().length);
    $('#nIn').value = w.n;
    $('#nWord').textContent = w.by === 'size' ? (w.n === 1 ? 'student per group' : 'students per group') : (w.n === 1 ? 'group' : 'groups');
    var total = names().length, gc = C.groupCount(total, w.by, w.n);
    var sh = $('#sizeHint');
    if (!total) sh.textContent = '';
    else if (gc.note) sh.textContent = gc.note;
    else { var sz = C.sizes(total, gc.k); sh.textContent = plural(gc.k, 'group', 'groups') + ' of ' + (sz[0] === sz[sz.length - 1] ? sz[0] : sz[sz.length - 1] + ' or ' + sz[0]) + '.'; }
    $('#makeBtn').disabled = !total;
    $('#makeBtn').textContent = w.groups.length ? 'Shuffle again' : 'Make groups';
  }
  function setW(field, val) { work()[field] = val; save(); paintSetup(); }
  [['#basisSeg', 'basis'], ['#modeSeg', 'mode'], ['#bySeg', 'by']].forEach(function (p) {
    $(p[0]).addEventListener('click', function (e) {
      var b = e.target.closest('button'); if (!b) return;
      setW(p[1], b.getAttribute('data-' + p[1]));
      if (p[1] === 'by') { work().n = work().by === 'size' ? Math.max(2, Math.min(10, work().n === 4 ? 6 : work().n)) : Math.max(1, Math.min(8, work().n)); save(); paintSetup(); }
    });
  });
  function setN(v) { v = Math.max(work().by === 'size' ? 2 : 1, Math.min(C.LIMITS.groups, parseInt(v, 10) || 1)); setW('n', v); }
  $('#nMinus').addEventListener('click', function () { setN(work().n - 1); });
  $('#nPlus').addEventListener('click', function () { setN(work().n + 1); });
  $('#nIn').addEventListener('change', function () { setN($('#nIn').value); });
  $('#classSel').addEventListener('change', function () {
    var w = work(); if ($('#classSel').value === w.classId) return;
    S.work = C.cleanSet({ id: C.uid('s'), name: '', classId: $('#classSel').value, basis: w.basis, mode: w.mode, by: w.by, n: w.n, groups: [] });
    snap('changing the class');
    bulk.picked = {}; save(); paint(); say('Class changed. Make groups when you are ready.');
  });

  /* ---------- making groups ---------- */
  var warnings = [];
  function make() {
    var w = work(), list = names(); if (!list.length) return;
    snap(w.groups.length ? 'the shuffle' : 'making groups');
    var cur = visibleGroups();
    var r = C.makeGroups({ names: list, tags: tagsFor(), levels: S.levels, basis: w.basis, mode: w.mode, by: w.by, n: w.n, current: cur });
    var byId = {}; w.groups.forEach(function (g) { byId[g.id] = g; });
    var usedNames = {}, usedColors = {};
    r.groups.forEach(function (g) { var o = g.id && byId[g.id]; if (o) { usedNames[o.name] = 1; usedColors[o.color] = 1; } });
    var num = 1;
    w.groups = r.groups.map(function (g) {
      var o = g.id && byId[g.id];
      if (o) return { id: o.id, name: o.name, color: o.color, locked: o.locked, members: g.members, pinned: o.pinned.filter(function (m) { return g.members.indexOf(m) >= 0; }) };
      while (usedNames['Group ' + num]) num++;
      var name = 'Group ' + num; usedNames[name] = 1;
      var col = C.COLORS.filter(function (c) { return !usedColors[c.id]; })[0] || C.COLORS[num % C.COLORS.length]; usedColors[col.id] = 1;
      return { id: C.uid('g'), name: name, color: col.id, locked: false, members: g.members, pinned: [] };
    });
    warnings = r.warnings.slice(); if (r.note) warnings.unshift(r.note);
    save(); paint();
    say(plural(w.groups.length, 'group', 'groups') + ' made.' + (warnings.length ? ' ' + plural(warnings.length, 'note', 'notes') + ' to read above the groups.' : ''));
  }
  $('#makeBtn').addEventListener('click', make);

  /* every rule the groups on screen break right now, plus the notes from the last shuffle */
  function rulesNow() {
    var list = names(), t = tagsFor();
    return C.brokenRules(visibleGroups(), C.pairsFrom(t, list, 'apart'), C.pairsFrom(t, list, 'together')).map(C.ruleText);
  }
  function paintWarnings() {
    var box = $('#warnBox'), all = [], seen = {};
    var alone = names().length > 1 ? visibleGroups().filter(function (g) { return g.members.length === 1; }).map(function (g) { return g.members[0] + ' is alone in ' + g.name + '. Move someone in, or shuffle again.'; }) : [];
    warnings.concat(rulesNow(), alone).forEach(function (t) { if (!seen[t]) { seen[t] = 1; all.push(t); } });
    box.textContent = '';
    if (!all.length) { box.hidden = true; return; }
    box.appendChild(icon('warn'));
    var txt = el('div'); txt.appendChild(el('p', null, all.length === 1 ? 'Please check:' : 'Please check these:'));
    var ul = el('ul'); all.forEach(function (t) { ul.appendChild(el('li', null, t)); }); txt.appendChild(ul); box.appendChild(txt);
    box.hidden = false;
  }

  /* ---------- students list ---------- */
  function stuButton(n, opts) {
    opts = opts || {};
    var t = tagsFor()[n] || {}, b = el('button', { type: 'button', class: 'gm-stu', 'data-name': n });
    b.appendChild(el('span', { class: 'nm' }, n));
    if (opts.locked) { var lk = el('span', { class: 'lk', role: 'img', 'aria-label': 'locked', title: 'Locked in this group' }); lk.appendChild(icon('lock')); b.appendChild(lk); }
    if (opts.basis) {
      /* in a group card: only the level the groups were made by, and only when it is set */
      if (levelRank(opts.basis, t[opts.basis]) >= 0) b.appendChild(pill(opts.basis, t[opts.basis], false));
    } else {
      b.appendChild(pill('reading', t.reading, true)); b.appendChild(pill('math', t.math, true));
      var all = everyone(), ap = (t.apart || []).filter(function (x) { return all.indexOf(x) >= 0; }).length, tg = (t.together || []).filter(function (x) { return all.indexOf(x) >= 0; }).length;
      if (ap || tg) b.appendChild(el('span', { class: 'rl' }, [ap ? 'Apart: ' + ap : '', tg ? 'Together: ' + tg : ''].filter(Boolean).join(' · ')));
    }
    if (opts.away) b.appendChild(el('span', { class: 'gm-pill awaypill' }, 'Away today'));
    if (opts.bulk) b.setAttribute('aria-pressed', bulk.picked[n] ? 'true' : 'false');
    return b;
  }
  function paintRoster() {
    var ul = $('#roster'), list = everyone(), away = awayList(); ul.textContent = '';
    list.forEach(function (n) { var li = el('li', away.indexOf(n) >= 0 ? { class: 'away' } : null); li.appendChild(stuButton(n, { bulk: bulk.on, away: away.indexOf(n) >= 0 })); ul.appendChild(li); });
    if (!list.length) ul.appendChild(el('li', { class: 'gm-hint' }, 'Your students will show up here.'));
    else { var hd = el('li', { class: 'gm-rhead', 'aria-hidden': 'true' }); ['Name', 'Reading', 'Math'].forEach(function (t) { hd.appendChild(el('span', null, t)); }); ul.insertBefore(hd, ul.firstChild); }
    var sh = $('#studentsH'), num = sh.querySelector('.gm-stepnum'); sh.textContent = ''; if (num) sh.appendChild(num);
    sh.appendChild(document.createTextNode('Students' + (list.length ? ' (' + (away.length ? (list.length - away.length) + ' here, ' + away.length + ' away' : list.length) + ')' : '')));
    $('#bulkBar').hidden = !bulk.on;
    $('#bulkBtn').setAttribute('aria-pressed', bulk.on ? 'true' : 'false');
    $('#bulkBtn').textContent = bulk.on ? 'Done choosing' : 'Choose several';
    var cnt = list.filter(function (n) { return bulk.picked[n]; }).length;
    paintAway();
    $('#bulkCount').textContent = plural(cnt, 'student', 'students') + ' chosen';
    ['reading', 'math'].forEach(function (basis) {
      var sel = $(basis === 'reading' ? '#bulkReading' : '#bulkMath'), keep = sel.value; sel.textContent = '';
      S.levels[basis].forEach(function (l) { sel.appendChild(el('option', { value: l.id }, l.name)); });
      sel.appendChild(el('option', { value: '' }, 'Not set'));
      if (keep != null && Array.prototype.some.call(sel.options, function (o) { return o.value === keep; })) sel.value = keep;
    });
    $('#bulkReadingGo').disabled = $('#bulkMathGo').disabled = $('#bulkAwayGo').disabled = $('#bulkHereGo').disabled = !cnt;
  }
  $('#roster').addEventListener('click', function (e) {
    var b = e.target.closest('.gm-stu'); if (!b) return;
    var n = b.getAttribute('data-name');
    if (bulk.on) { bulk.picked[n] = !bulk.picked[n]; paintRoster(); var nb = $('#roster').querySelector('[data-name="' + CSS.escape(n) + '"]'); if (nb) nb.focus(); return; }
    studentDialog(n, b);
  });
  $('#bulkBtn').addEventListener('click', function () { bulk.on = !bulk.on; if (!bulk.on) bulk.picked = {}; paintRoster(); say(bulk.on ? 'Tap names to choose them, then set a level for all of them.' : 'Done choosing.'); });
  $('#bulkAll').addEventListener('click', function () { everyone().forEach(function (n) { bulk.picked[n] = true; }); paintRoster(); });
  function bulkAway(on) {
    var list = everyone().filter(function (n) { return bulk.picked[n]; }); if (!list.length) return;
    setAway(list, on); paint(); say(plural(list.length, 'student is', 'students are') + (on ? ' marked away today.' : ' marked here.'));
  }
  $('#bulkAwayGo').addEventListener('click', function () { bulkAway(true); });
  $('#bulkHereGo').addEventListener('click', function () { bulkAway(false); });
  $('#bulkNone').addEventListener('click', function () { bulk.picked = {}; paintRoster(); });
  function bulkSet(basis) {
    var v = $(basis === 'reading' ? '#bulkReading' : '#bulkMath').value, list = everyone().filter(function (n) { return bulk.picked[n]; });
    list.forEach(function (n) { tag(n)[basis] = v; });
    save(); paint();
    say((basis === 'reading' ? 'Reading' : 'Math') + ' level set for ' + plural(list.length, 'student', 'students') + '.');
  }
  $('#bulkReadingGo').addEventListener('click', function () { bulkSet('reading'); });
  $('#bulkMathGo').addEventListener('click', function () { bulkSet('math'); });

  /* ---------- groups (teacher view) ---------- */
  function paintGroups() {
    var box = $('#groups'), groups = visibleGroups(); box.textContent = '';
    groups.forEach(function (g, gi) {
      var col = colorOf(g.color), card = el('section', { class: 'gm-group', 'data-group': g.id, 'aria-label': g.name });
      card.style.setProperty('--gc', col.c);
      var head = el('div', { class: 'gm-ghead' });
      head.appendChild(el('span', { class: 'gm-gname' }, g.name));
      head.appendChild(el('span', { class: 'gm-gcount', title: plural(g.members.length, 'student', 'students') }, String(g.members.length)));
      var lock = el('button', { type: 'button', class: 'gm-gbtn', 'data-act': 'glock', 'aria-pressed': g.locked ? 'true' : 'false', 'aria-label': (g.locked ? 'Locked: ' : 'Lock ') + g.name, title: g.locked ? 'Locked: shuffling leaves this group alone' : 'Lock this group' });
      lock.appendChild(icon(g.locked ? 'lock' : 'unlock'));
      var edit = el('button', { type: 'button', class: 'gm-gbtn', 'data-act': 'gedit', 'aria-label': 'Edit ' + g.name + ' (name and color)', title: 'Name and color' });
      edit.appendChild(icon('edit'));
      head.appendChild(lock); head.appendChild(edit);
      card.appendChild(head);
      var ul = el('ul', { class: 'gm-members' });
      g.members.forEach(function (m) {
        var pinned = g.pinned.indexOf(m) >= 0, li = el('li', { class: 'gm-mem' + (pinned ? ' locked' : ''), 'data-name': m });
        li.appendChild(el('span', { class: 'gm-grip', 'aria-hidden': 'true', title: 'Drag to move' }, '⠿'));
        li.appendChild(stuButton(m, { locked: pinned, basis: work().basis }));
        ul.appendChild(li);
      });
      if (!g.members.length) ul.appendChild(el('li', { class: 'gm-empty' }, 'No one here yet.'));
      card.appendChild(ul);
      box.appendChild(card);
    });
    var tray = $('#tray'), left = groups.length ? unplaced() : []; tray.textContent = '';
    tray.hidden = !left.length;
    if (left.length) {
      tray.appendChild(el('p', { class: 'gm-lab' }, 'Not in a group yet (' + left.length + ')'));
      var tl = el('ul', { class: 'gm-members', 'data-group': '' });
      left.forEach(function (m) { var li = el('li', { class: 'gm-mem', 'data-name': m }); li.appendChild(el('span', { class: 'gm-grip', 'aria-hidden': 'true' }, '⠿')); li.appendChild(stuButton(m, { basis: work().basis })); tl.appendChild(li); });
      tray.appendChild(tl);
    }
    if (!groups.length) box.appendChild(startCard());
    $('#boardHint').hidden = !groups.length;
    paintSaved();
    paintWarnings();
  }
  /* who is away today: a note on the groups board with a one-tap "everyone is here" */
  function paintAway() {
    var box = $('#awayBox'), a = awayList().filter(function (n) { return everyone().indexOf(n) >= 0; }); box.textContent = '';
    box.hidden = !a.length; if (!a.length) return;
    box.appendChild(el('p', null, 'Away today: ' + a.join(', ') + '. They are left out of new groups, Present and seats until you mark them here.'));
    var b = el('button', { type: 'button', class: 'tbtn', id: 'awayClear' }, 'Everyone is here');
    b.addEventListener('click', function () { setAway(a, false); paint(); say('Everyone is marked here.'); $('#makeBtn').focus(); });
    box.appendChild(b);
  }
  /* the friendly first screen before any groups are made */
  function startCard() {
    var d = el('div', { class: 'gm-start' });
    var art = el('div', { 'aria-hidden': 'true' });
    art.innerHTML = '<svg viewBox="0 0 180 90"><g fill="#1D5FBF"><circle cx="30" cy="34" r="11"/><circle cx="52" cy="34" r="11"/><path d="M14 72c0-12 8-20 16-20s16 8 16 20zM36 72c0-12 8-20 16-20s16 8 16 20z"/></g>' +
      '<g fill="#C62828"><circle cx="90" cy="26" r="11"/><path d="M74 64c0-12 8-20 16-20s16 8 16 20z"/></g>' +
      '<g fill="#1B7F4B"><circle cx="128" cy="34" r="11"/><circle cx="150" cy="34" r="11"/><path d="M112 72c0-12 8-20 16-20s16 8 16 20zM134 72c0-12 8-20 16-20s16 8 16 20z"/></g></svg>';
    d.appendChild(art);
    if (!everyone().length) {
      d.appendChild(el('p', null, 'Add your students to get started.'));
      var a = el('a', { href: '../../settings/#classListSettings', class: 'tbtn primary' }, 'Add students in Settings'); d.appendChild(a);
      return d;
    }
    d.appendChild(el('p', null, 'Your groups will show up here.'));
    var ol = el('ol');
    ['Set reading and math levels below (you can skip this for random groups).', 'Pick how to group and how many.', 'Press Make groups.'].forEach(function (t) { ol.appendChild(el('li', null, t)); });
    d.appendChild(ol);
    return d;
  }
  $('#groups').addEventListener('click', function (e) {
    if (dragDone) { dragDone = false; return; }
    var card = e.target.closest('.gm-group'); if (!card) return;
    var gid = card.getAttribute('data-group'), g = work().groups.filter(function (x) { return x.id === gid; })[0]; if (!g) return;
    var act = e.target.closest('[data-act]'), stu = e.target.closest('.gm-stu');
    if (act && act.getAttribute('data-act') === 'glock') {
      snap((g.locked ? 'unlocking ' : 'locking ') + g.name); g.locked = !g.locked; save(); paint();
      var nb = $('#groups').querySelector('[data-group="' + gid + '"] [data-act=glock]'); if (nb) nb.focus();
      say(g.name + (g.locked ? ' is locked. Shuffling again leaves it alone.' : ' is unlocked.'));
    } else if (act && act.getAttribute('data-act') === 'gedit') groupDialog(g, act);
    else if (stu) studentDialog(stu.getAttribute('data-name'), stu);
  });
  $('#tray').addEventListener('click', function (e) {
    if (dragDone) { dragDone = false; return; }
    var stu = e.target.closest('.gm-stu'); if (stu) studentDialog(stu.getAttribute('data-name'), stu);
  });
  function groupOf(n) { return work().groups.filter(function (g) { return g.members.indexOf(n) >= 0; })[0] || null; }

  /* move one student; hard rules and locked groups say why a move cannot happen instead of breaking a rule */
  function moveCheck(n, toId) {
    var from = groupOf(n), to = work().groups.filter(function (g) { return g.id === toId; })[0];
    if (!to || (from && from.id === to.id)) return '';
    if (from && from.locked) return from.name + ' is locked. Unlock it to move ' + n + '.';
    if (to.locked) return to.name + ' is locked. Unlock it to move ' + n + ' there.';
    var t = tagsFor()[n] || {}, here = names();
    var clash = to.members.filter(function (m) { return here.indexOf(m) >= 0 && ((t.apart || []).indexOf(m) >= 0 || ((tagsFor()[m] || {}).apart || []).indexOf(n) >= 0); });
    if (clash.length) return n + ' is set to keep apart from ' + clash.join(' and ') + '. Change the rule first to put them together.';
    var buddies = from ? from.members.filter(function (m) { return m !== n && here.indexOf(m) >= 0 && ((t.together || []).indexOf(m) >= 0 || ((tagsFor()[m] || {}).together || []).indexOf(n) >= 0); }) : [];
    if (buddies.length) return n + ' is set to stay with ' + buddies.join(' and ') + '. Change the rule first to split them up.';
    return '';
  }
  function move(n, toId) {
    var why = moveCheck(n, toId);
    if (why) { warnings = [why]; paintWarnings(); say(why); return false; }
    var from = groupOf(n), to = work().groups.filter(function (g) { return g.id === toId; })[0];
    if (!to || from === to) return false;
    snap('moving ' + n);
    var wasPinned = false;
    if (from) { from.members.splice(from.members.indexOf(n), 1); var pi = from.pinned.indexOf(n); if (pi >= 0) { from.pinned.splice(pi, 1); wasPinned = true; } }
    to.members.push(n); if (wasPinned) to.pinned.push(n);
    warnings = []; save(); paint();
    say(n + ' moved to ' + to.name + '.');
    return true;
  }

  /* ---------- drag and drop (mouse anywhere on a name, touch and pen on the grip) ---------- */
  var drag = null, dragDone = false;
  function dropTarget(x, y) {
    var e = document.elementFromPoint(x, y), card = e && e.closest('.gm-group');
    return card ? card.getAttribute('data-group') : null;
  }
  function markDrop(id) { Array.prototype.forEach.call(document.querySelectorAll('.gm-group'), function (c) { c.classList.toggle('drop', c.getAttribute('data-group') === id); }); }
  teacher.addEventListener('pointerdown', function (e) {
    var mem = e.target.closest('.gm-mem'); if (!mem || e.button > 0) return;
    var onGrip = !!e.target.closest('.gm-grip');
    if (e.pointerType !== 'mouse' && !onGrip) return;   // touch: only the grip drags, so the page still scrolls with a finger on a name
    var name = mem.getAttribute('data-name'), g = groupOf(name);
    if (g && g.locked) { if (onGrip) { var why = g.name + ' is locked. Unlock it to move ' + name + '.'; warnings = [why]; paintWarnings(); say(why); } return; }
    drag = { name: name, id: e.pointerId, x: e.clientX, y: e.clientY, on: false, ghost: null, target: null };
    if (onGrip) e.preventDefault();
  });
  window.addEventListener('pointermove', function (e) {
    if (!drag || e.pointerId !== drag.id) return;
    if (!drag.on) {
      if (Math.abs(e.clientX - drag.x) + Math.abs(e.clientY - drag.y) < 8) return;
      drag.on = true; document.body.classList.add('gm-dragging');
      drag.ghost = el('div', { class: 'gm-ghost', 'aria-hidden': 'true' }, drag.name); document.body.appendChild(drag.ghost);
    }
    e.preventDefault();
    drag.ghost.style.left = e.clientX + 'px'; drag.ghost.style.top = e.clientY + 'px';
    drag.target = dropTarget(e.clientX, e.clientY); markDrop(drag.target);
    var edge = 60, h = window.innerHeight;
    if (e.clientY < edge) window.scrollBy(0, -14); else if (e.clientY > h - edge) window.scrollBy(0, 14);
  }, { passive: false });
  function endDrag(e, cancel) {
    if (!drag || (e && e.pointerId !== drag.id)) return;
    var d = drag; drag = null;
    document.body.classList.remove('gm-dragging'); markDrop(null);
    if (d.ghost) d.ghost.remove();
    if (d.on) { dragDone = true; setTimeout(function () { dragDone = false; }, 0); /* only the click that ends this drag is ignored */ if (!cancel && d.target) move(d.name, d.target); }
  }
  window.addEventListener('pointerup', function (e) { endDrag(e, false); });
  window.addEventListener('pointercancel', function (e) { endDrag(e, true); });
  /* a finger on the grip must not scroll the page while dragging (iPad Safari) */
  teacher.addEventListener('touchmove', function (e) { if (drag && drag.on) e.preventDefault(); }, { passive: false });

  /* ---------- popups ---------- */
  var dlgReturn = null, dlgClose = null;
  function openDialog(title, build, buttons, returnTo, onClose) {
    var d = $('#dlg'); $('#dlgTitle').textContent = title;
    var body = $('#dlgBody'); body.textContent = ''; build(body);
    var bb = $('#dlgBtns'); bb.textContent = '';
    (buttons || [{ text: 'Done', primary: true }]).forEach(function (b) {
      var btn = el('button', { type: 'button', class: 'tbtn' + (b.primary ? ' primary' : '') + (b.warn ? ' warn' : '') }, b.text);
      btn.addEventListener('click', function () { if (b.run && b.run() === false) return; closeDialog(); });
      bb.appendChild(btn);
    });
    dlgReturn = returnTo || null; dlgClose = onClose || null; d.hidden = false;
    var first = body.querySelector('input,select,button') || bb.querySelector('button'); if (first) first.focus();
  }
  function closeDialog() {
    var d = $('#dlg'); if (d.hidden) return;
    d.hidden = true; var f = dlgClose; dlgClose = null; if (f) f();
    paint();
    if (dlgReturn) { var sel = dlgReturn; dlgReturn = null; var t = typeof sel === 'string' ? document.querySelector(sel) : typeof sel === 'function' ? sel() : sel; if (t && document.contains(t)) t.focus(); }
  }
  $('#dlg').addEventListener('click', function (e) { if (e.target === $('#dlg')) closeDialog(); });
  $('#dlg').addEventListener('keydown', function (e) {
    if (e.key !== 'Tab') return;
    var f = Array.prototype.filter.call($('#dlg').querySelectorAll('button,input,select,textarea'), function (x) { return !x.disabled && x.getClientRects().length; });
    if (!f.length) return;
    if (e.shiftKey && document.activeElement === f[0]) { e.preventDefault(); f[f.length - 1].focus(); }
    else if (!e.shiftKey && document.activeElement === f[f.length - 1]) { e.preventDefault(); f[0].focus(); }
  });
  function retFor(n, btn) {
    var inRoster = btn && btn.closest('#roster');
    return function () { return (inRoster ? $('#roster') : teacher).querySelector('.gm-stu[data-name="' + CSS.escape(n) + '"]'); };
  }
  function levelSeg(body, basis, n) {
    var t = tag(n), wrap = el('div', { class: 'gm-field', role: 'group', 'aria-labelledby': 'dl-' + basis });
    wrap.appendChild(el('span', { class: 'gm-lab', id: 'dl-' + basis }, basis === 'reading' ? 'Reading level' : 'Math level'));
    var seg = el('div', { class: 'gm-seg' });
    S.levels[basis].concat([{ id: '', name: 'Not set' }]).forEach(function (l) {
      var b = el('button', { type: 'button', class: 'tbtn', 'aria-pressed': t[basis] === l.id ? 'true' : 'false' }, l.name);
      b.addEventListener('click', function () {
        t[basis] = l.id; save();
        Array.prototype.forEach.call(seg.children, function (x) { x.setAttribute('aria-pressed', x === b ? 'true' : 'false'); });
      });
      seg.appendChild(b);
    });
    wrap.appendChild(seg); body.appendChild(wrap);
  }
  function ruleChecks(body, n, field, other, label) {
    var t = tag(n), wrap = el('div', { class: 'gm-field' }), id = 'dr-' + field;
    wrap.appendChild(el('span', { class: 'gm-lab', id: id }, label));
    var ul = el('ul', { class: 'gm-checks', 'aria-labelledby': id }), msg = el('p', { class: 'gm-hint', role: 'status' });
    everyone().filter(function (m) { return m !== n; }).forEach(function (m) {
      var li = el('li'), lab = el('label'), cb = el('input', { type: 'checkbox', 'data-rule': field, value: m });
      cb.checked = t[field].indexOf(m) >= 0 || ((tagsFor()[m] || {})[field] || []).indexOf(n) >= 0;
      cb.addEventListener('change', function () {
        var mt = tag(m);
        if (cb.checked) {
          if (t[field].indexOf(m) < 0) t[field].push(m);
          if (mt[field].indexOf(n) < 0) mt[field].push(n);
          /* a pair cannot be both "keep apart" and "stay together" */
          var oi = t[other].indexOf(m), mo = mt[other].indexOf(n), had = oi >= 0 || mo >= 0;
          if (oi >= 0) t[other].splice(oi, 1); if (mo >= 0) mt[other].splice(mo, 1);
          var ob = $('#dlgBody').querySelector('input[data-rule="' + other + '"][value="' + CSS.escape(m) + '"]'); if (ob) ob.checked = false;
          msg.textContent = had ? (field === 'apart' ? n + ' and ' + m + ' are no longer set to stay together.' : n + ' and ' + m + ' are no longer set to keep apart.') : '';
        } else {
          var i = t[field].indexOf(m); if (i >= 0) t[field].splice(i, 1);
          var j = mt[field].indexOf(n); if (j >= 0) mt[field].splice(j, 1);
          msg.textContent = '';
        }
        save();
      });
      lab.appendChild(cb); lab.appendChild(document.createTextNode(m)); li.appendChild(lab); ul.appendChild(li);
    });
    if (!ul.children.length) ul.appendChild(el('li', { class: 'gm-hint' }, 'No other students yet.'));
    wrap.appendChild(ul); wrap.appendChild(msg); body.appendChild(wrap);
  }
  function studentDialog(n, btn) {
    var ret = retFor(n, btn);
    openDialog(n, function (body) {
      var aw = el('button', { type: 'button', class: 'tbtn gm-awaybtn', id: 'dlgAway' });
      var paintAw = function () { var on = awayList().indexOf(n) >= 0; aw.setAttribute('aria-pressed', on ? 'true' : 'false'); aw.textContent = on ? 'Away today (tap if here)' : 'Here today'; };
      aw.addEventListener('click', function () { var on = awayList().indexOf(n) < 0; setAway([n], on); paintAw(); say(n + (on ? ' is away today.' : ' is here.')); });
      paintAw(); body.appendChild(aw);
      levelSeg(body, 'reading', n);
      levelSeg(body, 'math', n);
      ruleChecks(body, n, 'apart', 'together', 'Keep apart from');
      ruleChecks(body, n, 'together', 'apart', 'Stay together with');
      var g = groupOf(n), groups = visibleGroups();
      if (groups.length) {
        var f = el('div', { class: 'gm-field' });
        f.appendChild(el('label', { class: 'gm-lab', for: 'dlgMove' }, 'Group'));
        var sel = el('select', { class: 'gm-in', id: 'dlgMove' });
        if (!g) sel.appendChild(el('option', { value: '' }, 'Not in a group yet'));
        groups.forEach(function (x) { var o = el('option', { value: x.id }, x.name + (x.locked ? ' (locked)' : '')); if (g && g.id === x.id) o.selected = true; sel.appendChild(o); });
        var note = el('p', { class: 'gm-hint', role: 'status' });
        sel.addEventListener('change', function () {
          if (!sel.value) return;
          var why = moveCheck(n, sel.value);
          if (why) { note.textContent = why; sel.value = groupOf(n) ? groupOf(n).id : ''; return; }
          move(n, sel.value); note.textContent = n + ' is now in ' + groupOf(n).name + '.';
          pin.disabled = false;
        });
        f.appendChild(sel); f.appendChild(note); body.appendChild(f);
        var pin = el('button', { type: 'button', class: 'tbtn', id: 'dlgPin', 'aria-pressed': g && g.pinned.indexOf(n) >= 0 ? 'true' : 'false' });
        pin.disabled = !g;
        var paintPin = function () { var gg = groupOf(n), on = !!(gg && gg.pinned.indexOf(n) >= 0); pin.setAttribute('aria-pressed', on ? 'true' : 'false'); pin.textContent = on ? 'Locked in this group' : 'Lock in this group'; };
        pin.addEventListener('click', function () {
          var gg = groupOf(n); if (!gg) return;
          snap('the lock on ' + n); var i = gg.pinned.indexOf(n); if (i >= 0) gg.pinned.splice(i, 1); else gg.pinned.push(n);
          save(); paintPin(); say(n + (i >= 0 ? ' is unlocked.' : ' stays in ' + gg.name + ' when you shuffle again.'));
        });
        paintPin(); body.appendChild(pin);
      }
    }, null, ret);
  }
  function groupDialog(g, btn) {
    var gid = g.id, snapped = false;
    var once = function () { if (!snapped) { snapped = true; snap('changes to ' + g.name); } };
    openDialog('Edit ' + g.name, function (body) {
      var f = el('div', { class: 'gm-field' });
      f.appendChild(el('label', { class: 'gm-lab', for: 'dlgGName' }, 'Group name'));
      var inp = el('input', { class: 'gm-in', id: 'dlgGName', type: 'text', maxlength: String(C.LIMITS.groupName), autocomplete: 'off' }); inp.value = g.name;
      inp.addEventListener('input', function () { var v = inp.value.replace(/\s+/g, ' ').trim(); if (v) { once(); g.name = v.slice(0, C.LIMITS.groupName); save(); } });
      f.appendChild(inp); body.appendChild(f);
      var cf = el('div', { class: 'gm-field' });
      cf.appendChild(el('span', { class: 'gm-lab', id: 'dlgColLab' }, 'Color'));
      var sw = el('div', { class: 'gm-swatches', role: 'radiogroup', 'aria-labelledby': 'dlgColLab' });
      C.COLORS.forEach(function (c) {
        var b = el('button', { type: 'button', class: 'gm-swatch', role: 'radio', 'aria-checked': g.color === c.id ? 'true' : 'false' }, c.name);
        b.style.background = c.c;
        b.addEventListener('click', function () { once(); g.color = c.id; save(); Array.prototype.forEach.call(sw.children, function (x) { x.setAttribute('aria-checked', x === b ? 'true' : 'false'); }); });
        sw.appendChild(b);
      });
      cf.appendChild(sw); body.appendChild(cf);
    }, null, function () { return $('#groups').querySelector('[data-group="' + gid + '"] [data-act=gedit]'); });
  }
  function levelsDialog() {
    openDialog('Level names', function (body) {
      body.appendChild(el('p', null, 'These names are only in your teacher view. Present never shows them.'));
      ['reading', 'math'].forEach(function (basis) {
        var f = el('div', { class: 'gm-field' }), lab = basis === 'reading' ? 'Reading levels' : 'Math levels', hid = 'lvh-' + basis;
        f.appendChild(el('span', { class: 'gm-lab', id: hid }, lab + ' (lowest first)'));
        var ul = el('ul', { class: 'gm-lvl-list', 'aria-labelledby': hid });
        var draw = function () {
          ul.textContent = '';
          S.levels[basis].forEach(function (l, i) {
            var li = el('li'), inp = el('input', { class: 'gm-in', type: 'text', maxlength: String(C.LIMITS.levelName), 'aria-label': lab + ' ' + (i + 1), autocomplete: 'off' }); inp.value = l.name;
            inp.addEventListener('input', function () { var v = inp.value.replace(/\s+/g, ' ').trim(); if (v) { l.name = v.slice(0, C.LIMITS.levelName); save(); } });
            var rm = el('button', { type: 'button', class: 'tbtn warn', 'aria-label': 'Remove ' + l.name }, 'Remove');
            rm.disabled = S.levels[basis].length <= 1;
            rm.addEventListener('click', function () {
              S.levels[basis].splice(i, 1);
              Object.keys(S.classes).forEach(function (cid) { var t = S.classes[cid].tags; Object.keys(t).forEach(function (n) { if (t[n][basis] === l.id) t[n][basis] = ''; }); });
              save(); draw(); var b = ul.querySelector('input'); if (b) b.focus();
            });
            li.appendChild(inp); li.appendChild(rm); ul.appendChild(li);
          });
          add.disabled = S.levels[basis].length >= C.LIMITS.levels;
        };
        var add = el('button', { type: 'button', class: 'tbtn' }, 'Add a level');
        add.addEventListener('click', function () {
          S.levels[basis].push({ id: C.uid(basis === 'reading' ? 'r' : 'm'), name: 'Level ' + (S.levels[basis].length + 1) });
          save(); draw(); var ins = ul.querySelectorAll('input'); if (ins.length) { ins[ins.length - 1].focus(); ins[ins.length - 1].select(); }
        });
        draw();
        f.appendChild(ul); f.appendChild(add); body.appendChild(f);
      });
    }, null, '#levelsBtn');
  }
  $('#levelsBtn').addEventListener('click', levelsDialog);

  /* ---------- saved groups ---------- */
  function savedCopy(id) { return S.sets.filter(function (s) { return s.id === id; })[0] || null; }
  function sameGroups(a, b) { return JSON.stringify(a.groups) === JSON.stringify(b.groups) && JSON.stringify(a.seats || {}) === JSON.stringify(b.seats || {}) && JSON.stringify(a.stations || {}) === JSON.stringify(b.stations || {}) && a.basis === b.basis && a.mode === b.mode && a.classId === b.classId; }
  function paintSaved() {
    var w = work(), s = savedCopy(w.id), note = $('#savedNote');
    $('#boardH').textContent = s ? s.name : 'Groups';
    if (!w.groups.length) note.textContent = '';
    else note.textContent = s ? (sameGroups(s, w) ? 'Saved' : 'Changes not saved yet') : 'Not saved yet';
    var any = w.groups.length || Object.keys(w.seats || {}).length;
    $('#saveBtn').disabled = $('#saveAsBtn').disabled = $('#mapSaveBtn').disabled = $('#stSaveBtn').disabled = !any;
    $('#saveAsBtn').hidden = !s;
    $('#mapSaveBtn').textContent = $('#stSaveBtn').textContent = s ? (sameGroups(s, w) ? 'Saved' : 'Save changes') : 'Save';
  }
  function storeAs(name, asNew) {
    var w = work(); w.seats = C.liveSeats(w.seats, S.room, everyone());
    var copy = JSON.parse(JSON.stringify(w));
    if (asNew || !savedCopy(w.id)) { if (S.sets.length >= C.LIMITS.sets) return false; copy.id = C.uid('s'); w.id = copy.id; }
    copy.name = name; copy.saved = Date.now(); w.name = name;
    var i = S.sets.map(function (s) { return s.id; }).indexOf(copy.id);
    if (i >= 0) S.sets[i] = copy; else S.sets.push(copy);
    save(); paint(); say(name + ' is saved.');
    return true;
  }
  function nameDialog(title, start, okText, then, ret) {
    openDialog(title, function (body) {
      var f = el('div', { class: 'gm-field' });
      f.appendChild(el('label', { class: 'gm-lab', for: 'dlgName' }, 'Name'));
      var inp = el('input', { class: 'gm-in', id: 'dlgName', type: 'text', maxlength: String(C.LIMITS.setName), autocomplete: 'off', placeholder: 'For example: Reading groups' }); inp.value = start || '';
      inp.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); $('#dlgBtns').querySelector('.primary').click(); } });
      f.appendChild(inp); f.appendChild(el('p', { class: 'gm-hint', id: 'dlgNameMsg', role: 'status' }));
      body.appendChild(f);
    }, [{ text: okText, primary: true, run: function () {
      var v = $('#dlgName').value.replace(/\s+/g, ' ').trim().slice(0, C.LIMITS.setName);
      if (!v) { $('#dlgNameMsg').textContent = 'Please type a name.'; $('#dlgName').focus(); return false; }
      if (then(v) === false) { $('#dlgNameMsg').textContent = 'You have ' + C.LIMITS.sets + ' saved sets, the most there can be. Delete one in Saved groups first.'; return false; }
    } }, { text: 'Cancel' }], ret);
  }
  function saveNow(from) {
    var s = savedCopy(work().id);
    if (s) storeAs(s.name, false);
    else nameDialog('Save these groups', (work().basis === 'math' ? 'Math groups' : 'Reading groups'), 'Save', function (v) { return storeAs(v, true); }, from);
  }
  $('#saveBtn').addEventListener('click', function () { saveNow('#saveBtn'); });
  $('#mapSaveBtn').addEventListener('click', function () { saveNow('#mapSaveBtn'); });
  $('#saveAsBtn').addEventListener('click', function () {
    var s = savedCopy(work().id);
    nameDialog('Save as a new set', s ? s.name + ' 2' : '', 'Save', function (v) { return storeAs(v, true); }, '#saveAsBtn');
  });
  function className(id) { var c = classList().filter(function (x) { return x.id === id; })[0]; return c ? (c.name || 'My class') : 'A class that is not in your list now'; }
  function setsDialog() {
    openDialog('Saved groups', function (body) {
      if (!S.sets.length) { body.appendChild(el('p', null, 'Nothing saved yet. Make groups, then press Save. Seats on the room map are saved with them.')); return; }
      var ul = el('ul', { class: 'gm-sets' });
      S.sets.slice().sort(function (a, b) { return b.saved - a.saved; }).forEach(function (s) {
        var li = el('li');
        li.appendChild(el('span', { class: 'nm' }, s.name));
        var nSeat = Object.keys(s.seats || {}).length;
        li.appendChild(el('span', { class: 'info' }, className(s.classId) + ' · ' + plural(s.groups.length, 'group', 'groups') + ' · ' + (s.basis === 'math' ? 'Math' : 'Reading') + ', ' + ({ similar: 'similar levels', mixed: 'mixed levels', random: 'random' })[s.mode] + (nSeat ? ' · ' + plural(nSeat, 'seat', 'seats') + ' on the map' : '')));
        var row = el('div', { class: 'gm-row-btns' });
        var open = el('button', { type: 'button', class: 'tbtn primary', 'aria-label': 'Open ' + s.name }, 'Open');
        open.addEventListener('click', function () { snap('opening ' + s.name); S.work = JSON.parse(JSON.stringify(s)); warnings = []; save(); closeDialog(); say(s.name + ' is open.'); });
        var ren = el('button', { type: 'button', class: 'tbtn', 'aria-label': 'Rename ' + s.name }, 'Rename');
        ren.addEventListener('click', function () {
          closeDialog();
          nameDialog('Rename ' + s.name, s.name, 'Rename', function (v) { s.name = v; if (S.work && S.work.id === s.id) S.work.name = v; save(); say('Renamed to ' + v + '.'); }, '#setsBtn');
        });
        var del = el('button', { type: 'button', class: 'tbtn warn', 'aria-label': 'Delete ' + s.name }, 'Delete');
        del.addEventListener('click', function () {
          closeDialog();
          openDialog('Delete ' + s.name + '?', function (b) { b.appendChild(el('p', null, 'This removes the saved set. The groups on your screen stay until you change them.')); },
            [{ text: 'Delete', warn: true, run: function () { S.sets = S.sets.filter(function (x) { return x.id !== s.id; }); save(); say(s.name + ' is deleted.'); } }, { text: 'Cancel' }], '#setsBtn');
        });
        row.appendChild(open); row.appendChild(ren); row.appendChild(del); li.appendChild(row); ul.appendChild(li);
      });
      body.appendChild(ul);
    }, [{ text: 'Close' }], '#setsBtn');
  }
  $('#setsBtn').addEventListener('click', setsDialog);

  /* ---------- fun group names ---------- */
  var THEMES = [
    { id: 'numbers', name: 'Numbers', list: [] },
    { id: 'colors', name: 'Colors', list: [] },
    { id: 'animals', name: 'Animals', list: ['Owls', 'Foxes', 'Otters', 'Pandas', 'Tigers', 'Dolphins', 'Eagles', 'Turtles', 'Koalas', 'Wolves', 'Penguins', 'Bees'] },
    { id: 'space', name: 'Space', list: ['Rockets', 'Comets', 'Stars', 'Planets', 'Moons', 'Galaxies', 'Meteors', 'Orbits', 'Astronauts', 'Satellites', 'Nebulas', 'Rovers'] },
    { id: 'nature', name: 'Nature', list: ['Oaks', 'Rivers', 'Mountains', 'Meadows', 'Canyons', 'Islands', 'Maples', 'Waterfalls', 'Volcanoes', 'Glaciers', 'Forests', 'Deserts'] }
  ];
  function themeNames(t, groups) {
    return groups.map(function (g, i) {
      if (t.id === 'numbers') return 'Group ' + (i + 1);
      if (t.id === 'colors') { var c = colorOf(g.color).name, same = groups.slice(0, i).filter(function (x) { return colorOf(x.color).name === c; }).length; return c + ' team' + (same ? ' ' + (same + 1) : ''); }
      return t.list[i % t.list.length] + (i >= t.list.length ? ' ' + (Math.floor(i / t.list.length) + 1) : '');
    });
  }
  function namesDialog() {
    var groups = work().groups;
    openDialog('Name the groups', function (body) {
      body.appendChild(el('p', null, 'Pick a set of names. You can still rename any group with its pencil button.'));
      var box = el('div', { class: 'gm-choice' });
      THEMES.forEach(function (t) {
        var b = el('button', { type: 'button', class: 'tbtn', 'data-theme': t.id });
        b.appendChild(el('span', null, t.name)); b.appendChild(el('small', null, themeNames(t, groups).slice(0, 4).join(', ') + (groups.length > 4 ? ' …' : '')));
        b.addEventListener('click', function () {
          snap('the group names'); var nn = themeNames(t, groups); groups.forEach(function (g, i) { g.name = nn[i]; });
          save(); closeDialog(); say('Groups renamed: ' + nn.join(', ') + '.');
        });
        box.appendChild(b);
      });
      body.appendChild(box);
    }, [{ text: 'Cancel' }], '#namesBtn');
  }
  $('#namesBtn').addEventListener('click', namesDialog);
  $('#undoBtn').addEventListener('click', undo);
  document.addEventListener('keydown', function (e) {
    if ((e.ctrlKey || e.metaKey) && !e.shiftKey && (e.key === 'z' || e.key === 'Z')) {
      var t = e.target; if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.tagName === 'SELECT' || t.isContentEditable)) return;
      if (!$('#dlg').hidden || pres || !hist.length) return;
      e.preventDefault(); undo();
    }
  });

  /* ---------- tabs: Groups, Room map and Stations ---------- */
  var TABS = [['groups', '#tabGroups', '#panelGroups'], ['map', '#tabMap', '#panelMap'], ['stations', '#tabStations', '#panelStations']];
  function paintTabs() {
    TABS.forEach(function (t) { var on = S.ui.tab === t[0]; $(t[1]).setAttribute('aria-selected', on ? 'true' : 'false'); $(t[1]).tabIndex = on ? 0 : -1; $(t[2]).hidden = !on; });
  }
  function setTab(t, focus) {
    if (!TABS.some(function (x) { return x[0] === t; })) t = 'groups';
    S.ui.tab = t; save(); paint(); if (focus) $(TABS.filter(function (x) { return x[0] === t; })[0][1]).focus();
  }
  TABS.forEach(function (t, i) {
    $(t[1]).addEventListener('click', function () { setTab(t[0]); });
    $(t[1]).addEventListener('keydown', function (e) {
      var j = e.key === 'ArrowRight' ? i + 1 : e.key === 'ArrowLeft' ? i - 1 : e.key === 'Home' ? 0 : e.key === 'End' ? TABS.length - 1 : null;
      if (j == null) return; e.preventDefault(); setTab(TABS[(j + TABS.length) % TABS.length][0], true);
    });
  });

  /* ---------- room map ---------- */
  var R = C.ROOM, selDesk = null, mapNotes = [];
  function desks() { return S.room.desks; }
  function deskById(id) { return desks().filter(function (d) { return d.id === id; })[0] || null; }
  function seatsNow() { return C.liveSeats(work().seats, S.room, names()); }
  /* every seat that is kept, away students included (they get their seat back when they are here) */
  function seatsKept() { return C.liveSeats(work().seats, S.room, everyone()); }
  function seatOf(n) { var s0 = seatsNow(); return Object.keys(s0).filter(function (k) { return s0[k] === n; })[0] || ''; }
  function groupColor(n) { var g = groupOf(n); return g ? colorOf(g.color).c : ''; }
  /* "Table 2", "Desk 5": numbered front to back, left to right */
  function deskLabels() {
    var out = {}, nT = 0, nD = 0;
    desks().slice().sort(function (a, b) { return Math.round(a.y / 4) - Math.round(b.y / 4) || a.x - b.x; }).forEach(function (d) {
      if (d.kind === 'teacher') out[d.id] = "Teacher's desk";
      else if (d.kind === 'table4' || d.kind === 'table6') out[d.id] = 'Table ' + (++nT);
      else out[d.id] = 'Desk ' + (++nD);
    });
    return out;
  }
  function seatLabel(key, labels) {
    var d = deskById(key.split(':')[0]); if (!d) return '';
    labels = labels || deskLabels();
    return C.seatCount(d) > 1 ? labels[d.id] + ', seat ' + (+key.split(':')[1] + 1) : labels[d.id];
  }
  function mapWarn(list) {
    mapNotes = list || [];
    var box = $('#mapWarn'); box.textContent = '';
    if (!mapNotes.length) { box.hidden = true; return; }
    box.appendChild(icon('warn'));
    var txt = el('div'); mapNotes.forEach(function (t) { txt.appendChild(el('p', null, t)); }); box.appendChild(txt);
    box.hidden = false;
  }
  function seatFont(roomEl, unit, k) { roomEl.style.setProperty('--sfs', Math.max(16, Math.min(40, Math.round(unit * (k || 1.75)))) + 'px'); }
  function deskStyle(node, d, z) {
    node.style.left = (d.x / R.w * 100) + '%'; node.style.top = (d.y / R.h * 100) + '%';
    node.style.width = (z.w / R.w * 100) + '%'; node.style.height = (z.h / R.h * 100) + '%';
  }
  function paintMap() {
    var mode = S.ui.mapMode, room = $('#room'), seats = seatsNow(), labels = deskLabels();
    Array.prototype.forEach.call($('#mapModeSeg').querySelectorAll('button'), function (b) { b.setAttribute('aria-pressed', b.getAttribute('data-mm') === mode ? 'true' : 'false'); });
    $('#deskTools').hidden = mode !== 'desks'; $('#seatTools').hidden = mode !== 'seats';
    if (selDesk && (!deskById(selDesk) || mode !== 'desks')) selDesk = null;
    $('#deskBar').hidden = !selDesk;
    if (selDesk) { var sd = deskById(selDesk); $('#deskBarLab').textContent = labels[sd.id]; $('#deskTurn').hidden = sd.kind === 'single'; }
    var total = names().length, nSeats = C.seatList(S.room).length, seated = Object.keys(seats).length;
    $('#mapHint').textContent = mode === 'desks'
      ? 'Drag the desks to match your room. Tap a desk to turn, copy or remove it. Keyboard: Tab to a desk, then use the arrow keys.'
      : (!desks().length ? 'Set up your desks first.' : 'Press Seat by group to seat each group side by side, or drag names onto seats. Tap a seat to pick who sits there. ' + seated + ' of ' + total + ' seated, ' + nSeats + ' seats.');
    $('#seatGroupsBtn').disabled = $('#seatRandomBtn').disabled = !desks().length || !nSeats || !total;
    $('#clearSeatsBtn').disabled = !seated;
    $('#clearRoomBtn').disabled = !desks().length;
    $('#layoutBtn').disabled = false;
    Array.prototype.forEach.call($('#deskTools').querySelectorAll('[data-add]'), function (b) { b.disabled = desks().length >= C.LIMITS.desks; });

    room.className = 'gm-room ' + mode; room.textContent = '';
    var unit = room.clientWidth / R.w || 8; seatFont(room, unit);
    desks().forEach(function (d) {
      var z = C.deskSize(d), node = el('div', { class: 'gm-desk' + (d.kind === 'teacher' ? ' teacher' : '') + (selDesk === d.id ? ' sel' : ''), 'data-desk': d.id });
      deskStyle(node, d, z);
      if (mode === 'desks') {
        node.setAttribute('tabindex', '0'); node.setAttribute('role', 'button');
        node.setAttribute('aria-label', labels[d.id] + (d.kind !== 'teacher' && d.kind !== 'single' ? ' (' + C.DESK_KINDS[d.kind].name.toLowerCase() + ')' : '') + '. Arrow keys move it.');
      }
      /* Move desks: names are drawn by CSS (data-label), so each desk's spoken name is just its label */
      if (d.kind === 'teacher') { if (mode === 'desks') node.appendChild(el('span', { class: 'gm-lbl', 'data-label': 'Teacher' })); else node.appendChild(el('span', null, 'Teacher')); }
      else {
        node.style.gridTemplateColumns = 'repeat(' + z.cols + ',minmax(0,1fr))'; node.style.gridTemplateRows = 'repeat(' + z.rows + ',minmax(0,1fr))';
        for (var i = 0; i < z.cols * z.rows; i++) {
          var key = d.id + ':' + i, n = seats[key];
          var st = el(mode === 'seats' ? 'button' : 'span', { class: 'gm-seat' + (n ? ' full' : ''), 'data-seat': key });
          if (mode === 'seats') st.setAttribute('type', 'button'); else st.setAttribute('aria-hidden', 'true');
          if (mode === 'desks') st.setAttribute('data-label', n || '');
          else if (n) st.textContent = n;
          else st.setAttribute('aria-label', 'Open seat, ' + seatLabel(key, labels));   /* drawn as a soft tile with a + */
          if (n) { var gc = groupColor(n); if (gc) st.style.setProperty('--sc', gc); }
          node.appendChild(st);
        }
      }
      room.appendChild(node);
    });
    if (!desks().length) {
      var em = el('div', { class: 'gm-room-empty' });
      em.appendChild(el('p', null, 'Your room is empty. Start with a quick layout, then drag desks to match your room.'));
      var qb = el('button', { type: 'button', class: 'tbtn primary', id: 'emptyLayoutBtn' }, 'Choose a quick layout');
      qb.addEventListener('click', layoutDialog); em.appendChild(qb);
      room.appendChild(em);
    }
    /* who is not seated yet */
    var tray = $('#seatTray'), left = names().filter(function (n) { return !seatOf(n); }); tray.textContent = '';
    tray.hidden = !desks().length || mode !== 'seats';
    if (!tray.hidden && !left.length) tray.appendChild(el('p', { class: 'gm-hint' }, 'Everyone has a seat. Drag a name here to take it off the map.'));
    else if (!tray.hidden) {
      tray.appendChild(el('p', { class: 'gm-lab' }, 'Not seated yet (' + left.length + ')'));
      var ul = el('ul', { class: 'gm-chips' });
      left.forEach(function (n) { var li = el('li'), b = el('button', { type: 'button', class: 'gm-chip', 'data-chip': n }, n); var gc = groupColor(n); if (gc) b.style.setProperty('--sc', gc); li.appendChild(b); ul.appendChild(li); });
      tray.appendChild(ul);
    }
    var lg = $('#mapLegend'); lg.textContent = '';
    if (mode === 'seats' && desks().length) visibleGroups().forEach(function (g) { var li = el('li'), sw = el('span', { class: 'sw', 'aria-hidden': 'true' }); sw.style.setProperty('--sc', colorOf(g.color).c); li.appendChild(sw); li.appendChild(document.createTextNode(g.name)); lg.appendChild(li); });
    lg.hidden = !lg.children.length;
    mapWarn(mapNotes);
  }
  window.addEventListener('resize', function () { var room = $('#room'); if (room && document.contains(room)) seatFont(room, room.clientWidth / R.w || 8); });
  $('#mapModeSeg').addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b) return;
    S.ui.mapMode = b.getAttribute('data-mm'); save(); mapNotes = []; paint();
    say(S.ui.mapMode === 'desks' ? 'Move desks. Drag a desk, or Tab to it and use the arrow keys.' : 'Seat students.');
  });

  /* desks: add, turn, copy, remove, quick layouts */
  function overlaps(a, list) {
    var za = C.deskSize(a);
    return list.some(function (b) { if (b.id === a.id) return false; var zb = C.deskSize(b); return a.x < b.x + zb.w && b.x < a.x + za.w && a.y < b.y + zb.h && b.y < a.y + za.h; });
  }
  function freeSpot(d) {
    var z = C.deskSize(d);
    for (var y = 1; y <= R.h - z.h; y += 2) for (var x = 1; x <= R.w - z.w; x += 2) { d.x = x; d.y = y; if (!overlaps(d, desks())) return d; }
    d.x = (R.w - z.w) / 2; d.y = (R.h - z.h) / 2; return d;
  }
  function addDesk(kind, from) {
    if (desks().length >= C.LIMITS.desks) return;
    var d = { id: C.uid('d'), kind: kind, x: 0, y: 0, turned: from ? from.turned : false };
    if (from) { var z = C.deskSize(from); d.x = from.x + z.w + 1; d.y = from.y; if (d.x + z.w > R.w || overlaps(d, desks())) freeSpot(d); }
    else freeSpot(d);
    snap('adding a desk'); C.placeDesk(d); desks().push(d); selDesk = d.id; save(); paint();
    var node = $('#room').querySelector('[data-desk="' + d.id + '"]'); if (node) node.focus();
    say(deskLabels()[d.id] + ' added. Drag it into place, or use the arrow keys.');
  }
  Array.prototype.forEach.call($('#deskTools').querySelectorAll('[data-add]'), function (b) { b.addEventListener('click', function () { addDesk(b.getAttribute('data-add')); }); });
  $('#deskTurn').addEventListener('click', function () { var d = deskById(selDesk); if (!d) return; snap('turning a desk'); d.turned = !d.turned; C.placeDesk(d); save(); paint(); say(deskLabels()[d.id] + ' turned.'); });
  $('#deskCopy').addEventListener('click', function () { var d = deskById(selDesk); if (d) addDesk(d.kind, d); });
  function removeDesk(id) {
    var d = deskById(id); if (!d) return;
    var lab = deskLabels()[id];
    snap('removing ' + lab);
    S.room.desks = desks().filter(function (x) { return x.id !== id; }); selDesk = null; save(); paint();
    say(lab + ' removed. Anyone who sat there is back in the not seated list.');
    $('#layoutBtn').focus();
  }
  $('#deskRemove').addEventListener('click', function () { removeDesk(selDesk); });
  $('#clearRoomBtn').addEventListener('click', function () {
    openDialog('Clear the room?', function (b) { b.appendChild(el('p', null, 'This takes every desk off the map, for all your classes. Saved groups stay.')); },
      [{ text: 'Clear the room', warn: true, run: function () { snap('Clear the room'); S.room.desks = []; selDesk = null; save(); say('The room is empty.'); } }, { text: 'Cancel' }], '#layoutBtn');
  });
  var LAYOUTS = [
    { id: 'rows', name: 'Rows', art: '<rect x="8" y="8" width="16" height="10"/><rect x="32" y="8" width="16" height="10"/><rect x="56" y="8" width="16" height="10"/><rect x="80" y="8" width="16" height="10"/><rect x="8" y="28" width="16" height="10"/><rect x="32" y="28" width="16" height="10"/><rect x="56" y="28" width="16" height="10"/><rect x="80" y="28" width="16" height="10"/><rect x="8" y="48" width="16" height="10"/><rect x="32" y="48" width="16" height="10"/><rect x="56" y="48" width="16" height="10"/><rect x="80" y="48" width="16" height="10"/>' },
    { id: 'pairs', name: 'Pairs', art: '<rect x="6" y="8" width="38" height="10"/><rect x="60" y="8" width="38" height="10"/><rect x="6" y="28" width="38" height="10"/><rect x="60" y="28" width="38" height="10"/><rect x="6" y="48" width="38" height="10"/><rect x="60" y="48" width="38" height="10"/>' },
    { id: 'table4', name: 'Tables of 4', art: '<rect x="8" y="8" width="24" height="20"/><rect x="40" y="8" width="24" height="20"/><rect x="72" y="8" width="24" height="20"/><rect x="8" y="38" width="24" height="20"/><rect x="40" y="38" width="24" height="20"/><rect x="72" y="38" width="24" height="20"/>' },
    { id: 'table6', name: 'Tables of 6', art: '<rect x="6" y="8" width="40" height="20"/><rect x="58" y="8" width="40" height="20"/><rect x="6" y="38" width="40" height="20"/><rect x="58" y="38" width="40" height="20"/>' },
    { id: 'horseshoe', name: 'Horseshoe', art: '<rect x="6" y="8" width="14" height="10"/><rect x="6" y="24" width="14" height="10"/><rect x="6" y="40" width="14" height="10"/><rect x="24" y="52" width="14" height="10"/><rect x="45" y="52" width="14" height="10"/><rect x="66" y="52" width="14" height="10"/><rect x="84" y="40" width="14" height="10"/><rect x="84" y="24" width="14" height="10"/><rect x="84" y="8" width="14" height="10"/>' }
  ];
  function layoutDialog() {
    var count = everyone().length || 24;
    openDialog('Quick layouts', function (body) {
      body.appendChild(el('p', null, 'Pick a layout with enough seats for ' + plural(count, 'student', 'students') + '. You can drag desks around after.' + (desks().length ? ' This replaces the desks on your map now.' : '')));
      var ul = el('ul', { class: 'gm-layouts' });
      LAYOUTS.forEach(function (L) {
        var li = el('li'), b = el('button', { type: 'button', class: 'gm-layout-btn', 'data-layout': L.id });
        var art = el('span', { 'aria-hidden': 'true' }); art.innerHTML = '<svg viewBox="0 0 104 66"><rect x="1" y="1" width="102" height="64" rx="10" fill="#F4F6FA" stroke="#DDE3EC" stroke-width="1.5"/><rect x="32" y="3" width="40" height="3" rx="1.5" fill="#94A3B8"/><g fill="#FFFFFF" stroke="#C3CCDA" stroke-width="1.2">' + L.art.replace(/<rect /g, '<rect rx="3" ') + '</g></svg>';
        b.appendChild(art); b.appendChild(document.createTextNode(L.name));
        b.addEventListener('click', function () {
          var r = C.quickLayout(L.id, count);
          snap('the ' + L.name + ' layout');
          S.room.desks = r.desks; selDesk = null; S.ui.mapMode = 'desks';
          mapNotes = r.note ? [r.note] : [];
          save(); closeDialog();
          say(L.name + ': ' + plural(r.desks.length, 'desk', 'desks') + ' placed. Drag any desk to fit your room, then choose Seat students.');
        });
        li.appendChild(b); ul.appendChild(li);
      });
      body.appendChild(ul);
    }, [{ text: 'Cancel' }], '#layoutBtn');
  }
  $('#layoutBtn').addEventListener('click', layoutDialog);

  /* seats: put someone in a seat (swaps when both are seated), take someone out */
  function seatPut(n, key) {
    var w = work(), seats = seatsKept(), from = Object.keys(seats).filter(function (k) { return seats[k] === n; })[0] || '', there = seats[key];
    if (from === key) return;
    snap('seating ' + n);
    if (from) delete seats[from];
    if (there && from) seats[from] = there;
    seats[key] = n; w.seats = seats; mapNotes = []; save(); paint();
    say(n + ' sits at ' + seatLabel(key) + (there && from ? '. ' + there + ' moved to ' + seatLabel(from) : there ? '. ' + there + ' is not seated now' : '') + '.');
  }
  function unseat(n) { var w = work(), seats = seatsKept(), k = seatOf(n); if (!k) return; snap('taking ' + n + ' off the map'); delete seats[k]; w.seats = seats; save(); paint(); say(n + ' is not seated now.'); }
  function autoSeatNow(mode) {
    if (mode === 'groups' && !visibleGroups().length) { mapWarn(['Make groups on the Groups tab first, then seat by group. Or press Seat at random.']); return; }
    var list = names(), t = tagsFor();
    var r = C.autoSeat({ room: S.room, names: list, groups: visibleGroups(), apart: C.pairsFrom(t, list, 'apart'), mode: mode });
    snap(mode === 'groups' ? 'Seat by group' : 'Seat at random');
    work().seats = r.seats; mapNotes = r.warnings.slice(); save(); paint();
    say((mode === 'groups' ? 'Seated by group. ' : 'Seated at random. ') + plural(Object.keys(r.seats).length, 'student', 'students') + ' seated.' + (r.unseated.length ? ' ' + plural(r.unseated.length, 'student does', 'students do') + ' not have a seat.' : ''));
  }
  $('#seatGroupsBtn').addEventListener('click', function () { autoSeatNow('groups'); });
  $('#seatRandomBtn').addEventListener('click', function () { autoSeatNow('random'); });
  $('#clearSeatsBtn').addEventListener('click', function () { snap('Clear seats'); work().seats = {}; mapNotes = []; save(); paint(); say('All seats are open.'); $('#seatGroupsBtn').focus(); });
  function seatDialog(key) {
    var labels = deskLabels(), now = seatsNow()[key] || '';
    openDialog('Who sits here?', function (body) {
      body.appendChild(el('p', null, seatLabel(key, labels)));
      var f = el('div', { class: 'gm-field' });
      f.appendChild(el('label', { class: 'gm-lab', for: 'dlgSeatWho' }, 'Student'));
      var sel = el('select', { class: 'gm-in', id: 'dlgSeatWho' }), seats = seatsNow();
      sel.appendChild(el('option', { value: '' }, 'Nobody (open seat)'));
      names().forEach(function (n) { var k = seatOf(n); var o = el('option', { value: n }, n + (k && k !== key ? ' (now at ' + seatLabel(k, labels) + ')' : '')); if (n === now) o.selected = true; sel.appendChild(o); });
      sel.addEventListener('change', function () { if (sel.value) seatPut(sel.value, key); else if (seats[key]) unseat(seats[key]); closeDialog(); });
      f.appendChild(sel); body.appendChild(f);
    }, [{ text: 'Done', primary: true }], function () { return $('#room').querySelector('[data-seat="' + key + '"]'); });
  }
  function chipDialog(n) {
    var labels = deskLabels(), seats = seatsNow(), open = C.seatList(S.room).filter(function (s0) { return !seats[s0.key]; });
    openDialog('Where does ' + n + ' sit?', function (body) {
      if (!open.length) { body.appendChild(el('p', null, 'Every seat is taken. Add a desk, or drag ' + n + ' onto a seat to swap.')); return; }
      var f = el('div', { class: 'gm-field' });
      f.appendChild(el('label', { class: 'gm-lab', for: 'dlgSeatWhere' }, 'Open seats'));
      var sel = el('select', { class: 'gm-in', id: 'dlgSeatWhere' });
      sel.appendChild(el('option', { value: '' }, 'Pick a seat'));
      open.forEach(function (s0) { sel.appendChild(el('option', { value: s0.key }, seatLabel(s0.key, labels))); });
      sel.addEventListener('change', function () { if (sel.value) { seatPut(n, sel.value); closeDialog(); } });
      f.appendChild(sel); body.appendChild(f);
    }, [{ text: 'Cancel' }], function () { return $('#room').querySelector('.gm-seat.full') || $('#seatGroupsBtn'); });
  }
  $('#room').addEventListener('click', function (e) {
    if (dragDone) { dragDone = false; return; }
    if (S.ui.mapMode === 'seats') { var st = e.target.closest('.gm-seat'); if (st) seatDialog(st.getAttribute('data-seat')); return; }
    var dk = e.target.closest('.gm-desk'); if (dk) { selDesk = selDesk === dk.getAttribute('data-desk') ? null : dk.getAttribute('data-desk'); paint(); var nd = $('#room').querySelector('[data-desk="' + dk.getAttribute('data-desk') + '"]'); if (nd) nd.focus(); }
  });
  $('#seatTray').addEventListener('click', function (e) {
    if (dragDone) { dragDone = false; return; }
    var c = e.target.closest('.gm-chip'); if (c) chipDialog(c.getAttribute('data-chip'));
  });
  /* keyboard: arrow keys move the focused desk (Shift: farther), Delete removes it, Enter picks it */
  $('#room').addEventListener('keydown', function (e) {
    if (S.ui.mapMode !== 'desks') return;
    var dk = e.target.closest('.gm-desk'); if (!dk) return;
    var d = deskById(dk.getAttribute('data-desk')); if (!d) return;
    var step = e.shiftKey ? 5 : 1, dx = 0, dy = 0;
    if (e.key === 'ArrowLeft') dx = -step; else if (e.key === 'ArrowRight') dx = step; else if (e.key === 'ArrowUp') dy = -step; else if (e.key === 'ArrowDown') dy = step;
    else if (e.key === 'Delete' || e.key === 'Backspace') { e.preventDefault(); removeDesk(d.id); return; }
    else if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); dk.click(); return; }
    else return;
    e.preventDefault(); snap('moving a desk'); d.x += dx; d.y += dy; C.placeDesk(d); selDesk = d.id; save(); paint();
    var nd = $('#room').querySelector('[data-desk="' + d.id + '"]'); if (nd) nd.focus();
  });

  /* map drag: a desk (Move desks), or a student from a seat or the not-seated list (Seat students); mouse, finger or pen */
  var mapDrag = null;
  teacher.addEventListener('pointerdown', function (e) {
    if (e.button > 0 || S.ui.tab !== 'map') return;
    var mode = S.ui.mapMode;
    if (mode === 'desks') {
      var dk = e.target.closest('#room .gm-desk'); if (!dk) return;
      var d = deskById(dk.getAttribute('data-desk')); if (!d) return;
      mapDrag = { type: 'desk', id: e.pointerId, desk: d, node: dk, x: e.clientX, y: e.clientY, ox: d.x, oy: d.y, on: false, unit: $('#room').clientWidth / R.w };
      e.preventDefault();
    } else {
      var st = e.target.closest('#room .gm-seat.full'), ch = e.target.closest('#seatTray .gm-chip');
      if (!st && !ch) return;
      var n = st ? st.textContent : ch.getAttribute('data-chip');
      mapDrag = { type: 'stu', id: e.pointerId, name: n, x: e.clientX, y: e.clientY, on: false, ghost: null, target: null };
      e.preventDefault();
    }
  });
  function mapTarget(x, y) {
    var t = document.elementFromPoint(x, y); if (!t) return null;
    var st = t.closest('#room .gm-seat'); if (st) return st.getAttribute('data-seat');
    if (t.closest('#seatTray')) return 'tray';
    return null;
  }
  function markMap(k) {
    Array.prototype.forEach.call(teacher.querySelectorAll('#room .gm-seat'), function (s0) { s0.classList.toggle('drop', s0.getAttribute('data-seat') === k); });
    $('#seatTray').classList.toggle('drop', k === 'tray');
  }
  window.addEventListener('pointermove', function (e) {
    var m = mapDrag; if (!m || e.pointerId !== m.id) return;
    if (!m.on) {
      if (Math.abs(e.clientX - m.x) + Math.abs(e.clientY - m.y) < 6) return;
      m.on = true; document.body.classList.add('gm-dragging');
      if (m.type === 'desk') { snap('moving ' + deskLabels()[m.desk.id]); m.node.classList.add('moving'); selDesk = m.desk.id; }
      else { m.ghost = el('div', { class: 'gm-ghost', 'aria-hidden': 'true' }, m.name); document.body.appendChild(m.ghost); }
    }
    e.preventDefault();
    if (m.type === 'desk') {
      m.desk.x = m.ox + (e.clientX - m.x) / m.unit; m.desk.y = m.oy + (e.clientY - m.y) / m.unit; C.placeDesk(m.desk);
      deskStyle(m.node, m.desk, C.deskSize(m.desk));
    } else {
      m.ghost.style.left = e.clientX + 'px'; m.ghost.style.top = e.clientY + 'px';
      m.target = mapTarget(e.clientX, e.clientY); markMap(m.target);
      var edge = 60, h = window.innerHeight, sc = $('#roomScroll'), r = sc.getBoundingClientRect();
      if (e.clientY < edge) window.scrollBy(0, -14); else if (e.clientY > h - edge) window.scrollBy(0, 14);
      /* on a small screen the map scrolls sideways: near its left or right edge, it follows the finger */
      if (e.clientY > r.top && e.clientY < r.bottom) { if (e.clientX < r.left + 40) sc.scrollLeft -= 12; else if (e.clientX > r.right - 40) sc.scrollLeft += 12; }
    }
  }, { passive: false });
  function endMapDrag(e, cancel) {
    var m = mapDrag; if (!m || (e && e.pointerId !== m.id)) return;
    mapDrag = null; document.body.classList.remove('gm-dragging');
    if (!m.on) return;   /* a tap: the click handler opens the popup or picks the desk */
    dragDone = true; setTimeout(function () { dragDone = false; }, 0);
    if (m.type === 'desk') {
      if (cancel) { m.desk.x = m.ox; m.desk.y = m.oy; }
      save(); paint(); say(deskLabels()[m.desk.id] + ' moved.');
    } else {
      if (m.ghost) m.ghost.remove(); markMap(null);
      if (cancel || !m.target) return;
      if (m.target === 'tray') unseat(m.name); else seatPut(m.name, m.target);
    }
  }
  window.addEventListener('pointerup', function (e) { endMapDrag(e, false); });
  window.addEventListener('pointercancel', function (e) { endMapDrag(e, true); });
  teacher.addEventListener('touchmove', function (e) { if (mapDrag) e.preventDefault(); }, { passive: false });

  /* ---------- Present (projector) and the class print: names and colors only ---------- */
  var pres = false, fsSeen = false;
  function inFs() { return !!(document.fullscreenElement || document.webkitFullscreenElement); }
  function classCopy() {
    var w = work();
    return C.forProjector({ name: (savedCopy(w.id) || {}).name || '', groups: visibleGroups() });
  }
  function classMapCopy() {
    var w = work();
    return C.forProjectorMap({ name: (savedCopy(w.id) || {}).name || '', groups: visibleGroups(), seats: w.seats }, S.room, names());
  }
  /* takes the teacher view out of the page and draws the stripped copy (groups, the room map, or the stations) */
  function showClassView(copy, withExit, kind) {
    closeDialog();
    if (kind === true) kind = 'map'; else if (!kind) kind = 'groups';
    var isMap = kind === 'map', isSt = kind === 'stations';
    if (teacher.parentNode) teacher.parentNode.removeChild(teacher);
    if (project) project.remove();
    project = el('section', { class: 'gm-project' + (isSt ? ' gm-pstations' : ''), id: 'gmProject', 'aria-label': isMap ? 'Where we sit' : isSt ? 'Stations' : 'Groups' });
    var top = el('div', { class: 'gm-project-top' });
    top.appendChild(el('h1', { class: 'gm-project-title' }, copy.title || (isMap ? 'Where we sit' : isSt ? 'Stations' : 'Our groups')));
    if (withExit) { var x = el('button', { type: 'button', class: 'tbtn primary', id: 'boardExit' }, 'Exit Present'); x.addEventListener('click', exitBoard); top.appendChild(x); }
    project.appendChild(top);
    if (isSt && ST) ST.render(project, copy, !!withExit);
    else if (isMap) {
      var pm = el('div', { class: 'gm-pmap' }), wrap = el('div', { class: 'gm-roomwrap' });
      var fr = el('p', { class: 'gm-front' }); fr.appendChild(el('span', null, 'Front of the room')); wrap.appendChild(fr);
      var room = el('div', { class: 'gm-room' });
      copy.desks.forEach(function (d) {
        var node = el('div', { class: 'gm-desk' + (d.teacher ? ' teacher' : '') }); deskStyle(node, d, d);
        if (d.teacher) node.appendChild(el('span', null, 'Teacher'));
        else {
          node.style.gridTemplateColumns = 'repeat(' + d.cols + ',minmax(0,1fr))'; node.style.gridTemplateRows = 'repeat(' + d.rows + ',minmax(0,1fr))';
          d.seats.forEach(function (s0) { var c = el('div', { class: 'gm-seat ' + (s0 ? 'full' : 'open') }, s0 ? s0.name : ''); if (s0 && s0.color) c.style.setProperty('--sc', s0.color); node.appendChild(c); });
        }
        room.appendChild(node);
      });
      wrap.appendChild(room); pm.appendChild(wrap);
      if (copy.legend.length) {
        var lg = el('ul', { class: 'gm-legend', 'aria-label': 'Group colors' });
        copy.legend.forEach(function (g) { var li = el('li'), sw = el('span', { class: 'sw', 'aria-hidden': 'true' }); sw.style.setProperty('--sc', g.color); li.appendChild(sw); li.appendChild(document.createTextNode(g.name)); lg.appendChild(li); });
        pm.appendChild(lg);
      }
      project.appendChild(pm);
    } else {
      var grid = el('div', { class: 'gm-project-grid' });
      copy.groups.forEach(function (g) {
        var card = el('section', { class: 'gm-pcard', 'aria-label': g.name + ', ' + g.colorName });
        card.style.setProperty('--gc', g.color);
        card.appendChild(el('h2', null, g.name));
        var ul = el('ul'); g.members.forEach(function (m) { ul.appendChild(el('li', null, m)); }); card.appendChild(ul);
        grid.appendChild(card);
      });
      if (!copy.groups.length) grid.appendChild(el('p', { class: 'gm-project-empty' }, 'No groups yet.'));
      project.appendChild(grid);
    }
    main.appendChild(project);
    fitBoard();
  }
  function hideClassView() {
    if (project) { project.remove(); project = null; }
    if (!teacher.parentNode) main.appendChild(teacher);
    paint();
  }
  /* columns and text size so every name fits on one projector screen */
  function fitBoard() {
    if (!project) return;
    if (project.classList.contains('gm-pstations')) { if (ST) ST.fit(project, pres); return; }
    var pm = project.querySelector('.gm-pmap');
    if (pm) {
      var wrap = pm.querySelector('.gm-roomwrap'), lg = pm.querySelector('.gm-legend'), front = pm.querySelector('.gm-front');
      var availW = pm.clientWidth || window.innerWidth;
      var availH = pres ? window.innerHeight - pm.getBoundingClientRect().top - (lg ? lg.offsetHeight + 8 : 0) - front.offsetHeight - 14 : availW;
      var wpx = Math.max(280, Math.min(availW, availH * R.w / R.h));
      wrap.style.width = wpx + 'px';
      seatFont(pm.querySelector('.gm-room'), wpx / R.w, 2.05);
      return;
    }
    var grid = project.querySelector('.gm-project-grid'), cards = grid.querySelectorAll('.gm-pcard'), n = cards.length; if (!n) return;
    var W = grid.clientWidth || window.innerWidth, H = Math.max(200, (pres ? window.innerHeight - grid.getBoundingClientRect().top - 12 : window.innerHeight * 0.8));
    var most = 1, longest = 4, title = 4;
    cards.forEach(function (c) { var li = c.querySelectorAll('li'); most = Math.max(most, li.length); title = Math.max(title, c.querySelector('h2').textContent.length); li.forEach(function (x) { longest = Math.max(longest, x.textContent.length); }); });
    var best = { fs: 0, cols: 1, cw: W };
    for (var cols = 1; cols <= Math.min(n, 6); cols++) {
      var rows = Math.ceil(n / cols), cw = (W - (cols - 1) * 16) / cols, ch = (H - (rows - 1) * 16) / rows;
      var fs = Math.min(ch / (most * 1.35 + 2.4), cw / (longest * 0.62 + 1.4));
      if (fs > best.fs) best = { fs: fs, cols: cols, cw: cw };
    }
    var size = Math.max(16, Math.min(72, Math.floor(best.fs)));
    grid.style.setProperty('--cols', best.cols); grid.style.setProperty('--fs', size + 'px'); grid.style.setProperty('--hfs', Math.max(18, Math.min(Math.round(size * 1.15), Math.floor(best.cw / (title * 0.62 + 1.6)))) + 'px');
    if (pres) grid.style.gridTemplateRows = 'repeat(' + Math.ceil(n / best.cols) + ', minmax(0,1fr))'; else grid.style.gridTemplateRows = '';
  }
  window.addEventListener('resize', function () { if (project) fitBoard(); });
  function onMap() { return S.ui.tab === 'map'; }
  function onStations() { return S.ui.tab === 'stations' && !!ST; }
  function viewKind() { return onStations() ? 'stations' : onMap() ? 'map' : 'groups'; }
  function copyFor(kind) { return kind === 'stations' ? ST.copy() : kind === 'map' ? classMapCopy() : classCopy(); }
  /* the stations board is drawn again when the rotation changes while it is showing */
  function refreshBoard() { if (project && project.classList.contains('gm-pstations')) { var x = document.activeElement && document.activeElement.id; showClassView(ST.copy(), pres, 'stations'); var f = x && document.getElementById(x); if (f) f.focus(); } }
  function enterBoard() {
    if (pres) return; pres = true; fsSeen = false;
    document.body.classList.add('gm-present');
    var kind = viewKind(); showClassView(copyFor(kind), true, kind);
    var d = document.documentElement, rq = d.requestFullscreen || d.webkitRequestFullscreen;
    if (rq) { try { var p = rq.call(d); if (p && p.then) p.then(function () { setTimeout(function () { if (pres && inFs()) fsSeen = true; fitBoard(); }, 80); }, function () {}); } catch (e) {} }
    var x = $('#boardExit'); if (x) x.focus();
    say('Present mode. Press Escape or Exit Present to leave.');
  }
  function exitBoard() {
    if (!pres) return; pres = false; fsSeen = false;
    document.body.classList.remove('gm-present');
    if (inFs()) { try { (document.exitFullscreen || document.webkitExitFullscreen).call(document); } catch (e) {} }
    hideClassView();
    $('#boardBtn').focus();
  }
  $('#boardBtn').addEventListener('click', enterBoard);
  document.addEventListener('fullscreenchange', function () { if (pres && fsSeen && !inFs()) exitBoard(); else if (pres) setTimeout(fitBoard, 50); });
  document.addEventListener('keydown', function (e) {
    if (e.key !== 'Escape') return;
    if (!$('#dlg').hidden) { closeDialog(); return; }
    if (drag) { endDrag(null, true); return; }
    if (mapDrag) { endMapDrag(null, true); return; }
    if (pres) exitBoard();
  });
  /* print for the class: the same names-and-colors copy, then the teacher view comes back */
  function printClass() {
    if (printing) return; printing = true;
    var kind = viewKind(), pageStyle = null;
    if (kind !== 'groups') { pageStyle = el('style', null, '@page{size:landscape;margin:10mm}'); document.head.appendChild(pageStyle); }
    showClassView(copyFor(kind), false, kind);
    var done = function () { if (!printing) return; printing = false; window.removeEventListener('afterprint', done); if (pageStyle) pageStyle.remove(); hideClassView(); $('#printBtn').focus(); };
    window.addEventListener('afterprint', done);
    setTimeout(function () { try { window.print(); } catch (e) {} setTimeout(done, 500); }, 50);
  }
  function printTeacher() { try { window.print(); } catch (e) {} }
  function printDialog() {
    var what = onStations() ? 'the stations' : onMap() ? 'the room map' : 'the groups';
    openDialog('Print', function (body) {
      body.appendChild(el('p', null, 'What would you like to print?'));
      var box = el('div', { class: 'gm-choice' });
      var a = el('button', { type: 'button', class: 'tbtn primary', id: 'printClassBtn' }); a.appendChild(el('span', null, 'For the class')); a.appendChild(el('small', null, 'Names and group colors of ' + what + ' only.'));
      var b = el('button', { type: 'button', class: 'tbtn', id: 'printTeacherBtn' }); b.appendChild(el('span', null, 'Teacher copy')); b.appendChild(el('small', null, 'This page as you see it, for you only.'));
      a.addEventListener('click', function () { closeDialog(); printClass(); });
      b.addEventListener('click', function () { closeDialog(); setTimeout(printTeacher, 30); });
      box.appendChild(a); box.appendChild(b); body.appendChild(box);
    }, [{ text: 'Cancel' }], '#printBtn');
  }
  $('#printBtn').addEventListener('click', printDialog);

  /* ---------- paint everything ---------- */
  function paint() {
    if (!teacher.parentNode) return;   // Present or class print is showing: the teacher view stays out of the page
    lastRosterSig = rosterSig();
    paintTabs(); paintSetup(); paintRoster(); paintGroups(); paintMap(); if (ST) ST.paint();
    var has = onStations() ? ST.ready() : onMap() ? desks().length > 0 : work().groups.length > 0;
    $('#printBtn').disabled = $('#boardBtn').disabled = !has;
    $('#namesBtn').disabled = !work().groups.length;
    paintUndo();
  }

  /* the Stations tab (group-maker-stations.js): it gets only what it needs from this page */
  var ST = window.MAGroupStations ? window.MAGroupStations({
    C: C, $: $, el: el, work: work, visibleGroups: visibleGroups, colorOf: colorOf, save: save, snap: snap, say: say,
    openDialog: openDialog, closeDialog: closeDialog, savedCopy: savedCopy, saveNow: saveNow, refreshBoard: refreshBoard
  }) : null;

  load();
  work();
  /* classes.js may fill in after this file runs: draw again once it is there */
  paint();
  if (!window.MAClasses) window.addEventListener('load', paint);
  window.MAGroupMaker = {
    key: KEY, core: C,
    state: function () { return S; }, names: names, visibleGroups: visibleGroups, classCopy: classCopy, classMapCopy: classMapCopy,
    seats: seatsNow, seatLabel: seatLabel, deskLabels: deskLabels, setTab: setTab, everyone: everyone, away: awayList, undo: undo,
    make: make, stations: ST ? ST.api : null, autoSeatNow: autoSeatNow, themeNames: function (id) { return themeNames(THEMES.filter(function (t) { return t.id === id; })[0], work().groups); }, move: move, moveCheck: moveCheck, enterBoard: enterBoard, exitBoard: exitBoard, reload: function () { load(); paint(); }
  };
})();
