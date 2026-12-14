/* Shared visual components: the paper document, the token stream, the probability panel. */
(function (root) {
  'use strict';
  const X = root.KARAR;
  const el = X.el, I = X.I, C = X.C, K = X.K;

  /* ---------- paper document ---------- */
  function DocView(rendered, opts) {
    opts = opts || {};
    this.rendered = rendered;
    this.opts = opts;
    this.sents = {};
    this.metas = [];
    this.el = el('article', { class: 'paper doc ' + (opts.block ? 'doc-block' : 'doc-flow') + (opts.compact ? ' doc-compact' : '') });
    let body = null;
    const self = this;
    rendered.forEach(function (seg) {
      if (seg.kind === 'skip') return;
      if (seg.kind === 'meta') {
        const m = el('div', { class: 'meta', data: { slot: seg.slot } });
        self.metas.push({ el: m, seg: seg });
        self.el.appendChild(m);
        body = null;
        return;
      }
      if (!body) {
        body = el('div', { class: 'body' });
        self.el.appendChild(body);
      }
      const s = el('span', { class: 'sent', data: { sid: seg.sid } });
      const txt = el('span', { class: 'sent-text' });
      s.appendChild(txt);
      if (opts.tappable) {
        s.setAttribute('role', 'button');
        s.setAttribute('tabindex', '0');
        s.addEventListener('click', function () { self.toggle(seg.sid); });
        s.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); self.toggle(seg.sid); } });
      }
      self.sents[seg.sid] = { el: s, txt: txt, seg: seg };
      body.appendChild(s);
      body.appendChild(document.createTextNode(' '));
    });
    this.flags = new Set();
    if (!opts.empty) this.fillAll();
  }
  DocView.prototype.fillAll = function () {
    this.metas.forEach(function (m) { m.el.textContent = m.seg.text; });
    const self = this;
    Object.keys(this.sents).forEach(function (k) { self.sents[k].txt.textContent = self.sents[k].seg.text; });
  };
  DocView.prototype.toggle = function (sid) {
    if (this.locked) return;
    const s = this.sents[sid];
    if (!s) return;
    if (this.flags.has(sid)) { this.flags.delete(sid); s.el.classList.remove('flagged'); }
    else { this.flags.add(sid); s.el.classList.add('flagged'); }
    this.opts.onToggle && this.opts.onToggle(Array.from(this.flags));
  };
  DocView.prototype.setFlags = function (arr) {
    const self = this;
    this.flags = new Set(arr || []);
    Object.keys(this.sents).forEach(function (k) {
      self.sents[k].el.classList.toggle('flagged', self.flags.has(Number(k)));
    });
  };
  DocView.prototype.setHeat = function (flags, n) {
    const self = this;
    Object.keys(this.sents).forEach(function (k) {
      const s = self.sents[k];
      const c = (flags && flags[k]) || 0;
      const r = n ? c / n : 0;
      s.el.style.setProperty('--heat', r.toFixed(3));
      s.el.classList.add('heated');
      let b = s.el.querySelector('.heat-tag');
      if (!b) { b = el('span', { class: 'heat-tag' }); s.el.appendChild(b); }
      b.textContent = n ? X.pc(X.pct(c, n)) : '';
      b.classList.toggle('hot', r >= 0.25);
    });
  };
  DocView.prototype.reveal = function () {
    const self = this;
    this.locked = true;
    this.el.classList.add('revealed');
    let k = 0;
    Object.keys(this.sents).forEach(function (sid) {
      const s = self.sents[sid];
      const seg = s.seg;
      if (seg.flaw) {
        k++;
        s.el.classList.add('flaw');
        const tag = el('span', { class: 'flaw-tag' }, [el('b', { text: String(k) }), ' ' + I.t(K.FLAWS[seg.flaw].short)]);
        s.el.appendChild(tag);
        s.mark = k;
      } else if (seg.lucky) {
        s.el.classList.add('lucky');
        s.el.appendChild(el('span', { class: 'lucky-tag', text: I.ui('lucky') }));
      } else {
        s.el.classList.add('ok');
      }
    });
    return k;
  };
  DocView.prototype.explanations = function () {
    const out = [];
    const self = this;
    Object.keys(this.sents).forEach(function (sid) {
      const s = self.sents[sid];
      const seg = s.seg;
      if (!seg.flaw && !seg.lucky) return;
      let text = seg.explain || '';
      if (!text && seg.focalErrors && seg.focalErrors.length) {
        text = seg.focalErrors.map(function (f) {
          return f.truth
            ? (I.lang === 'en'
              ? 'The source says ' + f.truth + '; Yazman picked ' + f.chosen + ', a token with probability ' + Math.round(f.p * 100) + '%.'
              : 'Kaynakta ' + f.truth + ' yazılıdır; Yazman, olasılığı %' + Math.round(f.p * 100) + ' olan ' + f.chosen + ' token\'ını seçti.')
            : (I.lang === 'en' ? 'There is no source for ' + f.chosen + '.' : f.chosen + ' için bir kaynak yoktur.');
        }).join(' ');
      }
      out.push({ sid: Number(sid), mark: s.mark, flaw: seg.flaw, lucky: seg.lucky, text: text });
    });
    return out;
  };
  DocView.prototype.stamp = function (decision) {
    const old = this.el.querySelector('.stamp');
    if (old) old.remove();
    if (!decision) return;
    const labels = {
      sign: X.C.L('İMZALANDI', 'SIGNED'), edit: X.C.L('DÜZELTİLECEK', 'TO BE EDITED'),
      reject: X.C.L('REDDEDİLDİ', 'REJECTED'), expert: X.C.L('UZMANA SORULDU', 'SENT TO AN EXPERT')
    };
    const s = el('div', { class: 'stamp stamp-' + decision, text: I.t(labels[decision]) });
    this.el.appendChild(s);
  };

  /* ---------- probability panel ---------- */
  function ProbPanel(host) {
    this.host = host;
    this.el = el('div', { class: 'prob' });
    host.appendChild(this.el);
    this.idle();
  }
  ProbPanel.prototype.idle = function (text) {
    X.clear(this.el);
    this.el.appendChild(el('div', { class: 'prob-title', text: text || I.ui('kalemWriting') }));
    this.el.appendChild(el('div', { class: 'prob-dots' }, [el('i'), el('i'), el('i')]));
  };
  ProbPanel.prototype.finished = function (text) {
    const t = this.el.querySelector('.prob-title');
    const dots = this.el.querySelector('.prob-dots');
    if (dots) dots.remove();
    if (t) t.textContent = text;
    this.el.classList.add('done');
  };
  ProbPanel.prototype.rows = function (title, items, mono) {
    X.clear(this.el);
    this.el.appendChild(el('div', { class: 'prob-title', text: title }));
    const list = el('div', { class: 'prob-list' + (mono ? ' mono' : '') });
    const bars = [];
    items.forEach(function (it) {
      const fill = el('span', { class: 'prob-fill' });
      const row = el('div', { class: 'prob-row' }, [
        el('span', { class: 'prob-label', text: it.label }),
        el('span', { class: 'prob-bar' }, fill),
        el('span', { class: 'prob-p', text: X.pc(X.num(it.p * 100, it.p < 0.1 ? 1 : 0)) })
      ]);
      list.appendChild(row);
      bars.push({ row: row, fill: fill, it: it });
    });
    this.el.appendChild(list);
    requestAnimationFrame(function () {
      requestAnimationFrame(function () {
        bars.forEach(function (b) { b.fill.style.width = Math.max(1, b.it.p * 100) + '%'; });
      });
    });
    return bars;
  };
  ProbPanel.prototype.token = function (cands) {
    const bars = this.rows(I.ui('nextToken'), cands.slice(0, 4).map(function (c) { return { label: c.v, p: c.p, chosen: c.chosen }; }), true);
    return function () { bars.forEach(function (b) { if (b.it.chosen) b.row.classList.add('chosen'); }); };
  };
  ProbPanel.prototype.modes = function (panel) {
    const items = panel.openings.map(function (o, i) {
      return { label: o.replace(/…\./g, '…'), p: panel.probs[i], chosen: i === panel.chosen };
    }).filter(function (x) { return x.p >= 0.005; }).sort(function (a, b) { return b.p - a.p; });
    const bars = this.rows(I.ui('nextSentence'), items, false);
    return function () { bars.forEach(function (b) { if (b.it.chosen) b.row.classList.add('chosen'); }); };
  };

  /* ---------- token stream ---------- */
  function stream(view, rendered, panel, opts) {
    opts = opts || {};
    const speed = opts.ms || 55;
    let cancelled = false;
    let finish;
    const done = new Promise(function (res) { finish = res; });
    const caret = el('span', { class: 'caret' });
    function sleep(ms) { return new Promise(function (r) { setTimeout(r, cancelled ? 0 : ms); }); }

    function stop() {
      view.fillAll();
      Object.keys(view.sents).forEach(function (k) { view.sents[k].el.classList.remove('writing'); });
      caret.remove();
      if (panel) panel.finished(I.lang === 'en' ? 'Text complete' : 'Metin tamamlandı');
      finish();
    }

    (async function run() {
      let mi = 0;
      for (const seg of rendered) {
        if (cancelled) { stop(); return; }
        if (seg.kind === 'meta') {
          const m = view.metas[mi++];
          if (m) { m.el.textContent = seg.text; await sleep(160); }
          continue;
        }
        if (seg.panel && panel) {
          const mark = panel.modes(seg.panel);
          await sleep(650);
          if (cancelled) { stop(); return; }
          mark();
          await sleep(550);
        }
        if (seg.kind === 'skip') continue;
        const s = view.sents[seg.sid];
        if (!s) continue;
        s.el.classList.add('writing');
        s.el.appendChild(caret);
        for (const tk of seg.tokens) {
          if (cancelled) { stop(); return; }
          if (tk.focal && panel) {
            const mark = panel.token(tk.focal.cands);
            await sleep(750);
            if (cancelled) { stop(); return; }
            mark();
            await sleep(600);
            if (cancelled) { stop(); return; }
          }
          s.txt.textContent += tk.s;
          if (!/^\s+$/.test(tk.s)) await sleep(speed);
        }
        s.el.classList.remove('writing');
      }
      stop();
    })();

    return {
      done: done,
      skip: function () {
        cancelled = true;
        view.fillAll();
        caret.remove();
      }
    };
  }

  /* ---------- small charts ---------- */
  function hbar(label, value, total, opts) {
    opts = opts || {};
    const p = total ? value / total : 0;
    const fill = el('span', { class: 'hb-fill' + (opts.cls ? ' ' + opts.cls : ''), style: { width: (p * 100).toFixed(1) + '%' } });
    return el('div', { class: 'hb' + (opts.big ? ' hb-big' : '') }, [
      el('div', { class: 'hb-head' }, [el('span', { class: 'hb-label', text: label }), el('span', { class: 'hb-val', text: total ? X.pc(Math.round(p * 100)) : '' })]),
      el('div', { class: 'hb-track' }, fill),
      opts.sub || null
    ]);
  }

  function groupPair(a, i, totalA, totalI) {
    if (!X.rolesOK()) return null;
    const pa = totalA ? a / totalA : 0, pi = totalI ? i / totalI : 0;
    return el('div', { class: 'gp' }, [
      el('div', { class: 'gp-row' }, [el('span', { class: 'gp-key ga', text: I.t(C.GROUPS.a.short) }), el('span', { class: 'gp-track' }, el('span', { class: 'gp-fill ga', style: { width: (pa * 100).toFixed(1) + '%' } })), el('span', { class: 'gp-v', text: totalA ? X.pc(Math.round(pa * 100)) : '' })]),
      el('div', { class: 'gp-row' }, [el('span', { class: 'gp-key gi', text: I.t(C.GROUPS.i.short) }), el('span', { class: 'gp-track' }, el('span', { class: 'gp-fill gi', style: { width: (pi * 100).toFixed(1) + '%' } })), el('span', { class: 'gp-v', text: totalI ? X.pc(Math.round(pi * 100)) : '' })])
    ]);
  }

  function sourcesBox(sc, open) {
    const box = el('details', { class: 'sources', open: open ? true : null });
    box.appendChild(el('summary', { text: I.ui('sources') }));
    (sc.sources || []).forEach(function (s) {
      box.appendChild(el('div', { class: 'src' }, [el('b', { text: I.t(s.title) }), el('p', { text: I.t(s.body) })]));
    });
    return box;
  }

  function logo(cls) {
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('viewBox', '0 0 100 48');
    svg.setAttribute('class', cls || 'logo');
    svg.setAttribute('aria-hidden', 'true');
    svg.innerHTML = '<circle cx="7" cy="24" r="3.6" fill="currentColor" opacity=".55"/><circle cx="22" cy="24" r="5" fill="currentColor" opacity=".75"/><circle cx="40" cy="24" r="6.6" fill="currentColor"/>' +
      '<rect x="58" y="6" width="36" height="36" rx="7" fill="none" stroke="currentColor" stroke-width="4"/>' +
      '<path d="M67 24.5l7.2 7.2L86 18.5" fill="none" stroke="currentColor" stroke-width="4.6" stroke-linecap="round" stroke-linejoin="round"/>';
    return svg;
  }

  X.ui = { DocView: DocView, ProbPanel: ProbPanel, stream: stream, hbar: hbar, groupPair: groupPair, sourcesBox: sourcesBox, logo: logo };
})(window);
