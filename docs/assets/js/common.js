/* Shared helpers: language, DOM, configuration, QR codes and the live connection. */
(function (root) {
  'use strict';
  const C = root.KARAR_CONTENT;
  const K = root.Yazman;

  /* ---------- language ---------- */
  const I = {
    lang: 'tr',
    t: function (v) { return K.tx(v, I.lang); },
    ui: function (k) { return K.tx(C.UI[k], I.lang); },
    set: function (l) {
      I.lang = l === 'en' ? 'en' : 'tr';
      try { localStorage.setItem('karar.lang', I.lang); } catch (e) { /* storage unavailable */ }
      document.documentElement.lang = I.lang;
      document.dispatchEvent(new CustomEvent('karar:lang'));
    },
    init: function () {
      let l = null;
      try { l = localStorage.getItem('karar.lang'); } catch (e) { /* storage unavailable */ }
      const q = new URLSearchParams(location.search).get('lang');
      if (q) l = q;
      if (!l) l = (navigator.language || 'tr').toLowerCase().startsWith('tr') ? 'tr' : 'tr';
      I.lang = l === 'en' ? 'en' : 'tr';
      document.documentElement.lang = I.lang;
    }
  };

  /* ---------- DOM ---------- */
  function el(tag, props, children) {
    const e = document.createElement(tag);
    if (props) {
      Object.keys(props).forEach(function (k) {
        const v = props[k];
        if (v == null || v === false) return;
        if (k === 'class') e.className = v;
        else if (k === 'text') e.textContent = v;
        else if (k === 'html') e.innerHTML = v;
        else if (k === 'style' && typeof v === 'object') Object.assign(e.style, v);
        else if (k.slice(0, 2) === 'on' && typeof v === 'function') e.addEventListener(k.slice(2), v);
        else if (k === 'data' && typeof v === 'object') Object.keys(v).forEach(function (d) { e.dataset[d] = v[d]; });
        else e.setAttribute(k, v === true ? '' : v);
      });
    }
    (Array.isArray(children) ? children : (children == null ? [] : [children])).forEach(function (c) {
      if (c == null || c === false) return;
      e.appendChild(typeof c === 'string' || typeof c === 'number' ? document.createTextNode(String(c)) : c);
    });
    return e;
  }
  function clear(node) { while (node && node.firstChild) node.removeChild(node.firstChild); return node; }
  function pct(a, b) { return b ? Math.round(100 * a / b) : 0; }
  function fmt(n) { return Number(n).toLocaleString(I.lang === 'tr' ? 'tr-TR' : 'en-GB'); }
  function pc(n) { return I.lang === 'tr' ? '%' + n : n + '%'; }
  /* Whole-number shares that add up to the total (largest remainder method). */
  function shares(values, total) {
    total = total == null ? 100 : total;
    const vals = values.map(function (v) { return Math.max(0, Number(v) || 0); });
    const s = vals.reduce(function (a, b) { return a + b; }, 0);
    if (!s) return vals.map(function () { return 0; });
    const raw = vals.map(function (v) { return v * total / s; });
    const out = raw.map(function (v) { return Math.floor(v); });
    let rest = total - out.reduce(function (a, b) { return a + b; }, 0);
    raw.map(function (v, i) { return [v - Math.floor(v), i]; })
      .sort(function (a, b) { return (b[0] - a[0]) || (a[1] - b[1]); })
      .forEach(function (x) { if (rest > 0) { out[x[1]] += 1; rest -= 1; } });
    return out;
  }
  function num(n, d) { const s = Number(n).toFixed(d || 0); return I.lang === 'tr' ? s.replace('.', ',') : s; }

  /* The name a participant chose, or the automatic nickname when none was chosen or names are hidden. */
  function pseudo(p) {
    if (!p) return '';
    if (p.name && !(root.KARAR && root.KARAR.hideNames)) return p.name;
    return I.t(C.PSEUDO.adj[p.adj % C.PSEUDO.adj.length]) + ' ' + I.t(C.PSEUDO.noun[p.noun % C.PSEUDO.noun.length]) + ' ' + p.num;
  }

  /* ---------- configuration ---------- */
  const CFG = root.KARAR_CONFIG || {};
  function onPages() { return /github\.io$/.test(location.hostname); }
  function liveBase() {
    if (onPages() || location.protocol === 'file:') return (CFG.liveServer || '').replace(/\/$/, '');
    return location.origin;
  }
  function appBase() {
    const path = location.pathname.replace(/[^/]*$/, '');
    return location.origin + path;
  }
  function joinUrl(room) { return appBase() + 'join.html?r=' + encodeURIComponent(room); }
  function shortJoin() {
    const b = liveBase();
    return b ? b.replace(/^https?:\/\//, '') : location.host;
  }

  /* ---------- QR ---------- */
  function qrSvg(text, cls) {
    const q = root.qrcode(0, 'M');
    q.addData(text);
    q.make();
    const n = q.getModuleCount();
    let path = '';
    for (let r = 0; r < n; r++) {
      for (let c = 0; c < n; c++) {
        if (q.isDark(r, c)) path += 'M' + c + ' ' + r + 'h1v1h-1z';
      }
    }
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('viewBox', '-2 -2 ' + (n + 4) + ' ' + (n + 4));
    svg.setAttribute('class', cls || 'qr');
    svg.setAttribute('role', 'img');
    svg.setAttribute('aria-label', text);
    svg.innerHTML = '<rect x="-2" y="-2" width="' + (n + 4) + '" height="' + (n + 4) + '" fill="#fff"/><path d="' + path + '" fill="#111"/>';
    return svg;
  }

  /* ---------- live connection ---------- */
  function Live(opts) {
    this.opts = opts;
    this.ws = null;
    this.state = 'idle';
    this.tries = 0;
    this.queue = [];
    this.closed = false;
  }
  Live.prototype.url = function () {
    const base = liveBase();
    if (!base) return null;
    const o = this.opts;
    const q = 'room=' + encodeURIComponent(o.room) + '&role=' + o.role +
      (o.key ? '&key=' + encodeURIComponent(o.key) : '') + (o.pid ? '&pid=' + encodeURIComponent(o.pid) : '');
    return base.replace(/^http/, 'ws') + '/ws?' + q;
  };
  Live.prototype.connect = function () {
    const self = this;
    const url = this.url();
    if (!url) { this.setState('offline'); return; }
    let ws;
    try { ws = new WebSocket(url); } catch (e) { this.retry(); return; }
    this.ws = ws;
    ws.onopen = function () {
      self.tries = 0;
      self.setState('online');
      const q = self.queue.splice(0);
      q.forEach(function (m) { self.send(m); });
    };
    ws.onmessage = function (ev) {
      let m;
      try { m = JSON.parse(ev.data); } catch (e) { return; }
      if (m.t === 'pong') return;
      if (m.t === 'error' && (m.code === 'noroom' || m.code === 'badkey')) self.closed = true;
      if (m.t === 'closed') { self.closed = true; self.ended = true; }
      self.opts.onMessage && self.opts.onMessage(m);
    };
    ws.onclose = function () {
      self.ws = null;
      if (self.closed) { self.setState(self.ended ? 'ended' : 'gone'); return; }
      self.setState('reconnecting');
      self.retry();
    };
    ws.onerror = function () { /* onclose follows */ };
    if (!this.pinger) {
      this.pinger = setInterval(function () { self.send({ t: 'ping' }, true); }, 20000);
    }
  };
  Live.prototype.retry = function () {
    const self = this;
    this.tries++;
    const wait = Math.min(8000, 600 * Math.pow(1.7, this.tries));
    setTimeout(function () { if (!self.closed) self.connect(); }, wait);
  };
  Live.prototype.setState = function (s) {
    this.state = s;
    this.opts.onState && this.opts.onState(s);
  };
  Live.prototype.send = function (m, dropIfOffline) {
    if (this.ws && this.ws.readyState === 1) {
      this.ws.send(JSON.stringify(m));
      return true;
    }
    if (!dropIfOffline) this.queue.push(m);
    return false;
  };
  Live.prototype.update = function (o) { Object.assign(this.opts, o); };

  function api(path, method) {
    const base = liveBase();
    if (!base) return Promise.reject(new Error('no server'));
    const ctl = new AbortController();
    const timer = setTimeout(function () { ctl.abort(); }, 6000);
    return fetch(base + path, { method: method || 'GET', signal: ctl.signal })
      .then(function (r) { clearTimeout(timer); if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); });
  }

  function store(key, val) {
    try {
      if (val === undefined) return JSON.parse(localStorage.getItem(key) || 'null');
      if (val === null) localStorage.removeItem(key);
      else localStorage.setItem(key, JSON.stringify(val));
    } catch (e) { return null; }
    return val;
  }

  function seedFor(room, id) { return K.hash(String(room || 'offline') + ':' + id) % 900000 + 100000; }

  /* Role comparisons are shown only when both roles have enough people, so no one is singled out. */
  const roles = { a: 0, i: 0, min: 5 };
  function rolesOK() { return roles.a >= roles.min && roles.i >= roles.min; }

  root.KARAR = {
    roles: roles, rolesOK: rolesOK, hideNames: false,
    C: C, K: K, I: I, el: el, clear: clear, pct: pct, fmt: fmt, pc: pc, shares: shares, num: num, pseudo: pseudo, liveBase: liveBase,
    joinUrl: joinUrl, shortJoin: shortJoin, appBase: appBase, onPages: onPages, qrSvg: qrSvg,
    Live: Live, api: api, store: store, seedFor: seedFor
  };
})(window);
