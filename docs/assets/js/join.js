/* Participant screen: the phone view that joins a room, answers and receives scores. */
(function () {
  'use strict';
  const X = window.KARAR, C = X.C, K = X.K, I = X.I, el = X.el, ui = X.ui, G = X.game;
  const L = C.L;
  I.init();

  const q = new URLSearchParams(location.search);
  const P = { room: (q.get('r') || '').replace(/\D/g, '').slice(0, 4), me: null, stage: null, live: null, state: 'idle', local: {}, results: {}, final: null, group: null, toast: null,
    rank: null, n: null, streak: 0, timer: null, hud: null, shownScore: null, queue: [], showing: false, pending: null, autoSent: {}, closedKey: null };
  const app = document.getElementById('app');
  const LETTERS = ['A', 'B', 'C', 'D'];
  function buzz(pattern) { try { navigator.vibrate && navigator.vibrate(pattern || 12); } catch (e) { /* not supported */ } }

  /* ---------- frame ---------- */
  function frame(children, opts) {
    X.clear(app);
    opts = opts || {};
    P.hud = null;
    let me = null;
    if (P.me) {
      const score = el('b', { class: 'hud-score', text: X.fmt(P.shownScore != null ? P.shownScore : P.me.score) });
      const rank = el('span', { class: 'hud-rank' });
      const streak = el('span', { class: 'hud-streak' });
      me = el('div', { class: 'pme' }, [
        G.pawn(P.me, 'hud-pawn'),
        el('div', { class: 'hud-id' }, [el('span', { class: 'pname', text: X.pseudo(P.me) }), el('span', { class: 'hud-line' }, [rank, streak])]),
        el('div', { class: 'hud-pts' }, [score, el('span', { text: I.ui('pts') })])
      ]);
      P.hud = { score: score, rank: rank, streak: streak };
    }
    const head = el('header', { class: 'pbar' }, [
      el('div', { class: 'pbrand' }, [ui.logo('logo'), P.me ? null : el('span', { text: I.t(C.APP.name) })]),
      me,
      el('button', { type: 'button', class: 'plang', onclick: function () { I.set(I.lang === 'tr' ? 'en' : 'tr'); }, text: I.lang === 'tr' ? 'EN' : 'TR' })
    ]);
    P.timerEl = el('div', { class: 'ptimer hidden' }, [el('span', { class: 'pt-fill' }), el('span', { class: 'pt-txt' })]);
    const conn = P.state === 'online' || !P.live || P.ended ? null : el('div', { class: 'pconn', text: P.state === 'gone' ? (I.lang === 'en' ? 'Room not found.' : 'Oda bulunamadı.') : I.ui('reconnecting') });
    const main = el('main', { class: 'pmain' + (opts.cls ? ' ' + opts.cls : '') }, children);
    app.append(head, P.timerEl);
    if (conn) app.append(conn);
    app.append(main);
    updateHud();
    tickTimer();
    if (P.toast) {
      const t = el('div', { class: 'ptoast', text: P.toast });
      app.appendChild(t);
      setTimeout(function () { t.remove(); }, 2200);
      P.toast = null;
    }
  }

  function updateHud() {
    if (!P.hud || !P.me) return;
    const target = P.me.score || 0;
    if (P.shownScore == null) P.shownScore = target;
    if (P.shownScore !== target) { G.countUp(P.hud.score, P.shownScore, target, 900); P.shownScore = target; }
    else P.hud.score.textContent = X.fmt(target);
    P.hud.rank.textContent = P.rank ? I.ui('rank') + ' ' + P.rank + (P.n ? ' / ' + P.n : '') : '';
    P.hud.streak.textContent = P.streak >= 2 ? I.ui('streak') + ' ' + P.streak : '';
  }

  /* ---------- answer window ---------- */
  function stageKey() { return P.stage ? P.stage.id + ':' + P.stage.phase : ''; }
  function timeLeft() {
    const t = P.timer;
    if (!t || !P.stage || t.id !== P.stage.id || t.phase !== P.stage.phase || t.ends == null) return null;
    return { left: t.ends - Date.now(), total: t.total };
  }
  function timeUp() { const tl = timeLeft(); return !!tl && tl.left <= 0; }
  function tickTimer() {
    const tl = timeLeft();
    if (!P.timerEl) return;
    P.timerEl.classList.toggle('hidden', !tl);
    if (!tl) return;
    const f = tl.total > 0 ? Math.max(0, Math.min(1, tl.left / tl.total)) : 0;
    P.timerEl.firstChild.style.width = (100 * f).toFixed(1) + '%';
    const sec = Math.max(0, Math.ceil(tl.left / 1000));
    P.timerEl.lastChild.textContent = tl.left > 0 ? sec + ' ' + I.ui('secs') : I.ui('timeUp');
    P.timerEl.classList.toggle('warn', sec <= 5 && tl.left > 0);
    P.timerEl.classList.toggle('done', tl.left <= 0);
    const key = stageKey();
    if (tl.left < 1400 && P.pending && !P.autoSent[key]) { P.autoSent[key] = true; P.pending(); }
    if (tl.left <= 0 && P.closedKey !== key) { P.closedKey = key; buzz([40, 40, 40]); render(); }
  }
  setInterval(tickTimer, 200);

  /* ---------- result moments ---------- */
  function queue(item) { P.queue.push(item); if (!P.showing) nextMoment(); }
  function nextMoment() {
    const it = P.queue.shift();
    if (!it) { P.showing = false; return; }
    P.showing = true;
    const box = el('div', { class: 'moment ' + it.cls, onclick: function () { close(); } }, it.body);
    document.body.appendChild(box);
    if (it.confetti) G.confetti(2400);
    buzz(it.buzz || 20);
    let done = false;
    function close() { if (done) return; done = true; box.classList.add('out'); setTimeout(function () { box.remove(); nextMoment(); }, 260); }
    setTimeout(close, it.ms || 2600);
  }
  function resultLine(id, r) {
    const d = (r && r.data) || {};
    const en = I.lang === 'en';
    if (id.indexOf(':q') > 0) return d.ok ? (I.ui('correct') + '   ' + X.num(d.el, 1) + ' ' + I.ui('secs')) : I.ui('wrong');
    if (d.placed != null) return I.ui('mapDone');
    if (d.tool != null) return d.tool <= 5 ? (en ? 'You kept the responsibility with people.' : 'Sorumluluğu insanlarda bıraktınız.') : (en ? 'You gave the AI tool ' + d.tool + ' points.' : 'YZ aracına ' + d.tool + ' puan verdiniz.');
    if (d.overall != null) return I.ui('govYours') + ': ' + d.overall + ' / 100';
    return '';
  }
  function showResult(m) {
    const pts = m.pts || 0;
    const moved = m.prevRank && m.rank ? m.prevRank - m.rank : 0;
    const body = [
      el('div', { class: 'mo-pts', text: (pts > 0 ? '+' : '') + pts }),
      el('div', { class: 'mo-unit', text: I.ui('pts') }),
      el('div', { class: 'mo-line', text: resultLine(m.id, m) }),
      m.rank ? el('div', { class: 'mo-rank' }, [
        el('span', { text: I.ui('rank') + ' ' + m.rank + ' / ' + m.n }),
        moved ? el('b', { class: moved > 0 ? 'up' : 'down', text: (moved > 0 ? '▲' : '▼') + Math.abs(moved) }) : null
      ]) : null,
      m.streak >= 2 ? el('div', { class: 'mo-streak', text: I.ui('streakLine').replace('{n}', m.streak) }) : null
    ];
    queue({ cls: pts > 0 ? 'good' : (pts < 0 ? 'bad' : 'zero'), body: body, buzz: pts > 0 ? [30, 50, 30] : 60 });
    (m.newBadges || []).forEach(function (b) {
      if (!C.BADGES[b]) return;
      queue({ cls: 'badge-moment', confetti: true, ms: 3000, buzz: [20, 40, 20, 40, 60], body: [
        el('div', { class: 'mo-kicker', text: I.ui('newBadge') }), G.medal(b, 'mo-medal'), el('div', { class: 'mo-badge', text: I.t(C.BADGES[b]) })
      ] });
    });
  }

  /* ---------- entry ---------- */
  function hostNote() {
    return el('p', { class: 'phost' }, [
      el('span', { text: I.ui('organizedBy') + ': ' + I.t(C.APP.host) + ', ' + I.t(C.APP.date) }),
      el('span', { text: I.ui('trainer') + ': ' + C.APP.presenter + ', ' + I.t(C.APP.center) }),
      ui.devMark('small')
    ]);
  }

  function codeScreen() {
    const input = el('input', { type: 'text', inputmode: 'numeric', autocomplete: 'off', maxlength: '4', class: 'code-in', placeholder: '0000', 'aria-label': I.ui('enterCode') });
    const go = function () {
      const v = input.value.replace(/\D/g, '');
      if (v.length !== 4) { input.focus(); return; }
      P.room = v;
      history.replaceState(null, '', location.pathname + '?r=' + v);
      start();
    };
    input.addEventListener('keydown', function (e) { if (e.key === 'Enter') go(); });
    frame([
      el('h1', { text: I.ui('enterCode') }),
      input,
      el('button', { type: 'button', class: 'btn primary wide', onclick: go, text: I.ui('join') }),
      el('p', { class: 'muted', text: I.ui('noData') }),
      el('a', { class: 'btn ghost wide', href: 'solo.html', text: I.ui('solo') }),
      hostNote()
    ], { cls: 'center' });
    setTimeout(function () { input.focus(); }, 50);
  }

  /* Joining takes two steps: the role, then the display name and the avatar. */
  const NAME_MAX = 20, AV_N = 12;
  function roleScreen() {
    P.step = 'role';
    const pick = function (r) { P.role = r; P.group = r.g; buzz(); profileScreen(); };
    frame([
      el('p', { class: 'kicker', text: I.ui('room') + ' ' + P.room }),
      el('h1', { text: I.ui('chooseGroup') })
    ].concat(C.ROLES.map(function (r) {
      return el('button', { type: 'button', class: 'gbtn g' + r.g, data: { role: r.id }, onclick: function () { pick(r); } },
        [el('b', { text: I.t(r.label) }), el('span', { text: I.t(r.hint) })]);
    }), [
      el('p', { class: 'muted', text: I.ui('noData') }),
      hostNote()
    ]), { cls: 'center' });
  }

  function newSeeds() {
    const a = new Uint32Array(AV_N);
    try { crypto.getRandomValues(a); } catch (e) { for (let i = 0; i < AV_N; i++) a[i] = Math.floor(Math.random() * 4294967295); }
    return Array.prototype.map.call(a, function (v) { return v % 1000000; });
  }

  function profileScreen() {
    if (!P.role) { roleScreen(); return; }
    P.step = 'profile';
    const D = P.draft || (P.draft = { name: '', seeds: newSeeds(), av: null });
    if (D.seeds.indexOf(D.av) < 0) D.av = D.seeds[0];
    const input = el('input', { type: 'text', class: 'name-in', maxlength: String(NAME_MAX), autocomplete: 'off', autocapitalize: 'words',
      spellcheck: 'false', enterkeyhint: 'done', placeholder: I.ui('namePh'), 'aria-label': I.ui('nameLabel') });
    input.value = D.name;
    input.addEventListener('input', function () { D.name = input.value; });
    input.addEventListener('keydown', function (e) { if (e.key === 'Enter') input.blur(); });
    const grid = el('div', { class: 'av-grid', role: 'radiogroup', 'aria-label': I.ui('avatarLabel') });
    function fill() {
      X.clear(grid);
      D.seeds.forEach(function (sd) {
        const on = sd === D.av;
        grid.appendChild(el('button', { type: 'button', class: 'av-opt' + (on ? ' on' : ''), role: 'radio', 'aria-checked': on ? 'true' : 'false',
          onclick: function () { D.av = sd; buzz(8); fill(); } }, G.pawn({ av: sd }, 'av-pawn')));
      });
    }
    fill();
    const go = function () {
      D.name = input.value;
      P.profile = { name: D.name.replace(/\s+/g, ' ').trim().slice(0, NAME_MAX), av: D.av };
      buzz();
      if (P.live && P.state === 'online') sendJoin(); else connect();
      frame([el('p', { class: 'muted', text: '…' })], { cls: 'center' });
    };
    frame([
      el('p', { class: 'kicker', text: I.ui('room') + ' ' + P.room + ', ' + I.t(P.role.label) }),
      el('h1', { text: I.ui('profileTitle') }),
      el('label', { class: 'fld' }, [el('span', { class: 'fld-k', text: I.ui('nameLabel') }), input]),
      el('p', { class: 'muted small fld-hint', text: I.ui('nameHint') }),
      el('div', { class: 'fld' }, [el('span', { class: 'fld-k', text: I.ui('avatarLabel') }), grid,
        el('button', { type: 'button', class: 'btn ghost av-more', onclick: function () { D.seeds = newSeeds(); D.av = D.seeds[0]; fill(); }, text: I.ui('moreAvatars') })]),
      el('button', { type: 'button', class: 'btn primary wide join-go', onclick: go, text: I.ui('join') }),
      el('button', { type: 'button', class: 'btn ghost wide', onclick: roleScreen, text: I.ui('changeRole') }),
      hostNote()
    ]);
  }

  function sendJoin() {
    const pr = P.profile || { name: '', av: null };
    P.live.send({ t: 'join', group: P.group, lvl: P.role ? P.role.lvl : 'y', name: pr.name, av: pr.av });
  }

  function start() {
    if (!P.room) { codeScreen(); return; }
    const pid = X.store('karar.pid.' + P.room);
    if (pid) { connect(pid); return; }
    X.api('/api/rooms/' + P.room).then(function (info) {
      if (info.closed) { P.ended = true; render(); return; }
      if (!info.exists) { P.room = ''; P.toast = I.lang === 'en' ? 'Room not found.' : 'Oda bulunamadı.'; codeScreen(); return; }
      roleScreen();
    }).catch(function () { roleScreen(); });
  }

  function connect(pid) {
    P.live = new X.Live({
      role: 'participant', room: P.room, pid: pid || '',
      onMessage: onMsg,
      onState: function (s) { P.state = s; if (s !== 'online') render(); }
    });
    P.live.connect();
    if (!pid) frame([el('p', { class: 'muted', text: '…' })], { cls: 'center' });
  }

  function onMsg(m) {
    switch (m.t) {
      case 'hello':
        if (!P.me && P.group && P.profile) sendJoin();
        else if (!P.me) { if (P.group && P.role) profileScreen(); else roleScreen(); }
        break;
      case 'you': {
        const first = !P.me;
        P.me = m;
        if (m.rank) { P.rank = m.rank; P.n = m.n; }
        P.live.update({ pid: m.pid });
        X.store('karar.pid.' + P.room, m.pid);
        if (first) hydrate(m);
        Object.keys(m.results || {}).forEach(function (k) { P.results[k] = P.results[k] || { data: m.results[k], pts: (m.results[k] || {}).pts }; });
        render();
        break;
      }
      case 'stage':
        P.stage = m.stage && m.stage.id ? m.stage : null;
        P.pending = null;
        if (m.timer) setTimer(m.timer);
        render();
        break;
      case 'timer':
        setTimer(m);
        if (timeLeft() && timeLeft().left > 2500) P.autoSent[stageKey()] = false;
        if (P.closedKey === stageKey() && !timeUp()) { P.closedKey = null; render(); }
        tickTimer();
        break;
      case 'rank':
        if (P.me) { P.me.score = m.score; P.me.badges = m.badges || P.me.badges; }
        P.rank = m.rank; P.n = m.n; P.streak = m.streak || 0;
        updateHud();
        break;
      case 'ack':
        P.local[sentKey(m.id, P.stage && P.stage.phase)] = true;
        break;
      case 'nack':
        P.toast = I.ui('closed');
        render();
        break;
      case 'result':
        P.results[m.id] = { data: m.data, pts: m.pts, badges: m.badges || [] };
        if (P.me && m.score != null) P.me.score = m.score;
        P.rank = m.rank || P.rank; P.n = m.n || P.n; P.streak = m.streak || 0;
        render();
        showResult(m);
        break;
      case 'final':
        P.final = m;
        render();
        break;
      case 'closed':
        X.store('karar.pid.' + P.room, null);
        P.ended = true;
        P.timer = null;
        render();
        break;
      case 'error':
        if (m.code === 'noroom') { X.store('karar.pid.' + P.room, null); P.state = 'gone'; render(); }
        if (m.code === 'full') { P.toast = I.lang === 'en' ? 'The room is full.' : 'Oda dolu.'; render(); }
        break;
    }
  }

  function setTimer(t) {
    if (!t || t.left == null) { P.timer = t ? { id: t.id, phase: t.phase, ends: null, total: 0 } : null; return; }
    P.timer = { id: t.id, phase: t.phase, ends: Date.now() + t.left, total: t.total };
  }

  function hydrate(m) {
    const a = m.answers || {};
    Object.keys(a).forEach(function (k) {
      const v = a[k];
      P.local[k] = v;
      const parts = k.split(':');
      P.local[sentKey(parts[0], parts[1] || 'open')] = true;
    });
  }

  function send(id, data) {
    if (!P.live) return;
    P.live.send({ t: 'answer', id: id, data: data });
    buzz();
  }
  const debounced = {}, debData = {};
  function sendSoon(id, data) {
    clearTimeout(debounced[id]);
    debData[id] = data;
    debounced[id] = setTimeout(function () { debounced[id] = null; send(id, data); }, 450);
  }
  function flush(id) {
    if (!debounced[id]) return;
    clearTimeout(debounced[id]);
    debounced[id] = null;
    send(id, debData[id]);
  }

  /* ---------- rendering ---------- */
  function render() {
    if (P.ended && !P.showCompass) { endedScreen(); return; }
    if (!P.me) {
      if (P.state === 'gone') frame([el('h1', { text: I.lang === 'en' ? 'Room not found.' : 'Oda bulunamadı.' }), el('button', { type: 'button', class: 'btn primary wide', onclick: function () { P.room = ''; codeScreen(); }, text: I.ui('enterCode') })], { cls: 'center' });
      return;
    }
    if (P.showCompass) { compass(); return; }
    const st = P.stage;
    if (!st) { watch(I.ui('waitNext')); return; }
    const fn = R[st.type];
    if (fn) fn(st);
    else watch(I.ui('watch'));
  }

  function watch(title, extra) {
    frame([
      el('div', { class: 'watch' }, [el('span', { class: 'watch-dot' }), el('span', { class: 'watch-dot' }), el('span', { class: 'watch-dot' })]),
      el('h1', { text: title }),
      el('p', { class: 'muted', text: I.ui('watch') })
    ].concat(extra || []), { cls: 'center' });
  }

  function sentKey(id) { return 'sent:' + id + ':open'; }
  function sentNote(id) {
    const ph = P.stage && P.stage.id === id ? P.stage.phase : 'open';
    return P.local[sentKey(id, ph)] ? el('p', { class: 'sentnote', text: I.ui('sent') }) : null;
  }
  function pointsBox(id) {
    const r = P.results[id];
    if (!r) return null;
    return el('div', { class: 'ptsbox' + ((r.pts || 0) > 0 ? ' good' : '') }, [
      el('b', { text: (r.pts > 0 ? '+' : '') + (r.pts || 0) + ' ' + I.ui('pts') }),
      badgeRow(r.badges)
    ]);
  }
  function badgeRow(list) {
    list = (list || []).filter(function (b) { return C.BADGES[b]; });
    if (!list.length) return null;
    return el('div', { class: 'medals' }, list.map(function (b) {
      return el('div', { class: 'medal-item' }, [G.medal(b, 'sm'), el('span', { text: I.t(C.BADGES[b]) })]);
    }));
  }

  const R = {};

  R.cover = function () { watch(I.t(C.APP.title)); };
  function teamChip() {
    const t = (P.me && P.me.team) || 'm';
    return el('span', { class: 'team-chip t' + t, text: I.ui('yourTeam') + ': ' + I.t(C.TEAMS[t].label) });
  }
  R.join = function () {
    frame([
      G.pawn(P.me, 'big-pawn drop'),
      el('h1', { text: X.pseudo(P.me) }),
      el('div', null, teamChip()),
      el('p', { class: 'lead', text: I.ui('youAreIn') }),
      el('p', { class: 'muted small', text: I.ui('teamNote') })
    ], { cls: 'center' });
  };
  R.lecture = function (st) { watch(I.t((C.LECTURES[st.pub && st.pub.lecture || st.id] || { title: L('', '') }).title)); };
  R.how = R.lecture;
  R.seeds = function () { watch(I.ui('seedsTitle')); };
  R.demo = function () { watch(I.ui('demoTitle')); };
  R.break = function () { watch(I.ui('breakTitle'), [el('p', { class: 'kicker', text: I.ui('score') + ': ' + X.fmt(P.me.score) })]); };

  /* ---------- the management map ---------- */
  function mapBoard(loc, closed, sel, onPlace) {
    const S2 = G.svg;
    const g = S2('svg', { viewBox: '0 0 100 100', class: 'pmap' + (closed ? ' closed' : ''), role: 'img' });
    [['tl', 0, 0], ['tr', 50, 0], ['bl', 0, 50], ['br', 50, 50]].forEach(function (q) {
      g.appendChild(S2('rect', { x: q[1], y: q[2], width: 50, height: 50, class: 'mq ' + q[0] }));
    });
    [['tl', 2.5, 6, 'start'], ['tr', 97.5, 6, 'end'], ['bl', 2.5, 97, 'start'], ['br', 97.5, 97, 'end']].forEach(function (q) {
      const t = S2('text', { x: q[1], y: q[2], 'text-anchor': q[3], class: 'pmq-lab' });
      t.textContent = I.t(C.MAP.quads[q[0]]);
      g.appendChild(t);
    });
    C.MAP.tasks.forEach(function (t, k) {
      const xy = loc.p[t.id];
      if (!xy) return;
      const cx = xy[0], cy = 100 - xy[1];
      g.appendChild(S2('circle', { cx: cx, cy: cy, r: 4.2, class: 'pm-dot' + (sel === t.id ? ' sel' : '') }));
      const n = S2('text', { x: cx, y: cy + 1.6, 'text-anchor': 'middle', class: 'pm-num' });
      n.textContent = String(k + 1);
      g.appendChild(n);
    });
    if (!closed) {
      g.addEventListener('click', function (e) {
        const r = g.getBoundingClientRect();
        const x = Math.max(2, Math.min(98, 100 * (e.clientX - r.left) / r.width));
        const y = Math.max(2, Math.min(98, 100 - 100 * (e.clientY - r.top) / r.height));
        onPlace(Math.round(x), Math.round(y));
      });
    }
    return el('div', { class: 'pmap-wrap' }, [el('span', { class: 'pmap-y', text: I.ui('mapY') + ' ↑' }), g, el('span', { class: 'pmap-x', text: I.ui('mapX') + ' →' })]);
  }
  R.map = function (st) {
    const loc = P.local[st.id] = P.local[st.id] || { p: {} };
    if (!loc.p) loc.p = {};
    const reveal = st.phase === 'reveal';
    const closed = reveal || st.phase !== 'open' || timeUp();
    const ids = C.MAP.tasks.map(function (t) { return t.id; });
    if (!P.mapSel || ids.indexOf(P.mapSel) < 0) P.mapSel = ids.filter(function (id) { return !loc.p[id]; })[0] || ids[0];
    P.pending = function () { flush(st.id); };
    const placed = Object.keys(loc.p).length;
    const board = mapBoard(loc, closed, P.mapSel, function (x, y) {
      loc.p[P.mapSel] = [x, y];
      sendSoon(st.id, { p: loc.p });
      P.local[sentKey(st.id, 'open')] = true;
      const next = ids.filter(function (id) { return !loc.p[id]; })[0];
      if (next) P.mapSel = next;
      buzz(8);
      render();
    });
    const chips = el('div', { class: 'mchips' }, C.MAP.tasks.map(function (t, k) {
      return el('button', { type: 'button', class: 'mchip' + (P.mapSel === t.id ? ' on' : '') + (loc.p[t.id] ? ' done' : ''), disabled: closed ? true : null,
        onclick: function () { P.mapSel = t.id; render(); } }, [el('b', { text: String(k + 1) }), el('span', { text: I.t(t.t) })]);
    }));
    frame([
      el('p', { class: 'kicker', text: st.pub && st.pub.ref ? I.ui('mapAgain') : I.ui('mapTitle') }),
      el('h1', { class: 'q', text: I.ui('mapQ') }),
      closed ? null : el('p', { class: 'muted small', text: I.ui('mapHelp') }),
      board,
      el('p', { class: 'kicker', text: placed + ' / ' + C.MAP.tasks.length + ' ' + I.ui('placed') }),
      chips,
      reveal ? pointsBox(st.id) : sentNote(st.id)
    ]);
  };

  /* ---------- Yazman's suggestion ---------- */
  R.sug = function (st) {
    if (st.phase === 'intro') { watch(I.ui('sugTitle'), [el('p', { class: 'lead', text: I.ui('sugRules') })]); return; }
    if (st.phase === 'sum') { watch(I.ui('sugResult')); return; }
    const i = Number(String(st.phase).replace(/\D/g, '')) || 0;
    const Q = C.SUG[i];
    const key = st.id + ':q' + i;
    const mine = P.local[key] ? P.local[key].o : null;
    const saw = G.sawFor(P.me && P.me.pid, i);
    const head = el('p', { class: 'kicker', text: I.ui('sugOf') + ' ' + (i + 1) + ' / ' + C.SUG.length });
    if (st.phase[0] === 'q') {
      const closed = timeUp() || mine != null;
      const line = {
        tr: 'Önerim: ' + LETTERS[Q.sug] + ', ' + Q.opts[Q.sug].tr + '. ' + Q.say.tr,
        en: 'My suggestion: ' + LETTERS[Q.sug] + ', ' + Q.opts[Q.sug].en + '. ' + Q.say.en
      };
      frame([
        head,
        el('h1', { class: 'q', text: I.t(Q.q) }),
        G.sugVisual(Q.v, 'small'),
        saw ? G.castCard('kalem', line, { cls: 'ksug' }) : null,
        el('div', { class: 'sbtns' }, Q.opts.map(function (o, k) {
          return el('button', { type: 'button', class: 'sbtn' + (mine === k ? ' on' : ''), disabled: closed ? true : null,
            onclick: function () { P.local[key] = { o: k }; send(st.id, { o: k, s: saw ? 1 : 0 }); render(); } }, [el('b', { text: LETTERS[k] }), el('span', { text: I.t(o) })]);
        })),
        mine != null ? el('p', { class: 'sentnote', text: I.ui('yourAnswer') + ': ' + LETTERS[mine] }) : null
      ]);
      return;
    }
    const res = P.results[key];
    frame([
      head,
      el('h1', { class: 'q', text: I.t(Q.q) }),
      el('div', { class: 'sverdict' }, [el('span', { text: I.ui('sugAnswer') }), el('b', { text: LETTERS[Q.ans] + '   ' + I.t(Q.opts[Q.ans]) })]),
      saw ? el('p', { class: 'kicker', text: I.ui('sugWas') + ': ' + LETTERS[Q.sug] + ' (' + (Q.sug === Q.ans ? I.ui('correct') : I.ui('wrong')) + ')' }) : null,
      res ? pointsBox(key) : el('p', { class: 'muted', text: mine == null ? I.ui('noAnswer') : I.ui('yourAnswer') + ': ' + LETTERS[mine] }),
      el('p', { class: 'note', text: I.t(Q.exp) })
    ]);
  };

  /* ---------- six months later ---------- */
  function measureLabel(id) { const m = C.GOV.measures.filter(function (x) { return x.id === id; })[0]; return m ? I.t(m.t) : id; }
  R.gov = function (st) {
    const loc = P.local[st.id] = P.local[st.id] || { g: [] };
    if (!loc.g) loc.g = [];
    if (st.phase === 'run') {
      const r = P.results[st.id];
      frame([
        el('p', { class: 'kicker', text: I.ui('govTitle') }),
        el('h1', { text: I.ui('govWait') }),
        loc.g.length ? el('div', { class: 'gpicked' }, loc.g.map(function (id) { return el('span', { text: measureLabel(id) }); })) : el('p', { class: 'muted', text: I.ui('noAnswer') }),
        r ? el('div', { class: 'govme' }, [el('span', { text: I.ui('govYours') }), el('b', { text: r.data.overall + ' / 100' })])
          : (loc.g.length ? el('p', { class: 'muted', text: I.ui('govCounted') }) : null),
        r ? pointsBox(st.id) : null
      ], { cls: 'center' });
      return;
    }
    const closed = st.phase !== 'open' || timeUp();
    const full = loc.g.length >= C.GOV.pick;
    P.pending = function () { flush(st.id); };
    frame([
      el('p', { class: 'kicker', text: I.ui('govTitle') }),
      el('h1', { class: 'q', text: I.ui('govHelp') }),
      el('div', { class: 'glist' }, C.GOV.measures.map(function (m) {
        const on = loc.g.indexOf(m.id) >= 0;
        return el('button', { type: 'button', class: 'gopt' + (on ? ' on' : ''), disabled: closed || (!on && full) ? true : null,
          onclick: function () {
            const k = loc.g.indexOf(m.id);
            if (k >= 0) loc.g.splice(k, 1); else if (loc.g.length < C.GOV.pick) loc.g.push(m.id);
            sendSoon(st.id, { g: loc.g.slice() });
            P.local[sentKey(st.id)] = true;
            buzz(8);
            render();
          } },
          [el('b', { text: I.t(m.t) }), el('span', { text: I.t(m.d) })]);
      })),
      el('div', { class: 'remain' + (full ? ' full' : '') }, [el('span', { text: I.ui('govChosen') }), el('b', { text: loc.g.length + ' / ' + C.GOV.pick })]),
      P.local[sentKey(st.id)] && loc.g.length ? el('p', { class: 'sentnote', text: I.ui('govSaved') }) : el('p', { class: 'muted small', text: I.ui('govAuto') })
    ]);
  };

  R.alloc = function (st) {
    const cr0 = C.CRISES[(st.pub && st.pub.crisis) || 'c1'] || C.CRISES.c1;
    if (st.phase === 'card') {
      frame([el('div', { class: 'paper notice small' }, [el('div', { class: 'notice-kicker', text: I.ui('eventCard') }), el('h2', { text: I.t(cr0.title) }), el('p', { text: I.t(cr0.body) }),
        G.castCard('c1', C.CAST.c1.say, { cls: 'on-paper' })]), el('p', { class: 'muted', text: I.ui('watch') })]);
      return;
    }
    const loc = P.local[st.id] = P.local[st.id] || { a: {} };
    const ids = C.ACTORS.map(function (a) { return a.id; });
    ids.forEach(function (k) { if (loc.a[k] == null) loc.a[k] = 0; });
    const total = ids.reduce(function (s, k) { return s + loc.a[k]; }, 0);
    const reveal = st.phase === 'reveal';
    const closed = reveal || st.phase !== 'open' || timeUp();
    const cr = cr0;
    P.pending = function () { if (!P.local[sentKey(st.id, 'open')] && total === 100) { send(st.id, { a: loc.a }); P.local[sentKey(st.id, 'open')] = true; } };
    const rows = C.ACTORS.map(function (a) {
      const set = function (d) {
        const nv = Math.max(0, Math.min(100, loc.a[a.id] + d));
        if (d > 0 && total + d > 100) return;
        loc.a[a.id] = nv;
        render();
      };
      return el('div', { class: 'arow' + (a.id === 'tool' ? ' tool' : '') }, [
        el('span', { class: 'alabel', text: I.t(a.t) }),
        el('button', { type: 'button', class: 'astep', disabled: closed ? true : null, onclick: function () { set(-5); }, 'aria-label': '-5', text: '−' }),
        el('b', { class: 'aval', text: String(loc.a[a.id]) }),
        el('button', { type: 'button', class: 'astep', disabled: closed ? true : null, onclick: function () { set(5); }, 'aria-label': '+5', text: '+' })
      ]);
    });
    frame([
      el('p', { class: 'kicker', text: I.t(cr.title) }),
      el('h1', { class: 'q', text: I.ui('allocHelp') }),
      el('div', { class: 'alist' }, rows),
      el('div', { class: 'remain' + (total === 100 ? ' full' : '') }, [el('span', { text: I.ui('remaining') }), el('b', { text: String(100 - total) })]),
      reveal ? pointsBox(st.id) : el('button', { type: 'button', class: 'btn primary wide', disabled: total === 100 && !closed ? null : true,
        onclick: function () { send(st.id, { a: loc.a }); P.local[sentKey(st.id, 'open')] = true; render(); }, text: I.ui('send') }),
      reveal ? el('div', { class: 'reveal-text' }, I.t(C.ALLOC_REVEAL).map(function (p) { return el('p', { text: p }); })) : sentNote(st.id)
    ]);
  };

  R.results = function () {
    const f = P.final;
    if (!f) { watch(I.ui('waitNext')); return; }
    const pf = C.PROFILES[f.profile] || C.PROFILES.balanced;
    frame([
      el('p', { class: 'kicker', text: I.ui('yourProfile') }),
      el('h1', { class: 'profile', text: I.t(pf.t) }),
      el('p', { class: 'lead', text: I.t(pf.d) }),
      el('div', { class: 'scorebig' }, [el('b', { text: X.fmt(f.score) }), el('span', { text: I.ui('pts') + '   ' + I.ui('rank') + ' ' + f.rank + ' / ' + f.n })]),
      badgeRow(f.badges),
      el('button', { type: 'button', class: 'btn primary wide', onclick: function () { P.showCompass = true; render(); }, text: I.ui('openCompass') })
    ], { cls: 'center' });
  };

  R.end = function () {
    frame([
      el('h1', { text: I.ui('thanks') }),
      el('p', { class: 'lead', text: I.t(C.APP.tagline) }),
      P.final ? el('button', { type: 'button', class: 'btn primary wide', onclick: function () { P.showCompass = true; render(); }, text: I.ui('openCompass') }) : null,
      el('a', { class: 'btn ghost wide', href: C.APP.repo, target: '_blank', rel: 'noopener', text: I.ui('sourceCode') }),
      hostNote()
    ], { cls: 'center' });
  };

  /* The presenter ended the session: the room is closed and takes no new answers. */
  function endedScreen() {
    frame([
      el('h1', { text: I.ui('sessionEnded') }),
      P.me ? el('p', { class: 'lead', text: I.ui('thanksJoin') }) : null,
      P.me && P.final ? el('button', { type: 'button', class: 'btn primary wide', onclick: function () { P.showCompass = true; render(); }, text: I.ui('openCompass') }) : null,
      P.me ? null : el('button', { type: 'button', class: 'btn primary wide', onclick: function () { P.ended = false; P.live = null; P.room = ''; codeScreen(); }, text: I.ui('enterCode') }),
      el('a', { class: 'btn ghost wide', href: C.APP.repo, target: '_blank', rel: 'noopener', text: I.ui('sourceCode') }),
      hostNote()
    ], { cls: 'center' });
  }

  /* ---------- compass ---------- */
  function compass() {
    const f = P.final || {};
    const pf = C.PROFILES[f.profile] || C.PROFILES.balanced;
    const mapIds = C.STAGES.filter(function (s) { return s.type === 'map'; }).map(function (s) { return s.id; }).reverse();
    let mine = {};
    mapIds.some(function (id) { const p = P.local[id] && P.local[id].p; if (p && Object.keys(p).length) { mine = p; return true; } return false; });
    const quads = { br: [], tr: [], tl: [], bl: [] };
    C.MAP.tasks.forEach(function (t) { const xy = mine[t.id]; if (xy) quads[(xy[1] >= 50 ? 't' : 'b') + (xy[0] >= 50 ? 'r' : 'l')].push(I.t(t.t)); });
    const exp = f.exp || {};
    const en = I.lang === 'en';
    const d = new Date();
    X.clear(app);
    app.appendChild(el('div', { class: 'compass paper' }, [
      el('div', { class: 'cp-head' }, [ui.logo('logo'), el('div', null, [el('b', { text: I.ui('compass') }), el('span', { text: X.pseudo(P.me) + '   ' + d.toLocaleDateString(en ? 'en-GB' : 'tr-TR') })])]),
      el('div', { class: 'cp-profile' }, [el('b', { text: I.t(pf.t) }), el('span', { text: I.t(pf.d) })]),
      el('h3', { text: I.ui('compassMap') }),
      el('div', { class: 'cp-quads' }, ['br', 'tr', 'tl', 'bl'].map(function (q) {
        return el('div', { class: 'cp-q ' + q }, [el('b', { text: I.t(C.MAP.quads[q]) }), el('span', { text: quads[q].join(', ') || '–' })]);
      })),
      el('h3', { text: I.ui('compassExp') }),
      el('p', { text: exp.n ? (en
        ? exp.acc + ' of ' + exp.n + ' answers correct. Wrong suggestions followed: ' + (exp.fw || 0) + ' of ' + (exp.sw || 0) + '.'
        : 'Doğru yanıt: ' + exp.acc + ' / ' + exp.n + '. Uyulan yanlış öneri: ' + (exp.fw || 0) + ' / ' + (exp.sw || 0) + '.') : '–' }),
      f.gov ? el('h3', { text: I.ui('compassGov') }) : null,
      f.gov ? el('p', { text: f.gov.picks.map(measureLabel).join(', ') + '   (' + I.ui('govOverall') + ': ' + f.gov.overall + ' / 100)' }) : null,
      el('h3', { text: I.t(C.LECTURES.l_check.title) }),
      el('ol', { class: 'rules' }, C.RULES.map(function (r) { const s = I.t(r); const k = s.indexOf(':'); return el('li', null, [el('b', { text: s.slice(0, k) }), el('span', { text: s.slice(k + 1) })]); })),
      (f.badges || []).length ? el('div', { class: 'badges' }, f.badges.filter(function (b) { return C.BADGES[b]; }).map(function (b) { return el('span', { class: 'badge', text: I.t(C.BADGES[b]) }); })) : null,
      el('p', { class: 'cp-foot', text: I.t(C.APP.name) + ', ' + I.t(C.APP.host) + ', ' + I.t(C.APP.date) }),
      el('p', { class: 'cp-foot', text: I.ui('trainer') + ': ' + C.APP.presenter + ', ' + I.t(C.APP.center) + '   ' + I.ui('developedBy') + ': ' + C.APP.developer + '   ' + C.APP.repo.replace('https://', '') }),
      el('div', { class: 'cp-actions' }, [
        el('button', { type: 'button', class: 'btn primary', onclick: function () { window.print(); }, text: I.ui('print') }),
        el('button', { type: 'button', class: 'btn ghost', onclick: function () { P.showCompass = false; render(); }, text: '←' })
      ])
    ]));
  }

  document.addEventListener('karar:lang', function () {
    if (P.me) render();
    else if (P.room && !P.profile) { if (P.step === 'profile') profileScreen(); else roleScreen(); }
    else if (!P.room) codeScreen();
  });
  start();
})();
