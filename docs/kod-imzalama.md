# Windows kod imzalama planı

Windows NSIS kurulum dosyası şu an imzasız. İmzasız kurulum ilk çalıştırmada Windows SmartScreen uyarısı gösterir ve bazı kurumsal politikalar altında engellenir. Gerçek dağıtımdan önce bir kod imzalama sertifikasıyla imzalamak gerekir.

## Sertifika nasıl alınır

Kod imzalama için kişi ya da kuruluş doğrulaması içeren bir sertifika gerekir:

- **Azure Trusted Signing** — Microsoft'un bulut tabanlı imzalama hizmeti. Donanım anahtarı yönetimi olmadan imzalar; küçük projeler için kolay başlangıç.
- **OV (Organisation Validation)** sertifikası — bir sertifika satıcısından (ör. Sectigo, DigiCert) alınır. Kişiye bağlıysa OV "Individual" türü gerekebilir.
- **EV (Extended Validation)** sertifikası — anında SmartScreen itibarı için; ancak bir ABD-ya da AB-tabanlı tüzel kişilik ister. Tek kişilik projede zorunlu değil.

## Sertifika alındıktan sonra

`electron-builder.yml` içindeki `win` bölümüne sertifika bilgileri eklenir. Azure Trusted Signing kullanılıyorsa `azureSignOptions` bloğu, yerel `.pfx` dosyası kullanılıyorsa `certificateFile` ve çevre değişkenlerinden okunan parola kullanılır. Parola değerini asla `electron-builder.yml` veya `.env` içine düz metin koyma; imza makinesindeki güvenli bir ortam değişkeninden al.

İmzalı kurulum dosyası `release` altında oluşur ve SmartScreen uyarısı zamanla kaybolur ya da hiç görünmez.

## Bu dosyanın hazırlık durumu

Bu plan hazır; tek eksik, senin alacağın sertifika ve sağlayacağın imzalama bilgisi. Sertifika bilgisi gelmeden `electron-builder.yml` değiştirilmez (doğru anahtar olmadan imza çağrısı eklemek yapıyı bozar).
