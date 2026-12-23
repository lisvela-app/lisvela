# Yerel örnek demo

`npm.cmd run dev` komutundan sonra http://localhost:5173/demo.html adresini açın.

1. Birinci kişi olarak örnek To Do listesini aktarın.
2. Davet oluşturun ve bağlantıyı yeni sekmede açın.
3. İkinci kişi olarak daveti kabul edin.
4. Her iki sekmede görev ve adımları değiştirin. Değişiklikler kısa süre içinde diğer sekmede görünür.

Bu demo örnek verileri yerel PostgreSQL üzerinde işler. Temsili hesaplar kullanır ve gerçek Microsoft veya Supabase oturumu açmaz. Sunucu yeniden başladığında örnek veriler silinir. Gerçek entegrasyon için README içindeki kurulum gerekir.

`npm.cmd run verify:db` komutu örnek hesaplarla RLS, davet, tekrar içe aktarma ve sürüm kontrolünü doğrular. Supabase Realtime ve Microsoft OAuth bu yerel doğrulamaya dahil değildir.
