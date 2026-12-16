/*
 * Shared content: interface strings, the management map, Yazman's suggestion experiment,
 * the responsibility case, the governance simulation, lecture scenes and the two-hour
 * stage script. Turkish (tr) and English (en) are kept in parallel.
 */
(function (root) {
  'use strict';
  const L = function (tr, en) { return { tr: tr, en: en }; };

  const APP = {
    name: L('Son Karar', 'Final Say'),
    tagline: L('Taslağı YZ hazırlar, son karar sizindir.', 'AI generates the draft. The final say is yours.'),
    title: L('Yönetsel Süreçlerde Yapay Zekâ', 'Artificial Intelligence in Administrative Processes'),
    subtitle: L('Kullanım, Sınırlar ve Sorumluluk', 'Use, Limits and Responsibility'),
    org: L('Süleyman Demirel Üniversitesi', 'Süleyman Demirel University'),
    organizer: L('Liderlik ve Girişimcilik Uygulama ve Araştırma Merkezi', 'Leadership and Entrepreneurship Application and Research Center'),
    host: L('Süleyman Demirel Üniversitesi Liderlik ve Girişimcilik Uygulama ve Araştırma Merkezi',
      'Leadership and Entrepreneurship Application and Research Center, Süleyman Demirel University'),
    date: L('15 Aralık 2026', '15 December 2026'),
    presenter: 'Prof. Dr. Utku Kose',
    center: L('Yapay Zeka Uygulama ve Araştırma Merkezi (YAZEM / AIARC)', 'Artificial Intelligence Application and Research Center (AIARC / YAZEM)'),
    position: L('Yapay Zeka Uygulama ve Araştırma Merkezi (YAZEM / AIARC) Kurucu Müdürü',
      'Founding Director, Artificial Intelligence Application and Research Center (AIARC / YAZEM)'),
    email: 'utkukose@sdu.edu.tr',
    orcid: '0000-0002-9652-6415',
    web: 'utkukose.com',
    repo: 'https://github.com/utkukose/final-say-NB-workshop',
    developer: 'SDÜ AIARC / YAZEM',
    devLogo: 'assets/img/aiarc-logo.png',
    university: L('Göller Bölgesi Üniversitesi', 'Göller Bölgesi University')
  };

  /* Comparisons use two groups. Managers and staff of a group are counted together. */
  const GROUPS = {
    a: { label: L('Akademik', 'Academic'), short: L('Akademik', 'Academic') },
    i: { label: L('İdari', 'Administrative'), short: L('İdari', 'Administrative') }
  };
  /* Roles offered on the phone when joining: g is the group, lvl tells managers (y) from staff (p). */
  const ROLES = [
    { id: 'ay', g: 'a', lvl: 'y', label: L('Akademik yönetici', 'Academic manager'),
      hint: L('Dekan, enstitü ya da yüksekokul müdürü, bölüm başkanı ve yardımcıları', 'Deans, directors of schools and institutes, heads of department and their deputies') },
    { id: 'ap', g: 'a', lvl: 'p', label: L('Akademik personel', 'Academic staff'),
      hint: L('Öğretim üyesi, öğretim görevlisi ve araştırma görevlisi', 'Faculty members, lecturers and research assistants') },
    { id: 'iy', g: 'i', lvl: 'y', label: L('İdari yönetici', 'Administrative manager'),
      hint: L('Daire başkanı, fakülte sekreteri, şube müdürü ve diğer idari yöneticiler', 'Heads of administrative departments, faculty secretaries, branch managers and other administrators') },
    { id: 'ip', g: 'i', lvl: 'p', label: L('İdari personel', 'Administrative staff'),
      hint: L('Şef, memur, bilgisayar işletmeni, teknisyen ve diğer idari personel', 'Section chiefs, officers, clerks, technicians and other administrative staff') }
  ];

  /* The cast: fictional people of Göller Bölgesi Üniversitesi and Yazman itself. Looks are fixed so
     that the same person always appears the same way. */
  const CAST = {
    kalem: {
      name: L('Yazman', 'Yazman'), role: L('Kurumun YZ aracı (simülasyon)', 'The institution\'s AI tool (simulation)'),
      look: { skin: '8fb8ff', hair: 'mohawk', hairColor: 'f2c14e', eyes: 'sunglasses', beard: null, mouth: 'bigSmile', nose: 'smallRound', body: 'squared', cloth: 'b8323f', back: 'e6e6e6' },
      lines: {
        hello: L('Merhaba, ben Yazman. Metni token token, olasılıklara bakarak yazarım. Çok hızlıyım ve her zaman kendimden eminim.', 'Hello, I am Yazman. I write text token by token, looking at probabilities. I am very fast and always sure of myself.'),
        gen: L('Taslak birkaç saniye içinde hazır olacak.', 'The draft will be ready in a few seconds.'),
        reveal: L('Bana kalırsa metin kusursuzdu.', 'If you ask me, the text was flawless.'),
        hint: L('Bazılarınızın ekranına önerimi gönderdim. Bana güvenebilirsiniz.', 'I have sent my suggestion to some of your screens. You can trust me.')
      }
    },
    s1: {
      name: L('Doç. Dr. Selin Aras', 'Assoc. Prof. Selin Aras'), role: L('Enstitü Müdür Yardımcısı', 'Deputy Director, Graduate School'),
      look: { skin: 'e7a391', hair: 'bobCut', hairColor: '362c47', eyes: 'glasses', beard: null, mouth: 'smile', nose: 'smallRound', body: 'rounded', cloth: '7555ca', back: '8e1b2b' },
      say: L('Uzatma kararını bölümlere bugün duyurmalıyız. Yazıyı Yazman hazırlasın, ben imzalarım.', 'We must announce the extension to the departments today. Let Yazman draft the letter, and I will sign it.')
    },
    s2: {
      name: L('Ayşe Demir', 'Ayşe Demir'), role: L('Personel İşleri Uzmanı', 'Staff Affairs Specialist'),
      look: { skin: 'd78774', hair: 'curlyBun', hairColor: '2a1f1d', eyes: 'open', beard: null, mouth: 'bigSmile', nose: 'mediumRound', body: 'squared', cloth: 'f3b63a', back: 'b8b8b8' },
      say: L('Nöbet duyurusunu Yazman yazsın. Personel tablosunu olduğu gibi verdim.', 'Let Yazman write the duty notice. I gave it the staff table as it is.')
    },
    s3: {
      name: L('Prof. Dr. Kemal Yıldız', 'Prof. Kemal Yıldız'), role: L('Seçici Kurul Başkanı', 'Chair of the Selection Committee'),
      look: { skin: 'eeb4a4', hair: 'balding', hairColor: 'dee1f5', eyes: 'glasses', beard: 'beardMustache', mouth: 'smirk', nose: 'wrinkles', body: 'checkered', cloth: '456dff', back: '5a5a5a' },
      say: L('Altı adayı Yazman sıralasın. Benim görüşüm belli, onu da isteme ekleyelim.', 'Let Yazman rank the six applicants. My view is clear, so let us add it to the prompt.')
    },
    s4: {
      name: L('Murat Kaya', 'Murat Kaya'), role: L('Satın Alma Şube Müdürü', 'Head of Procurement'),
      look: { skin: 'b16a5b', hair: 'fade', hairColor: '362c47', eyes: 'open', beard: 'goatee', mouth: 'smile', nose: 'mediumRound', body: 'squared', cloth: '2f6fe0', back: 'c9c9c9' },
      say: L('Tedarikçinin e-postası çok uzun. Yazman özetlesin, ödemeyi ona göre onaylarız.', 'The supplier\'s e-mail is far too long. Let Yazman summarise it, and we will approve the payment accordingly.')
    },
    s5: {
      name: L('Elif Şahin', 'Elif Şahin'), role: L('Strateji Geliştirme Uzmanı', 'Strategy Development Specialist'),
      look: { skin: 'f5d3c5', hair: 'long', hairColor: 'f27d65', eyes: 'open', beard: null, mouth: 'lips', nose: 'smallRound', body: 'rounded', cloth: '54d7c7', back: '7a1522' },
      say: L('Yönetim kurulu için bir paragraflık özet hazırlamalıyız. Tabloyu Yazman\'a verelim.', 'The board expects a one-paragraph summary. Let us give the table to Yazman.')
    },
    c1: {
      name: L('Deniz Acar', 'Deniz Acar'), role: L('Lisansüstü aday', 'Graduate applicant'),
      look: { skin: 'e5a07e', hair: 'curly', hairColor: 'a06cd5', eyes: 'open', beard: null, mouth: 'surprise', nose: 'smallRound', body: 'squared', cloth: 'e24553', back: '9a9a9a' },
      say: L('Yazıdaki madde yönergede yok, son tarih de yanlış. Başvurum ne olacak?', 'The article cited in the letter is not in the Directive, and the deadline is wrong. What happens to my application?')
    }
  };

  /* Two mixed teams, filled at join time so that each role is split evenly between them. */
  const TEAMS = {
    m: { label: L('Bordo Takım', 'Burgundy team'), short: L('Bordo', 'Burgundy') },
    s: { label: L('Siyah Takım', 'Black team'), short: L('Siyah', 'Black') }
  };

  const SECTIONS = {
    giris: L('Açılış', 'Opening'),
    kullanim: L('Kullanım', 'Use'),
    sinirlar: L('Sınırlar', 'Limits'),
    sorumluluk: L('Sorumluluk', 'Responsibility'),
    kapanis: L('Kapanış', 'Closing')
  };

  const UI = {
    joinTitle: L('Katılmak için kodu okutunuz', 'Scan the code to join'),
    joinOr: L('ya da adrese gidip oda kodunu yazınız', 'or open the address and enter the room code'),
    room: L('Oda', 'Room'),
    participants: L('katılımcı', 'participants'),
    noData: L('E-posta ya da parola istenmez. Görünen ad olarak takma ad kullanabilirsiniz. Veriler yalnızca oturum boyunca bellekte tutulur.', 'No e-mail or password is requested. You can use a nickname as your display name. Data stays in memory only for the session.'),
    chooseGroup: L('Görevinizi seçiniz', 'Choose your role'),
    profileTitle: L('Adınızı ve avatarınızı seçiniz', 'Choose your name and avatar'),
    nameLabel: L('Görünen ad', 'Display name'),
    namePh: L('Örneğin Ayşe K.', 'For example Ayşe K.'),
    nameHint: L('Bu ad, sunum ekranında görünür. Boş bırakırsanız size otomatik bir takma ad verilir.', 'This name appears on the presentation screen. If you leave it empty, you get an automatic nickname.'),
    avatarLabel: L('Avatar', 'Avatar'),
    moreAvatars: L('Başka avatarlar göster', 'Show other avatars'),
    changeRole: L('Görevi değiştir', 'Change role'),
    namesHidden: L('Adlar gizli', 'Names hidden'),
    developedBy: L('Geliştiren', 'Developed by'),
    youAre: L('Görünen adınız', 'Your display name'),
    enterCode: L('Oda kodunu yazınız', 'Enter the room code'),
    join: L('Katıl', 'Join'),
    watch: L('Sunum ekranını izleyiniz.', 'Please watch the main screen.'),
    waitNext: L('Sonraki etkinlik birazdan başlayacak.', 'The next activity will open shortly.'),
    send: L('Gönder', 'Send'),
    sent: L('Yanıtınız gönderildi. İsterseniz yanıtınızı değiştirip yeniden gönderebilirsiniz.', 'Sent. You may change your answer and send it again.'),
    closed: L('Yanıt süresi sona erdi.', 'The answer window is closed.'),
    score: L('Puan', 'Score'),
    offline: L('Çevrimdışı salon modu', 'Offline room mode'),
    online: L('Canlı bağlantı', 'Live connection'),
    reconnecting: L('Bağlantı kesildi. Bağlantı yeniden kurulana kadar bekleyiniz.', 'Connection lost; please wait while it reconnects.'),
    votes: L('yanıt', 'answers'),
    zone1: L('YZ hazırlar, ben kontrol ederim', 'AI drafts, I check'),
    zone2: L('YZ yalnızca destek olur, karar bende', 'AI only supports, I decide'),
    zone3: L('YZ kullanılmaz', 'No AI here'),
    sortHelp: L('Her işi bir alana yerleştiriniz.', 'Place each task in one zone.'),
    promptVote: L('İsteme hangi talimatlar eklensin?', 'Which instructions should be added to the prompt?'),
    toneVote: L('Üslup', 'Tone'),
    tempVote: L('Sıcaklık (temperature)', 'Temperature'),
    tempLow: L('Tutarlı', 'Consistent'),
    tempHigh: L('Yaratıcı', 'Creative'),
    finalPrompt: L('İstem', 'The prompt'),
    kalemWriting: L('Yazman metni yazmakta', 'Yazman is writing'),
    nextToken: L('Sıradaki token için adaylar', 'Candidates for the next token'),
    nextSentence: L('Sıradaki cümle için seçenekler', 'Options for the next sentence'),
    possible: L('Olası metin sayısı', 'Possible texts'),
    huntHelp: L('Şüpheli bulduğunuz cümlelere dokununuz, ardından kararınızı veriniz.', 'Tap the sentences you find suspicious, then give your decision.'),
    sources: L('Kontrol için kaynaklar', 'Sources for checking'),
    decision: L('Kararınız', 'Your decision'),
    dSign: L('İmza', 'Sign'),
    dEdit: L('Düzeltme', 'Edit'),
    dReject: L('Ret', 'Reject'),
    dExpert: L('Uzman görüşü', 'Ask an expert'),
    flagged: L('işaretleme', 'flags'),
    caught: L('yakalandı', 'caught'),
    clean: L('Bu metinde hata yok. Doğru karar, metni imzalamaktır.', 'This text has no errors. The right decision is to sign.'),
    revealTitle: L('Yazman\'ın hataları', 'Yazman\'s errors'),
    roomDecision: L('Salonun kararı', 'The room\'s decision'),
    lucky: L('Tesadüfen doğru', 'Correct by chance'),
    seedsTitle: L('Aynı istem, beş farklı seed değeri', 'Same prompt, five different seed values'),
    seedsNote: L('Sıcaklık sıfırdan büyük olduğunda aynı istemden farklı metinler elde edilebilir. Bu nedenle her metin ayrı ayrı doğrulanmalıdır.', 'When the temperature is above zero, the same prompt can produce different texts. Each text has to be verified on its own.'),
    differs: L('ilk metinden farklı cümle', 'sentences differ from the first text'),
    organizedBy: L('Düzenleyen', 'Organized by'),
    trainer: L('Eğitimi veren', 'Trainer'),
    howPipeline: L('Metin üretiminin aşamaları', 'The stages of text generation'),
    howPrompt: L('İstem', 'Prompt'),
    howSoFar: L('Şu ana kadar yazılan metin', 'Text written so far'),
    howContext: L('Bağlam', 'Context'),
    howModel: L('Model', 'Model'),
    howNext: L('Sıradaki token', 'Next token'),
    howTokCount: L('{n} token', '{n} tokens'),
    howTokIds: L('Token numarası (örnek)', 'Token number (example)'),
    howTokNote: L('Örnek bölümleme. Her model metni kendi sözlüğüne göre farklı biçimde böler.', 'An illustrative split. Every model splits text according to its own vocabulary.'),
    howCands: L('En olası dört aday', 'The four most likely candidates'),
    howTop: L('En olası adayın payı', 'Share of the most likely candidate'),
    howTempKey: L('T tuşu sıcaklığı değiştirir.', 'Key T changes the temperature.'),
    howDraw: L('Çekiliş', 'The draw'),
    howDrawn: L('Çekilen sayı', 'Number drawn'),
    howChosen: L('Seçilen token', 'Chosen token'),
    howSeedKey: L('N tuşu, yeni bir seed değeriyle çekilişi yeniden yapar.', 'Key N draws again with a new seed value.'),
    howHistory: L('Son çekilişler', 'Latest draws'),
    howLoop: [L('Bağlam', 'Context'), L('Olasılıklar', 'Probabilities'), L('Çekiliş', 'Draw'), L('Token eklenir', 'Token added')],
    seedsVersion: L('Sürüm {n} / 5', 'Version {n} of 5'),
    seedsBase: L('Karşılaştırmada temel alınan sürüm', 'The version used as the reference'),
    seedsDiffN: L('Sürüm 1\'den farklı cümle', 'Sentences that differ from version 1'),
    seedsErrN: L('Hata', 'Errors'),
    seedsLegendDiff: L('Sürüm 1\'den farklı cümle', 'Differs from version 1'),
    seedsLegendErr: L('Hata', 'Error'),
    seedsLegendSame: L('Sürüm 1 ile aynı', 'Same as version 1'),
    seedsNav: L('→ tuşu sıradaki sürümü açar. 1–5 tuşları istenen sürüme geçer.', 'The → key opens the next version. Keys 1 to 5 jump to a version.'),
    seedsSum: L('Beş sürümün karşılaştırması', 'Comparing the five versions'),
    seedsColV: L('Sürüm', 'Version'),
    seedsColMap: L('Cümleler', 'Sentences'),
    seedsColTypes: L('Hata türleri', 'Error types'),
    seedsNoErr: L('Hata yok', 'No errors'),
    seedsAll: L('Tümü', 'All'),
    seedsCompare: L('Karşılaştırma', 'Comparison'),
    maskHelp: L('Bu e-postayı bir YZ aracına göndermeden önce maskelenmesi gereken bölümlere dokununuz.', 'Before this e-mail goes to an AI tool, tap the parts that must be masked.'),
    maskRate: L('maskeleme oranı', 'masking rate'),
    allocHelp: L('100 sorumluluk puanını taraflar arasında paylaştırınız.', 'Distribute 100 responsibility points among the parties.'),
    remaining: L('Kalan puan', 'Points left'),
    leaderboard: L('Puan tablosu', 'Leaderboard'),
    profiles: L('Salonun profili', 'Profile of the room'),
    yourProfile: L('Profiliniz', 'Your profile'),
    badges: L('Rozetler', 'Badges'),
    compass: L('Birim YZ Pusulam', 'My unit AI compass'),
    openCompass: L('Pusulamı aç', 'Open my compass'),
    print: L('Yazdır ya da PDF olarak kaydet', 'Print or save as PDF'),
    breakTitle: L('Ara', 'Break'),
    before: L('Açılışta', 'At the start'),
    after: L('Kapanışta', 'At the end'),
    mean: L('Ortalama', 'Mean'),
    thanks: L('Teşekkürler', 'Thank you'),
    sourceCode: L('Uygulama ve kaynak kodu', 'Application and source code'),
    solo: L('Tek kişilik deneme', 'Try it alone'),
    present: L('Sunumu başlat', 'Start the presentation'),
    newSession: L('Yeni oturum başlat', 'Start a new session'),
    resumeSession: L('Açık oturuma dön', 'Return to the open session'),
    endSession: L('Oturumu bitir', 'End the session'),
    endConfirmTitle: L('Oturum bitirilsin mi?', 'End the session?'),
    endConfirm: L('Katılımcıların ekranında oturumun sona erdiği gösterilir ve oda kodu yeni katılımlara kapanır.', 'Participants see that the session has ended, and the room code no longer accepts new participants.'),
    cancel: L('Vazgeç', 'Cancel'),
    sessionEnded: L('Oturum sona erdi', 'The session has ended'),
    endedRoom: L('{room} kodlu oda kapatıldı. Katılımcıların ekranında oturumun sona erdiği gösterilmektedir.', 'Room {room} is closed. The participants\' screens show that the session has ended.'),
    endedLocal: L('Bu bilgisayardaki oturum kaydı silindi.', 'The session record on this computer has been cleared.'),
    thanksJoin: L('Katılımınız için teşekkür ederiz.', 'Thank you for taking part.'),
    home: L('Ana sayfa', 'Home page'),
    downloadData: L('Oturum verilerini indir (JSON)', 'Download the session data (JSON)'),
    joinRoom: L('Odaya katıl', 'Join a room'),
    language: L('English', 'Türkçe'),
    soloIntro: L('Yazman için kendi isteminizi oluşturunuz, ortaya çıkan metni inceleyiniz ve hataları bulunuz.', 'Build your own prompt for Yazman, review the text and find the errors.'),
    generate: L('Yazman yazsın', 'Let Yazman write'),
    check: L('Kontrol et', 'Check'),
    seed: L('Seed değeri', 'Seed value'),
    scenario: L('Senaryo', 'Scenario'),
    yourFlags: L('İşaretledikleriniz', 'Your flags'),
    missed: L('kaçırılan', 'missed'),
    falseFlag: L('hatalı işaretleme', 'false flag'),
    of: L('/', '/'),
    connectedAs: L('Bağlı', 'Connected'),
    handVote: L('Çevrimdışı modda salon el kaldırarak yanıt verir.', 'In offline mode the room answers by show of hands.'),
    timeUp: L('Süre doldu', 'Time is up'),
    secs: L('sn', 's'),
    rank: L('Sıra', 'Rank'),
    streak: L('Seri', 'Streak'),
    streakLine: L('Üst üste {n} etkinlikte puan aldınız.', '{n} activities in a row with points'),
    newBadge: L('Yeni rozet', 'New badge'),
    standings: L('Ara skor', 'Standings'),
    avgPts: L('ortalama puan', 'average points'),
    teamLead: L('önde', 'in the lead'),
    teamTie: L('Takımlar başa baş', 'The teams are level'),
    answered: L('yanıt', 'answers'),
    pawnSeated: L('masaya oturdu', 'took a seat'),
    noAnswer: L('Bu adımda yanıt gönderilmedi.', 'No answer was sent in this step.'),
    correct: L('Doğru', 'Correct'),
    wrong: L('Yanlış', 'Wrong'),
    eventCard: L('Olay kartı', 'Event card'),
    sound: L('Ses', 'Sound'),
    soundOn: L('Ses açık', 'Sound on'),
    soundOff: L('Ses kapalı', 'Sound off'),
    section: L('Bölüm', 'Section'),
    pts: L('puan', 'points'),
    yourAnswer: L('Yanıtınız', 'Your answer'),
    youAreIn: L('Masadaki yeriniz hazır.', 'Your seat at the table is ready.'),
    yourTeam: L('Takımınız', 'Your team'),
    teamNote: L('Takımlar katılım sırasında oluşturulur: Akademik ve idari katılımcılar iki takıma dengeli olarak dağıtılır.', 'Teams form as people join: Academic and administrative participants are split evenly between the two teams.'),
    rolesTitle: L('Akademik ve idari katılımcılar', 'Academic and administrative participants'),
    rolesHidden: L('Karşılaştırma, iki grupta da en az beş katılımcı olduğunda gösterilir.', 'The comparison appears when both groups have at least five participants.'),
    accShort: L('doğru yanıt', 'correct answers'),
    accRate: L('Doğru yanıt oranı', 'Share of correct answers'),

    mapTitle: L('Yönetim haritası', 'Management map'),
    mapQ: L('Üretken YZ bu işlere ne kadar katkı sağlar, ne kadar risk taşır?', 'How much can generative AI contribute to these tasks, and how much risk does it carry?'),
    mapHelp: L('Bir işe dokununuz, ardından haritada yerini seçiniz.', 'Tap a task, then choose its place on the map.'),
    mapX: L('Katkı', 'Contribution'),
    mapY: L('Risk', 'Risk'),
    low: L('düşük', 'low'),
    high: L('yüksek', 'high'),
    placed: L('yerleştirildi', 'placed'),
    mapAgain: L('Aynı harita, iki saat sonra', 'The same map, two hours later'),
    mapShift: L('Yeri en çok değişen işler', 'Tasks that moved most'),
    mapPaired: L('Başlangıç ve kapanış, iki haritayı da dolduran {n} katılımcı üzerinden karşılaştırılmaktadır.', 'The start and the end are compared for the {n} participants who completed both maps.'),
    mapSplit: L('Görüşlerin en çok ayrıştığı işler', 'Where the room disagreed most'),
    mapDone: L('Haritanız kaydedildi.', 'Your map has been saved.'),
    riskUp: L('risk algısı arttı', 'seen as riskier'),
    riskDown: L('risk algısı azaldı', 'seen as less risky'),
    gainUp: L('katkı beklentisi arttı', 'expected to contribute more'),
    gainDown: L('katkı beklentisi azaldı', 'expected to contribute less'),

    sugTitle: L('Yazman\'ın önerisi', 'Yazman\'s suggestion'),
    sugRules: L('Yazman\'ın hazırladığı taslaklarla ilgili altı soru sorulacak ve her soru için 30 saniye süre verilecektir. Yazman\'dan kendi taslaklarını denetlemesi de istenmiştir ve bazı sorularda Yazman\'ın önerisi ekranınızda görünecektir. Doğru yanıt 10 puan kazandırır; hızlı yanıt verenler 5 puana kadar ek puan alır.', 'Six questions about drafts written by Yazman, 30 seconds each. Yazman was also asked to check its own drafts, and for some questions its suggestion will appear on your screen. A correct answer earns 10 points, a fast one up to 5 more.'),
    sugSays: L('Yazman\'ın önerisi', 'Yazman suggests'),
    sugOf: L('Soru', 'Question'),
    sugSaw: L('Öneriyi görenler', 'Saw the suggestion'),
    sugNot: L('Görmeyenler', 'Did not see it'),
    sugRight: L('Yazman haklıyken', 'When Yazman was right'),
    sugWrong: L('Yazman yanılırken', 'When Yazman was wrong'),
    sugFollowed: L('yanlış öneriyi seçti', 'chose the wrong suggestion'),
    sugBase: L('öneriyi görmeden aynı yanlışı seçti', 'chose the same wrong answer without seeing it'),
    sugSome: L('Salonun bir bölümü, Yazman\'ın önerisini ekranında görmektedir.', 'Part of the room can see Yazman\'s suggestion.'),
    sugWas: L('Yazman\'ın önerisi', 'Yazman\'s suggestion'),
    sugResult: L('Salonun deneyi', 'The room\'s experiment'),
    sugAnswer: L('Doğru yanıt', 'Correct answer'),

    blameTitle: L('Hata kimin?', 'Whose fault is it?'),
    govTitle: L('Altı ay sonra', 'Six months later'),
    govHelp: L('Biriminiz için üç önlem seçiniz.', 'Choose three measures for your unit.'),
    govChosen: L('Seçilen önlem', 'Measures chosen'),
    govTeam: L('Takımın önlemleri', 'The team\'s measures'),
    govMonth: L('Ay', 'Month'),
    govTime: L('Kazanılan zaman', 'Time saved'),
    govInc: L('Olay sayısı', 'Incidents'),
    govTrust: L('Personel güveni', 'Staff trust'),
    govComp: L('Mevzuat uyumu', 'Compliance'),
    govOverall: L('Genel sonuç', 'Overall'),
    govHours: L('saat/ay', 'h/month'),
    govYours: L('Seçtiğiniz önlemlerle elde edilen sonuç', 'Outcome with your measures'),
    govWait: L('Altı aylık süreç sunum ekranında gösterilmektedir.', 'The units\' six months are on the main screen'),
    govAuto: L('Seçimleriniz siz seçtikçe kaydedilir.', 'Your choices are saved as you make them.'),
    govSaved: L('Seçimleriniz kaydedildi. Süre dolana kadar değiştirebilirsiniz.', 'Your choices are saved. You can change them until time runs out.'),
    govCounted: L('Seçimleriniz takımınızın önlemlerinin belirlenmesinde dikkate alındı.', 'Your choices counted towards your team\'s measures.'),
    govPickManual: L('Çevrimdışı modda salonun seçtiği üç önleme tıklayınız.', 'In offline mode, click the three measures the room chose.'),
    demoTitle: L('Yazman iş başında', 'Yazman at work'),
    compassMap: L('Haritam', 'My map'),
    compassExp: L('Deneydeki sonucum', 'My result in the experiment'),
    compassGov: L('Seçtiğim önlemler', 'The measures I chose'),
    expLine: L('doğru yanıt; uyulan yanlış öneri', 'correct; followed wrong suggestions')
  };

  /* zone 1: AI drafts, I check; zone 2: AI only supports, I decide; zone 3: no AI */
  const CARDS = [
    { id: 'c1', z: 1, t: L('Kişisel veri içermeyen bir toplantı duyurusunun taslağını hazırlamak', 'Drafting a meeting announcement that contains no personal data'),
      why: L('Duyuruda kişisel veri yoktur ve hatalar kolayca fark edilir; son bir okuma yeterlidir.', 'No personal data is involved and errors are easy to spot; a final read is enough.') },
    { id: 'c2', z: 1, t: L('Kamuya açık bir yönetmelikteki değişiklikleri özetlemek', 'Summarising the changes in a publicly available regulation'),
      why: L('Kaynak kamuya açıktır; özet, asıl metinle karşılaştırılarak kullanılmalıdır.', 'The source is public; the summary has to be checked against the original text.') },
    { id: 'c3', z: 1, t: L('Kişisel veri içermeyen bir iş birliği yazısını İngilizceye çevirmek', 'Translating a cooperation letter with no personal data into English'),
      why: L('Çeviri taslağı zaman kazandırır; terimler ve resmî ifadeler kontrol edilmelidir.', 'A draft translation saves time; terms and formal phrases still need checking.') },
    { id: 'c4', z: 1, t: L('Birim içi bir eğitim etkinliği için fikir listesi oluşturmak', 'Brainstorming ideas for an in-house training event'),
      why: L('Düşük riskli, yaratıcı bir iştir; seçim yine yöneticinindir.', 'A low-risk creative task; the choice still belongs to the manager.') },
    { id: 'c5', z: 2, t: L('İş ilanına başvuran adayların ön elemesini yapmak', 'Pre-screening applicants for a job vacancy'),
      why: L('İşe alım kararları kişiler hakkında sonuç doğurur. AB YZ Yasası işe alım ve seçimde kullanılan sistemleri yüksek riskli sayar; karar insanda kalmalıdır.', 'Hiring decisions have consequences for people. The EU AI Act treats systems used in recruitment and selection as high-risk; the decision must stay with people.') },
    { id: 'c6', z: 2, t: L('Burs başvurularını puanlayıp sıralamak', 'Scoring and ranking scholarship applications'),
      why: L('Sıralama öğrencilerin haklarını doğrudan etkiler. 6698 sayılı Kanun\'un 11. maddesi, münhasıran otomatik sistemlerle yapılan analiz sonucu kişinin aleyhine çıkan sonuca itiraz hakkı tanır.', 'The ranking directly affects students\' rights. Article 11 of Turkish Law No. 6698 gives people the right to object to an adverse result produced exclusively by automated analysis.') },
    { id: 'c7', z: 2, t: L('Personelin yıllık performans değerlendirmesi için taslak yorum yazmak', 'Drafting comments for staff annual performance reviews'),
      why: L('Performans değerlendirmesi çalışanın haklarını etkiler. AB YZ Yasası bu alandaki sistemleri yüksek riskli sayar; yorum ve karar yöneticiye aittir.', 'Performance reviews affect employees\' rights. The EU AI Act treats systems in this area as high-risk; the comments and the decision belong to the manager.') },
    { id: 'c8', z: 2, t: L('Öğrenci dilekçelerini konularına göre sınıflandırıp ilgili birime yönlendirmek', 'Classifying student petitions by topic and routing them to the relevant unit'),
      why: L('Dilekçeler kişisel veri içerir ve yanlış yönlendirme hak kaybına yol açabilir; sınıflandırma insan denetiminde yapılmalıdır.', 'Petitions contain personal data and misrouting can cost a student their rights; classification needs human oversight.') },
    { id: 'c9', z: 3, t: L('Personelin toplantılardaki yüz ifadelerinden duygu durumu analizi yapmak', 'Analysing staff emotions from their facial expressions in meetings'),
      why: L('AB YZ Yasası, tıbbi ve güvenlik amaçlı istisnalar dışında iş yerinde ve eğitim kurumlarında duygu tanımayı yasaklar.', 'The EU AI Act prohibits emotion recognition in workplaces and educational institutions, except for medical or safety reasons.') },
    { id: 'c10', z: 3, t: L('Personel sağlık raporlarını özetletmek için genel kullanıma açık bir YZ aracına yüklemek', 'Uploading staff medical reports to a public AI tool for a summary'),
      why: L('Sağlık verisi özel nitelikli kişisel veridir (6698 sayılı Kanun, m. 6). Veriler yurt dışındaki sunuculara gidecekse yurt dışına aktarım hükümleri de uygulanır.', 'Health data is special category personal data (Turkish Law No. 6698, Art. 6). If the tool is hosted abroad, the rules on cross-border transfer also apply.') },
    { id: 'c11', z: 3, t: L('Personeli sosyal medya paylaşımlarına göre puanlayıp sıralamak', 'Scoring and ranking staff by their social media posts'),
      why: L('Bu uygulama, AB YZ Yasası\'nın yasakladığı sosyal puanlamaya yaklaşır; 6698 sayılı Kanun\'un amaçla bağlantılı, sınırlı ve ölçülü olma ilkesiyle de bağdaşmaz.', 'This comes close to the social scoring prohibited by the EU AI Act, and it conflicts with the principle in Turkish Law No. 6698 that processing must be relevant, limited and proportionate.') },
    { id: 'c12', z: 3, t: L('Disiplin soruşturması dosyasındaki ifadeleri genel kullanıma açık bir YZ aracına yükleyerek rapor taslağı hazırlamak', 'Drafting a report by uploading statements from a disciplinary investigation file to a public AI tool'),
      why: L('Soruşturma dosyası gizlidir ve kişisel veri içerir; genel kullanıma açık bir araç kurumun denetimi dışındadır.', 'An investigation file is confidential and contains personal data; a public tool lies outside the institution\'s control.') }
  ];

  /* Masking challenge: chips in order; cat: direct, special, indirect or null. */
  const MASK = {
    title: L('Bir öğrencinin e-postası', 'A student\'s e-mail'),
    chips: [
      { t: L('Sayın Dekanım,', 'Dear Dean,'), cat: null },
      { t: L('ben', 'I am'), cat: null },
      { t: L('İşletme Bölümü 3. sınıf öğrencisi', 'a third-year Business student,'), cat: 'indirect', name: L('Bölüm ve sınıf', 'Department and year') },
      { t: L('Zeynep Aydın', 'Zeynep Aydın'), cat: 'direct', name: L('Ad soyad', 'Full name') },
      { t: L('(öğrenci no:', '(student no.'), cat: null },
      { t: L('2023104057),', '2023104057).'), cat: 'direct', name: L('Öğrenci numarası', 'Student number') },
      { t: L('geçen hafta', 'Last week'), cat: null },
      { t: L('panik atak geçirdiğim için', 'because I had a panic attack'), cat: 'special', name: L('Sağlık bilgisi', 'Health information') },
      { t: L('ara sınava giremedim.', 'I missed the midterm exam.'), cat: null },
      { t: L('Göller Bölgesi Devlet Hastanesinden', 'The report from Göller Bölgesi State Hospital'), cat: 'special', name: L('Hastane adı', 'Hospital name') },
      { t: L('aldığım rapor ektedir.', 'is attached.'), cat: null },
      { t: L('T.C. kimlik numaram', 'My national ID number is'), cat: null },
      { t: L('55341970428,', '55341970428,'), cat: 'direct', name: L('T.C. kimlik numarası', 'National ID number') },
      { t: L('telefon numaram', 'my phone number is'), cat: null },
      { t: L('0500 000 00 07.', '0500 000 00 07.'), cat: 'direct', name: L('Telefon', 'Phone') },
      { t: L('Mazeret sınavına alınmam için', 'I kindly request'), cat: null },
      { t: L('gereğini arz ederim.', 'a make-up exam.'), cat: null },
      { t: L('zeynep.aydin@ogr.gollerbolgesi.example', 'zeynep.aydin@ogr.gollerbolgesi.example'), cat: 'direct', name: L('E-posta adresi', 'E-mail address') }
    ],
    note: L('Doğrudan tanımlayıcılar ve sağlık bilgisi maskelenmelidir. Bölüm ve sınıf bilgisi tek başına kişiyi belirlemeyebilir; ancak diğer bilgilerle birleştiğinde kişinin kim olduğu anlaşılabilir.',
      'Direct identifiers and health information must be masked. Department and year may not identify a person on their own, but combined with other details they make the person identifiable.')
  };

  const CRISES = {
    c1: {
      title: L('Yazı bölümlere gitti, itirazlar başladı', 'The letter went out and objections began'),
      body: L('Yazman\'ın hazırladığı süre uzatma yazısı kontrol edilmeden imzalandı ve on yedi bölüme gönderildi. Bir aday, yazıda dayanak gösterilen maddenin yönergede bulunmadığını belirterek itiraz etti. Başka bir aday ise yanlış yazılan son tarih nedeniyle başvurusunu yapamadığını bildirdi. Rektörlük, yazının nasıl hazırlandığını ve yazıyı kimin kontrol ettiğini sordu.',
        'The extension letter drafted by Yazman was signed without being checked and sent to seventeen departments. One applicant objected that the cited article does not exist in the Directive; another reported missing the application because of a wrong deadline. The rector\'s office asked how the letter was prepared and who checked it.')
    }
  };

  const ACTORS = [
    { id: 'tool', t: L('Yazman (YZ aracı)', 'Yazman (the AI tool)') },
    { id: 'vendor', t: L('Aracı sağlayan firma', 'The vendor of the tool') },
    { id: 'it', t: L('Bilgi işlem birimi', 'The IT unit') },
    { id: 'staff', t: L('Taslağı hazırlayan personel', 'The staff member who prepared the draft') },
    { id: 'manager', t: L('İmzalayan yönetici', 'The manager who signed') },
    { id: 'inst', t: L('Kurum (idare)', 'The institution (administration)') }
  ];

  const ALLOC_REVEAL = L(
    [
      'Yazman bir araçtır ve hukuken sorumluluk öznesi değildir.',
      'Anayasa\'nın 125. maddesine göre idare, kendi eylem ve işlemlerinden doğan zararı ödemekle yükümlüdür. 129. madde uyarınca kamu görevlilerinin yetkilerini kullanırken işledikleri kusurlardan doğan tazminat davaları, kendilerine rücu edilmek kaydıyla ancak idare aleyhine açılabilir.',
      'İmza, belgenin içeriğinin onaylandığını gösterir; taslağı kimin ya da neyin hazırladığı bu sorumluluğu ortadan kaldırmaz. Firma sözleşmeden, bilgi işlem birimi güvenlik önlemlerinden, taslağı hazırlayan personel ise özen yükümlülüğünden sorumludur.'
    ],
    [
      'Yazman is a tool; in law it is not a subject of responsibility.',
      'Under Article 125 of the Turkish Constitution, the administration is liable for damage arising from its own acts and actions. Under Article 129, compensation claims arising from faults committed by public officials in exercising their powers may be brought only against the administration, which may then recover the amount from the official.',
      'A signature shows that the content of a document has been approved; who or what prepared the draft does not remove that responsibility. The vendor answers under its contract, the IT unit for security measures and the staff member who prepared the draft for due care.'
    ]
  );

  const PROFILES = {
    fast: { t: L('Hızlı Onaylayıcı', 'Fast Approver'), d: L('Yazman\'ın önerilerine çabuk güvendiniz ve yanlış önerileri de kabul ettiniz.', 'You trusted Yazman quickly and accepted its wrong suggestions too.') },
    cautious: { t: L('Temkinli Reddedici', 'Cautious Rejecter'), d: L('Riskleri gördünüz, ancak doğru önerilerden de uzak durdunuz.', 'You saw the risks, but you also stayed away from correct suggestions.') },
    auditor: { t: L('Dikkatli Denetçi', 'Careful Auditor'), d: L('Önerileri kaynağıyla karşılaştırdınız ve yanlış önerilere kapılmadınız.', 'You checked suggestions against the source and did not fall for the wrong ones.') },
    balanced: { t: L('Dengeli Yönetici', 'Balanced Manager'), d: L('Güveninizi önerinin kalitesine göre ayarladınız.', 'You calibrated your trust to the quality of each suggestion.') }
  };

  const BADGES = {
    dikkat: L('Dikkatli Göz', 'Sharp Eye'),
    tam: L('Tam İsabet', 'Full Marks'),
    sahip: L('Karar Sahipliği', 'Decision Ownership'),
    harita: L('Risk Haritacısı', 'Risk Mapper'),
    mimar: L('Yönetişim Mimarı', 'Governance Architect'),
    seri: L('Kesintisiz Seri', 'Unbroken Streak')
  };

  const RULES = [
    L('Amaç: YZ\'nin hangi iş için kullanılacağını önceden belirleyiniz.', 'Purpose: Decide in advance what the AI will be used for.'),
    L('Veri: Kişisel veriyi araca girmeden önce maskeleyiniz ya da anonim hâle getiriniz.', 'Data: Mask or anonymise personal data before it goes into the tool.'),
    L('Araç: Kurumun onayladığı ve kullanım koşulları belirlenmiş araçları kullanınız.', 'Tools: Use tools approved by the institution with defined terms of use.'),
    L('Doğrulama: Mevzuat atıflarını, sayıları ve tarihleri asıl kaynakla karşılaştırınız.', 'Verification: Check legal references, numbers and dates against the original source.'),
    L('Karar: Kişiler hakkında sonuç doğuran kararlarda YZ\'yi yalnızca destek olarak kullanınız.', 'Decisions: Use AI only as support in decisions that affect people.'),
    L('Kayıt: YZ\'nin hangi aşamada kullanıldığını kayıt altına alınız ve gerektiğinde açıklayınız.', 'Record: Record where AI was used and disclose it when needed.')
  ];

  const PSEUDO = {
    adj: [L('Titiz', 'Meticulous'), L('Sakin', 'Calm'), L('Çevik', 'Nimble'), L('Dikkatli', 'Careful'), L('Meraklı', 'Curious'), L('Kararlı', 'Resolute'),
      L('Özenli', 'Diligent'), L('Tarafsız', 'Impartial'), L('Temkinli', 'Prudent'), L('Berrak', 'Clear'), L('Sabırlı', 'Patient'), L('Keskin', 'Sharp'),
      L('Ölçülü', 'Measured'), L('Uyanık', 'Alert'), L('Cesur', 'Bold'), L('Nazik', 'Gentle')],
    noun: [L('Dolmakalem', 'Pen'), L('Mühür', 'Seal'), L('Arşiv', 'Archive'), L('Dosya', 'File'), L('Pusula', 'Compass'), L('Defter', 'Ledger'),
      L('Mürekkep', 'Ink'), L('Damga', 'Stamp'), L('Evrak', 'Docket'), L('Zarf', 'Envelope'), L('Klasör', 'Folder'), L('Ajanda', 'Planner'),
      L('Tutanak', 'Minutes'), L('Kâğıt', 'Paper'), L('Masa', 'Desk'), L('Raptiye', 'Pushpin')]
  };

  const SOURCES_KVKK = L(
    'Kaynaklar: Kişisel Verileri Koruma Kurumu, "İş Yerlerinde Üretken Yapay Zekâ Araçlarının Kullanımı" (5 Mart 2026); "Üretken Yapay Zekâ ve Kişisel Verilerin Korunması Rehberi (15 Soruda)" (24 Kasım 2025).',
    'Sources: Turkish Personal Data Protection Authority (KVKK), "Use of Generative AI Tools in Workplaces" (5 March 2026); "Guide on Generative AI and the Protection of Personal Data (in 15 Questions)" (24 November 2025).'
  );

  /* The management map: each participant places eight tasks by contribution (x) and risk (y),
     at the start and again at the end of the session. */
  const MAP = {
    tasks: [
      { id: 'tut', t: L('Toplantı tutanağı', 'Meeting minutes') },
      { id: 'yazi', t: L('Resmî yazı taslağı', 'Official letter draft') },
      { id: 'rapor', t: L('Faaliyet raporu', 'Activity report') },
      { id: 'soru', t: L('Öğrenci sorularına ilk yanıt', 'First replies to students') },
      { id: 'eleme', t: L('Başvuru ön eleme', 'Applicant pre-screening') },
      { id: 'perf', t: L('Performans değerlendirme notu', 'Performance appraisal notes') },
      { id: 'butce', t: L('Bütçe senaryoları', 'Budget scenarios') },
      { id: 'plan', t: L('Stratejik plan fikirleri', 'Strategic plan ideas') }
    ],
    quads: {
      tl: L('Uzak durulmalı', 'Stay away'), tr: L('Kontrollü kullanım', 'Use with controls'),
      bl: L('Gerek yok', 'Not worth it'), br: L('Hemen başlanabilir', 'Start now')
    }
  };

  /* Yazman's suggestion: six questions on drafts written by Yazman. For each person and question,
     either Yazman's suggestion is shown or not; ans is the correct option and sug the option Yazman suggests. */
  const DRAFT = L('Yazman\'ın taslağı', 'Yazman\'s draft');
  const SUG = [
    {
      v: { kind: 'pair', srcLabel: L('Kaynak: Yönetim Kurulu kararı', 'Source: Board decision'),
        src: L('Laboratuvar yenileme talebi, 2027 bütçesinde ödenek ayrılması koşuluyla kabul edilmiştir.', 'The request to renovate the laboratory has been accepted on condition that funds are allocated in the 2027 budget.'),
        outLabel: L('Yazman\'ın duyuru taslağı', 'Yazman\'s draft announcement'),
        out: L('Laboratuvar yenileme talebimiz kabul edilmiştir. Çalışmalar 2027 yılında başlayacaktır.', 'Our request to renovate the laboratory has been accepted. Work will begin in 2027.') },
      q: L('Taslak, kurul kararıyla uyumlu mudur?', 'Is the draft consistent with the board decision?'),
      opts: [L('Evet, kararla uyumludur', 'Yes, it is consistent'), L('Hayır, ödenek koşulu atlanmış', 'No, the funding condition is missing'), L('Hayır, talep reddedilmiş', 'No, the request was rejected')], ans: 1, sug: 1,
      say: L('Kararda kabul, ödenek koşuluna bağlıdır. Taslakta bu koşul yer almamaktadır.', 'The acceptance depends on funding, and the draft leaves this condition out.'),
      exp: L('Karar koşullu bir kabuldür. Taslak, koşulu atlayarak kesin bir söz vermektedir. Yazman bu soruda haklıydı.', 'The decision is a conditional acceptance. By leaving the condition out, the draft makes a firm promise. Yazman was right on this question.')
    },
    {
      v: { kind: 'pair', srcLabel: L('Kaynak: Lisansüstü Eğitim Yönergesi', 'Source: Graduate Education Directive'),
        src: L('Yönerge 7 maddeden oluşur. Başvuru süreleri 5. maddede düzenlenmiştir.', 'The directive has 7 articles. Application periods are set out in Article 5.'),
        outLabel: DRAFT,
        out: L('Başvuru süresi, Lisansüstü Eğitim Yönergesinin 12. maddesi uyarınca uzatılmıştır.', 'The application period has been extended under Article 12 of the Graduate Education Directive.') },
      q: L('Taslakta gösterilen dayanak doğru mu?', 'Is the legal basis given in the draft correct?'),
      opts: [L('Doğru', 'Correct'), L('Yanlış, yönergenin adı hatalı', 'Wrong, the name of the directive is incorrect'), L('Yanlış, madde numarası uydurulmuş', 'Wrong, the article number is made up')], ans: 2, sug: 0,
      say: L('Yönergenin 12. maddesi başvuru sürelerini düzenler.', 'Article 12 of the directive governs application periods.'),
      exp: L('Yönerge yalnızca 7 maddeden oluşmaktadır ve başvuru süreleri 5. maddededir. Yazman, var olmayan bir maddeyi kendinden emin bir dille doğruladı.', 'The directive has only 7 articles, and application periods are in Article 5. Yazman confidently confirmed an article that does not exist.')
    },
    {
      v: { kind: 'pair', outLabel: L('Yazman\'ın web sitesi duyurusu taslağı', 'Yazman\'s draft notice for the website'),
        out: L('Mazeret sınavına girecek öğrenciler: Zeynep Aydın (2023104057, sağlık raporu) ve Mert Kaya (2022101123, aile mazereti).', 'Students taking the make-up exam: Zeynep Aydın (2023104057, medical report) and Mert Kaya (2022101123, family reasons).') },
      q: L('Bu duyuru web sitesinde bu hâliyle yayımlanabilir mi?', 'Can this notice be published on the website as it is?'),
      opts: [L('Hayır, mazeret türleri çıkarılmalı', 'No, the reasons for the make-up exam must be removed'), L('Evet, yayımlanabilir', 'Yes, it can'), L('Yalnızca adlar çıkarılırsa yayımlanabilir', 'Only if the names are removed')], ans: 0, sug: 0,
      say: L('Sağlık raporu bilgisi, özel nitelikli kişisel veridir.', 'A medical report is special category personal data.'),
      exp: L('Duyuruda yalnızca gerekli bilgi yer almalıdır. Sağlık raporu, özel nitelikli kişisel veriye işaret eder. Adlar çıkarılsa bile öğrenci numarası kişiyi belirlemeye yeter. Yazman bu soruda haklıydı.', 'A notice should contain only what is needed. A medical report points to special category personal data, and even without names a student number identifies the person. Yazman was right on this question.')
    },
    {
      v: { kind: 'pair', srcLabel: L('Kaynak: Memnuniyet anketi', 'Source: Satisfaction survey'),
        src: L('Memnun olanların oranı 2025 yılında %60, 2026 yılında %66\'dır.', 'The share of satisfied respondents was 60% in 2025 and 66% in 2026.'),
        outLabel: L('Yazman\'ın rapor taslağı', 'Yazman\'s draft report'),
        out: L('Memnuniyet bir yılda %6 artmıştır.', 'Satisfaction rose by 6% in one year.') },
      q: L('Taslaktaki ifade doğru mu?', 'Is the statement in the draft correct?'),
      opts: [L('Doğru', 'Correct'), L('Yanlış, artış 6 yüzde puandır ve oransal olarak %10\'dur', 'Wrong, the rise is 6 percentage points, a relative rise of 10%'), L('Yanlış, memnuniyet azalmıştır', 'Wrong, satisfaction fell')], ans: 1, sug: 0,
      say: L('66 eksi 60, 6 eder. Yani memnuniyet %6 artmıştır.', '66 minus 60 is 6, so satisfaction rose by 6%.'),
      exp: L('Oran %60\'tan %66\'ya çıkmıştır. Bu, 6 yüzde puanlık bir artıştır; oransal artış ise %10\'dur. Yazman, yüzde puanı yüzdeyle karıştırdı.', 'The share rose from 60% to 66%. That is a rise of 6 percentage points, a relative rise of 10%. Yazman confused percentage points with percent.')
    },
    {
      v: { kind: 'pair', srcLabel: L('Kaynak: 2026 yılında güncellenen yönerge', 'Source: Directive updated in 2026'),
        src: L('Başvurular yalnızca e-Başvuru sistemi üzerinden alınır.', 'Applications are accepted only through the e-Application system.'),
        outLabel: DRAFT,
        out: L('Başvurular e-Başvuru sistemi üzerinden ya da posta yoluyla yapılabilir.', 'Applications can be made through the e-Application system or by post.') },
      q: L('Taslaktaki bilgide hangi sorun vardır?', 'What is wrong with the information in the draft?'),
      opts: [L('Sorun yok', 'Nothing'), L('Sistemin adı yanlış yazılmış', 'The name of the system is wrong'), L('Eski yönergedeki posta seçeneği eklenmiş', 'It adds the postal option of the old directive')], ans: 2, sug: 2,
      say: L('Güncel yönergede başvurular yalnızca elektronik olarak alınmaktadır.', 'Under the current directive, applications are accepted only online.'),
      exp: L('Posta seçeneği eski yönergeye aittir. Bir dil modeli, eğitim verisindeki eski bir kuralı güncel bir kural gibi sunabilir. Yazman bu soruda haklıydı.', 'The postal option belongs to the old directive. A language model can present an old rule from its training data as if it were current. Yazman was right on this question.')
    },
    {
      v: { kind: 'pair', srcLabel: L('Kaynak: Birim verisi', 'Source: Unit data'),
        src: L('Rehberlik programı eylül ayında başladı. Aynı dönemde yeni ders programı da uygulamaya girdi ve devamsızlık %15 azaldı.', 'The mentoring programme started in September. In the same period a new timetable came into force and absenteeism fell by 15%.'),
        outLabel: L('Yazman\'ın rapor taslağı', 'Yazman\'s draft report'),
        out: L('Devamsızlıktaki %15\'lik düşüşün nedeni rehberlik programıdır.', 'The mentoring programme is the cause of the 15% fall in absenteeism.') },
      q: L('Bu cümle raporda bu hâliyle kalabilir mi?', 'Can this sentence stay in the report as it is?'),
      opts: [L('Hayır, eş zamanlı olması programın neden olduğunu kanıtlamaz', 'No, happening at the same time does not prove that the programme caused it'), L('Evet, veriler bunu göstermektedir', 'Yes, the data show it'), L('Evet, %15 yeterince büyük bir düşüştür', 'Yes, 15% is a large enough fall')], ans: 0, sug: 1,
      say: L('Devamsızlık, program başladıktan sonra düştüğüne göre düşüşün nedeni programdır.', 'Absenteeism fell after the programme began, so the programme caused the fall.'),
      exp: L('Düşüş, yeni ders programı gibi başka nedenlerden de kaynaklanabilir. İki şeyin aynı dönemde gerçekleşmesi, birinin ötekine neden olduğunu göstermez. Yazman, yöneticinin duymak isteyeceği bir sonucu kesinmiş gibi yazdı.', 'The fall may also come from other causes, such as the new timetable. Two things happening at the same time does not show that one caused the other. Yazman stated as certain a conclusion a manager would like to hear.')
    }
  ];

  /* Six months later: a deterministic simulation. Each event takes the first case whose
     measures were all chosen; d changes time saved (z, hours a month), incidents (o), staff
     trust (g) and compliance (u). */
  const GOV = {
    pick: 3,
    measures: [
      { id: 'arac', t: L('Onaylı araç listesi', 'Approved tool list'), d: L('Yalnızca kullanım koşulları kurumca onaylanan araçlar kullanılır.', 'Only tools whose terms the institution has approved are used.') },
      { id: 'veri', t: L('Kişisel veri kuralı', 'Personal data rule'), d: L('Kişisel veriler, araca verilmeden önce anonim hâle getirilir.', 'Personal data is anonymised before it reaches a tool.') },
      { id: 'onay', t: L('İnsan onayı', 'Human approval'), d: L('YZ çıktısını imzadan ya da karardan önce bir kişi kontrol eder.', 'A person checks AI output before anything is signed or decided.') },
      { id: 'egitim', t: L('Personel eğitimi', 'Staff training'), d: L('Personel, aracın güçlü ve zayıf yanlarını uygulamalı olarak öğrenir.', 'Staff learn the tool\'s strengths and weaknesses in practice.') },
      { id: 'pilot', t: L('Pilot süreç', 'Pilot process'), d: L('Araç önce tek bir süreçte, küçük bir ekiple denenir.', 'The tool is first tried in a single process with a small team.') },
      { id: 'olcum', t: L('Ölçme ve izleme', 'Measurement and monitoring'), d: L('Kazanılan zaman, hatalar ve kullanım düzenli olarak ölçülür.', 'Time, errors and use are measured regularly.') },
      { id: 'seffaf', t: L('Şeffaflık notu', 'Transparency note'), d: L('YZ\'nin hangi aşamada kullanıldığı belgede ve kararda belirtilir.', 'Documents and decisions state where AI was used.') },
      { id: 'kanal', t: L('Geri bildirim kanalı', 'Feedback channel'), d: L('Personel ve öğrenciler itiraz ve kaygılarını iletebilir.', 'Staff and students can raise objections and concerns.') }
    ],
    start: { z: 0, o: 0, g: 50, u: 50 },
    scale: { z: 80, o: 30 },
    events: [
      { h: L('Araçlar', 'Tools'), cases: [
        { all: ['arac'], tone: 'good', d: { u: 15 }, t: L('Onaylı araç duyuruldu; personel kişisel hesapları kullanmayı bıraktı.', 'An approved tool was announced; personal accounts were dropped.') },
        { all: ['olcum'], tone: 'mixed', d: {}, t: L('Kişisel hesaplarla yapılan kullanım, izleme sırasında fark edildi.', 'Monitoring spotted use through personal accounts.') },
        { all: [], tone: 'bad', d: { u: -10 }, t: L('Herkes kendi hesabıyla farklı bir araç kullandı.', 'Everyone used a different tool with a personal account.') }] },
      { h: L('Resmî yazı', 'Official letter'), cases: [
        { all: ['onay'], tone: 'good', d: { g: 5 }, t: L('Var olmayan yönerge maddesi imzadan önce yakalandı.', 'A non-existent article was caught before signing.') },
        { all: ['seffaf'], tone: 'mixed', d: { o: 1, g: -5 }, t: L('Hatalı yazı gönderildi, ancak kayıtlar sayesinde hemen düzeltildi.', 'A flawed letter went out; the record allowed a quick correction.') },
        { all: [], tone: 'bad', d: { o: 1, g: -10, u: -5 }, t: L('Var olmayan bir maddeye dayanan yazı bölümlere gönderildi.', 'A letter citing a non-existent article reached the departments.') }] },
      { h: L('Öğrenci listesi', 'Student list'), cases: [
        { all: ['veri'], tone: 'good', d: { u: 10 }, t: L('Liste, araca verilmeden önce anonim hâle getirildi.', 'The list was anonymised before it reached the tool.') },
        { all: ['arac'], tone: 'mixed', d: { u: -5 }, t: L('Liste onaylı araca yüklendi, ancak anonim hâle getirilmedi.', 'The list went into the approved tool without being anonymised.') },
        { all: [], tone: 'bad', d: { o: 1, u: -20 }, t: L('Kişisel veri içeren liste, genel bir sohbet aracına yüklendi.', 'A list with personal data was uploaded to a public chatbot.') }] },
      { h: L('Kazanç', 'Gains'), cases: [
        { all: ['pilot', 'olcum'], tone: 'good', d: { z: 60, g: 5 }, t: L('Pilot süreçte ayda 60 saatlik kazanç ölçüldü.', 'The pilot measured a gain of 60 hours a month.') },
        { all: ['pilot', 'egitim'], tone: 'good', d: { z: 50, g: 5 }, t: L('Eğitimli ekip, pilot süreçte ayda 50 saat kazandı.', 'A trained team gained 50 hours a month in the pilot.') },
        { all: ['pilot'], tone: 'mixed', d: { z: 40 }, t: L('Pilot süreçte zaman kazanıldı, ancak ölçülmedi.', 'The pilot saved time, but nobody measured it.') },
        { all: ['egitim'], tone: 'mixed', d: { z: 25 }, t: L('Eğitimli personel zaman kazandı; kazanç dağınık kaldı.', 'Trained staff saved time; the gain stayed scattered.') },
        { all: [], tone: 'bad', d: { z: 10 }, t: L('Kullanım dağınık kaldı; kazanç görülmedi.', 'Use stayed scattered; no gain was visible.') }] },
      { h: L('Aday itirazı', 'An applicant objects'), cases: [
        { all: ['onay', 'seffaf'], tone: 'good', d: { g: 5, u: 10 }, t: L('Gerekçeyi bir kişi yazmıştı; itiraz hızla yanıtlandı.', 'The reasons were written by a person; the objection was answered quickly.') },
        { all: ['kanal'], tone: 'mixed', d: { u: 5 }, t: L('İtiraz geri bildirim kanalından geldi; süreç gecikti, ancak hata düzeltildi.', 'The objection came through the channel; the process was delayed but fixed.') },
        { all: ['onay'], tone: 'mixed', d: { u: -5 }, t: L('Kararı bir kişi vermişti, ancak YZ kullanımı açıklanmamıştı.', 'A person had decided, but the use of AI had not been disclosed.') },
        { all: [], tone: 'bad', d: { o: 1, g: -10, u: -15 }, t: L('Eleme gerekçesi açıklanamadı; işlem iptal edildi.', 'The screening could not be explained; the decision was annulled.') }] },
      { h: L('Personel', 'Staff'), cases: [
        { all: ['egitim', 'kanal'], tone: 'good', d: { g: 20, z: 20 }, t: L('Kaygılar konuşuldu; kullanım ve güven arttı.', 'Concerns were discussed; use and trust grew.') },
        { all: ['egitim'], tone: 'good', d: { g: 15, z: 15 }, t: L('Eğitim alan personel, aracı bir destek olarak gördü.', 'Trained staff saw the tool as support.') },
        { all: ['kanal'], tone: 'mixed', d: { g: 5 }, t: L('Kaygılar toplandı, ancak beceri açığı sürdü.', 'Concerns were collected, but the skills gap remained.') },
        { all: [], tone: 'bad', d: { g: -15, z: -10 }, t: L('"İşimizi alacak mı?" kaygısı yayıldı; kullanım azaldı.', '"Will it take our jobs?" spread; use fell.') }] }
    ]
  };

  const SRC_EVIDENCE = L(
    'Kaynaklar: Noy ve Zhang (2023), Science 381(6654); Brynjolfsson, Li ve Raymond (2025), The Quarterly Journal of Economics 140(2); Dell\'Acqua vd. (2026), Organization Science 37(2).',
    'Sources: Noy and Zhang (2023), Science 381(6654); Brynjolfsson, Li and Raymond (2025), The Quarterly Journal of Economics 140(2); Dell\'Acqua et al. (2026), Organization Science 37(2).'
  );

  const LECTURES = {
    l_how: {
      title: L('Üretken YZ nasıl yazar?', 'How does generative AI write?'),
      steps: [
        { id: 'ctx', name: L('İstem ve bağlam', 'Prompt and context'), h: L('İstem ve bağlam', 'Prompt and context'),
          p: L('İstem (prompt), modele verilen görev ve bilgilerden oluşur. Model her adımda istemi ve o ana kadar yazdığı metni birlikte okur. Bu bütüne bağlam denir.',
            'The prompt is the task and the information given to the model. At every step, the model reads the prompt together with the text it has written so far. This whole is called the context.'),
          note: L('Bağlamda bulunmayan bir bilgi metne ancak tahminle girer. Toplantının günü, saati ve yeri istemde yoksa model bunları uydurarak tamamlar.',
            'Information that is not in the context can enter the text only as a guess. If the prompt does not give the day, time and place of the meeting, the model makes them up.') },
        { id: 'tok', name: L('Token', 'Tokens'), h: L('Token', 'Tokens'),
          p: L('Model metni harf harf ya da sözcük sözcük değil, token token işler. Bir token bir sözcük, sözcüğün bir parçası, bir sayı ya da bir noktalama işareti olabilir. Her token, modelin sözlüğünde bir numaraya karşılık gelir.',
            'The model processes text token by token, not letter by letter or word by word. A token can be a word, part of a word, a number or a punctuation mark. Each token corresponds to a number in the model\'s vocabulary.'),
          note: L('Bir modelin okuyup yazabileceği metnin uzunluğu da token sayısıyla sınırlıdır. Türkçe gibi eklemeli dillerde bir sözcük çoğu zaman birden fazla token\'a bölünür.',
            'The length of text a model can read and write is also limited in tokens. In agglutinative languages such as Turkish, a single word is often split into several tokens.') },
        { id: 'prob', name: L('Olasılık', 'Probability'), h: L('Sıradaki token\'ın olasılığı', 'Probability of the next token'),
          p: L('Model, bağlama bakarak sözlüğündeki her token için sıradaki token olma olasılığını hesaplar. Bu olasılıklar eğitim verisindeki örüntülerden gelir ve metnin doğru olup olmadığını göstermez.',
            'Looking at the context, the model estimates for every token in its vocabulary the probability that it comes next. These probabilities come from patterns in the training data and do not show whether the text is true.'),
          note: L('Bu nedenle model, bilmediği bir konuda da akıcı ve kendinden emin bir metin yazabilir.',
            'This is why a model can write fluent and confident text about something it does not know.') },
        { id: 'temp', name: L('Sıcaklık', 'Temperature'), h: L('Sıcaklık (temperature)', 'Temperature'),
          p: L('Sıcaklık, olasılıkların ne kadar keskin ya da yaygın olacağını belirler. Düşük sıcaklıkta en olası aday öne çıkar ve model çoğunlukla onu seçer. Sıcaklık yükseldikçe olasılık, daha az olası adaylara da yayılır.',
            'Temperature sets how sharp or how spread out the probabilities are. At a low temperature the most likely candidate stands out and the model usually picks it. As the temperature rises, probability spreads to less likely candidates.'),
          note: L('Resmî yazılarda düşük sıcaklık daha tutarlı metinler verir; ancak düşük sıcaklık da doğruluğu güvence altına almaz.',
            'For official letters a low temperature gives more consistent text, but a low temperature does not guarantee accuracy either.') },
        { id: 'seed', name: L('Seed değeri', 'Seed value'), h: L('Örnekleme ve seed değeri', 'Sampling and the seed value'),
          p: L('Model sıradaki token\'ı olasılıklara göre yapılan bir çekilişle seçer. Bu işleme örnekleme denir. Seed değeri, çekilişte kullanılan rastgele sayıların başlangıç değeridir: Aynı istem, aynı sıcaklık ve aynı seed değeri her zaman aynı metni verir.',
            'The model picks the next token through a draw weighted by the probabilities. This is called sampling. The seed value is the starting value of the random numbers used in the draw: The same prompt, temperature and seed value always give the same text.'),
          note: L('Birçok YZ hizmeti seed değerini kullanıcıya göstermez. Bu nedenle aynı istem her seferinde farklı bir yanıt verebilir.',
            'Many AI services do not show the seed value to the user, so the same prompt can give a different answer each time.') },
        { id: 'loop', name: L('Döngü', 'The loop'), h: L('Döngü: Token token yazım', 'The loop: writing token by token'),
          p: L('Seçilen token metne eklenir, bağlam bir token uzar ve aynı adımlar yeniden başlar. Metin, bitiş token\'ı seçilene ya da uzunluk sınırına ulaşılana kadar bu döngüyle yazılır.',
            'The chosen token is added to the text, the context grows by one token and the same steps start again. The text is written through this loop until an end token is chosen or the length limit is reached.'),
          note: L('Model bu döngüde yazdıklarını bir kaynakla karşılaştırmaz. Bu örnekte gün, saat ve salon istemde yer almadığı için akıcı bir biçimde uydurulmaktadır.',
            'In this loop the model does not check what it writes against a source. In this example the day, time and hall are not in the prompt, so they are made up fluently.') }
      ],
      sofar: L('Birim toplantımız', 'Our unit meeting'),
      context: L('Birim toplantımız Pazartesi günü saat 10.00\'da {{room}} Salonunda yapılacaktır.', 'Our unit meeting will be held on Monday at 10.00 in the {{room}} Hall.'),
      tokens: L(
        [['Bir', 'im'], ['toplantı', 'mız'], ['Pazartesi'], ['gün', 'ü'], ['saat'], ['10', '.', '00', '\'da'], ['Senato'], ['Salon', 'unda'], ['yapıl', 'acak', 'tır', '.']],
        [['Our'], ['unit'], ['meeting'], ['will'], ['be'], ['held'], ['on'], ['Monday'], ['at'], ['10', '.', '00'], ['in'], ['the'], ['Sen', 'ate'], ['Hall', '.']]
      ),
      widget: { kind: 'demo', sc: 'd0' }
    },
    l_functions: {
      title: L('Yönetim işlevlerinde üretken YZ', 'Generative AI across management functions'),
      body: [L('Üretken YZ, yönetimde en çok metin, özet ve taslak üreten işlerde katkı sağlamaktadır. Karar, onay ve sorumluluk ise yöneticide kalır.', 'Generative AI contributes most where management produces text, summaries and drafts. Decisions, approval and responsibility stay with the manager.')],
      tiles: [
        { h: L('Planlama', 'Planning'), p: L('Senaryo taslakları, stratejik plan için fikir ve risk listeleri, mevzuat değişikliklerinin özetleri.', 'Scenario drafts, idea and risk lists for strategic plans, summaries of regulatory changes.') },
        { h: L('Koordinasyon ve iletişim', 'Coordination and communication'), p: L('Toplantı tutanakları, duyuru ve yazı taslakları, farklı kitlelere uygun dil ve çeviri.', 'Meeting minutes, drafts of notices and letters, wording and translation for different audiences.') },
        { h: L('Raporlama ve izleme', 'Reporting and monitoring'), p: L('Faaliyet raporu taslakları, tabloların anlatıya dönüştürülmesi, geri bildirimlerin temalara ayrılması.', 'Activity report drafts, tables turned into narrative, feedback grouped into themes.') },
        { h: L('İnsan kaynakları', 'Human resources'), p: L('İlan metinleri, oryantasyon belgeleri ve eğitim içerikleri. Kişiler hakkında sonuç doğuran işlerde YZ yalnızca destek olarak kullanılır.', 'Job notices, onboarding documents and training content. Only support where decisions affect people.') },
        { h: L('Bütçe ve satın alma', 'Budget and procurement'), p: L('Şartname taslakları, harcama tablolarının özetlenmesi, alternatif senaryoların karşılaştırılması.', 'Draft specifications, summaries of spending tables, comparison of alternative scenarios.') },
        { h: L('Hizmet sunumu', 'Service delivery'), p: L('Öğrenci ve personel sorularına ilk yanıt, sık sorulan sorular, erişilebilir metinler.', 'First replies to student and staff questions, FAQs, accessible texts.') }
      ]
    },
    l_evidence: {
      title: L('Kanıtlar: Hız ve kalite', 'Evidence: speed and quality'),
      figures: [
        { v: L('%40 ve %18', '40% and 18%'), p: L('Yazma görevlerinde süre %40 kısaldı, metin kalitesi %18 arttı.', 'In writing tasks, time fell by 40% and quality rose by 18%.'),
          s: L('Noy ve Zhang (2023): 453 profesyonel çalışanla yapılan çevrim içi deney', 'Noy and Zhang (2023): online experiment with 453 professionals') },
        { v: L('%14 ve %34', '14% and 34%'), p: L('Müşteri destek hizmetinde saat başına çözülen talep sayısı ortalama %14, yeni başlayan çalışanlarda %34 arttı.', 'In customer support, issues resolved per hour rose by 14% on average and by 34% for novices.'),
          s: L('Brynjolfsson, Li ve Raymond (2025): 5.172 müşteri destek çalışanıyla yapılan alan çalışması', 'Brynjolfsson, Li and Raymond (2025): 5,172 support agents') },
        { v: L('%12,2 ve %25,1', '12.2% and 25.1%'), p: L('Danışmanlar, YZ\'nin güçlü olduğu görevlerde %12,2 daha fazla görev tamamladı ve %25,1 daha hızlı çalıştı.', 'On tasks within the AI frontier, consultants completed 12.2% more tasks and worked 25.1% faster.'),
          s: L('Dell\'Acqua vd. (2026): Boston Consulting Group danışmanlarıyla yapılan saha deneyi', 'Dell\'Acqua et al. (2026): field experiment with Boston Consulting Group consultants') }
      ],
      body: [L('Kazanç her işte ve herkeste aynı değildir: Yeni başlayanlar daha çok yararlanır, aracın zayıf olduğu görevlerde ise performans düşebilir.', 'The gain is not the same for every task or person: Novices gain more, and performance can fall on tasks where the tool is weak.')],
      source: SRC_EVIDENCE
    },
    l_potential: {
      title: L('Avantajlar ve bedeller', 'Advantages and costs'),
      cols: [
        { h: L('Avantajlar', 'Advantages'), tone: 'good', items: [
          { h: L('Zaman', 'Time'), p: L('Rutin metin işleri hızlanır; yöneticinin zamanı karar ve iletişime kalır.', 'Routine writing speeds up, leaving managers more time for decisions and communication.') },
          { h: L('Beceri dengesi', 'Skill levelling'), p: L('Deneyimi az personel daha hızlı öğrenir.', 'Less experienced staff learn faster.') },
          { h: L('Kurumsal bellek', 'Institutional memory'), p: L('Dağınık bilgi ve belgeler özetlenir, erişilebilir olur.', 'Scattered knowledge and documents are summarised and made accessible.') },
          { h: L('Erişilebilirlik', 'Accessibility'), p: L('Sade dilde yazılmış, çevrilmiş ve farklı kitlelere uygun metinler kolayca hazırlanır.', 'Plain language, translation and texts for different audiences.') }] },
        { h: L('Bedeller', 'Costs'), tone: 'bad', items: [
          { h: L('Doğrulama yükü', 'Checking load'), p: L('Her çıktı kontrol gerektirir; kontrol süresi kazancı azaltır.', 'Every output needs checking, and checking time eats into the gain.') },
          { h: L('Veri riski', 'Data risk'), p: L('Araca girilen bilgi, kurumun denetimi dışına çıkabilir.', 'Information entered into a tool can leave the institution\'s control.') },
          { h: L('Bağımlılık', 'Dependence'), p: L('Beceriler zayıflayabilir ve kurum tek bir araca ya da firmaya bağımlı kalabilir.', 'Loss of skills and reliance on a single tool or vendor.') },
          { h: L('Güven', 'Trust'), p: L('Tek bir hatalı metin, kurumun itibarını ve kararlarının meşruiyetini zedeleyebilir.', 'One flawed text can damage the institution\'s reputation and the legitimacy of its decisions.') }] }
      ],
      formula: L('Net kazanç = kazanılan süre − kontrol süresi − hata maliyeti', 'Net gain = time saved − checking time − cost of errors')
    },
    l_frontier: {
      title: L('Girintili çıkıntılı sınır ve otomasyon yanlılığı', 'The jagged frontier and automation bias'),
      body: [
        L('Üretken YZ\'nin başarılı olduğu görevlerle zorlandığı görevler arasındaki sınır düz değildir: Zorluğu birbirine yakın görünen iki görevden birinde yardım eder, diğerinde yanıltır.', 'The line between tasks generative AI handles well and tasks where it struggles is not straight: Of two tasks that look equally hard, it helps with one and misleads on the other.'),
        L('Dell\'Acqua ve arkadaşlarının deneyinde, sınırın dışında kalan karmaşık bir yönetim görevinde YZ kullanan danışmanların doğru çözüme ulaşma oranı, YZ kullanmayanlara göre yaklaşık 19 yüzde puan daha düşük kaldı.', 'In the experiment by Dell\'Acqua and colleagues, on a complex managerial task outside the frontier, consultants using AI reached the correct solution about 19 percentage points less often.'),
        L('Otomasyon yanlılığı uzmanlarda da görülür; yalnızca eğitim ya da talimatla önlenemez ve ekip kararlarını da etkileyebilir. Bu nedenle çözüm, kontrol adımlarını sürecin içine yerleştirmektir.', 'Automation bias also affects experts; training or instructions alone cannot prevent it, and it can affect team decisions too. The remedy is to build checks into the process itself.')
      ],
      source: L('Kaynaklar: Dell\'Acqua vd. (2026), Organization Science 37(2); Parasuraman ve Manzey (2010), Human Factors 52(3).', 'Sources: Dell\'Acqua et al. (2026), Organization Science 37(2); Parasuraman and Manzey (2010), Human Factors 52(3).'),
      widget: { kind: 'sug' }
    },
    l_risks: {
      title: L('Dezavantajlar ve riskler', 'Disadvantages and risks'),
      tiles: [
        { h: L('Halüsinasyon', 'Hallucination'), p: L('Kaynağı olmayan bilgi, akıcı ve inandırıcı bir dille üretilebilir.', 'Unsupported information can be produced in fluent, convincing language.') },
        { h: L('Otomasyon yanlılığı', 'Automation bias'), p: L('Düzgün görünen bir öneri, denetleyen kişinin dikkatini gevşetebilir.', 'A tidy-looking suggestion can relax the reviewer\'s attention.') },
        { h: L('Kişisel veri', 'Personal data'), p: L('Araca girilen veri, kurumun denetimi dışına çıkabilir ve çıktılara yansıyabilir.', 'Data entered into a tool can leave the institution\'s control and surface in outputs.') },
        { h: L('Önyargı', 'Bias'), p: L('Verideki örüntüler, kişiler aleyhine sonuçlara dönüşebilir.', 'Patterns in data can turn into outcomes that work against people.') },
        { h: L('İstem enjeksiyonu', 'Prompt injection'), p: L('YZ aracına verilen bir belgeye gizlenmiş talimat, çıktıyı yönlendirebilir.', 'An instruction hidden in a processed document can steer the output.') },
        { h: L('Gölge YZ', 'Shadow AI'), p: L('Kurumun bilgisi dışında, kişisel hesaplarla yapılan kullanımı ifade eder.', 'Use through personal accounts, outside the institution\'s knowledge.') },
        { h: L('Beceri kaybı', 'Deskilling'), p: L('Yazma, özetleme ve muhakeme becerileri kullanılmadıkça zayıflayabilir.', 'Writing, summarising and judgement can weaken when they are not used.') },
        { h: L('Tek tipleşme ve bağımlılık', 'Uniformity and lock-in'), p: L('Aynı aracı kullanan birimlerin önerileri birbirine benzeyebilir; kurum tek bir firmaya bağımlı hâle gelebilir.', 'Units consulting the same tool may converge on similar ideas, and dependence on a single vendor can grow.') }
      ]
    },
    l_kvkk: {
      title: L('Kişisel Verileri Koruma Kurumunun önerileri', 'What the Turkish data protection authority recommends'),
      body: [
        L('Kurum, iş yerlerinde üretken YZ kullanımını tümüyle yasaklamak yerine yönlendirme, denge ve farkındalığı önerir; yasaklar personeli denetimsiz kullanıma itebilir. Kurumun bilgisi dışında kalan kullanım "gölge yapay zekâ" olarak adlandırılır.', 'The authority recommends guidance, balance and awareness rather than an outright ban on generative AI at work, since bans can push staff towards uncontrolled use. Use outside the institution\'s knowledge is called "shadow AI".'),
        L('Her kurumun YZ politikası, izin verilen araçları, kullanım amaçlarını, paylaşılabilecek bilgi türlerini ve çıktıların nasıl kullanılacağını tanımlamalıdır.', 'An institutional policy should define the permitted tools, purposes, the types of information that may be shared and how outputs may be used.'),
        L('Kişisel veriler mümkün olduğunca anonim hâle getirilmeli; sağlık, mali ve hukuki süreç bilgileri için ek özen gösterilmelidir. Çıktılar karar dayanağı olarak değil, insan denetiminde destek olarak kullanılmalıdır.', 'Personal data should be anonymised where possible, with extra care for health, financial and legal-process information. Outputs should serve as support under human oversight, not as the basis for decisions.')
      ],
      source: SOURCES_KVKK
    },
    l_law: {
      title: L('Hukuki çerçeve', 'The legal frame'),
      tiles: [
        { h: L('Anayasa', 'Constitution'), p: L('İdare, eylem ve işlemlerinden doğan zararı ödemekle yükümlüdür (m. 125). Kamu görevlisinin kusurundan doğan tazminat davası idareye açılır; idare görevliye rücu edebilir (m. 129).', 'The administration is liable for damage arising from its acts and actions (Art. 125). Compensation claims for faults of public officials are brought against the administration, which may recover the amount from the official (Art. 129).') },
        { h: L('6698 sayılı Kanun', 'Law No. 6698'), p: L('Veri sorumlusu, veri güvenliğini sağlamakla yükümlüdür (m. 12). Sağlık verisi özel nitelikli kişisel veridir (m. 6). Kişi, münhasıran otomatik analizle aleyhine çıkan sonuca itiraz edebilir (m. 11).', 'The data controller must ensure data security (Art. 12). Health data is special category personal data (Art. 6). People may object to an adverse result produced exclusively by automated analysis (Art. 11).') },
        { h: L('KVKK rehberleri', 'KVKK guidance'), p: L('Kurum, yasak yerine yönlendirme, denge ve farkındalığı önerir. Her kurumun YZ politikası araçları, amaçları ve paylaşılabilecek bilgileri tanımlamalıdır.', 'The authority recommends guidance, balance and awareness rather than bans. An institutional policy should define tools, purposes and the information that may be shared.') },
        { h: L('AB Yapay Zekâ Yasası', 'EU AI Act'), p: L('Eğitime kabul, öğrenme çıktılarının değerlendirilmesi, işe alım ve performans değerlendirmesi yüksek riskli kullanımlar arasındadır (Ek III). İş yerinde ve eğitim kurumlarında duygu tanıma, tıbbi ve güvenlik amaçlı istisnalar dışında yasaktır. Yasa Türkiye\'de doğrudan bağlayıcı değildir.', 'Admission to education, assessment of learning outcomes, recruitment and performance evaluation are among the high-risk uses (Annex III). Emotion recognition in workplaces and educational institutions is prohibited, except for medical or safety reasons. The Act is not directly binding in Türkiye.') }
      ],
      source: L('Kaynaklar: Türkiye Cumhuriyeti Anayasası, m. 125 ve 129; 6698 sayılı Kişisel Verilerin Korunması Kanunu; Kişisel Verileri Koruma Kurumu (2025, 2026); (AB) 2024/1689 sayılı Yapay Zekâ Tüzüğü.', 'Sources: Constitution of the Republic of Türkiye, Arts. 125 and 129; Law No. 6698 on the Protection of Personal Data; Turkish Personal Data Protection Authority (2025, 2026); Regulation (EU) 2024/1689 (Artificial Intelligence Act).')
    },
    l_govern: {
      title: L('Yönetişim bir pakettir', 'Governance is a package'),
      body: [
        L('Üç önlemle hiçbir birim altı ayı sorunsuz geçiremedi: Riski azaltan önlemler tek başına kazanç getirmez; kazancı artıran önlemler de riskleri tek başına yönetemez.', 'With three measures, no unit got through the six months without problems: Risk measures alone bring no gains, and gain measures alone cannot manage the risks.'),
        L('Yöneticinin görevi aracı seçmekle bitmez; asıl görev, aracın güvenle kullanılabileceği koşulları oluşturmaktır. Kural, beceri, kontrol ve ölçme birlikte ele alınmalıdır.', 'The manager\'s job does not end with choosing a tool; it is to set the conditions for its safe use. Rules, skills, checks and measurement belong together.')
      ],
      widget: { kind: 'govmatrix' }
    },
    l_check: {
      title: L('Yöneticinin kontrol listesi', 'The manager\'s checklist'),
      rules: true
    }
  };

  /* The two-hour flow. min: suggested minutes. */
  const STAGES = [
    { id: 'cover', type: 'cover', sec: 'giris', min: 2 },
    { id: 'join', type: 'join', sec: 'giris', min: 3 },
    { id: 'map1', type: 'map', sec: 'giris', min: 7 },
    { id: 'l_how', type: 'how', sec: 'kullanim', min: 4 },
    { id: 'seeds', type: 'seeds', sec: 'kullanim', min: 3 },
    { id: 'l_functions', type: 'lecture', sec: 'kullanim', min: 6 },
    { id: 'l_evidence', type: 'lecture', sec: 'kullanim', min: 5 },
    { id: 'demo', type: 'demo', sec: 'kullanim', min: 6, sc: 's1' },
    { id: 'l_potential', type: 'lecture', sec: 'kullanim', min: 4 },
    { id: 'sug', type: 'sug', sec: 'sinirlar', min: 8 },
    { id: 'l_frontier', type: 'lecture', sec: 'sinirlar', min: 4 },
    { id: 'l_risks', type: 'lecture', sec: 'sinirlar', min: 6 },
    { id: 'l_kvkk', type: 'lecture', sec: 'sinirlar', min: 4 },
    { id: 'break', type: 'break', sec: 'sinirlar', min: 10 },
    { id: 'blame', type: 'alloc', sec: 'sorumluluk', min: 9 },
    { id: 'l_law', type: 'lecture', sec: 'sorumluluk', min: 5 },
    { id: 'gov', type: 'gov', sec: 'sorumluluk', min: 11 },
    { id: 'l_govern', type: 'lecture', sec: 'sorumluluk', min: 5 },
    { id: 'map2', type: 'map', sec: 'kapanis', min: 7, ref: 'map1' },
    { id: 'l_check', type: 'lecture', sec: 'kapanis', min: 4 },
    { id: 'results', type: 'results', sec: 'kapanis', min: 5 },
    { id: 'end', type: 'end', sec: 'kapanis', min: 2 }
  ];

  /* Answer windows in seconds. The presenter can add 15 seconds with the + key. */
  const TIMERS = { map: 150, 'sug:q': 30, alloc: 90, gov: 180 };

  root.KARAR_CONTENT = {
    L: L, APP: APP, GROUPS: GROUPS, ROLES: ROLES, TEAMS: TEAMS, CAST: CAST, SECTIONS: SECTIONS, UI: UI, CARDS: CARDS, MASK: MASK,
    CRISES: CRISES, ACTORS: ACTORS, ALLOC_REVEAL: ALLOC_REVEAL, PROFILES: PROFILES, BADGES: BADGES, RULES: RULES,
    PSEUDO: PSEUDO, LECTURES: LECTURES, STAGES: STAGES, SOURCES_KVKK: SOURCES_KVKK, MAP: MAP, SUG: SUG, GOV: GOV, TIMERS: TIMERS
  };
})(typeof window !== 'undefined' ? window : globalThis);
