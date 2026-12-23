# Lisvela devam notu

Bu dosya sonraki ajanın devam edeceği durumu içerir. Yapılan değişiklikler `CHANGELOG.md`, elle yapılacak işler `docs/yayin-kontrol.md` içindedir.

Proje kökü: Bu dosyanın bulunduğu depo.

Kullanıcı Lisvela'yı Microsoft To Do listelerini taşıyan, aileyle paylaşılabilen bir ürüne dönüştürüyor. TypeScript web/PWA ve Electron Windows uygulaması var. Kullanıcı yalnızca elle gereken adımlarda yardımcı olmak istiyor. Türkçe iletişim kur.

## Hazır olanlar

- Marka ve responsive tanıtım sitesi ile uygulama ekranı
- Liste, görev, adım, son tarih, uygulama açıkken hatırlatma
- Davet bağlantısı, üyelik yönetimi, Supabase RLS ve Realtime
- Microsoft Graph Tasks.Read ile To Do aktarımı
- Google ve Microsoft OAuth yapılandırması; Apple kapalı
- Microsoft gerçek hesapla giriş testi başarılı. Kişisel kiracı kimliği Supabase'de düzeltildi.
- Microsoft gizli anahtarı 21 Haziran 2027'de bitiyor. 22 Mayıs ve 14 Haziran 2027 için iki hatırlatma 23 Aralık 2026'da yeniden kuruldu.
- Gizlilik metni saklama süreleriyle tamamlandı; veri sorumlusu adı `VITE_DATA_CONTROLLER`, destek adresi `VITE_SUPPORT_EMAIL` ile .env'den dolar. `check:release` site adresi, e-posta ve veri sorumlusuna bakar.
- Görevler eklenme sırasına göre listelenir (`created_at`); içe aktarma da kaynak sırasını korur. İngilizce Supabase/RPC hataları Türkçeye çevrilir (`friendlyMessage`).
- Saatli son tarihler içe aktarımda UTC anına çevrilir (`normalizeDue`); To Do'dan gelen saat içermeyen son tarihler takvim günüyle saklanır ve saat gösterilmez (`dueView`). Eski aktarımlar gece yarısı anından tanınır.
- İçe aktarma adımları dört paralel istekle okunur (`mapLimit`) ve ilerleme gösterilir.
- Hatırlatması olan görevlerde hatırlatma kart üzerinde görünür. Telefonda liste seçenekleri (adlandır, üyeler, sil) "⋯" menüsündedir; tablet ve bilgisayarda düğmeler açıkta kalır.
- İçe aktar düğmesi düz bir indirme ikonu kullanır. Tanıtım sitesinin ana butonu "Tarayıcıda kullan"dır; üst menüdeki "Açık kaynak" bağlantısı `VITE_GITHUB_URL` doluysa görünür.
- Windows paketlemesi açılmış uygulamayı geçici klasörde üretir, kurulum dosyasını `release` altına kopyalar ve açılış testini çalıştırır.
- Elle yapılacak adımlar `docs/yayin-kontrol.md` dosyasında toplu; kod imzalama planı `docs/kod-imzalama.md` içinde.
- Güncel ekran görüntüleri `release/screenshots` altında ve aynı klasördeki `capture.mjs` ile yeniden üretilebilir. Site görüntüleri üretim derlemesinden, uygulama görüntüleri sahte Supabase bağlantısı ve örnek verilerden alınır. Klasör Git'e girmez.

## Doğrulama

### Son değişiklikler

