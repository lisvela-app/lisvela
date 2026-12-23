# Lisvela

Değişiklik geçmişi [CHANGELOG.md](CHANGELOG.md), devam edecek ajan için durum ve kalan işler [HERMES_HANDOFF.md](HERMES_HANDOFF.md) içindedir. Elle yapılacak işler [yayın kontrol listesinde](docs/yayin-kontrol.md) listelenir.

Web yayın hazırlığı ve doğrulama adımları [yayınlama rehberinde](docs/yayinlama.md) bulunur.

Lisvela, Microsoft To Do listelerini içe aktaran ve aile üyeleriyle paylaşan TypeScript uygulamasıdır. Responsive web uygulaması telefon, tablet ve bilgisayarda çalışır. PWA olarak kurulabilir. Windows için Electron paketi hazırlanabilir.

## Yerel çalışma

Node.js 22.12+ kullanın.

```powershell
Copy-Item .env.example .env
npm.cmd install
npm.cmd run dev
```

`.env` içinde Supabase URL ve publishable/anon anahtarı ile Microsoft Entra uygulama kimliğini tanımlayın. Gizli anahtarları `VITE_` değişkenlerine koymayın. `VITE_PUBLIC_SITE_URL` yayınlanmış HTTPS site adresidir. `VITE_SUPPORT_EMAIL` destek adresi, `VITE_DATA_CONTROLLER` gizlilik metnindeki veri sorumlusu adıdır. `VITE_GITHUB_URL` açık kaynak deposunun adresidir; boşsa üst menüde "Açık kaynak" bağlantısı gösterilmez. Windows davet bağlantıları site adresini kullanır.

- `/` tanıtım sitesi
- `/app.html` uygulama
- `/auth.html` Microsoft To Do bağlantısının yönlendirme sayfası

## Kimlik doğrulama

Uygulama Google ve Microsoft ile OAuth girişini kullanabilir. Apple girişi varsayılan olarak kapalıdır. Parola formu bulunmaz. Sağlayıcılar Supabase panelinde ayrıca yapılandırılmalıdır.

1. Supabase SQL Editor içinde `supabase/migrations` dosyalarını sırasıyla çalıştırın. Mevcut projeye yalnızca henüz uygulanmamış geçişleri uygulayın.
2. Authentication → Providers altında ilgili Google, Azure ve Apple sağlayıcılarını kendi OAuth istemci bilgileriyle yapılandırın. Her sağlayıcının gösterdiği Supabase callback adresini sağlayıcının konsoluna ekleyin.
3. Authentication → URL Configuration altında HTTPS uygulama adresini ve `/app.html` dönüş adreslerini izin listesine ekleyin. Windows için `http://localhost:52741/oauth-callback` adresini de ekleyin.
4. Google projesi test modundaysa test kullanıcılarını ekleyin. Genel yayından önce Google’ın gerekli marka ve alan adı doğrulamalarını tamamlayın. Apple için uygun Apple Developer ve Services ID yapılandırması gerekir.
5. Microsoft To Do aktarımı için Entra kaydı kişisel hesapları desteklemeli, Microsoft Graph delegated `Tasks.Read` içermelidir. Web SPA için her ortamın `/auth.html` adresini kaydedin. Windows MSAL Node akışı için Desktop platformuna `http://localhost` yönlendirmesini ekleyin.

Microsoft ile Lisvela oturumu açmak ve To Do verisini içe aktarmak ayrı işlemlerdir. İçe aktarma bir defalık kopyadır.

## Web ve PWA

```powershell
npm.cmd run build
npm.cmd run preview
```

`dist` klasörünü HTTPS sunan statik bir barındırıcıya yükleyin. Ana sayfa, uygulama, yönlendirme, manifest, service worker ve assets dosyalarını birlikte yayınlayın. Service worker yalnızca uygulama kabuğunu önbelleğe alır. Liste verileri çevrimdışı saklanmaz.

## Windows

```powershell
npm.cmd run desktop
npm.cmd run package:windows
```

NSIS kurulum dosyası `release` altında oluşur. Paketleme, açılmış uygulamayı geçici bir klasörde üretir, kurulum dosyasını `release` altına kopyalar ve paketlenmiş uygulamanın açılış testini çalıştırır. Uygulama yalnızca yerel bağlantıdan içerik sunar ve OAuth girişini sistem tarayıcısına açar. Yerel 52741 bağlantı noktası gerekir. Üretim dağıtımından önce Windows kod imzalama sertifikası yapılandırılmalıdır. İmzasız kurulum Windows uyarısı gösterebilir.

## Doğrulama

```powershell
npm.cmd run verify
npm.cmd run verify:live
```

`verify`, canlı veriye dokunmadan tüm yerel kontrolleri çalıştırır: tip denetimi, saat dilimi ve eşzamanlılık testleri, yerel veritabanı, arayüz, indirme sayfası ve Windows kimlik doğrulama testleri. Paketlenmiş Windows uygulamasının açılış testi `package:windows` sırasında yapılır.

Canlı test yalnızca geçici test hesaplarıyla çalışır. Kurulum ve sonuçlar [RLS test raporunda](docs/rls-test.md) yer alır. Canlı test için ortam değişkenlerini hazırlayın. Test hesaplarını sonunda kaldırın.

Kod yapısı ve veri akışı için [mimari belgesine](docs/mimari.md) bakın.

Supabase Postgres Changes DELETE olaylarında RLS uygulamaz. Bu proje INSERT ve UPDATE yayınlar. Silme olayları abonelere iletilmez. Üyelik kaldırma yalnızca liste sahibine açık `remove_member` RPC’si ile yapılır.

## Yayın öncesi

- Alan adı, destek adresi, veri sorumlusu ve OAuth sağlayıcı bilgilerini yapılandırın. `npm.cmd run check:release` bu değerleri denetler.
- Gerçek cihazlarda giriş, davet, To Do aktarımı ve üyelik kaldırmayı doğrulayın.
- Windows paketini imzalayın ([kod imzalama planı](docs/kod-imzalama.md)) ve yayın öncesi bağımlılık denetimi yapın.

Elle yapılacak adımların tam listesi [yayın kontrol listesinde](docs/yayin-kontrol.md) topludur.
