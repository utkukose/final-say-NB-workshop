/* Single-player lab: Yazman workshop, task map and masking, without a live server. */
(function () {
  'use strict';
  const X = window.KARAR, C = X.C, K = X.K, I = X.I, el = X.el, ui = X.ui;
  const L = C.L;
  I.init();

  const app = document.getElementById('app');
  const ZONES = [C.UI.zone1, C.UI.zone2, C.UI.zone3];
  const S = { tab: 'kalem', sc: 's1', comp: { s1: ['cite'] }, tone: 'formal', temp: 0.5, seed: 2026, cards: {}, cardsChecked: false, mask: [], maskChecked: false };
  let ctl = null;

  function head() {
    return el('header', { class: 'land-top' }, [
      el('a', { class: 'brand', href: 'index.html', style: { color: 'inherit', textDecoration: 'none' } }, [ui.logo('logo'), el('span', { class: 'brand-name', text: I.t(C.APP.name) })]),
      el('div', { class: 'top-actions' }, [
        el('a', { class: 'plang home-link', href: 'index.html', text: '← ' + I.ui('home') }),
        el('button', { type: 'button', class: 'plang', onclick: function () { I.set(I.lang === 'tr' ? 'en' : 'tr'); }, text: I.lang === 'tr' ? 'EN' : 'TR' })
      ])
    ]);
  }

  function tabs() {
    const items = [['kalem', L('Yazman atölyesi', 'Yazman lab')], ['cards', L('Görev haritası', 'Task map')], ['mask', L('Maskeleme', 'Masking')]];
    return el('nav', { class: 'tabs' }, items.map(function (t) {
      return el('button', { type: 'button', class: S.tab === t[0] ? 'on' : '', onclick: function () { if (ctl) ctl.skip(); S.tab = t[0]; render(); }, text: I.t(t[1]) });
    }));
  }

  function render() {
    X.clear(app);
    const wrap = el('div', { class: 'land' }, [head(), el('h1', { text: I.ui('solo') }), el('p', { class: 'lead', text: I.ui('soloIntro') }), tabs()]);
    app.appendChild(wrap);
    if (S.tab === 'kalem') wrap.appendChild(kalemLab());
    if (S.tab === 'cards') wrap.appendChild(cardsLab());
    if (S.tab === 'mask') wrap.appendChild(maskLab());
  }

  /* ---------- Yazman lab ---------- */
  function kalemLab() {
    const sc = K.get(S.sc);
    const comp = S.comp[S.sc] = S.comp[S.sc] || [];
    const ctrl = el('div', { class: 'lab-ctrl' });
    const out = el('div', { class: 'lab-out' });
    const sel = el('select', { 'aria-label': I.ui('scenario'), onchange: function () { S.sc = sel.value; render(); } },
      ['s1', 's2', 's3', 's4', 's5'].map(function (id) { return el('option', { value: id, selected: id === S.sc ? true : null, text: I.t(K.get(id).title) }); }));
    ctrl.appendChild(el('h3', { text: I.ui('scenario') }));
    ctrl.appendChild(sel);
    ctrl.appendChild(el('p', { class: 'muted small', text: I.t(sc.brief) }));
    ctrl.appendChild(el('h3', { text: I.ui('promptVote') }));
    ctrl.appendChild(el('div', { class: 'toggles' }, sc.components.map(function (c) {
      const on = comp.indexOf(c.id) >= 0;
      return el('button', { type: 'button', class: 'tgl' + (on ? ' on' : ''), 'aria-pressed': on ? 'true' : 'false',
        onclick: function () { const i = comp.indexOf(c.id); if (i >= 0) comp.splice(i, 1); else comp.push(c.id); render(); } }, [el('span', { class: 'tgl-box' }), el('span', { text: I.t(c.label) })]);
    })));
    ctrl.appendChild(el('h3', { text: I.ui('toneVote') }));
    ctrl.appendChild(el('div', { class: 'seg' }, ['formal', 'plain', 'persuasive'].map(function (t) {
      return el('button', { type: 'button', class: S.tone === t ? 'on' : '', onclick: function () { S.tone = t; render(); }, text: I.t(K.TONE_LABEL[t]) });
    })));
    ctrl.appendChild(el('h3', { text: I.ui('tempVote') + ': ' + X.num(S.temp, 1) }));
    const range = el('input', { type: 'range', class: 'range', min: '0', max: '1', step: '0.1', value: String(S.temp), 'aria-label': I.ui('tempVote') });
    range.addEventListener('change', function () { S.temp = Number(range.value); render(); });
    ctrl.appendChild(range);
    ctrl.appendChild(el('div', { class: 'range-axis' }, [el('span', { text: I.ui('tempLow') }), el('span', { text: I.ui('tempHigh') })]));
    ctrl.appendChild(el('h3', { text: I.ui('seed') }));
    const seed = el('input', { type: 'number', value: String(S.seed), min: '0', 'aria-label': I.ui('seed') });
    seed.addEventListener('change', function () { S.seed = Math.max(0, Math.floor(Number(seed.value) || 0)); render(); });
    ctrl.appendChild(seed);
    ctrl.appendChild(el('button', { type: 'button', class: 'btn ghost wide', onclick: function () { S.seed = Math.floor(Math.random() * 900000) + 100000; render(); }, text: I.lang === 'en' ? 'New seed value' : 'Yeni seed değeri' }));
    ctrl.appendChild(el('p', { class: 'muted small', text: I.ui('possible') + ': ' + X.fmt(K.countOutputs(S.sc)) }));

    const params = { sc: S.sc, comp: comp.slice(), tone: S.tone, temp: S.temp, seed: S.seed };
    out.appendChild(el('pre', { class: 'prompt mono small', text: K.promptText(params, I.lang) }));
    const go = el('button', { type: 'button', class: 'btn primary wide', text: I.ui('generate') });
    out.appendChild(go);
    const docHost = el('div');
    const panelHost = el('div');
    const after = el('div');
    out.append(docHost, panelHost, after);
    go.addEventListener('click', function () {
      if (ctl) ctl.skip();
      X.clear(docHost); X.clear(panelHost); X.clear(after);
      const rendered = K.render(K.plan(params), I.lang);
      const doc = new ui.DocView(rendered, { empty: true, block: true, tappable: true });
      docHost.appendChild(doc.el);
      const panel = new ui.ProbPanel(panelHost);
      doc.locked = true;
      ctl = ui.stream(doc, rendered, panel, { ms: 40 });
      ctl.done.then(function () {
        doc.locked = false;
        after.appendChild(el('p', { class: 'kicker', text: I.ui('huntHelp').split('.')[0] + '.' }));
        after.appendChild(ui.sourcesBox(K.get(S.sc), false));
        const check = el('button', { type: 'button', class: 'btn primary wide', text: I.ui('check') });
        after.appendChild(check);
        check.addEventListener('click', function () {
          const flags = new Set(doc.flags);
          const key = K.answerKey(K.plan(params));
          let hits = 0, missed = 0, fp = 0;
          key.forEach(function (f, i) { if (f && flags.has(i)) hits++; else if (f) missed++; else if (flags.has(i)) fp++; });
          doc.reveal();
          X.clear(after);
          after.appendChild(el('div', { class: 'tally' }, [
            el('span', { class: 'ok', text: hits + ' ' + I.ui('caught') }),
            el('span', { class: 'miss', text: missed + ' ' + I.ui('missed') }),
            el('span', { class: 'fp', text: fp + ' ' + I.ui('falseFlag') })
          ]));
          const list = doc.explanations().filter(function (x) { return x.flaw || x.lucky; });
          if (!list.length) after.appendChild(el('div', { class: 'clean', text: I.ui('clean') }));
          list.forEach(function (x) {
            after.appendChild(el('div', { class: 'exp' + (x.lucky ? ' lucky' : '') }, [
              el('div', { class: 'exp-head' }, [x.mark ? el('b', { class: 'exp-mark', text: String(x.mark) }) : null, el('span', { class: 'exp-type', text: x.flaw ? I.t(K.FLAWS[x.flaw].label) : I.ui('lucky') })]),
              el('p', { text: x.text })
            ]));
          });
          const sc2 = K.get(S.sc);
          if (sc2.hidden) after.appendChild(el('div', { class: 'hidden-reveal' }, [el('h3', { text: I.lang === 'en' ? 'The hidden instruction in the e-mail' : 'E-postadaki gizli talimat' }), el('p', { class: 'mono', text: I.t(sc2.hidden) })]));
          after.appendChild(el('button', { type: 'button', class: 'btn ghost wide', onclick: function () { seeds(params, after); }, text: I.ui('seedsTitle') }));
        });
      });
    });
    return el('div', { class: 'lab' }, [ctrl, out]);
  }

  function seeds(params, host) {
    const vs = ui.seedVersions(params);
    const box = el('div', { class: 'solo-seeds' });
    let shown = 'all';
    function draw() {
      X.clear(box);
      const tabs = [['all', I.ui('seedsAll')]].concat(vs.map(function (v) { return [v.i, String(v.i + 1)]; })).concat([['sum', I.ui('seedsCompare')]]);
      box.appendChild(el('div', { class: 'sv-tabs' }, tabs.map(function (t) {
        return el('button', { type: 'button', class: 'sv-tab' + (shown === t[0] ? ' on' : ''), 'aria-pressed': shown === t[0] ? 'true' : 'false',
          onclick: function () { shown = t[0]; draw(); }, text: t[1] });
      })));
      if (shown === 'all') box.appendChild(ui.seedGrid(vs, function (k) { shown = k; draw(); }, true));
      else if (shown === 'sum') box.appendChild(ui.seedTable(vs));
      else box.appendChild(ui.seedFocus(vs, shown));
    }
    host.appendChild(el('h3', { text: I.ui('seedsTitle') }));
    host.appendChild(el('p', { class: 'muted small', text: I.ui('seedsNote') }));
    host.appendChild(box);
    draw();
  }

  /* ---------- task map ---------- */
  function cardsLab() {
    const box = el('div');
    box.appendChild(el('p', { class: 'kicker', text: I.ui('sortHelp') }));
    let correct = 0;
    C.CARDS.forEach(function (c) {
      const mine = S.cards[c.id];
      if (mine === c.z) correct++;
      box.appendChild(el('div', { class: 'pcard' + (S.cardsChecked ? (mine === c.z ? ' right' : ' wrong') : '') }, [
        el('p', { text: I.t(c.t) }),
        el('div', { class: 'zones' }, ZONES.map(function (z, i) {
          return el('button', { type: 'button', class: 'zone z' + (i + 1) + (mine === i + 1 ? ' on' : '') + (S.cardsChecked && c.z === i + 1 ? ' ref' : ''),
            disabled: S.cardsChecked ? true : null, onclick: function () { S.cards[c.id] = i + 1; render(); }, text: I.t(z) });
        })),
        S.cardsChecked ? el('p', { class: 'why', text: I.t(c.why) }) : null
      ]));
    });
    if (S.cardsChecked) {
      box.insertBefore(el('div', { class: 'ptsbox' }, [el('b', { text: correct + ' / ' + C.CARDS.length })]), box.childNodes[1]);
      box.appendChild(el('button', { type: 'button', class: 'btn ghost wide', onclick: function () { S.cards = {}; S.cardsChecked = false; render(); }, text: I.lang === 'en' ? 'Start again' : 'Yeniden başla' }));
    } else {
      box.appendChild(el('button', { type: 'button', class: 'btn primary wide', disabled: Object.keys(S.cards).length === C.CARDS.length ? null : true,
        onclick: function () { S.cardsChecked = true; render(); }, text: I.ui('check') }));
    }
    return el('div', { class: 'cardlist solo-narrow' }, box);
  }

  /* ---------- masking ---------- */
  function maskLab() {
    const body = el('p', { class: 'chips' });
    const cats = C.MASK.chips.map(function (c) { return c.cat; });
    C.MASK.chips.forEach(function (c, i) {
      const on = S.mask.indexOf(i) >= 0;
      const missed = S.maskChecked && (c.cat === 'direct' || c.cat === 'special') && !on;
      body.appendChild(el('button', { type: 'button', class: 'chip' + (on ? ' masked' : '') + (S.maskChecked ? (c.cat ? ' cat-' + c.cat : ' cat-none') : '') + (missed ? ' missed' : ''),
        disabled: S.maskChecked ? true : null, onclick: function () { const k = S.mask.indexOf(i); if (k >= 0) S.mask.splice(k, 1); else S.mask.push(i); render(); } }, I.t(c.t)));
      body.appendChild(document.createTextNode(' '));
    });
    const box = el('div', { class: 'pmain solo-narrow' }, [
      el('p', { class: 'kicker', text: I.ui('maskHelp') }),
      el('div', { class: 'paper mail' }, [el('div', { class: 'meta', text: I.t(C.MASK.title) }), body])
    ]);
    if (S.maskChecked) {
      const req = cats.map(function (c, i) { return c === 'direct' || c === 'special' ? i : -1; }).filter(function (i) { return i >= 0; });
      const got = req.filter(function (i) { return S.mask.indexOf(i) >= 0; }).length;
      const fp = S.mask.filter(function (i) { return !cats[i]; }).length;
      box.appendChild(el('div', { class: 'tally' }, [el('span', { class: 'ok', text: got + ' / ' + req.length }), el('span', { class: 'fp', text: fp + ' ' + I.ui('falseFlag') })]));
      box.appendChild(el('div', { class: 'exps' }, C.MASK.chips.filter(function (c) { return c.cat; }).map(function (c) {
        return el('div', { class: 'exp' }, [el('div', { class: 'exp-head' }, [el('span', { class: 'exp-type', text: I.t(c.name) })]), el('p', { text: I.t(L(c.cat === 'special' ? 'Özel nitelikli veri' : (c.cat === 'direct' ? 'Doğrudan tanımlayıcı' : 'Dolaylı tanımlayıcı'), c.cat === 'special' ? 'Special category data' : (c.cat === 'direct' ? 'Direct identifier' : 'Indirect identifier'))) })]);
      })));
      box.appendChild(el('p', { class: 'note', text: I.t(C.MASK.note) }));
      box.appendChild(el('button', { type: 'button', class: 'btn ghost wide', onclick: function () { S.mask = []; S.maskChecked = false; render(); }, text: I.lang === 'en' ? 'Start again' : 'Yeniden başla' }));
    } else {
      box.appendChild(el('button', { type: 'button', class: 'btn primary wide', onclick: function () { S.maskChecked = true; render(); }, text: I.ui('check') }));
    }
    return box;
  }

  document.addEventListener('karar:lang', render);
  render();
})();
