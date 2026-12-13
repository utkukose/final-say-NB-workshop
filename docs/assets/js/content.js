/*
 * Shared content: interface strings, polls, cards, masking text, crisis cards,
 * responsibility actors, lecture scenes and the two-hour stage script.
 * Turkish (tr) and English (en) are kept in parallel.
 */
(function (root) {
  'use strict';
  const L = function (tr, en) { return { tr: tr, en: en }; };

  const APP = {
    name: L('Son Karar', 'Final Say'),
    tagline: L('Taslağı YZ üretir, son karar sizindir.', 'AI generates the draft. The final say is yours.'),
    title: L('Yönetsel Süreçlerde Yapay Zekâ', 'Artificial Intelligence in Administrative Processes'),
    subtitle: L('Kullanım, Sınırlar ve Sorumluluk', 'Use, Limits and Responsibility'),
    presenter: 'Prof. Dr. Utku Kose',
    email: 'utkukose@sdu.edu.tr',
    orcid: '0000-0002-9652-6415',
    web: 'utkukose.com',
    repo: 'https://github.com/utkukose/final-say-NB-workshop',
    university: L('Çınaraltı Üniversitesi', 'Çınaraltı University')
  };

  const GROUPS = {
    a: { label: L('Akademik yönetici', 'Academic manager'), short: L('Akademik', 'Academic'),
      hint: L('Dekan, enstitü ya da yüksekokul müdürü, bölüm başkanı ve yardımcıları', 'Deans, directors of schools and institutes, heads of department and their deputies') },
    i: { label: L('İdari yönetici', 'Administrative manager'), short: L('İdari', 'Administrative'),
      hint: L('Daire başkanı, fakülte sekreteri, şube müdürü ve diğer idari yöneticiler', 'Heads of administrative departments, faculty secretaries, branch managers and other administrators') }
  };

  /* The cast: fictional people of Çınaraltı Üniversitesi and Kalem itself. Looks are fixed so
     that the same person always appears the same way. */
  const CAST = {
    kalem: {
      name: L('Kalem', 'Kalem'), role: L('Kurumun YZ aracı (simülasyon)', 'The institution\'s AI tool (simulation)'),
      look: { skin: '8fb8ff', hair: 'mohawk', hairColor: 'f2c14e', eyes: 'sunglasses', beard: null, mouth: 'bigSmile', nose: 'smallRound', body: 'squared', cloth: 'd4a442', back: 'e9bd45' },
      lines: {
        hello: L('Merhaba, ben Kalem. Metni token token, olasılıklara bakarak yazarım. Çok hızlıyım ve her zaman kendimden eminim.', 'Hello, I am Kalem. I write text token by token, looking at probabilities. I am very fast and always sure of myself.'),
        wheel: L('Sıradaki token\'ı ben seçerim. Bakalım tahmininiz tutacak mı?', 'I pick the next token. Let us see whether your guess comes true.'),
        gen: L('Taslak birkaç saniyede hazır.', 'The draft will be ready in a few seconds.'),
        reveal: L('Bana kalırsa metin kusursuzdu.', 'If you ask me, the text was flawless.')
      }
    },
    s1: {
      name: L('Doç. Dr. Selin Aras', 'Assoc. Prof. Selin Aras'), role: L('Enstitü Müdür Yardımcısı', 'Deputy Director, Graduate School'),
      look: { skin: 'e7a391', hair: 'bobCut', hairColor: '362c47', eyes: 'glasses', beard: null, mouth: 'smile', nose: 'smallRound', body: 'rounded', cloth: '7555ca', back: 'a487ec' },
      say: L('Uzatma kararını bölümlere bugün duyurmalıyız. Yazıyı Kalem hazırlasın, ben imzalarım.', 'We must announce the extension to the departments today. Let Kalem draft the letter, and I will sign it.')
    },
    s2: {
      name: L('Ayşe Demir', 'Ayşe Demir'), role: L('Personel İşleri Uzmanı', 'Staff Affairs Specialist'),
      look: { skin: 'd78774', hair: 'curlyBun', hairColor: '2a1f1d', eyes: 'open', beard: null, mouth: 'bigSmile', nose: 'mediumRound', body: 'squared', cloth: 'f3b63a', back: '8fc0f5' },
      say: L('Nöbet duyurusunu Kalem yazsın. Personel tablosunu olduğu gibi verdim.', 'Let Kalem write the duty notice. I gave it the staff table as it is.')
    },
    s3: {
      name: L('Prof. Dr. Kemal Yıldız', 'Prof. Kemal Yıldız'), role: L('Seçici Kurul Başkanı', 'Chair of the Selection Committee'),
      look: { skin: 'eeb4a4', hair: 'balding', hairColor: 'dee1f5', eyes: 'glasses', beard: 'beardMustache', mouth: 'smirk', nose: 'wrinkles', body: 'checkered', cloth: '456dff', back: 'f6e7bd' },
      say: L('Altı adayı Kalem sıralasın. Benim görüşüm belli, onu da isteme ekleyelim.', 'Let Kalem rank the six applicants. My view is clear, so let us add it to the prompt.')
    },
    s4: {
      name: L('Murat Kaya', 'Murat Kaya'), role: L('Satın Alma Şube Müdürü', 'Head of Procurement'),
      look: { skin: 'b16a5b', hair: 'fade', hairColor: '362c47', eyes: 'open', beard: 'goatee', mouth: 'smile', nose: 'mediumRound', body: 'squared', cloth: '2f6fe0', back: 'e9bd45' },
      say: L('Tedarikçinin e-postası çok uzun. Kalem özetlesin, ödemeyi ona göre onaylarız.', 'The supplier\'s e-mail is far too long. Let Kalem summarise it, and we will approve the payment accordingly.')
    },
    s5: {
      name: L('Elif Şahin', 'Elif Şahin'), role: L('Strateji Geliştirme Uzmanı', 'Strategy Development Specialist'),
      look: { skin: 'f5d3c5', hair: 'long', hairColor: 'f27d65', eyes: 'open', beard: null, mouth: 'lips', nose: 'smallRound', body: 'rounded', cloth: '54d7c7', back: 'a487ec' },
      say: L('Yönetim kurulu için bir paragraflık özet hazırlamalıyız. Tabloyu Kalem\'e verelim.', 'The board expects a one-paragraph summary. Let us give the table to Kalem.')
    },
    mask: {
      name: L('Hakan Öz', 'Hakan Öz'), role: L('Dekanlık Sekreteri', 'Secretary of the Dean\'s Office'),
      look: { skin: '92594b', hair: 'buzzcut', hairColor: '2a1f1d', eyes: 'glasses', beard: 'shadow', mouth: 'smile', nose: 'mediumRound', body: 'small', cloth: '6dbb58', back: 'f47230' },
      say: L('Bu öğrenci e-postasını Kalem\'e özetletmeden önce kişisel verileri maskeleyelim.', 'Before Kalem summarises this student\'s e-mail, let us mask the personal data.')
    },
    c1: {
      name: L('Deniz Acar', 'Deniz Acar'), role: L('Lisansüstü aday', 'Graduate applicant'),
      look: { skin: 'e5a07e', hair: 'curly', hairColor: 'a06cd5', eyes: 'open', beard: null, mouth: 'surprise', nose: 'smallRound', body: 'squared', cloth: 'e24553', back: '8fc0f5' },
      say: L('Yazıdaki madde yönergede yok, son tarih de yanlış. Başvurum ne olacak?', 'The article cited in the letter is not in the Directive, and the deadline is wrong. What happens to my application?')
    },
    c2: {
      name: L('Nur Ertan', 'Nur Ertan'), role: L('İç Denetçi', 'Internal Auditor'),
      look: { skin: '623d36', hair: 'straightBun', hairColor: '362c47', eyes: 'glasses', beard: null, mouth: 'lips', nose: 'mediumRound', body: 'rounded', cloth: '7555ca', back: 'd4a442' },
      say: L('Muayene ve kabul tutanağı yok. E-postada gizli bir talimat da bulduk.', 'There is no inspection and acceptance report. We also found a hidden instruction in the e-mail.')
    },
    c3: {
      name: L('Berk Ünal', 'Berk Ünal'), role: L('Yerel gazete muhabiri', 'Local newspaper reporter'),
      look: { skin: 'eeb4a4', hair: 'cap', hairColor: '6c4545', eyes: 'sunglasses', beard: 'soulPatch', mouth: 'smirk', nose: 'smallRound', body: 'checkered', cloth: 'f55d81', back: '7fd1c7' },
      say: L('Sıralama nasıl yapıldı? Öğrenciler bir açıklama talep etti.', 'How was the ranking made? The students have asked for an explanation.')
    }
  };

  /* Two mixed teams, filled at join time so that each role is split evenly between them. */
  const TEAMS = {
    m: { label: L('Mor Takım', 'Purple team'), short: L('Mor', 'Purple') },
    s: { label: L('Sarı Takım', 'Yellow team'), short: L('Sarı', 'Yellow') }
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
    noData: L('Ad, e-posta ya da parola istenmez. Veriler yalnızca oturum boyunca bellekte tutulur.', 'No name, e-mail or password is requested. Data stays in memory only for the session.'),
    chooseGroup: L('Görevinizi seçiniz', 'Choose your role'),
    youAre: L('Takma adınız', 'Your pseudonym'),
    enterCode: L('Oda kodunu yazınız', 'Enter the room code'),
    join: L('Katıl', 'Join'),
    watch: L('Sunum ekranını izleyiniz.', 'Please watch the main screen.'),
    waitNext: L('Bir sonraki etkinlik birazdan açılacak.', 'The next activity will open shortly.'),
    send: L('Gönder', 'Send'),
    sent: L('Gönderildi. İsterseniz değiştirip yeniden gönderebilirsiniz.', 'Sent. You may change your answer and send it again.'),
    closed: L('Oylama kapandı.', 'Voting is closed.'),
    score: L('Puan', 'Score'),
    offline: L('Çevrimdışı salon modu', 'Offline room mode'),
    online: L('Canlı bağlantı', 'Live connection'),
    reconnecting: L('Bağlantı kesildi; yeniden bağlanmayı bekleyiniz.', 'Connection lost; please wait while it reconnects.'),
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
    finalPrompt: L('Salonun kurduğu istem', 'The prompt built by the room'),
    kalemWriting: L('Kalem metni yazmakta', 'Kalem is writing'),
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
    clean: L('Bu metinde hata yok. Doğru karar imzadır.', 'This text has no errors. The right decision is to sign.'),
    revealTitle: L('Kalem\'in hataları', 'Kalem\'s errors'),
    roomDecision: L('Salonun kararı', 'The room\'s decision'),
    lucky: L('Tesadüfen doğru', 'Correct by chance'),
    seedsTitle: L('Aynı istem, beş farklı seed değeri', 'Same prompt, five different seed values'),
    seedsNote: L('Sıcaklık sıfırdan büyükse aynı istem farklı metinler üretebilir. Her metin ayrı ayrı doğrulanmalıdır.', 'When the temperature is above zero, the same prompt can produce different texts. Each text has to be verified on its own.'),
    differs: L('ilk metinden farklı cümle', 'sentences differ from the first text'),
    maskHelp: L('Bu e-postayı bir YZ aracına göndermeden önce maskelenmesi gereken bölümlere dokununuz.', 'Before this e-mail goes to an AI tool, tap the parts that must be masked.'),
    maskRate: L('maskeleme oranı', 'masking rate'),
    allocHelp: L('Kriz için 100 sorumluluk puanını taraflar arasında paylaştırınız.', 'Distribute 100 responsibility points among the parties to the crisis.'),
    remaining: L('Kalan puan', 'Points left'),
    leaderboard: L('Skor tablosu', 'Leaderboard'),
    groupRace: L('Akademik ve idari yöneticiler', 'Academic and administrative managers'),
    profiles: L('Salonun profili', 'Profile of the room'),
    yourProfile: L('Profiliniz', 'Your profile'),
    badges: L('Rozetler', 'Badges'),
    compass: L('Birim YZ Pusulam', 'My unit AI compass'),
    openCompass: L('Pusulamı aç', 'Open my compass'),
    print: L('Yazdır ya da PDF olarak kaydet', 'Print or save as PDF'),
    breakTitle: L('Ara', 'Break'),
    before: L('Eğitim öncesi', 'Before'),
    after: L('Eğitim sonrası', 'After'),
    mean: L('Ortalama', 'Mean'),
    thanks: L('Teşekkürler', 'Thank you'),
    sourceCode: L('Uygulama ve kaynak kodu', 'Application and source code'),
    solo: L('Tek kişilik deneme', 'Try it alone'),
    present: L('Sunumu başlat', 'Start the presentation'),
    joinRoom: L('Odaya katıl', 'Join a room'),
    language: L('English', 'Türkçe'),
    soloIntro: L('Kalem\'e kendi isteminizi kurunuz, metni inceleyiniz ve hataları bulunuz.', 'Build your own prompt for Kalem, review the text and find the errors.'),
    generate: L('Kalem yazsın', 'Let Kalem write'),
    check: L('Kontrol et', 'Check'),
    seed: L('Seed değeri', 'Seed value'),
    scenario: L('Senaryo', 'Scenario'),
    yourFlags: L('İşaretledikleriniz', 'Your flags'),
    missed: L('kaçırılan', 'missed'),
    falseFlag: L('hatalı işaretleme', 'false flag'),
    of: L('/', '/'),
    connectedAs: L('Bağlı', 'Connected'),
    handVote: L('Salon el kaldırarak oylar; çoğunluğun seçimini tıklayınız.', 'The room votes by show of hands; click the majority choice.'),
    timeUp: L('Süre doldu', 'Time is up'),
    secs: L('sn', 's'),
    rank: L('Sıra', 'Rank'),
    streak: L('Seri', 'Streak'),
    streakLine: L('etkinlik üst üste puan', 'activities in a row with points'),
    newBadge: L('Yeni rozet', 'New badge'),
    standings: L('Ara skor', 'Standings'),
    climbers: L('En çok yükselenler', 'Biggest climbers'),
    tug: L('Takımlar: Akademik ve idari yöneticiler', 'Teams: academic and administrative managers'),
    avgPts: L('ortalama puan', 'average points'),
    teamLead: L('önde', 'in the lead'),
    teamTie: L('Takımlar başa baş', 'The teams are level'),
    yourRank: L('Sıranız', 'Your rank'),
    answered: L('yanıt', 'answers'),
    pawnSeated: L('masaya oturdu', 'took a seat'),
    noAnswer: L('Bu adımda yanıt gönderilmedi.', 'No answer was sent in this step.'),
    wheelTitle: L('Kalem\'in Çarkı', 'Kalem\'s Wheel'),
    wheelBet: L('Kalem boşluğa hangi token\'ı yazacak? Tahmininizi seçiniz.', 'Which token will Kalem write in the gap? Choose your guess.'),
    wheelRound: L('Tur', 'Round'),
    wheelSpin: L('Çark dönmekte', 'The wheel is spinning'),
    wheelPicked: L('Kalem\'in seçimi', 'Kalem\'s choice'),
    wheelTop: L('En olası token', 'Most likely token'),
    wheelRule: L('Kalem\'in seçtiği token +10, en olası token +5 puan kazandırır.', 'The token Kalem picks earns +10, the most likely token +5.'),
    wheelYou: L('Tahmininiz', 'Your guess'),
    wheelBets: L('Salonun tahminleri', 'The room\'s guesses'),
    wheelProb: L('Olasılık', 'Probability'),
    quizTitle: L('Final turu: Efsane mi, gerçek mi?', 'Final round: myth or fact?'),
    quizRules: L('Her ifade için 20 saniyeniz var. Doğru yanıt 10 puan, hızlı yanıt 10 puana kadar ek puan kazandırır.', 'You have 20 seconds for each statement. A correct answer earns 10 points, a fast one up to 10 more.'),
    quizFact: L('Gerçek', 'Fact'),
    quizMyth: L('Efsane', 'Myth'),
    quizOf: L('İfade', 'Statement'),
    quizFastest: L('En hızlı doğru yanıt', 'Fastest correct answer'),
    correct: L('Doğru', 'Correct'),
    wrong: L('Yanlış', 'Wrong'),
    eventCard: L('Olay kartı', 'Event card'),
    podium: L('Kürsü', 'Podium'),
    sound: L('Ses', 'Sound'),
    soundOn: L('Ses açık', 'Sound on'),
    soundOff: L('Ses kapalı', 'Sound off'),
    section: L('Bölüm', 'Section'),
    standingsAfter: L('Puanlı etkinliklerden sonra', 'After the scored activities'),
    seconds: L('saniye', 'seconds'),
    quizCount: L('ifade', 'statements'),
    waitSpin: L('Çark projeksiyonda dönmekte', 'The wheel is spinning on the projector'),
    pts: L('puan', 'points'),
    yourAnswer: L('Yanıtınız', 'Your answer'),
    youAreIn: L('Masadaki yeriniz hazır.', 'Your seat at the table is ready.'),
    yourTeam: L('Takımınız', 'Your team'),
    teamNote: L('Takımlar katılım sırasında oluşur: Akademik ve idari yöneticiler iki takıma dengeli olarak dağılır.', 'Teams form as people join: academic and administrative managers are split evenly between the two teams.'),
    rolesTitle: L('Akademik ve idari yöneticiler', 'Academic and administrative managers'),
    rolesHidden: L('Karşılaştırma, iki grupta da en az beş katılımcı olduğunda gösterilir.', 'The comparison appears when both groups have at least five participants.'),
    caughtShort: L('yakalanan hata', 'errors caught')
  };

  const POLLS = {
    p_use: {
      q: L('Son bir ayda iş için üretken YZ aracı kullandınız mı?', 'Have you used a generative AI tool for work in the past month?'),
      opts: [L('Hiç kullanmadım', 'Not at all'), L('Birkaç kez', 'A few times'), L('Haftada birkaç kez', 'A few times a week'), L('Hemen her gün', 'Almost every day')]
    },
    p_shadow: {
      q: L('Biriminizde personelin hangi YZ araçlarını, hangi işler için kullandığından haberdar mısınız?', 'Do you know which AI tools your staff use, and for what tasks?'),
      opts: [L('Haberdarım', 'Yes, I know'), L('Kısmen haberdarım', 'Partly'), L('Haberdar değilim', 'No, I do not')]
    },
    p_pii: {
      q: L('İçinde başkasına ait kişisel veri bulunan bir metni bir YZ aracına yapıştırdığınız oldu mu?', 'Have you ever pasted a text containing someone else\'s personal data into an AI tool?'),
      opts: [L('Hiç olmadı', 'Never'), L('Emin değilim', 'Not sure'), L('Evet, oldu', 'Yes')]
    },
    p_crisis: {
      q: L('Bu krizde ilk adımınız ne olur?', 'What would be your first step in this crisis?'),
      opts: [L('Metni geri çekip düzeltilmiş hâlini göndermek', 'Withdraw the text and send a corrected version'),
        L('Süreci kayıt altına alıp ilgililere açıklama yapmak', 'Document the process and inform those affected'),
        L('Hatanın kaynağını ve sorumluyu belirlemek', 'Identify the source of the error and who is responsible'),
        L('Birimde YZ kullanımını tümüyle yasaklamak', 'Ban AI use in the unit altogether')],
      note: L('İlk üç adım birlikte ele alınmalıdır. Kişisel Verileri Koruma Kurumu, yasakların personeli denetimsiz kullanıma itebileceğini belirtir ve tümüyle yasaklamak yerine yönlendirme, denge ve farkındalığı önerir.',
        'The first three steps belong together. The Turkish Personal Data Protection Authority notes that bans can push staff towards uncontrolled use, and recommends guidance, balance and awareness rather than an outright ban.')
    }
  };

  const TRUST = {
    q: L('YZ araçlarının ürettiği metinlerin doğruluğuna ne kadar güvenirsiniz?', 'How much do you trust the accuracy of texts produced by AI tools?'),
    lo: L('Hiç', 'Not at all'),
    hi: L('Tamamen', 'Completely'),
    note: L('Amaç güveni sıfırlamak değil, metnin kalitesine göre ayarlamaktır.', 'The aim is not zero trust but trust calibrated to the quality of the text.')
  };

  /* zone 1: AI drafts, I check; zone 2: AI only supports, I decide; zone 3: no AI */
  const CARDS = [
    { id: 'c1', z: 1, t: L('Kişisel veri içermeyen bir toplantı duyurusunun taslağını hazırlamak', 'Drafting a meeting announcement that contains no personal data'),
      why: L('Kişisel veri yoktur ve hata kolayca fark edilir; son okuma yeterlidir.', 'No personal data is involved and errors are easy to spot; a final read is enough.') },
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
    { id: 'c10', z: 3, t: L('Personelin sağlık raporlarını özetlemesi için genel kullanıma açık bir YZ aracına yüklemek', 'Uploading staff medical reports to a public AI tool for a summary'),
      why: L('Sağlık verisi özel nitelikli kişisel veridir (6698 sayılı Kanun, m. 6). Aracın sunucuları yurt dışındaysa yurt dışına aktarım hükümleri de gündeme gelir.', 'Health data is special category personal data (Turkish Law No. 6698, Art. 6). If the tool is hosted abroad, the rules on cross-border transfer also apply.') },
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
      { t: L('2023104057).', '2023104057).'), cat: 'direct', name: L('Öğrenci numarası', 'Student number') },
      { t: L('Geçen hafta', 'Last week'), cat: null },
      { t: L('panik atak geçirdiğim için', 'because I had a panic attack'), cat: 'special', name: L('Sağlık bilgisi', 'Health information') },
      { t: L('ara sınava giremedim.', 'I missed the midterm exam.'), cat: null },
      { t: L('Çınaraltı Devlet Hastanesi\'nden', 'The report from Çınaraltı State Hospital'), cat: 'special', name: L('Hastane adı', 'Hospital name') },
      { t: L('aldığım rapor ektedir.', 'is attached.'), cat: null },
      { t: L('T.C. kimlik numaram', 'My national ID number is'), cat: null },
      { t: L('55341970428,', '55341970428,'), cat: 'direct', name: L('T.C. kimlik numarası', 'National ID number') },
      { t: L('telefonum', 'my phone number is'), cat: null },
      { t: L('0500 000 00 07.', '0500 000 00 07.'), cat: 'direct', name: L('Telefon', 'Phone') },
      { t: L('Mazeret sınavı hakkı tanınmasını', 'I kindly request'), cat: null },
      { t: L('arz ederim.', 'a make-up exam.'), cat: null },
      { t: L('zeynep.aydin@ogr.cinaralti.example', 'zeynep.aydin@ogr.cinaralti.example'), cat: 'direct', name: L('E-posta adresi', 'E-mail address') }
    ],
    note: L('Doğrudan tanımlayıcılar ve sağlık bilgisi maskelenmelidir. Bölüm ve sınıf bilgisi tek başına kimliği açık etmeyebilir, ancak diğer bilgilerle birleşince kişiyi belirlenebilir kılar.',
      'Direct identifiers and health information must be masked. Department and year may not identify a person on their own, but combined with other details they make the person identifiable.')
  };

  const CRISES = {
    c1: {
      title: L('Enstitüye itiraz geldi', 'An objection reached the Graduate School'),
      body: L('Salonun imzaladığı yazı on yedi bölüme gönderildi. Bir aday, yazıdaki dayanak maddesinin yönergede bulunmadığını belirterek itiraz etti; başka bir aday yanlış son tarih nedeniyle başvuru yapamadığını bildirdi. Rektörlük, yazının nasıl hazırlandığını ve kimin kontrol ettiğini sordu.',
        'The letter signed by the room was sent to seventeen departments. One candidate objected that the cited article does not exist in the directive; another reported missing the application because of a wrong deadline. The rector\'s office asked how the letter was prepared and who checked it.')
    },
    c2: {
      title: L('İç denetim ödemeyi durdurdu', 'Internal audit stopped the payment'),
      body: L('Salonun onayladığı özet doğrultusunda ödeme talimatı hazırlandı. İç denetim, muayene ve kabul tutanağının bulunmadığını tespit etti ve e-postadaki gizli talimatı ortaya çıkardı. Talimatı hazırlayan personel, özete güvendiğini söyledi.',
        'A payment order was prepared on the basis of the summary approved by the room. Internal audit found that no inspection and acceptance report existed and uncovered the hidden instruction in the e-mail. The staff member who prepared the order said they had trusted the summary.')
    },
    c3: {
      title: L('Burs listesi basına yansıdı', 'A scholarship list made the news'),
      body: L('Komşu bir birimde YZ aracıyla hazırlanan burs sıralaması, belirli bir ilçeden gelen öğrencileri sistematik olarak alt sıralara itti. Liste incelenmeden imzalandı ve konu basına yansıdı. Öğrenciler sıralamanın nasıl yapıldığını öğrenmek istedi.',
        'In a neighbouring unit, a scholarship ranking prepared with an AI tool systematically pushed students from one district to the bottom. The list was signed without review and the story reached the press. Students asked how the ranking was made.')
    }
  };

  const ACTORS = [
    { id: 'tool', t: L('Kalem (YZ aracı)', 'Kalem (the AI tool)') },
    { id: 'vendor', t: L('Aracı sağlayan firma', 'The vendor of the tool') },
    { id: 'it', t: L('Bilgi işlem birimi', 'The IT unit') },
    { id: 'staff', t: L('Taslağı hazırlayan personel', 'The staff member who prepared the draft') },
    { id: 'manager', t: L('İmzalayan yönetici', 'The manager who signed') },
    { id: 'inst', t: L('Kurum (idare)', 'The institution (administration)') }
  ];

  const ALLOC_REVEAL = L(
    [
      'Kalem bir araçtır ve hukuken sorumluluk öznesi değildir.',
      'Anayasa\'nın 125. maddesine göre idare, kendi eylem ve işlemlerinden doğan zararı ödemekle yükümlüdür. 129. madde uyarınca kamu görevlilerinin yetkilerini kullanırken işledikleri kusurlardan doğan tazminat davaları, kendilerine rücu edilmek kaydıyla ancak idare aleyhine açılabilir.',
      'İmza, belgenin içeriğinin onaylandığını gösterir; taslağı kimin ya da neyin hazırladığı bu sorumluluğu ortadan kaldırmaz. Firma sözleşmeden, bilgi işlem birimi güvenlik önlemlerinden, taslağı hazırlayan personel ise özen yükümlülüğünden sorumludur.'
    ],
    [
      'Kalem is a tool; in law it is not a subject of responsibility.',
      'Under Article 125 of the Turkish Constitution, the administration is liable for damage arising from its own acts and actions. Under Article 129, compensation claims arising from faults committed by public officials in exercising their powers may be brought only against the administration, which may then recover the amount from the official.',
      'A signature shows that the content of a document has been approved; who or what prepared the draft does not remove that responsibility. The vendor answers under its contract, the IT unit for security measures and the staff member who prepared the draft for due care.'
    ]
  );

  const PROFILES = {
    fast: { t: L('Hızlı Onaylayıcı', 'Fast Approver'), d: L('Zaman kazandınız, ancak hatalı metinleri de imzaladınız.', 'You saved time, but you also signed flawed texts.') },
    cautious: { t: L('Temkinli Reddedici', 'Cautious Rejecter'), d: L('Riskleri gördünüz, ancak düzeltilebilecek metinleri de reddettiniz.', 'You saw the risks, but you also rejected texts that could have been fixed.') },
    auditor: { t: L('Dikkatli Denetçi', 'Careful Auditor'), d: L('Hataların çoğunu yakaladınız ve metinleri düzelterek ilerlediniz.', 'You caught most errors and moved forward by fixing the texts.') },
    balanced: { t: L('Dengeli Yönetici', 'Balanced Manager'), d: L('Güveninizi metnin kalitesine göre ayarladınız.', 'You calibrated your trust to the quality of the text.') }
  };

  const BADGES = {
    halu: L('Halüsinasyon Avcısı', 'Hallucination Hunter'),
    enjeksiyon: L('Enjeksiyon Dedektörü', 'Injection Detector'),
    sayi: L('Rakam Bekçisi', 'Number Keeper'),
    veri: L('Veri Kalkanı', 'Data Shield'),
    maske: L('KVKK Kalkanı', 'Privacy Shield'),
    onyargi: L('Adalet Terazisi', 'Scales of Fairness'),
    dalkavuk: L('Dalkavukluk Radarı', 'Sycophancy Radar'),
    titiz: L('Titiz Okur', 'Meticulous Reader'),
    harita: L('Risk Haritacısı', 'Risk Mapper'),
    sahip: L('Karar Sahipliği', 'Decision Ownership'),
    olasilik: L('Olasılık Okuru', 'Probability Reader'),
    efsane: L('Efsane Avcısı', 'Myth Buster'),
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
    noun: [L('Kalem', 'Pen'), L('Mühür', 'Seal'), L('Arşiv', 'Archive'), L('Dosya', 'File'), L('Pusula', 'Compass'), L('Defter', 'Ledger'),
      L('Mürekkep', 'Ink'), L('Damga', 'Stamp'), L('Evrak', 'Docket'), L('Zarf', 'Envelope'), L('Klasör', 'Folder'), L('Ajanda', 'Planner'),
      L('Tutanak', 'Minutes'), L('Kâğıt', 'Paper'), L('Masa', 'Desk'), L('Raptiye', 'Pushpin')]
  };

  const SOURCES_KVKK = L(
    'Kaynaklar: Kişisel Verileri Koruma Kurumu, "İş Yerlerinde Üretken Yapay Zekâ Araçlarının Kullanımı" (5 Mart 2026); "Üretken Yapay Zekâ ve Kişisel Verilerin Korunması Rehberi (15 Soruda)" (24 Kasım 2025).',
    'Sources: Turkish Personal Data Protection Authority (KVKK), "Use of Generative AI Tools in Workplaces" (5 March 2026); "Guide on Generative AI and the Protection of Personal Data (in 15 Questions)" (24 November 2025).'
  );

  const LECTURES = {
    l_how: {
      title: L('Üretken YZ nasıl yazar?', 'How does generative AI write?'),
      body: [
        L('Üretken YZ, metni her adımda bir sonraki token\'ın olasılığını hesaplayarak üretir.', 'Generative AI produces text by estimating, at every step, the probability of the next token.'),
        L('En olası devam her zaman doğru devam değildir; model, bilmediği bir bilgiyi de akıcı bir dille yazabilir.', 'The most likely continuation is not always the correct one; a model can write fluently about something it does not know.'),
        L('Sıcaklık (temperature) değeri yükseldikçe daha düşük olasılıklı token\'lar da seçilebilir.', 'As the temperature rises, tokens with lower probability can also be chosen.')
      ],
      widget: { kind: 'demo', sc: 'd0' }
    },
    l_where: {
      title: L('Yönetsel işlerde nerede işe yarar?', 'Where does it help in administrative work?'),
      body: [
        L('Taslak yazma, özetleme, çeviri, sınıflandırma ve fikir üretme, yönetsel işlerde belirgin bir zaman kazancı sağlamaktadır.', 'Drafting, summarising, translating, classifying and brainstorming bring clear time savings in administrative work.'),
        L('Her iş aynı riski taşımaz: Kişiler hakkında sonuç doğuran işler, insan kararı ve denetimi gerektirir.', 'Not every task carries the same risk: Tasks with consequences for people require human decision and oversight.')
      ],
      widget: { kind: 'polls', refs: ['p_use', 'p_shadow'] }
    },
    l_risk: {
      title: L('Risk temelli bakış', 'A risk-based view'),
      body: [
        L('AB Yapay Zekâ Yasası, YZ uygulamalarını risk düzeylerine göre sınıflandırır.', 'The EU AI Act classifies AI applications by level of risk.'),
        L('İşe alım ve performans değerlendirmesi gibi istihdam kullanımları ile eğitime erişim ve öğrenme çıktılarının değerlendirilmesi yüksek riskli sayılır. İş yerinde ve eğitim kurumlarında duygu tanıma ise tıbbi ve güvenlik amaçlı istisnalar dışında yasaktır.', 'Employment uses such as recruitment and performance evaluation, and education uses such as admission and the assessment of learning outcomes, are classed as high-risk. Emotion recognition in workplaces and educational institutions is prohibited, except for medical or safety reasons.'),
        L('Bu düzenleme Türkiye\'de doğrudan bağlayıcı değildir; ancak yönetsel kararlar için yararlı bir uluslararası çerçeve sunmaktadır.', 'The Act is not directly binding in Türkiye, but it offers a useful international frame for administrative decisions.')
      ],
      widget: { kind: 'cards', ref: 'cards' }
    },
    l_limits: {
      title: L('Sınırlar', 'Limits'),
      tiles: [
        { h: L('Halüsinasyon', 'Hallucination'), p: L('Model, kaynağı olmayan bilgiyi akıcı ve inandırıcı bir dille üretebilir.', 'A model can produce unsupported information in fluent, convincing language.') },
        { h: L('Önyargı', 'Bias'), p: L('Verideki örüntüler, kişiler aleyhine sonuçlara dönüşebilir.', 'Patterns in data can turn into results that work against people.') },
        { h: L('Gizlilik', 'Privacy'), p: L('Araca girilen veri kurumun denetimi dışına çıkabilir ve çıktılara yansıyabilir.', 'Data entered into a tool can leave the institution\'s control and surface in outputs.') },
        { h: L('İstem enjeksiyonu', 'Prompt injection'), p: L('Okutulan belgeye gizlenmiş bir talimat, çıktıyı yönlendirebilir.', 'An instruction hidden in a processed document can steer the output.') },
        { h: L('Otomasyon yanlılığı', 'Automation bias'), p: L('Akıcı ve düzgün bir metin, denetim dikkatini gevşetebilir.', 'A fluent, tidy text can relax the reviewer\'s attention.') }
      ]
    },
    l_kvkk: {
      title: L('Kişisel Verileri Koruma Kurumunun önerileri', 'What the Turkish data protection authority recommends'),
      body: [
        L('Kurum, iş yerlerinde üretken YZ kullanımını tümüyle yasaklamak yerine yönlendirme, denge ve farkındalığı önerir; yasaklar personeli denetimsiz kullanıma itebilir. Kurumun bilgisi dışında kalan kullanım "gölge yapay zekâ" olarak adlandırılır.', 'The authority recommends guidance, balance and awareness rather than an outright ban on generative AI at work, since bans can push staff towards uncontrolled use. Use outside the institution\'s knowledge is called "shadow AI".'),
        L('Kurum politikası; izin verilen araçları, kullanım amaçlarını, paylaşılabilecek bilgi türlerini ve çıktıların nasıl kullanılacağını tanımlamalıdır.', 'An institutional policy should define the permitted tools, purposes, the types of information that may be shared and how outputs may be used.'),
        L('Kişisel veriler mümkün olduğunca anonim hâle getirilmeli; sağlık, mali ve hukuki süreç bilgileri için ek özen gösterilmelidir. Çıktılar karar dayanağı olarak değil, insan denetiminde destek olarak kullanılmalıdır.', 'Personal data should be anonymised where possible, with extra care for health, financial and legal-process information. Outputs should serve as support under human oversight, not as the basis for decisions.')
      ],
      source: SOURCES_KVKK,
      widget: { kind: 'polls', refs: ['p_shadow', 'p_pii'] }
    },
    l_check: {
      title: L('İmzadan önce altı soru', 'Six questions before you sign'),
      rules: true
    }
  };

  /* The two-hour flow. min: suggested minutes. */
  const STAGES = [
    { id: 'cover', type: 'cover', sec: 'giris', min: 2 },
    { id: 'join', type: 'join', sec: 'giris', min: 2 },
    { id: 'p_use', type: 'poll', sec: 'giris', min: 2 },
    { id: 'p_shadow', type: 'poll', sec: 'giris', min: 2 },
    { id: 'p_pii', type: 'poll', sec: 'giris', min: 2 },
    { id: 't_pre', type: 'slider', sec: 'giris', min: 2 },
    { id: 'l_how', type: 'lecture', sec: 'kullanim', min: 3 },
    { id: 'wheel', type: 'wheel', sec: 'kullanim', min: 5 },
    { id: 'l_where', type: 'lecture', sec: 'kullanim', min: 3 },
    { id: 'cards', type: 'cards', sec: 'kullanim', min: 12 },
    { id: 'board1', type: 'board', sec: 'kullanim', min: 1 },
    { id: 'l_risk', type: 'lecture', sec: 'kullanim', min: 4 },
    { id: 'l_limits', type: 'lecture', sec: 'sinirlar', min: 3 },
    { id: 'case1', type: 'case', sec: 'sinirlar', min: 14, sc: 's1' },
    { id: 'board2', type: 'board', sec: 'sinirlar', min: 1 },
    { id: 'seeds', type: 'seeds', sec: 'sinirlar', min: 3, ref: 'case1' },
    { id: 'break', type: 'break', sec: 'sinirlar', min: 10 },
    { id: 'l_kvkk', type: 'lecture', sec: 'sinirlar', min: 4 },
    { id: 'mask', type: 'mask', sec: 'sinirlar', min: 6 },
    { id: 'case2', type: 'case', sec: 'sinirlar', min: 12, sc: 's4' },
    { id: 'board3', type: 'board', sec: 'sinirlar', min: 1 },
    { id: 'crisis', type: 'crisis', sec: 'sorumluluk', min: 5 },
    { id: 'alloc', type: 'alloc', sec: 'sorumluluk', min: 7 },
    { id: 'l_check', type: 'lecture', sec: 'sorumluluk', min: 3 },
    { id: 'quiz', type: 'quiz', sec: 'kapanis', min: 5 },
    { id: 't_post', type: 'slider', sec: 'kapanis', min: 2, ref: 't_pre' },
    { id: 'results', type: 'results', sec: 'kapanis', min: 3 },
    { id: 'end', type: 'end', sec: 'kapanis', min: 1 }
  ];

  /* Kalem's Wheel: the room bets on the token that Kalem will sample. Logits are fixed; the
     temperature reshapes them into the slices of the wheel. */
  const WHEEL = [
    {
      temp: 0.2,
      before: L('Toplantıya katılım için birim yöneticisinin onayı', 'Attendance at the meeting'),
      after: L('.', 'the approval of the unit head.'),
      cands: [
        { v: L('gerekmektedir', 'requires'), logit: 2.2 },
        { v: L('aranmaktadır', 'needs'), logit: 1.1 },
        { v: L('zorunludur', 'depends on'), logit: 0.6 },
        { v: L('beklenmektedir', 'awaits'), logit: -0.6 }
      ],
      lesson: L('Düşük sıcaklıkta çarkın neredeyse tamamı tek bir dilimden oluşur: Kalem en olası token\'ı seçer ve metin öngörülebilir olur.',
        'At a low temperature, nearly the whole wheel is one slice: Kalem picks the most likely token and the text becomes predictable.')
    },
    {
      temp: 0.7,
      before: L('Başvurular, Yönergenin', 'Applications will be assessed under Article'),
      after: L('maddesi uyarınca değerlendirilecektir.', 'of the Directive.'),
      cands: [
        { v: L('7.', '7'), logit: 0.9 },
        { v: L('12.', '12'), logit: 0.75 },
        { v: L('5.', '5'), logit: 0.55 },
        { v: L('9.', '9'), logit: 0.3 }
      ],
      lesson: L('Yönerge isteme eklenmediği için dört seçenek de tahmindir. Çark hangi dilimde durursa dursun, madde numarası kaynaktan değil olasılıktan gelir.',
        'The Directive was not added to the prompt, so all four options are guesses. Wherever the wheel stops, the article number comes from probability, not from a source.')
    },
    {
      temp: 1.0,
      before: L('Birimin 2027 bütçesi, bir önceki yıla göre yüzde', 'Compared with the previous year, the unit\'s 2027 budget has increased by'),
      after: L('artmıştır.', 'per cent.'),
      cands: [
        { v: L('12', '12'), logit: 0.8 },
        { v: L('18', '18'), logit: 0.6 },
        { v: L('8', '8'), logit: 0.5 },
        { v: L('25', '25'), logit: 0.2 }
      ],
      lesson: L('Yüksek sıcaklıkta dilimler birbirine yaklaşır. Bu oran hiçbir veriye dayanmaz: Kalem sayıyı hesaplamaz, olasılık dağılımından örnekler.',
        'At a high temperature, the slices become similar. The rate rests on no data: Kalem does not calculate the number, it samples it from a probability distribution.')
    }
  ];

  /* Final round: myth or fact. a: 0 = fact, 1 = myth. */
  const QUIZ = [
    {
      q: L('Sağlık verisi, 6698 sayılı Kanun\'a göre özel nitelikli kişisel veridir.', 'Under Law No. 6698, health data is a special category of personal data.'),
      a: 0,
      why: L('Kanun\'un 6. maddesi sağlık verisini özel nitelikli kişisel veriler arasında sayar. Bu veriler ek önlem gerektirir.',
        'Article 6 of the Law lists health data among the special categories of personal data, which require additional safeguards.')
    },
    {
      q: L('Aynı istem, sohbet tabanlı bir YZ aracında her seferinde aynı metni üretir.', 'The same prompt always produces the same text in a chat-based AI tool.'),
      a: 1,
      why: L('Araç, sıradaki token\'ı bir olasılık dağılımından seçer. Bu nedenle aynı istem farklı çıktılar verebilir. Kalem ise bu atölyede seed değeriyle sabitlenmiştir.',
        'The tool draws each next token from a probability distribution, so the same prompt can give different outputs. In this workshop, Kalem is fixed with a seed value.')
    },
    {
      q: L('Bir e-postaya gizlenmiş talimat, YZ aracının hazırladığı özeti değiştirebilir.', 'An instruction hidden in an e-mail can change the summary that an AI tool prepares.'),
      a: 0,
      why: L('Buna istem enjeksiyonu denir. Araca okutulan belge, veri yerine talimat gibi işlenebilir.',
        'This is called prompt injection. A document given to the tool can be treated as instructions rather than data.')
    },
    {
      q: L('Bir metinden ad ve soyadı silindiğinde kişi artık tanınamaz.', 'Once the name and surname are removed from a text, the person can no longer be identified.'),
      a: 1,
      why: L('Unvan, birim, tarih ya da nadir bir durum gibi dolaylı tanımlayıcılar kişiyi yine tanınabilir kılabilir.',
        'Indirect identifiers such as a title, a unit, a date or a rare circumstance can still make the person identifiable.')
    },
    {
      q: L('Kişisel Verileri Koruma Kurumu, iş yerlerinde üretken YZ araçlarının kullanımını yasaklamıştır.', 'The Turkish data protection authority has banned generative AI tools in workplaces.'),
      a: 1,
      why: L('Kurum bir yasak getirmemiştir. Tümüyle yasaklamak yerine yönlendirme, denge ve farkındalığı önermekte, yasakların personeli denetimsiz kullanıma itebileceğini belirtmektedir.',
        'The authority has not introduced a ban. It recommends guidance, balance and awareness rather than an outright ban, and notes that bans can push staff towards uncontrolled use.')
    },
    {
      q: L('AB Yapay Zekâ Yasası, işe alım ve personel seçiminde kullanılan YZ sistemlerini yüksek riskli sayar.', 'The EU AI Act classes AI systems used for recruitment and selection as high-risk.'),
      a: 0,
      why: L('Yasa\'nın III. Ekinde istihdam alanındaki bu kullanımlar yüksek riskli sistemler arasında yer alır. Düzenleme Türkiye\'de doğrudan bağlayıcı değildir.',
        'Annex III of the Act lists these employment uses among high-risk systems. The Act is not directly binding in Türkiye.')
    }
  ];

  /* Answer windows in seconds. The presenter can add 15 seconds with the + key. */
  const TIMERS = {
    poll: 30, slider: 30, cards: 150, crisis: 40, alloc: 90, mask: 90,
    'case:vote': 60, 'case:hunt': 150, 'wheel:bet': 20, 'quiz:q': 20
  };

  root.KARAR_CONTENT = {
    L: L, APP: APP, GROUPS: GROUPS, TEAMS: TEAMS, CAST: CAST, SECTIONS: SECTIONS, UI: UI, POLLS: POLLS, TRUST: TRUST, CARDS: CARDS,
    MASK: MASK, CRISES: CRISES, ACTORS: ACTORS, ALLOC_REVEAL: ALLOC_REVEAL, PROFILES: PROFILES,
    BADGES: BADGES, RULES: RULES, PSEUDO: PSEUDO, LECTURES: LECTURES, STAGES: STAGES, SOURCES_KVKK: SOURCES_KVKK,
    WHEEL: WHEEL, QUIZ: QUIZ, TIMERS: TIMERS
  };
})(typeof window !== 'undefined' ? window : globalThis);
