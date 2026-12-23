# Ücretsiz GitHub yayın planı

## Hedef

Lisvela’yı kişisel Microsoft To Do kullanıcılarının bulabileceği, kurulumu anlaşılır ve katkıya açık bir proje olarak sunmak. Yıldız sayısı garanti edilemez.

## Masrafsız ilk yayın

1. GitHub’da herkese açık bir depo oluştur. MIT lisansını yayımlamadan önce gözden geçir. `.env`, kurulum dosyaları, kişisel hesap bilgileri ve gizli anahtarlar depoya girmemeli.
2. README’yi, ekran görüntüsünü, lisansı ve CI iş akışını yayımla. Depo açıklamasında Microsoft To Do migration ve family lists ifadelerini kullan. Konulara `typescript`, `microsoft-todo`, `electron`, `pwa`, `supabase`, `task-manager` ekle.
3. GitHub Pages ayarlarında kaynak olarak GitHub Actions seç. **Publish interactive showcase** iş akışını elle çalıştır. Bu sayfa yalnızca örnek verili tarayıcı demosunu sunar. Gerçek hesap girişi ve bulut paylaşımı içermez.
4. README’ye Pages adresini ekle. Demo üzerinden örnek aktarımı ve iki temsili hesapla paylaşımı dene.
5. Windows kurulumunu ayrı bir GitHub Release dosyası olarak eklemek isteğe bağlıdır. Mevcut paket imzasızdır ve Windows uyarısı gösterebilir. SHA-256 değerini sürüm notuna ekle. Kurulum dosyasını Git geçmişine koyma.

GitHub Free herkese açık depoları destekler. Standart GitHub-hosted Actions çalıştırıcıları herkese açık depolarda ücretsizdir. Ücretli büyük çalıştırıcıları seçme. [GitHub planları](https://docs.github.com/en/get-started/learning-about-github/githubs-plans) · [Actions ücretlendirmesi](https://docs.github.com/en/actions/concepts/billing-and-usage)

## Gerçek uygulama

Gerçek giriş ve aile paylaşımı için Supabase ve OAuth ayarları gerekir. Supabase Free sınırlıdır ve düşük etkinlikte proje duraklatılabilir. Ücretli plana geçme veya alan adı satın alma zorunluluğu yoktur. Herkese açık gerçek hizmet için ayrıca HTTPS barındırma ve sağlayıcı yapılandırması gerekir. GitHub Pages demosu bu hizmeti sağlamaz.

[Supabase fiyatlandırması](https://supabase.com/pricing) · [Ücretsiz proje duraklatma](https://supabase.com/docs/guides/platform/free-project-pausing) · [GitHub Pages sınırları](https://docs.github.com/en/enterprise-cloud@latest/pages/getting-started-with-github-pages/github-pages-limits)

## Tanıtım

- Gerçek ekran görüntüsünü ve kısa demo kaydını README’de göster.
- İlgili topluluklarda kurallara uyarak projeyi paylaş. Microsoft To Do geçişi ve aile listesi kullanımını somut bir örnekle anlat.
- Geri bildirimleri issue üzerinden topla. Yıldız ve denemek isteyen kişi sayılarını tarihleriyle kaydet.
- Microsoft’un 30 Haziran 2027 tarihi uygulamalar içindir. API ve eşitleme için ayrı takvimler vardır. [Microsoft rehberi](https://support.microsoft.com/en-us/planner/to-do-to-planner)
