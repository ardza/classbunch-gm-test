/* Claude, 2026-12-12: Group Maker logic (no page code): short names, saved-data cleanup, the grouping rules and the projector copy. */
// Claude, 2026-12-13: group order and the order of names in a group no longer follow level (Bug Guy P2): slots filled in a random order, names shuffled, class copies A to Z.
// Claude, 2026-12-13: Stations rotation: cleanStations, syncStations (who starts where is random, never by level), groupAt, forStations, timer helpers.
/* Group Maker core. Used by group-maker.js on the page (window.MAGroupCore) and by tests/group-maker-logic.test.js (require).
   - shortName(): a class-list name becomes first name + last initial ("Maya Johnson" -> "Maya J."). Nothing longer is ever kept.
   - normalize(): cleans saved data (ma:group-maker:v1) so a broken or old value can never break the page.
   - makeGroups(): splits students into groups by level (Similar, Mixed or Random), keeps "keep apart" and "keep together" as hard rules,
     leaves locked groups and locked students where they are, spreads leftovers so nobody is alone, and returns plain warnings
     for any rule it could not keep (it never breaks one silently).
   - forProjector(): a NEW object with only the set title, group names, group colors and student names. The projector view and
     "Print for the class" are drawn from this copy only, so reading and math levels are never in that view's data or page.
   - Room map: desks the teacher places on a map of the room (one room, the same for every class), quickLayout() for a fast start,
     autoSeat() to seat each group at desks next to each other (or at random), and forProjectorMap(), the names-and-colors copy of the map.
   - Stations rotation: one station per group, in the teacher's order (that order IS the rotation: after each round every group moves
     to the next station, the last one back to the first). Who starts where is chosen at random (syncStations), never by level.
     forStations() is the names-and-colors copy for Present and the class print; timerLeft() is the round timer's arithmetic. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.MAGroupCore = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  var KEY = 'ma:group-maker:v1';
  var LIMITS = { students: 80, sets: 20, levels: 8, levelName: 24, groupName: 24, setName: 40, groups: 40, minSize: 2, desks: 60, stations: 10, stationName: 24, minMinutes: 1, maxMinutes: 60 };
  /* the room map: 100 units wide, 70 deep; one seat is 10 x 7 units, so every name can be 16px or bigger */
  var ROOM = { w: 100, h: 70, seatW: 10, seatH: 7 };
  var DESK_KINDS = {
    single: { name: 'One desk', cols: 1, rows: 1 }, pair: { name: 'Two desks', cols: 2, rows: 1 },
    table4: { name: 'Table of 4', cols: 2, rows: 2 }, table6: { name: 'Table of 6', cols: 3, rows: 2 },
    teacher: { name: "Teacher's desk", cols: 0, rows: 0, w: 18, h: 8 }
  };
  /* every color keeps white text at 4.5:1 or better (checked in the tests) */
  var COLORS = [
    { id: 'blue', name: 'Blue', c: '#1D5FBF' }, { id: 'red', name: 'Red', c: '#C62828' }, { id: 'green', name: 'Green', c: '#1B7F4B' },
    { id: 'purple', name: 'Purple', c: '#5B3FA8' }, { id: 'orange', name: 'Orange', c: '#B45309' }, { id: 'teal', name: 'Teal', c: '#0E6F78' },
    { id: 'pink', name: 'Pink', c: '#A3267A' }, { id: 'slate', name: 'Gray', c: '#455A64' }, { id: 'brown', name: 'Brown', c: '#7A4A1E' },
    { id: 'navy', name: 'Navy', c: '#1F3A93' }
  ];
  var BASES = ['reading', 'math'];
  var MODES = ['similar', 'mixed', 'random'];
  /* the starting level names; the teacher can rename, add or remove them */
  var DEFAULT_LEVELS = ['Needs a boost', 'Getting there', 'On target', 'Ready for more'];

  function str(v, max) { return String(v == null ? '' : v).replace(/[\u0000-\u001f\u007f]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, max); }
  function uid(p) { return (p || 'x') + Math.random().toString(36).slice(2, 8) + Date.now().toString(36).slice(-3); }
  function idOk(v) { return typeof v === 'string' && /^[a-z0-9]{2,24}$/i.test(v); }
  function capFirst(w) { return w ? w.charAt(0).toUpperCase() + w.slice(1) : w; }

  /* ---------- names: first name + last initial only ---------- */
  function shortName(full) {
    var parts = str(full, 60).replace(/[.,]+$/g, '').split(' ').filter(Boolean);
    if (!parts.length) return '';
    var first = capFirst(parts[0].replace(/[.,]+$/, '')).slice(0, 20);
    if (parts.length === 1) return first;
    var last = parts[parts.length - 1].replace(/[^A-Za-zÀ-ɏ]/g, '');
    return last ? first + ' ' + last.charAt(0).toUpperCase() + '.' : first;
  }
  /* class list names -> unique short names (a second "Maya J." becomes "Maya J. 2") */
  function roster(names) {
    var out = [], seen = {};
    (Array.isArray(names) ? names : []).forEach(function (n) {
      var s = shortName(n); if (!s) return;
      var k = s.toLowerCase(), name = s, i = 2;
      while (seen[k]) { name = s + ' ' + i; k = name.toLowerCase(); i++; }
      seen[k] = true; out.push(name);
    });
    return out.slice(0, LIMITS.students);
  }

  /* ---------- saved data ---------- */
  function defaultLevels(prefix) { return DEFAULT_LEVELS.map(function (n, i) { return { id: prefix + (i + 1), name: n }; }); }
  function emptyState() { return { v: 1, levels: { reading: defaultLevels('r'), math: defaultLevels('m') }, classes: {}, sets: [], room: { desks: [] }, ui: { tab: 'groups', mapMode: 'seats' } }; }
  function cleanLevels(list, prefix) {
    var out = [], seen = {};
    (Array.isArray(list) ? list : []).forEach(function (l) {
      if (!l || typeof l !== 'object' || out.length >= LIMITS.levels) return;
      var name = str(l.name, LIMITS.levelName), id = idOk(l.id) && !seen[l.id] ? l.id : uid(prefix);
      if (!name) return; seen[id] = true; out.push({ id: id, name: name });
    });
    return out.length ? out : defaultLevels(prefix);
  }
  function nameList(v, max) {
    var out = [], seen = {};
    (Array.isArray(v) ? v : []).forEach(function (n) { var s = str(n, 30); if (s && !seen[s.toLowerCase()]) { seen[s.toLowerCase()] = true; out.push(s); } });
    return out.slice(0, max || LIMITS.students);
  }
  function cleanTags(t) {
    var out = {};
    if (!t || typeof t !== 'object' || Array.isArray(t)) return out;
    Object.keys(t).slice(0, LIMITS.students * 2).forEach(function (name) {
      var n = str(name, 30), v = t[name]; if (!n || !v || typeof v !== 'object') return;
      out[n] = {
        reading: idOk(v.reading) ? v.reading : '', math: idOk(v.math) ? v.math : '',
        apart: nameList(v.apart).filter(function (x) { return x !== n; }), together: nameList(v.together).filter(function (x) { return x !== n; })
      };
    });
    return out;
  }
  function colorOk(c) { return COLORS.some(function (x) { return x.id === c; }); }
  function cleanGroups(list) {
    var out = [], seen = {}, used = {};
    (Array.isArray(list) ? list : []).forEach(function (g, i) {
      if (!g || typeof g !== 'object' || out.length >= LIMITS.groups) return;
      var id = idOk(g.id) && !seen[g.id] ? g.id : uid('g'); seen[id] = true;
      var members = nameList(g.members).filter(function (m) { if (used[m.toLowerCase()]) return false; used[m.toLowerCase()] = true; return true; });
      out.push({ id: id, name: str(g.name, LIMITS.groupName) || ('Group ' + (out.length + 1)), color: colorOk(g.color) ? g.color : COLORS[i % COLORS.length].id,
        locked: g.locked === true, members: members, pinned: nameList(g.pinned).filter(function (m) { return members.indexOf(m) >= 0; }) });
    });
    return out;
  }
  function cleanSet(s) {
    if (!s || typeof s !== 'object') return null;
    return {
      id: idOk(s.id) ? s.id : uid('s'), name: str(s.name, LIMITS.setName) || 'My groups', classId: idOk(s.classId) ? s.classId : '',
      basis: BASES.indexOf(s.basis) >= 0 ? s.basis : 'reading', mode: MODES.indexOf(s.mode) >= 0 ? s.mode : 'similar',
      by: s.by === 'size' ? 'size' : 'groups', n: Math.max(1, Math.min(LIMITS.groups, parseInt(s.n, 10) || 4)),
      groups: cleanGroups(s.groups), seats: cleanSeats(s.seats), stations: cleanStations(s.stations), saved: typeof s.saved === 'number' && isFinite(s.saved) ? s.saved : 0
    };
  }
  function normalize(raw) {
    var s = emptyState();
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return s;
    var lv = raw.levels && typeof raw.levels === 'object' ? raw.levels : {};
    s.levels.reading = cleanLevels(lv.reading, 'r'); s.levels.math = cleanLevels(lv.math, 'm');
    if (raw.classes && typeof raw.classes === 'object' && !Array.isArray(raw.classes)) {
      Object.keys(raw.classes).slice(0, 20).forEach(function (cid) {
        if (!idOk(cid)) return; var c = raw.classes[cid];
        s.classes[cid] = { tags: cleanTags(c && c.tags) };
      });
    }
    var ids = {};
    (Array.isArray(raw.sets) ? raw.sets : []).forEach(function (x) {
      var c = cleanSet(x); if (!c || s.sets.length >= LIMITS.sets) return;
      if (ids[c.id]) c.id = uid('s'); ids[c.id] = true; s.sets.push(c);
    });
    if (raw.work) { var w = cleanSet(raw.work); if (w) s.work = w; }
    s.room = cleanRoom(raw.room);
    var ui = raw.ui && typeof raw.ui === 'object' ? raw.ui : {};
    s.ui = { tab: ui.tab === 'map' || ui.tab === 'stations' ? ui.tab : 'groups', mapMode: ui.mapMode === 'desks' ? 'desks' : 'seats' };
    return s;
  }

  /* ---------- how many groups ---------- */
  /* by 'groups': n groups; by 'size': n students per group (leftovers join groups, so groups may be 1 bigger).
     Never more groups than floor(students / 2), so nobody is ever alone. */
  function groupCount(total, by, n) {
    n = Math.max(1, parseInt(n, 10) || 1);
    if (total <= 0) return { k: 0, note: '' };
    if (total === 1) return { k: 1, note: '' };
    var most = Math.floor(total / LIMITS.minSize), k, note = '';
    if (by === 'size') {
      var size = Math.max(LIMITS.minSize, n);
      k = Math.max(1, Math.floor(total / size));
    } else {
      k = Math.min(n, LIMITS.groups);
      if (k > most) { note = 'With ' + total + ' students, ' + most + ' groups is the most without anyone being alone.'; k = most; }
    }
    return { k: Math.max(1, Math.min(k, most, LIMITS.groups)), note: note };
  }
  /* balanced sizes: k numbers that add up to total and differ by at most 1 */
  function sizes(total, k) { var out = [], b = Math.floor(total / k), x = total % k; for (var i = 0; i < k; i++) out.push(b + (i < x ? 1 : 0)); return out; }

  /* ---------- rules ---------- */
  function pairsFrom(tags, names, field) {
    var have = {}, out = [], seen = {};
    names.forEach(function (n) { have[n] = true; });
    names.forEach(function (n) {
      var t = tags[n]; if (!t) return;
      (t[field] || []).forEach(function (m) {
        if (!have[m] || m === n) return;
        var key = n < m ? n + '\u0001' + m : m + '\u0001' + n; if (seen[key]) return;
        seen[key] = true; out.push(n < m ? [n, m] : [m, n]);
      });
    });
    return out;
  }
  /* every rule the groups break right now (used after a shuffle and after every move) */
  function brokenRules(groups, apart, together) {
    var where = {}, out = [];
    groups.forEach(function (g, i) { g.members.forEach(function (m) { where[m] = i; }); });
    apart.forEach(function (p) { if (where[p[0]] != null && where[p[0]] === where[p[1]]) out.push({ type: 'apart', a: p[0], b: p[1] }); });
    together.forEach(function (p) { if (where[p[0]] != null && where[p[1]] != null && where[p[0]] !== where[p[1]]) out.push({ type: 'together', a: p[0], b: p[1] }); });
    return out;
  }
  function ruleText(r) {
    return r.type === 'apart' ? r.a + ' and ' + r.b + ' are set to keep apart, but they are in the same group.'
      : r.a + ' and ' + r.b + ' are set to stay together, but they are in different groups.';
  }

  /* ---------- making groups ---------- */
  function shuffle(a, rng) { for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(rng() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  /* opts: names [short names], tags {name: {reading, math, apart, together}}, levels {reading:[{id}], math:[...]}, basis, mode, by, n,
           current [{id, name, color, locked, members, pinned}] (the groups on screen, for locks), rng (optional, for tests)
     returns { groups: [{ id (from current, or '' for a new one), members }], warnings: [text], note } */
  function makeGroups(opts) {
    var rng = opts.rng || Math.random, names = (opts.names || []).slice(), tags = opts.tags || {};
    var have = {}; names.forEach(function (n) { have[n] = true; });
    var basis = BASES.indexOf(opts.basis) >= 0 ? opts.basis : 'reading', mode = MODES.indexOf(opts.mode) >= 0 ? opts.mode : 'similar';
    var lvList = (opts.levels && opts.levels[basis]) || [], mid = (lvList.length - 1) / 2;
    function rank(n) { var t = tags[n], id = t && t[basis]; for (var i = 0; i < lvList.length; i++) if (lvList[i].id === id) return i; return null; }
    function lv(n) { var r = rank(n); return r == null ? mid : r; }
    var apart = pairsFrom(tags, names, 'apart'), together = pairsFrom(tags, names, 'together');
    var warnings = [], warned = {};
    function warn(t) { if (!warned[t]) { warned[t] = true; warnings.push(t); } }
    var current = Array.isArray(opts.current) ? opts.current : [];

    /* 1. locked groups stay exactly as they are (minus anyone no longer in the class) */
    var placed = {}, lockedOut = [];
    current.forEach(function (g) {
      if (!g.locked) return;
      var m = g.members.filter(function (x) { return have[x] && !placed[x]; });
      m.forEach(function (x) { placed[x] = true; });
      lockedOut.push({ id: g.id, members: m, locked: true });
    });
    var rest = names.filter(function (n) { return !placed[n]; });
    var want = groupCount(names.length, opts.by, opts.n);
    var k = want.k - lockedOut.length;
    /* 2. slots: unlocked groups on screen first (those holding locked students before the others), then new ones */
    var open = current.filter(function (g) { return !g.locked; });
    var pinnedIn = open.map(function (g) { return (g.pinned || []).filter(function (x) { return have[x] && !placed[x]; }); });
    var needed = pinnedIn.filter(function (p) { return p.length; }).length;
    if (rest.length && k < Math.max(1, needed)) {
      k = Math.max(1, needed);
      if (k + lockedOut.length > want.k) warn('Your locks need ' + (k + lockedOut.length) + ' groups, so there are more groups than you picked.');
    }
    if (!rest.length) k = 0;
    var order = open.map(function (g, i) { return i; }).sort(function (a, b) { return (pinnedIn[b].length ? 1 : 0) - (pinnedIn[a].length ? 1 : 0) || a - b; });
    var slots = [];
    for (var s = 0; s < k; s++) {
      var ci = order[s];
      slots.push({ id: ci != null ? open[ci].id : '', members: [], pinned: ci != null ? pinnedIn[ci].slice() : [] });
    }
    /* locked students whose group did not get a slot (fewer groups now): they move, with a note */
    order.slice(k).forEach(function (ci) { pinnedIn[ci].forEach(function (x) { warn(x + ' was locked in a group that is not there anymore, so ' + x + ' was moved.'); }); });
    /* level must never show through ORDER (Bug Guy P2): the slots are filled in a random order, so which group on screen
       (Group 1, the first color, the first card) gets the lowest or highest students is pure chance, shuffle after shuffle */
    shuffle(slots, rng);
    var slotOf = {};
    slots.forEach(function (sl, i) { sl.pinned.forEach(function (x) { if (!placed[x]) { placed[x] = true; sl.members.push(x); slotOf[x] = i; } }); });

    /* 3. keep-together clusters (union-find) of everyone not placed yet */
    var parent = {};
    function find(x) { while (parent[x] !== x) { parent[x] = parent[parent[x]]; x = parent[x]; } return x; }
    names.forEach(function (n) { parent[n] = n; });
    together.forEach(function (p) { var a = find(p[0]), b = find(p[1]); if (a !== b) parent[a] = b; });
    var units = {}, unitList = [];
    names.forEach(function (n) { var r = find(n); (units[r] = units[r] || []).push(n); });
    Object.keys(units).forEach(function (r) {
      var u = units[r];
      var inLocked = u.filter(function (x) { return placed[x] && slotOf[x] == null; });
      var inSlots = {}; u.forEach(function (x) { if (slotOf[x] != null) inSlots[slotOf[x]] = true; });
      var free = u.filter(function (x) { return !placed[x]; });
      if (!free.length) return;
      if (inLocked.length) { /* someone in the cluster sits in a locked group: the others cannot join it (the group is left alone) */
        warn(free.join(', ') + (free.length === 1 ? ' is' : ' are') + ' set to stay with ' + inLocked.join(', ') + (inLocked.length === 1 ? ', who is' : ', who are') + ' in a locked group. Unlock that group to keep them together.');
      }
      var target = Object.keys(inSlots).map(Number);
      unitList.push({ members: free, to: target.length ? target[0] : -1, lv: free.reduce(function (a, x) { return a + lv(x); }, 0) / free.length });
    });

    /* 4. target sizes: balanced over the open slots; slots that already hold more get the bigger sizes */
    var total = rest.length, cap = [];
    if (slots.length) {
      var sz = sizes(total, slots.length), byFull = slots.map(function (sl, i) { return i; }).sort(function (a, b) { return slots[b].members.length - slots[a].members.length; });
      byFull.forEach(function (si, j) { cap[si] = sz[j]; });
    }
    function room(i) { return cap[i] - slots[i].members.length; }
    function clash(i, list) {
      var out = []; slots[i].members.forEach(function (m) { apart.forEach(function (p) { list.forEach(function (x) { if ((p[0] === m && p[1] === x) || (p[1] === m && p[0] === x)) out.push([x, m]); }); }); });
      return out;
    }
    function avg(i) { var m = slots[i].members; return m.length ? m.reduce(function (a, x) { return a + lv(x); }, 0) / m.length : null; }

    /* 5. order the clusters for the chosen mix */
    shuffle(unitList, rng);
    if (mode === 'similar') unitList.sort(function (a, b) { return a.lv - b.lv; });
    else if (mode === 'mixed') unitList.sort(function (a, b) { return b.lv - a.lv; });
    else unitList.sort(function (a, b) { return b.members.length - a.members.length; });
    /* clusters tied to a locked student's slot go first */
    unitList.sort(function (a, b) { return (b.to >= 0 ? 1 : 0) - (a.to >= 0 ? 1 : 0); });

    var snake = [], ptr = 0;
    for (var r2 = 0; snake.length < Math.max(1, slots.length) * (unitList.length + 2) && slots.length; r2++) {
      for (var q = 0; q < slots.length; q++) snake.push(r2 % 2 ? slots.length - 1 - q : q);
    }
    var snakeAt = 0;
    function choose(u) {
      var n = u.members.length, cands = slots.map(function (sl, i) { return i; });
      if (u.to >= 0) return u.to;
      var okRoom = cands.filter(function (i) { return room(i) >= n && !clash(i, u.members).length; });
      if (okRoom.length) {
        if (mode === 'similar') {
          while (ptr < slots.length - 1 && room(ptr) <= 0) ptr++;
          return okRoom.sort(function (a, b) { return Math.abs(a - ptr) - Math.abs(b - ptr) || a - b; })[0];
        }
        if (mode === 'mixed') {
          for (var t = snakeAt; t < snake.length; t++) if (okRoom.indexOf(snake[t]) >= 0) { snakeAt = t + 1; return snake[t]; }
          return okRoom[0];
        }
        var best = Math.max.apply(null, okRoom.map(room));
        var top = okRoom.filter(function (i) { return room(i) === best; });
        return top[Math.floor(rng() * top.length)];
      }
      /* no slot with room keeps every keep-apart rule: try any slot that keeps them (it grows by one), smallest first */
      var okRule = cands.filter(function (i) { return !clash(i, u.members).length; });
      if (okRule.length) return okRule.sort(function (a, b) { return slots[a].members.length - slots[b].members.length; })[0];
      return cands.sort(function (a, b) { return clash(a, u.members).length - clash(b, u.members).length || slots[a].members.length - slots[b].members.length; })[0];
    }
    unitList.forEach(function (u) {
      var i = choose(u);
      u.members.forEach(function (x) { slots[i].members.push(x); slotOf[x] = i; });
    });

    /* 6. even out sizes and make sure nobody is alone: move single, unlocked, rule-free students from the biggest group to the smallest */
    function movable(x) {
      if (slots.some(function (sl) { return sl.pinned.indexOf(x) >= 0; })) return false;
      return !together.some(function (p) { return p[0] === x || p[1] === x; });
    }
    for (var guard = 0; guard < 400 && slots.length > 1; guard++) {
      var bySize = slots.map(function (sl, i) { return i; }).sort(function (a, b) { return slots[b].members.length - slots[a].members.length; });
      var small = bySize[bySize.length - 1], smallN = slots[small].members.length, moved = false;
      for (var bi = 0; bi < bySize.length - 1 && !moved; bi++) {
        var from = bySize[bi];
        if (slots[from].members.length - smallN < 2) break;   // moving one more would not make the sizes more even
        var cand = slots[from].members.filter(function (x) { return movable(x) && !clash(small, [x]).length; });
        if (!cand.length) continue;
        var target2 = avg(small);
        if (mode === 'similar' && target2 != null) cand.sort(function (a, b) { return Math.abs(lv(a) - target2) - Math.abs(lv(b) - target2); });
        else shuffle(cand, rng);
        slots[from].members.splice(slots[from].members.indexOf(cand[0]), 1); slots[small].members.push(cand[0]); moved = true;
      }
      if (!moved) break;
    }
    slots = slots.filter(function (sl) { return sl.members.length; });
    /* and NEW groups are listed in a random order (the fill order above follows level); groups already on screen keep their place below */
    shuffle(slots, rng);

    /* 7. tell the teacher about anything that could not be kept */
    var all = lockedOut.concat(slots);
    all.forEach(function (g) {
      if (g.members.length === 1 && names.length > 1) warn(g.members[0] + ' is in a group alone. Try fewer groups, or change a rule or a lock.');
    });
    brokenRules(all, apart, together).forEach(function (r) { warn(ruleText(r)); });
    /* keep the order of the groups on screen */
    var pos = {}; current.forEach(function (g, i) { pos[g.id] = i; });
    /* ...and the names inside a group are in a random order too (a locked group keeps the order it already has) */
    var out = all.map(function (g) { return { id: g.id, members: g.locked ? g.members.slice() : shuffle(g.members.slice(), rng), locked: !!g.locked }; });
    out.sort(function (a, b) { var pa = a.id && pos[a.id] != null ? pos[a.id] : 1e6, pb = b.id && pos[b.id] != null ? pos[b.id] : 1e6; return pa - pb; });
    return { groups: out, warnings: warnings, note: want.note, apart: apart, together: together };
  }

  /* ---------- the room map ---------- */
  function deskSize(d) {
    var k = DESK_KINDS[d.kind] || DESK_KINDS.single;
    if (!k.cols) return d.turned ? { w: k.h, h: k.w, cols: 0, rows: 0 } : { w: k.w, h: k.h, cols: 0, rows: 0 };
    var cols = d.turned ? k.rows : k.cols, rows = d.turned ? k.cols : k.rows;
    return { w: cols * ROOM.seatW, h: rows * ROOM.seatH, cols: cols, rows: rows };
  }
  function seatCount(d) { var z = deskSize(d); return z.cols * z.rows; }
  function placeDesk(d) {
    var z = deskSize(d);
    d.x = Math.round(Math.max(0, Math.min(ROOM.w - z.w, d.x)) * 2) / 2;
    d.y = Math.round(Math.max(0, Math.min(ROOM.h - z.h, d.y)) * 2) / 2;
    return d;
  }
  function cleanRoom(r) {
    var out = { desks: [] }, seen = {};
    var list = r && typeof r === 'object' && Array.isArray(r.desks) ? r.desks : [];
    list.forEach(function (d) {
      if (!d || typeof d !== 'object' || out.desks.length >= LIMITS.desks || !DESK_KINDS[d.kind]) return;
      var id = idOk(d.id) && !seen[d.id] ? d.id : uid('d'); seen[id] = true;
      var x = +d.x, y = +d.y;
      out.desks.push(placeDesk({ id: id, kind: d.kind, x: isFinite(x) ? x : 0, y: isFinite(y) ? y : 0, turned: d.turned === true }));
    });
    return out;
  }
  /* seats: { "deskId:seatNumber": short name }; a name sits in one seat only */
  function cleanSeats(v) {
    var out = {}, used = {};
    if (!v || typeof v !== 'object' || Array.isArray(v)) return out;
    Object.keys(v).slice(0, LIMITS.desks * 6).forEach(function (k) {
      if (!/^[a-z0-9]{2,24}:[0-5]$/i.test(k)) return;
      var n = str(v[k], 30); if (!n || used[n.toLowerCase()]) return;
      used[n.toLowerCase()] = true; out[k] = n;
    });
    return out;
  }
  /* every seat in the room, in reading order (front row first, left to right), with its middle point */
  function seatList(room) {
    var out = [];
    (room && room.desks || []).forEach(function (d) {
      var z = deskSize(d);
      for (var i = 0; i < z.cols * z.rows; i++) {
        var c = i % z.cols, r = Math.floor(i / z.cols);
        out.push({ key: d.id + ':' + i, desk: d.id, x: d.x + (c + 0.5) * ROOM.seatW, y: d.y + (r + 0.5) * ROOM.seatH });
      }
    });
    return out;
  }
  /* the seats that are really there: drops seats of desks that were removed and students no longer in the class */
  function liveSeats(seats, room, names) {
    var have = {}, ok = {}, out = {};
    (names || []).forEach(function (n) { have[n] = true; });
    seatList(room).forEach(function (s) { ok[s.key] = true; });
    Object.keys(seats || {}).forEach(function (k) { if (ok[k] && have[seats[k]]) out[k] = seats[k]; });
    return out;
  }
  /* a ready-made room: style rows | pairs | table4 | table6 | horseshoe, with enough seats for `count` students */
  function quickLayout(style, count) {
    count = Math.max(1, Math.min(LIMITS.students, parseInt(count, 10) || 24));
    var kind = { rows: 'single', pairs: 'pair', table4: 'table4', table6: 'table6', horseshoe: 'single' }[style] || 'single';
    var per = seatCount({ kind: kind }), want = Math.ceil(count / per), desks = [], note = '';
    if (style === 'horseshoe') {
      /* rings of single desks open to the front: left side, back, right side; a smaller ring inside if more seats are needed */
      var rings = [0, 14].map(function (inset) {
        var spots = [], left = 1 + inset, right = ROOM.w - ROOM.seatW - 1 - inset, back = ROOM.h - ROOM.seatH - 1 - inset * 0.9, top = 2;
        for (var y = top; y <= back - ROOM.seatH; y += ROOM.seatH + 1.5) spots.push([left, y]);
        for (var x = left + ROOM.seatW + 1.5; x <= right - ROOM.seatW - 1; x += ROOM.seatW + 1.5) spots.push([x, back]);
        for (var y2 = back - ROOM.seatH - 1.5; y2 >= top; y2 -= ROOM.seatH + 1.5) spots.push([right, y2]);
        return spots;
      });
      var outer = rings[0], pick;
      if (want <= outer.length) {
        /* fewer desks than the big U holds: spread them evenly around it, so it still looks like a U */
        pick = [];
        for (var i0 = 0; i0 < want; i0++) pick.push(outer[want === 1 ? 0 : Math.round(i0 * (outer.length - 1) / (want - 1))]);
      } else {
        pick = outer.concat(rings[1]).slice(0, want);
        if (want > pick.length) note = 'This layout fits ' + pick.length + ' desks. Add more desks by hand.';
      }
      pick.forEach(function (p, i) { desks.push(placeDesk({ id: 'd' + (i + 1) + uid('').slice(0, 4), kind: kind, x: p[0], y: p[1], turned: false })); });
      return { desks: desks, note: note };
    }
    var z = deskSize({ kind: kind }), gapX = kind === 'single' ? 2.5 : 4, gapY = kind === 'single' || kind === 'pair' ? 3 : 4;
    var maxCols = Math.max(1, Math.floor((ROOM.w + gapX) / (z.w + gapX))), maxRows = Math.max(1, Math.floor((ROOM.h - 1 + gapY) / (z.h + gapY)));
    if (want > maxCols * maxRows) { note = 'This layout fits ' + maxCols * maxRows * per + ' seats. Add more desks by hand.'; want = maxCols * maxRows; }
    var rows = Math.min(maxRows, Math.max(1, Math.ceil(want / maxCols))), cols = Math.min(maxCols, Math.ceil(want / rows));
    /* spread the desks over the room: wider aisles when there is space, but never farther apart than a few seats */
    var gx = cols > 1 ? Math.min(gapX * 3, (ROOM.w - 4 - cols * z.w) / (cols - 1)) : 0;
    var gy = rows > 1 ? Math.min(gapY * 3, (ROOM.h - 3 - rows * z.h) / (rows - 1)) : 0;
    var x0 = (ROOM.w - (cols * z.w + (cols - 1) * gx)) / 2, y0 = Math.max(1, (ROOM.h - (rows * z.h + (rows - 1) * gy)) / 3);
    for (var i = 0; i < want; i++) {
      var r = Math.floor(i / cols), c = i % cols;
      desks.push(placeDesk({ id: 'd' + (i + 1) + uid('').slice(0, 4), kind: kind, x: x0 + c * (z.w + gx), y: y0 + r * (z.h + gy), turned: false }));
    }
    return { desks: desks, note: note };
  }
  /* seat students.  opts: room, names, groups [{members}] (for mode 'groups'), apart [[a,b]], mode 'groups' | 'random', rng
     'groups': each group sits at desks next to each other (along a path from desk to nearest desk); students in no group come last.
     'random': anyone anywhere, but two students set to keep apart are not put at the same desk when it can be helped.
     returns { seats: {key: name}, warnings: [text], unseated: [names] } */
  function autoSeat(opts) {
    var rng = opts.rng || Math.random, room = opts.room || { desks: [] }, names = (opts.names || []).slice(), apart = opts.apart || [];
    var all = seatList(room), warnings = [], seats = {}, deskOf = {}, deskSeats = {};
    all.forEach(function (s) { (deskSeats[s.desk] = deskSeats[s.desk] || []).push(s); deskOf[s.key] = s.desk; });
    var deskIds = (room.desks || []).filter(function (d) { return deskSeats[d.id]; }).map(function (d) { return d.id; });
    var free = {}; all.forEach(function (s) { free[s.key] = true; });
    function freeAt(id) { return deskSeats[id].filter(function (s) { return free[s.key]; }); }
    function center(id) { var ss = deskSeats[id], x = 0, y = 0; ss.forEach(function (s) { x += s.x; y += s.y; }); return { x: x / ss.length, y: y / ss.length }; }
    var unseated = [];
    if (names.length > all.length) warnings.push('There are ' + all.length + ' seats for ' + names.length + ' students. Add ' + (names.length - all.length) + ' more ' + (names.length - all.length === 1 ? 'seat' : 'seats') + ' to seat everyone.');
    if (opts.mode === 'groups') {
      var have = {}; names.forEach(function (n) { have[n] = true; });
      var inG = {}, groups = (opts.groups || []).map(function (g) { return g.members.filter(function (m) { if (!have[m] || inG[m]) return false; inG[m] = true; return true; }); }).filter(function (m) { return m.length; });
      var loose = names.filter(function (n) { return !inG[n]; });
      /* which group sits at the front, and who sits where inside a group, is random: never the order of the groups or names
         on screen, so a seat can never hint at a level, even for groups made before the shuffle fix (Bug Guy P2) */
      shuffle(groups, rng); groups.forEach(function (g) { shuffle(g, rng); });
      if (loose.length) groups.push(shuffle(loose, rng));
      /* a path through the desks: start at the front left, then always step to the nearest desk not used yet.
         Seating the groups one after another along this path keeps every group on desks that are next to each other. */
      var path = [], left = deskIds.slice();
      left.sort(function (a, b) { var ca = center(a), cb = center(b); return Math.round(ca.y) - Math.round(cb.y) || ca.x - cb.x; });
      while (left.length) {
        var at = path.length ? center(path[path.length - 1]) : null, pick = 0;
        if (at) left.forEach(function (id, i) { var c = center(id), p0 = center(left[pick]); if (Math.hypot(c.x - at.x, c.y - at.y) < Math.hypot(p0.x - at.x, p0.y - at.y) - 0.01) pick = i; });
        path.push(left.splice(pick, 1)[0]);
      }
      var order2 = []; path.forEach(function (id) { deskSeats[id].forEach(function (s) { order2.push(s); }); });
      var students = groups.reduce(function (a, g) { return a + g.length; }, 0), slack = Math.max(0, order2.length - students), pos = 0;
      groups.forEach(function (g) {
        /* a desk another group already started: when this group will not fit in what is left of it and there are spare seats, start at a fresh desk */
        if (pos > 0 && pos < order2.length && order2[pos].desk === order2[pos - 1].desk) {
          var d = order2[pos].desk, r = 0; for (var q = pos; q < order2.length && order2[q].desk === d; q++) r++;
          if (r < g.length && r <= slack) { pos += r; slack -= r; }
        }
        var list = shuffle(g.slice(), rng);
        list.forEach(function (n) { if (pos < order2.length) { seats[order2[pos].key] = n; free[order2[pos].key] = false; pos++; } else unseated.push(n); });
      });
    } else {
      var best = null;
      for (var t = 0; t < 30; t++) {
        var keys = shuffle(all.map(function (s) { return s.key; }), rng), ppl = shuffle(names.slice(), rng), try1 = {};
        ppl.forEach(function (n, i) { if (i < keys.length) try1[keys[i]] = n; });
        var at = {}; Object.keys(try1).forEach(function (k2) { at[try1[k2]] = deskOf[k2]; });
        var bad = apart.filter(function (p) { return at[p[0]] && at[p[0]] === at[p[1]]; }).length;
        if (!best || bad < best.bad) best = { seats: try1, bad: bad };
        if (!bad) break;
      }
      seats = best ? best.seats : {};
      var seatedNow = {}; Object.keys(seats).forEach(function (k3) { seatedNow[seats[k3]] = true; });
      unseated = names.filter(function (n) { return !seatedNow[n]; });
      var at2 = {}; Object.keys(seats).forEach(function (k4) { at2[seats[k4]] = deskOf[k4]; });
      apart.forEach(function (p) { if (at2[p[0]] && at2[p[0]] === at2[p[1]]) warnings.push(p[0] + ' and ' + p[1] + ' are set to keep apart, but they are at the same desk. Try again, or move one of them.'); });
    }
    return { seats: seats, warnings: warnings, unseated: unseated };
  }
  /* the Present / class print copy of the map: desks, and in each seat a name and that student's group color. Nothing else. */
  function forProjectorMap(set, room, names) {
    var copy = forProjector(set), colorOf = {}, legend = [];
    (set && Array.isArray(set.groups) ? set.groups : []).forEach(function (g, i) {
      var c = COLORS.filter(function (x) { return x.id === g.color; })[0] || COLORS[i % COLORS.length];
      (g.members || []).forEach(function (m) { colorOf[m] = c.c; });
    });
    copy.groups.forEach(function (g) { legend.push({ name: g.name, color: g.color, colorName: g.colorName }); });
    var seats = liveSeats(set && set.seats, room, names);
    var desks = (room && room.desks || []).map(function (d) {
      var z = deskSize(d), list = [];
      for (var i = 0; i < z.cols * z.rows; i++) { var n = seats[d.id + ':' + i]; list.push(n ? { name: str(n, 30), color: colorOf[n] || '' } : null); }
      return { x: d.x, y: d.y, w: z.w, h: z.h, cols: z.cols, rows: z.rows, teacher: d.kind === 'teacher', seats: list };
    });
    return { title: copy.title, desks: desks, legend: legend };
  }

  /* ---------- stations rotation ---------- */
  /* the icons a station can have (the page draws them); a station's icon is always one of these ids */
  var STATION_ICONS = [
    { id: 'desk', name: 'Desk' }, { id: 'floor', name: 'Floor' }, { id: 'computer', name: 'Computers' }, { id: 'board', name: 'Whiteboard' },
    { id: 'books', name: 'Bookshelf' }, { id: 'reading', name: 'Reading corner' }, { id: 'art', name: 'Art' }, { id: 'listen', name: 'Listening' },
    { id: 'games', name: 'Games' }, { id: 'writing', name: 'Writing' }, { id: 'science', name: 'Science' }, { id: 'teacher', name: 'With the teacher' }
  ];
  var DEFAULT_MINUTES = 10;
  function iconOk(id) { return STATION_ICONS.some(function (x) { return x.id === id; }); }
  function iconName(id) { var x = STATION_ICONS.filter(function (i) { return i.id === id; })[0]; return x ? x.name : 'Station'; }
  function emptyStations() { return { list: [], start: [], round: 1, mins: DEFAULT_MINUTES, auto: false, chime: true }; }
  function cleanStations(st) {
    var out = emptyStations();
    if (!st || typeof st !== 'object' || Array.isArray(st)) return out;
    var ids = {};
    (Array.isArray(st.list) ? st.list : []).slice(0, LIMITS.stations).forEach(function (x, i) {
      if (!x || typeof x !== 'object') return;
      var id = idOk(x.id) && !ids[x.id] ? x.id : uid('t'); ids[id] = true;
      var ic = iconOk(x.icon) ? x.icon : STATION_ICONS[i % STATION_ICONS.length].id;
      out.list.push({ id: id, icon: ic, name: str(x.name, LIMITS.stationName) || iconName(ic) });
    });
    var seen = {};
    out.start = out.list.map(function (x, i) { var g = Array.isArray(st.start) ? st.start[i] : ''; if (!idOk(g) || seen[g]) return ''; seen[g] = true; return g; });
    var r = parseInt(st.round, 10); out.round = r >= 1 && r <= 999 ? r : 1;
    var m = parseInt(st.mins, 10); out.mins = m >= LIMITS.minMinutes && m <= LIMITS.maxMinutes ? m : DEFAULT_MINUTES;
    out.auto = st.auto === true; out.chime = st.chime !== false;
    return out;
  }
  /* one station per group (up to LIMITS.stations). Groups keep the station they start at when they are still there; every other
     group gets a free station AT RANDOM. Nothing here ever looks at a level, and the stations' order is only the teacher's.
     Returns a NEW object; changed is true when anything had to change. */
  function syncStations(st, groupIds, rng) {
    rng = rng || Math.random; st = cleanStations(st);
    var ids = (groupIds || []).filter(function (g, i, a) { return idOk(g) && a.indexOf(g) === i; });
    var n = Math.min(ids.length, LIMITS.stations), before = JSON.stringify(st);
    if (ids.length > LIMITS.stations || !n) return { stations: st, changed: false, fits: !n || ids.length <= LIMITS.stations };
    var used = {}; st.list.forEach(function (x) { used[x.icon] = true; });
    while (st.list.length < n) {
      var ic = STATION_ICONS.filter(function (x) { return !used[x.id]; })[0] || STATION_ICONS[st.list.length % STATION_ICONS.length];
      used[ic.id] = true; st.list.push({ id: uid('t'), icon: ic.id, name: ic.name }); st.start.push('');
    }
    st.list = st.list.slice(0, n); st.start = st.start.slice(0, n);
    var have = {}; ids.forEach(function (g) { have[g] = true; });
    st.start = st.start.map(function (g) { return have[g] ? g : ''; });
    var placed = {}; st.start.forEach(function (g) { if (g) placed[g] = true; });
    var missing = shuffle(ids.filter(function (g) { return !placed[g]; }), rng);
    var free = shuffle(st.start.map(function (g, i) { return g ? -1 : i; }).filter(function (i) { return i >= 0; }), rng);
    free.forEach(function (i, k) { st.start[i] = missing[k] || ''; });
    return { stations: st, changed: JSON.stringify(st) !== before, fits: true };
  }
  /* a fresh random start: every group gets a random station (the teacher's "Shuffle who starts where") */
  function shuffleStarts(st, rng) { st = cleanStations(st); st.start = shuffle(st.start.slice(), rng || Math.random); st.round = 1; return st; }
  /* the group at station i in a round: after each round every group moves to the NEXT station (the last one back to the first) */
  function groupAt(st, round, i) {
    var n = st.list.length; if (!n) return '';
    var k = ((i - ((round || 1) - 1)) % n + n) % n;
    return st.start[k] || '';
  }
  /* the names-and-colors copy of the stations for Present and the class print: station name and icon, and the group there now
     (its name, color and names A to Z). No ids, no levels, no rules. */
  function forStations(set, st) {
    st = cleanStations(st);
    var byId = {};
    (set && Array.isArray(set.groups) ? set.groups : []).forEach(function (g, i) { if (g && g.id) byId[g.id] = { g: g, i: i }; });
    var stations = st.list.map(function (x, i) {
      var hit = byId[groupAt(st, st.round, i)], one = hit ? forProjector({ groups: [hit.g] }).groups[0] : null;
      return { name: x.name, icon: x.icon, iconName: iconName(x.icon), group: one ? { name: one.name, color: one.color, colorName: one.colorName, members: one.members } : null };
    });
    return { title: str(set && set.name, LIMITS.setName), round: st.round, mins: st.mins, stations: stations };
  }
  /* the round timer: { running, endAt (ms), rem (ms) }; time left now, never below 0 */
  function timerLeft(t, now) {
    if (!t) return 0;
    var left = t.running ? t.endAt - now : t.rem;
    return Math.max(0, Math.min(LIMITS.maxMinutes * 60000, typeof left === 'number' && isFinite(left) ? left : 0));
  }
  function clock(ms) { var s = Math.ceil(Math.max(0, ms) / 1000), m = Math.floor(s / 60); s = s % 60; return m + ':' + (s < 10 ? '0' : '') + s; }

  /* ---------- the projector / class copy: names and colors ONLY ---------- */
  /* names in a class copy are always A to Z, so their order never says anything about levels, even for groups saved before
     the shuffle fix (Bug Guy P2) */
  function byName(a, b) { var x = a.toLowerCase(), y = b.toLowerCase(); return x < y ? -1 : x > y ? 1 : a < b ? -1 : a > b ? 1 : 0; }
  function forProjector(set) {
    var groups = (set && Array.isArray(set.groups) ? set.groups : []).map(function (g, i) {
      var c = COLORS.filter(function (x) { return x.id === g.color; })[0] || COLORS[i % COLORS.length];
      return { name: str(g.name, LIMITS.groupName) || ('Group ' + (i + 1)), color: c.c, colorName: c.name,
        members: (Array.isArray(g.members) ? g.members : []).map(function (m) { return str(m, 30); }).filter(Boolean).sort(byName) };
    }).filter(function (g) { return g.members.length; });
    return { title: str(set && set.name, LIMITS.setName), groups: groups };
  }

  return {
    KEY: KEY, LIMITS: LIMITS, COLORS: COLORS, BASES: BASES, MODES: MODES, DEFAULT_LEVELS: DEFAULT_LEVELS,
    shortName: shortName, roster: roster, normalize: normalize, emptyState: emptyState, cleanSet: cleanSet,
    groupCount: groupCount, sizes: sizes, pairsFrom: pairsFrom, brokenRules: brokenRules, ruleText: ruleText,
    makeGroups: makeGroups, forProjector: forProjector, uid: uid,
    ROOM: ROOM, DESK_KINDS: DESK_KINDS, deskSize: deskSize, seatCount: seatCount, placeDesk: placeDesk, cleanRoom: cleanRoom, cleanSeats: cleanSeats,
    seatList: seatList, liveSeats: liveSeats, quickLayout: quickLayout, autoSeat: autoSeat, forProjectorMap: forProjectorMap,
    STATION_ICONS: STATION_ICONS, DEFAULT_MINUTES: DEFAULT_MINUTES, cleanStations: cleanStations, syncStations: syncStations, shuffleStarts: shuffleStarts,
    groupAt: groupAt, forStations: forStations, timerLeft: timerLeft, clock: clock
  };
});
