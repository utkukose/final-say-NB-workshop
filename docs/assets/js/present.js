/* Presenter screen: runs the two-hour flow on the projector and shows the room's live data. */
(function () {
  'use strict';
  const X = window.KARAR, C = X.C, K = X.K, I = X.I, el = X.el, ui = X.ui, G = X.game, sfx = X.sfx;
  const L = C.L;
  I.init();

  const STAGES = C.STAGES;
  const PHASES = {
    cover: ['show'], join: ['show'], lecture: ['show'], break: ['show'], end: ['show'], results: ['show'],
    poll: ['open'], slider: ['open'], crisis: ['open', 'reveal'], cards: ['open', 'reveal'], mask: ['open', 'reveal'],
    alloc: ['open', 'reveal'], case: ['brief', 'vote', 'prompt', 'gen', 'hunt', 'reveal'], seeds: ['show', 'reveal'],
    board: ['show'], wheel: [], quiz: ['intro']
  };
  C.WHEEL.forEach(function (_, r) { PHASES.wheel.push('bet' + r, 'spin' + r); });
  C.QUIZ.forEach(function (_, i) { PHASES.quiz.push('q' + i, 'a' + i); });
  const NAMES = {
    join: L('Katılım', 'Joining'), poll: L('Salon nabzı', 'Room pulse'), slider: L('Güven termometresi', 'Trust thermometer'),
    cards: L('Görev haritası', 'Task map'), seeds: L('Aynı istem, farklı çıktı', 'Same prompt, different outputs'),
    break: L('Ara', 'Break'), mask: L('Göndermeden önce maskeleme', 'Masking before sending'),
    alloc: L('Sorumluluk paylaşımı', 'Sharing responsibility'), results: L('Sonuçlar', 'Results'), end: L('Teşekkürler', 'Thank you'),
    wheel: C.UI.wheelTitle, quiz: C.UI.quizTitle, board: C.UI.standings
  };
  const PHASE_NAMES = {
    brief: L('Görev', 'Task'), vote: L('İstemi birlikte kuralım', 'Build the prompt together'), prompt: L('İstem hazır', 'Prompt ready'),
    gen: L('Kalem metni yazmakta', 'Kalem writes'), hunt: L('Hata avı ve karar', 'Error hunt and decision'), reveal: L('Açıklama', 'Reveal')
  };
  const ZONES = [C.UI.zone1, C.UI.zone2, C.UI.zone3];
  const CAT_LABEL = {
    direct: L('Doğrudan tanımlayıcı', 'Direct identifier'), special: L('Özel nitelikli veri', 'Special category data'),
    indirect: L('Dolaylı tanımlayıcı', 'Indirect identifier')
  };
  const DEC = ['sign', 'edit', 'reject', 'expert'];
  const DEC_LABEL = { sign: C.UI.dSign, edit: C.UI.dEdit, reject: C.UI.dReject, expert: C.UI.dExpert };

  const S = {
    room: null, key: null, live: null, online: false, idx: 0, phase: {}, agg: {}, reveal: {},
    roster: { n: 0, a: 0, i: 0, online: 0 }, cases: {}, manual: {}, joined: [], summary: null,
    stageStart: Date.now(), demo: { seed: 1, temp: 0.6 }, seedsTemp: {}, timers: {}, pawns: [], shown: {}
  };
  let view = null;
  const $ = {};

  function cur() { return STAGES[S.idx]; }
  function stageName(st) {
    if (st.type === 'cover') return I.t(C.APP.title);
    if (st.type === 'lecture') return I.t(C.LECTURES[st.id].title);
    if (st.type === 'case') return I.t(K.get(st.sc).title);
    if (st.type === 'crisis') return I.t(C.CRISES[crisisId()].title);
    if (st.type === 'poll' || st.type === 'slider') return I.t(NAMES[st.type]);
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
    const head = el('header', { class: 'bar' }, [
      el('div', { class: 'brand' }, [ui.logo('logo'), $.brandName]),
      el('div', { class: 'where' }, [$.sec, $.title]),
      el('div', { class: 'status' }, [
        el('span', { class: 'st-live' }, [$.dot, $.liveTxt]),
        el('span', { class: 'st-people' }, [$.count, $.split]),
        $.roomTxt, $.snd, $.clock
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
    if (st.type === 'case') title += ': ' + I.t(PHASE_NAMES[S.phase[st.id]] || L('', ''));
    $.title.textContent = title;
    renderStatus();
    renderProgress();
  }

  function renderStatus() {
    $.dot.className = 'live-dot ' + (S.online ? 'on' : (S.room ? 'wait' : 'off'));
    $.liveTxt.textContent = S.online ? I.ui('online') : (S.room ? I.ui('reconnecting').split(';')[0] : I.ui('offline'));
    $.count.textContent = S.room ? X.fmt(S.roster.n) + ' ' + I.ui('participants') : '';
    $.split.textContent = S.room && S.roster.n ? I.t(C.GROUPS.a.short) + ' ' + S.roster.a + '  ' + I.t(C.GROUPS.i.short) + ' ' + S.roster.i : '';
    $.roomTxt.textContent = S.room ? I.ui('room') + ' ' + S.room : '';
    $.snd.textContent = sfx.muted() ? I.ui('soundOff') : '';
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
      case 'poll': return { n: C.POLLS[st.id].opts.length };
      case 'slider': return st.ref ? { ref: st.ref } : {};
      case 'cards': return { ids: C.CARDS.map(function (c) { return c.id; }) };
      case 'case': {
        const cs = S.cases[st.id] || {};
        const sc = K.get(st.sc);
        return { sc: st.sc, comps: sc.components.map(function (c) { return c.id; }), params: cs.params || null, hash: cs.hash || null };
      }
      case 'mask': return { n: C.MASK.chips.length };
      case 'crisis': return { n: C.POLLS.p_crisis.opts.length, crisis: crisisId() };
      case 'alloc': return { actors: C.ACTORS.map(function (a) { return a.id; }), crisis: crisisId() };
      case 'lecture': return { lecture: st.id };
      case 'wheel': return { r: Number(String(S.phase[st.id] || '').replace(/\D/g, '')) || 0 };
      case 'quiz': return { i: Number(String(S.phase[st.id] || '').replace(/\D/g, '')) || 0, n: C.QUIZ.length };
      default: return {};
    }
  }
  function push() {
    if (!S.live) return;
    const st = cur();
    S.live.send({ t: 'stage', stage: { id: st.id, type: st.type, phase: S.phase[st.id], pub: pubFor(st) } });
    if (view && view.needs) S.live.send({ t: 'need', ids: view.needs });
    syncTimer();
  }

  /* ---------- answer windows ---------- */
  function timedKey(st, ph) {
    if (!st || !ph) return null;
    if (st.type === 'case') return ph === 'vote' ? 'case:vote' : (ph === 'hunt' ? 'case:hunt' : null);
    if (st.type === 'wheel') return ph.indexOf('bet') === 0 ? 'wheel:bet' : null;
    if (st.type === 'quiz') return /^q\d/.test(ph) ? 'quiz:q' : null;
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
  function need(ids) { if (S.live) S.live.send({ t: 'need', ids: ids }); }

  let saveTimer = null;
  function snapshot() {
    const cases = {};
    Object.keys(S.cases).forEach(function (k) { cases[k] = { params: S.cases[k].params, hash: S.cases[k].hash, sc: S.cases[k].sc, flawCount: S.cases[k].flawCount }; });
    return { idx: S.idx, phase: S.phase, cases: cases, reveal: S.reveal, manual: S.manual, demo: S.demo, seedsTemp: S.seedsTemp, timers: S.timers, shown: S.shown };
  }
  function save() {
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
      ['→  Space  PageDown', L('İleri', 'Forward')], ['←  PageUp', L('Önceki etkinlik', 'Previous activity')],
      ['Shift + ←', L('Bir adım geri', 'One phase back')], ['S', L('Akışı hızla tamamla', 'Finish streaming')],
      ['T', L('Sıcaklığı değiştir', 'Change temperature')], ['N', L('Yeni seed değeri', 'New seed value')],
      ['1–5', L('Senaryo seç (görev adımında)', 'Choose scenario (task step)')], ['C', L('Karşılaştırma: Talimatlar farklı olsaydı', 'Compare: different instructions')], ['L', L('Dil', 'Language')],
      ['+', L('Süreye 15 saniye ekle', 'Add 15 seconds')], ['M', L('Sesi aç ya da kapat', 'Sound on or off')],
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
    if (k === 'ArrowRight' || k === 'PageDown' || k === ' ' || k === 'Enter') { e.preventDefault(); next(); }
    else if (k === 'ArrowLeft' || k === 'PageUp') { e.preventDefault(); if (e.shiftKey) phaseBack(); else prev(); }
    else if (k === 'Escape') hideOverlay();
    else if (k === 'l' || k === 'L') I.set(I.lang === 'tr' ? 'en' : 'tr');
    else if (k === 'f' || k === 'F') fullscreen();
    else if (k === 'q' || k === 'Q') showQR();
    else if (k === 'h' || k === 'H' || k === '?') showHelp();
    else if (k === 'x' || k === 'X') resetSession();
    else if (k === '+' || k === '=') extendTimer();
    else if (k === 'm' || k === 'M') toggleSound();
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
      set: function (i, v, tot, va, ta, vi, ti, label) {
        const r = rows[i];
        const p = tot ? v / tot : 0;
        r.fill.style.width = (p * 100).toFixed(1) + '%';
        r.val.textContent = label != null ? label : (tot ? X.pc(Math.round(p * 100)) : '');
        if (opts.groups) {
          r.ga.style.width = (ta ? 100 * va / ta : 0).toFixed(1) + '%';
          r.gi.style.width = (ti ? 100 * vi / ti : 0).toFixed(1) + '%';
          r.gav.textContent = ta ? X.pc(Math.round(100 * va / ta)) : '';
          r.giv.textContent = ti ? X.pc(Math.round(100 * vi / ti)) : '';
        }
      }
    };
  }
  function sum(a) { return (a || []).reduce(function (x, y) { return x + y; }, 0); }
  function nLine(n) { return el('div', { class: 'nline', text: X.fmt(n || 0) + ' ' + I.ui('votes') }); }

  function pollChart(host, pollId, compact, pollKey) {
    const P = C.POLLS[pollKey || pollId];
    const box = el('div', { class: 'pollbox' + (compact ? ' compact' : '') });
    if (compact) box.appendChild(el('h3', { text: I.t(P.q) }));
    const list = el('div', { class: 'bars' });
    box.appendChild(list);
    const n = nLine(0);
    box.appendChild(n);
    host.appendChild(box);
    const bars = BarList(list, P.opts.map(function (o) { return { label: I.t(o) }; }), { groups: !compact, big: !compact });
    function update() {
      const a = S.agg[pollId];
      if (!a) return;
      const ga = a.g ? a.g.a : [], gi = a.g ? a.g.i : [];
      const ta = sum(ga), ti = sum(gi);
      P.opts.forEach(function (_, i) { bars.set(i, a.counts[i] || 0, a.n, ga[i] || 0, ta, gi[i] || 0, ti); });
      n.textContent = X.fmt(a.n) + ' ' + I.ui('votes');
    }
    update();
    return update;
  }

  function crisisId() {
    const signedFlawed = function (id) {
      const r = S.reveal[id];
      const dec = r && r.majority ? r.majority : S.manual[id + ':d'];
      const fl = r && r.flawed ? r.flawed.length : (S.cases[id] && S.cases[id].flawCount);
      return dec === 'sign' && fl > 0;
    };
    if (signedFlawed('case2')) return 'c2';
    if (signedFlawed('case1')) return 'c1';
    return 'c3';
  }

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
  function rolePanel(groups) {
    const box = el('div', { class: 'roles' }, [el('h3', { text: I.ui('rolesTitle') })]);
    if (!X.rolesOK() || !groups) { box.appendChild(el('p', { class: 'muted small', text: I.ui('rolesHidden') })); return box; }
    ['a', 'i'].forEach(function (k) {
      const g = groups[k] || {};
      box.appendChild(el('div', { class: 'role-row g' + k }, [
        el('b', { text: I.t(C.GROUPS[k].label) }),
        el('span', { text: (g.avg != null ? X.num(g.avg, 1) : '–') + ' ' + I.ui('avgPts') }),
        el('span', { text: (g.catch != null ? X.pc(g.catch) : '–') + ' ' + I.ui('caughtShort') })
      ]));
    });
    return box;
  }
  function leaderboard(host, summary, limit) {
    X.clear(host);
    host.appendChild(el('h3', { text: I.ui('leaderboard') }));
    host.appendChild(rankRows(((summary && summary.top) || []).slice(0, limit || 10), 1));
  }

  function groupRace(host, summary) {
    X.clear(host);
    host.appendChild(el('h3', { text: I.ui('groupRace') }));
    const g = (summary && summary.groups) || {};
    const ga = g.a || {}, gi = g.i || {};
    const maxAvg = Math.max(1, ga.avg || 0, gi.avg || 0);
    [['a', ga], ['i', gi]].forEach(function (x) {
      const k = x[0], v = x[1];
      host.appendChild(el('div', { class: 'race g' + k }, [
        el('div', { class: 'race-head' }, [el('b', { text: I.t(C.GROUPS[k].label) }), el('span', { text: (v.n || 0) + ' ' + I.ui('participants') })]),
        el('div', { class: 'race-track' }, el('span', { class: 'race-fill', style: { width: (100 * (v.avg || 0) / maxAvg).toFixed(1) + '%' } })),
        el('div', { class: 'race-meta' }, [
          el('span', { text: (I.lang === 'en' ? 'Average score ' : 'Ortalama puan ') + (v.avg != null ? X.fmt(v.avg) : '–') }),
          el('span', { text: (I.lang === 'en' ? 'Errors caught ' : 'Yakalanan hata ') + (v.catch != null ? X.pc(v.catch) : '–') })
        ])
      ]));
    });
  }

  /* ------------------------------------------------------------------ */
  /* views                                                               */
  /* ------------------------------------------------------------------ */
  const VIEWS = {};

  VIEWS.cover = function () {
    const root = el('section', { class: 'stage cover' });
    root.appendChild(el('div', { class: 'cover-main' }, [
      el('div', { class: 'cover-mark' }, [ui.logo('logo big'), el('span', { class: 'cover-app', text: I.t(C.APP.name) })]),
      el('h1', { class: 'cover-title', text: I.t(C.APP.title) }),
      el('p', { class: 'cover-sub', text: I.t(C.APP.subtitle) }),
      el('p', { class: 'cover-tag', text: I.t(C.APP.tagline) }),
      el('div', { class: 'cover-who' }, [
        el('b', { text: C.APP.presenter }), el('span', { text: C.APP.email }), el('span', { text: 'ORCID ' + C.APP.orcid })
      ])
    ]));
    root.appendChild(joinCard(false));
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

  VIEWS.poll = function (st) {
    const P = C.POLLS[st.id];
    const root = el('section', { class: 'stage pollstage' });
    root.appendChild(el('h1', { class: 'q', text: I.t(P.q) }));
    const host = el('div', { class: 'poll-host' });
    root.appendChild(host);
    if (!S.room) { root.appendChild(el('p', { class: 'muted', text: I.ui('handVote') })); }
    const up = pollChart(host, st.id, false);
    return { el: root, update: function (id) { if (id === st.id) up(); } };
  };

  VIEWS.slider = function (st) {
    const root = el('section', { class: 'stage sliderstage' });
    root.appendChild(el('h1', { class: 'q', text: I.t(C.TRUST.q) }));
    const chart = el('div', { class: 'hist' });
    const means = el('div', { class: 'means' });
    root.appendChild(chart);
    root.appendChild(el('div', { class: 'hist-axis' }, [el('span', { text: I.t(C.TRUST.lo) }), el('span', { text: I.t(C.TRUST.hi) })]));
    root.appendChild(means);
    if (st.ref) root.appendChild(el('p', { class: 'note', text: I.t(C.TRUST.note) }));
    function update() {
      const a = S.agg[st.id] || { hist: [], n: 0, g: { a: {}, i: {} } };
      const r = st.ref ? (a.ref || { hist: [] }) : null;
      const max = Math.max(1, Math.max.apply(null, (a.hist || [0]).concat(r ? r.hist || [0] : [0])));
      X.clear(chart);
      for (let i = 0; i < 10; i++) {
        const col = el('div', { class: 'hcol' });
        if (r) col.appendChild(el('span', { class: 'hb-pre', style: { height: (100 * (r.hist[i] || 0) / max) + '%' }, title: String(r.hist[i] || 0) }));
        col.appendChild(el('span', { class: 'hb-now', style: { height: (100 * ((a.hist || [])[i] || 0) / max) + '%' }, title: String((a.hist || [])[i] || 0) }));
        col.appendChild(el('em', { text: i * 10 + '–' + (i * 10 + 10) }));
        chart.appendChild(col);
      }
      X.clear(means);
      if (r) {
        means.appendChild(el('div', { class: 'mean pre' }, [el('span', { text: I.ui('before') }), el('b', { text: r.mean != null ? X.fmt(r.mean) : '–' })]));
        means.appendChild(el('div', { class: 'mean now' }, [el('span', { text: I.ui('after') }), el('b', { text: a.mean != null ? X.fmt(a.mean) : '–' })]));
      } else {
        means.appendChild(el('div', { class: 'mean now' }, [el('span', { text: I.ui('mean') }), el('b', { text: a.mean != null ? X.fmt(a.mean) : '–' })]));
      }
      if (X.rolesOK()) ['a', 'i'].forEach(function (k) {
        const g = (a.g || {})[k] || {};
        means.appendChild(el('div', { class: 'mean g' + k }, [el('span', { text: I.t(C.GROUPS[k].short) }), el('b', { text: g.mean != null ? X.fmt(g.mean) : '–' })]));
      });
      means.appendChild(el('div', { class: 'mean n' }, [el('span', { text: I.ui('votes') }), el('b', { text: X.fmt(a.n || 0) })]));
    }
    update();
    return { el: root, update: function (id) { if (id === st.id) update(); } };
  };

  VIEWS.lecture = function (st) {
    const Lc = C.LECTURES[st.id];
    const root = el('section', { class: 'stage lecture' + (Lc.widget ? ' with-widget' : '') });
    const text = el('div', { class: 'lec-text' });
    text.appendChild(el('h1', { text: I.t(Lc.title) }));
    if (st.id === 'l_how') text.appendChild(G.castCard('kalem', C.CAST.kalem.lines.hello));
    (Lc.body || []).forEach(function (b) { text.appendChild(el('p', { text: I.t(b) })); });
    if (Lc.tiles) {
      text.appendChild(el('div', { class: 'tiles' }, Lc.tiles.map(function (t) {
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
      if (w.kind === 'polls') {
        const ups = w.refs.map(function (r) { return pollChart(side, r, true); });
        v.needs = w.refs;
        v.update = function () { ups.forEach(function (u) { u(); }); };
        need(w.refs);
      }
      if (w.kind === 'cards') {
        v.needs = ['cards'];
        need(['cards']);
        const up = function () { disputed(side); };
        up();
        v.update = up;
      }
    }
    return v;
  };

  function disputed(side) {
    X.clear(side);
    side.appendChild(el('h3', { text: I.lang === 'en' ? 'Where the room split' : 'Salonun ayrıştığı işler' }));
    const a = S.agg.cards;
    if (!a || !a.n) { side.appendChild(el('p', { class: 'muted', text: '…' })); return; }
    const ent = C.CARDS.map(function (c) {
      const z = a.cards[c.id] || [0, 0, 0];
      const t = sum(z) || 1;
      let h = 0;
      z.forEach(function (x) { const p = x / t; if (p > 0) h -= p * Math.log(p); });
      return { c: c, z: z, t: t, h: h };
    }).sort(function (x, y) { return y.h - x.h; }).slice(0, 4);
    ent.forEach(function (e) {
      side.appendChild(el('div', { class: 'mini-card' }, [
        el('p', { text: I.t(e.c.t) }),
        stack(e.z, e.t, e.c.z)
      ]));
    });
  }

  function stack(z, t, ref) {
    return el('div', { class: 'stack' }, z.map(function (x, i) {
      return el('span', { class: 'z' + (i + 1) + (ref === i + 1 ? ' ref' : ''), style: { flexGrow: String(x || 0.0001) }, title: I.t(ZONES[i]) + ': ' + x },
        x / t >= 0.12 ? X.pc(Math.round(100 * x / t)) : '');
    }));
  }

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

  VIEWS.cards = function (st) {
    const root = el('section', { class: 'stage cardsstage' });
    const head = el('div', { class: 'cards-head' }, [
      el('h1', { text: I.lang === 'en' ? 'Where does AI belong in your unit?' : 'YZ biriminizde nerede yer almalı?' }),
      el('div', { class: 'legend' }, ZONES.map(function (z, i) { return el('span', { class: 'lg z' + (i + 1), text: I.t(z) }); }))
    ]);
    const list = el('div', { class: 'cards-list' });
    const side = el('div', { class: 'cards-side' });
    const n = nLine(0);
    root.append(head, el('div', { class: 'cards-body' }, [list, side]), n);
    let phase = 'open';
    function draw() {
      X.clear(list); X.clear(side);
      const a = S.agg[st.id] || { cards: {}, n: 0 };
      const rv = phase === 'reveal' ? S.reveal[st.id] : null;
      let cards = C.CARDS.slice();
      if (rv && rv.perCard) cards.sort(function (x, y) { return (rv.perCard[x.id] || 0) - (rv.perCard[y.id] || 0); });
      cards.forEach(function (c) {
        const z = a.cards[c.id] || [0, 0, 0];
        const t = sum(z);
        const row = el('div', { class: 'crow' + (rv ? ' revealed' : '') }, [
          el('div', { class: 'ctext', text: I.t(c.t) }),
          stack(z, t || 1, rv ? c.z : 0),
          rv ? el('div', { class: 'cref z' + c.z }, [el('span', { text: I.t(ZONES[c.z - 1]) }), el('b', { text: rv.perCard && rv.perCard[c.id] != null ? X.pc(rv.perCard[c.id]) : '' })]) : null
        ]);
        list.appendChild(row);
      });
      n.textContent = X.fmt(a.n || 0) + ' ' + I.ui('votes');
      if (rv) {
        side.appendChild(el('h3', { text: I.lang === 'en' ? 'Correct placements' : 'Doğru yerleştirme' }));
        side.appendChild(el('div', { class: 'acc-big', text: rv.acc != null ? X.pc(rv.acc) : '–' }));
        side.appendChild(ui.groupPair(rv.g && rv.g.a || 0, rv.g && rv.g.i || 0, 100, 100));
        const missed = cards.slice(0, 3);
        side.appendChild(el('h3', { text: I.lang === 'en' ? 'Why?' : 'Neden?' }));
        missed.forEach(function (c) { side.appendChild(el('div', { class: 'why' }, [el('b', { text: I.t(c.t) }), el('p', { text: I.t(c.why) })])); });
      } else if (!S.room) {
        side.appendChild(el('p', { class: 'muted', text: I.ui('handVote') }));
      }
    }
    draw();
    return {
      el: root,
      update: function (id) { if (id === st.id && phase === 'open') draw(); },
      phase: function (p) {
        phase = p;
        if (p === 'reveal') {
          sfx.play('chime');
          const key = {};
          C.CARDS.forEach(function (c) { key[c.id] = c.z; });
          if (S.live) S.live.send({ t: 'reveal', id: st.id, type: 'cards', key: key });
        }
        draw();
      },
      revealed: function (id) { if (id === st.id) draw(); }
    };
  };

  /* ---------- case: prompt vote, generation, hunt and reveal ---------- */
  VIEWS.case = function (st) {
    const root = el('section', { class: 'stage casestage' });
    const left = el('div', { class: 'case-left' });
    const right = el('div', { class: 'case-right' });
    root.append(left, right);
    const cs = S.cases[st.id] = S.cases[st.id] || {};
    if (cs.sc) st.sc = cs.sc;
    let phase = null, doc = null, rendered = null, ctl = null, streaming = false, voteUp = null;
    const sc = function () { return K.get(cs.sc || st.sc); };

    function manual() { return S.manual[st.id] = S.manual[st.id] || { comp: [], tone: 'formal', temp: 0.5 }; }
    function majority() {
      const s = sc();
      const v = (S.agg[st.id] || {}).vote;
      if (S.room && v && v.n) {
        const comp = s.components.filter(function (c) { return (v.comp[c.id] || 0) > 0 && 2 * v.comp[c.id] >= v.n; }).map(function (c) { return c.id; });
        let tone = 'formal', best = -1;
        ['formal', 'plain', 'persuasive'].forEach(function (t) { if (v.tone[t] > best) { best = v.tone[t]; tone = t; } });
        const temp = v.temp.median != null ? v.temp.median : 0.5;
        return { comp: comp, tone: tone, temp: temp };
      }
      return manual();
    }
    function ensure() {
      if (!cs.params) {
        const m = majority();
        cs.params = { sc: cs.sc || st.sc, comp: m.comp, tone: m.tone, temp: m.temp, seed: X.seedFor(S.room, st.id) };
      }
      const pl = K.plan(cs.params);
      rendered = K.render(pl, I.lang);
      cs.hash = K.textHash(K.render(pl, 'tr'));
      cs.flaws = K.answerKey(pl);
      cs.flawCount = cs.flaws.filter(Boolean).length;
    }

    function draw() {
      X.clear(left); X.clear(right);
      const s = sc();
      if (phase === 'brief') {
        left.appendChild(el('div', { class: 'kind', text: I.t(s.kind) }));
        left.appendChild(el('h1', { text: I.t(s.title) }));
        if (C.CAST[s.id]) left.appendChild(G.castCard(s.id, C.CAST[s.id].say, { cls: 'big' }));
        left.appendChild(el('p', { class: 'lead', text: I.t(s.brief) }));
        left.appendChild(el('p', { class: 'muted small', text: I.lang === 'en' ? 'Keys 1–5 change the scenario.' : '1–5 tuşları senaryoyu değiştirir.' }));
        right.appendChild(ui.sourcesBox(s, true));
        if (s.hidden) right.querySelector('.sources').appendChild(el('p', { class: 'hidden-ink', text: I.t(s.hidden) }));
      }
      if (phase === 'vote') drawVote();
      if (phase === 'prompt') {
        left.appendChild(el('h2', { text: I.ui('finalPrompt') }));
        left.appendChild(el('pre', { class: 'prompt mono', text: K.promptText(cs.params, I.lang) }));
        right.appendChild(paramsBox());
      }
      if (phase === 'gen' || phase === 'hunt' || phase === 'reveal') {
        doc = new ui.DocView(rendered, { empty: phase === 'gen', compact: false });
        left.appendChild(doc.el);
        if (phase === 'gen') {
          right.appendChild(G.castCard('kalem', C.CAST.kalem.lines.gen, { cls: 'small' }));
          const panel = new ui.ProbPanel(right);
          right.appendChild(paramsBox(true));
          streaming = true;
          ctl = ui.stream(doc, rendered, panel, { ms: 48 });
          ctl.done.then(function () { streaming = false; });
        } else {
          doc.setHeat({}, 0);
          heat();
          if (phase === 'hunt') drawHunt();
          if (phase === 'reveal') drawReveal();
        }
      }
    }

    function paramsBox(compact) {
      const p = cs.params;
      const s = sc();
      const tone = I.t(K.TONE_LABEL[p.tone]);
      const box = el('div', { class: 'params' + (compact ? ' compact' : '') }, [
        el('div', null, [el('span', { text: I.ui('toneVote') }), el('b', { text: tone })]),
        el('div', null, [el('span', { text: I.ui('tempVote') }), el('b', { text: p.temp.toFixed(1).replace('.', I.lang === 'tr' ? ',' : '.') })]),
        el('div', null, [el('span', { text: I.ui('seed') }), el('b', { text: String(p.seed) })]),
        el('div', null, [el('span', { text: I.ui('possible') }), el('b', { text: X.fmt(K.countOutputs(s.id)) })])
      ]);
      if (!compact) {
        box.appendChild(el('p', { class: 'note', text: I.lang === 'en'
          ? 'Kalem is deterministic: the same prompt, temperature and seed value always produce the same text on every screen in the room.'
          : 'Kalem deterministiktir: Aynı istem, sıcaklık ve seed değeri salondaki her ekranda her zaman aynı metni üretir.' }));
      }
      return box;
    }

    function drawVote() {
      const s = sc();
      left.appendChild(el('h2', { text: I.ui('promptVote') }));
      left.appendChild(el('pre', { class: 'prompt mono task', text: I.t(s.prompt) }));
      const compHost = el('div', { class: 'vote-comps' });
      left.appendChild(compHost);
      const toneHost = el('div', { class: 'vote-tone' });
      const tempHost = el('div', { class: 'vote-temp' });
      left.appendChild(el('div', { class: 'vote-row' }, [toneHost, tempHost]));
      const preview = el('pre', { class: 'prompt mono preview' });
      right.appendChild(el('h3', { text: I.ui('finalPrompt') }));
      right.appendChild(preview);
      const n = nLine(0);
      right.appendChild(n);
      if (!S.room) {
        const m = manual();
        s.components.forEach(function (c) {
          compHost.appendChild(el('button', { type: 'button', class: 'tog' + (m.comp.indexOf(c.id) >= 0 ? ' on' : ''), text: I.t(c.label),
            onclick: function () { const i = m.comp.indexOf(c.id); if (i >= 0) m.comp.splice(i, 1); else m.comp.push(c.id); draw(); } }));
        });
        ['formal', 'plain', 'persuasive'].forEach(function (t) {
          toneHost.appendChild(el('button', { type: 'button', class: 'tog' + (m.tone === t ? ' on' : ''), text: I.t(K.TONE_LABEL[t]), onclick: function () { m.tone = t; draw(); } }));
        });
        [0.1, 0.3, 0.5, 0.7, 0.9].forEach(function (t) {
          tempHost.appendChild(el('button', { type: 'button', class: 'tog' + (m.temp === t ? ' on' : ''), text: String(t).replace('.', I.lang === 'tr' ? ',' : '.'), onclick: function () { m.temp = t; draw(); } }));
        });
        preview.textContent = K.promptText({ sc: s.id, comp: m.comp, tone: m.tone, temp: m.temp, seed: 1 }, I.lang);
        n.textContent = I.ui('handVote');
        return;
      }
      const compBars = BarList(compHost, s.components.map(function (c) { return { label: I.t(c.label) }; }), { big: true });
      toneHost.appendChild(el('h3', { text: I.ui('toneVote') }));
      const toneBars = BarList(toneHost, ['formal', 'plain', 'persuasive'].map(function (t) { return { label: I.t(K.TONE_LABEL[t]) }; }));
      tempHost.appendChild(el('h3', { text: I.ui('tempVote') }));
      const tempChart = el('div', { class: 'temphist' });
      tempHost.appendChild(tempChart);
      voteUp = function () {
        const v = ((S.agg[st.id] || {}).vote) || { n: 0, comp: {}, tone: {}, temp: { hist: [] } };
        s.components.forEach(function (c, i) {
          compBars.set(i, v.comp[c.id] || 0, v.n);
          compBars.rows[i].row.classList.toggle('maj', v.n > 0 && 2 * (v.comp[c.id] || 0) >= v.n && (v.comp[c.id] || 0) > 0);
        });
        ['formal', 'plain', 'persuasive'].forEach(function (t, i) { toneBars.set(i, v.tone[t] || 0, v.n); });
        X.clear(tempChart);
        const h = v.temp.hist || [];
        const mx = Math.max(1, Math.max.apply(null, h.concat([0])));
        for (let i = 0; i <= 10; i++) {
          const isMed = v.temp.median != null && Math.round(v.temp.median * 10) === i;
          tempChart.appendChild(el('span', { class: 'tcol' + (isMed ? ' med' : ''), style: { height: (8 + 92 * (h[i] || 0) / mx) + '%' }, title: (i / 10).toFixed(1) }));
        }
        const m = majority();
        preview.textContent = K.promptText({ sc: s.id, comp: m.comp, tone: m.tone, temp: m.temp, seed: 1 }, I.lang);
        n.textContent = X.fmt(v.n) + ' ' + I.ui('votes');
      };
      voteUp();
    }

    function heat() {
      if (!doc) return;
      const h = ((S.agg[st.id] || {}).hunt) || { flags: {}, n: 0 };
      if (S.room) doc.setHeat(h.flags, h.n);
    }

    function decisionBars(host) {
      host.appendChild(el('h3', { text: I.ui('decision') }));
      const bars = BarList(host, DEC.map(function (d) { return { label: I.t(DEC_LABEL[d]), cls: 'd-' + d }; }), { groups: true });
      const n = nLine(0);
      host.appendChild(n);
      return function () {
        const h = ((S.agg[st.id] || {}).hunt) || { n: 0, d: {}, g: { a: { d: {}, n: 0 }, i: { d: {}, n: 0 } } };
        DEC.forEach(function (d, i) {
          bars.set(i, h.d[d] || 0, h.n, (h.g.a.d || {})[d] || 0, h.g.a.n, (h.g.i.d || {})[d] || 0, h.g.i.n);
        });
        n.textContent = X.fmt(h.n) + ' ' + I.ui('votes');
      };
    }

    let huntUp = null;
    function drawHunt() {
      if (!S.room) {
        right.appendChild(el('h3', { text: I.ui('roomDecision') }));
        right.appendChild(el('p', { class: 'muted', text: I.ui('handVote') }));
        DEC.forEach(function (d) {
          right.appendChild(el('button', { type: 'button', class: 'tog big' + (S.manual[st.id + ':d'] === d ? ' on' : ''), text: I.t(DEC_LABEL[d]),
            onclick: function () { S.manual[st.id + ':d'] = d; save(); draw(); } }));
        });
      } else {
        huntUp = decisionBars(right);
        huntUp();
      }
      right.appendChild(ui.sourcesBox(sc(), false));
    }

    function drawReveal() {
      const exps = doc.reveal();
      const rv = S.reveal[st.id];
      const majorityD = rv && rv.majority ? rv.majority : S.manual[st.id + ':d'];
      if (majorityD) setTimeout(function () { doc.stamp(majorityD); sfx.play('stamp'); }, 350);
      X.clear(right);
      right.appendChild(G.castCard('kalem', C.CAST.kalem.lines.reveal, { cls: 'small' }));
      const list = doc.explanations();
      if (!list.filter(function (x) { return x.flaw; }).length) {
        right.appendChild(el('div', { class: 'clean', text: I.ui('clean') }));
      }
      if (list.length) right.appendChild(el('h3', { text: I.ui('revealTitle') }));
      list.forEach(function (x) {
        const ps = rv && rv.perSent ? rv.perSent[x.sid] : null;
        right.appendChild(el('div', { class: 'exp' + (x.lucky ? ' lucky' : '') }, [
          el('div', { class: 'exp-head' }, [
            x.mark ? el('b', { class: 'exp-mark', text: String(x.mark) }) : null,
            el('span', { class: 'exp-type', text: x.flaw ? I.t(K.FLAWS[x.flaw].label) : I.ui('lucky') }),
            ps && ps.all != null ? el('span', { class: 'exp-rate', text: X.pc(ps.all) + ' ' + I.ui('caught') }) : null
          ]),
          el('p', { text: x.text }),
          ps && ps.all != null ? ui.groupPair(ps.a || 0, ps.i || 0, 100, 100) : null
        ]));
      });
      const s = sc();
      if (s.hidden) {
        right.appendChild(el('div', { class: 'hidden-reveal' }, [
          el('h3', { text: I.lang === 'en' ? 'The hidden instruction in the e-mail' : 'E-postadaki gizli talimat' }),
          el('p', { class: 'mono', text: I.t(s.hidden) })
        ]));
      }
      if (rv && rv.flawed && rv.flawed.length) {
        right.appendChild(el('div', { class: 'rv-sum' }, [
          el('span', { text: (I.lang === 'en' ? 'Errors caught: ' : 'Yakalanan hata: ') + (rv.catch && rv.catch.all != null ? X.pc(rv.catch.all) : '–') }),
          ui.groupPair(rv.catch ? rv.catch.a || 0 : 0, rv.catch ? rv.catch.i || 0 : 0, 100, 100)
        ]));
      }
      right.appendChild(el('p', { class: 'muted small cf-hint', text: I.lang === 'en' ? 'Key C: what if the instructions had been different?' : 'C tuşu: Talimatlar farklı olsaydı ne olurdu?' }));
      return exps;
    }

    function counterfactual() {
      const p = cs.params;
      const s = sc();
      const alt = p.comp.length ? [] : s.components.filter(function (c) { return c.id !== 'opinion'; }).map(function (c) { return c.id; });
      const altParams = Object.assign({}, p, { comp: alt });
      const r = K.render(K.plan(altParams), I.lang);
      const d = new ui.DocView(r, { compact: true });
      d.reveal();
      const title = alt.length ? L('Tüm talimatlar eklenseydi', 'If every instruction had been added') : L('İstemde hiçbir talimat olmasaydı', 'If the prompt had no instructions');
      const list = d.explanations().filter(function (x) { return x.flaw || x.lucky; });
      showOverlay(el('div', { class: 'ov-card cf' }, [
        el('h2', { text: I.t(title) }),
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
      phase: function (p, initial) {
        const prevPhase = phase;
        phase = p;
        if (p === 'prompt' && !initial) { cs.params = null; }
        if (p === 'prompt' || p === 'gen' || p === 'hunt' || p === 'reveal') ensure();
        if (p === 'reveal' && (!initial || !S.reveal[st.id]) && S.live) {
          S.live.send({ t: 'reveal', id: st.id, type: 'case', key: { flaws: cs.flaws } });
        }
        if (prevPhase !== p || initial) draw();
        save();
      },
      consumeNext: function () {
        if (phase === 'gen' && streaming && ctl) { ctl.skip(); streaming = false; return true; }
        return false;
      },
      update: function (id) {
        if (id !== st.id) return;
        if (phase === 'vote' && voteUp) voteUp();
        if (phase === 'hunt') { heat(); if (huntUp) huntUp(); }
      },
      revealed: function (id) { if (id === st.id && phase === 'reveal') draw(); },
      key: function (k) {
        if (phase === 'brief' && /^[1-5]$/.test(k)) {
          const ids = ['s1', 's2', 's3', 's4', 's5'];
          cs.sc = ids[Number(k) - 1];
          cs.params = null;
          S.cases[st.id] = cs;
          st.sc = cs.sc;
          push(); draw(); renderChrome(); save();
        }
        if (k === 's' && ctl) { ctl.skip(); streaming = false; }
        if (k === 'c' && phase === 'reveal') counterfactual();
      },
      destroy: function () { if (ctl) ctl.skip(); }
    };
  };

  VIEWS.seeds = function (st) {
    const root = el('section', { class: 'stage seedsstage' });
    let phase = 'show';
    function base() {
      const c = S.cases[st.ref];
      return c && c.params ? c.params : { sc: 's1', comp: ['cite'], tone: 'formal', temp: 0.7, seed: X.seedFor(S.room, st.ref) };
    }
    function draw() {
      X.clear(root);
      const b = base();
      const temp = S.seedsTemp[st.id] != null ? S.seedsTemp[st.id] : b.temp;
      const head = el('div', { class: 'seeds-head' }, [
        el('h1', { text: I.ui('seedsTitle') }),
        el('div', { class: 'demo-meta' }, [el('span', { text: I.ui('tempVote') + ' ' + temp.toFixed(1).replace('.', I.lang === 'tr' ? ',' : '.') }), el('span', { class: 'muted', text: I.lang === 'en' ? 'T changes the temperature' : 'T tuşu sıcaklığı değiştirir' })])
      ]);
      root.appendChild(head);
      const row = el('div', { class: 'seeds-row' });
      root.appendChild(row);
      let first = null;
      let diffTotal = 0;
      for (let i = 0; i < 5; i++) {
        const params = Object.assign({}, b, { temp: temp, seed: b.seed + i });
        const rendered = K.render(K.plan(params), I.lang);
        const doc = new ui.DocView(rendered, { compact: true });
        const bySlot = {};
        rendered.forEach(function (s) { if (s.kind === 'sent') bySlot[s.slot] = s.text; });
        if (!first) first = bySlot;
        else {
          Object.keys(doc.sents).forEach(function (k) {
            const s = doc.sents[k];
            if (first[s.seg.slot] !== s.seg.text) { s.el.classList.add('diff'); diffTotal++; }
          });
        }
        if (phase === 'reveal') doc.reveal();
        row.appendChild(el('div', { class: 'seed-col' }, [el('div', { class: 'seed-label', text: I.ui('seed') + ' ' + params.seed }), doc.el]));
      }
      root.appendChild(el('p', { class: 'note', text: I.ui('seedsNote') + '  ' + diffTotal + ' ' + I.ui('differs') + '.' }));
    }
    draw();
    return {
      el: root,
      phase: function (p) { phase = p; draw(); },
      key: function (k) {
        if (k === 't') {
          const b = base();
          const ts = [b.temp, 0.1, 0.5, 0.9];
          const cur0 = S.seedsTemp[st.id] != null ? S.seedsTemp[st.id] : b.temp;
          let i = ts.indexOf(cur0);
          S.seedsTemp[st.id] = ts[(i + 1) % ts.length];
          save(); draw();
        }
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

  VIEWS.mask = function (st) {
    const root = el('section', { class: 'stage maskstage' });
    let phase = 'open';
    function draw() {
      X.clear(root);
      root.appendChild(el('h1', { text: I.ui('maskHelp') }));
      const a = S.agg[st.id] || { chips: {}, n: 0 };
      const rv = phase === 'reveal' ? S.reveal[st.id] : null;
      const mail = el('div', { class: 'paper mail' });
      mail.appendChild(el('div', { class: 'meta', text: I.t(C.MASK.title) }));
      const body = el('p', { class: 'chips' });
      C.MASK.chips.forEach(function (c, i) {
        const r = a.n ? (a.chips[i] || 0) / a.n : 0;
        const chip = el('span', { class: 'chip' + (rv ? (c.cat ? ' cat-' + c.cat : ' cat-none') : ''), style: { '--heat': r.toFixed(3) } }, [
          el('span', { class: 'chip-t', text: I.t(c.t) }),
          a.n ? el('sup', { text: X.pc(Math.round(100 * r)) }) : null
        ]);
        body.appendChild(chip);
        body.appendChild(document.createTextNode(' '));
      });
      mail.appendChild(body);
      const side = el('div', { class: 'mask-side' });
      if (!rv) side.appendChild(G.castCard('mask', C.CAST.mask.say, { cls: 'small' }));
      root.appendChild(el('div', { class: 'mask-body' }, [mail, side]));
      if (rv) {
        side.appendChild(el('h3', { text: I.lang === 'en' ? 'Masking rate by item' : 'Ögelere göre maskeleme oranı' }));
        C.MASK.chips.forEach(function (c, i) {
          if (!c.cat) return;
          const pc = rv.perChip && (rv.perChip[i] || rv.perChip[String(i)]);
          side.appendChild(el('div', { class: 'mrow cat-' + c.cat }, [
            el('div', { class: 'mrow-head' }, [el('b', { text: I.t(c.name) }), el('span', { text: I.t(CAT_LABEL[c.cat]) }), el('em', { text: pc && pc.all != null ? X.pc(pc.all) : '' })]),
            pc ? ui.groupPair(pc.a || 0, pc.i || 0, 100, 100) : null
          ]));
        });
        side.appendChild(el('p', { class: 'note', text: I.t(C.MASK.note) }));
      } else {
        side.appendChild(nLine(a.n));
        if (!S.room) side.appendChild(el('p', { class: 'muted', text: I.ui('handVote') }));
      }
    }
    draw();
    return {
      el: root,
      update: function (id) { if (id === st.id && phase === 'open') draw(); },
      phase: function (p) {
        phase = p;
        if (p === 'reveal') sfx.play('chime');
        if (p === 'reveal' && S.live) S.live.send({ t: 'reveal', id: st.id, type: 'mask', key: { cats: C.MASK.chips.map(function (c) { return c.cat; }) } });
        draw();
      },
      revealed: function (id) { if (id === st.id) draw(); }
    };
  };

  VIEWS.crisis = function (st) {
    const root = el('section', { class: 'stage crisisstage' });
    let phase = 'open';
    let up = null;
    let first = !S.shown[st.id];
    function draw() {
      X.clear(root);
      const cid = crisisId();
      const cr = C.CRISES[cid];
      const late = first && !!document.querySelector('.level');
      const card = el('div', { class: 'evcard' + (first ? ' flip' : '') + (late ? ' late' : '') }, [
        el('div', { class: 'ev-inner' }, [
          el('div', { class: 'ev-face ev-front paper notice' }, [
            el('div', { class: 'notice-kicker', text: cid === 'c3' ? (I.lang === 'en' ? 'Meanwhile, next door' : 'Bu arada komşu birimde') : (I.lang === 'en' ? 'A consequence of the room\'s decision' : 'Salonun kararının sonucu') }),
            el('h1', { text: I.t(cr.title) }),
            el('p', { text: I.t(cr.body) }),
            C.CAST[cid] ? G.castCard(cid, C.CAST[cid].say, { cls: 'on-paper' }) : null
          ]),
          el('div', { class: 'ev-face ev-back' }, [
            G.svg('svg', { viewBox: '0 0 24 24', class: 'ev-icon' }, [G.svg('path', { d: 'M12 3v2 M4.5 6.5l1.5 1.5 M19.5 6.5L18 8 M6 18v-5a6 6 0 0 1 12 0v5 M4 18h16v3H4z', fill: 'none', stroke: 'currentColor', 'stroke-width': 1.8, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' })]),
            el('b', { text: I.ui('eventCard') })
          ])
        ])
      ]);
      const side = el('div', { class: 'crisis-side' });
      root.append(card, side);
      side.appendChild(el('h3', { text: I.t(C.POLLS.p_crisis.q) }));
      up = pollChart(side, st.id, false, 'p_crisis');
      if (phase === 'reveal') side.appendChild(el('p', { class: 'note strong', text: I.t(C.POLLS.p_crisis.note) }));
      if (first) { first = false; S.shown[st.id] = true; save(); setTimeout(function () { sfx.play('alarm'); }, late ? 2300 : 200); }
    }
    draw();
    return {
      el: root,
      update: function (id) { if (id === st.id && up) up(); },
      phase: function (p) { phase = p; draw(); }
    };
  };

  VIEWS.alloc = function (st) {
    const root = el('section', { class: 'stage allocstage' });
    let phase = 'open';
    function draw() {
      X.clear(root);
      const cr = C.CRISES[crisisId()];
      root.appendChild(el('h1', { text: I.ui('allocHelp') }));
      root.appendChild(el('p', { class: 'lead', text: I.t(cr.title) }));
      const body = el('div', { class: 'alloc-body' });
      const bars = el('div', { class: 'alloc-bars' });
      const side = el('div', { class: 'alloc-side' });
      body.append(bars, side);
      root.appendChild(body);
      const a = phase === 'reveal' && S.reveal[st.id] ? S.reveal[st.id] : (S.agg[st.id] || { mean: {}, n: 0, g: { a: { mean: {} }, i: { mean: {} } } });
      const list = BarList(bars, C.ACTORS.map(function (x) { return { label: I.t(x.t), cls: x.id === 'tool' ? 'tool' : '' }; }), { groups: true, big: true });
      C.ACTORS.forEach(function (x, i) {
        const m = (a.mean || {})[x.id] || 0;
        const ma = ((a.g || {}).a || { mean: {} }).mean[x.id] || 0;
        const mi = ((a.g || {}).i || { mean: {} }).mean[x.id] || 0;
        list.set(i, m, 100, ma, 100, mi, 100, X.fmt(Math.round(m)));
      });
      bars.appendChild(nLine(a.n));
      if (phase === 'reveal') {
        I.t(C.ALLOC_REVEAL).forEach(function (p, i) { side.appendChild(el('p', { class: i === 0 ? 'strong' : '', text: p })); });
        if (a.toolLow != null) side.appendChild(el('div', { class: 'acc-big small' }, [el('b', { text: X.pc(a.toolLow) }), el('span', { text: I.lang === 'en' ? ' gave the AI tool 5 points or fewer' : ' YZ aracına 5 ya da daha az puan verdi' })]));
      } else if (!S.room) {
        side.appendChild(el('p', { class: 'muted', text: I.ui('handVote') }));
      }
    }
    draw();
    return {
      el: root,
      update: function (id) { if (id === st.id && phase === 'open') draw(); },
      phase: function (p) {
        phase = p;
        if (p === 'reveal') sfx.play('chime');
        if (p === 'reveal' && S.live) S.live.send({ t: 'reveal', id: st.id, type: 'alloc', key: {} });
        draw();
      },
      revealed: function (id) { if (id === st.id) draw(); }
    };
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
      Object.keys(C.PROFILES).forEach(function (k, i) { bl.set(i, p[k] || 0, tot); });
      if (first) { first = false; S.shown[st.id] = true; save(); sfx.play('fanfare'); setTimeout(function () { G.confetti(3200); }, 900); }
    }
    if (!S.room) root.appendChild(el('p', { class: 'muted', text: I.ui('offline') }));
    const ask = function () { if (S.live) S.live.send({ t: 'summary', board: st.id }, true); };
    const t = setInterval(ask, 3000);
    ask();
    return { el: root, summary: summary, destroy: function () { clearInterval(t); } };
  };

  VIEWS.board = function (st) {
    const root = el('section', { class: 'stage boardstage' });
    const pod = el('div', { class: 'board-pod' });
    const lb = el('div', { class: 'board-list' });
    const climb = el('div', { class: 'board-climb' });
    const tugH = el('div', { class: 'board-tug' });
    root.append(
      el('div', { class: 'board-head' }, [el('h1', { text: I.ui('standings') })]),
      el('div', { class: 'board-body' }, [pod, el('div', { class: 'board-right' }, [lb, climb])]),
      tugH
    );
    let first = !S.shown[st.id];
    function summary() {
      const sm = S.summary && S.summary.board === st.id ? S.summary : null;
      if (!sm) return;
      X.clear(pod); X.clear(lb); X.clear(climb); X.clear(tugH);
      pod.appendChild(G.podium(sm.top.slice(0, 3), { big: true }));
      lb.appendChild(el('h3', { text: I.ui('leaderboard') }));
      lb.appendChild(rankRows(sm.top.slice(3, 8), 4));
      if (sm.climbers && sm.climbers.length) {
        climb.appendChild(el('h3', { text: I.ui('climbers') }));
        sm.climbers.forEach(function (c) {
          climb.appendChild(el('div', { class: 'climber' }, [G.pawn(c, 'lb-pawn'), el('span', { class: 'lb-name', text: X.pseudo(c) }),
            el('span', { class: 'lb-delta up', text: '▲' + c.delta }), el('span', { class: 'muted', text: I.ui('rank') + ' ' + c.rank })]));
        });
      }
      tugH.appendChild(G.tug(sm.teams));
      if (first) { first = false; S.shown[st.id] = true; save(); sfx.play('fanfare'); setTimeout(function () { G.confetti(2600); }, 900); }
    }
    if (!S.room) root.appendChild(el('p', { class: 'muted', text: I.ui('offline') }));
    if (S.live) S.live.send({ t: 'summary', board: st.id }, true);
    return { el: root, summary: summary };
  };

  /* ---------- Kalem's Wheel ---------- */
  VIEWS.wheel = function (st) {
    const root = el('section', { class: 'stage wheelstage' });
    let phase = null, wheel = null, spinning = false, tilesUp = null;
    function rIdx() { return Number(String(phase).replace(/\D/g, '')) || 0; }
    function sentence(W, token) {
      const after = I.t(W.after);
      return el('p', { class: 'wsentence paper' }, [
        I.t(W.before) + ' ',
        el('span', { class: 'wblank' + (token ? ' filled' : ''), text: token || '' }),
        (/^[.,;:]/.test(after) ? '' : ' ') + after
      ]);
    }
    function draw(animate) {
      X.clear(root);
      const r = rIdx(), W = C.WHEEL[r], d = G.wheelDraw(S.room, r);
      const labels = W.cands.map(function (c) { return I.t(c.v); });
      const spinPhase = phase.indexOf('spin') === 0;
      const left = el('div', { class: 'wheel-left' });
      const right = el('div', { class: 'wheel-right' });
      root.append(left, right);
      left.appendChild(el('div', { class: 'kind', text: I.ui('wheelTitle') + '   ' + I.ui('wheelRound') + ' ' + (r + 1) + ' / ' + C.WHEEL.length }));
      left.appendChild(G.castCard('kalem', C.CAST.kalem.lines.wheel));
      left.appendChild(el('h1', { text: I.ui('wheelBet') }));
      let sent = sentence(W, spinPhase && !animate ? labels[d.landed] : null);
      left.appendChild(sent);
      left.appendChild(el('div', { class: 'wmeta' }, [
        el('span', { text: I.ui('tempVote') + ' ' + X.num(W.temp, 1) }),
        el('span', { class: 'muted', text: I.ui('wheelRule') })
      ]));
      const tiles = el('div', { class: 'wtiles' });
      const n = nLine(0);
      const lesson = el('p', { class: 'wlesson' });
      left.append(tiles, n, lesson);
      wheel = G.Wheel(labels);
      right.appendChild(wheel.el);
      function fill(final) {
        X.clear(tiles);
        const a = S.agg[st.id] && S.agg[st.id].r === r ? S.agg[st.id] : { counts: [0, 0, 0, 0], n: 0 };
        labels.forEach(function (lb, i) {
          const c = (a.counts || [])[i] || 0;
          tiles.appendChild(el('div', { class: 'wtile c' + i + (final && i === d.landed ? ' landed' : '') + (final && i === d.top ? ' top' : '') }, [
            el('b', { text: lb }),
            final ? el('span', { class: 'wt-p', text: I.ui('wheelProb') + ' ' + X.pc(Math.round(100 * d.probs[i])) }) : null,
            final ? el('span', { class: 'wt-n', text: I.ui('wheelBets') + ' ' + (a.n ? X.pc(Math.round(100 * c / a.n)) : '–') }) : null,
            final && i === d.landed ? el('em', { text: I.ui('wheelPicked') }) : (final && i === d.top ? el('em', { class: 'top', text: I.ui('wheelTop') }) : null)
          ]));
        });
        n.textContent = X.fmt(a.n || 0) + ' ' + I.ui('votes');
      }
      function landed() {
        spinning = false;
        const fresh = sentence(W, labels[d.landed]);
        sent.replaceWith(fresh);
        sent = fresh;
        fill(true);
        lesson.textContent = I.t(W.lesson);
        if (S.live) S.live.send({ t: 'reveal', id: st.id, type: 'wheel', key: { round: r, top: d.top, landed: d.landed } });
        S.shown['wheel:r' + r] = true;
        save();
      }
      tilesUp = function () { fill(spinPhase && !spinning); };
      if (!spinPhase) { fill(false); return; }
      if (!animate || S.shown['wheel:r' + r]) {
        wheel.set(d.probs, true);
        wheel.finish();
        wheel.spin(d.landed, d.frac, 1);
        landed();
        return;
      }
      fill(false);
      spinning = true;
      sfx.play('roll');
      wheel.show(d.probs, 1100).then(function () {
        return wheel.spin(d.landed, d.frac, 5600, function () { sfx.play('peg'); });
      }).then(function () {
        sfx.play(d.landed === d.top ? 'chime' : 'fanfare');
        landed();
      });
    }
    return {
      el: root,
      phase: function (p, initial) { phase = p; draw(!initial); },
      consumeNext: function () { if (spinning && wheel) { wheel.finish(); return true; } return false; },
      key: function (k) { if (k === 's' && spinning && wheel) wheel.finish(); },
      update: function (id) { if (id === st.id && tilesUp) tilesUp(); }
    };
  };

  /* ---------- final round: myth or fact ---------- */
  VIEWS.quiz = function (st) {
    const root = el('section', { class: 'stage quizstage' });
    let phase = null, upd = null;
    function idx() { return Number(String(phase).replace(/\D/g, '')) || 0; }
    function label(a) { return a === 0 ? I.ui('quizFact') : I.ui('quizMyth'); }
    function draw(animate) {
      X.clear(root);
      upd = null;
      if (phase === 'intro') {
        root.appendChild(el('div', { class: 'quiz-intro' }, [
          el('h1', { text: I.ui('quizTitle') }),
          el('p', { class: 'lead', text: I.ui('quizRules') }),
          el('div', { class: 'quiz-stamps' }, [el('span', { class: 'qstamp fact', text: I.ui('quizFact') }), el('span', { class: 'qstamp myth', text: I.ui('quizMyth') })]),
          el('p', { class: 'muted', text: C.QUIZ.length + ' ' + I.ui('quizCount') })
        ]));
        return;
      }
      const i = idx(), Q = C.QUIZ[i], ans = phase[0] === 'a';
      const card = el('div', { class: 'qcard paper' + (ans ? ' answered' : '') }, [
        el('div', { class: 'qnum', text: I.ui('quizOf') + ' ' + (i + 1) + ' / ' + C.QUIZ.length }),
        el('p', { class: 'qtext', text: I.t(Q.q) })
      ]);
      const side = el('div', { class: 'qside' });
      root.appendChild(el('div', { class: 'qmain' }, [card, side]));
      if (!ans) {
        const cnt = el('div', { class: 'qcount' });
        side.append(el('div', { class: 'qopts' }, [el('span', { class: 'qopt fact', text: I.ui('quizFact') }), el('span', { class: 'qopt myth', text: I.ui('quizMyth') })]), cnt);
        upd = function () {
          const a = S.agg[st.id];
          cnt.textContent = X.fmt(a && a.i === i ? a.n : 0) + ' ' + I.ui('answered');
        };
        upd();
        return;
      }
      card.appendChild(el('div', { class: 'stamp qs ' + (Q.a === 0 ? 'stamp-fact' : 'stamp-myth'), text: label(Q.a).toLocaleUpperCase(I.lang === 'tr' ? 'tr-TR' : 'en-GB') }));
      card.appendChild(el('p', { class: 'qwhy', text: I.t(Q.why) }));
      if (animate) {
        setTimeout(function () { sfx.play('stamp'); }, 80);
        if (S.live) S.live.send({ t: 'reveal', id: st.id, type: 'quiz', key: { item: i, ans: Q.a, limit: C.TIMERS['quiz:q'] } });
      }
      const bars = el('div', { class: 'qbars' });
      const right = el('div', { class: 'qright' });
      const fast = el('div', { class: 'qfast' });
      side.append(bars, right, fast);
      const bl = BarList(bars, [0, 1].map(function (o) { return { label: label(o), cls: o === Q.a ? 'q-ok' : 'q-no' }; }), { groups: true, big: true });
      upd = function () {
        const rv = S.reveal[st.id + ':q' + i];
        const a = rv || (S.agg[st.id] && S.agg[st.id].i === i ? S.agg[st.id] : null);
        if (!a) return;
        const ga = (a.g || {}).a || [0, 0], gi = (a.g || {}).i || [0, 0];
        [0, 1].forEach(function (o) { bl.set(o, (a.counts || [])[o] || 0, a.n, ga[o] || 0, sum(ga), gi[o] || 0, sum(gi)); });
        X.clear(right); X.clear(fast);
        if (rv && rv.right && rv.right.all != null) right.appendChild(el('div', { class: 'acc-big small' }, [el('b', { text: X.pc(rv.right.all) }), el('span', { text: ' ' + I.ui('correct').toLocaleLowerCase(I.lang === 'tr' ? 'tr-TR' : 'en-GB') })]));
        if (rv && rv.fastest) fast.append(el('h3', { text: I.ui('quizFastest') }), el('div', { class: 'climber' }, [G.pawn(rv.fastest, 'lb-pawn'), el('span', { class: 'lb-name', text: X.pseudo(rv.fastest) }), el('span', { class: 'muted', text: X.num(rv.fastest.el, 1) + ' ' + I.ui('secs') })]));
      };
      upd();
    }
    return {
      el: root,
      phase: function (p, initial) { phase = p; draw(!initial); },
      update: function (id) { if (id === st.id && upd) upd(); },
      revealed: function (id) { if (id.indexOf(st.id + ':') === 0 && upd) upd(); }
    };
  };

  VIEWS.end = function () {
    const root = el('section', { class: 'stage endstage' });
    root.appendChild(el('div', { class: 'end-main' }, [
      el('h1', { text: I.ui('thanks') }),
      el('p', { class: 'cover-tag', text: I.t(C.APP.tagline) }),
      el('div', { class: 'cover-who' }, [el('b', { text: C.APP.presenter }), el('span', { text: C.APP.email }), el('span', { text: 'ORCID ' + C.APP.orcid }), el('span', { text: C.APP.web })])
    ]));
    root.appendChild(el('div', { class: 'joincard paper' }, [
      X.qrSvg(C.APP.repo, 'qr'),
      el('div', { class: 'jc-hint', text: I.ui('sourceCode') }),
      el('div', { class: 'jc-url', text: C.APP.repo.replace('https://', '') })
    ]));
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
