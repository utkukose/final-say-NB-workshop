/* Landing page: what the application is, where to start, and a live Yazman sample. */
(function () {
  'use strict';
  const X = window.KARAR, C = X.C, K = X.K, I = X.I, el = X.el, ui = X.ui;
  const L = C.L;
  I.init();
  const app = document.getElementById('app');
  const DESC = L(
    'Son Karar, üretken yapay zekânın yönetsel süreçlerdeki katkısını, sınırlarını ve sorumluluk boyutunu ele alan canlı bir eğitim uygulamasıdır. Katılımcılar telefonlarıyla masaya oturur ve yönetim işlerini katkı ile risk açısından bir haritaya yerleştirir. Ardından Yazman adlı deterministik üretken YZ simülatörünün önerilerinin kararlarını nasıl etkilediğini kendi verileri üzerinden görürler. Bir krizde sorumluluğu paylaştırır, seçtikleri yönetişim önlemlerinin altı aylık sonuçlarını da projeksiyonda izlerler.',
    'A live training application on the contribution, limits and accountability of generative AI in administrative processes. Participants take a seat at the table with their phones and place management tasks on a map of contribution and risk. They see in their own data how the suggestions of Yazman, a deterministic generative AI simulator, shape their decisions, share out responsibility in a crisis and watch the six-month consequences of the governance measures they choose on the projector.'
  );
  const saved = (function () { try { return !!X.store('karar.presenter'); } catch (e) { return false; } })();
  const ACTIONS = [
    ['present.html?new=1', C.UI.newSession, L('Projeksiyon ekranında açılır ve yeni bir oda oluşturur', 'Projector screen; opens a new live room')]
  ].concat(saved ? [['present.html', C.UI.resumeSession, L('Bu bilgisayarda açık kalan oturuma devam eder', 'Continues the session left open on this computer')]] : []).concat([
    ['join.html', C.UI.joinRoom, L('Telefonla katılım', 'Join from a phone')],
    ['solo.html', C.UI.solo, L('Yazman atölyesi, görev haritası ve maskeleme', 'Yazman lab, task map and masking')]
  ]);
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
          el('p', { class: 'land-host', text: I.ui('organizedBy') + ': ' + I.t(C.APP.host) + ', ' + I.t(C.APP.date) }),
          el('h1', { text: I.t(C.APP.name) }),
          el('p', { class: 'lead', text: I.t(C.APP.title) + ': ' + I.t(C.APP.subtitle) }),
          el('p', { class: 'cover-tag', text: I.t(C.APP.tagline) }),
          el('p', { text: I.t(DESC) }),
          ui.devMark()
        ]),
        el('div', { class: 'land-actions' }, ACTIONS.map(function (a, i) {
          return el('a', { class: 'btn' + (i === 0 ? ' primary' : ''), href: a[0] }, [I.t(a[1]), el('span', { text: I.t(a[2]) })]);
        }))
      ]),
      el('section', { class: 'land-sample lab' }, [
        el('div', null, [
          el('h3', { class: 'kicker', text: I.lang === 'en' ? 'A draft written by Yazman' : 'Yazman\'ın yazdığı bir taslak' }),
          el('pre', { class: 'prompt mono small', text: K.promptText({ sc: 's1', comp: ['cite'], tone: 'formal', temp: 0.7, seed: 1 }, I.lang) }),
          samplePanel
        ]),
        sampleDoc
      ]),
      el('footer', { class: 'land-foot' }, [
        el('span', { text: I.ui('trainer') + ': ' + C.APP.presenter + ', ' + I.t(C.APP.position) }),
        el('a', { href: 'https://orcid.org/' + C.APP.orcid, target: '_blank', rel: 'noopener', text: 'ORCID ' + C.APP.orcid }),
        el('a', { href: 'https://' + C.APP.web, target: '_blank', rel: 'noopener', text: C.APP.web }),
        el('span', { text: I.ui('developedBy') + ': ' + C.APP.developer }),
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
