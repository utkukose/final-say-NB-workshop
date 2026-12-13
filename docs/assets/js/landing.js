/* Landing page: what the application is, where to start, and a live Kalem sample. */
(function () {
  'use strict';
  const X = window.KARAR, C = X.C, K = X.K, I = X.I, el = X.el, ui = X.ui;
  const L = C.L;
  I.init();
  const app = document.getElementById('app');
  const DESC = L(
    'Üretken yapay zekânın yönetsel süreçlerdeki kullanımı, sınırları ve sorumluluk boyutu için hazırlanmış canlı ve oyunlaştırılmış bir eğitim uygulamasıdır. Katılımcılar telefonlarıyla masaya oturur, Kalem\'in Çarkı\'nda sıradaki token için tahminde bulunur ve istemi birlikte kurar. Kalem adlı deterministik üretken YZ simülatörünün yazdığı belgelerde hata arar, ara skorlarda ve final turunda yarışır, kararlarının sonuçlarını da projeksiyonda canlı olarak görür.',
    'A live, gamified training application on the use, limits and accountability of generative AI in administrative processes. Participants take a seat at the table with their phones, guess the next token on Kalem\'s Wheel and build the prompt together. They hunt for errors in documents written by Kalem, a deterministic generative AI simulator, compete in the standings and the final round, and watch the consequences of their decisions live on the projector.'
  );
  const ACTIONS = [
    ['present.html', C.UI.present, L('Projeksiyon ekranı; canlı bir oda açar', 'Projector screen; opens a live room')],
    ['join.html', C.UI.joinRoom, L('Telefonla katılım', 'Join from a phone')],
    ['solo.html', C.UI.solo, L('Kalem atölyesi, görev haritası ve maskeleme', 'Kalem lab, task map and masking')]
  ];
  let ctl = null;
  function render() {
    if (ctl) ctl.skip();
    X.clear(app);
    const sampleDoc = el('div');
    const samplePanel = el('div');
    app.appendChild(el('div', { class: 'land' }, [
      el('header', { class: 'land-top' }, [
        el('div', { class: 'brand' }, [ui.logo('logo'), el('span', { class: 'brand-name', text: I.t(C.APP.name) })]),
        el('button', { type: 'button', class: 'plang', onclick: function () { I.set(I.lang === 'tr' ? 'en' : 'tr'); }, text: I.lang === 'tr' ? 'EN' : 'TR' })
      ]),
      el('section', { class: 'land-hero' }, [
        el('div', null, [
          el('h1', { text: I.t(C.APP.name) }),
          el('p', { class: 'lead', text: I.t(C.APP.title) + ': ' + I.t(C.APP.subtitle) }),
          el('p', { class: 'cover-tag', text: I.t(C.APP.tagline) }),
          el('p', { text: I.t(DESC) })
        ]),
        el('div', { class: 'land-actions' }, ACTIONS.map(function (a, i) {
          return el('a', { class: 'btn' + (i === 0 ? ' primary' : ''), href: a[0] }, [I.t(a[1]), el('span', { text: I.t(a[2]) })]);
        }))
      ]),
      el('section', { class: 'land-sample lab' }, [
        el('div', null, [
          el('h3', { class: 'kicker', text: I.lang === 'en' ? 'A draft written by Kalem' : 'Kalem\'in yazdığı bir taslak' }),
          el('pre', { class: 'prompt mono small', text: K.promptText({ sc: 's1', comp: ['cite'], tone: 'formal', temp: 0.7, seed: 1 }, I.lang) }),
          samplePanel
        ]),
        sampleDoc
      ]),
      el('footer', { class: 'land-foot' }, [
        el('span', { text: C.APP.presenter }),
        el('a', { href: 'https://orcid.org/' + C.APP.orcid, target: '_blank', rel: 'noopener', text: 'ORCID ' + C.APP.orcid }),
        el('a', { href: 'https://' + C.APP.web, target: '_blank', rel: 'noopener', text: C.APP.web }),
        el('a', { href: C.APP.repo, target: '_blank', rel: 'noopener', text: 'GitHub' }),
        el('span', { text: I.lang === 'en' ? 'All institutions, people and numbers in the scenarios are fictional.' : 'Senaryolardaki kurum, kişi ve numaralar kurgusaldır.' })
      ])
    ]));
    const seed = Math.floor(Math.random() * 900000) + 100000;
    const rendered = K.render(K.plan({ sc: 's1', comp: ['cite'], tone: 'formal', temp: 0.7, seed: seed }), I.lang);
    const doc = new ui.DocView(rendered, { empty: true });
    sampleDoc.appendChild(doc.el);
    const panel = new ui.ProbPanel(samplePanel);
    ctl = ui.stream(doc, rendered, panel, { ms: 45 });
  }
  document.addEventListener('karar:lang', render);
  render();
})();