- Kullanıcı MIT lisanslı herkese açık yayını onayladı. [GitHub deposu](https://github.com/Enard52/lisvela) ve [Pages demosu](https://enard52.github.io/lisvela/) yayımlandı. CI, Pages ve canlı demo tarayıcı testi geçti.
- Yerel `main` dalı `origin/main` ile bağlı. Önceki geçmiş yalnızca yerel `backup/pre-github-publication` dalında korunuyor. Bu dalı yayımlamayın. Yayın öncesi dosya taraması `node scripts/audit-public.mjs` ile çalışır.
- `showcase/` iki dilli, tarayıcı içi örnek demodur. GitHub Pages iş akışı yalnızca elle başlatılır. `npm run verify` tüm yerel testlerle birlikte demo testini de geçti. Gerçek bulut paylaşımı ve OAuth bu demoya dahil değildir.
- Ücretsiz yayın adımları `docs/github-yayin.md` içinde. Bu oturumda GitHub’a dosya gönderilmedi ve ücretli hizmet açılmadı.
- Ekran görüntüsündeki `redirect_uri_not_supported` hatası MSAL Node’un etkileşimli isteğine verilen `redirectUri` kaldırılarak düzeltildi. Ortak istek üretimi `desktop/microsoft-auth.cjs` içinde. MSAL kendi dinamik localhost dönüş adresini kullanır. Entra masaüstü kaydında `http://localhost` bulunmalı.
- To Do aktarım düğmesi, site alt bölümü ve Lisvela’ya ait giriş dönüş/bekleme ekranları yenilendi. Sağlayıcıların kendi giriş ekranları sağlayıcı tarafından yönetilir.
- Türkçe slogan ana sayfa, gizlilik ve demoda düzeltildi. Kurulum doğrulama bölümü SHA-256 karşılaştırma açıklaması, PowerShell komutu ve kopyalama düğmeleri içerir.
- `npm run typecheck`, `npm run test:desktop-auth`, `npm run test:ui`, `npm run test:downloads`, `npm run build` ve paket açılış testi başarılı. `release/Lisvela Setup 0.1.0.exe` yeniden üretildi. Paket dijital imzasız.
- Gerçek Microsoft hesabıyla yeni Windows paketinde To Do aktarımı henüz yeniden denenmedi. Otomatik test gerçek sağlayıcı oturumunu doğrulamaz. Kullanıcıya yalnızca bu hesap gerektiren adımı bildirin. Canlı veritabanında değişiklik yapılmadı.

23 Aralık 2026'da `npm run verify` (tip denetimi, saat dilimi, eşzamanlılık, yerel veritabanı, arayüz, indirme sayfası, Windows kimlik doğrulama), `build`, `package:windows` ve paket açılış testi başarılı. Canlıda Google ve Microsoft yönlendirme zincirleri doğrulandı (uygulama → Supabase → sağlayıcı oturum ekranı). Canlı RLS denemeleri önceki aşamada yapıldı. 005 ve 006 geçişleri canlı Supabase'e uygulandı. Bu oturumda veritabanı geçişi eklenmedi.

Aynı gün yapılan ikinci turda içe aktar düğmesinin simgesi, sitedeki ana buton, üst menüdeki açık kaynak bağlantısı, telefon liste menüsü, tablet hizası, tarih gösterimi, hatırlatma satırı ve SmartScreen açıklaması değiştirildi. `npm run verify`, `capture:hero`, `package:windows` (paket açılış testi dahil) ve `build` yeniden çalıştırıldı ve geçti; `release/Lisvela Setup 0.1.0.exe` ile `dist` yeniden üretildi, ekran görüntüleri yenilendi. Gerçek hesapla giriş ve To Do aktarımı yine denenmedi; canlı veritabanına dokunulmadı.

## Kalan işler

Aşağıdaki liste durum özetidir; elle yapılacak adımların tamamı `docs/yayin-kontrol.md` içindedir.

1. Google ile tam giriş testi — gerçek Google hesabı gerekiyor. Yönlendirme zinciri doğrulandı; oturum açma adımı tamamlanmadı.
2. Microsoft To Do aktarımını güncel Windows kurulumuyla gerçek hesapta doğrula — MSAL dönüş adresi düzeltildi, gerçek oturum henüz denenmedi. Makinede kurulu önceki kopya aynı sürüm numarasını taşıdığı için yeni paketle yeniden kurulmalı.
3. HTTPS alan adı + destek e-postası + veri sorumlusu adı — kullanıcı karar verince `.env`'e girilecek. `check:release` şu an bu üç değer eksik olduğu için geçmiyor (beklenen).
4. Gerçek telefon/tablet testleri ve Windows kod imzalama — adımlar `docs/yayin-kontrol.md` ve `docs/kod-imzalama.md` içinde.
5. Hatırlatmalar uygulama açıkken çalışır. Arka plan push henüz yok.
6. Windows paketlemesi geçici klasörde çalışır. Eski açılmış paket klasörleri varsa kurulum dosyasını etkilemez.
7. GitHub deposu henüz açılmadı. Açılınca adresi `.env` içindeki `VITE_GITHUB_URL` alanına girmek gerekir; yol haritasındaki yıldız hedefi için üst menüdeki "Açık kaynak" bağlantısı bu adresten gelir.

## Güvenlik

.env dosyasındaki değerleri ve OAuth gizli anahtarlarını sohbete veya Git'e koyma. Canlı veriye zarar verecek işlemler yapma. RLS kurallarını koru. Yayın veya ücretli hizmetler için kullanıcı onayı al. Mevcut kodu ve README'yi inceleyerek devam et.
