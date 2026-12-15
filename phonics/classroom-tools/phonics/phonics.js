/* Claude Code (Sparky), 2026-12-15: new file. Phonics v1: Sound Wall and Blending slides.
   One sound list (sounds.json) feeds both modes; the word bank (words.json) names its tiles by sound id.
   Audio: loaded only when this page opens (never on other pages), played on a tap (iPad rules), one sound at a time, with a volume control.
   Web Audio is used because iPad Safari ignores the volume of a plain audio element. A file that is missing (404, or the offline
   fallback page) is simply skipped: the tile still lights up, and the teacher view (not Present) shows a small "no recording yet" marker.
   Adding a recording later is only a matter of saving the file under the path in sounds.json; nothing in this code changes.
   Nothing is saved: no browser storage, no account sync. Console switch tool-phonics (starts Off) is handled by the accounts scripts by path. */
(function () {
  'use strict';
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var say = function (m) { var a = $('#announce'); if (a) { a.textContent = ''; a.textContent = m; } };
  var ROOT = new URL('../../', location.href);   // the site root, so the paths in sounds.json (from the root) work on any copy of the site
  var url = function (p) { return new URL(p, ROOT).href; };
  var reduced = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;

  var main = $('#main'), wall = $('#wall'), row = $('#row'), dot = $('#dot');
  var S = { mode: 'wall', size: 'm', soundOnly: false, hidden: {}, level: 0, idx: 0, present: false, sel: null };
  var M = null, W = null, byId = {};   // the sound list, the word bank, sound id -> entry

  /* ---------------- audio ---------------- */
  var A = { ctx: null, gain: null, vol: 0.8, raw: {}, buf: {}, st: {}, live: [], timers: [], queue: [], busy: 0 };
  function has(u) { return A.st[u] === 'ok'; }
  function missing(u) { return A.st[u] === 'missing'; }
  function probe(u) {
    A.st[u] = 'loading';
    return fetch(u).then(function (r) {
      var ct = (r.headers.get('content-type') || '').toLowerCase();
      if (!r.ok || /text\/html|json|text\/plain/.test(ct)) throw new Error('none');   // 404, or the offline fallback page
      return r.arrayBuffer();
    }).then(function (ab) {
      if (!ab || ab.byteLength < 32) throw new Error('empty');
      A.raw[u] = ab; A.st[u] = 'ok';
      if (A.ctx) decode(u);
    }).catch(function () { A.st[u] = 'missing'; }).then(marksSoon);
  }
  function pump() {
    while (A.busy < 6 && A.queue.length) {
      var u = A.queue.shift(); A.busy++;
      probe(u).then(function () { A.busy--; pump(); });
    }
  }
  function load(list) { list.forEach(function (u) { if (!A.st[u]) { A.st[u] = 'queued'; A.queue.push(u); } }); pump(); }
  function decode(u) {
    if (A.buf[u] || !A.raw[u] || !A.ctx) return Promise.resolve(A.buf[u]);
    var data = A.raw[u].slice(0);
    return new Promise(function (ok) {
      var done = function (b) { if (b) A.buf[u] = b; else { A.st[u] = 'missing'; marksSoon(); } delete A.raw[u]; ok(b); };
      try { var p = A.ctx.decodeAudioData(data, done, function () { done(null); }); if (p && p.catch) p.catch(function () {}); }
      catch (e) { done(null); }
    });
  }
  /* called from a tap: makes (or wakes) the audio context inside the user's gesture */
  function wake() {
    if (!A.ctx) {
      var AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      try { A.ctx = new AC(); A.gain = A.ctx.createGain(); A.gain.gain.value = A.vol; A.gain.connect(A.ctx.destination); } catch (e) { A.ctx = null; return; }
      Object.keys(A.raw).forEach(decode);
    }
    if (A.ctx.state === 'suspended' && A.ctx.resume) { try { A.ctx.resume(); } catch (e) {} }
  }
  function stop() {
    A.live.forEach(function (s) { try { s.stop(); } catch (e) {} }); A.live = [];
    A.timers.forEach(clearTimeout); A.timers = [];
  }
  function startAt(b, when) {
    var s = A.ctx.createBufferSource(); s.buffer = b; s.connect(A.gain); s.start(when);
    A.live.push(s); s.onended = function () { A.live = A.live.filter(function (x) { return x !== s; }); };
  }
  /* plays one file (stopping whatever was playing); resolves with its length in seconds, 0 when there is nothing to play */
  function play(u) {
    stop(); if (!has(u) || !A.ctx) return Promise.resolve(0);
    return decode(u).then(function (b) { if (!b) return 0; stop(); startAt(b, A.ctx.currentTime + 0.01); return b.duration; });
  }
  /* plays several files one after the other with a small step; resolves with the start time of each (seconds from now) */
  function playRow(list, minStep) {
    stop();
    return Promise.all(list.map(function (u) { return has(u) && A.ctx ? decode(u) : Promise.resolve(null); })).then(function (bufs) {
      stop(); var t = 0, at = [];
      var t0 = A.ctx ? A.ctx.currentTime + 0.02 : 0;
      bufs.forEach(function (b) { at.push(t); if (b && A.ctx) startAt(b, t0 + t); t += Math.max(minStep, b ? b.duration * 0.85 : 0); });
      return at;
    });
  }
  function later(fn, ms) { A.timers.push(setTimeout(fn, ms)); }
  /* Options (phones only show the button): closed at load on phones so the wall comes first */
  (function () {
    var bar = $('#phBar'), ob = $('#optBtn');
    function set(open) { bar.classList.toggle('shut', !open); ob.setAttribute('aria-expanded', open ? 'true' : 'false'); fitSoon(); }
    ob.addEventListener('click', function () { set(bar.classList.contains('shut')); });
    if (matchMedia('(max-width: 640px)').matches) set(false);
  })();
  $('#vol').addEventListener('input', function (e) { A.vol = Math.max(0, Math.min(1, e.target.value / 100)); if (A.gain) A.gain.gain.value = A.vol; });

  /* ---------------- "no recording yet" markers (teacher view only; Present hides them) ---------------- */
  var markT = 0;
  function marksSoon() { clearTimeout(markT); markT = setTimeout(marks, 120); }
  function marker() { var m = document.createElement('span'); m.className = 'ph-norec'; m.title = 'No recording yet'; m.setAttribute('aria-hidden', 'true'); return m; }
  function setMark(el, on) {
    var m = el.querySelector(':scope > .ph-norec');
    if (on && !m) el.appendChild(marker()); else if (!on && m) m.remove();
    el.classList.toggle('ph-norec-on', !!on);
  }
  function marks() {
    if (!M) return;
    var got = 0;
    M.sounds.forEach(function (s) {
      if (has(url(s.audio))) got++;
      var t = wall.querySelector('[data-id="' + s.id + '"]'); if (!t) return;
      setMark(t, missing(url(s.audio))); t.setAttribute('aria-label', tileName(s));
    });
    if (S.sel) setMark($('#kwSay'), missing(url(S.sel.keywordAudio)));
    [].forEach.call(row.querySelectorAll('.ph-btile[data-id]'), function (t) { var s = byId[t.dataset.id]; if (s) setMark(t, missing(url(s.audio))); });
    var pending = M.sounds.some(function (s) { var x = A.st[url(s.audio)]; return x === 'queued' || x === 'loading'; });
    var sum = $('#recSum'); sum.textContent = '';
    if (!pending && got < M.sounds.length) { sum.appendChild(marker()); sum.appendChild(document.createTextNode(got + ' of ' + M.sounds.length + ' sounds recorded')); }
  }
  function spoken(l) { return l.replace(/_e/g, ' with silent e').replace(/ /g, ', ').replace(/, with, silent, e/g, ' with silent e'); }
  function tileName(s) {
    var n = S.soundOnly ? 'A sound' : spoken(s.letters) + (s.hint ? ' (' + s.hint + ')' : '') + ', as in ' + s.keyword;
    return n + (missing(url(s.audio)) && !S.present ? ', no recording yet' : '');
  }

  /* ---------------- Sound Wall ---------------- */
  function buildWall() {
    wall.textContent = ''; var gb = $('#groupBtns'); gb.textContent = '';
    M.groups.forEach(function (g) {
      var b = document.createElement('button'); b.type = 'button'; b.className = 'tbtn ph-chip'; b.dataset.group = g.id; b.textContent = g.name; b.setAttribute('aria-pressed', 'true');
      b.addEventListener('click', function () { S.hidden[g.id] = !S.hidden[g.id]; b.setAttribute('aria-pressed', S.hidden[g.id] ? 'false' : 'true'); sec.hidden = !!S.hidden[g.id]; fitSoon(); });
      gb.appendChild(b);
      var sec = document.createElement('section'); sec.className = 'ph-group'; sec.dataset.group = g.id; sec.setAttribute('aria-labelledby', 'g-' + g.id);
      var h = document.createElement('h2'); h.className = 'ph-gname'; h.id = 'g-' + g.id; h.textContent = g.name; sec.appendChild(h);
      var tiles = document.createElement('div'); tiles.className = 'ph-tiles';
      M.sounds.filter(function (s) { return s.group === g.id; }).forEach(function (s) {
        var t = document.createElement('button'); t.type = 'button'; t.className = 'ph-tile'; t.dataset.id = s.id;
        var l = document.createElement('span'); l.className = 'ph-l'; l.textContent = s.letters.replace(/ /g, ' · '); t.appendChild(l);
        if (s.hint) { var hh = document.createElement('span'); hh.className = 'ph-hint'; hh.textContent = s.hint; t.appendChild(hh); }
        var e = document.createElement('span'); e.className = 'ph-ear'; e.setAttribute('aria-hidden', 'true'); t.appendChild(e);
        t.setAttribute('aria-label', tileName(s));
        t.addEventListener('click', function () { tapSound(s, t); });
        tiles.appendChild(t);
      });
      sec.appendChild(tiles); wall.appendChild(sec);
    });
  }
  function boldIn(word, letters) {   // the keyword with the letters for this sound in bold (first match)
    var alts = letters.split(' ').map(function (x) { return x.split('_')[0]; }).filter(Boolean);
    for (var i = 0; i < alts.length; i++) { var k = word.indexOf(alts[i]); if (k >= 0) return [word.slice(0, k), word.slice(k, k + alts[i].length), word.slice(k + alts[i].length)]; }
    return [word, '', ''];
  }
  function showKeyword(s) {
    var lw = $('#kwLetters'), kw = $('#kwWord'), btn = $('#kwSay');
    lw.textContent = ''; kw.textContent = '';
    if (!s) { kw.textContent = 'Tap a sound to hear it.'; btn.hidden = true; return; }
    if (S.soundOnly) { kw.textContent = 'Listen. Which letters make this sound?'; btn.hidden = true; return; }
    lw.textContent = s.letters.replace(/ /g, ' · ');
    var p = boldIn(s.keyword, s.letters), b = document.createElement('b'); b.textContent = p[1];
    kw.appendChild(document.createTextNode('as in ' + p[0])); if (p[1]) kw.appendChild(b); kw.appendChild(document.createTextNode(p[2]));
    btn.hidden = false; setMark(btn, missing(url(s.keywordAudio)));
  }
  function tapSound(s, t) {
    wake(); play(url(s.audio));
    [].forEach.call(wall.querySelectorAll('.ph-tile.on'), function (x) { x.classList.remove('on'); });
    t.classList.add('on'); S.sel = s; showKeyword(s);
    say(S.soundOnly ? 'Listen.' : spoken(s.letters) + ', as in ' + s.keyword + (has(url(s.audio)) ? '' : '. No recording yet.'));
  }
  $('#kwSay').addEventListener('click', function () { if (!S.sel) return; wake(); play(url(S.sel.keywordAudio)); say(S.sel.keyword); });
  [].forEach.call(document.querySelectorAll('[data-size]'), function (b) {
    b.addEventListener('click', function () { S.size = b.dataset.size; [].forEach.call(document.querySelectorAll('[data-size]'), function (x) { x.setAttribute('aria-pressed', x === b ? 'true' : 'false'); }); fitSoon(); });
  });
  $('#soundOnly').addEventListener('click', function (e) {
    S.soundOnly = !S.soundOnly; e.currentTarget.setAttribute('aria-pressed', S.soundOnly ? 'true' : 'false');
    wall.classList.toggle('ph-soundonly', S.soundOnly); showKeyword(S.sel); marks(); fitSoon();
  });

  /* fit: the largest tile size (up to the chosen one) that shows every visible group without scrolling */
  var MAX = { s: 64, m: 92, l: 124 }, MAXP = { s: 110, m: 150, l: 210 };
  var fitT = 0;
  function fitSoon() { cancelAnimationFrame(fitT); fitT = requestAnimationFrame(fit); }
  function fits() { return wall.scrollHeight <= wall.clientHeight + 1 && wall.scrollWidth <= wall.clientWidth + 1; }
  function fit() {
    if (S.mode === 'wall' && M) {
      var hi = (S.present ? MAXP : MAX)[S.size], lo = 44;
      var phone = matchMedia('(max-aspect-ratio: 1/1)').matches && !S.present;
      if (phone) hi = Math.round(hi * 0.7);   /* phones and tall screens scroll the page, so smaller tiles show more at once */
      wall.style.setProperty('--t', hi + 'px');
      if (!phone && !fits()) {
        var best = lo;
        while (hi - lo > 2) { var mid = (hi + lo) >> 1; wall.style.setProperty('--t', mid + 'px'); if (fits()) { best = mid; lo = mid; } else hi = mid; }
        wall.style.setProperty('--t', best + 'px');
      }
    }
    if (S.mode === 'blend') fitRow();
  }

  /* ---------------- Blending slides ---------------- */
  function parse(tok) { var i = tok.indexOf(':'); return i < 0 ? { l: tok, id: tok } : { l: tok.slice(0, i), id: tok.slice(i + 1) || null }; }
  function buildLevels() {
    var lb = $('#levelBtns'); lb.textContent = '';
    W.levels.forEach(function (lv, i) {
      var b = document.createElement('button'); b.type = 'button'; b.className = 'tbtn ph-chip'; b.dataset.level = lv.id; b.textContent = lv.name; b.title = lv.hint;
      b.setAttribute('aria-pressed', i === S.level ? 'true' : 'false');
      b.addEventListener('click', function () { S.level = i; S.idx = 0; [].forEach.call(lb.children, function (x) { x.setAttribute('aria-pressed', x === b ? 'true' : 'false'); }); showWord(); });
      lb.appendChild(b);
    });
  }
  function cur() { return W.levels[S.level].words[S.idx]; }
  function wordUrl(w) { return url('classroom-tools/phonics/audio/word-' + w.word + '.mp3'); }
  function showWord(announce) {
    stop(); var lv = W.levels[S.level], w = cur();
    row.textContent = ''; row.classList.remove('blended'); dot.classList.remove('show'); dot.style.left = '0';
    w.tiles.forEach(function (tok) {
      var p = parse(tok), s = p.id && byId[p.id];
      var t = document.createElement('button'); t.type = 'button'; t.className = 'ph-btile'; t.textContent = p.l;
      if (!p.id) { t.classList.add('silent'); t.setAttribute('aria-label', p.l + ', silent'); }
      else {
        t.dataset.id = p.id;
        if (/^(short|long)-/.test(p.id)) t.classList.add('v'); else if (s && (s.group === 'vowel-team' || s.group === 'r-controlled')) t.classList.add('team');
        t.setAttribute('aria-label', p.l);
        if (missing(url(s.audio))) t.appendChild(marker());
      }
      t.addEventListener('click', function () { tapTile(t, s, p); });
      row.appendChild(t);
    });
    $('#wordCount').textContent = 'Word ' + (S.idx + 1) + ' of ' + lv.words.length + ' · ' + lv.name;
    $('#backBtn').disabled = S.idx === 0; $('#nextBtn').disabled = S.idx === lv.words.length - 1;
    load([wordUrl(w)]);
    fitRow();
    if (announce) say('Word ' + (S.idx + 1) + ' of ' + lv.words.length + '. ' + w.tiles.map(function (x) { return parse(x).l; }).join(', '));
  }
  function fitRow() {
    var n = row.children.length; if (!n) return;
    var view = $('#blendView'), avail = Math.max(200, view.clientWidth - 24);
    var maxB = S.present ? Math.min(innerHeight * 0.3, 240) : Math.max(64, Math.min(view.clientHeight * 0.3, 150));
    var b = Math.max(40, Math.min(maxB, avail / (n * 1.15 + (n - 1) * 0.28 + 0.2)));
    $('.ph-slide').style.setProperty('--b', Math.floor(b) + 'px');
  }
  function moveDot(t) {
    var r = t.getBoundingClientRect(), tr = $('.ph-track').getBoundingClientRect();
    dot.style.left = Math.max(0, Math.min(tr.width, r.left + r.width / 2 - tr.left)) + 'px'; dot.classList.add('show');
  }
  function light(t) { [].forEach.call(row.querySelectorAll('.ph-btile.on'), function (x) { x.classList.remove('on'); }); if (t) t.classList.add('on'); }
  function tapTile(t, s, p) {
    wake();
    if (row.classList.contains('blended')) { row.classList.remove('blended'); }
    if (!s) { stop(); light(t); say('The ' + p.l + ' is silent.'); return; }
    play(url(s.audio)); t.classList.add('said'); light(t); moveDot(t);
    say(p.l + (has(url(s.audio)) ? '' : '. No recording yet.'));
  }
  function blend() {
    wake(); var w = cur(), tiles = [].slice.call(row.children);
    [].forEach.call(row.querySelectorAll('.said'), function (x) { x.classList.remove('said'); });
    row.classList.add('blended'); light(null);
    var wu = wordUrl(w);
    say('Blend: ' + w.word);
    if (has(wu)) {   // the whole-word recording
      tiles.forEach(function (t) { t.classList.add('on'); });
      dot.classList.add('show'); dot.style.left = '0';
      later(function () { dot.style.left = '100%'; }, 30);
      play(wu).then(function (d) { later(function () { light(null); }, Math.max(600, d * 1000)); });
      return;
    }
    /* no word recording: the tile sounds quickly in a row, each tile lighting as it plays */
    var said = tiles.filter(function (t) { return t.dataset.id; });
    playRow(said.map(function (t) { return url(byId[t.dataset.id].audio); }), 0.32).then(function (at) {
      said.forEach(function (t, i) { later(function () { light(t); moveDot(t); }, (reduced ? 0 : 450) + at[i] * 1000); });
      var end = (reduced ? 0 : 450) + (at.length ? at[at.length - 1] * 1000 : 0) + 700;
      later(function () { tiles.forEach(function (t) { t.classList.add('on'); }); }, end);
    });
  }
  $('#blendBtn').addEventListener('click', blend);
  function step(d) { var n = W.levels[S.level].words.length, i = S.idx + d; if (i < 0 || i >= n) return; S.idx = i; showWord(true); }
  $('#nextBtn').addEventListener('click', function () { step(1); });
  $('#backBtn').addEventListener('click', function () { step(-1); });

  /* ---------------- modes ---------------- */
  function setMode(m) {
    S.mode = m; main.dataset.mode = m; stop();
    $('#modeWall').setAttribute('aria-pressed', m === 'wall' ? 'true' : 'false'); $('#modeBlend').setAttribute('aria-pressed', m === 'blend' ? 'true' : 'false');
    $('#wallView').hidden = m !== 'wall'; $('#blendView').hidden = m !== 'blend';
    if (m === 'blend' && W && !row.children.length) showWord();
    fitSoon();
  }
  $('#modeWall').addEventListener('click', function () { setMode('wall'); });
  $('#modeBlend').addEventListener('click', function () { setMode('blend'); });

  /* ---------------- Present ---------------- */
  var pres = { opener: null, fs: false };
  function setPresent(on) {
    if (S.present === on) return; S.present = on;
    document.body.classList.toggle('present', on); document.body.classList.toggle('ph-present', on);
    $('#phExit').hidden = !on; $('#presentBtn').setAttribute('aria-pressed', on ? 'true' : 'false');
    if (on) {
      pres.opener = document.activeElement;
      try { var r = document.documentElement.requestFullscreen && document.documentElement.requestFullscreen(); if (r && r.then) r.then(function () { pres.fs = true; }, function () {}); } catch (e) {}
    } else {
      if (pres.fs && document.fullscreenElement && document.exitFullscreen) { try { document.exitFullscreen().catch(function () {}); } catch (e) {} }
      pres.fs = false;
    }
    marks(); fitSoon();
    if (on) $('#phExit').focus({ preventScroll: true }); else if (pres.opener && document.contains(pres.opener)) pres.opener.focus({ preventScroll: true });
    say(on ? 'Present. Press Escape or Exit Present to leave.' : 'Left Present.');
  }
  $('#presentBtn').addEventListener('click', function () { setPresent(!S.present); });
  $('#phExit').addEventListener('click', function () { setPresent(false); });
  document.addEventListener('fullscreenchange', function () { if (!document.fullscreenElement && pres.fs && S.present) { pres.fs = false; setPresent(false); } });
  document.addEventListener('keydown', function (e) {
    if (S.present && (e.key === 'Escape' || e.key === 'Esc')) { e.preventDefault(); setPresent(false); return; }
    if (S.mode !== 'blend' || !W || e.altKey || e.ctrlKey || e.metaKey) return;
    var tg = e.target; if (tg && (tg.tagName === 'INPUT' || tg.tagName === 'TEXTAREA' || tg.isContentEditable)) return;
    if (e.key === 'ArrowRight') { e.preventDefault(); step(1); } else if (e.key === 'ArrowLeft') { e.preventDefault(); step(-1); }
  });
  if (window.ResizeObserver) new ResizeObserver(fitSoon).observe($('#phStage')); else addEventListener('resize', fitSoon);

  /* ---------------- start ---------------- */
  function fail() {
    var m = '<p class="ph-msg">The sound list could not load. Check the connection, then reload the page.</p>';
    wall.innerHTML = m; row.innerHTML = m;
  }
  var ready = Promise.all([
    fetch('sounds.json?v=1').then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); }),
    fetch('words.json?v=1').then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); })
  ]).then(function (d) {
    M = d[0]; W = d[1];
    M.sounds.forEach(function (s) { byId[s.id] = s; });
    buildWall(); buildLevels(); fitSoon();
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(fitSoon);
    /* the sound files first (both modes use them), then the keywords; word recordings load a word at a time */
    load(M.sounds.map(function (s) { return url(s.audio); }));
    load(M.sounds.map(function (s) { return url(s.keywordAudio); }));
    if (S.mode === 'blend') showWord();
  }).catch(fail);

  window.MAPhonics = {
    ready: ready, get sounds() { return M; }, get words() { return W; }, get state() { return S; },
    audioState: function (p) { return A.st[url(p)] || 'none'; }, setMode: setMode, present: setPresent, blend: blend, step: step,
    get playing() { return A.live.length; }
  };
})();
