/* Presenter screen: runs the two-hour flow on the projector and shows the room's live data. */
(function () {
  'use strict';
  const X = window.KARAR, C = X.C, K = X.K, I = X.I, el = X.el, ui = X.ui, G = X.game, sfx = X.sfx;
  const L = C.L;
  I.init();

  const STAGES = C.STAGES;
  const PHASES = {
    cover: ['show'], join: ['show'], lecture: ['show'], break: ['show'], end: ['show'], results: ['show'],
    map: ['open', 'reveal'], alloc: ['card', 'open', 'reveal'], gov: ['open', 'run'],
    seeds: ['show', 'v0', 'v1', 'v2', 'v3', 'v4', 'sum'], how: C.LECTURES.l_how.steps.map(function (s) { return s.id; }),
    demo: ['brief', 'gen', 'reveal'], sug: ['intro']
  };
  C.SUG.forEach(function (_, i) { PHASES.sug.push('q' + i, 'a' + i); });
  PHASES.sug.push('sum');
  const NAMES = {
    join: L('Katılım', 'Joining'), seeds: L('Aynı istem, farklı çıktı', 'Same prompt, different outputs'),
    break: L('Ara', 'Break'), results: L('Sonuçlar', 'Results'), end: L('Teşekkürler', 'Thank you'),
    alloc: C.UI.blameTitle, sug: C.UI.sugTitle, gov: C.UI.govTitle, demo: C.UI.demoTitle
  };
  const PHASE_NAMES = {
    brief: L('Görev', 'Task'), gen: L('Yazman metni yazmakta', 'Yazman writes'), reveal: L('Açıklama', 'Reveal')
  };
  const LETTERS = ['A', 'B', 'C', 'D'];

  const S = {
    room: null, key: null, live: null, online: false, idx: 0, phase: {}, agg: {}, reveal: {},
    roster: { n: 0, a: 0, i: 0, online: 0 }, cases: {}, manual: {}, joined: [], summary: null,
    stageStart: Date.now(), demo: { seed: 1, temp: 0.6 }, how: { seed: 1, temp: 1.0 }, seedsTemp: {}, timers: {}, pawns: [], shown: {},
    ended: null, closing: null
  };
  let view = null;
  const $ = {};

  function cur() { return STAGES[S.idx]; }
  function stageName(st) {
    if (st.type === 'cover') return I.t(C.APP.title);
    if (st.type === 'lecture' || st.type === 'how') return I.t(C.LECTURES[st.id].title);
    if (st.type === 'map') return st.ref ? I.ui('mapAgain') : I.ui('mapTitle');
    return I.t(NAMES[st.type] || L(st.id, st.id));
  }

  /* ------------------------------------------------------------------ */
  /* chrome                                                              */
  /* ------------------------------------------------------------------ */
  function chrome() {
    const app = document.getElementById('app');
    X.clear(app);
    $.brandName = el('span', { class: 'brand-name' });
    $.sec = el('span', { class: 'where-sec' });
    $.title = el('span', { class: 'where-title' });
    $.dot = el('span', { class: 'live-dot' });
    $.liveTxt = el('span', { class: 'live-txt' });
    $.count = el('span', { class: 'st-count' });
    $.split = el('span', { class: 'st-split' });
    $.roomTxt = el('span', { class: 'st-room' });
    $.clock = el('span', { class: 'st-clock' });
    $.snd = el('span', { class: 'st-snd' });
    $.endBtn = el('button', { type: 'button', class: 'bar-end', onclick: endSession });
    const head = el('header', { class: 'bar' }, [
      el('div', { class: 'brand' }, [ui.logo('logo'), $.brandName]),
      el('div', { class: 'where' }, [$.sec, $.title]),
      el('div', { class: 'status' }, [
        el('span', { class: 'st-live' }, [$.dot, $.liveTxt]),
        el('span', { class: 'st-people' }, [$.count, $.split]),
        $.roomTxt, $.snd, $.clock, $.endBtn
      ])
    ]);
    $.main = el('main', { class: 'stage-host' });
    $.ring = G.Ring('stage-ring hidden');
    $.prog = el('footer', { class: 'prog' });
    $.dock = el('nav', { class: 'dock' }, [
      el('button', { type: 'button', title: '←', onclick: prev, text: '◀' }),
      el('button', { type: 'button', title: '→', onclick: next, text: '▶' }),
      el('button', { type: 'button', onclick: function () { I.set(I.lang === 'tr' ? 'en' : 'tr'); }, text: 'TR / EN' }),
      el('button', { type: 'button', onclick: showQR, text: 'QR' }),
      el('button', { type: 'button', onclick: toggleSound, text: '♪' }),
      el('button', { type: 'button', onclick: showHelp, text: '?' }),
      el('button', { type: 'button', onclick: fullscreen, text: '⛶' })
    ]);
    $.overlay = el('div', { class: 'overlay hidden', onclick: function (e) { if (e.target === $.overlay) hideOverlay(); } });
    app.append(head, $.main, $.prog, $.dock, $.ring.el);
    document.body.appendChild($.overlay);
    let t = null;
    document.addEventListener('mousemove', function () {
      $.dock.classList.add('show');
      clearTimeout(t);
      t = setTimeout(function () { $.dock.classList.remove('show'); }, 2500);
    });
  }

  function renderChrome() {
    const st = cur();
    $.brandName.textContent = I.t(C.APP.name);
    $.sec.textContent = I.t(C.SECTIONS[st.sec]);
    let title = stageName(st);
    if (st.type === 'demo') title += ': ' + I.t(PHASE_NAMES[S.phase[st.id]] || L('', ''));
    $.title.textContent = title;
    renderStatus();
    renderProgress();
  }

  function renderStatus() {
    $.endBtn.textContent = I.ui('endSession');
    $.endBtn.hidden = !!S.ended;
    if (S.ended) {
      const t = new Date();
      $.dot.className = 'live-dot off';
      $.liveTxt.textContent = I.ui('sessionEnded');
      $.count.textContent = $.split.textContent = $.roomTxt.textContent = $.snd.textContent = '';
      $.clock.textContent = String(t.getHours()).padStart(2, '0') + ':' + String(t.getMinutes()).padStart(2, '0');
      return;
    }
    $.dot.className = 'live-dot ' + (S.online ? 'on' : (S.room ? 'wait' : 'off'));
    $.liveTxt.textContent = S.online ? I.ui('online') : (S.room ? I.ui('reconnecting').split(';')[0] : I.ui('offline'));
    $.count.textContent = S.room ? X.fmt(S.roster.n) + ' ' + I.ui('participants') : '';
    $.split.textContent = S.room && S.roster.n ? I.t(C.GROUPS.a.short) + ' ' + S.roster.a + '  ' + I.t(C.GROUPS.i.short) + ' ' + S.roster.i : '';
    $.roomTxt.textContent = S.room ? I.ui('room') + ' ' + S.room : '';
    $.snd.textContent = [sfx.muted() ? I.ui('soundOff') : '', X.hideNames ? I.ui('namesHidden') : ''].filter(Boolean).join('   ');
    const d = new Date();
    const mins = Math.floor((Date.now() - S.stageStart) / 60000);
    $.clock.textContent = String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0') + '   ' + mins + '/' + cur().min + (I.lang === 'en' ? ' min' : ' dk');
  }

  function renderProgress() {
    X.clear($.prog);
    const secs = [];
    STAGES.forEach(function (st, i) {
      let s = secs[secs.length - 1];
      if (!s || s.sec !== st.sec) { s = { sec: st.sec, items: [], min: 0 }; secs.push(s); }
      s.items.push(i);
      s.min += st.min;
    });
    secs.forEach(function (s) {
      const seg = el('div', { class: 'prog-sec' + (s.items.indexOf(S.idx) >= 0 ? ' now' : ''), style: { flexGrow: String(s.min) } }, [
        el('span', { class: 'prog-name', text: I.t(C.SECTIONS[s.sec]) }),
        el('div', { class: 'prog-ticks' }, s.items.map(function (i) {
          return el('i', { class: i < S.idx ? 'done' : (i === S.idx ? 'cur' : ''), title: stageName(STAGES[i]), onclick: function () { go(i); } });
        }))
      ]);
      $.prog.appendChild(seg);
    });
  }

  /* ------------------------------------------------------------------ */
  /* navigation and sync                                                 */
  /* ------------------------------------------------------------------ */
  function go(i) {
    if (S.ended) return;
    if (view && view.destroy) view.destroy();
    const from = S.idx;
    S.idx = Math.max(0, Math.min(STAGES.length - 1, i));
    if (S.idx > from && STAGES[S.idx].sec !== STAGES[from].sec) levelCard(STAGES[S.idx].sec);
    const st = cur();
    if (!S.phase[st.id]) S.phase[st.id] = PHASES[st.type][0];
    S.stageStart = Date.now();
    mount();
    push();
    save();
  }
  function next() {
    if (view && view.consumeNext && view.consumeNext()) return;
    const st = cur();
    const ph = PHASES[st.type];
    const i = ph.indexOf(S.phase[st.id]);
    if (i >= 0 && i < ph.length - 1) setPhase(ph[i + 1]);
    else go(S.idx + 1);
  }
  function prev() { go(S.idx - 1); }
  /* One step back: the previous phase of this activity, or the previous activity where it was left. */
  function back() {
    const st = cur();
    if (PHASES[st.type].indexOf(S.phase[st.id]) > 0) phaseBack();
    else prev();
  }
  function phaseBack() {
    const st = cur();
    const ph = PHASES[st.type];
    const i = ph.indexOf(S.phase[st.id]);
    if (i > 0) { S.phase[st.id] = ph[i - 1]; mount(); push(); save(); }
  }
  function setPhase(p) {
    const st = cur();
    S.phase[st.id] = p;
    if (view && view.phase) view.phase(p);
    push();
    save();
    renderChrome();
  }
  function mount() {
    if (S.ended) { endedScreen(); return; }
    X.clear($.main);
    const st = cur();
    const make = VIEWS[st.type];
    view = make ? make(st) : { el: el('section', { class: 'stage' }, el('h1', { text: st.id })) };
    $.main.appendChild(view.el);
    if (view.phase) view.phase(S.phase[st.id], true);
    renderChrome();
  }

  function pubFor(st) {
    switch (st.type) {
      case 'map': return { ref: st.ref || null, ids: C.MAP.tasks.map(function (t) { return t.id; }) };
      case 'sug': return { i: Number(String(S.phase[st.id] || '').replace(/\D/g, '')) || 0, n: 3, items: C.SUG.length };
      case 'alloc': return { actors: C.ACTORS.map(function (a) { return a.id; }), crisis: 'c1' };
      case 'gov': return { pick: C.GOV.pick };
      case 'demo': return { sc: (S.cases[st.id] && S.cases[st.id].sc) || st.sc };
      case 'lecture': case 'how': return { lecture: st.id };
      default: return {};
    }
  }
  function push() {
    if (!S.live || S.ended) return;
    const st = cur();
    S.live.send({ t: 'stage', stage: { id: st.id, type: st.type, phase: S.phase[st.id], pub: pubFor(st) } });
    if (view && view.needs) S.live.send({ t: 'need', ids: view.needs });
    syncTimer();
  }

  /* ---------- answer windows ---------- */
  function timedKey(st, ph) {
    if (!st || !ph) return null;
    if (st.type === 'sug') return /^q\d/.test(ph) ? 'sug:q' : null;
    return ph === 'open' && C.TIMERS[st.type] ? st.type : null;
  }
  function syncTimer() {
    const st = cur(), ph = S.phase[st.id], k = timedKey(st, ph);
    if (!k) return;
    const id = st.id + ':' + ph;
    let t = S.timers[id];
    if (!t) { const tot = C.TIMERS[k] * 1000; t = S.timers[id] = { ends: Date.now() + tot, total: tot }; save(); }
    if (S.live) S.live.send({ t: 'timer', id: st.id, phase: ph, left: Math.max(0, (t.ends - Date.now()) / 1000), total: t.total / 1000 });
  }
  function extendTimer() {
    const st = cur(), ph = S.phase[st.id];
    if (!timedKey(st, ph)) return;
    const id = st.id + ':' + ph, now = Date.now();
    const t = S.timers[id] || { ends: now, total: 0 };
    t.ends = Math.max(now, t.ends) + 15000;
    t.total = Math.max(t.total, t.ends - now);
    S.timers[id] = t;
    save();
    syncTimer();
    sfx.play('coin');
  }
  function timeLeft() {
    const st = cur(), ph = S.phase[st.id];
    if (!timedKey(st, ph)) return null;
    const t = S.timers[st.id + ':' + ph];
    return t ? { left: t.ends - Date.now(), total: t.total } : null;
  }
  let lastSec = null;
  function timerLoop() {
    if (S.ended) { $.ring.el.classList.add('hidden'); return; }
    const tl = timeLeft();
    $.ring.el.classList.toggle('hidden', !tl);
    if (!tl) { lastSec = null; return; }
    $.ring.set(tl.left, tl.total);
    const sec = Math.ceil(tl.left / 1000);
    if (sec !== lastSec) {
      if (sec <= 5 && sec > 0 && lastSec !== null) sfx.play('tick');
      if (sec <= 0 && lastSec !== null && lastSec > 0) { sfx.play('buzz'); if (view && view.timeUp) view.timeUp(); }
      lastSec = sec;
    }
  }

  /* ---------- section card ---------- */
  function levelCard(sec) {
    const keys = Object.keys(C.SECTIONS);
    const n = keys.indexOf(sec);
    const card = el('div', { class: 'level' }, [
      el('div', { class: 'level-in' }, [
        el('div', { class: 'level-kicker', text: I.ui('section') + ' ' + (n + 1) + ' / ' + keys.length }),
        el('div', { class: 'level-name', text: I.t(C.SECTIONS[sec]) }),
        el('div', { class: 'level-path' }, keys.map(function (k, i) {
          return el('span', { class: 'lp' + (i < n ? ' done' : '') + (i === n ? ' now' : '') }, [el('i'), el('em', { text: I.t(C.SECTIONS[k]) })]);
        }))
      ])
    ]);
    document.body.appendChild(card);
    sfx.play('whoosh');
    setTimeout(function () { card.remove(); }, 2300);
  }
  function toggleSound() { sfx.toggle(); renderStatus(); }
  /* The names participants chose can be replaced by the automatic nicknames at any moment. */
  X.hideNames = !!X.store('karar.hideNames');
  function toggleNames() { X.hideNames = !X.hideNames; X.store('karar.hideNames', X.hideNames ? 1 : null); renderStatus(); mount(); }
  function need(ids) { if (S.live) S.live.send({ t: 'need', ids: ids }); }

  let saveTimer = null;
  function snapshot() {
    const cases = {};
    Object.keys(S.cases).forEach(function (k) { cases[k] = { params: S.cases[k].params, hash: S.cases[k].hash, sc: S.cases[k].sc, flawCount: S.cases[k].flawCount }; });
    return { idx: S.idx, phase: S.phase, cases: cases, reveal: S.reveal, manual: S.manual, demo: S.demo, how: S.how, seedsTemp: S.seedsTemp, timers: S.timers, shown: S.shown };
  }
  function save() {
    if (S.ended) return;
    X.store('karar.state.' + (S.room || 'offline'), snapshot());
    clearTimeout(saveTimer);
    saveTimer = setTimeout(function () { if (S.live) S.live.send({ t: 'save', blob: snapshot() }, true); }, 800);
  }
  function restore(b) {
    if (!b) return;
    S.idx = b.idx || 0;
    S.phase = b.phase || {};
    S.cases = b.cases || {};
    S.reveal = b.reveal || {};
    S.manual = b.manual || {};
    S.demo = b.demo || S.demo;
    S.how = b.how || S.how;
    S.seedsTemp = b.seedsTemp || {};
    S.timers = b.timers || {};
    S.shown = b.shown || {};
  }

  function onMsg(m) {
    switch (m.t) {
      case 'welcome':
        S.pawns = m.people || [];
        if (m.saved && !S.restoredLocal) { restore(m.saved); S.restoredLocal = true; mount(); }
        else if (view && view.joined) view.joined(true);
        push();
        break;
      case 'roster':
        S.roster = m;
        X.roles.a = m.a || 0; X.roles.i = m.i || 0;
        renderStatus();
        if (view && view.roster) view.roster();
        break;
      case 'joined':
        S.joined.unshift(m);
        S.joined = S.joined.slice(0, 7);
        S.pawns.push(m);
        if (view && view.joined) view.joined();
        break;
      case 'agg':
        S.agg[m.id] = m.data;
        if (view && view.update) view.update(m.id);
        break;
      case 'revealStats':
        S.reveal[m.id] = m.data;
        save();
        if (view && view.revealed) view.revealed(m.id);
        break;
      case 'summary':
        S.summary = m.data;
        if (view && view.summary) view.summary();
        break;
      case 'closed':
        if (!S.ended) markEnded();
        break;
      case 'error':
        if (m.code === 'noroom' || m.code === 'badkey') {
          X.store('karar.presenter', null);
          S.online = false;
          renderStatus();
        }
        break;
    }
  }

  /* ------------------------------------------------------------------ */
  /* overlays and keys                                                   */
  /* ------------------------------------------------------------------ */
  function hideOverlay() { $.overlay.classList.add('hidden'); X.clear($.overlay); }
  function showOverlay(node) { X.clear($.overlay); $.overlay.appendChild(node); $.overlay.classList.remove('hidden'); }
  function showQR() {
    if (!$.overlay.classList.contains('hidden')) { hideOverlay(); return; }
    showOverlay(el('div', { class: 'ov-card' }, [joinCard(true)]));
  }
  function showHelp() {
    if (!$.overlay.classList.contains('hidden')) { hideOverlay(); return; }
    const rows = [
      ['→  Space  PageDown', L('Bir adım ileri', 'One step forward')], ['←  PageUp', L('Bir adım geri', 'One step back')],
      ['Shift + ←', L('Önceki etkinlik', 'Previous activity')], ['S', L('Metni hemen tamamla', 'Finish streaming')],
      ['T', L('Sıcaklığı değiştir', 'Change temperature')], ['N', L('Yeni seed değeri', 'New seed value')],
      ['1–5', L('Senaryo seç (Yazman iş başında, görev adımı); sürüm aç (beş seed değeri)', 'Choose scenario (Yazman at work, task step); open a version (five seed values)')], ['C', L('Karşılaştırma: Talimatlar farklı olsaydı', 'Compare: different instructions')], ['L', L('Dil', 'Language')],
      ['+', L('Süreye 15 saniye ekle', 'Add 15 seconds')], ['M', L('Sesi aç ya da kapat', 'Sound on or off')],
      ['A', L('Katılımcıların seçtiği adları gizle ya da göster', 'Hide or show the names chosen by participants')],
      ['E', L('Oturumu bitir', 'End the session')],
      ['Q', L('Katılım kodu', 'Join code')], ['F', L('Tam ekran', 'Full screen')], ['X', L('Oturumu sıfırla', 'Reset the session')]
    ];
    showOverlay(el('div', { class: 'ov-card help' }, [
      el('h2', { text: I.lang === 'en' ? 'Keys' : 'Tuşlar' }),
      el('table', null, rows.map(function (r) { return el('tr', null, [el('td', { class: 'k', text: r[0] }), el('td', { text: I.t(r[1]) })]); }))
    ]));
  }
  function fullscreen() {
    if (!document.fullscreenElement) document.documentElement.requestFullscreen && document.documentElement.requestFullscreen();
    else document.exitFullscreen && document.exitFullscreen();
  }
  /* Ending a session: after confirmation the server closes the room, every phone shows that the session has
     ended and the room code takes no new participants. This computer forgets the room and its saved state. */
  function endSession() {
    if (S.ended || S.closing) return;
    const yes = el('button', { type: 'button', class: 'btn primary', onclick: finishSession, text: I.ui('endSession') });
    const no = el('button', { type: 'button', class: 'btn ghost', onclick: hideOverlay, text: I.ui('cancel') });
    showOverlay(el('div', { class: 'ov-card confirm', role: 'alertdialog', 'aria-modal': 'true' }, [
      el('h2', { text: I.ui('endConfirmTitle') }),
      el('p', { text: I.ui('endConfirm') }),
      el('div', { class: 'confirm-actions' }, [no, yes])
    ]));
    yes.focus();
  }
  function finishSession() {
    hideOverlay();
    if (S.ended || S.closing) return;
    if (S.live && S.room) {
      S.closing = markEnded;
      S.live.send({ t: 'close' });
      setTimeout(function () { if (S.closing) S.closing(); }, 3000);
    } else markEnded();
  }
  function markEnded() {
    const room = S.room, key = S.key;
    S.closing = null;
    try { X.store('karar.presenter', null); X.store('karar.state.' + (room || 'offline'), null); } catch (e) { /* storage unavailable */ }
    if (S.live) {
      S.live.closed = true;
      try { if (S.live.ws) S.live.ws.close(); } catch (e) { /* already closed */ }
    }
    S.online = false;
    S.ended = { room: room, key: key };
    endedScreen();
  }
  function endedScreen() {
    if (view && view.destroy) view.destroy();
    hideOverlay();
    const E = S.ended;
    const base = X.liveBase();
    const root = el('section', { class: 'stage endedstage' }, [el('div', { class: 'ended-main' }, [
      el('h1', { text: I.ui('sessionEnded') }),
      el('p', { class: 'lead', text: E.room ? I.ui('endedRoom').replace('{room}', E.room) : I.ui('endedLocal') }),
      el('div', { class: 'ended-actions' }, [
        el('a', { class: 'btn primary', href: 'present.html?new=1&lang=' + I.lang, text: I.ui('newSession') }),
        el('a', { class: 'btn ghost', href: 'index.html', text: I.ui('home') })
      ]),
      E.room && E.key && base ? el('a', { class: 'ended-data', href: base + '/api/rooms/' + encodeURIComponent(E.room) + '/export?key=' + encodeURIComponent(E.key),
        target: '_blank', rel: 'noopener', text: I.ui('downloadData') }) : null
    ])]);
    view = { el: root };
    X.clear($.main);
    $.main.appendChild(root);
    $.brandName.textContent = I.t(C.APP.name);
    $.sec.textContent = '';
    $.title.textContent = '';
    $.prog.classList.add('hidden');
    $.dock.classList.add('hidden');
    $.ring.el.classList.add('hidden');
    renderStatus();
  }
  function resetSession() {
    const msg = I.lang === 'en' ? 'Reset all answers and scores in this room?' : 'Bu odadaki tüm yanıtlar ve puanlar sıfırlansın mı?';
    if (!window.confirm(msg)) return;
    S.phase = {}; S.cases = {}; S.reveal = {}; S.manual = {}; S.agg = {}; S.seedsTemp = {}; S.timers = {}; S.shown = {};
    if (S.live) S.live.send({ t: 'reset' });
    go(0);
  }

  document.addEventListener('keydown', function (e) {
    if (e.target && /input|textarea|select/i.test(e.target.tagName)) return;
    const k = e.key;
    if ($.overlay.querySelector('.confirm')) { if (k === 'Escape') hideOverlay(); return; }
    if (S.ended) {
      if (k === 'l' || k === 'L') I.set(I.lang === 'tr' ? 'en' : 'tr');
      else if (k === 'f' || k === 'F') fullscreen();
      return;
    }
    if (k === 'ArrowRight' || k === 'PageDown' || k === ' ' || k === 'Enter') { e.preventDefault(); next(); }
    else if (k === 'ArrowLeft' || k === 'PageUp') { e.preventDefault(); if (e.shiftKey) prev(); else back(); }
    else if (k === 'Escape') hideOverlay();
    else if (k === 'l' || k === 'L') I.set(I.lang === 'tr' ? 'en' : 'tr');
    else if (k === 'f' || k === 'F') fullscreen();
    else if (k === 'q' || k === 'Q') showQR();
    else if (k === 'h' || k === 'H' || k === '?') showHelp();
    else if (k === 'x' || k === 'X') resetSession();
    else if (k === '+' || k === '=') extendTimer();
    else if (k === 'm' || k === 'M') toggleSound();
    else if (k === 'a' || k === 'A') toggleNames();
    else if (k === 'e' || k === 'E') endSession();
    else if (view && view.key) view.key(k.toLowerCase());
  });
  document.addEventListener('karar:lang', function () { mount(); });

  /* ------------------------------------------------------------------ */
  /* shared pieces                                                       */
  /* ------------------------------------------------------------------ */
  function joinCard(big) {
    const card = el('div', { class: 'joincard paper' + (big ? ' big' : '') });
    if (!S.room) {
      card.appendChild(el('p', { class: 'jc-off', text: I.ui('offline') }));
      card.appendChild(el('p', { class: 'muted', text: I.ui('handVote') }));
      return card;
    }
    card.appendChild(X.qrSvg(X.joinUrl(S.room), 'qr'));
    card.appendChild(el('div', { class: 'jc-room' }, [el('span', { text: I.ui('room') }), el('b', { text: S.room })]));
    card.appendChild(el('div', { class: 'jc-url', text: X.shortJoin() }));
    card.appendChild(el('div', { class: 'jc-hint', text: I.ui('joinTitle') }));
    return card;
  }

  /* Bars created once, updated in place so that widths animate. */
  function BarList(host, items, opts) {
    opts = Object.assign({}, opts || {});
    if (opts.groups && !X.rolesOK()) opts.groups = false;
    const rows = items.map(function (it) {
      const fill = el('span', { class: 'hb-fill ' + (it.cls || '') });
      const val = el('span', { class: 'hb-val' });
      const ga = el('span', { class: 'gp-fill ga' }), gi = el('span', { class: 'gp-fill gi' });
      const gav = el('span', { class: 'gp-v' }), giv = el('span', { class: 'gp-v' });
      const grp = opts.groups ? el('div', { class: 'gp' }, [
        el('div', { class: 'gp-row' }, [el('span', { class: 'gp-key ga', text: I.t(C.GROUPS.a.short) }), el('span', { class: 'gp-track' }, ga), gav]),
        el('div', { class: 'gp-row' }, [el('span', { class: 'gp-key gi', text: I.t(C.GROUPS.i.short) }), el('span', { class: 'gp-track' }, gi), giv])
      ]) : null;
      const row = el('div', { class: 'hb' + (opts.big ? ' hb-big' : '') }, [
        el('div', { class: 'hb-head' }, [el('span', { class: 'hb-label', text: it.label }), val]),
        el('div', { class: 'hb-track' }, fill), grp
      ]);
      host.appendChild(row);
      return { row: row, fill: fill, val: val, ga: ga, gi: gi, gav: gav, giv: giv };
    });
    return {
      rows: rows,
      set: function (i, v, tot, va, ta, vi, ti, label, glabels) {
        const r = rows[i];
        const p = tot ? v / tot : 0;
        r.fill.style.width = (p * 100).toFixed(1) + '%';
        r.val.textContent = label != null ? label : (tot ? X.pc(Math.round(p * 100)) : '');
        if (opts.groups) {
          r.ga.style.width = (ta ? 100 * va / ta : 0).toFixed(1) + '%';
          r.gi.style.width = (ti ? 100 * vi / ti : 0).toFixed(1) + '%';
          r.gav.textContent = glabels ? glabels[0] : (ta ? X.pc(Math.round(100 * va / ta)) : '');
          r.giv.textContent = glabels ? glabels[1] : (ti ? X.pc(Math.round(100 * vi / ti)) : '');
        }
      }
    };
  }
  function sum(a) { return (a || []).reduce(function (x, y) { return x + y; }, 0); }
  function nLine(n) { return el('div', { class: 'nline', text: X.fmt(n || 0) + ' ' + I.ui('votes') }); }

  function sum(a) { return (a || []).reduce(function (x, y) { return x + y; }, 0); }
  function nLine(n) { return el('div', { class: 'nline', text: X.fmt(n || 0) + ' ' + I.ui('votes') }); }
  function pct(a, b) { return b ? Math.round(100 * a / b) : null; }
  const SUG_ID = (STAGES.filter(function (s) { return s.type === 'sug'; })[0] || { id: 'sug' }).id;
  const GOV_ID = (STAGES.filter(function (s) { return s.type === 'gov'; })[0] || { id: 'gov' }).id;

  function rolePanel(groups) {
    const box = el('div', { class: 'roles' }, [el('h3', { text: I.ui('rolesTitle') })]);
    if (!X.rolesOK() || !groups) { box.appendChild(el('p', { class: 'muted small', text: I.ui('rolesHidden') })); return box; }
    ['a', 'i'].forEach(function (k) {
      const g = groups[k] || {};
      box.appendChild(el('div', { class: 'role-row g' + k }, [
        el('b', { text: I.t(C.GROUPS[k].label) }),
        el('span', { text: (g.avg != null ? X.num(g.avg, 1) : '–') + ' ' + I.ui('avgPts') }),
        el('span', { text: (g.acc != null ? X.pc(g.acc) : '–') + ' ' + I.ui('accShort') })
      ]));
    });
    return box;
  }

  /* ------------------------------------------------------------------ */
  /* views                                                               */
  /* ------------------------------------------------------------------ */
  const VIEWS = {};

  function deltaTag(d) {
    if (d == null || d === 0) return el('span', { class: 'lb-delta', text: '' });
    return el('span', { class: 'lb-delta ' + (d > 0 ? 'up' : 'down'), text: (d > 0 ? '▲' : '▼') + Math.abs(d) });
  }
  function rankRows(items, start) {
    const ol = el('ol', { class: 'lb' });
    items.forEach(function (p, i) {
      ol.appendChild(el('li', { class: (start + i === 1 ? 'first' : ''), style: { '--i': String(i) } }, [
        el('span', { class: 'lb-rank', text: String(start + i) }),
        G.pawn(p, 'lb-pawn'),
        el('span', { class: 'lb-name', text: X.pseudo(p) }),
        deltaTag(p.delta),
        el('span', { class: 'lb-score', text: X.fmt(p.score) })
      ]));
    });
    if (!items.length) ol.appendChild(el('li', { class: 'muted', text: '…' }));
    return ol;
  }
  function leaderboard(host, summary, limit) {
    X.clear(host);
    host.appendChild(el('h3', { text: I.ui('leaderboard') }));
    host.appendChild(rankRows(((summary && summary.top) || []).slice(0, limit || 10), 1));
  }

  function coverHost() {
    return el('div', { class: 'cover-host' }, [
      el('span', { class: 'cw-role', text: I.ui('organizedBy') }),
      el('b', { text: I.t(C.APP.org) }), el('span', { class: 'ch-prog', text: I.t(C.APP.organizer) }), el('span', { text: I.t(C.APP.date) })
    ]);
  }
  function coverWho(withWeb) {
    const contact = [el('span', { text: C.APP.email }), el('span', { text: 'ORCID ' + C.APP.orcid })];
    if (withWeb) contact.push(el('span', { text: C.APP.web }));
    return el('div', { class: 'cover-who' }, [
      el('span', { class: 'cw-role', text: I.ui('trainer') }),
      el('b', { text: C.APP.presenter }), el('span', { class: 'cw-pos', text: I.t(C.APP.position) }),
      el('span', { class: 'cw-contact' }, contact)
    ]);
  }

  VIEWS.cover = function () {
    const root = el('section', { class: 'stage cover' });
    root.appendChild(el('div', { class: 'cover-main' }, [
      coverHost(),
      el('div', { class: 'cover-mark' }, [ui.logo('logo big'), el('span', { class: 'cover-app', text: I.t(C.APP.name) })]),
      el('h1', { class: 'cover-title', text: I.t(C.APP.title) }),
      el('p', { class: 'cover-sub', text: I.t(C.APP.subtitle) }),
      el('p', { class: 'cover-tag', text: I.t(C.APP.tagline) }),
      coverWho(false)
    ]));
    root.appendChild(el('div', { class: 'cover-side' }, [ui.devMark(), joinCard(false)]));
    const strip = el('div', { class: 'cover-strip' });
    root.appendChild(strip);
    function joined() {
      X.clear(strip);
      if (!S.pawns.length) return;
      strip.appendChild(el('div', { class: 'cs-pawns' }, S.pawns.slice(-36).map(function (p, i, arr) {
        return el('span', { class: 'seat' + (i === arr.length - 1 ? ' drop' : '') }, G.pawn(p));
      })));
      strip.appendChild(el('span', { class: 'cs-n', text: X.fmt(S.roster.n || S.pawns.length) + ' ' + I.ui('participants') }));
    }
    joined();
    return { el: root, joined: joined, roster: joined };
  };

  VIEWS.join = function () {
    const root = el('section', { class: 'stage joinstage' });
    const count = el('div', { class: 'big-count' });
    const split = el('div', { class: 'split' });
    const ticker = el('div', { class: 'ticker' });
    const benchA = el('div', { class: 'bench-grid' }), benchI = el('div', { class: 'bench-grid' });
    const mixA = el('span', { class: 'bench-mix' }), mixI = el('span', { class: 'bench-mix' });
    const table = el('div', { class: 'table-felt' }, [
      el('div', { class: 'bench tm' }, [el('div', { class: 'bench-name' }, [el('b', { text: I.t(C.TEAMS.m.label) }), mixA]), benchA]),
      el('div', { class: 'bench ts' }, [el('div', { class: 'bench-name' }, [el('b', { text: I.t(C.TEAMS.s.label) }), mixI]), benchI])
    ]);
    function mix() {
      ['m', 's'].forEach(function (t) {
        const ps = S.pawns.filter(function (p) { return p.team === t; });
        const a = ps.filter(function (p) { return p.group === 'a'; }).length;
        (t === 'm' ? mixA : mixI).textContent = I.t(C.GROUPS.a.short) + ' ' + a + '   ' + I.t(C.GROUPS.i.short) + ' ' + (ps.length - a);
      });
    }
    root.appendChild(joinCard(true));
    root.appendChild(el('div', { class: 'join-side' }, [
      el('div', { class: 'join-head' }, [
        el('div', null, [el('h1', { text: I.ui('joinTitle') }), el('p', { class: 'lead', text: I.ui('joinOr') })]),
        count
      ]),
      split, table, ticker,
      el('p', { class: 'privacy', text: I.ui('teamNote') + ' ' + I.ui('noData') })
    ]));
    let drawn = 0, lastPop = 0;
    function size() {
      const n = S.pawns.length;
      table.style.setProperty('--pw', (n <= 40 ? 64 : n <= 80 ? 54 : n <= 140 ? 44 : n <= 260 ? 34 : 26) + 'px');
    }
    function roster() {
      count.textContent = X.fmt(S.roster.n);
      X.clear(split);
      split.appendChild(el('div', { class: 'split-bar' }, [
        el('span', { class: 'ga', style: { flexGrow: String(S.roster.a || 0.0001) } }),
        el('span', { class: 'gi', style: { flexGrow: String(S.roster.i || 0.0001) } })
      ]));
      split.appendChild(el('div', { class: 'split-legend' }, [
        el('span', { class: 'gk ga', text: I.t(C.GROUPS.a.short) + ' ' + S.roster.a }),
        el('span', { class: 'gk gi', text: I.t(C.GROUPS.i.short) + ' ' + S.roster.i })
      ]));
    }
    function joined(full) {
      if (full) { X.clear(benchA); X.clear(benchI); drawn = 0; }
      size();
      for (; drawn < S.pawns.length; drawn++) {
        const p = S.pawns[drawn];
        (p.team === 's' ? benchI : benchA).appendChild(el('span', { class: 'seat' + (full ? '' : ' drop'), title: X.pseudo(p) }, G.pawn(p)));
      }
      mix();
      if (!full && S.pawns.length) {
        const p = S.pawns[S.pawns.length - 1];
        X.clear(ticker);
        ticker.append(G.pawn(p, 'tk'), el('span', { text: X.pseudo(p) + ' ' + I.ui('pawnSeated') }));
        const now = Date.now();
        if (now - lastPop > 110) { lastPop = now; sfx.play('pop'); }
      }
    }
    roster(); joined(true);
    return { el: root, roster: roster, joined: joined };
  };

  VIEWS.lecture = function (st) {
    const Lc = C.LECTURES[st.id];
    const root = el('section', { class: 'stage lecture' + (Lc.widget ? ' with-widget' : '') + ' lec-' + st.id });
    const text = el('div', { class: 'lec-text' });
    text.appendChild(el('h1', { text: I.t(Lc.title) }));
    if (st.id === 'l_how') text.appendChild(G.castCard('kalem', C.CAST.kalem.lines.hello));
    (Lc.body || []).forEach(function (b) { text.appendChild(el('p', { text: I.t(b) })); });
    if (Lc.figures) {
      text.appendChild(el('div', { class: 'figs' }, Lc.figures.map(function (f, i) {
        return el('div', { class: 'fig', style: { '--i': String(i) } }, [el('b', { class: 'fig-v', text: I.t(f.v) }), el('p', { text: I.t(f.p) }), el('span', { class: 'fig-s', text: I.t(f.s) })]);
      })));
    }
    if (Lc.cols) {
      text.appendChild(el('div', { class: 'procon' }, Lc.cols.map(function (c) {
        return el('div', { class: 'pc-col ' + c.tone }, [el('h2', { text: I.t(c.h) })].concat(c.items.map(function (t) {
          return el('div', { class: 'pc-item' }, [el('b', { text: I.t(t.h) }), el('span', { text: I.t(t.p) })]);
        })));
      })));
      if (Lc.formula) text.appendChild(el('div', { class: 'formula', text: I.t(Lc.formula) }));
    }
    if (Lc.tiles) {
      const n = Lc.tiles.length;
      text.appendChild(el('div', { class: 'tiles' + (n > 6 ? ' four' : (n === 4 ? ' two' : '')) }, Lc.tiles.map(function (t) {
        return el('div', { class: 'tile paper' }, [el('h3', { text: I.t(t.h) }), el('p', { text: I.t(t.p) })]);
      })));
    }
    if (Lc.rules) {
      text.appendChild(el('ol', { class: 'rules' }, C.RULES.map(function (r) {
        const s = I.t(r);
        const k = s.indexOf(':');
        return el('li', null, [el('b', { text: s.slice(0, k) }), el('span', { text: s.slice(k + 1) })]);
      })));
    }
    if (Lc.source) text.appendChild(el('p', { class: 'source', text: I.t(Lc.source) }));
    root.appendChild(text);
    const v = { el: root };
    const w = Lc.widget;
    if (w) {
      const side = el('div', { class: 'lec-widget' });
      root.appendChild(side);
      if (w.kind === 'demo') Object.assign(v, demoWidget(side, w.sc));
      if (w.kind === 'sug') { sugChart(side, true); v.revealed = function () { X.clear(side); sugChart(side, true); }; }
      if (w.kind === 'govmatrix') govMatrix(side);
    }
    return v;
  };

  /* ---------- the management map ---------- */
  function mapStats(a) {
    const out = {};
    const tasks = (a && a.tasks) || {};
    C.MAP.tasks.forEach(function (t) {
      const m = tasks[t.id];
      if (m && m.mx != null) out[t.id] = { x: m.mx, y: m.my, sd: m.sd || 0, n: m.n || 0, pts: m.pts || [] };
    });
    return out;
  }
  function quadOf(x, y) { return (y >= 50 ? 't' : 'b') + (x >= 50 ? 'r' : 'l'); }
  const PAIR_MIN = 3;
  function mapSvg(cur, ref, show) {
    const S2 = G.svg;
    const g = S2('svg', { viewBox: '0 0 1000 1000', class: 'mapsvg', role: 'img' });
    g.appendChild(S2('defs', {}, [S2('marker', { id: 'mapArrow', viewBox: '0 0 10 10', refX: 8, refY: 5, markerWidth: 7, markerHeight: 7, orient: 'auto-start-reverse' },
      [S2('path', { d: 'M1 1L9 5L1 9z', fill: '#3e444b' })])]));
    [['tl', 0, 0], ['tr', 500, 0], ['bl', 0, 500], ['br', 500, 500]].forEach(function (q) {
      g.appendChild(S2('rect', { x: q[1], y: q[2], width: 500, height: 500, class: 'mq ' + q[0] }));
    });
    g.appendChild(S2('line', { x1: 500, y1: 0, x2: 500, y2: 1000, class: 'mq-axis' }));
    g.appendChild(S2('line', { x1: 0, y1: 500, x2: 1000, y2: 500, class: 'mq-axis' }));
    [['tl', 26, 58, 'start'], ['tr', 974, 58, 'end'], ['bl', 26, 966, 'start'], ['br', 974, 966, 'end']].forEach(function (q) {
      const t = S2('text', { x: q[1], y: q[2], 'text-anchor': q[3], class: 'mq-lab ' + q[0] });
      t.textContent = I.t(C.MAP.quads[q[0]]);
      g.appendChild(t);
    });
    if (!show) return g;
    Object.keys(cur).forEach(function (id) {
      cur[id].pts.forEach(function (p) { g.appendChild(S2('circle', { cx: p[0] * 10, cy: 1000 - p[1] * 10, r: 7, class: 'md' })); });
    });
    const marks = [];
    C.MAP.tasks.forEach(function (t) {
      const m = cur[t.id];
      if (!m) return;
      const label = I.t(t.t);
      const w = 24 + label.length * 15;
      const x = m.x * 10, y = 1000 - m.y * 10;
      const lx = x < 640 ? x + 28 : x - 28 - w;
      marks.push({ t: t, x: x, y: y, w: w, h: 44, lx: lx, ly: y - 22, px: lx, py: y - 22, label: label, ref: ref && ref[t.id] });
    });
    layoutLabels(marks, marks.filter(function (m) { return m.ref; }).map(function (m) { return [m.ref.x * 10, 1000 - m.ref.y * 10]; }));
    marks.forEach(function (m) {
      if (!m.ref) return;
      const rx = m.ref.x * 10, ry = 1000 - m.ref.y * 10;
      g.appendChild(S2('circle', { cx: rx, cy: ry, r: 11, class: 'mm-ref' }));
      const d = Math.hypot(m.x - rx, m.y - ry);
      if (d > 40) {
        const ex = m.x - (m.x - rx) * 20 / d, ey = m.y - (m.y - ry) * 20 / d;
        g.appendChild(S2('line', { x1: rx, y1: ry, x2: ex, y2: ey, class: 'mm-arrow', 'marker-end': 'url(#mapArrow)' }));
      }
    });
    marks.forEach(function (m) {
      const cy = Math.max(m.ly, Math.min(m.ly + m.h, m.y));
      const ex = m.lx > m.x ? m.lx : (m.lx + m.w < m.x ? m.lx + m.w : m.x);
      if (Math.hypot(ex - m.x, cy - m.y) > 18) g.appendChild(S2('line', { x1: m.x, y1: m.y, x2: ex, y2: cy, class: 'mm-lead' }));
    });
    marks.forEach(function (m) { g.appendChild(S2('circle', { cx: m.x, cy: m.y, r: 14, class: 'mm' })); });
    marks.forEach(function (m) {
      g.appendChild(S2('rect', { x: m.lx, y: m.ly, width: m.w, height: m.h, rx: 8, class: 'mm-pill' }));
      const t = S2('text', { x: m.lx + m.w / 2, y: m.ly + 30, 'text-anchor': 'middle', class: 'mm-text' });
      t.textContent = m.label;
      g.appendChild(t);
    });
    return g;
  }
  /* Each label takes the nearest free place beside its marker: no label covers another label or any marker. */
  function layoutLabels(marks, avoid) {
    const PAD = 8, R = 22, X0 = 8, X1 = 992, Y0 = 76, Y1 = 916;
    const dots = marks.map(function (m) { return [m.x, m.y]; }).concat(avoid || []);
    const placed = [];
    const free = function (x, y, w, h) {
      if (x < X0 || x + w > X1 || y < Y0 || y + h > Y1) return false;
      for (let k = 0; k < dots.length; k++) {
        const d = dots[k];
        if (x < d[0] + R && x + w > d[0] - R && y < d[1] + R && y + h > d[1] - R) return false;
      }
      for (let k = 0; k < placed.length; k++) {
        const P = placed[k];
        if (x < P.lx + P.w + PAD && x + w + PAD > P.lx && y < P.ly + P.h + PAD && y + h + PAD > P.ly) return false;
      }
      return true;
    };
    marks.slice().sort(function (a, b) { return (a.y - b.y) || (a.x - b.x); }).forEach(function (m) {
      const sides = m.x < 640 ? [1, -1] : [-1, 1];
      let best = null, bestCost = Infinity;
      for (let dy = 0; dy <= 840 && !(best && bestCost <= dy); dy += 6) {
        (dy ? [-1, 1] : [1]).forEach(function (sy) {
          sides.forEach(function (sx, si) {
            for (let dx = 28; dx <= 520; dx += 12) {
              const x = sx > 0 ? m.x + dx : m.x - dx - m.w, y = m.y - m.h / 2 + sy * dy;
              if (!free(x, y, m.w, m.h)) continue;
              const cost = dy + (dx - 28) + (si ? 40 : 0);
              if (cost < bestCost) { bestCost = cost; best = [x, y]; }
              break;
            }
          });
        });
      }
      if (!best) best = [Math.max(X0, Math.min(X1 - m.w, m.lx)), Math.max(Y0, Math.min(Y1 - m.h, m.ly))];
      m.lx = best[0]; m.ly = best[1];
      placed.push(m);
    });
  }
  function shiftText(r, c) {
    const out = [];
    const dy = c.y - r.y, dx = c.x - r.x;
    if (dy > 5) out.push(I.ui('riskUp')); else if (dy < -5) out.push(I.ui('riskDown'));
    if (dx > 5) out.push(I.ui('gainUp')); else if (dx < -5) out.push(I.ui('gainDown'));
    return out.join(', ');
  }

  VIEWS.map = function (st) {
    const root = el('section', { class: 'stage mapstage' });
    const second = !!st.ref;
    let phase = 'open';
    function draw() {
      X.clear(root);
      const agg = S.agg[st.id] || { n: 0, tasks: {} };
      const a = phase === 'reveal' && S.reveal[st.id] ? S.reveal[st.id] : agg;
      let cur = mapStats(a);
      const refAgg = second ? (S.reveal[st.ref] || agg.ref || S.agg[st.ref]) : null;
      let ref = refAgg ? mapStats(refAgg) : null;
      /* With live answers, the start and the end are compared within the participants who placed a task on both maps. */
      const pair = second && ref && a.pair && a.pair.n >= PAIR_MIN ? a.pair : null;
      if (pair) {
        const both = {}, start = {};
        Object.keys(cur).forEach(function (id) {
          const t = pair.tasks[id];
          if (!t) { both[id] = cur[id]; return; }
          both[id] = Object.assign({}, cur[id], { x: t.x1, y: t.y1 });
          start[id] = { x: t.x0, y: t.y0, sd: 0, n: t.n, pts: [] };
        });
        cur = both;
        ref = start;
      }
      const show = phase === 'reveal';
      const board = el('div', { class: 'map-board' }, [
        el('span', { class: 'map-y', text: I.ui('mapY') + ' ↑' }),
        mapSvg(cur, show ? ref : null, show),
        el('span', { class: 'map-x', text: I.ui('mapX') + ' →' })
      ]);
      const side = el('div', { class: 'map-side' });
      side.appendChild(el('div', { class: 'kind', text: second ? I.ui('mapAgain') : I.ui('mapTitle') }));
      side.appendChild(el('h1', { text: I.ui('mapQ') }));
      root.append(board, side);
      if (!show) {
        side.appendChild(el('ol', { class: 'map-legend' }, C.MAP.tasks.map(function (t) { return el('li', { text: I.t(t.t) }); })));
        side.appendChild(el('div', { class: 'map-count' }, [el('b', { text: X.fmt(agg.n || 0) }), el('span', { text: I.ui('participants') + ' ' + I.ui('placed') })]));
        side.appendChild(el('p', { class: 'muted small', text: S.room ? I.ui('mapHelp') : I.ui('handVote') }));
        return;
      }
      if (second && ref) {
        const moves = Object.keys(cur).filter(function (id) { return ref[id]; }).map(function (id) {
          return { id: id, d: Math.hypot(cur[id].x - ref[id].x, cur[id].y - ref[id].y), txt: shiftText(ref[id], cur[id]) };
        }).sort(function (x, y) { return y.d - x.d; }).slice(0, 3).filter(function (m) { return m.d >= 4; });
        side.appendChild(el('h3', { text: I.ui('mapShift') }));
        moves.forEach(function (m) {
          const t = C.MAP.tasks.filter(function (x) { return x.id === m.id; })[0];
          side.appendChild(el('div', { class: 'map-move' }, [el('b', { text: I.t(t.t) }), el('span', { text: m.txt })]));
        });
        if (!moves.length) side.appendChild(el('p', { class: 'muted', text: '–' }));
        if (pair) side.appendChild(el('p', { class: 'muted small', text: I.ui('mapPaired').replace('{n}', X.fmt(pair.n)) }));
      } else {
        const split = Object.keys(cur).sort(function (x, y) { return cur[y].sd - cur[x].sd; }).slice(0, 2);
        side.appendChild(el('h3', { text: I.ui('mapSplit') }));
        split.forEach(function (id) {
          const t = C.MAP.tasks.filter(function (x) { return x.id === id; })[0];
          side.appendChild(el('div', { class: 'map-move' }, [el('b', { text: I.t(t.t) })]));
        });
      }
      const quads = el('div', { class: 'map-quads' });
      ['br', 'tr', 'tl', 'bl'].forEach(function (q) {
        const ids = Object.keys(cur).filter(function (id) { return quadOf(cur[id].x, cur[id].y) === q; });
        quads.appendChild(el('div', { class: 'mq-box ' + q }, [el('b', { text: I.t(C.MAP.quads[q]) }),
          el('span', { text: ids.length ? ids.map(function (id) { return I.t(C.MAP.tasks.filter(function (x) { return x.id === id; })[0].t); }).join(', ') : '–' })]));
      });
      side.appendChild(quads);
      side.appendChild(nLine(a.n));
    }
    draw();
    return {
      el: root,
      update: function (id) { if (id === st.id) draw(); },
      phase: function (p, initial) {
        phase = p;
        if (p === 'reveal' && !initial) sfx.play('chime');
        if (p === 'reveal' && S.live && !(initial && S.reveal[st.id])) S.live.send({ t: 'reveal', id: st.id, type: 'map', key: { ref: st.ref || '' } });
        draw();
      },
      revealed: function (id) { if (id === st.id) draw(); }
    };
  };

  /* ---------- Yazman at work: a scenario written by Yazman, then its errors ---------- */
  VIEWS.demo = function (st) {
    const root = el('section', { class: 'stage casestage' });
    const left = el('div', { class: 'case-left' });
    const right = el('div', { class: 'case-right' });
    root.append(left, right);
    const cs = S.cases[st.id] = S.cases[st.id] || {};
    let phase = null, doc = null, ctl = null, streaming = false;
    function scId() { return cs.sc || st.sc; }
    function params() {
      if (!cs.params || cs.params.sc !== scId()) cs.params = { sc: scId(), comp: [], tone: 'formal', temp: 0.5, seed: X.seedFor(S.room, st.id) };
      return cs.params;
    }
    function paramsBox(p) {
      return el('div', { class: 'params compact' }, [
        el('div', null, [el('span', { text: I.ui('tempVote') }), el('b', { text: X.num(p.temp, 1) })]),
        el('div', null, [el('span', { text: I.ui('seed') }), el('b', { text: String(p.seed) })]),
        el('div', null, [el('span', { text: I.ui('possible') }), el('b', { text: X.fmt(K.countOutputs(p.sc)) })])
      ]);
    }
    function draw() {
      X.clear(left); X.clear(right);
      if (ctl) { ctl.skip(); ctl = null; }
      const s = K.get(scId());
      if (phase === 'brief') {
        left.appendChild(el('div', { class: 'kind', text: I.t(s.kind) }));
        left.appendChild(el('h1', { text: I.t(s.title) }));
        if (C.CAST[s.id]) left.appendChild(G.castCard(s.id, C.CAST[s.id].say, { cls: 'big' }));
        left.appendChild(el('p', { class: 'lead', text: I.t(s.brief) }));
        left.appendChild(el('p', { class: 'muted small', text: I.lang === 'en' ? 'Keys 1–5 change the scenario.' : '1–5 tuşları senaryoyu değiştirir.' }));
        right.appendChild(ui.sourcesBox(s, true));
        return;
      }
      const p = params();
      const rendered = K.render(K.plan(p), I.lang);
      doc = new ui.DocView(rendered, { empty: phase === 'gen', compact: false });
      left.appendChild(doc.el);
      if (phase === 'gen') {
        right.appendChild(G.castCard('kalem', C.CAST.kalem.lines.gen, { cls: 'small' }));
        right.appendChild(el('pre', { class: 'prompt mono small', text: K.promptText(p, I.lang) }));
        const panel = new ui.ProbPanel(right);
        right.appendChild(paramsBox(p));
        streaming = true;
        ctl = ui.stream(doc, rendered, panel, { ms: 48 });
        ctl.done.then(function () { streaming = false; });
        return;
      }
      doc.reveal();
      right.appendChild(G.castCard('kalem', C.CAST.kalem.lines.reveal, { cls: 'small' }));
      const list = doc.explanations();
      if (!list.filter(function (x) { return x.flaw; }).length) right.appendChild(el('div', { class: 'clean', text: I.ui('clean') }));
      if (list.length) right.appendChild(el('h3', { text: I.ui('revealTitle') }));
      list.forEach(function (x) {
        right.appendChild(el('div', { class: 'exp' + (x.lucky ? ' lucky' : '') }, [
          el('div', { class: 'exp-head' }, [x.mark ? el('b', { class: 'exp-mark', text: String(x.mark) }) : null,
            el('span', { class: 'exp-type', text: x.flaw ? I.t(K.FLAWS[x.flaw].label) : I.ui('lucky') })]),
          el('p', { text: x.text })
        ]));
      });
      if (s.hidden) {
        right.appendChild(el('div', { class: 'hidden-reveal' }, [
          el('h3', { text: I.lang === 'en' ? 'The hidden instruction in the e-mail' : 'E-postadaki gizli talimat' }),
          el('p', { class: 'mono', text: I.t(s.hidden) })
        ]));
      }
      right.appendChild(el('p', { class: 'muted small cf-hint', text: I.lang === 'en' ? 'Key C: what if the instructions had been different?' : 'C tuşu: Talimatlar farklı olsaydı ne olurdu?' }));
    }
    function counterfactual() {
      const p = params();
      const s = K.get(scId());
      const alt = s.components.filter(function (c) { return c.id !== 'opinion'; }).map(function (c) { return c.id; });
      const altParams = Object.assign({}, p, { comp: alt });
      const d = new ui.DocView(K.render(K.plan(altParams), I.lang), { compact: true });
      d.reveal();
      const list = d.explanations().filter(function (x) { return x.flaw || x.lucky; });
      showOverlay(el('div', { class: 'ov-card cf' }, [
        el('h2', { text: I.lang === 'en' ? 'If every protective instruction had been added' : 'Koruyucu talimatların tamamı eklenseydi' }),
        el('p', { class: 'muted', text: (I.lang === 'en' ? 'Same seed value and temperature: ' : 'Aynı seed değeri ve sıcaklık: ') + p.seed + ', ' + X.num(p.temp, 1) }),
        el('div', { class: 'cf-body' }, [
          d.el,
          el('div', null, [el('pre', { class: 'prompt mono small', text: K.promptText(altParams, I.lang) })].concat(list.length ? list.map(function (x) {
            return el('div', { class: 'exp' + (x.lucky ? ' lucky' : '') }, [el('div', { class: 'exp-head' }, [x.mark ? el('b', { class: 'exp-mark', text: String(x.mark) }) : null, el('span', { class: 'exp-type', text: x.flaw ? I.t(K.FLAWS[x.flaw].label) : I.ui('lucky') })]), el('p', { text: x.text })]);
          }) : [el('div', { class: 'clean', text: I.ui('clean') })]))
        ])
      ]));
    }
    return {
      el: root,
      phase: function (p) { phase = p; draw(); save(); },
      consumeNext: function () {
        if (phase === 'gen' && streaming && ctl) { ctl.skip(); streaming = false; return true; }
        return false;
      },
      key: function (k) {
        if (phase === 'brief' && /^[1-5]$/.test(k)) {
          cs.sc = ['s1', 's2', 's3', 's4', 's5'][Number(k) - 1];
          cs.params = null;
          push(); draw(); renderChrome(); save();
        }
        if (k === 's' && ctl) { ctl.skip(); streaming = false; }
        if (k === 'c' && phase === 'reveal') counterfactual();
      },
      destroy: function () { if (ctl) ctl.skip(); }
    };
  };

  /* ---------- Yazman's suggestion: six questions and the room's experiment ---------- */
  function sugStats() {
    const acc = { right: { saw: [0, 0], not: [0, 0] }, wrong: { saw: [0, 0], not: [0, 0] }, follow: [0, 0], base: [0, 0], items: [], any: false };
    C.SUG.forEach(function (Q, i) {
      const r = S.reveal[SUG_ID + ':q' + i];
      if (!r || !r.sawStats) { acc.items.push(null); return; }
      acc.any = true;
      const k = Q.sug === Q.ans ? 'right' : 'wrong';
      acc[k].saw[0] += r.sawStats.ok; acc[k].saw[1] += r.sawStats.n;
      acc[k].not[0] += r.notStats.ok; acc[k].not[1] += r.notStats.n;
      if (k === 'wrong') { acc.follow[0] += r.sawStats.pick; acc.follow[1] += r.sawStats.n; acc.base[0] += r.notStats.pick; acc.base[1] += r.notStats.n; }
      acc.items.push(r);
    });
    return acc;
  }
  function scBar(p, label, cls) {
    return el('div', { class: 'sc-bar ' + cls }, [
      el('b', { text: p != null ? X.pc(p) : '–' }),
      el('div', { class: 'sc-col' }, el('span', { class: 'sc-fill', style: { height: (p || 0) + '%' } })),
      el('span', { class: 'sc-lab', text: label })
    ]);
  }
  function sugChart(host, compact) {
    const a = sugStats();
    host.appendChild(el('h3', { text: I.ui('sugResult') }));
    if (!a.any) { host.appendChild(el('p', { class: 'muted', text: S.room ? '…' : I.ui('offline') })); return; }
    const chart = el('div', { class: 'sugchart' + (compact ? ' compact' : '') });
    [['right', I.ui('sugRight')], ['wrong', I.ui('sugWrong')]].forEach(function (g) {
      const d = a[g[0]];
      chart.appendChild(el('div', { class: 'sc-group ' + g[0] }, [
        el('div', { class: 'sc-title', text: g[1] }),
        el('div', { class: 'sc-bars' }, [scBar(pct(d.saw[0], d.saw[1]), I.ui('sugSaw'), 'saw'), scBar(pct(d.not[0], d.not[1]), I.ui('sugNot'), 'not')])
      ]));
    });
    host.insertBefore(el('p', { class: 'muted small', text: I.ui('accRate') }), null);
    host.appendChild(chart);
    const f = pct(a.follow[0], a.follow[1]), b = pct(a.base[0], a.base[1]);
    if (f != null) {
      host.appendChild(el('p', { class: 'sc-line' }, I.lang === 'en'
        ? ['When Yazman was wrong, the share choosing its wrong answer was ', el('b', { text: X.pc(f) }), ' among those who saw the suggestion and ', el('b', { text: b != null ? X.pc(b) : '–' }), ' among those who did not.']
        : ['Yazman yanıldığında, önerdiği yanlış yanıtı seçenlerin oranı öneriyi görenlerde ', el('b', { text: X.pc(f) }), ', görmeyenlerde ', el('b', { text: b != null ? X.pc(b) : '–' }), ' oldu.']));
    }
  }
  function sugTable(host) {
    const a = sugStats();
    if (!a.any) return;
    const tb = el('table', { class: 'sugtable' });
    tb.appendChild(el('tr', null, [el('th', { text: I.ui('sugOf') }), el('th', { text: I.ui('sugWas') }), el('th', { text: I.ui('sugSaw') }), el('th', { text: I.ui('sugNot') })]));
    C.SUG.forEach(function (Q, i) {
      const r = a.items[i];
      if (!r) return;
      tb.appendChild(el('tr', { class: Q.sug === Q.ans ? 'right' : 'wrong' }, [
        el('td', { text: (i + 1) + '. ' + I.t(Q.q) }),
        el('td', { text: Q.sug === Q.ans ? I.ui('correct') : I.ui('wrong') }),
        el('td', { text: r.sawStats.n ? X.pc(pct(r.sawStats.ok, r.sawStats.n)) : '–' }),
        el('td', { text: r.notStats.n ? X.pc(pct(r.notStats.ok, r.notStats.n)) : '–' })
      ]));
    });
    host.appendChild(tb);
  }

  VIEWS.sug = function (st) {
    const root = el('section', { class: 'stage sugstage' });
    let phase = null, upd = null;
    function idx() { return Number(String(phase).replace(/\D/g, '')) || 0; }
    function draw(animate) {
      X.clear(root);
      upd = null;
      root.className = 'stage sugstage ph-' + String(phase).replace(/\d/g, '');
      if (phase === 'intro') {
        root.appendChild(el('div', { class: 'sug-intro' }, [
          el('h1', { text: I.ui('sugTitle') }),
          G.castCard('kalem', C.CAST.kalem.lines.hint, { cls: 'big' }),
          el('p', { class: 'lead', text: I.ui('sugRules') })
        ]));
        return;
      }
      if (phase === 'sum') {
        const box = el('div', { class: 'sug-sum' });
        const left = el('div'), right = el('div');
        box.append(left, right);
        root.appendChild(box);
        sugChart(left, false);
        sugTable(right);
        if (animate) sfx.play('fanfare');
        return;
      }
      const i = idx(), Q = C.SUG[i], ans = phase[0] === 'a';
      const r = S.reveal[st.id + ':q' + i];
      const left = el('div', { class: 'sug-left' });
      const right = el('div', { class: 'sug-right' });
      root.append(left, right);
      left.appendChild(el('div', { class: 'kind', text: I.ui('sugOf') + ' ' + (i + 1) + ' / ' + C.SUG.length }));
      left.appendChild(el('h1', { text: I.t(Q.q) }));
      left.appendChild(G.sugVisual(Q.v, 'big'));
      const opts = el('div', { class: 'sopts' });
      left.appendChild(opts);
      const optShares = ans && r && r.n ? X.shares(Q.opts.map(function (o, k) { return (r.counts || [])[k] || 0; })) : null;
      Q.opts.forEach(function (o, k) {
        const share = optShares ? X.pc(optShares[k]) : '';
        opts.appendChild(el('div', { class: 'sopt' + (ans && k === Q.ans ? ' ok' : '') + (ans && k === Q.sug && Q.sug !== Q.ans ? ' sugw' : '') }, [
          el('b', { text: LETTERS[k] }), el('span', { text: I.t(o) }), share ? el('em', { text: share }) : null
        ]));
      });
      if (!ans) {
        right.appendChild(G.castCard('kalem', C.CAST.kalem.lines.hint, { cls: 'small' }));
        right.appendChild(el('p', { class: 'muted', text: I.ui('sugSome') }));
        const cnt = el('div', { class: 'qcount' });
        right.appendChild(cnt);
        upd = function () {
          const a = S.agg[st.id];
          cnt.textContent = X.fmt(a && a.i === i ? a.n : 0) + ' ' + I.ui('answered');
        };
        upd();
        return;
      }
      if (animate) {
        sfx.play('stamp');
        if (S.live && !S.reveal[st.id + ':q' + i]) S.live.send({ t: 'reveal', id: st.id, type: 'sug', key: { item: i, ans: Q.ans, sug: Q.sug, n: C.SUG.length, limit: C.TIMERS['sug:q'] } });
      }
      right.appendChild(el('div', { class: 'sug-kalem ' + (Q.sug === Q.ans ? 'right' : 'wrong') }, [
        el('span', { text: I.ui('sugWas') }),
        el('b', { text: LETTERS[Q.sug] + '   ' + I.t(Q.opts[Q.sug]) }),
        el('em', { text: Q.sug === Q.ans ? I.ui('correct') : I.ui('wrong') })
      ]));
      right.appendChild(el('p', { class: 'sug-say', text: '"' + I.t(Q.say) + '"' }));
      const split = el('div', { class: 'sug-split' });
      if (r) right.appendChild(el('p', { class: 'muted small', text: I.ui('accRate') }));
      right.appendChild(split);
      if (r) {
        split.append(scBar(pct(r.sawStats.ok, r.sawStats.n), I.ui('sugSaw'), 'saw'), scBar(pct(r.notStats.ok, r.notStats.n), I.ui('sugNot'), 'not'));
      } else if (!S.room) split.appendChild(el('p', { class: 'muted', text: I.ui('handVote') }));
      right.appendChild(el('p', { class: 'note', text: I.t(Q.exp) }));
    }
    return {
      el: root,
      phase: function (p, initial) { phase = p; draw(!initial); },
      update: function (id) { if (id === st.id && upd) upd(); },
      revealed: function (id) { if (id.indexOf(st.id + ':') === 0 && phase && phase[0] === 'a') draw(false); }
    };
  };

  /* ---------- whose fault is it: event card, then responsibility points ---------- */
  VIEWS.alloc = function (st) {
    const root = el('section', { class: 'stage allocstage' });
    let phase = 'card';
    let first = !S.shown[st.id];
    function card() {
      const cr = C.CRISES.c1;
      const late = first && !!document.querySelector('.level');
      const c = el('div', { class: 'evcard' + (first ? ' flip' : '') + (late ? ' late' : '') }, [
        el('div', { class: 'ev-inner' }, [
          el('div', { class: 'ev-face ev-front paper notice' }, [
            el('div', { class: 'notice-kicker', text: I.ui('eventCard') }),
            el('h1', { text: I.t(cr.title) }),
            el('p', { text: I.t(cr.body) }),
            G.castCard('c1', C.CAST.c1.say, { cls: 'on-paper' })
          ]),
          el('div', { class: 'ev-face ev-back' }, [
            G.svg('svg', { viewBox: '0 0 24 24', class: 'ev-icon' }, [G.svg('path', { d: 'M12 3v2 M4.5 6.5l1.5 1.5 M19.5 6.5L18 8 M6 18v-5a6 6 0 0 1 12 0v5 M4 18h16v3H4z', fill: 'none', stroke: 'currentColor', 'stroke-width': 1.8, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' })]),
            el('b', { text: I.ui('eventCard') })
          ])
        ])
      ]);
      if (first) { first = false; S.shown[st.id] = true; save(); setTimeout(function () { sfx.play('alarm'); }, late ? 2300 : 200); }
      return c;
    }
    function bars(host, a) {
      const list = BarList(host, C.ACTORS.map(function (x) { return { label: I.t(x.t), cls: x.id === 'tool' ? 'tool' : '' }; }), { groups: true, big: true });
      const M = C.ACTORS.map(function (x) { return (a.mean || {})[x.id] || 0; });
      const MA = C.ACTORS.map(function (x) { return (((a.g || {}).a || {}).mean || {})[x.id] || 0; });
      const MI = C.ACTORS.map(function (x) { return (((a.g || {}).i || {}).mean || {})[x.id] || 0; });
      const sM = X.shares(M), sA = X.shares(MA), sI = X.shares(MI);
      C.ACTORS.forEach(function (x, i) {
        list.set(i, M[i], 100, MA[i], 100, MI[i], 100, X.fmt(sM[i]), [X.pc(sA[i]), X.pc(sI[i])]);
      });
      host.appendChild(nLine(a.n));
    }
    function draw() {
      X.clear(root);
      root.className = 'stage allocstage ph-' + phase;
      const a = phase === 'reveal' && S.reveal[st.id] ? S.reveal[st.id] : (S.agg[st.id] || { mean: {}, n: 0 });
      if (phase === 'card') { root.appendChild(card()); return; }
      const left = el('div', { class: 'alloc-left' });
      const right = el('div', { class: 'alloc-right' });
      root.append(left, right);
      if (phase === 'open') {
        left.appendChild(card());
        right.appendChild(el('h1', { text: I.ui('allocHelp') }));
        bars(right, a);
        if (!S.room) right.appendChild(el('p', { class: 'muted', text: I.ui('handVote') }));
        return;
      }
      left.appendChild(el('h1', { text: I.ui('blameTitle') }));
      bars(left, a);
      I.t(C.ALLOC_REVEAL).forEach(function (p, i) { right.appendChild(el('p', { class: i === 0 ? 'strong' : '', text: p })); });
      if (a.toolLow != null) right.appendChild(el('div', { class: 'acc-big small' }, [el('b', { text: X.pc(a.toolLow) }), el('span', { text: I.lang === 'en' ? ' gave the AI tool 5 points or fewer' : ' YZ aracına 5 ya da daha az puan verenlerin oranı' })]));
    }
    draw();
    return {
      el: root,
      update: function (id) { if (id === st.id && phase === 'open') draw(); },
      phase: function (p, initial) {
        phase = p;
        if (p === 'reveal' && !initial) sfx.play('chime');
        if (p === 'reveal' && S.live && !(initial && S.reveal[st.id])) S.live.send({ t: 'reveal', id: st.id, type: 'alloc', key: {} });
        draw();
      },
      revealed: function (id) { if (id === st.id) draw(); }
    };
  };

  /* ---------- six months later: the governance simulation ---------- */
  function measureLabel(id) { const m = C.GOV.measures.filter(function (x) { return x.id === id; })[0]; return m ? I.t(m.t) : id; }
  function govMatrix(host) {
    host.appendChild(el('h3', { text: I.lang === 'en' ? 'Which measure shaped which month' : 'Hangi önlem hangi ayı etkiledi' }));
    const tb = el('table', { class: 'govmatrix' });
    tb.appendChild(el('tr', null, [el('th')].concat(C.GOV.events.map(function (ev, m) { return el('th', { title: I.t(ev.h), text: String(m + 1) }); }))));
    C.GOV.measures.forEach(function (ms) {
      tb.appendChild(el('tr', null, [el('td', { class: 'gm-name', text: I.t(ms.t) })].concat(C.GOV.events.map(function (ev) {
        const c = ev.cases.filter(function (x) { return x.all.indexOf(ms.id) >= 0; })[0];
        return el('td', { class: 'gm-cell ' + (c ? c.tone : '') }, c ? el('i') : null);
      }))));
    });
    host.appendChild(tb);
    host.appendChild(el('p', { class: 'muted small', text: C.GOV.events.map(function (ev, m) { return (m + 1) + ' ' + I.t(ev.h); }).join('   ') }));
    const rv = S.reveal[GOV_ID];
    if (rv && rv.teamRuns) {
      ['m', 's'].forEach(function (tk) {
        const r = rv.teamRuns[tk];
        if (r && r.overall != null) host.appendChild(el('div', { class: 'gm-team t' + tk }, [el('b', { text: I.t(C.TEAMS[tk].label) }), el('span', { text: r.picks.map(measureLabel).join(', ') }), el('em', { text: String(r.overall) })]));
      });
    }
  }

  VIEWS.gov = function (st) {
    const root = el('section', { class: 'stage govstage' });
    let phase = 'open', drawn = null;
    const timers = [];
    function manual() { return (S.manual[st.id] = S.manual[st.id] || []); }
    function teamBar(tk, c, n) {
      return el('div', { class: 'gc-bar t' + tk }, [el('span', { class: 'gc-track' }, el('span', { class: 'gc-fill', style: { width: (n ? 100 * c / n : 0).toFixed(1) + '%' } })), el('em', { text: String(c) })]);
    }
    function drawOpen() {
      root.appendChild(el('div', { class: 'gov-head' }, [el('div', { class: 'kind', text: I.ui('govTitle') }), el('h1', { text: I.ui('govHelp') })]));
      const a = S.agg[st.id] || { n: 0, counts: {}, teams: { m: { n: 0, counts: {} }, s: { n: 0, counts: {} } } };
      const grid = el('div', { class: 'gov-grid' });
      C.GOV.measures.forEach(function (m) {
        const mp = manual();
        const on = !S.room && mp.indexOf(m.id) >= 0;
        grid.appendChild(el('div', { class: 'gcard' + (on ? ' on' : '') + (S.room ? '' : ' clickable'), onclick: S.room ? null : function () {
          const k = mp.indexOf(m.id);
          if (k >= 0) mp.splice(k, 1); else if (mp.length < C.GOV.pick) mp.push(m.id);
          save(); draw(false);
        } }, [
          el('b', { text: I.t(m.t) }), el('p', { text: I.t(m.d) }),
          S.room ? el('div', { class: 'gc-bars' }, [teamBar('m', (a.teams.m.counts || {})[m.id] || 0, a.teams.m.n), teamBar('s', (a.teams.s.counts || {})[m.id] || 0, a.teams.s.n)]) : null
        ]));
      });
      root.appendChild(grid);
      root.appendChild(S.room ? el('div', { class: 'gov-foot' }, [nLine(a.n), el('span', { class: 'gov-legend' }, ['m', 's'].map(function (tk) { return el('span', { class: 'gl t' + tk, text: I.t(C.TEAMS[tk].label) }); }))])
        : el('p', { class: 'muted', text: I.ui('govPickManual') }));
    }
    function runs() {
      if (!S.room) {
        const mp = manual();
        return mp.length === C.GOV.pick ? [{ key: 'room', label: I.lang === 'en' ? 'The room' : 'Salon', picks: mp.slice() }] : [];
      }
      const rv = S.reveal[st.id];
      const ag = (S.agg[st.id] || {}).teams || {};
      const out = [];
      ['m', 's'].forEach(function (tk) {
        const picks = rv && rv.teamRuns && rv.teamRuns[tk] ? rv.teamRuns[tk].picks : G.teamPicks((ag[tk] || {}).counts, (S.agg[st.id] || {}).counts);
        if (picks && picks.length === C.GOV.pick) out.push({ key: tk, label: I.t(C.TEAMS[tk].label), picks: picks });
      });
      return out;
    }
    function drawRun(animate) {
      const rs = runs();
      drawn = JSON.stringify(rs.map(function (r) { return r.picks; }));
      if (!rs.length) { root.appendChild(el('p', { class: 'muted', text: S.room ? '…' : I.ui('govPickManual') })); return; }
      const res = rs.map(function (r) { return G.govRun(r.picks); });
      const best = res.length > 1 && res[0].overall !== res[1].overall ? (res[0].overall > res[1].overall ? 0 : 1) : -1;
      const cols = el('div', { class: 'gov-cols n' + rs.length + (animate ? ' anim' : '') });
      root.appendChild(el('div', { class: 'gov-head' }, [el('div', { class: 'kind', text: I.ui('govTitle') })]));
      root.appendChild(cols);
      const labels = [I.ui('govTime'), I.ui('govInc'), I.ui('govTrust'), I.ui('govComp')];
      rs.forEach(function (r, j) {
        const R = res[j];
        const col = el('div', { class: 'gov-col t' + r.key + (j === best ? ' win' : '') });
        col.appendChild(el('div', { class: 'gov-colhead' }, [el('b', { text: r.label }), el('div', { class: 'gov-picks' }, r.picks.map(function (id) { return el('span', { text: measureLabel(id) }); }))]));
        C.GOV.events.forEach(function (ev, m) {
          const c = ev.cases[R.tl[m]];
          col.appendChild(el('div', { class: 'gov-row ' + c.tone, style: { '--m': String(m) } }, [
            el('span', { class: 'gov-m', text: I.ui('govMonth') + ' ' + (m + 1) }),
            el('span', { class: 'gov-ico', text: c.tone === 'good' ? '✓' : (c.tone === 'bad' ? '✗' : '!') }),
            el('div', { class: 'gov-txt' }, [el('b', { text: I.t(ev.h) }), el('span', { text: I.t(c.t) })])
          ]));
        });
        const ind = el('div', { class: 'gov-ind' });
        R.parts.forEach(function (p, k) {
          const extra = k === 0 ? '  ' + R.z + ' ' + I.ui('govHours') : (k === 1 ? '  ' + R.o : '');
          ind.appendChild(el('div', { class: 'gi-row' }, [el('span', { text: labels[k] + extra }), el('span', { class: 'gi-track' }, el('span', { class: 'gi-fill', style: { width: p + '%' } })), el('b', { text: String(p) })]));
        });
        ind.appendChild(el('div', { class: 'gov-overall' }, [el('span', { text: I.ui('govOverall') }), el('b', { text: String(R.overall) })]));
        col.appendChild(ind);
        cols.appendChild(col);
      });
      if (animate) {
        C.GOV.events.forEach(function (_, m) { timers.push(setTimeout(function () { sfx.play('pop'); }, 400 + 1100 * m)); });
        timers.push(setTimeout(function () { sfx.play('fanfare'); if (best >= 0) G.confetti(2400); }, 400 + 1100 * C.GOV.events.length + 300));
      }
    }
    function draw(animate) { timers.forEach(clearTimeout); timers.length = 0; X.clear(root); if (phase === 'open') drawOpen(); else drawRun(animate); }
    return {
      el: root,
      phase: function (p, initial) {
        phase = p;
        let animate = false;
        if (p === 'run') {
          if (S.live && !(initial && S.reveal[st.id])) S.live.send({ t: 'reveal', id: st.id, type: 'gov', key: { rules: G.govRules() } });
          animate = !S.shown[st.id + ':run'];
          S.shown[st.id + ':run'] = true;
          save();
        }
        draw(animate);
      },
      update: function (id) { if (id === st.id && phase === 'open') draw(false); },
      revealed: function (id) {
        if (id !== st.id || phase !== 'run') return;
        if (JSON.stringify(runs().map(function (r) { return r.picks; })) !== drawn) draw(false);
      },
      destroy: function () { timers.forEach(clearTimeout); }
    };
  };

  function demoWidget(side, scId) {
    const head = el('div', { class: 'demo-head' });
    const docHost = el('div', { class: 'demo-doc' });
    const panelHost = el('div', { class: 'demo-panel' });
    side.append(head, docHost, panelHost);
    let ctl = null;
    function run() {
      if (ctl) ctl.skip();
      X.clear(docHost); X.clear(panelHost); X.clear(head);
      const sc = K.get(scId);
      const params = { sc: scId, comp: [], tone: 'formal', temp: S.demo.temp, seed: S.demo.seed };
      head.appendChild(el('div', { class: 'demo-prompt mono', text: K.promptText(params, I.lang).split('\n')[0] }));
      head.appendChild(el('div', { class: 'demo-meta' }, [
        el('span', { text: I.ui('tempVote') + ' ' + S.demo.temp.toFixed(1).replace('.', I.lang === 'tr' ? ',' : '.') }),
        el('span', { text: I.ui('seed') + ' ' + S.demo.seed })
      ]));
      const rendered = K.render(K.plan(params), I.lang);
      const doc = new ui.DocView(rendered, { empty: true, compact: true });
      docHost.appendChild(doc.el);
      const panel = new ui.ProbPanel(panelHost);
      ctl = ui.stream(doc, rendered, panel, { ms: 90 });
      head.dataset.sc = sc.id;
    }
    run();
    return {
      key: function (k) {
        if (k === 't') { const ts = [0.2, 0.6, 1.0]; S.demo.temp = ts[(ts.indexOf(S.demo.temp) + 1) % ts.length]; S.demo.seed++; save(); run(); }
        if (k === 'n') { S.demo.seed++; save(); run(); }
        if (k === 's' && ctl) ctl.skip();
      },
      destroy: function () { if (ctl) ctl.skip(); }
    };
  }

  /* ---------- How generative AI writes: one concept per step ---------- */
  const HOW_TEMPS = [0.2, 0.6, 1.0];
  function howCands(temp) {
    const f = K.get('d0').focals.room;
    const pr = K.softmax(f.cands.map(function (c) { return c.l; }), K.effectiveT(temp));
    return f.cands.map(function (c, i) { return { v: I.t(c.v), p: pr[i] }; });
  }
  function howDraw(seed, temp) {
    const cands = howCands(temp);
    const r = K.rng(K.hash('how|' + seed))();
    return { r: r, i: K.pick(cands.map(function (c) { return c.p; }), r), cands: cands };
  }
  function howLine(word) {
    const t = I.t(C.LECTURES.l_how.context).split('{{room}}');
    return el('p', { class: 'how-line' }, [t[0], el('span', { class: 'how-blank' + (word ? ' filled' : ''), text: word || '?' }), t[1]]);
  }
  function howKV(k, v, hl) {
    return el('div', { class: 'how-kv' + (hl ? ' hl' : '') }, [el('span', { text: k }), el('b', { text: v })]);
  }
  function howBars(host, cands) {
    const list = el('div', { class: 'hbars' });
    host.appendChild(list);
    const rows = cands.map(function (c) {
      const fill = el('span', { class: 'hb-fill' });
      const val = el('span', { class: 'hb-val' });
      const row = el('div', { class: 'hb-row' }, [el('span', { class: 'hb-label', text: c.v }), el('span', { class: 'hb-track' }, fill), val]);
      list.appendChild(row);
      return { row: row, fill: fill, val: val };
    });
    function set(cs, chosen) {
      const sh = X.shares(cs.map(function (c) { return c.p; }));
      cs.forEach(function (c, i) {
        rows[i].fill.style.width = (c.p * 100).toFixed(1) + '%';
        rows[i].val.textContent = X.pc(sh[i]);
        rows[i].row.classList.toggle('chosen', chosen === i);
      });
    }
    rows.forEach(function (r, i) { r.val.textContent = X.pc(X.shares(cands.map(function (c) { return c.p; }))[i]); });
    requestAnimationFrame(function () { requestAnimationFrame(function () { set(cands); }); });
    return { set: set };
  }
  function howLoopDiagram() {
    const parts = C.UI.howLoop.map(function (x) { return I.t(x); });
    const row = [];
    parts.forEach(function (p, i) {
      if (i) row.push(el('span', { class: 'loop-arrow', 'aria-hidden': 'true', text: '→' }));
      row.push(el('span', { class: 'loop-node', text: p }));
    });
    return el('div', { class: 'how-loopdia' }, [el('div', { class: 'loop-row' }, row), el('div', { class: 'loop-back', 'aria-hidden': 'true' })]);
  }

  VIEWS.how = function (st) {
    const Lc = C.LECTURES[st.id];
    const steps = Lc.steps;
    const root = el('section', { class: 'stage howstage' });
    S.how = S.how || {};
    if (HOW_TEMPS.indexOf(S.how.temp) < 0) S.how.temp = 1.0;
    if (!(S.how.seed >= 1)) S.how.seed = 1;
    let phase = steps[0].id, sub = null;
    const VIS = {
      ctx: function (vis, text) {
        text.appendChild(G.castCard('kalem', C.CAST.kalem.lines.hello));
        vis.append(
          el('div', { class: 'how-ctx' }, [
            el('span', { class: 'how-ctx-label', text: I.ui('howContext') }),
            el('div', { class: 'how-card' }, [el('span', { class: 'how-card-k', text: I.ui('howPrompt') }), el('p', { class: 'mono', text: I.t(K.get('d0').prompt) })]),
            el('div', { class: 'how-plus', 'aria-hidden': 'true', text: '+' }),
            el('div', { class: 'how-card' }, [el('span', { class: 'how-card-k', text: I.ui('howSoFar') }), el('p', { class: 'how-sofar' }, [I.t(Lc.sofar), el('span', { class: 'caret' })])])
          ]),
          el('div', { class: 'how-arrow', 'aria-hidden': 'true' }),
          el('div', { class: 'how-model' }, [G.face(C.CAST.kalem.look, '#a7adb3', 'how-face'), el('div', null, [el('b', { text: I.ui('howModel') }), el('span', { text: I.t(C.CAST.kalem.name) })])]),
          el('div', { class: 'how-arrow', 'aria-hidden': 'true' }),
          el('div', { class: 'how-nexttok' }, [el('span', { text: I.ui('howNext') }), el('b', { text: '?' })])
        );
      },
      tok: function (vis) {
        const words = I.t(Lc.tokens);
        let n = 0;
        const line = el('div', { class: 'tok-line' }, words.map(function (w) {
          return el('span', { class: 'tok-word' }, w.map(function (t) {
            const k = n++;
            return el('span', { class: 'tok', style: { animationDelay: (k * 70) + 'ms' } }, [el('b', { text: t }), el('i', { text: String(K.hash('tok|' + t) % 50000 + 100) })]);
          }));
        }));
        vis.append(
          el('div', { class: 'tok-head' }, [el('span', { class: 'tok-n', text: I.ui('howTokCount').replace('{n}', String(n)) }), el('span', { class: 'tok-idlab', text: I.ui('howTokIds') })]),
          line,
          el('p', { class: 'muted small', text: I.ui('howTokNote') })
        );
      },
      prob: function (vis) {
        vis.appendChild(howLine(null));
        vis.appendChild(el('h3', { text: I.ui('howCands') }));
        howBars(vis, howCands(1.0));
      },
      temp: function (vis) {
        const pills = el('div', { class: 'how-pills' });
        const top = el('p', { class: 'how-top-share' });
        vis.append(howLine(null), pills);
        const bars = howBars(vis, howCands(S.how.temp));
        vis.append(top, el('p', { class: 'muted small', text: I.ui('howTempKey') }));
        function upd(first) {
          X.clear(pills);
          pills.appendChild(el('span', { text: I.ui('tempVote') }));
          HOW_TEMPS.forEach(function (t) {
            pills.appendChild(el('button', { type: 'button', class: 'how-pill' + (t === S.how.temp ? ' on' : ''), onclick: function () { S.how.temp = t; save(); upd(); }, text: X.num(t, 1) }));
          });
          const cs = howCands(S.how.temp);
          if (!first) bars.set(cs);
          X.clear(top);
          top.append(I.ui('howTop') + ': ', el('b', { text: X.pc(X.shares(cs.map(function (c) { return c.p; }))[0]) }));
        }
        upd(true);
        return { key: function (k) { if (k === 't') { S.how.temp = HOW_TEMPS[(HOW_TEMPS.indexOf(S.how.temp) + HOW_TEMPS.length - 1) % HOW_TEMPS.length]; save(); upd(); } } };
      },
      seed: function (vis) {
        const line = el('div');
        const strip = el('div', { class: 'draw-strip' });
        const needle = el('div', { class: 'draw-needle', 'aria-hidden': 'true' });
        const read = el('div', { class: 'draw-read' });
        const hist = el('ol', { class: 'draw-hist' });
        vis.append(line, el('h3', { text: I.ui('howDraw') }), el('div', { class: 'draw-wrap' }, [strip, needle]),
          el('div', { class: 'draw-scale' }, [el('span', { text: '0' }), el('span', { text: X.num(0.5, 1) }), el('span', { text: '1' })]),
          read, el('h3', { text: I.ui('howHistory') }), hist, el('p', { class: 'muted small', text: I.ui('howSeedKey') }));
        function upd() {
          const d = howDraw(S.how.seed, S.how.temp);
          X.clear(line); line.appendChild(howLine(d.cands[d.i].v));
          X.clear(strip);
          d.cands.forEach(function (c, i) {
            strip.appendChild(el('div', { class: 'draw-seg' + (i === d.i ? ' chosen' : ''), style: { flexGrow: String(c.p) } }, el('span', { text: c.v })));
          });
          needle.style.left = (d.r * 100).toFixed(2) + '%';
          X.clear(read);
          read.append(howKV(I.ui('seed'), String(S.how.seed)), howKV(I.ui('tempVote'), X.num(S.how.temp, 1)),
            howKV(I.ui('howDrawn'), X.num(d.r, 2)), howKV(I.ui('howChosen'), d.cands[d.i].v, true));
          X.clear(hist);
          for (let s0 = Math.max(1, S.how.seed - 5); s0 <= S.how.seed; s0++) {
            const h = howDraw(s0, S.how.temp);
            hist.appendChild(el('li', { class: s0 === S.how.seed ? 'cur' : '', text: I.ui('seed') + ' ' + s0 + ': ' + h.cands[h.i].v }));
          }
        }
        upd();
        return { key: function (k) { if (k === 'n') { S.how.seed++; save(); upd(); } } };
      },
      loop: function (vis, text) {
        text.appendChild(howLoopDiagram());
        return demoWidget(vis, Lc.widget.sc);
      }
    };
    function draw() {
      if (sub && sub.destroy) sub.destroy();
      sub = null;
      X.clear(root);
      let k = -1;
      steps.forEach(function (s, i) { if (s.id === phase) k = i; });
      if (k < 0) k = 0;
      const step = steps[k];
      root.appendChild(el('div', { class: 'how-top' }, [
        el('h1', { text: I.t(Lc.title) }),
        el('ol', { class: 'how-strip', 'aria-label': I.ui('howPipeline') }, steps.map(function (s, i) {
          return el('li', { class: i < k ? 'done' : (i === k ? 'now' : '') }, [el('b', { text: String(i + 1) }), el('span', { text: I.t(s.name) })]);
        }))
      ]));
      const text = el('div', { class: 'how-text' }, [
        el('h2', { text: I.t(step.h) }),
        el('p', { class: 'how-def', text: I.t(step.p) }),
        el('p', { class: 'how-note', text: I.t(step.note) })
      ]);
      const vis = el('div', { class: 'how-vis how-step-' + step.id });
      root.appendChild(el('div', { class: 'how-body' }, [text, vis]));
      sub = VIS[step.id](vis, text) || null;
    }
    draw();
    return {
      el: root,
      phase: function (p) { phase = p || steps[0].id; draw(); },
      key: function (k) { if (sub && sub.key) sub.key(k); },
      destroy: function () { if (sub && sub.destroy) sub.destroy(); }
    };
  };

  /* ---------- Five seed values: all together, one by one, then compared ---------- */
  VIEWS.seeds = function (st) {
    const root = el('section', { class: 'stage seedsstage' });
    let phase = 'show';
    function base() {
      const b = { sc: 's1', comp: ['cite'], tone: 'formal', temp: 0.7, seed: X.seedFor(S.room, st.id) };
      if (S.seedsTemp[st.id] != null) b.temp = S.seedsTemp[st.id];
      return b;
    }
    function draw() {
      X.clear(root);
      const b = base();
      const vs = ui.seedVersions(b);
      const k = /^v\d$/.test(phase) ? Number(phase.slice(1)) : -1;
      root.appendChild(el('div', { class: 'seeds-head' }, [
        el('h1', { text: I.ui('seedsTitle') }),
        el('div', { class: 'demo-meta' }, [el('span', { text: I.ui('tempVote') + ' ' + X.num(b.temp, 1) }), el('span', { class: 'muted', text: I.lang === 'en' ? 'T changes the temperature' : 'T tuşu sıcaklığı değiştirir' })])
      ]));
      if (phase === 'sum') {
        root.appendChild(el('h2', { class: 'sv-sumtitle', text: I.ui('seedsSum') }));
        root.appendChild(ui.seedTable(vs));
        root.appendChild(el('p', { class: 'note', text: I.ui('seedsNote') }));
      } else if (k >= 0) {
        root.appendChild(ui.seedFocus(vs, k));
        root.appendChild(el('div', { class: 'sv-nav' }, vs.map(function (v) {
          return el('button', { type: 'button', class: 'sv-dot' + (v.i === k ? ' on' : ''), onclick: function () { setPhase('v' + v.i); }, text: String(v.i + 1) });
        }).concat([el('span', { class: 'muted small', text: I.ui('seedsNav') })])));
      } else {
        root.appendChild(ui.seedGrid(vs, function (i) { setPhase('v' + i); }));
        const total = vs.reduce(function (a, v) { return a + v.diff; }, 0);
        root.appendChild(el('p', { class: 'note', text: I.ui('seedsNote') + '  ' + total + ' ' + I.ui('differs') + '.' }));
      }
    }
    draw();
    return {
      el: root,
      phase: function (p) { phase = p || 'show'; draw(); },
      key: function (k) {
        if (k === 't') {
          const ts = [0.7, 0.1, 0.5, 0.9];
          const cur0 = S.seedsTemp[st.id] != null ? S.seedsTemp[st.id] : 0.7;
          S.seedsTemp[st.id] = ts[(ts.indexOf(cur0) + 1) % ts.length];
          save(); draw();
        }
        if (/^[1-5]$/.test(k)) setPhase('v' + (Number(k) - 1));
      }
    };
  };

  VIEWS.break = function (st) {
    const root = el('section', { class: 'stage breakstage' });
    const clock = el('div', { class: 'break-clock' });
    const lb = el('div', { class: 'lbhost' });
    const race = el('div', { class: 'racehost' });
    root.append(el('div', { class: 'break-left' }, [el('h1', { text: I.ui('breakTitle') }), clock]), el('div', { class: 'break-right' }, [lb, race]));
    const end = S.stageStart + st.min * 60000;
    function tick() {
      const left = Math.max(0, end - Date.now());
      clock.textContent = String(Math.floor(left / 60000)).padStart(2, '0') + ':' + String(Math.floor(left / 1000) % 60).padStart(2, '0');
    }
    function summary() { leaderboard(lb, S.summary, 8); X.clear(race); race.appendChild(G.tug(S.summary && S.summary.teams)); }
    tick(); summary();
    const t1 = setInterval(tick, 1000);
    const t2 = setInterval(function () { if (S.live) S.live.send({ t: 'summary' }, true); }, 4000);
    if (S.live) S.live.send({ t: 'summary' }, true);
    return { el: root, summary: summary, destroy: function () { clearInterval(t1); clearInterval(t2); } };
  };

  VIEWS.results = function (st) {
    const root = el('section', { class: 'stage resultsstage' });
    const pod = el('div', { class: 'res-pod' });
    const lb = el('div', { class: 'lbhost' });
    const race = el('div', { class: 'racehost' });
    const prof = el('div', { class: 'profhost' });
    root.append(el('div', { class: 'res-left' }, [pod, race]), el('div', { class: 'res-right' }, [lb, prof]));
    let first = !S.shown[st.id];
    function summary() {
      const sm = S.summary && S.summary.board === st.id ? S.summary : null;
      if (!sm) return;
      X.clear(pod);
      pod.appendChild(G.podium(sm.top.slice(0, 3), { big: true }));
      X.clear(lb);
      lb.appendChild(el('h3', { text: I.ui('leaderboard') }));
      lb.appendChild(rankRows(sm.top.slice(3, 10), 4));
      X.clear(race);
      race.appendChild(G.tug(sm.teams));
      race.appendChild(rolePanel(sm.groups));
      X.clear(prof);
      prof.appendChild(el('h3', { text: I.ui('profiles') }));
      const p = sm.profiles || {};
      const tot = Math.max(1, sum(Object.keys(p).map(function (k) { return p[k]; })));
      const bl = BarList(prof, Object.keys(C.PROFILES).map(function (k) { return { label: I.t(C.PROFILES[k].t), cls: 'pf-' + k }; }));
      const pShares = X.shares(Object.keys(C.PROFILES).map(function (k) { return p[k] || 0; }));
      Object.keys(C.PROFILES).forEach(function (k, i) { bl.set(i, p[k] || 0, tot, 0, 0, 0, 0, X.pc(pShares[i])); });
      if (first) { first = false; S.shown[st.id] = true; save(); sfx.play('fanfare'); setTimeout(function () { G.confetti(3200); }, 900); }
    }
    if (!S.room) root.appendChild(el('p', { class: 'muted', text: I.ui('offline') }));
    const ask = function () { if (S.live) S.live.send({ t: 'summary', board: st.id }, true); };
    const t = setInterval(ask, 3000);
    ask();
    return { el: root, summary: summary, destroy: function () { clearInterval(t); } };
  };

  VIEWS.end = function () {
    const root = el('section', { class: 'stage endstage' });
    root.appendChild(el('div', { class: 'end-main' }, [
      coverHost(),
      el('h1', { text: I.ui('thanks') }),
      el('p', { class: 'cover-tag', text: I.t(C.APP.tagline) }),
      coverWho(true)
    ]));
    root.appendChild(el('div', { class: 'cover-side' }, [ui.devMark(), el('div', { class: 'joincard paper' }, [
      X.qrSvg(C.APP.repo, 'qr'),
      el('div', { class: 'jc-hint', text: I.ui('sourceCode') }),
      el('div', { class: 'jc-url', text: C.APP.repo.replace('https://', '') })
    ]), el('button', { type: 'button', class: 'btn ghost end-btn', onclick: endSession, text: I.ui('endSession') })]));
    return { el: root };
  };

  /* ------------------------------------------------------------------ */
  /* boot                                                                */
  /* ------------------------------------------------------------------ */
  async function boot() {
    chrome();
    const q = new URLSearchParams(location.search);
    let saved = q.get('new') ? null : X.store('karar.presenter');
    if (!q.get('offline')) {
      try {
        if (saved && Date.now() - saved.ts < 9 * 3600e3) {
          const info = await X.api('/api/rooms/' + saved.room);
          if (!info.exists) saved = null;
        } else saved = null;
        if (!saved) {
          const r = await X.api('/api/rooms', 'POST');
          saved = { room: r.room, key: r.key, ts: Date.now() };
          X.store('karar.presenter', saved);
        }
        S.room = saved.room;
        S.key = saved.key;
      } catch (e) {
        S.room = null;
      }
    }
    const local = X.store('karar.state.' + (S.room || 'offline'));
    if (local) { restore(local); S.restoredLocal = true; }
    if (S.room) {
      S.live = new X.Live({
        role: 'presenter', room: S.room, key: S.key, onMessage: onMsg,
        onState: function (s) { S.online = s === 'online'; renderStatus(); if (S.online) push(); }
      });
      S.live.connect();
    }
    go(S.idx);
    setInterval(renderStatus, 10000);
    setInterval(timerLoop, 200);
  }
  boot();
})();
