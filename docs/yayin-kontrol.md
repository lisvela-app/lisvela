# Yayın öncesi kontrol listesi

Bu dosya yalnızca elle yapılacak işleri içerir. Her madde gerçek bir hesap, gerçek bir cihaz ya da senin vereceğin bir değer gerektirir; kod değişikliği istemez. Yapılan değişiklikler `CHANGELOG.md`, sonraki ajanın devam edeceği durum `HERMES_HANDOFF.md` içindedir.

## 1. Değerler (senin kararın)

`.env` dosyasına şunları gir (değerleri sohbete koyma):

| Değişken | Ne yazılacak |
| --- | --- |
| `VITE_PUBLIC_SITE_URL` | Yayınlanacak HTTPS kök adresi (örn. `https://lisvela.com`) |
| `VITE_SUPPORT_EMAIL` | Destek e-posta adresi |
| `VITE_DATA_CONTROLLER` | Gizlilik metnindeki veri sorumlusu adı (kişi ya da şirket) |
| `VITE_GITHUB_URL` | Açık kaynak deposunun adresi, örn. `https://github.com/kullanici/lisvela` (isteğe bağlı) |

Bu üç değer girildikten sonra `npm.cmd run check:release` geçer ve `privacy.html` veri sorumlusu ile destek adresi otomatik dolar. Depo adresi girilirse üst menüde "Açık kaynak" bağlantısı görünür; adres yokken bağlantı gösterilmez.

## 2. Gerçek hesap testleri

**Google ile giriş**

1. Google Cloud konsolunda OAuth istemcisinin yetkili dönüş adreslerinde Supabase callback adresi olduğundan emin ol.
2. Proje test modundaysa test kullanıcı e-postalarını Google Cloud → Audience → Test users altına ekle.
3. `npm.cmd run dev` ile uygulamayı aç, "Google ile devam et"e bas ve gerçek bir Google hesabıyla oturum aç.
4. Genel yayından önce Google'ın marka/alan adı doğrulamasını ve "production" durumuna geçişi tamamla.

**Microsoft To Do aktarımı**

1. Gerçek Microsoft hesabıyla oturum aç.
2. Uygulamada "Microsoft To Do'dan içe aktar"a bas.
3. Listelerin, görevlerin, son tarihlerin, hatırlatmaların ve adımların geldiğini doğrula.
4. Aynı hesap için aktarımı ikinci kez çalıştır; tekrar oluşmasın, mevcut liste korunsun.
5. To Do'da `Turkey Standard Time` zaman dilimli bir görev oluştur ve aktarım saatinin doğru geldiğini doğrula.

## 3. Gerçek cihaz testleri

- Bir telefonda ve bir tablette (Android ve/veya iOS): giriş, davet kabul, To Do aktarımı, üyelik çıkarma ve bildirim izni akışını dene.
- PWA kurulumunun (telefon/tablet) çalıştığını doğrula.
- Windows makinede `release/Lisvela Setup 0.1.0.exe` paketini kur; OAuth girişinin sistem tarayıcısına aktığını ve `http://localhost:52741` dönüşünün çalıştığını doğrula. Makinede kurulu önceki kopya aynı sürüm numarasını taşıdığı için yeni paketle yeniden kur.

## 4. Windows kod imzalama

Bir kod imzalama sertifikası al ve imzalama bilgilerini sağla. Sertifika olmadan kurulum imzasız kalır ve Windows SmartScreen uyarısı gösterir. Seçenekler ve ayrıntılar `docs/kod-imzalama.md` içinde.

## 5. Yayın

Barındırma, Supabase, Microsoft Entra ve Google ayarları senin hesaplarını gerektirir; adımlar `docs/yayinlama.md` içinde.

## 6. Microsoft gizli anahtarı yenilemesi

Gizli anahtar 21 Haziran 2027'de sona eriyor. Azure portalında (Microsoft Entra ID → Uygulama kayıtları → Lisvela → Sertifikalar ve gizli anahtarlar) yeni bir gizli anahtar oluştur, yeni değeri Supabase panelinde Authentication → Providers → Azure ayarına gir, ardından eski anahtarı kaldır. Gizli anahtar değerini sohbete ya da dosyalara yazma.
