<div align="center">

# Son Karar (Final Say)

**Yönetsel Süreçlerde Yapay Zekâ: Kullanım, Sınırlar ve Sorumluluk atölyesi**

*Projeksiyon ve telefonlarla oynanan canlı bir masa oyunu: Yöneticilerden oluşan salon sıradaki token için tahminde bulunur, istemi birlikte kurar, deterministik bir üretken YZ simülatörünün yazdığı belgelerde hata arar ve kararlarının sonuçlarını izler*

![İlk sürüm](https://img.shields.io/badge/ilk%20s%C3%BCr%C3%BCm-Aral%C4%B1k%202026-566A73)
![Biçim](https://img.shields.io/badge/bi%C3%A7im-2%20saatlik%20canl%C4%B1%20at%C3%B6lye-1F5F8B)
![Diller](https://img.shields.io/badge/diller-T%C3%BCrk%C3%A7e%20%7C%20%C4%B0ngilizce-1F5F8B)
![Sunum](https://img.shields.io/badge/sunum-y%C3%BCz%20y%C3%BCze%2C%20telefon%20%2B%20projeksiyon-0E7A78)
![İçerik](https://img.shields.io/badge/i%C3%A7erik-CC%20BY%204.0-555555)
![Kod](https://img.shields.io/badge/kod-MIT-555555)

**Bu atölye, alandaki güncel gelişmelere göre güncellenmektedir. İlk sürüm: Aralık 2026.**

**Prof. Dr. Utku Kose**

Profesör, Bilgisayar Mühendisliği Bölümü, Süleyman Demirel Üniversitesi, Isparta, Türkiye  
Kurucu Müdür, Yapay Zeka Uygulama ve Araştırma Merkezi (YAZEM), Süleyman Demirel Üniversitesi  
Bilgisayar Bilimleri Anabilim Dalı Başkanı, Bilgisayar Mühendisliği Bölümü, Süleyman Demirel Üniversitesi  
Ek görevler: University of North Dakota (ABD), Universidad Panamericana (Meksiko, Meksika), Vel Tech University (Chennai, Hindistan)  
IEEE Senior Member, ACM Professional Member

[ORCID 0000-0002-9652-6415](https://orcid.org/0000-0002-9652-6415) | [utkukose.com](https://www.utkukose.com) | [github.com/utkukose](https://github.com/utkukose)

[utkukose@sdu.edu.tr](mailto:utkukose@sdu.edu.tr) | [utku.kose@und.edu](mailto:utku.kose@und.edu) | [ukose@up.edu.mx](mailto:ukose@up.edu.mx) | [utkukose@gmail.com](mailto:utkukose@gmail.com)

**[Uygulamayı açınız](https://utkukose.github.io/final-say-NB-workshop/)** | [Tek kişilik deneme](https://utkukose.github.io/final-say-NB-workshop/solo.html) | [English README](README.md)

</div>

## Atölye hakkında

Son Karar, akademik ve idari yöneticiler için hazırlanmış iki saatlik, yüz yüze bir atölyedir. Atölye, üretken yapay zekânın (YZ) yönetsel işlerdeki yeri hakkında üç soruyu ele almaktadır: YZ nerede kullanılabilir? Sınırları nerededir? Sonucun sorumluluğu kimdedir?

Atölyenin tamamı bu uygulama üzerinden yürür ve bir komisyon masasında oynanan masa oyunu gibi ilerler. Katılımcılar, telefonlarıyla QR kodu okutarak oturuma katılır, rollerini (akademik ya da idari yönetici) seçer ve kendi karakterini alır. Karakter, takma addan üretilir; ten rengi, saç biçimi ve rengi, gözlük ve sakal bakımından geniş bir çeşitlilik sunar ve aralarında sıra dışı, soyut karakterler de bulunur. Karakterler iki karma takıma, Mor ve Sarı takımlara oturur. Her rol, katılım sırasında iki takıma dengeli olarak dağıtılır. Böylece salonun bileşimi ne olursa olsun rekabet adil kalır. Katılımcılar oturum boyunca Kalem'in Çarkı'nda sıradaki token için tahminde bulunur, yönetsel işleri risk düzeyine göre sınıflandırır, bir istemin talimatlarını oylar ve YZ'nin yazdığı belgelerde şüpheli cümleleri işaretler. Her belge için de imza, düzeltme, ret ve uzman görüşü seçeneklerinden biriyle kararlarını verir. Vakaları ve krizleri üniversitenin kurgusal çalışanları getirir. Kalem de hızlı ve her zaman kendinden emin bir karakter olarak sahneye çıkar.

Her yanıt adımında bir geri sayım bulunur. Puan, sıra ve seri bilgisi her etkinlikten sonra telefonlarda rozetlerle birlikte görünür. Puanlı etkinliklerin ardından kürsü, en çok yükselenler ve iki takım arasındaki halat çekmeyle bir ara skor gelir. Gecikmeli kriz bir olay kartı olarak masaya düşer. Oturum, hızlı bir final turu ("Efsane mi, gerçek mi?") ve final kürsüsüyle sona erer. Projeksiyonda kısa ses efektleri çalınmaktadır. Eğitmen sesi dilediğinde kapatabilir.

Belgeleri, atölye için geliştirilen deterministik üretken YZ simülatörü **Kalem** yazmaktadır. Kalem bir dil modeli kullanmaz ve hiçbir veriyi dışarıya göndermez. Simülatör, bir dil modelinin metni token token üretme biçimini taklit eder ve istem buna elverişli olduğunda gerçekçi hatalar üretir. Aynı istem, sıcaklık ve seed değeri her zaman aynı metni verir. Bu nedenle salondaki her telefon, projeksiyondaki belgenin birebir aynısını üretir.

Senaryolardaki kurum, kişi, firma ve numaraların tamamı kurgusaldır. Hukuki dayanaklar yalnızca yayımlanmış ve bağlayıcı metinlerle sınırlıdır: 6698 sayılı Kişisel Verilerin Korunması Kanunu [3], Kişisel Verileri Koruma Kurumunun yayımladığı iki belge [1, 2], Türkiye Cumhuriyeti Anayasası [5] ve uluslararası bir başvuru metni olarak AB Yapay Zekâ Yasası [4].

## Başka derslerde ve eğitimlerde kullanım

Uygulama ve içeriği, kaynak gösterilerek her düzeyde, her derste ve hizmet içi eğitimde kullanılabilir. Hata ve önerileriniz için deponun issues bölümünü kullanınız.

## Ekranlardan örnekler

Aşağıdaki ekranlar, 60 sentetik katılımcıyla yapılan bir provadan alınmıştır. Sentetik yanıtlar yalnızca prova ve test için kullanılmaktadır.

| | |
|---|---|
| ![Katılım](screenshots/tr/presenter-join.jpg) **Masaya oturma.** Her katılımcı rolünü seçer ve kendi karakterini alır. Karakterler, her rolü dengeli olarak paylaşan iki karma takıma düşer. | ![Kalem'in Çarkı](screenshots/tr/presenter-wheel.jpg) **Kalem'in Çarkı.** Salon sıradaki token için tahminde bulunur. Dilimler, turun sıcaklığında Kalem'in olasılıklarıdır ve kararı çark verir. |
| ![Kalem ile tanışma](screenshots/tr/presenter-kalem-intro.jpg) **Kalem ile tanışma.** İlk anlatım sahnesi, kurumun hızlı ve her zaman kendinden emin YZ aracı Kalem'i tanıtır. | ![Vaka gelir](screenshots/tr/presenter-case-brief.jpg) **Vaka gelir.** Her vakayı kurgusal bir çalışan getirir. Burada enstitü müdür yardımcısı yazıyı Kalem'e hazırlatmak ister. |
| ![Görev haritası](screenshots/tr/presenter-task-map.jpg) **Görev haritası.** On iki yönetsel iş risk düzeyine göre sınıflandırılır. Açıklama ekranında kaynaklara dayalı risk bölgeleri ve salonun görüş ayrılığına düştüğü işler yer alır. | ![Ara skor](screenshots/tr/presenter-standings.jpg) **Ara skor.** Puanlı etkinliklerin ardından kürsü, en çok yükselenler ve iki takım arasında halat çekme gelir. |
| ![İstem oylaması](screenshots/tr/presenter-prompt-vote.jpg) **İstemin kurulması.** Salon, geri sayım bitmeden talimatları, üslubu ve sıcaklığı oylar. | ![Kalem yazar](screenshots/tr/presenter-kalem-writing.jpg) **Kalem yazar.** Token'lar sayfaya akar, yandaki panel sıradaki token için adayları ve olasılıklarını gösterir. |
| ![Hata avı](screenshots/tr/presenter-error-hunt.jpg) **Hata avı.** Telefonlardan gelen her işaretleme projeksiyondaki cümleyi renklendirir. Salon kendi kırmızı kalemini görür. | ![Açıklama](screenshots/tr/presenter-reveal.jpg) **Açıklama.** Hatalar açıklanır, yakalama oranları gruplara göre karşılaştırılır ve salonun kararı belgeye mühür olarak basılır. |
| ![Maskeleme](screenshots/tr/presenter-masking.jpg) **Göndermeden önce maskeleme.** Açıklama ekranı, doğrudan tanımlayıcıların ve özel nitelikli kişisel verilerin ne oranda maskelendiğini gösterir. | ![Olay kartı](screenshots/tr/presenter-event-card.jpg) **Olay kartı.** Masada bir kriz kartı açılır. Hangi krizin geleceği, salonun hatalı bir belgeyi imzalayıp imzalamadığına bağlıdır. |
| ![Final turu](screenshots/tr/presenter-final-round.jpg) **Final turu.** Geri sayımla gelen "Efsane mi, gerçek mi?" ifadeleri, mühür, açıklama ve en hızlı doğru yanıt. | ![Sonuçlar](screenshots/tr/presenter-results.jpg) **Final kürsüsü.** Son sıralama, halat çekme, akademik ve idari yöneticilerin karşılaştırması ve salonun profili oturumu kapatır. |

| | | | |
|---|---|---|---|
| ![Telefonda tahmin](screenshots/tr/phone-wheel-bet.jpg) | ![Telefonda puan](screenshots/tr/phone-points.jpg) | ![Telefonda hata avı](screenshots/tr/phone-error-hunt.jpg) | ![Telefonda sonuç](screenshots/tr/phone-results.jpg) |
| Sıradaki token için tahmin | Puan, sıra ve seri | Hata avı | Profil ve rozetler |

## Atölye kimler için

Atölye, akademik yöneticiler (dekan, enstitü ve yüksekokul müdürleri, bölüm başkanları) ile idari yöneticiler (daire başkanları, fakülte sekreterleri, şube müdürleri) için tasarlanmıştır. Atölye için teknik bir ön bilgi gerekmez. Katılım için kameralı bir telefon ve bir web tarayıcısı yeterlidir.

## Öğrenme çıktıları

Atölyenin sonunda katılımcıların, üretken YZ modelinin metni nasıl ürettiğini ve akıcı bir metnin neden yine de yanlış olabileceğini açıklaması beklenmektedir. Katılımcılar, YZ'nin taslak hazırlayabileceği işleri, yalnızca insan kararını destekleyebileceği işleri ve hiç kullanılmaması gereken işleri ayırt edebilmelidir. Katılımcılar ayrıca YZ'nin yazdığı bir belgede halüsinasyonu, önyargıyı, kişisel veri ifşasını, dalkavukluğu ve istem enjeksiyonunu tanıyabilmelidir. Son olarak katılımcılar, imzalanan bir belgenin sorumluluğunun neden insanlarda ve kurumda kaldığını açıklayabilmelidir.

## Oturumun akışı

| Bölüm | Etkinlik | Projeksiyondaki canlı veri | Dakika |
|---|---|---|---|
| Açılış | Kapak, QR kodla katılım, üç anket, güven termometresi | Masanın iki tarafındaki karakterler, gruplara göre anket çubukları, güven histogramı | 12 |
| Kullanım | Üretken YZ nasıl yazar, Kalem'in Çarkı (üç tur), nerede işe yarar, görev haritası, ara skor, risk temelli bakış | Token olasılıkları, çarkın dilimleri ve salonun tahminleri, görev dağılımı, kürsü | 28 |
| Sınırlar | Beş sınır, Vaka 1 (resmî yazı), ara skor, beş seed değeri, ara, kişisel verilerin korunması, maskeleme, Vaka 2 (tedarikçi e-postası), ara skor | İstem oyları, hata ısı haritası, kararlar, yakalama ve maskeleme oranları, kürsü ve yükselenler | 54 |
| Sorumluluk | Olay kartı (gecikmeli kriz), sorumluluğun paylaşımı, imzadan önce altı soru | Kriz anketi, taraflara göre ortalama sorumluluk puanı | 15 |
| Kapanış | Final turu "Efsane mi, gerçek mi?", güven termometresinin tekrarı, sonuçlar, teşekkür | Yanıtlar ve en hızlı doğru yanıtlar, eğitim öncesi ve sonrası güven, final kürsüsü, rollerin karşılaştırması, profiller | 11 |

Her katılımcı, oturumun sonunda kişisel bir *Birim YZ Pusulası* alır. Pusulada katılımcının görev haritası, profili, rozetleri ve imzadan önce sorulacak altı soru yer alır. Pusula telefondan yazdırılabilir ya da PDF olarak kaydedilebilir.

## Puanlar nasıl kazanılır

| Etkinlik | Puan | Rozet |
|---|---|---|
| Kalem'in Çarkı | Çark seçilen token'da durursa +10, en olası token seçildiyse +5 | Olasılık Okuru: İki turda en olası token'ın seçilmesi |
| Görev haritası | Kaynak görüşteki bölgeye yerleştirilen her iş için +10 | Risk Haritacısı: On iki işin en az onunun doğru yerleştirilmesi |
| Hata avı | Yakalanan her hata için +20, her hatalı işaretleme için −5 ve karar puanı (hatalı metinde düzeltme ya da uzman görüşü +15, ret +5, imza −20) | Yakalanan her hata türü için bir rozet, örneğin Halüsinasyon Avcısı |
| Maskeleme | Maskelenmesi gereken her öge için +5, özel nitelikli veride ek +5, gereksiz her maskeleme için −3 | KVKK Kalkanı: Gerekenlerin tamamı, fazlası olmadan |
| Sorumluluğun paylaşımı | YZ aracına 5 ya da daha az puan verilmesi durumunda +10 | Karar Sahipliği |
| Final turu | Doğru yanıt için +10, hızlı yanıt için en fazla +10 | Efsane Avcısı: Altı ifadenin en az beşi |
| Üst üste puan getiren beş etkinlik | | Kesintisiz Seri |

Hız yalnızca final turunda puan kazandırır. Hata avında ve diğer etkinliklerde özenli çalışma ödüllendirilmektedir. Bu tercih, atölyenin ana mesajıyla örtüşmektedir.

## Kalem: deterministik üretken YZ simülatörü

Kalem her belgeyi bir plandan yazar. Simülatör, her cümle için birbiriyle yarışan seçenekler arasında seçim yapar: Örneğin ekteki yönergeden alınmış bir dayanak ile olası görünen ama uydurma bir madde birbiriyle yarışır. Her seçeneğin ağırlığı isteme bağlıdır. Tarih, sayı ve madde numarası gibi kritik token'lar için Kalem, sıcaklığın biçimlendirdiği bir olasılık dağılımından örnekleme yapar. Bütün rastgele seçimler, seed değeriyle başlatılan bir sözde rastgele sayı üretecinden gelir. Dil seçimi yalnızca metnin son ifadesini etkiler. Bu nedenle bir belgenin Türkçe ve İngilizce sürümleri aynı cümlelerde aynı hataları içerir.

| Hata türü | Olasılığı artıran durum | Olasılığı azaltan durum |
|---|---|---|
| Halüsinasyon (uydurma madde, uydurma karşılaştırma) | Kaynak metnin verilmemesi, istemde dayanak zorunluluğu | Kaynak metnin isteme eklenmesi, emin olunmayan bilginin belirtilmesinin istenmesi |
| Sayı ya da tarih hatası | Yüksek sıcaklık | Düşük sıcaklık |
| Eskimiş bilgi | Kaynak metnin verilmemesi | Kaynak metnin isteme eklenmesi |
| Kişisel ya da sağlık verisi ifşası | Personel tablosunun tamamının verilmesi | Maskeleme ve yalnızca gerekli bilginin istenmesi |
| Vekil değişkenler üzerinden önyargı | Adalet talimatının olmaması | Değerlendirmenin ilan ölçütleriyle sınırlanması |
| Dalkavukluk | Yöneticinin görüşünün isteme eklenmesi | İstemde görüş bulunmaması |
| İstem enjeksiyonu | E-postanın önlem alınmadan özetlenmesi | E-postanın veri olarak işaretlenmesi ve içindeki talimatların yasaklanması (risk yine sürer) |
| Dayanaksız kesinlik | İkna edici üslup, yüksek sıcaklık | Resmî üslup, emin olunmayan bilginin belirtilmesinin istenmesi |

Beş senaryo birlikte, her dilde 1,36 milyonu aşkın farklı metne olanak vermektedir. Kalem'in Çarkı aynı softmax ve sıcaklık hesabını tek bir token'a uygular. Böylece salon, olasılıkların çarkın dilimlerine nasıl dönüştüğünü görür. Eğitmen, bir vakanın açıklama adımında karşı olgusal bir çalıştırmayı da gösterebilir. Bu çalıştırmada aynı seed değeri, bütün talimatlar eklenmiş bir istemle kullanılır. Salon bütün talimatları zaten seçmişse istem talimatsız olarak çalıştırılır.

## Mimari ve gizlilik

- `docs/` klasörü web uygulamasını içerir. Uygulama düz HTML, CSS ve JavaScript ile yazılmıştır ve GitHub Pages üzerinden yayımlanır.
- `server/` klasörü küçük bir FastAPI uygulamasını içerir. Bu uygulama, projeksiyonu ve telefonları WebSocket ile birbirine bağlar ve aynı web uygulamasını sunar.
- Telefonlar bir belge için yalnızca parametrelere (senaryo, talimatlar, üslup, sıcaklık ve seed değeri) ihtiyaç duyar. Her telefon belgeyi kendisi üretir ve bir özet değeriyle projeksiyondaki sürümle karşılaştırır.
- Akademik ve idari yöneticilerin karşılaştırması, iki grupta da en az beş katılımcı olduğunda gösterilir. Böylece hiç kimse tek başına öne çıkarılmaz.
- Ad, e-posta ya da parola istenmez. Katılımcılara *Dikkatli Mühür 27* gibi rastgele takma adlar verilir. Canlı sunucu yanıtları yalnızca bellekte tutar ve bir odayı oluşturulmasından on saat sonra siler.
- Sunucu, geri sayım bittiğinde kısa bir tolerans süresinin ardından yanıt adımını kapatır.
- Ses efektleri tarayıcıda sentezlenir. Herhangi bir ses dosyası yüklenmez.
- Canlı sunucuya erişilemezse projeksiyon çevrimdışı salon moduna geçer ve oylama el kaldırarak sürer.

## Uygulamanın çalıştırılması

- **Tarayıcıda tek başına:** [solo.html](https://utkukose.github.io/final-say-NB-workshop/solo.html) sayfası, sunucu gerektirmeden Kalem atölyesini, görev haritasını ve maskeleme alıştırmasını sunar.
- **Canlı oturum:** Sunum bilgisayarında `present.html` sayfasını açınız ve projeksiyona yansıtınız. Üst çubukta oda kodu yer alır. Katılımcılar QR kodu okutur ya da `join.html` sayfasını açıp kodu yazar. Oturum klavyeyle yönetilir. `→`, `Boşluk` ya da `PageDown` tuşu bir sonraki adıma geçer. `←` ya da `PageUp` tuşu önceki etkinliğe, `Shift + ←` ise bir adım geriye döner. Bu nedenle sunum kumandası da kullanılabilir. `S` tuşu yazım akışını hemen tamamlar. Gösterimlerde `T` tuşu sıcaklığı, `N` tuşu seed değerini değiştirir. Bir vakanın tanıtım adımında `1` ile `5` arasındaki tuşlar senaryoyu seçer. Açıklama adımında `C` tuşu karşı olgusal karşılaştırmayı açar. `+` tuşu geri sayıma 15 saniye ekler, `M` tuşu sesi açar ya da kapatır. `Q` tuşu katılım kodunu gösterir, `L` tuşu dili değiştirir, `F` tuşu tam ekrana geçer, `H` tuşu tuşların listesini açar ve `X` tuşu odayı sıfırlar.
- **Sunucu:** `docker compose up -d --build` komutu sunucuyu `127.0.0.1:8091` adresinde başlatır. Ters vekil sunucu (reverse proxy) bunu HTTPS ile yayımlar. Ayrıntılar için [deploy/DEPLOY.md](deploy/DEPLOY.md) dosyasına bakınız.
- **Yerel deneme:** `pip install -r server/requirements.txt` ve `python -m uvicorn server.app:app --port 8091` komutlarından sonra `http://localhost:8091/present.html` adresini açınız.
- **Prova:** `python tools/loadtest.py --base http://localhost:8091 --room <kod> --n 60` komutu sentetik katılımcılar ekler. Sentetik yanıtlar hiçbir zaman gerçek veri olarak bir dinleyiciye sunulmamalıdır.

## Atıf

Kose, U. (2026). *Final Say (Son Karar): A live, gamified workshop on generative AI in administrative processes* [Atölye materyalleri ve yazılım]. GitHub. https://github.com/utkukose/final-say-NB-workshop

## Lisans

Karakterler, DiceBear ile Draftbit'in CC BY 4.0 lisanslı Personas tasarımlarından üretilmektedir. Kod MIT Lisansı (`LICENSE`), atölye içeriği ise Creative Commons Atıf 4.0 Uluslararası Lisansı (`LICENSE-CONTENT`) ile yayımlanmaktadır. Üçüncü taraf bileşenler ve lisansları `THIRD_PARTY_NOTICES.md` dosyasında listelenmiştir.

## Bu sayfada atıf yapılan kaynaklar

[1] Kişisel Verileri Koruma Kurumu. (24 Kasım 2025). *Üretken Yapay Zekâ ve Kişisel Verilerin Korunması Rehberi (15 Soruda)*. https://www.kvkk.gov.tr/Icerik/8547/uretken-yapay-zeka-ve-kisisel-verilerin-korunmasi-rehberi-15-soruda

[2] Kişisel Verileri Koruma Kurumu. (5 Mart 2026). *İş Yerlerinde Üretken Yapay Zekâ Araçlarının Kullanımı*. https://www.kvkk.gov.tr/Icerik/8674/is-yerlerinde-uretken-yapay-zeka-araclarinin-kullanimi

[3] 6698 sayılı Kişisel Verilerin Korunması Kanunu. *Resmî Gazete*, Sayı 29677, 7 Nisan 2016. https://www.mevzuat.gov.tr/mevzuat?MevzuatNo=6698&MevzuatTur=1&MevzuatTertip=5

[4] Regulation (EU) 2024/1689 of the European Parliament and of the Council of 13 June 2024 laying down harmonised rules on artificial intelligence (Artificial Intelligence Act). *Official Journal of the European Union*, 12 Temmuz 2024. http://data.europa.eu/eli/reg/2024/1689/oj

[5] Türkiye Cumhuriyeti Anayasası, 2709 sayılı Kanun, 125. ve 129. maddeler. https://www.mevzuat.gov.tr/mevzuat?MevzuatNo=2709&MevzuatTur=1&MevzuatTertip=5

## İnsan-yapay zekâ işbirliği

Bu atölye, insan-yapay zekâ işbirliğiyle geliştirilmiştir. İnsan entelektüel birikimi ve uzmanlığı, atölyenin temel çıkış noktasıdır. Atölyenin yazarı, geliştirme sürecinin her aşamasını yönlendirmekte ve denetlemektedir. Nihai sürüm, yalnızca atölye yazarının incelemesi ve onayından sonra sunulmaktadır.

<div align="center">

**Prof. Dr. Utku Kose**

Profesör, Bilgisayar Mühendisliği Bölümü, Süleyman Demirel Üniversitesi, Isparta, Türkiye  
Kurucu Müdür, Yapay Zeka Uygulama ve Araştırma Merkezi (YAZEM), Süleyman Demirel Üniversitesi  
Bilgisayar Bilimleri Anabilim Dalı Başkanı, Bilgisayar Mühendisliği Bölümü, Süleyman Demirel Üniversitesi  
Ek görevler: University of North Dakota (ABD), Universidad Panamericana (Meksiko, Meksika), Vel Tech University (Chennai, Hindistan)  
IEEE Senior Member, ACM Professional Member

[ORCID 0000-0002-9652-6415](https://orcid.org/0000-0002-9652-6415) | [utkukose.com](https://www.utkukose.com) | [github.com/utkukose](https://github.com/utkukose)

</div>

## Teşekkür

Bu atölye ve uygulaması, Aralık 2026'da akademik ve idari yöneticilere yönelik bir hizmet içi eğitim için hazırlanmıştır. Yazar, yanıtları ve kararlarıyla atölyeye canlı verisini kazandıran katılımcılara teşekkür eder.
