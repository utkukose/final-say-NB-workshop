/* Game layer shared by the projector and the phones: pawns, medals, timer ring, podium,
   tug of war, Kalem's Wheel and confetti. */
(function (root) {
  'use strict';
  const X = root.KARAR, C = X.C, I = X.I, el = X.el;
  const NS = 'http://www.w3.org/2000/svg';

  function svg(tag, attrs, kids) {
    const e = document.createElementNS(NS, tag);
    Object.keys(attrs || {}).forEach(function (k) { e.setAttribute(k, attrs[k]); });
    (kids || []).forEach(function (c) { if (c) e.appendChild(c); });
    return e;
  }

  /* Pawn icons follow the nouns of the pseudonyms (24 x 24 line drawings). */
  const ICONS = [
    'M4 20l1.2-4.4L15.6 5.2a2 2 0 0 1 2.8 0l.4.4a2 2 0 0 1 0 2.8L8.4 18.8 4 20z M14 6.8l3.2 3.2',
    'M12 3.5a6 6 0 1 1 0 12 6 6 0 0 1 0-12z M12 7.4l1 2 2.2.3-1.6 1.5.4 2.2-2-1-2 1 .4-2.2-1.6-1.5 2.2-.3z M8.7 14.6L7.2 21l2.9-1.5 1.9 1.5 1.9-1.5 2.9 1.5-1.5-6.4',
    'M3.5 4.5h17V9h-17z M5 9v10.5h14V9 M10 12.5h4',
    'M6.5 3h8l4 4v14h-12z M14.5 3v4h4 M9 12h6 M9 15.5h6',
    'M12 3a9 9 0 1 1 0 18 9 9 0 0 1 0-18z M15.6 8.4l-2.1 5.1-5.1 2.1 2.1-5.1z',
    'M5.5 3h13v18h-13z M9 3v18 M12 8h4 M12 11.5h4',
    'M9.5 3h5v3.2l3.5 3V21H6V9.2l3.5-3z M6 13.5h12',
    'M9.5 3h5v5.5h-5z M12 8.5V12 M5 12h14v4H5z M4 20.5h16',
    'M7.5 3H19v15H7.5z M4.5 6.5V21h11 M10.5 8h6 M10.5 11.5h6 M10.5 15h4',
    'M3 6.5h18v11H3z M3.4 7l8.6 6.2L20.6 7',
    'M3 6.5a1 1 0 0 1 1-1h5l2 2h9a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1z',
    'M4 5.5h16v15H4z M4 10h16 M8.5 3v4.5 M15.5 3v4.5 M8 14h2.5 M13.5 14h2.5 M8 17h2.5',
    'M5.5 4.5h13v17h-13z M9 4.5V3h6v1.5 M8.5 10h7 M8.5 13.5h7 M8.5 17h4',
    'M6 3h12v14.5L14.5 21H6z M14.5 21v-3.5H18 M9 8h6 M9 11.5h6',
    'M2.5 8h19v3h-19z M4 11v9 M20 11v9 M13 11v5h7 M15.5 13.5h2',
    'M9 3h6l-1.2 5.5L17 12H7l3.2-3.5z M12 12v9'
  ];
  const TINTS = ['#2f6f8f', '#6d4fa3', '#9b4a44', '#3f7f4e', '#8a6b1f', '#26737a', '#7d4672', '#4a5f96'];
  const GROUP = { a: '#3d8eea', i: '#f47230' };

  function pawn(p, cls) {
    const s = svg('svg', { viewBox: '0 0 48 48', class: 'pawn ' + (cls || '') + ' g' + (p && p.group), 'aria-hidden': 'true' }, [
      svg('circle', { cx: 24, cy: 24, r: 21, fill: TINTS[((p && p.adj) || 0) % TINTS.length], stroke: GROUP[p && p.group] || '#b9cbbf', 'stroke-width': 3.5 }),
      svg('path', { d: ICONS[((p && p.noun) || 0) % ICONS.length], transform: 'translate(10.5 10.5) scale(1.125)', fill: 'none', stroke: '#fff',
        'stroke-width': 1.75, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' })
    ]);
    return s;
  }

  /* Medals for badges. */
  const MEDAL_ICONS = {
    halu: 'M3 12s3.5-6 9-6 9 6 9 6-3.5 6-9 6-9-6-9-6z M12 9.5a2.5 2.5 0 1 1 0 5 2.5 2.5 0 0 1 0-5z',
    enjeksiyon: 'M3 6.5h18v11H3z M3.4 7l8.6 6.2L20.6 7 M12 1.5v3',
    sayi: 'M9 4L7 20 M17 4l-2 16 M4.5 9h16 M3.5 15h16',
    veri: 'M12 3l7.5 3v5.5c0 4.5-3.2 8-7.5 9.5-4.3-1.5-7.5-5-7.5-9.5V6z',
    maske: 'M12 3l7.5 3v5.5c0 4.5-3.2 8-7.5 9.5-4.3-1.5-7.5-5-7.5-9.5V6z M9 12l2 2 4-4',
    onyargi: 'M12 4v16 M7 20h10 M4 8h16 M6 8l-3 6h6z M18 8l-3 6h6z',
    dalkavuk: 'M12 12m-8 0a8 8 0 1 0 16 0 8 8 0 1 0-16 0 M12 12m-4 0a4 4 0 1 0 8 0 4 4 0 1 0-8 0 M12 12l6-6',
    titiz: 'M10.5 4a6.5 6.5 0 1 1 0 13 6.5 6.5 0 0 1 0-13z M15.3 15.3L20 20',
    harita: 'M3 6l6-2 6 2 6-2v14l-6 2-6-2-6 2z M9 4v14 M15 6v14',
    sahip: 'M4 20l1.2-4.4L15.6 5.2a2 2 0 0 1 2.8 0l.4.4a2 2 0 0 1 0 2.8L8.4 18.8 4 20z M3 22h18',
    olasilik: 'M4.5 4.5h15v15h-15z M9 9h.01 M15 9h.01 M12 12h.01 M9 15h.01 M15 15h.01',
    efsane: 'M5 12l4.5 4.5L19 7',
    seri: 'M12 3c1 3.5 5 5.5 5 10a5 5 0 0 1-10 0c0-2.5 1.5-4 2.5-5.5.3 2 1.2 3 2.5 3.5-.8-2.6-.6-5.4 0-8z'
  };
  function medal(id, cls) {
    return svg('svg', { viewBox: '0 0 64 76', class: 'medal ' + (cls || ''), 'aria-hidden': 'true' }, [
      svg('path', { d: 'M20 2h10l-6 24h-10z', fill: '#257de0' }),
      svg('path', { d: 'M44 2h-10l6 24h10z', fill: '#f47230' }),
      svg('circle', { cx: 32, cy: 46, r: 26, fill: '#d4a442', stroke: '#9a7213', 'stroke-width': 3 }),
      svg('circle', { cx: 32, cy: 46, r: 19, fill: 'none', stroke: '#f3d68b', 'stroke-width': 1.5 }),
      svg('path', { d: MEDAL_ICONS[id] || MEDAL_ICONS.titiz, transform: 'translate(20 34)', fill: 'none', stroke: '#3b2a05',
        'stroke-width': 2.2, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' })
    ]);
  }

  /* Countdown ring. */
  function Ring(cls) {
    const R = 28, CIRC = 2 * Math.PI * R;
    const fg = svg('circle', { cx: 32, cy: 32, r: R, class: 'ring-fg', 'stroke-dasharray': CIRC.toFixed(2), 'stroke-dashoffset': '0' });
    const txt = el('span', { class: 'ring-num' });
    const lab = el('span', { class: 'ring-label' });
    const box = el('div', { class: 'ring ' + (cls || '') }, [
      svg('svg', { viewBox: '0 0 64 64' }, [svg('circle', { cx: 32, cy: 32, r: R, class: 'ring-bg' }), fg]), txt, lab
    ]);
    return {
      el: box,
      set: function (left, total) {
        const f = total > 0 ? Math.max(0, Math.min(1, left / total)) : 0;
        fg.setAttribute('stroke-dashoffset', (CIRC * (1 - f)).toFixed(2));
        const s = Math.max(0, Math.ceil(left / 1000));
        txt.textContent = String(s);
        box.classList.toggle('warn', s <= 5 && s > 0);
        box.classList.toggle('done', left <= 0);
        lab.textContent = left <= 0 ? I.ui('timeUp') : '';
      }
    };
  }

  function nameOf(p) { return X.pseudo(p); }

  /* Podium for the first three. */
  function podium(top, opts) {
    opts = opts || {};
    const order = [1, 0, 2];
    return el('div', { class: 'podium' + (opts.big ? ' big' : '') }, order.map(function (i) {
      const p = top[i];
      return el('div', { class: 'pod pod' + (i + 1) + (p ? '' : ' empty'), style: { '--d': (i === 0 ? 0.9 : i === 1 ? 0.45 : 0) + 's' } }, [
        p ? pawn(p, 'pod-pawn') : el('div', { class: 'pod-pawn ghost' }),
        el('div', { class: 'pod-name', text: p ? nameOf(p) : '' }),
        el('div', { class: 'pod-score', text: p ? X.fmt(p.score) : '' }),
        el('div', { class: 'pod-block' }, el('span', { text: String(i + 1) }))
      ]);
    }));
  }

  /* Tug of war between the two mixed teams, driven by their average scores. */
  function tug(teams) {
    const ga = (teams && teams.m) || {}, gi = (teams && teams.s) || {};
    const a = ga.avg || 0, b = gi.avg || 0;
    const d = (a + b) > 0 ? (a - b) / ((a + b) / 2) : 0;
    const x = 50 - 34 * Math.max(-1, Math.min(1, d));
    const lead = Math.abs(a - b) < 0.5 ? I.ui('teamTie') : I.t(C.TEAMS[a > b ? 'm' : 's'].label) + ' ' + I.ui('teamLead');
    const knot = el('span', { class: 'tug-knot' });
    const box = el('div', { class: 'tug' }, [
      el('div', { class: 'tug-teams' }, [
        el('div', { class: 'tug-team tm' }, [el('b', { text: I.t(C.TEAMS.m.label) }), el('span', { text: (ga.avg != null ? X.num(ga.avg, 1) : '–') + ' ' + I.ui('avgPts') })]),
        el('div', { class: 'tug-lead', text: lead }),
        el('div', { class: 'tug-team ts' }, [el('b', { text: I.t(C.TEAMS.s.label) }), el('span', { text: (gi.avg != null ? X.num(gi.avg, 1) : '–') + ' ' + I.ui('avgPts') })])
      ]),
      el('div', { class: 'tug-field' }, [el('span', { class: 'tug-mid' }), el('span', { class: 'tug-rope' }), knot])
    ]);
    knot.style.left = '50%';
    requestAnimationFrame(function () { requestAnimationFrame(function () { knot.style.left = x.toFixed(1) + '%'; }); });
    return box;
  }

  /* Kalem's Wheel. Slices follow the probabilities; spin() lands on a given slice. */
  const WHEEL_COLORS = ['#2448b8', '#6b47b5', '#b07d16', '#16806a'];
  function Wheel(labels) {
    const R = 240;
    const g = svg('g', { class: 'wheel-rot' });
    const lg = svg('g', { class: 'wheel-labels' });
    const pegs = svg('g', { class: 'wheel-pegs' });
    for (let i = 0; i < 24; i++) {
      const a = (i / 24) * 2 * Math.PI;
      pegs.appendChild(svg('circle', { cx: (Math.sin(a) * (R - 9)).toFixed(1), cy: (-Math.cos(a) * (R - 9)).toFixed(1), r: 4.2 }));
    }
    const root_ = svg('svg', { viewBox: '-260 -275 520 540', class: 'wheel' }, [
      svg('circle', { cx: 0, cy: 0, r: R + 8, class: 'wheel-rim' }), g, lg,
      svg('circle', { cx: 0, cy: 0, r: 34, class: 'wheel-hub' }),
      svg('path', { d: 'M-20 -268 L20 -268 L0 -226 Z', class: 'wheel-pointer' })
    ]);
    let probs = labels.map(function () { return 1 / labels.length; });
    let angle = 0;
    let fast = false;
    let marks = [];
    function arc(a0, a1) {
      const p = function (a) { return [(Math.sin(a) * R).toFixed(2), (-Math.cos(a) * R).toFixed(2)]; };
      const s = p(a0), e = p(a1);
      const large = a1 - a0 > Math.PI ? 1 : 0;
      return 'M0 0 L' + s[0] + ' ' + s[1] + ' A' + R + ' ' + R + ' 0 ' + large + ' 1 ' + e[0] + ' ' + e[1] + ' Z';
    }
    function place() {
      const rot = angle * Math.PI / 180;
      marks.forEach(function (m) {
        const a = m.mid + rot;
        const x = Math.sin(a) * R * 0.6, y = -Math.cos(a) * R * 0.6;
        m.t.setAttribute('x', x.toFixed(1));
        m.t.setAttribute('y', y.toFixed(1));
        if (m.p) { m.p.setAttribute('x', x.toFixed(1)); m.p.setAttribute('y', (y + m.fs * 0.95).toFixed(1)); }
      });
    }
    function draw(showPct) {
      while (g.firstChild) g.removeChild(g.firstChild);
      while (lg.firstChild) lg.removeChild(lg.firstChild);
      marks = [];
      let a = 0;
      const longest = Math.max.apply(null, labels.map(function (l) { return l.length; }));
      const fs = Math.max(15, Math.min(28, 168 / (0.62 * Math.max(1, longest))));
      probs.forEach(function (p, i) {
        const a1 = a + p * 2 * Math.PI;
        g.appendChild(svg('path', { d: arc(a, Math.max(a + 0.0001, a1)), fill: WHEEL_COLORS[i % 4], class: 'wslice' }));
        if (p > 0.035) {
          const t = svg('text', { class: 'wlabel', 'text-anchor': 'middle', 'dominant-baseline': 'middle', 'font-size': fs.toFixed(1) });
          t.textContent = labels[i];
          lg.appendChild(t);
          let tp = null;
          if (showPct && p > 0.06) {
            tp = svg('text', { class: 'wpct', 'text-anchor': 'middle', 'dominant-baseline': 'middle' });
            tp.textContent = X.pc(Math.round(p * 100));
            lg.appendChild(tp);
          }
          marks.push({ mid: (a + a1) / 2, t: t, p: tp, fs: fs });
        }
        a = a1;
      });
      g.appendChild(pegs);
      place();
    }
    function setAngle(deg) { angle = deg; g.setAttribute('transform', 'rotate(' + deg.toFixed(2) + ')'); place(); }
    draw(false);
    return {
      el: root_,
      show: function (target, ms) {
        const from = probs.slice();
        const t0 = performance.now();
        return new Promise(function (resolve) {
          function step(now) {
            const k = fast ? 1 : Math.min(1, (now - t0) / (ms || 900));
            const e = 1 - Math.pow(1 - k, 3);
            probs = from.map(function (p, i) { return p + (target[i] - p) * e; });
            draw(k >= 1);
            if (k < 1) requestAnimationFrame(step); else resolve();
          }
          requestAnimationFrame(step);
        });
      },
      set: function (target, pct) { probs = target.slice(); draw(pct); },
      finish: function () { fast = true; },
      spin: function (idx, frac, ms, onPeg) {
        let a0 = 0;
        for (let i = 0; i < idx; i++) a0 += probs[i];
        const theta = 360 * (a0 + probs[idx] * (0.2 + 0.6 * frac));
        const start = angle;
        const end = start - (start % 360) + 360 * 6 + (360 - theta);
        const t0 = performance.now();
        let lastPeg = Math.floor(start / 15);
        return new Promise(function (resolve) {
          function step(now) {
            const k = fast ? 1 : Math.min(1, (now - t0) / ms);
            const e = 1 - Math.pow(1 - k, 4);
            const cur = start + (end - start) * e;
            setAngle(cur);
            const peg = Math.floor(cur / 15);
            if (peg !== lastPeg) { lastPeg = peg; if (onPeg && !fast) onPeg(); }
            if (k < 1) requestAnimationFrame(step); else resolve();
          }
          requestAnimationFrame(step);
        });
      }
    };
  }

  /* Probabilities of the wheel: Kalem's softmax with the effective temperature. */
  function wheelProbs(round, temp) {
    const T = 0.15 + 0.85 * temp;
    const ls = round.cands.map(function (c) { return c.logit; });
    const m = Math.max.apply(null, ls);
    const ex = ls.map(function (l) { return Math.exp((l - m) / T); });
    const s = ex.reduce(function (a, b) { return a + b; }, 0);
    return ex.map(function (e) { return e / s; });
  }
  function wheelDraw(room, r) {
    const rnd = X.K.rng(X.seedFor(room, 'wheel:' + r));
    const u = rnd(), v = rnd();
    const probs = wheelProbs(C.WHEEL[r], C.WHEEL[r].temp);
    let acc = 0, idx = probs.length - 1;
    for (let i = 0; i < probs.length; i++) { acc += probs[i]; if (u < acc) { idx = i; break; } }
    let top = 0;
    probs.forEach(function (p, i) { if (p > probs[top]) top = i; });
    return { probs: probs, landed: idx, top: top, frac: v };
  }

  /* Confetti burst. */
  function confetti(ms) {
    if (root.matchMedia && root.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const cv = el('canvas', { class: 'confetti' });
    document.body.appendChild(cv);
    const dpr = Math.min(2, root.devicePixelRatio || 1);
    const W = cv.width = Math.round(root.innerWidth * dpr), H = cv.height = Math.round(root.innerHeight * dpr);
    const cx = cv.getContext('2d');
    const cols = ['#d4a442', '#3d8eea', '#f47230', '#eef2ea', '#8b6fd0', '#20b043'];
    const parts = [];
    for (let i = 0; i < 160; i++) {
      parts.push({ x: W * (0.2 + 0.6 * Math.random()), y: H * 0.35 + Math.random() * H * 0.1, vx: (Math.random() - 0.5) * 18 * dpr,
        vy: (-8 - Math.random() * 14) * dpr, w: (6 + Math.random() * 7) * dpr, h: (8 + Math.random() * 10) * dpr,
        a: Math.random() * 6, va: (Math.random() - 0.5) * 0.4, c: cols[i % cols.length] });
    }
    const t0 = performance.now();
    const life = ms || 2600;
    function step(now) {
      const k = (now - t0) / life;
      cx.clearRect(0, 0, W, H);
      parts.forEach(function (p) {
        p.vy += 0.42 * dpr; p.vx *= 0.99; p.x += p.vx; p.y += p.vy; p.a += p.va;
        cx.save(); cx.translate(p.x, p.y); cx.rotate(p.a); cx.globalAlpha = Math.max(0, 1 - Math.max(0, k - 0.7) / 0.3);
        cx.fillStyle = p.c; cx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h); cx.restore();
      });
      if (k < 1) requestAnimationFrame(step); else cv.remove();
    }
    requestAnimationFrame(step);
  }

  /* Animated number. */
  function countUp(node, from, to, ms) {
    const t0 = performance.now();
    function step(now) {
      const k = Math.min(1, (now - t0) / (ms || 700));
      const e = 1 - Math.pow(1 - k, 3);
      node.textContent = X.fmt(Math.round(from + (to - from) * e));
      if (k < 1) requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
  }

  X.game = { pawn: pawn, medal: medal, Ring: Ring, podium: podium, tug: tug, Wheel: Wheel, wheelProbs: wheelProbs,
    wheelDraw: wheelDraw, WHEEL_COLORS: WHEEL_COLORS, confetti: confetti, countUp: countUp, svg: svg };
  X.sfx = root.KARAR_SFX || { play: function () {}, toggle: function () { return true; }, muted: function () { return true; } };
})(window);
