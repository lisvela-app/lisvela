# Sürüm geçmişi

Bu dosya yapılan değişiklikleri içerir. Sonraki ajanın devam edeceği durum `HERMES_HANDOFF.md`, elle yapılacak işler `docs/yayin-kontrol.md` içindedir.

## Henüz yayımlanmadı

- GitHub deposu ve örnek verili Pages demosu yayımlandı. CI ve canlı demo tarayıcı testi geçti.
- GitHub sunumu için İngilizce ana sayfa, Türkçe rehber, MIT lisansı, katkı rehberi ve sorun şablonları hazırlandı.
- Hesap gerektirmeyen iki dilli tarayıcı demosu ve yalnızca elle başlatılan GitHub Pages yayın iş akışı eklendi. Demo gerçek bulut bağlantısı kullanmaz.
- Tanıtım demosu mobil görünüm, dil ve paylaşım simülasyonu için otomatik test kapsamına alındı.
- Windows To Do bağlantısında MSAL Node isteğinden desteklenmeyen `redirectUri` kaldırıldı. MSAL yerel dönüş adresini kendisi oluşturur.
- Windows kimlik doğrulama hataları Türkçe ve anlaşılır gösterilir. Lisvela’ya ait OAuth dönüş ve bekleme ekranları markayla düzenlendi.
- Microsoft To Do içe aktarma düğmesi ve sitenin alt bölümü yenilendi.
- Türkçe sayfalardaki İngilizce slogan düzeltildi.
- Kurulum doğrulamasına SHA-256 açıklaması, PowerShell komutu ve kopyalama düğmeleri eklendi. Dijital imza durumu ayrıca gösterilir.
- Masaüstü giriş regresyonu ve indirme sayfası testleri güncellendi. Windows kurulum paketi yeniden oluşturuldu ve açılış testi geçti.
- İçe aktar düğmesindeki Microsoft To Do benzeri simge kaldırıldı; düz bir indirme ikonu kullanılıyor.
- Tanıtım sitesinin ana butonu "Tarayıcıda kullan" oldu; Windows indirme ikinci sırada.
- Üst menüye "Açık kaynak" bağlantısı eklendi. Bağlantı `VITE_GITHUB_URL` doluysa görünür.
- Telefonda çalışma alanı başlığı küçültüldü; listeyi adlandırma, üyeler ve silme "⋯" menüsüne alındı.
- Tablet'te "Listelerim" başlığı ve içe aktar düğmesi sola hizalandı.
- To Do'dan gelen saat içermeyen son tarihler yalnızca tarih olarak gösteriliyor; daha önce aktarılanlar da tanınıyor.
- Hatırlatması olan görevlerde hatırlatma kart üzerinde görünüyor.
- İmzasız Windows kurulumunun yanına SmartScreen uyarısında ne yapılacağı eklendi.
- Arayüz, indirme sayfası ve saat dilimi testleri yeni davranışları kapsıyor.

## 0.1.0

İlk sürüm.

- Microsoft To Do listelerini, görevlerini ve adımlarını tek tıkla içe aktarma
- Aileyle paylaşım: tek kullanımlık, 7 gün geçerli davet bağlantıları
- Liste, görev, adım, son tarih ve uygulama açıkken hatırlatma
- Google ve Microsoft OAuth girişi (Apple kapalı)
- Supabase RLS ile sahiplik ve üyelik güvenliği; Realtime eşzamanlama
- Telefon, tablet ve bilgisayarda çalışan responsive web uygulaması + PWA
- Electron tabanlı Windows uygulaması (NSIS kurulum)
- Otomatik doğrulama: yerel veritabanı (RLS, davet, içe aktarma), arayüz (Playwright), canlı RLS
- Son tarihler içe aktarımda UTC anına çevrilir; Windows ve IANA saat dilimleri her cihazda aynı anı gösterir
- İçe aktarma adımları dört paralel istekle okunur ve ilerleme gösterilir
- Üretim derlemesinde kırık örnek demo bağlantısı gösterilmez
- Windows paketlemesi kilitli klasörlerden etkilenmez; açılış testi paketleme sırasında çalışır
- Tüm yerel kontroller için `npm run verify`
