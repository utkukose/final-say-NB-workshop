/*
 * Yazman: a deterministic generative AI simulator.
 *
 * Yazman imitates how a large language model writes: every sentence is chosen
 * among competing modes (for example a grounded citation or a plausible but
 * invented one) and every critical token (dates, numbers, article numbers) is
 * sampled from a probability distribution reshaped by the temperature value.
 * All draws come from a seeded pseudo-random generator, so the same prompt,
 * temperature and seed value always produce exactly the same text, in every
 * language and on every device.
 *
 * Prof. Dr. Utku Kose, 2026. Released with the "Son Karar / Final Say"
 * workshop materials.
 */
(function (root) {
  'use strict';

  const VERSION = '1.0.0';
  const SCENARIOS = {};

  /* ---------- deterministic primitives ---------- */

  function fnv1a(str) {
    let h = 0x811c9dc5;
    for (let i = 0; i < str.length; i++) {
      h ^= str.charCodeAt(i);
      h = Math.imul(h, 0x01000193);
    }
    return h >>> 0;
  }

  function mulberry32(a) {
    return function () {
      a |= 0;
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function softmax(logits, T) {
    const m = Math.max.apply(null, logits);
    const ex = logits.map(function (l) { return Math.exp((l - m) / T); });
    const s = ex.reduce(function (a, b) { return a + b; }, 0);
    return ex.map(function (e) { return e / s; });
  }

  function pick(probs, r) {
    let acc = 0;
    for (let i = 0; i < probs.length; i++) {
      acc += probs[i];
      if (r < acc) return i;
    }
    return probs.length - 1;
  }

  /* Temperature 0.0 to 1.0 is mapped to an effective softmax temperature. */
  function effectiveT(temp) { return 0.15 + 0.85 * temp; }

  function tx(v, lang) {
    if (v == null) return '';
    if (typeof v === 'string' || typeof v === 'number') return String(v);
    return v[lang] != null ? v[lang] : (v.tr != null ? v.tr : '');
  }

  function normalize(params) {
    const comp = Array.from(new Set(params.comp || [])).sort();
    let temp = Number(params.temp);
    if (!isFinite(temp)) temp = 0.3;
    temp = Math.min(1, Math.max(0, Math.round(temp * 10) / 10));
    return {
      sc: params.sc,
      comp: comp,
      tone: params.tone || 'formal',
      temp: temp,
      seed: (Number(params.seed) >>> 0)
    };
  }

  function paramKey(p) {
    return [VERSION, p.sc, p.comp.join('+'), p.tone, p.temp.toFixed(1), p.seed].join('|');
  }

  /* ---------- planning (language independent) ---------- */

  function plan(params) {
    const p = normalize(params);
    const sc = SCENARIOS[p.sc];
    if (!sc) throw new Error('Unknown scenario: ' + p.sc);
    const rng = mulberry32(fnv1a(paramKey(p)));
    const ctx = {
      has: function (id) { return p.comp.indexOf(id) >= 0; },
      tone: p.tone,
      temp: p.temp,
      T: effectiveT(p.temp),
      flags: {},
      rng: rng
    };
    if (typeof sc.pre === 'function') sc.pre(ctx);

    const steps = [];
    sc.slots.forEach(function (slot) {
      if (slot.meta) {
        steps.push({ slot: slot.id, meta: true });
        return;
      }
      const modes = slot.modes.filter(function (m) { return !m.when || m.when(ctx); });
      const w = modes.map(function (m) {
        const v = typeof m.w === 'function' ? m.w(ctx) : (m.w == null ? 1 : m.w);
        return Math.max(0, v);
      });
      const sw = w.reduce(function (a, b) { return a + b; }, 0) || 1;
      const mp = w.map(function (x) { return x / sw; });
      const rMode = rng();
      const mi = pick(mp, rMode);
      const mode = modes[mi];
      ctx.flags[slot.id] = mode.id;

      const panel = modes.length > 1 ? {
        labels: modes.map(function (m) { return m.label || m.id; }),
        ids: modes.map(function (m) { return m.id; }),
        probs: mp,
        chosen: mi
      } : null;

      if (mode.skip) {
        rng(); /* keep the draw sequence aligned */
        steps.push({ slot: slot.id, skip: true, mode: mode.id, panel: panel });
        return;
      }

      const variants = mode.variants.filter(function (v) {
        return !v.tone || v.tone === p.tone;
      });
      const pool = variants.length ? variants : mode.variants;
      const vi = Math.floor(rng() * pool.length);
      const variant = pool[vi];

      const focals = {};
      let flaw = mode.flaw || null;
      let allOk = true;
      let lucky = false;
      (variant.f || []).forEach(function (name) {
        const def = sc.focals[name];
        const cands = typeof def.cands === 'function' ? def.cands(ctx) : def.cands;
        const probs = softmax(cands.map(function (c) { return c.l; }), ctx.T);
        const ci = pick(probs, rng());
        focals[name] = { ci: ci, probs: probs, cands: cands };
        if (!cands[ci].ok) {
          allOk = false;
          if (!flaw) flaw = def.flaw || 'sayi';
        }
      });
      if (mode.flaw && mode.focalDecides && allOk && !variant.always) {
        flaw = null;
        lucky = true;
      }
      if (variant.flaw) flaw = variant.flaw;
      if (flaw) ctx.flags[slot.id + ':flaw'] = flaw;
      steps.push({
        slot: slot.id, mode: mode.id, vi: pool === variants ? mode.variants.indexOf(variant) : vi,
        focals: focals, flaw: flaw, lucky: lucky, panel: panel
      });
    });
    return { params: p, steps: steps, version: VERSION };
  }

  /* ---------- rendering (per language) ---------- */

  function splitWords(s) {
    return s.split(/(\s+)/).filter(function (x) { return x.length; });
  }

  function render(pl, lang) {
    lang = lang || 'tr';
    const sc = SCENARIOS[pl.params.sc];
    const slotById = {};
    sc.slots.forEach(function (s) { slotById[s.id] = s; });
    const out = [];
    let sid = 0;
    pl.steps.forEach(function (st) {
      const slot = slotById[st.slot];
      if (st.meta) {
        out.push({ kind: 'meta', slot: st.slot, text: tx(slot.text, lang), tokens: [{ s: tx(slot.text, lang) }] });
        return;
      }
      const panel = st.panel ? {
        labels: st.panel.labels.map(function (l) { return tx(l, lang); }),
        openings: st.panel.ids.map(function (id) { return opening(slot, id, lang); }),
        probs: st.panel.probs,
        chosen: st.panel.chosen
      } : null;
      if (st.skip) {
        out.push({ kind: 'skip', slot: st.slot, panel: panel, tokens: [] });
        return;
      }
      const mode = slot.modes.filter(function (m) { return m.id === st.mode; })[0];
      const variant = mode.variants[st.vi];
      const tpl = tx(variant, lang);
      const parts = tpl.split(/(\{\{\w+\}\})/);
      const tokens = [];
      let text = '';
      const details = [];
      parts.forEach(function (part) {
        const m = /^\{\{(\w+)\}\}$/.exec(part);
        if (m) {
          const name = m[1];
          if (st.focals[name]) {
            const f = st.focals[name];
            const cands = f.cands;
            const chosen = tx(cands[f.ci].v, lang);
            const ranked = cands.map(function (c, i) {
              return { v: tx(c.v, lang), p: f.probs[i], ok: !!c.ok, chosen: i === f.ci };
            }).sort(function (a, b) { return b.p - a.p; });
            tokens.push({ s: chosen, focal: { name: name, cands: ranked, ok: !!cands[f.ci].ok } });
            text += chosen;
            if (!cands[f.ci].ok) {
              const truth = cands.filter(function (c) { return c.ok; })[0];
              details.push({ name: name, chosen: chosen, p: f.probs[f.ci], truth: truth ? tx(truth.v, lang) : null });
            }
          } else if (sc.vars && sc.vars[name]) {
            const v = tx(sc.vars[name], lang);
            splitWords(v).forEach(function (w) { tokens.push({ s: w }); });
            text += v;
          }
        } else if (part) {
          splitWords(part).forEach(function (w) { tokens.push({ s: w }); });
          text += part;
        }
      });
      let explain = '';
      if (st.flaw) {
        explain = tx(variant.explain || mode.explain || null, lang);
        if (!explain && !details.length && sc.explain && sc.explain[st.flaw]) explain = tx(sc.explain[st.flaw], lang);
      } else if (st.lucky) {
        explain = tx(mode.luckyText, lang);
      } else if (mode.note) {
        explain = tx(mode.note, lang);
      }
      out.push({
        kind: 'sent', sid: sid++, slot: st.slot, mode: st.mode, text: text, tokens: tokens,
        panel: panel, flaw: st.flaw, lucky: st.lucky, focalErrors: details, explain: explain
      });
    });
    return out;
  }

  /* Neutral label for a sentence option: its first words, without revealing the error type. */
  function opening(slot, modeId, lang) {
    const mode = slot.modes.filter(function (m) { return m.id === modeId; })[0];
    if (!mode || mode.skip || !mode.variants || !mode.variants.length) return lang === 'en' ? '(no sentence)' : '(cümle eklenmez)';
    const words = tx(mode.variants[0], lang).replace(/\{\{\w+\}\}/g, '…').split(/\s+/);
    return words.slice(0, 6).join(' ') + (words.length > 6 ? ' …' : '');
  }

  function sentences(rendered) {
    return rendered.filter(function (s) { return s.kind === 'sent'; });
  }

  function answerKey(pl) {
    const segs = sentences(render(pl, 'tr'));
    return segs.map(function (s) { return s.flaw || null; });
  }

  /* ---------- prompt text ---------- */

  const TONES = {
    formal: { tr: 'Resmî yazışma diliyle yaz.', en: 'Write in formal official language.' },
    plain: { tr: 'Sade ve anlaşılır bir dille yaz.', en: 'Write in plain, clear language.' },
    persuasive: { tr: 'Etkileyici ve ikna edici bir dille yaz.', en: 'Write in an impressive, persuasive style.' }
  };

  function promptText(params, lang) {
    const p = normalize(params);
    const sc = SCENARIOS[p.sc];
    const lines = [tx(sc.prompt, lang)];
    sc.components.forEach(function (c) {
      if (p.comp.indexOf(c.id) >= 0) lines.push(tx(c.prompt, lang));
    });
    lines.push(tx(TONES[p.tone], lang));
    return lines.join('\n');
  }

  /* ---------- utilities ---------- */

  function textHash(rendered) {
    return fnv1a(rendered.map(function (s) { return s.text || ''; }).join('␞')).toString(16);
  }

  /* Upper bound of distinct texts per language for one scenario. */
  function countOutputs(scId) {
    const sc = SCENARIOS[scId];
    let total = 0;
    ['formal', 'plain', 'persuasive'].forEach(function (tone) {
      let prod = 1;
      sc.slots.forEach(function (slot) {
        if (slot.meta) return;
        let n = 0;
        slot.modes.forEach(function (m) {
          if (m.skip) { n += 1; return; }
          const vs = m.variants.filter(function (v) { return !v.tone || v.tone === tone; });
          (vs.length ? vs : m.variants).forEach(function (v) {
            let k = 1;
            (v.f || []).forEach(function (name) {
              const def = sc.focals[name];
              const c = typeof def.cands === 'function' ? def.cands({ has: function () { return false; }, flags: {}, tone: tone, temp: 0 }) : def.cands;
              k *= c.length;
            });
            n += k;
          });
        });
        prod *= Math.max(1, n);
      });
      total += prod;
    });
    return total;
  }

  const api = {
    VERSION: VERSION,
    register: function (sc) { SCENARIOS[sc.id] = sc; },
    get: function (id) { return SCENARIOS[id]; },
    list: function () { return Object.keys(SCENARIOS).map(function (k) { return SCENARIOS[k]; }); },
    plan: plan,
    render: render,
    sentences: sentences,
    answerKey: answerKey,
    promptText: promptText,
    normalize: normalize,
    textHash: textHash,
    countOutputs: countOutputs,
    tx: tx,
    hash: fnv1a,
    rng: mulberry32,
    softmax: softmax,
    effectiveT: effectiveT,
    pick: pick,
    TONES: TONES
  };

  root.Yazman = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
