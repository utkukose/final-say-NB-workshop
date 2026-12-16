/* Game layer shared by the projector and the phones: pawns, medals, timer ring, podium,
   tug of war, the visuals of Yazman's suggestion questions, the governance simulation and
   confetti. */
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
  const TEAM_RING = { m: '#9e2335', s: '#1f2226' };

  /* Characters (Personas by Draftbit through DiceBear). Every pseudonym gets its own look:
     a wide range of skin tones, hair styles and colours, glasses and beards, plus a share of
     unusual, abstract characters. */
  const LOOK = {
    skin: ['f5d3c5', 'eeb4a4', 'e7a391', 'e5a07e', 'd78774', 'b16a5b', '92594b', '623d36'],
    skinOdd: ['8fb8ff', '9fd8b5', 'c7a6f2', 'b9c4d6', '7fd1d6', 'f7a8c8'],
    hair: ['long', 'sideShave', 'shortCombover', 'curlyHighTop', 'bobCut', 'curly', 'curlyBun', 'buzzcut', 'bobBangs',
      'bunUndercut', 'fade', 'straightBun', 'extraLong', 'shortComboverChops'],
    hairRare: ['bald', 'balding', 'cap', 'beanie', 'mohawk'],
    hairColor: ['362c47', '2a1f1d', '6c4545', '8d5524', 'b5651d', 'f27d65', 'e8c07d', 'dee1f5', 'a7a7a7'],
    hairOdd: ['5bc0eb', '9bc53d', 'a06cd5', 'ff8fab', 'f2c14e', 'ff6b6b'],
    beard: ['beardMustache', 'pyramid', 'walrus', 'goatee', 'shadow', 'soulPatch'],
    eyes: ['open', 'happy', 'open', 'happy', 'wink'],
    mouth: ['smile', 'bigSmile', 'smirk', 'lips', 'smile', 'bigSmile', 'surprise'],
    nose: ['mediumRound', 'smallRound', 'wrinkles'],
    body: ['squared', 'rounded', 'small', 'checkered'],
    cloth: ['456dff', '54d7c7', '7555ca', '6dbb58', 'e24553', 'f3b63a', 'f55d81', '2f6fe0', 'd4a442']
  };
  const BACKS = ['8e1b2b', 'b8323f', '3d3d3d', '5c5c5c', '7f7f7f', 'a6a6a6', 'cfcfcf', '6b1420'];
  function lookFor(p) {
    const chosen = !!p && typeof p.av === 'number';
    const key = chosen ? 'av-' + p.av : (p ? (p.adj + '-' + p.noun + '-' + p.num) : 'guest');
    const r = X.K.rng(X.seedFor('pawn', key));
    const pick = function (a) { return a[Math.floor(r() * a.length) % a.length]; };
    const odd = r() < 0.15;
    const rareHair = r() < 0.22;
    const g = r();
    return {
      skin: odd && r() < 0.6 ? pick(LOOK.skinOdd) : pick(LOOK.skin),
      hair: rareHair ? pick(LOOK.hairRare) : pick(LOOK.hair),
      hairColor: odd || r() < 0.08 ? pick(LOOK.hairOdd) : pick(LOOK.hairColor),
      eyes: g < 0.28 ? 'glasses' : (g < 0.34 ? 'sunglasses' : pick(LOOK.eyes)),
      beard: r() < 0.32 ? pick(LOOK.beard) : null,
      mouth: pick(LOOK.mouth),
      nose: pick(LOOK.nose),
      body: pick(LOOK.body),
      cloth: pick(LOOK.cloth),
      back: BACKS[(chosen ? p.av : ((p && p.adj) || 0)) % BACKS.length]
    };
  }
  const avatarCache = {};
  function avatarURI(lk) {
    const key = [lk.skin, lk.hair, lk.hairColor, lk.eyes, lk.beard, lk.mouth, lk.nose, lk.body, lk.cloth].join('|');
    if (avatarCache[key]) return avatarCache[key];
    const A = root.KARAR_AVATAR;
    if (!A) return '';
    const svgText = A.createAvatar(A.personas, {
      seed: key, skinColor: [lk.skin], hair: [lk.hair], hairColor: [lk.hairColor], eyes: [lk.eyes],
      facialHair: [lk.beard || 'shadow'], facialHairProbability: lk.beard ? 100 : 0, mouth: [lk.mouth],
      nose: [lk.nose], body: [lk.body], clothingColor: [lk.cloth]
    }).toString();
    avatarCache[key] = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svgText);
    return avatarCache[key];
  }
  let clipN = 0;
  function face(lk, ring, cls) {
    const id = 'kc' + (++clipN);
    return svg('svg', { viewBox: '0 0 48 48', class: 'pawn ' + (cls || ''), 'aria-hidden': 'true' }, [
      svg('defs', {}, [svg('clipPath', { id: id }, [svg('circle', { cx: 24, cy: 24, r: 21 })])]),
      svg('circle', { cx: 24, cy: 24, r: 21, fill: '#' + (lk.back || '7f7f7f') }),
      svg('image', { href: avatarURI(lk), x: 3, y: 4, width: 42, height: 42, 'clip-path': 'url(#' + id + ')' }),
      svg('circle', { cx: 24, cy: 24, r: 21, fill: 'none', stroke: ring, 'stroke-width': 3.5 })
    ]);
  }
  function pawn(p, cls) {
    return face(lookFor(p), TEAM_RING[p && p.team] || '#8a8a8a', (cls || '') + ' t' + (p && p.team));
  }

  /* A character of the story: portrait, name, role and an optional speech bubble. */
  function castCard(id, line, opts) {
    opts = opts || {};
    const c = C.CAST[id];
    if (!c) return null;
    return el('div', { class: 'cast' + (opts.cls ? ' ' + opts.cls : '') }, [
      face(c.look, '#a7adb3', 'cast-face'),
      el('div', { class: 'cast-body' }, [
        el('div', { class: 'cast-name' }, [el('b', { text: I.t(c.name) }), el('span', { text: I.t(c.role) })]),
        line ? el('p', { class: 'bubble', text: I.t(line) }) : null
      ])
    ]);
  }

  /* Medals for badges. */
  const MEDAL_ICONS = {
    dikkat: 'M3 12s3.5-6 9-6 9 6 9 6-3.5 6-9 6-9-6-9-6z M12 9.5a2.5 2.5 0 1 1 0 5 2.5 2.5 0 0 1 0-5z',
    tam: 'M5 12l4.5 4.5L19 7',
    harita: 'M3 6l6-2 6 2 6-2v14l-6 2-6-2-6 2z M9 4v14 M15 6v14',
    sahip: 'M4 20l1.2-4.4L15.6 5.2a2 2 0 0 1 2.8 0l.4.4a2 2 0 0 1 0 2.8L8.4 18.8 4 20z M3 22h18',
    mimar: 'M3 20h18 M5 20V10 M9.5 20V10 M14.5 20V10 M19 20V10 M2.5 10L12 4l9.5 6z',
    seri: 'M12 3c1 3.5 5 5.5 5 10a5 5 0 0 1-10 0c0-2.5 1.5-4 2.5-5.5.3 2 1.2 3 2.5 3.5-.8-2.6-.6-5.4 0-8z'
  };
  function medal(id, cls) {
    return svg('svg', { viewBox: '0 0 64 76', class: 'medal ' + (cls || ''), 'aria-hidden': 'true' }, [
      svg('path', { d: 'M20 2h10l-6 24h-10z', fill: '#b8323f' }),
      svg('path', { d: 'M44 2h-10l6 24h10z', fill: '#e6e6e6' }),
      svg('circle', { cx: 32, cy: 46, r: 26, fill: '#cfcfcf', stroke: '#6f6f6f', 'stroke-width': 3 }),
      svg('circle', { cx: 32, cy: 46, r: 19, fill: 'none', stroke: '#f5f5f5', 'stroke-width': 1.5 }),
      svg('path', { d: MEDAL_ICONS[id] || MEDAL_ICONS.tam, transform: 'translate(20 34)', fill: 'none', stroke: '#7a1522',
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

  /* Visuals of the suggestion questions, drawn on paper: bars, a line, a table, a quotation, or a source with Yazman's draft. */
  function sugVisual(v, cls) {
    const box = el('figure', { class: 'viz paper ' + (cls || '') });
    if (v.caption) box.appendChild(el('figcaption', { text: I.t(v.caption) }));
    if (v.kind === 'bars') {
      const W = 420, H = 210, n = v.items.length, bw = 54, gap = (W - n * bw) / (n + 1);
      const max = Math.max.apply(null, v.items.map(function (x) { return x[1]; }));
      const g = svg('svg', { viewBox: '0 0 ' + W + ' ' + H, class: 'viz-svg', role: 'img' });
      g.appendChild(svg('line', { x1: 0, x2: W, y1: H - 34, y2: H - 34, class: 'viz-axis' }));
      v.items.forEach(function (it, i) {
        const x = gap + i * (bw + gap), h = (H - 70) * it[1] / max, y = H - 34 - h;
        g.appendChild(svg('rect', { x: x, y: y, width: bw, height: h, rx: 3, class: 'viz-bar' }));
        const t = svg('text', { x: x + bw / 2, y: y - 8, 'text-anchor': 'middle', class: 'viz-val' }); t.textContent = String(it[1]); g.appendChild(t);
        const l = svg('text', { x: x + bw / 2, y: H - 10, 'text-anchor': 'middle', class: 'viz-lab' }); l.textContent = typeof it[0] === 'string' ? it[0] : I.t(it[0]); g.appendChild(l);
      });
      box.appendChild(g);
    } else if (v.kind === 'line') {
      const W = 420, H = 210, pts = v.points, n = pts.length;
      const ys = pts.map(function (p) { return p[1]; });
      const lo = Math.min.apply(null, ys) * 0.8, hi = Math.max.apply(null, ys) * 1.08;
      const X0 = 34, X1 = W - 34, Y0 = H - 36, Y1 = 26;
      const px = function (i) { return X0 + (X1 - X0) * i / (n - 1); };
      const py = function (val) { return Y0 - (Y0 - Y1) * (val - lo) / (hi - lo); };
      const g = svg('svg', { viewBox: '0 0 ' + W + ' ' + H, class: 'viz-svg', role: 'img' });
      g.appendChild(svg('line', { x1: X0 - 14, x2: X1 + 14, y1: Y0, y2: Y0, class: 'viz-axis' }));
      g.appendChild(svg('polyline', { points: pts.map(function (p, i) { return px(i).toFixed(1) + ',' + py(p[1]).toFixed(1); }).join(' '), class: 'viz-line' }));
      pts.forEach(function (p, i) {
        g.appendChild(svg('circle', { cx: px(i), cy: py(p[1]), r: 5, class: 'viz-dot' }));
        const t = svg('text', { x: px(i), y: py(p[1]) - 12, 'text-anchor': 'middle', class: 'viz-val' }); t.textContent = String(p[1]); g.appendChild(t);
        const l = svg('text', { x: px(i), y: H - 12, 'text-anchor': 'middle', class: 'viz-lab' }); l.textContent = String(p[0]); g.appendChild(l);
      });
      box.appendChild(g);
    } else if (v.kind === 'table') {
      const tb = el('table', { class: 'viz-table' });
      tb.appendChild(el('tr', null, v.head.map(function (h) { return el('th', { text: I.t(h) }); })));
      v.rows.forEach(function (r) { tb.appendChild(el('tr', null, r.map(function (c) { return el('td', { text: typeof c === 'string' ? c : I.t(c) }); }))); });
      box.appendChild(tb);
    } else if (v.kind === 'quote') {
      box.appendChild(el('blockquote', { class: 'viz-quote', text: I.t(v.text) }));
    } else if (v.kind === 'pair') {
      if (v.src) box.appendChild(el('div', { class: 'viz-part' }, [el('span', { class: 'viz-k', text: I.t(v.srcLabel) }), el('p', { class: 'viz-src', text: I.t(v.src) })]));
      box.appendChild(el('div', { class: 'viz-part draft' }, [el('span', { class: 'viz-k', text: I.t(v.outLabel) }), el('p', { class: 'viz-out', text: I.t(v.out) })]));
    }
    return box;
  }

  /* Who sees Yazman's suggestion: every participant sees it in three of the six questions,
     two where it is right and one where it is wrong, or the other way round. */
  const patternCache = {};
  function sugPattern(pid) {
    const key = pid || 'guest';
    if (patternCache[key]) return patternCache[key];
    const r = X.K.rng(X.seedFor('sug', key));
    const right = [], wrong = [];
    C.SUG.forEach(function (q, i) { (q.sug === q.ans ? right : wrong).push(i); });
    const shuffle = function (a) { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); const t = a[i]; a[i] = a[j]; a[j] = t; } return a; };
    shuffle(right); shuffle(wrong);
    const twoRight = r() < 0.5;
    patternCache[key] = right.slice(0, twoRight ? 2 : 1).concat(wrong.slice(0, twoRight ? 1 : 2));
    return patternCache[key];
  }
  function sawFor(pid, i) { return sugPattern(pid).indexOf(i) >= 0; }

  /* Six months later: the same evaluator runs on the server for the points. */
  function govRun(picks) {
    const R = C.GOV, s = Object.assign({}, R.start), tl = [];
    R.events.forEach(function (ev) {
      for (let ci = 0; ci < ev.cases.length; ci++) {
        const c = ev.cases[ci];
        if (c.all.every(function (a) { return picks.indexOf(a) >= 0; })) {
          Object.keys(c.d).forEach(function (k) { s[k] += c.d[k]; });
          tl.push(ci);
          break;
        }
      }
    });
    const cl = function (x) { return Math.max(0, Math.min(100, x)); };
    const parts = [cl(Math.round(100 * s.z / R.scale.z)), cl(Math.round(100 - R.scale.o * s.o)), cl(Math.round(s.g)), cl(Math.round(s.u))];
    return { overall: Math.round((parts[0] + parts[1] + parts[2] + parts[3]) / 4), parts: parts, tl: tl, z: s.z, o: s.o };
  }
  function govRules() {
    const R = C.GOV;
    return {
      pick: R.pick, start: R.start, scale: R.scale, measures: R.measures.map(function (m) { return m.id; }),
      events: R.events.map(function (ev) { return { cases: ev.cases.map(function (c) { return { all: c.all, d: c.d }; }) }; })
    };
  }
  /* A team's three measures: its most chosen ones. If the team chose fewer than three different measures,
     the room's most chosen measures complete the list, as on the server. */
  function teamPicks(counts, fill) {
    const ids = C.GOV.measures.map(function (m) { return m.id; });
    function ranked(c, skip) {
      return ids.filter(function (m) { return (c || {})[m] > 0 && skip.indexOf(m) < 0; })
        .sort(function (a, b) { return (c[b] - c[a]) || (ids.indexOf(a) - ids.indexOf(b)); });
    }
    const out = ranked(counts, []).slice(0, C.GOV.pick);
    if (out.length && out.length < C.GOV.pick && fill) return out.concat(ranked(fill, out).slice(0, C.GOV.pick - out.length));
    return out;
  }

  /* Confetti burst. */
  function confetti(ms) {
    if (root.matchMedia && root.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const cv = el('canvas', { class: 'confetti' });
    document.body.appendChild(cv);
    const dpr = Math.min(2, root.devicePixelRatio || 1);
    const W = cv.width = Math.round(root.innerWidth * dpr), H = cv.height = Math.round(root.innerHeight * dpr);
    const cx = cv.getContext('2d');
    const cols = ['#b4232f', '#7d1424', '#9aa1a8', '#e8606c', '#2f353b', '#c9ced3'];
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

  X.game = { pawn: pawn, face: face, castCard: castCard, lookFor: lookFor, medal: medal, Ring: Ring, podium: podium, tug: tug,
    sugVisual: sugVisual, sawFor: sawFor, sugPattern: sugPattern, govRun: govRun, govRules: govRules, teamPicks: teamPicks,
    confetti: confetti, countUp: countUp, svg: svg };
  X.sfx = root.KARAR_SFX || { play: function () {}, toggle: function () { return true; }, muted: function () { return true; } };
})(window);
