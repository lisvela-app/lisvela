# Lisvela web yayını

## Hazırlık

1. Yayın adresini HTTPS olarak belirleyin. `.env` içinde `VITE_PUBLIC_SITE_URL`, `VITE_SUPPORT_EMAIL` ve `VITE_DATA_CONTROLLER` değerlerini doldurun.
2. Supabase URL ve anon/publishable anahtarını, Microsoft istemci kimliğini ve `VITE_AUTH_PROVIDERS=google,azure` ayarını doğrulayın. OAuth gizli anahtarları yalnızca sağlayıcı panellerinde kalmalıdır.
3. `npm.cmd ci`, `npm.cmd run check:release`, `npm.cmd run typecheck`, `npm.cmd run verify:db`, `npm.cmd run test:ui` ve `npm.cmd run build` komutlarını çalıştırın.

## Barındırma

`dist` klasörünün tamamını HTTPS sunan statik barındırmaya yükleyin. Cloudflare Pages ve Netlify, derlemenin oluşturduğu `_headers` dosyasını okuyabilir. Diğer barındırıcılarda bu başlıkları sunucu yapılandırmasına aktarın. `sw.js` önbelleğe alınmamalı, içerik özeti taşıyan `assets` dosyaları uzun süre önbelleklenebilir.

Windows kurulumu için önce `npm.cmd run package:windows` çalıştırın. Ardından `npm.cmd run build` web dağıtımına `release` içindeki sürümle eşleşen kurulum dosyasını ve SHA-256 bilgisini ekler. Barındırıcınız büyük dosyaları kabul etmiyorsa kurulum dosyasını uygun bir HTTPS dosya deposuna yükleyin, doğrudan indirme adresini `.env` içindeki `VITE_WINDOWS_DOWNLOAD_URL` alanına yazıp web derlemesini yeniden alın. Dosya deposu indirmeye izin vermeli ve dosyayı değiştirmeden sunmalıdır. Yeni sürümde adresi ve dosyayı birlikte güncelleyin.

Supabase Authentication URL Configuration içinde yayın adresini ve `/app.html` dönüşünü izin listesine ekleyin. Microsoft Entra SPA kaydına yayın adresindeki `/auth.html` yolunu ekleyin. Google ve Microsoft sağlayıcılarında Supabase callback adresinin kayıtlı olduğunu doğrulayın. Google’ın yayın ve marka doğrulama adımlarını tamamlayın.

## Yayın doğrulaması

Gerçek Google ve Microsoft hesaplarıyla giriş, To Do aktarımı, davet kabulü, üyelikten çıkarma ve iki hesap arasında canlı güncellemeyi deneyin. Telefon ve tablette PWA kurulumunu kontrol edin. Windows kurulumunu imzalama bilgileri için `docs/kod-imzalama.md` dosyasına bakın.
