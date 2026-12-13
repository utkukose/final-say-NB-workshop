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
  const ZONES = [C.UI.zone1, C.UI.zone2, C.UI.zone3];
  const DEC = ['sign', 'edit', 'reject', 'expert'];
  const DEC_LABEL = { sign: C.UI.dSign, edit: C.UI.dEdit, reject: C.UI.dReject, expert: C.UI.dExpert };
  const TEMPS = [0.1, 0.3, 0.5, 0.7, 0.9];

  function decimal(x) { return x.toFixed(1).replace('.', I.lang === 'tr' ? ',' : '.'); }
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
    const conn = P.state === 'online' || !P.live ? null : el('div', { class: 'pconn', text: P.state === 'gone' ? (I.lang === 'en' ? 'Room not found.' : 'Oda bulunamadı.') : I.ui('reconnecting') });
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
  function resultLine(id, r, pts) {
    const d = (r && r.data) || {};
    const en = I.lang === 'en';
    if (id.indexOf('wheel:') === 0) {
      if (d.o === d.landed) return en ? 'Kalem picked your token.' : 'Kalem sizin tahmininizi seçti.';
      if (d.o === d.top) return en ? 'You chose the most likely token.' : 'En olası token\'ı seçtiniz.';
      return en ? 'The wheel did not stop on your token.' : 'Çark bu tur sizin tahmininizde durmadı.';
    }
    if (id.indexOf('quiz:') === 0) return d.ok ? (I.ui('correct') + '   ' + X.num(d.el, 1) + ' ' + I.ui('secs')) : I.ui('wrong');
    if (d.hits) return d.hits.length + ' ' + I.ui('caught') + '   ' + (d.missed || []).length + ' ' + I.ui('missed');
    if (d.total != null) return d.correct + ' / ' + d.total + ' ' + (en ? 'placed correctly' : 'doğru yerleştirme');
    if (d.recall != null) return I.ui('maskRate') + ' ' + X.pc(d.recall);
    if (d.tool != null) return d.tool <= 5 ? (en ? 'You kept the responsibility with people.' : 'Sorumluluğu insanlarda tuttunuz.') : (en ? 'You gave the AI tool ' + d.tool + ' points.' : 'YZ aracına ' + d.tool + ' puan verdiniz.');
    return '';
  }
  function showResult(m) {
    const pts = m.pts || 0;
    const moved = m.prevRank && m.rank ? m.prevRank - m.rank : 0;
    const body = [
      el('div', { class: 'mo-pts', text: (pts > 0 ? '+' : '') + pts }),
      el('div', { class: 'mo-unit', text: I.ui('pts') }),
      el('div', { class: 'mo-line', text: resultLine(m.id, m, pts) }),
      m.rank ? el('div', { class: 'mo-rank' }, [
        el('span', { text: I.ui('rank') + ' ' + m.rank + ' / ' + m.n }),
        moved ? el('b', { class: moved > 0 ? 'up' : 'down', text: (moved > 0 ? '▲' : '▼') + Math.abs(moved) }) : null
      ]) : null,
      m.streak >= 2 ? el('div', { class: 'mo-streak', text: m.streak + ' ' + I.ui('streakLine') }) : null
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
      el('a', { class: 'btn ghost wide', href: 'solo.html', text: I.ui('solo') })
    ], { cls: 'center' });
    setTimeout(function () { input.focus(); }, 50);
  }

  function groupScreen() {
    const pick = function (g) { P.group = g; buzz(); connect(); };
    frame([
      el('p', { class: 'kicker', text: I.ui('room') + ' ' + P.room }),
      el('h1', { text: I.ui('chooseGroup') }),
      el('button', { type: 'button', class: 'gbtn ga', onclick: function () { pick('a'); } }, [el('b', { text: I.t(C.GROUPS.a.label) }), el('span', { text: I.t(C.GROUPS.a.hint) })]),
      el('button', { type: 'button', class: 'gbtn gi', onclick: function () { pick('i'); } }, [el('b', { text: I.t(C.GROUPS.i.label) }), el('span', { text: I.t(C.GROUPS.i.hint) })]),
      el('p', { class: 'muted', text: I.ui('noData') })
    ], { cls: 'center' });
  }

  function start() {
    if (!P.room) { codeScreen(); return; }
    const pid = X.store('karar.pid.' + P.room);
    if (pid) { connect(pid); return; }
    X.api('/api/rooms/' + P.room).then(function (info) {
      if (!info.exists) { P.room = ''; P.toast = I.lang === 'en' ? 'Room not found.' : 'Oda bulunamadı.'; codeScreen(); return; }
      groupScreen();
    }).catch(function () { groupScreen(); });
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
        if (!P.me && P.group) P.live.send({ t: 'join', group: P.group });
        if (!P.group) groupScreen();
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
      if (k.slice(-5) === ':vote') P.local[k] = { comp: v.comp || [], tone: v.tone, temp: v.temp };
      else if (k.slice(-5) === ':hunt') P.local[k] = { flags: v.flags || [], d: v.d };
      else P.local[k] = v;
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

  function sentKey(id, phase) { return 'sent:' + id + ':' + (phase === 'vote' || phase === 'hunt' ? phase : 'open'); }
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
  R.board = function () {
    frame([
      el('p', { class: 'kicker', text: I.ui('standings') }),
      G.pawn(P.me, 'big-pawn'),
      el('h1', { text: X.pseudo(P.me) }),
      el('div', null, teamChip()),
      el('div', { class: 'scorebig' }, [el('b', { text: X.fmt(P.me.score || 0) }), el('span', { text: I.ui('pts') + (P.rank ? '   ' + I.ui('rank') + ' ' + P.rank + ' / ' + P.n : '') })]),
      P.streak >= 2 ? el('p', { class: 'kicker', text: P.streak + ' ' + I.ui('streakLine') }) : null,
      badgeRow(P.me.badges)
    ], { cls: 'center' });
  };

  function wheelSentence(W, token) {
    const after = I.t(W.after);
    return el('p', { class: 'wsentence paper small' }, [
      I.t(W.before) + ' ',
      el('span', { class: 'wblank' + (token ? ' filled' : ''), text: token || '' }),
      (/^[.,;:]/.test(after) ? '' : ' ') + after
    ]);
  }
  R.wheel = function (st) {
    const r = Number(String(st.phase).replace(/\D/g, '')) || 0;
    const W = C.WHEEL[r];
    const labels = W.cands.map(function (c) { return I.t(c.v); });
    const key = st.id + ':bet' + r;
    const mine = P.local[key] ? P.local[key].o : null;
    const res = P.results[st.id + ':r' + r];
    const kicker = el('p', { class: 'kicker', text: I.ui('wheelTitle') + '   ' + I.ui('wheelRound') + ' ' + (r + 1) + ' / ' + C.WHEEL.length });
    if (st.phase.indexOf('bet') === 0) {
      const closed = timeUp() || mine != null;
      frame([
        kicker,
        el('h1', { class: 'q', text: I.ui('wheelBet') }),
        wheelSentence(W, null),
        el('div', { class: 'wbtns' }, labels.map(function (lb, i) {
          return el('button', { type: 'button', class: 'wbtn c' + i + (mine === i ? ' on' : ''), disabled: closed ? true : null,
            onclick: function () { P.local[key] = { o: i }; send(st.id, { o: i }); render(); }, text: lb });
        })),
        mine != null ? el('p', { class: 'sentnote', text: I.ui('wheelYou') + ': ' + labels[mine] }) : null,
        el('p', { class: 'muted small', text: I.ui('wheelRule') })
      ]);
      return;
    }
    if (!res) {
      frame([
        kicker,
        el('div', { class: 'watch' }, [el('span', { class: 'watch-dot' }), el('span', { class: 'watch-dot' }), el('span', { class: 'watch-dot' })]),
        el('h1', { text: I.ui('waitSpin') }),
        wheelSentence(W, null),
        el('p', { class: 'kicker', text: mine != null ? I.ui('wheelYou') + ': ' + labels[mine] : I.ui('noAnswer') })
      ], { cls: 'center' });
      return;
    }
    const d = res.data;
    frame([
      kicker,
      wheelSentence(W, labels[d.landed]),
      el('div', { class: 'wsum' }, [
        el('div', null, [el('span', { text: I.ui('wheelPicked') }), el('b', { text: labels[d.landed] })]),
        el('div', null, [el('span', { text: I.ui('wheelTop') }), el('b', { text: labels[d.top] })]),
        el('div', null, [el('span', { text: I.ui('wheelYou') }), el('b', { text: d.o != null ? labels[d.o] : '–' })])
      ]),
      pointsBox(st.id + ':r' + r),
      el('p', { class: 'note', text: I.t(W.lesson) })
    ]);
  };

  R.quiz = function (st) {
    if (st.phase === 'intro') { watch(I.ui('quizTitle'), [el('p', { class: 'lead', text: I.ui('quizRules') })]); return; }
    const i = Number(String(st.phase).replace(/\D/g, '')) || 0;
    const Q = C.QUIZ[i];
    const key = st.id + ':q' + i;
    const mine = P.local[key] ? P.local[key].o : null;
    const lab = function (o) { return o === 0 ? I.ui('quizFact') : I.ui('quizMyth'); };
    const head = el('p', { class: 'kicker', text: I.ui('quizOf') + ' ' + (i + 1) + ' / ' + C.QUIZ.length });
    if (st.phase[0] === 'q') {
      const closed = timeUp() || mine != null;
      frame([
        head,
        el('h1', { class: 'qtext', text: I.t(Q.q) }),
        el('div', { class: 'qbtns' }, [0, 1].map(function (o) {
          return el('button', { type: 'button', class: 'qbtn ' + (o === 0 ? 'fact' : 'myth') + (mine === o ? ' on' : ''), disabled: closed ? true : null,
            onclick: function () { P.local[key] = { o: o }; send(st.id, { o: o }); render(); }, text: lab(o) });
        })),
        mine != null ? el('p', { class: 'sentnote', text: I.ui('yourAnswer') + ': ' + lab(mine) }) : null
      ]);
      return;
    }
    const res = P.results[key];
    frame([
      head,
      el('h1', { class: 'qtext', text: I.t(Q.q) }),
      el('div', { class: 'qverdict ' + (Q.a === 0 ? 'fact' : 'myth'), text: lab(Q.a) }),
      res ? pointsBox(key) : el('p', { class: 'muted', text: mine == null ? I.ui('noAnswer') : I.ui('yourAnswer') + ': ' + lab(mine) }),
      el('p', { class: 'note', text: I.t(Q.why) })
    ]);
  };
  R.lecture = function (st) { watch(I.t((C.LECTURES[st.pub && st.pub.lecture || st.id] || { title: L('', '') }).title)); };
  R.seeds = function () { watch(I.ui('seedsTitle')); };
  R.break = function () { watch(I.ui('breakTitle'), [el('p', { class: 'kicker', text: I.ui('score') + ': ' + X.fmt(P.me.score) })]); };

  R.poll = function (st, pollKey, extra) {
    const Pq = C.POLLS[pollKey || st.id];
    const cur = (P.local[st.id] || {}).o;
    const open = st.phase === 'open' && !timeUp();
    frame((extra || []).concat([
      el('h1', { class: 'q', text: I.t(Pq.q) }),
      el('div', { class: 'opts' }, Pq.opts.map(function (o, i) {
        return el('button', { type: 'button', class: 'opt' + (cur === i ? ' on' : ''), disabled: open ? null : true,
          onclick: function () { P.local[st.id] = { o: i }; send(st.id, { o: i }); render(); }, text: I.t(o) });
      })),
      sentNote(st.id),
      st.phase === 'reveal' && Pq.note ? el('p', { class: 'note strong', text: I.t(Pq.note) }) : null
    ]));
  };

  R.crisis = function (st) {
    const cid = (st.pub && st.pub.crisis) || 'c3';
    const cr = C.CRISES[cid];
    R.poll(st, 'p_crisis', [el('div', { class: 'paper notice small' }, [el('h2', { text: I.t(cr.title) }), el('p', { text: I.t(cr.body) }),
      C.CAST[cid] ? G.castCard(cid, C.CAST[cid].say, { cls: 'on-paper' }) : null])]);
  };

  R.slider = function (st) {
    const v = (P.local[st.id] || {}).v;
    const val = el('div', { class: 'slider-val', text: v != null ? String(Math.round(v)) : '–' });
    const range = el('input', { type: 'range', min: '0', max: '100', step: '1', value: String(v != null ? v : 50), class: 'range', 'aria-label': I.t(C.TRUST.q) });
    range.addEventListener('input', function () { val.textContent = range.value; });
    const closed = st.phase !== 'open' || timeUp();
    if (closed) range.disabled = true;
    P.pending = function () { if (!P.local[sentKey(st.id, 'open')]) { const x = Number(range.value); P.local[st.id] = { v: x }; send(st.id, { v: x }); P.local[sentKey(st.id, 'open')] = true; } };
    frame([
      el('h1', { class: 'q', text: I.t(C.TRUST.q) }),
      val, range,
      el('div', { class: 'range-axis' }, [el('span', { text: I.t(C.TRUST.lo) }), el('span', { text: I.t(C.TRUST.hi) })]),
      el('button', { type: 'button', class: 'btn primary wide', disabled: closed ? true : null,
        onclick: function () { const x = Number(range.value); P.local[st.id] = { v: x }; send(st.id, { v: x }); P.local[sentKey(st.id, 'open')] = true; render(); }, text: I.ui('send') }),
      sentNote(st.id)
    ]);
  };

  R.cards = function (st) {
    const loc = P.local[st.id] = P.local[st.id] || { a: {} };
    const reveal = st.phase === 'reveal';
    const closed = reveal || st.phase !== 'open' || timeUp();
    const done = Object.keys(loc.a).length;
    const list = el('div', { class: 'cardlist' });
    P.pending = function () { flush(st.id); };
    C.CARDS.forEach(function (c) {
      const mine = loc.a[c.id];
      const row = el('div', { class: 'pcard' + (reveal ? (mine === c.z ? ' right' : ' wrong') : '') }, [
        el('p', { text: I.t(c.t) }),
        el('div', { class: 'zones' }, ZONES.map(function (z, i) {
          return el('button', { type: 'button', class: 'zone z' + (i + 1) + (mine === i + 1 ? ' on' : '') + (reveal && c.z === i + 1 ? ' ref' : ''),
            disabled: closed ? true : null,
            onclick: function () { loc.a[c.id] = i + 1; sendSoon(st.id, { a: loc.a }); render(); }, text: I.t(z) });
        })),
        reveal && mine !== c.z ? el('p', { class: 'why', text: I.t(c.why) }) : null
      ]);
      list.appendChild(row);
    });
    frame([
      el('h1', { class: 'q', text: I.ui('sortHelp') }),
      el('p', { class: 'kicker', text: done + ' / ' + C.CARDS.length }),
      reveal ? pointsBox(st.id) : null,
      list,
      sentNote(st.id)
    ]);
  };

  function caseParams(st) { return st.pub && st.pub.params ? st.pub.params : null; }

  R.case = function (st) {
    const sc = K.get((st.pub && st.pub.sc) || 's1');
    const ph = st.phase;
    if (ph === 'brief') {
      frame([el('p', { class: 'kicker', text: I.t(sc.kind) }), el('h1', { text: I.t(sc.title) }),
        C.CAST[sc.id] ? G.castCard(sc.id, C.CAST[sc.id].say) : null,
        el('p', { class: 'lead', text: I.t(sc.brief) }), ui.sourcesBox(sc, false)]);
      return;
    }
    if (ph === 'vote') {
      const key = st.id + ':vote';
      const loc = P.local[key] = P.local[key] || { comp: [], tone: 'formal', temp: 0.5 };
      const closed = timeUp();
      const push = function () { if (closed) return; sendSoon(st.id, { comp: loc.comp, tone: loc.tone, temp: loc.temp }); render(); };
      P.pending = function () { flush(st.id); };
      frame([
        el('h1', { class: 'q', text: I.ui('promptVote') }),
        el('pre', { class: 'prompt mono small', text: I.t(sc.prompt) }),
        el('div', { class: 'toggles' }, sc.components.map(function (c) {
          const on = loc.comp.indexOf(c.id) >= 0;
          return el('button', { type: 'button', class: 'tgl' + (on ? ' on' : ''), 'aria-pressed': on ? 'true' : 'false', disabled: closed ? true : null,
            onclick: function () { const i = loc.comp.indexOf(c.id); if (i >= 0) loc.comp.splice(i, 1); else loc.comp.push(c.id); push(); } }, [
            el('span', { class: 'tgl-box' }), el('span', { text: I.t(c.label) })
          ]);
        })),
        el('h3', { text: I.ui('toneVote') }),
        el('div', { class: 'seg' }, ['formal', 'plain', 'persuasive'].map(function (t) {
          return el('button', { type: 'button', class: loc.tone === t ? 'on' : '', disabled: closed ? true : null, onclick: function () { loc.tone = t; push(); }, text: I.t(K.TONE_LABEL[t]) });
        })),
        el('h3', { text: I.ui('tempVote') }),
        el('div', { class: 'seg' }, TEMPS.map(function (t) {
          return el('button', { type: 'button', class: loc.temp === t ? 'on' : '', disabled: closed ? true : null, onclick: function () { loc.temp = t; push(); }, text: decimal(t) });
        })),
        el('div', { class: 'range-axis' }, [el('span', { text: I.ui('tempLow') }), el('span', { text: I.ui('tempHigh') })]),
        sentNote(st.id)
      ]);
      return;
    }
    const params = caseParams(st);
    if (ph === 'prompt') {
      frame([el('h1', { class: 'q', text: I.ui('finalPrompt') }), params ? el('pre', { class: 'prompt mono', text: K.promptText(params, I.lang) }) : null]);
      return;
    }
    if (ph === 'gen' || !params) { watch(I.ui('kalemWriting')); return; }
    const rendered = K.render(K.plan(params), I.lang);
    if (st.pub.hash) {
      const mine = K.textHash(K.render(K.plan(params), 'tr'));
      if (mine !== st.pub.hash) P.toast = I.lang === 'en' ? 'Version mismatch: please reload the page.' : 'Sürüm farkı: Lütfen sayfayı yenileyiniz.';
    }
    const key = st.id + ':hunt';
    const loc = P.local[key] = P.local[key] || { flags: [], d: null };
    if (ph === 'hunt') {
      const closed = timeUp();
      const sentNow = function () { send(st.id, { flags: loc.flags, d: loc.d }); P.local[sentKey(st.id, 'hunt')] = true; };
      P.pending = function () { if (!P.local[sentKey(st.id, 'hunt')] && (loc.d || loc.flags.length)) sentNow(); };
      const doc = new ui.DocView(rendered, { block: true, tappable: !closed, onToggle: function (f) { loc.flags = f; } });
      doc.setFlags(loc.flags);
      frame([
        el('p', { class: 'kicker', text: I.ui('huntHelp') }),
        doc.el,
        ui.sourcesBox(sc, false),
        el('h3', { text: I.ui('decision') }),
        el('div', { class: 'decs' }, DEC.map(function (d) {
          return el('button', { type: 'button', class: 'dec d-' + d + (loc.d === d ? ' on' : ''), disabled: closed ? true : null, onclick: function () { loc.d = d; render(); }, text: I.t(DEC_LABEL[d]) });
        })),
        el('button', { type: 'button', class: 'btn primary wide', disabled: loc.d && !closed ? null : true,
          onclick: function () { sentNow(); render(); }, text: I.ui('send') }),
        sentNote(st.id)
      ]);
      return;
    }
    if (ph === 'reveal') {
      const doc = new ui.DocView(rendered, { block: true });
      doc.setFlags(loc.flags);
      doc.reveal();
      const r = (P.results[st.id] || {}).data;
      const exps = doc.explanations().filter(function (x) { return x.flaw || x.lucky; });
      frame([
        el('h1', { class: 'q', text: I.ui('revealTitle') }),
        pointsBox(st.id),
        r ? el('div', { class: 'tally' }, [
          el('span', { class: 'ok', text: (r.hits || []).length + ' ' + I.ui('caught') }),
          el('span', { class: 'miss', text: (r.missed || []).length + ' ' + I.ui('missed') }),
          el('span', { class: 'fp', text: (r.false || []).length + ' ' + I.ui('falseFlag') })
        ]) : null,
        doc.el,
        exps.length ? el('div', { class: 'exps' }, exps.map(function (x) {
          return el('div', { class: 'exp' + (x.lucky ? ' lucky' : '') }, [
            el('div', { class: 'exp-head' }, [x.mark ? el('b', { class: 'exp-mark', text: String(x.mark) }) : null, el('span', { class: 'exp-type', text: x.flaw ? I.t(K.FLAWS[x.flaw].label) : I.ui('lucky') })]),
            el('p', { text: x.text })
          ]);
        })) : el('p', { class: 'clean', text: I.ui('clean') }),
        sc.hidden ? el('div', { class: 'hidden-reveal' }, [el('h3', { text: I.lang === 'en' ? 'The hidden instruction' : 'Gizli talimat' }), el('p', { class: 'mono', text: I.t(sc.hidden) })]) : null
      ]);
    }
  };

  R.mask = function (st) {
    const loc = P.local[st.id] = P.local[st.id] || { m: [] };
    const reveal = st.phase === 'reveal';
    const closed = reveal || st.phase !== 'open' || timeUp();
    const r = (P.results[st.id] || {}).data;
    const body = el('p', { class: 'chips' });
    P.pending = function () { if (!P.local[sentKey(st.id, 'open')]) { send(st.id, { m: loc.m }); P.local[sentKey(st.id, 'open')] = true; } };
    C.MASK.chips.forEach(function (c, i) {
      const on = loc.m.indexOf(i) >= 0;
      const missed = reveal && r && (r.missed || []).indexOf(i) >= 0;
      const chip = el('button', { type: 'button', class: 'chip' + (on ? ' masked' : '') + (reveal ? (c.cat ? ' cat-' + c.cat : ' cat-none') : '') + (missed ? ' missed' : ''),
        disabled: closed ? true : null,
        onclick: function () { const k = loc.m.indexOf(i); if (k >= 0) loc.m.splice(k, 1); else loc.m.push(i); render(); } }, I.t(c.t));
      body.appendChild(chip);
      body.appendChild(document.createTextNode(' '));
    });
    frame([
      el('h1', { class: 'q', text: I.ui('maskHelp') }),
      reveal ? pointsBox(st.id) : null,
      el('div', { class: 'paper mail' }, [el('div', { class: 'meta', text: I.t(C.MASK.title) }), body]),
      reveal ? el('p', { class: 'note', text: I.t(C.MASK.note) }) : el('button', { type: 'button', class: 'btn primary wide', disabled: closed ? true : null,
        onclick: function () { send(st.id, { m: loc.m }); P.local[sentKey(st.id, 'open')] = true; render(); }, text: I.ui('send') }),
      reveal ? null : sentNote(st.id)
    ]);
  };

  R.alloc = function (st) {
    const loc = P.local[st.id] = P.local[st.id] || { a: {} };
    const ids = C.ACTORS.map(function (a) { return a.id; });
    ids.forEach(function (k) { if (loc.a[k] == null) loc.a[k] = 0; });
    const total = ids.reduce(function (s, k) { return s + loc.a[k]; }, 0);
    const reveal = st.phase === 'reveal';
    const closed = reveal || st.phase !== 'open' || timeUp();
    const cr = C.CRISES[(st.pub && st.pub.crisis) || 'c3'];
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
      el('a', { class: 'btn ghost wide', href: C.APP.repo, target: '_blank', rel: 'noopener', text: I.ui('sourceCode') })
    ], { cls: 'center' });
  };

  /* ---------- compass ---------- */
  function compass() {
    const cards = ((P.local.cards || {}).a) || {};
    const f = P.final || {};
    const pf = C.PROFILES[f.profile] || C.PROFILES.balanced;
    const zoneList = function (z) {
      const items = C.CARDS.filter(function (c) { return cards[c.id] === z; });
      if (!items.length) return el('p', { class: 'muted', text: '–' });
      return el('ul', null, items.map(function (c) {
        return el('li', { class: c.z === z ? 'agree' : 'differ' }, [I.t(c.t), c.z !== z ? el('em', { text: ' (' + (I.lang === 'en' ? 'reference: ' : 'kaynak görüş: ') + I.t(ZONES[c.z - 1]) + ')' }) : null]);
      }));
    };
    const d = new Date();
    X.clear(app);
    app.appendChild(el('div', { class: 'compass paper' }, [
      el('div', { class: 'cp-head' }, [ui.logo('logo'), el('div', null, [el('b', { text: I.ui('compass') }), el('span', { text: X.pseudo(P.me) + '   ' + d.toLocaleDateString(I.lang === 'tr' ? 'tr-TR' : 'en-GB') })])]),
      el('div', { class: 'cp-profile' }, [el('b', { text: I.t(pf.t) }), el('span', { text: I.t(pf.d) })]),
      el('h3', { text: I.t(C.UI.zone1) }), zoneList(1),
      el('h3', { text: I.t(C.UI.zone2) }), zoneList(2),
      el('h3', { text: I.t(C.UI.zone3) }), zoneList(3),
      el('h3', { text: I.t(C.LECTURES.l_check.title) }),
      el('ol', { class: 'rules' }, C.RULES.map(function (r) { const s = I.t(r); const k = s.indexOf(':'); return el('li', null, [el('b', { text: s.slice(0, k) }), el('span', { text: s.slice(k + 1) })]); })),
      (f.badges || []).length ? el('div', { class: 'badges' }, f.badges.map(function (b) { return el('span', { class: 'badge', text: I.t(C.BADGES[b]) }); })) : null,
      el('p', { class: 'cp-foot', text: I.t(C.APP.name) + '   ' + C.APP.repo.replace('https://', '') }),
      el('div', { class: 'cp-actions' }, [
        el('button', { type: 'button', class: 'btn primary', onclick: function () { window.print(); }, text: I.ui('print') }),
        el('button', { type: 'button', class: 'btn ghost', onclick: function () { P.showCompass = false; render(); }, text: '←' })
      ])
    ]));
  }

  document.addEventListener('karar:lang', function () { if (P.me) render(); else if (P.room) groupScreen(); else codeScreen(); });
  start();
})();
