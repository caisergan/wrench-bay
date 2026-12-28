# Oynanış incelemesi: bulgular

Kaynak: kullanıcının "Gameplay design considerations" oturumu (MonoCode fa501400-9e1e-40fa-9fc0-d6919cd1f350), 2026-12-24. Metin aynen alındı.

---

Wrench Bay'in ilk 20 dakikası güçlü, asıl zayıflık sonrasında. **Oyun altı mekânı parayla satıyor, ama bu mekânların hiçbiri çalışmıyor.** Garaj da yaklaşık 25. dakikadan sonra oyuncuya neredeyse hiç iş bırakmıyor.

`dev` ile aynı commit'i inceledim. Oyunu tarayıcıda denedim, sonra gerçek yürüme hızında oynayan bir botla hızlandırılmış olarak çalıştırdım. Bot hiç tereddüt etmediği için süreleri alt sınır say.

## Zayıf noktalar, önem sırasıyla

### 1. Altı mekân satılıyor, ama içleri boş
- **Mekânlar:** Platinum Club, Rust & Gold Salvage, The Greasy Spoon, Bay Classics, Pump & Go ve Quick-Fit Express. İlk seviyeleri toplam 738 bin dolar.
- **Test:** Altısını da aldım. Hiçbirinde çalışan bir sistem yok, 10 dakikada kasalarına para girmedi.
- **En kötü örnek:** Platinum Club 60 bin dolar ve "big money" vaat ediyor. Satın alınca arsa bomboş kalıyor, çünkü `createVipHall()` boş bir grup döndürüyor (`src/models/buildings-home.js:2693`).
- **Oyun oyuncuyu oraya yönlendiriyor:** Üst karttaki sıradaki hedef "Next: Rust & Gold Salvage" oluyor. Feribot da bu mekânların hepsini şart koşuyor.

Aynı sorun daha küçük ölçekte başka yerlerde de var:
- Depodaki "Deep shelves" ve "Crew training" hiçbir şeyi değiştirmiyor.
- Garaj müdürü 25 bin dolar, ama bir işlevi yok.
- Lounge bahşiş vaat ediyor, ama bahşiş sistemi yapılmamış.

### 2. Otomasyon oyuncunun işini elinden alıyor
Bot valeyi 9. dakikada, son tamirciyi 21. dakikada aldı. Sonrasında garajda para toplamak dışında iş kalmadı:

(Burada oturumun kendi grafiği vardı: garajda oyuncunun boş kaldığı süre.)

Garaj tamamlanınca hiç kıpırdamayan oyuncu da aktif oyuncu kadar araba tamir ettiriyor: 20 dakikada 172 araba. Çekici ve boya atölyesi bu boşluğu bir süre doldurabilir, ama onlar da sonunda otomatikleşiyor.

### 3. Oyunun ikinci yarısında yeni içerik yok
Çalışan son mekân yükseltmesi 94. dakikada bitti. Feribot ise ancak 211. dakikada alınabildi. Aradaki sürede yalnızca sayısal yükseltmeler ve içi boş mekânlar kalıyor.

### 4. Başarısızlık riski çok düşük
- Bot, garaj ağırlıklı uzun testte 1.750 arabanın hiçbirinde gecikmedi.
- Yavaş oynayan bot %17 gecikti, ama cezası yalnızca bonusu ve seriyi kaybetmek.
- Seri çarpanı 10 arabada tavana ulaşıyor, sonrasında yeni bir hedef vermiyor.

### 5. Satın alma sırası pek fark yaratmıyor
Üç farklı stratejiyle garajı 18,6, 21,1 ve 21,7 dakikada bitirdim. Aynı anda satılan iki kilit de sabit bir sıradan geliyor. Oyuncu neyi alacağına değil, ne zaman alacağına karar veriyor.

### 6. Günlük görevler ilerlemeye uymuyor
- "Unlock 2 things" garaj bitince tamamlanamıyor, çünkü yalnızca garaj kilitlerini sayıyor.
- "Give 2 VIPs a perfect service", Platinum Club alınınca çıkıyor ve tamamlanamıyor.
- "Earn $500" ise geç oyunda saniyeler içinde bitiyor.

## Güçlü yanlar
- Çekirdek döngü net, ilk kilit 20 saniyede geliyor.
- İlk üç kilide kadar ok, oyuncuya sıradaki işi gösteriyor.
- Kasaba, bot için 9, yavaş bot için 26. dakikada açılıyor. Hedefin olan 15–20 dakika bu aralıkta.

## Önerdiğim sıra
1. Altı mekânı "Yakında" olarak işaretle. Onları feribot şartından ve sıradaki hedeften çıkar.
2. Etkisiz yükseltmeleri satıştan kaldır, iki imkânsız görevi düzelt.
3. İlk olarak Rust & Gold Salvage'ı yap. `TOWN.md` bu mekânı elle oynanacak şekilde tasarlıyor, yani 2. ve 3. sorunlara birlikte cevap verir.
4. Garaj tamamlandıktan sonra da oyuncunun katkısını ödüllendir. Örneğin personelin yapamadığı özel işler ekle.

Eğlence, kontrol hissi ve öğrenme kolaylığını bot ölçemez. Bunlar için oyunu hiç görmemiş birini izlemen gerekir.

İlk iki adım küçük ve oyuncunun parasını boşa harcamasını hemen önler. Onlarla başlayayım mı?
