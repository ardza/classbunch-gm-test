/* Claude, 2026-12-13: Group Maker Stations rotation: station setup, the rotation timer with an optional gentle chime, and the Present / class print board. */
/* Loaded before group-maker.js, which calls window.MAGroupStations(kit) once its own helpers exist.
   - Stations live in the working set (S.work.stations, saved in ma:group-maker:v1 with the groups, so they follow the teacher's account):
     { list: [{id, icon, name}] in rotation order, start: [group id that starts at each station], round, mins, auto, chime }.
   - Who starts where is random (MAGroupCore.syncStations / shuffleStarts), never by level; the order of the stations is the teacher's.
   - Present and "Print for the class" are drawn ONLY from MAGroupCore.forStations(): station names and icons, and the group there now
     (name, color, names A to Z). Levels, rules and ids are not in that copy, so they cannot reach the board.
   - The timer is this page's own (the dashboard's Timer lives inside js/dashboard.js); same idea: endAt while running, rem while stopped.
     It is not saved: a reload shows the full time for the current rotation, stopped. */
(function () {
  'use strict';
  var NS = 'http://www.w3.org/2000/svg';
  /* simple line icons, 24x24, drawn with the page's stroke style */
  var SICONS = {
    desk: 'M3 9h18v3H3z|M5 12v8M19 12v8|M8 9V6h8v3',
    floor: 'M3 18l3.5-9h11l3.5 9z|M6 14h12',
    computer: 'M4 4h16v11H4z|M9 20h6M12 15v5',
    board: 'M3 4h18v12H3z|M8 20l2.5-4M16 20l-2.5-4|M7 8h6M7 11h9',
    books: 'M4 3h4v18H4z|M10 3h4v18h-4z|M16.2 4.2l3.8 1-3.6 15.6-3.8-1',
    reading: 'M2 6c3.5-1.4 7-1.2 10 1v13c-3-2.2-6.5-2.4-10-1z|M22 6c-3.5-1.4-7-1.2-10 1v13c3-2.2 6.5-2.4 10-1z',
    art: 'M12 3a9 9 0 1 0 0 18c1.6 0 2.2-1 2.2-2s-1-1.6-1-2.6 1-1.6 2-1.6H17a4 4 0 0 0 4-4C21 6.6 17 3 12 3z|M7.5 11.5h.01M9.5 7.5h.01M14.5 7h.01',
    listen: 'M4 16v-4a8 8 0 0 1 16 0v4|M4 15h4v6H4z|M16 15h4v6h-4z',
    games: 'M4 4h16v16H4z|M8.5 8.5h.01M15.5 15.5h.01M12 12h.01M15.5 8.5h.01M8.5 15.5h.01',
    writing: 'M4 20l1-4.5L16 4.5l3.5 3.5L8.5 19z|M14 6.5l3.5 3.5',
    science: 'M9 3h6|M10 3v6L4.4 18.6A2 2 0 0 0 6.2 21.5h11.6a2 2 0 0 0 1.8-2.9L14 9V3|M7 15h10',
    teacher: 'M13 4h8v9h-8|M7 9.5a2.6 2.6 0 1 0 0-.01|M2.5 21v-3.5a4.5 4.5 0 0 1 9 0V21|M11 13l4-3'
  };
  function sicon(id, cls) {
    var sv = document.createElementNS(NS, 'svg'); sv.setAttribute('viewBox', '0 0 24 24'); sv.setAttribute('aria-hidden', 'true'); sv.setAttribute('focusable', 'false');
    if (cls) sv.setAttribute('class', cls);
    (SICONS[id] || SICONS.desk).split('|').forEach(function (d) { var p = document.createElementNS(NS, 'path'); p.setAttribute('d', d); sv.appendChild(p); });
    return sv;
  }

  window.MAGroupStations = function (kit) {
    var C = kit.C, el = kit.el, $ = kit.$;
    var T = { running: false, endAt: 0, rem: 0, done: false, mins: 0 }, iv = null, audio = null;
    function st() { return kit.work().stations; }
    function groups() { return kit.visibleGroups(); }
    function count() { return groups().length; }
    function fits() { var n = count(); return n >= 2 && n <= C.LIMITS.stations; }
    /* one station per group; a group that is new or changed gets a free station at random */
    function sync() {
      var w = kit.work(); if (!fits()) return false;
      var r = C.syncStations(w.stations, groups().map(function (g) { return g.id; }));
      if (r.changed) { w.stations = r.stations; kit.save(); }
      return true;
    }
    function full() { return st().mins * 60000; }
    function left() { return C.timerLeft(T, Date.now()); }
    /* a changed rotation length resets a stopped clock; a running one keeps going */
    function keepClock() { if (T.mins !== st().mins && !T.running) { T.mins = st().mins; T.rem = full(); T.done = false; } }

    /* ---------- the timer ---------- */
    function chime() {
      if (!st().chime) return;
      try {
        audio = audio || new (window.AudioContext || window.webkitAudioContext)();
        var t0 = audio.currentTime;
        /* soft and low: two sine notes, slow swell and a long fade, at a quiet volume */
        [523.25, 659.25].forEach(function (f, i) {
          var o = audio.createOscillator(), g = audio.createGain(); o.type = 'sine'; o.frequency.value = f; o.connect(g); g.connect(audio.destination);
          var s = t0 + i * 0.6; g.gain.setValueAtTime(0.0001, s); g.gain.exponentialRampToValueAtTime(0.06, s + 0.25); g.gain.exponentialRampToValueAtTime(0.0001, s + 1.6);
          o.start(s); o.stop(s + 1.7);
        });
      } catch (e) { /* no sound here: the clock still shows the time is up */ }
    }
    function loop(on) { if (on && !iv) iv = setInterval(tick, 250); if (!on && iv) { clearInterval(iv); iv = null; } }
    function start() {
      if (!fits() || T.running) return;
      keepClock(); if (T.rem <= 0 || T.done) { T.rem = full(); T.done = false; }
      T.running = true; T.endAt = Date.now() + T.rem; loop(true); show(); kit.say('Timer started. Rotation ' + st().round + '.');
    }
    function stop() { if (!T.running) return; T.rem = left(); T.running = false; loop(false); show(); kit.say('Timer stopped.'); }
    function tick() {
      if (T.running && left() <= 0) {
        T.running = false; T.rem = 0; T.done = true; loop(false); chime();
        if (st().auto) { advance(true); return; }
        kit.say('Time is up. Tap Next rotation when everyone is ready.');
      }
      show();
    }
    /* every group moves to the next station; with "by itself" (or from a running clock) the next rotation's time starts right away */
    function advance(go) {
      if (!fits()) return;
      var wasRunning = T.running || go === true;
      st().round = Math.min(999, st().round + 1); kit.save();
      T.running = false; loop(false); T.mins = st().mins; T.rem = full(); T.done = false;
      kit.refreshBoard(); paint();
      kit.say('Rotation ' + st().round + '. Every group moves to the next station.');
      if (wasRunning) start(); else show();
    }
    function reset() {
      if (!fits()) return;
      if (st().round !== 1) { kit.snap('the rotation'); st().round = 1; kit.save(); }
      T.running = false; loop(false); T.mins = st().mins; T.rem = full(); T.done = false;
      kit.refreshBoard(); paint(); kit.say('Back to rotation 1. The timer is reset.');
    }
    function setMins(m) {
      m = parseInt(m, 10); m = isNaN(m) ? st().mins : Math.max(C.LIMITS.minMinutes, Math.min(C.LIMITS.maxMinutes, m));   /* 0 means the least (1), not the default */
      if (m === st().mins) { $('#stMins').value = m; return; }
      kit.snap('the rotation time'); st().mins = m; kit.save(); keepClock(); paint();
    }
    /* the clock, the counter and the buttons, here and on the Present board */
    function show() {
      keepClock();
      var ms = T.done ? 0 : left(), txt = C.clock(ms), round = 'Rotation ' + st().round;
      var status = T.done ? 'Time is up! Tap Next rotation when everyone is ready.' : T.running ? 'Running' : (T.rem < full() ? 'Stopped' : 'Ready');
      [['#stClock', '#stRound', '#stStart', '#stStatus'], ['#psClock', '#psRound', '#psStart', '#psStatus']].forEach(function (ids) {
        var c = $(ids[0]); if (!c) return;
        c.textContent = txt; c.classList.toggle('done', T.done);
        var r = $(ids[1]); if (r) r.textContent = round;
        var b = $(ids[2]); if (b) { b.textContent = T.running ? 'Stop' : 'Start'; b.setAttribute('aria-pressed', T.running ? 'true' : 'false'); b.disabled = !fits(); }
        var s = $(ids[3]); if (s) s.textContent = status;
      });
    }

    /* ---------- the teacher's setup ---------- */
    function iconDialog(i) {
      kit.openDialog('Pick an icon for station ' + (i + 1), function (body) {
        var grid = el('div', { class: 'gm-icongrid' });
        C.STATION_ICONS.forEach(function (x) {
          var b = el('button', { type: 'button', class: 'tbtn gm-iconpick', 'data-icon': x.id, 'aria-pressed': st().list[i].icon === x.id ? 'true' : 'false' });
          b.appendChild(sicon(x.id)); b.appendChild(el('span', null, x.name));
          b.addEventListener('click', function () {
            var s0 = st().list[i], wasDefault = s0.name === C.STATION_ICONS.filter(function (y) { return y.id === s0.icon; }).map(function (y) { return y.name; })[0];
            kit.snap('the station icon'); s0.icon = x.id; if (wasDefault) s0.name = x.name;
            kit.save(); kit.closeDialog(); kit.say('Station ' + (i + 1) + ' is ' + s0.name + '.');
          });
          grid.appendChild(b);
        });
        body.appendChild(grid);
      }, [{ text: 'Cancel' }], function () { return document.querySelector('#stList [data-st="' + i + '"] .gm-sticon'); });
    }
    function move(i, d) {
      var s0 = st(), j = i + d; if (j < 0 || j >= s0.list.length) return;
      kit.snap('the station order');
      var a = s0.list[i]; s0.list[i] = s0.list[j]; s0.list[j] = a;
      var b = s0.start[i]; s0.start[i] = s0.start[j]; s0.start[j] = b;
      kit.save(); paint(); kit.refreshBoard();
      var btn = document.querySelector('#stList [data-st="' + j + '"] [data-move="' + d + '"]') || document.querySelector('#stList [data-st="' + j + '"] .gm-sticon'); if (btn) btn.focus();
      kit.say(s0.list[j].name + ' is now station ' + (j + 1) + '.');
    }
    function setStart(i, gid) {
      var s0 = st(), k = s0.start.indexOf(gid); if (k === i || k < 0) return;
      kit.snap('who starts where');
      s0.start[k] = s0.start[i]; s0.start[i] = gid; s0.round = 1; T.running = false; loop(false); T.rem = full(); T.done = false;
      kit.save(); paint();
    }
    function paintList() {
      var ul = $('#stList'), s0 = st(), gs = groups(), byId = {}; gs.forEach(function (g) { byId[g.id] = g; });
      ul.textContent = '';
      s0.list.forEach(function (x, i) {
        var li = el('li', { class: 'gm-strow', 'data-st': String(i) });
        li.appendChild(el('span', { class: 'gm-stnum', 'aria-hidden': 'true' }, String(i + 1)));
        var ib = el('button', { type: 'button', class: 'tbtn gm-sticon', 'aria-label': 'Station ' + (i + 1) + ' icon: ' + C.STATION_ICONS.filter(function (y) { return y.id === x.icon; })[0].name + '. Change the icon' });
        ib.appendChild(sicon(x.icon)); ib.addEventListener('click', function () { iconDialog(i); }); li.appendChild(ib);
        var nm = el('input', { class: 'gm-in gm-stname', type: 'text', maxlength: String(C.LIMITS.stationName), autocomplete: 'off', 'aria-label': 'Station ' + (i + 1) + ' name' }); nm.value = x.name;
        nm.addEventListener('change', function () {
          var v = nm.value.replace(/\s+/g, ' ').trim().slice(0, C.LIMITS.stationName);
          if (!v) { nm.value = x.name; return; }
          if (v !== x.name) { kit.snap('the station name'); x.name = v; kit.save(); kit.say('Station ' + (i + 1) + ' is ' + v + '.'); }
        });
        li.appendChild(nm);
        var lab = el('label', { class: 'gm-stsel' }); lab.appendChild(el('span', { class: 'gm-lab' }, 'Starts here'));
        var sel = el('select', { class: 'gm-in', 'aria-label': 'Group that starts at station ' + (i + 1) });
        gs.forEach(function (g) { var o = el('option', { value: g.id }, g.name); if (s0.start[i] === g.id) o.selected = true; sel.appendChild(o); });
        sel.addEventListener('change', function () { setStart(i, sel.value); });
        lab.appendChild(sel); li.appendChild(lab);
        var now = byId[C.groupAt(s0, s0.round, i)], chip = el('span', { class: 'gm-stnow' });
        chip.appendChild(el('span', { class: 'gm-lab' }, 'Rotation ' + s0.round + ': '));
        if (now) { var sw = el('span', { class: 'sw', 'aria-hidden': 'true' }); sw.style.setProperty('--sc', kit.colorOf(now.color).c); chip.appendChild(sw); chip.appendChild(document.createTextNode(now.name)); }
        li.appendChild(chip);
        var mv = el('span', { class: 'gm-stmove' });
        var up = el('button', { type: 'button', class: 'tbtn gm-sq', 'data-move': '-1', 'aria-label': 'Move station ' + (i + 1) + ' up' }, '↑'); up.disabled = i === 0; up.addEventListener('click', function () { move(i, -1); });
        var dn = el('button', { type: 'button', class: 'tbtn gm-sq', 'data-move': '1', 'aria-label': 'Move station ' + (i + 1) + ' down' }, '↓'); dn.disabled = i === s0.list.length - 1; dn.addEventListener('click', function () { move(i, 1); });
        mv.appendChild(up); mv.appendChild(dn); li.appendChild(mv);
        ul.appendChild(li);
      });
    }
    function paint() {
      var n = count(), ok = sync(), empty = $('#stEmpty');
      empty.hidden = ok;
      if (!ok) empty.textContent = !n ? 'Make groups on the Groups tab first. Each group gets its own station.' : n < 2 ? 'Stations need at least 2 groups. Make more groups on the Groups tab.'
        : 'Stations work with up to ' + C.LIMITS.stations + ' groups. You have ' + n + '. Make fewer groups on the Groups tab.';
      $('#stList').hidden = $('#stTools').hidden = $('#stHint').hidden = !ok;
      if (ok) paintList(); else $('#stList').textContent = '';
      var s0 = st();
      $('#stMins').value = s0.mins; $('#stAuto').checked = s0.auto; $('#stChime').checked = s0.chime;
      ['#stNext', '#stReset', '#stMinus', '#stPlus', '#stMins', '#stShuffleBtn'].forEach(function (id) { $(id).disabled = !ok; });
      $('#stMinus').disabled = !ok || s0.mins <= C.LIMITS.minMinutes; $('#stPlus').disabled = !ok || s0.mins >= C.LIMITS.maxMinutes;
      show();
    }
    $('#stStart').addEventListener('click', function () { if (T.running) stop(); else start(); });
    $('#stNext').addEventListener('click', function () { advance(); });
    $('#stReset').addEventListener('click', reset);
    $('#stMinus').addEventListener('click', function () { setMins(st().mins - 1); });
    $('#stPlus').addEventListener('click', function () { setMins(st().mins + 1); });
    $('#stMins').addEventListener('change', function () { setMins($('#stMins').value); });
    $('#stAuto').addEventListener('change', function () { kit.snap('the rotation setting'); st().auto = $('#stAuto').checked; kit.save(); });
    $('#stChime').addEventListener('change', function () { kit.snap('the chime setting'); st().chime = $('#stChime').checked; kit.save(); if (st().chime) chime(); });
    $('#stShuffleBtn').addEventListener('click', function () {
      if (!fits()) return; kit.snap('who starts where');
      kit.work().stations = C.shuffleStarts(st()); T.running = false; loop(false); T.rem = full(); T.done = false;
      kit.save(); paint(); kit.say('Every group has a new starting station. Back to rotation 1.');
    });
    $('#stSaveBtn').addEventListener('click', function () { kit.saveNow('#stSaveBtn'); });

    /* ---------- the board: Present and the class print, from the stripped copy only ---------- */
    /* the class copy; with fewer than 2 groups (or too many) there is no board, so no stations at all (never old ones) */
    function copy() {
      var ok = sync(), cp = C.forStations({ name: (kit.savedCopy(kit.work().id) || {}).name || '', groups: groups() }, st());
      if (!ok) cp.stations = [];
      return cp;
    }
    /* where card i sits: a loop of two rows (top left to right, bottom right to left), so the arrows go round like the groups do */
    function place(n, i) {
      if (n <= 2) return { row: 1, col: i + 1, cols: n, rows: 1 };
      var cols = Math.ceil(n / 2);
      return i < cols ? { row: 1, col: i + 1, cols: cols, rows: 2 } : { row: 2, col: cols - (i - cols), cols: cols, rows: 2 };
    }
    function render(project, cp, present) {
      var bar = el('div', { class: 'gm-sbar' });
      bar.appendChild(el('p', { class: 'gm-sround', id: present ? 'psRound' : null }, 'Rotation ' + cp.round));
      if (present) {
        bar.appendChild(el('p', { class: 'gm-sclock', id: 'psClock', role: 'timer', 'aria-label': 'Time left' }, C.clock(left())));
        var ctl = el('div', { class: 'gm-sctl' });
        var a = el('button', { type: 'button', class: 'tbtn primary', id: 'psStart', 'aria-pressed': 'false' }, 'Start'); a.addEventListener('click', function () { if (T.running) stop(); else start(); });
        var b = el('button', { type: 'button', class: 'tbtn', id: 'psNext' }, 'Next rotation'); b.addEventListener('click', function () { advance(); });
        ctl.appendChild(a); ctl.appendChild(b); bar.appendChild(ctl);
        bar.appendChild(el('p', { class: 'sr', id: 'psStatus', 'aria-live': 'off' }));
      } else bar.appendChild(el('p', { class: 'gm-smins' }, cp.mins + (cp.mins === 1 ? ' minute' : ' minutes') + ' at each station'));
      project.appendChild(bar);
      var n = cp.stations.length;
      project.appendChild(el('p', { class: 'sr' }, n > 1 ? 'Rotation order: ' + cp.stations.map(function (s0) { return s0.name; }).join(', then ') + ', then back to ' + cp.stations[0].name + '.' : ''));
      var board = el('div', { class: 'gm-sboard' });
      cp.stations.forEach(function (s0, i) {
        var p = place(n, i), card = el('section', { class: 'gm-scard', 'aria-label': 'Station ' + (i + 1) + ', ' + s0.name + (s0.group ? ': ' + s0.group.name + ', ' + s0.group.colorName : '') });
        card.style.gridRow = String(p.row); card.style.gridColumn = String(p.col);
        if (s0.group) card.style.setProperty('--gc', s0.group.color);
        var head = el('div', { class: 'gm-shead' }); head.appendChild(sicon(s0.icon, 'gm-sico')); head.appendChild(el('h2', null, s0.name)); card.appendChild(head);
        if (s0.group) {
          card.appendChild(el('p', { class: 'gm-sgroup' }, s0.group.name));
          var ul = el('ul'); s0.group.members.forEach(function (m) { ul.appendChild(el('li', null, m)); }); card.appendChild(ul);
        }
        board.appendChild(card);
      });
      var p0 = place(n, 0); board.style.setProperty('--cols', p0.cols); board.style.setProperty('--rows', p0.rows);
      var svg = document.createElementNS(NS, 'svg'); svg.setAttribute('class', 'gm-sarrows'); svg.setAttribute('aria-hidden', 'true'); svg.setAttribute('focusable', 'false');
      board.appendChild(svg);
      if (n > 1) board.appendChild(el('p', { class: 'gm-sback' }, 'Then back to ' + cp.stations[0].name));
      project.appendChild(board);
      show();
    }
    /* sizes so every name fits, then the arrows between the cards */
    function fit(project, present) {
      var board = project.querySelector('.gm-sboard'); if (!board) return;
      var cards = board.querySelectorAll('.gm-scard'), n = cards.length; if (!n) return;
      /* the clock first: its size moves the board down */
      var clock = project.querySelector('.gm-sclock'); if (clock) clock.style.fontSize = Math.max(40, Math.min(150, Math.floor(window.innerHeight * 0.13))) + 'px';
      /* a narrow screen (a phone) gets one column, top to bottom, that scrolls; wider ones get the loop */
      var W = board.clientWidth || window.innerWidth, narrow = n > 1 && W < 640;
      board.classList.toggle('gm-snarrow', narrow);
      [].forEach.call(cards, function (c, i) { var p = narrow ? { row: i + 1, col: 1 } : place(n, i); c.style.gridRow = String(p.row); c.style.gridColumn = String(p.col); });
      var p0 = narrow ? { cols: 1, rows: n } : place(n, 0); board.style.setProperty('--cols', p0.cols); board.style.setProperty('--rows', p0.rows);
      var cols = p0.cols, rows = p0.rows;
      var H = narrow ? 99999 : present ? Math.max(220, window.innerHeight - board.getBoundingClientRect().top - 24) : Math.max(300, W * 0.55);
      var gx = n > 1 && !narrow ? 64 : 0, gy = rows > 1 ? (narrow ? 44 : 56) : 0, cw = (W - (cols - 1) * gx) / cols, ch = narrow ? 99999 : (H - (rows - 1) * gy) / rows;
      var most = 1, longest = 4, title = 4;
      cards.forEach(function (c) { var li = c.querySelectorAll('li'); most = Math.max(most, li.length); title = Math.max(title, c.querySelector('h2').textContent.length, (c.querySelector('.gm-sgroup') || { textContent: '' }).textContent.length); li.forEach(function (x) { longest = Math.max(longest, x.textContent.length); }); });
      var fs = Math.max(16, Math.min(narrow ? 26 : 48, Math.floor(Math.min(ch / (most * 1.3 + 5.2), cw / (longest * 0.62 + 1.6)))));
      var hfs = Math.max(18, Math.min(Math.round(fs * 1.25), Math.floor(cw / (title * 0.62 + 4.2))));
      board.style.setProperty('--fs', fs + 'px'); board.style.setProperty('--hfs', hfs + 'px');
      board.style.setProperty('--gx', gx + 'px'); board.style.setProperty('--gy', gy + 'px');
      board.style.height = present && !narrow ? H + 'px' : '';
      /* then check for real: while a card's names do not fit, a little smaller (never below 16px) */
      var over = function () { return [].some.call(cards, function (c) { var u = c.querySelector('ul'); return u && u.scrollHeight > u.clientHeight + 1; }); };
      for (var k = 0; k < 40 && fs > 16 && over(); k++) { fs--; hfs = Math.max(18, Math.min(hfs, Math.round(fs * 1.25))); board.style.setProperty('--fs', fs + 'px'); board.style.setProperty('--hfs', hfs + 'px'); }
      arrows(board);
    }
    function arrows(board) {
      var svg = board.querySelector('.gm-sarrows'); if (!svg) return;
      while (svg.firstChild) svg.removeChild(svg.firstChild);
      var cards = board.querySelectorAll('.gm-scard'), n = cards.length; if (n < 2) return;
      var B = board.getBoundingClientRect(); svg.setAttribute('viewBox', '0 0 ' + Math.max(1, B.width) + ' ' + Math.max(1, B.height));
      var defs = document.createElementNS(NS, 'defs'), mk = document.createElementNS(NS, 'marker');
      mk.setAttribute('id', 'gmArrowHead'); mk.setAttribute('viewBox', '0 0 10 10'); mk.setAttribute('refX', '8'); mk.setAttribute('refY', '5'); mk.setAttribute('markerWidth', '5'); mk.setAttribute('markerHeight', '5'); mk.setAttribute('orient', 'auto-start-reverse');
      var tip = document.createElementNS(NS, 'path'); tip.setAttribute('d', 'M0 0L10 5L0 10z'); tip.setAttribute('class', 'gm-shead-tip'); mk.appendChild(tip); defs.appendChild(mk); svg.appendChild(defs);
      var R = [].map.call(cards, function (c) { var r = c.getBoundingClientRect(); return { x: r.left - B.left, y: r.top - B.top, w: r.width, h: r.height }; });
      function edge(r, dx, dy) {   /* where a line from the card's middle in direction (dx, dy) leaves the card, plus a little gap */
        var cx = r.x + r.w / 2, cy = r.y + r.h / 2, tx = dx ? (r.w / 2) / Math.abs(dx) : Infinity, ty = dy ? (r.h / 2) / Math.abs(dy) : Infinity, t = Math.min(tx, ty);
        var len = Math.sqrt(dx * dx + dy * dy) || 1; return { x: cx + dx * t + dx / len * 8, y: cy + dy * t + dy / len * 8 };
      }
      var narrow = board.classList.contains('gm-snarrow');
      for (var i = 0; i < (narrow ? n - 1 : n); i++) {   /* one column: no arrow all the way back up; the "Then back to" line says it */
        var a = R[i], b = R[(i + 1) % n], dx = (b.x + b.w / 2) - (a.x + a.w / 2), dy = (b.y + b.h / 2) - (a.y + a.h / 2);
        var p = edge(a, dx, dy), q = edge(b, -dx, -dy);
        if (n === 2) { var len = Math.sqrt(dx * dx + dy * dy) || 1, ox = -dy / len * 16, oy = dx / len * 16; p.x += ox; p.y += oy; q.x += ox; q.y += oy; }
        var ln = document.createElementNS(NS, 'path'); ln.setAttribute('d', 'M' + p.x.toFixed(1) + ' ' + p.y.toFixed(1) + 'L' + q.x.toFixed(1) + ' ' + q.y.toFixed(1));
        ln.setAttribute('class', 'gm-sline'); ln.setAttribute('marker-end', 'url(#gmArrowHead)'); svg.appendChild(ln);
      }
    }
    return {
      paint: paint, ready: fits, copy: copy, render: render, fit: fit, show: show,
      api: { copy: copy, timer: function () { return { running: T.running, done: T.done, left: left(), round: st().round }; }, start: start, stop: stop, next: advance, reset: reset,
        tick: tick, finish: function () { if (T.running) T.endAt = Date.now() - 1; else { T.rem = 0; T.running = true; T.endAt = Date.now() - 1; } tick(); }, setMins: setMins }
    };
  };
})();
