// The listening page (listen.html). Uses the game's own player and files; ignores the game's sound setting on purpose.
import { createPlayer } from '/src/audio/player.js';
import { kindOf } from '/src/audio/sounds.js';
import { createLive } from '/src/audio/live.js';
import { playOld } from './old.js';

const TEST = new URLSearchParams(location.search).has('soundtest'), log = [], OLD_UP = 8;      // dB: the old sounds were made much quieter
const $ = (s, el = document) => el.querySelector(s), say = (t) => { $('#state').textContent = t; };

// what one tap plays: [seconds, game name, what is known about the cause], ...; both sides get the same list, the old side ignores the rest
const row = (n, step, name, x = () => ({})) => Array.from({ length: n }, (_, i) => [i * step, name, x(i)]);
let streak = 0;
const GROUPS = [
  ['Yeni eklenenler (S4)', [
    ['Lokanta: tabak hazır', 'Tezgâhtaki zil, hep aynı zil', () => row(3, 1.1, 'plate-up'), true],
    ['Dört tabak, dört misafir', 'Tepsiye alırken bir basamak yukarı, masaya koyarken yine. Her misafirden iki küçük bozukluk', () => [...row(4, 0.24, 'plate-take', (i) => ({ row: i + 1 })), ...row(4, 0.62, 'plate-down', (i) => ({ row: i + 1 })).map(([t, n, x]) => [t + 1.8, n, x]), ...row(4, 0.62, 'tip', (i) => ({ run: i })).map(([t, n, x]) => [t + 2.15, n, x])], true],
    ['Teras alkışlıyor', 'Dört tabak, hatasız', () => [[0, 'terrace-clap']], true], ['Teras dolu', 'Hafif sohbet, çatal ve tabak', () => [[0, '~terrace', { sec: 9 }]], true],
    ['Ekibe öğle yemeği', 'Üç kutu masaya, kapak açılır, sonunda doyan biri', () => [...row(3, 0.3, 'lunch-table', (i) => ({ run: i })), [1.7, 'lunch-open'], [3.1, 'lunch-done'], [4.6, 'lunch-done']], true],
    ['Benzin: tam rakamda bırakmak', 'Tabanca, depo doldukça incelen ses, “tak” ve iki nota', () => tank(4.4, 0.92, [[5.5, 'pump-perfect', { row: 1 }], [6.6, 'pump-nozzle']]), true],
    ['Benzin: tabanca kendisi attı', 'Yalnızca “tak”', () => tank(5, 1, [[6.1, 'pump-stop'], [7.2, 'pump-nozzle']]), true],
    ['Arka arkaya tam rakam', 'Sekize kadar bir basamak çıkar', () => row(8, 0.9, 'pump-perfect', (i) => ({ row: i + 1 })), true], ['Çatıdaki küre yanıyor', 'Neon tıkırdar, sonra ışık gelir', () => [[0, 'globe-on']], true],
    ['Pit stop başlıyor', 'İki yumuşak bip, sonra parlak bir bip', () => [[0, 'pit-ready'], [1.8, 'pit-go']], true],
    ['Bir tekerlek değişiyor', 'Tabanca, çıkar, yere at, yenisini tak, tabanca', () => [[0, 'pit-gun'], [0.85, 'wheel-off'], [1.5, 'wheel-drop'], [2.7, 'wheel-on'], [3.1, 'pit-gun']], true],
    ['Bronz, gümüş, altın', 'Aynı akor, her seferinde daha geniş', () => row(3, 2.6, 'pit-done', (i) => ({ band: i + 1 })), true], ['Altın ve yeni rekor', '', () => [[0, 'pit-done', { band: 3 }], [0, 'pit-record']], true],
    ['Otobüs', 'Durur, kapı açılır; kapı kapanır, kalkar', () => [[0, 'bus-stop'], [2.6, 'bus-go']], true], ['Sokaktan geçen arabalar', 'Yalnızca lastikler: küçük, orta, büyük', () => ['small', 'mid', 'big'].map((k, i) => [i * 3, '=pass', { sec: 2.8, id: 'car_by_' + k }]), true],
    ['Vapur yanaşıyor', 'Uzakta düdük, halat ve lastik', () => [[0, 'ferry-in']], true],
    ['Balık tuttun', 'Atış, bekleyiş, iki kısa dalış, çekiş, makara, balık', () => fish([['fish-out'], ['catch-new', 1.1]], (u) => 0.45 + 0.35 * Math.sin(u * 12)), true], ['Balık kaçtı', 'Makara gitgide zorlanır', () => fish([['fish-away']], (u) => u), true],
    ['Şamandıra daldı', 'Önce iki ürkek dokunuş, sonra gerçek ısırık. Gözün kapalıyken fark ediyor musun?', () => [[0, 'float-dip', { shy: true }], [1.1, 'float-dip', { shy: true }], [2.4, 'float-dip']], true], ['Altın balık', '', () => [[0, 'fish-out'], [1.1, 'catch-gold']], true], ['Eski bir çizme', '', () => [[0, 'fish-out'], [1.1, 'catch-odd']], true],
    ['Zamana karşı: başla', 'Üç kısa, bir uzun', () => [...row(3, 1, 'trial-light'), [3, 'trial-go']], true], ['Hayalet araba geçiyor', 'Motoru yok', () => [[0, 'ghost-by']], true], ['Bitiş çizgisi ve madalyalar', 'Bronz, gümüş, altın', () => row(3, 3, 'trial-lap').flatMap(([t, n], i) => [[t, n], [t + 0.5, 'trial-medal', { band: i + 1 }]]), true], ['Yeni en iyi süre', '', () => [[0, 'trial-lap'], [0.5, 'trial-medal', { band: 3 }], [0.5, 'trial-record']], true],
    ['Garaj kedisi: miyavlama', 'Altı değişik miyav', () => row(6, 1.4, 'cat-meow'), true], ['Seni selamlıyor', '', () => row(3, 1, 'cat-chirp'), true], ['Mırlıyor', 'Telefonun hoparlöründen de duyuluyor mu?', () => [[0, '=cat-purr', { sec: 8 }]], true],
    ['Mama yiyor', '', () => row(9, 0.42, 'cat-eat'), true], ['Zıplayıp iniyor', '', () => [[0, 'cat-jump'], [0.5, 'cat-land'], [1.8, 'cat-jump'], [2.3, 'cat-land']], true], ['Sana bozukluk getirdi', '', () => [[0, 'cat-coin']], true], ['Esniyor', '', () => row(2, 1.8, 'cat-yawn'), true],
  ]],
  ['Önceki eklenenler (S3)', [
    ['Tam zamanında bırakma', 'En sık duyacağın ses. Arka arkaya tutturdukça bir basamak çıkar', () => row(9, 0.8, 'perfect-turn', (i) => ({ row: i + 1 })), true],
    ['Tek bir tam zamanında', '', () => [[0, 'perfect-turn', { row: 1 }]], true],
    ['Deneme sürüşü başlıyor', 'Kahve tavana konur', () => [[0, 'drive-go']], true],
    ['Kapılardan geçmek', 'Yedi kapı küçük bir ezgi çalar, eve varınca tamamlanır', () => [...row(7, 0.55, 'gate-pass', (i) => ({ gate: i, of: 7 })), [4.3, 'drive-perfect']], true],
    ['Bir kapıyı kaçırınca', 'Ezgide bir boşluk kalır', () => [0, 1, 3, 4, 5, 6].map((g) => [g * 0.55, 'gate-pass', { gate: g, of: 7 }]), true],
    ['Duba devrildi', '', () => [[0, 'cone'], [0.02, 'coffee-spill']], true], ['Sert fren', 'Lastikler ciyaklar, kahve dökülür', () => [[0, 'tyre-squeal'], [0.02, 'coffee-spill']], true],
    ['Kahve döküldü', '', () => row(3, 1, 'coffee-spill'), true], ['Son damla', 'Bardakta dökülecek pek bir şey kalmadı', () => [[0, 'coffee-drip']], true],
    ['Sürüş bitti', '', () => [[0, 'drive-done']], true], ['Kusursuz sürüş', '', () => [[0, 'drive-perfect']], true],
    ['Ünlü biri geliyor', 'Korna, sonra fısıltılar', () => [[0, 'offer', { kind: 'van' }], [0.01, 'star-arrives']], true],
    ['Bir durak tamam', 'Tamir, boya, yıkama: her biri bir basamak yukarıda', () => row(3, 1.3, 'step-done', (i) => ({ step: i + 1 })), true],
    ['Ünlü müşteri mutlu', 'Fanfar, alkış ve imzalı fotoğraf', () => [[0, 'star-done'], [0.01, 'photo']], true], ['Fotoğraf', 'Kâğıt, deklanşör, flaş', () => [[0, 'photo']], true],
    ['Flame Rod gaza basıyor', 'Kendi motoru, sekiz borudan ateş, sonra patlamalar', () => [[0, '~engine', { type: 'hotrod', revs: [0.8, 2.6], sec: 5.4 }], ...[0.8, 2.6].flatMap((t) => [[t, 'flame-rev'], [t + 0.74, 'flame-pop', { run: 0 }], [t + 0.88, 'flame-pop', { run: 1 }], [t + 1.03, 'flame-pop', { run: 2 }]])], true],
    ['Gazı bırakınca patlamalar', '', () => [0, 0.14, 1.4, 1.52, 1.68].map((t, i) => [t, 'flame-pop', { run: i % 2 }]), true],
    ['Kulübe araba geldi', 'Yumuşak iki nota', () => [[0, 'club-arrive']], true], ['Kulüpte flaş', '', () => row(2, 1.1, 'club-flash'), true],
    ['Üç yıldız', 'Tek bir akorun üç basamağı', () => row(3, 1.1, 'star-fill', (i) => ({ n: i + 1 })), true], ['Yıldız çatladı', 'Üzücü ama ceza değil', () => [[0, 'star-crack']], true],
    ['Bezle parlatmak', 'Gıcırdamaz', () => row(14, 0.28, 'polish-wipe'), true], ['Tek turda dört yan', 'Bezden sonra geniş bir parıltı', () => [...row(5, 0.28, 'polish-wipe'), [1.5, 'polish-sweep']], true],
    ['Üç yıldızla uğurlama', '', () => [[0, 'club-goodbye']], true], ['Kulübün salonu', 'Uzak sesler, arada kadehler', () => [[0, '~club-room', { sec: 9 }]], true],
  ]],
  ['Düğmeler', [
    ['Düğme', 'Basınca ve bırakınca', () => [[0, 'click'], [0.13, 'clickUp'], [0.7, 'click'], [0.83, 'clickUp']]],
    ['Basılı tutup satın alma', 'Yay kurulur gibi yükselir', () => [...row(4, 0.17, 'charge', (i) => ({ run: i })), [0.72, 'upgrade']]],
    ['Geliştirme alındı', '', () => [[0, 'upgrade']]],
    ['Yeni şey açıldı', 'Oyunun en büyük sesi', () => [[0, 'unlock']]],
    ['Olmaz', '', () => [[0, 'error']]],
  ]],
  ['Parça ve para', [
    ['Lastikleri kucaklama', 'Kucağın doldukça nota çıkar', () => row(5, 0.16, 'pickup', (i) => ({ part: 'tire', count: i + 1 }))],
    ['Karışık parça alma', 'Yağ, akü, motor, boya', () => ['oil', 'battery', 'engine', 'paint'].map((part, i) => [i * 0.4, 'pickup', { part, count: i + 1 }])],
    ['Parçayı arabaya koyma', 'Lastik, akü, motor', () => ['tire', 'battery', 'engine'].map((part, i) => [i * 0.5, 'drop', { part }])],
    ['Yere para dökülmesi', '', () => row(8, 0.09, 'coin', (i) => ({ run: i }))],
    ['Para toplama', 'Arka arkaya üç deste', () => row(3, 0.55, 'cash', (i) => ({ run: i }))],
    ['Ödeme alanı', 'Halka doldukça yükselir', () => [...row(19, 0.072, 'pay', (i) => ({ run: i, progress: i / 18 })), [1.45, 'unlock']]],
  ]],
  ['Tamirler', [
    ['Lastik', 'Havalı somun sökücü', () => work('tire')], ['Yağ', 'Şişeden dökülüş', () => work('oil')], ['Akü', 'Maşa, kıvılcım, küçük anahtar', () => work('battery')],
    ['Motor', 'Cırcır ve oturan cıvata', () => work('engine')], ['Boya', 'Sprey kutusu', () => work('paint')],
    ['Araba bitti', 'Her basışta seri bir artar', () => [[0, 'done', { streak: streak++ % 11 }]]],
    ['Lift', 'Yukarı, sonra aşağı', () => [[0, 'lift', {}], [1.5, 'lift', { down: true }]]],
    ['Arabayı lifte sokma', '', () => [[0, 'drop', { capture: true }]]],
  ]],
  ['Arabalar', [
    ...[['compact', 'Küçük araba'], ['sedan', 'Sedan'], ['van', 'Minibüs'], ['sports', 'Spor araba']].map(([kind, n]) => [`${n}: korna`, '', () => [[0, 'honk', { kind }], [1, 'honk', { kind }]]]),
    ...[['compact', 'Küçük araba'], ['sedan', 'Sedan'], ['van', 'Minibüs'], ['sports', 'Spor araba']].map(([kind, n]) => [`${n}: marş`, '', () => [[0, 'engine', { kind }]]]),
  ]],
  ['Adımlar ve garaj', [
    ['Garajda yürümek', 'Beton', () => row(14, 0.174, 'step', () => ({ ground: 'concrete' })), true],
    ['Yolda yürümek', 'Asfalt', () => row(14, 0.174, 'step', () => ({ ground: 'asphalt' })), true],
    ['Garajın havası', 'Çok hafif, kulaklıkla daha belli', () => [[0, '~hall', { sec: 8 }]], true],
  ]],
  // ---- second part: the rest of the town
  ['Haberler ve ödüller', [
    ['Bir dükkân seni çağırıyor', 'Dükkân zili, iki nota aşağı', () => [[0, 'call']]],
    ['Ün seviyesi', '', () => [[0, 'fame']]],
    ['Hızlı kurtarma', '', () => [[0, 'perfect']]],
    ['Dönüşte toplanan ilk para', 'Bozuklar ve yazarkasa', () => [[0, 'homecoming']]],
    ['Araba yıkama parası', '', () => [[0, 'coins']]],
    ['Yolda kalan biri var', 'Telsiz', () => [[0, 'radio']]],
    ['Vapur kalkıyor', '', () => [[0, 'ferry']]],
  ]],
  ['Eller, kapılar, makineler', [
    ['Çöp kutusu', 'Fazla parçalar', () => row(2, 0.9, 'trash')],
    ['İnşaat', 'Çekiç ve el testeresi', () => row(5, 0.9, 'build')],
    ['Kasabanın kapısı', 'Zincir, sürgü, menteşe', () => [[0, 'gate']]],
    ['Çekicinin vinci', 'İndirir, sonra kaldırır', () => [[0, 'winch', { up: false }], [1.4, 'winch', { up: true }]]],
    ['Boya kabini kapıları', 'Kapanır, açılır, sonra küçük sürgülü kapı', () => [[0, 'boothShut'], [1.9, 'boothOpen'], [3.4, 'slideDoor']]],
    ['Boya tulumu', 'Giyer, sonra çıkarır', () => [[0, 'suitUp'], [1.6, 'suitOff']]],
    ['Boya tabancası', 'Boyadıkça sürer', () => [[0, '~work_spray', { sec: 3.2 }], ...row(9, 0.34, 'spray')]],
    ['Kurutma lambaları', '', () => [[0, 'cure']]],
    ['Bezle parlatma', 'Arada gıcırdar', () => row(9, 0.28, 'polish')],
    ['Reflektör devrildi', '', () => [[0, 'thud']]],
  ]],
  ['Arıza ipuçları', [
    ['Tıkırtı mı, vuruntu mu?', 'Önce ince tıkırtı, sonra tok vuruntu. Telefondan da ayrılıyor mu?', () => [...row(11, 0.192, 'fault-tick'), ...knock(2.6, 2)], true],
    ['Tıkırtı', '', () => row(16, 0.192, 'fault-tick'), true], ['Vuruntu', '', () => knock(0, 3), true],
    ['Marş basmıyor', 'Röle atar, motor susar', () => [[0, 'fault-click'], [0.5, 'fault-click'], [2.6, 'fault-click'], [3.1, 'fault-click']], true],
    ['Yalpalayan teker', 'Gevşek lastik ve kaçan hava', () => row(27, 0.111, 'fault-wobble', (i) => ({ run: i })), true],
    ['İnen lastik', '', () => row(14, 0.2, 'fault-sag'), true],
    ['Mavi duman', '', () => row(18, 0.167, 'fault-blueSmoke'), true], ['Kara duman', '', () => row(5, 0.625, 'fault-blackSmoke'), true],
    ['Titreyen stop lambası', '', () => row(27, 0.111, 'fault-flicker', (i) => ({ run: i })), true], ['Damlayan yağ', '', () => row(8, 0.385, 'fault-drips'), true],
  ]],
  ['Yalnız senin yapabildiğin işler', [
    ['Biri seni bekliyor', 'Dostça çift korna', () => [[0, 'offer', { kind: 'sedan' }]], true], ['Vazgeçti', '', () => [[0, 'offer-bye']], true],
    ['Siren', 'Üç kez', () => row(3, 1.6, 'siren'), true],
    ['Acil iş başladı, süre azalıyor', '', () => [[0, 'express-go'], ...row(3, 1, 'express-beat').map(([t, n]) => [t + 1.8, n]), ...row(6, 0.5, 'express-beat').map(([t, n]) => [t + 4.8, n])], true],
    ['Süre doldu', '', () => [[0, 'express-late']], true], ['Acil iş yetişti', 'Araba bitti sesinin üstüne', () => [[0, 'done', { streak: 3 }], [0, 'special-won']], true],
    ['Bir şey buldun', '', () => [[0, 'check-found']], true], ['Burada sorun yok', '', () => [[0, 'check-fine']], true],
    ['Doğru parça', '', () => [[0, 'mystery-right']], true], ['Yanlış parça', '', () => [[0, 'mystery-wrong']], true],
    ['Kendi elinle: ödül', '', () => [[0, 'honour']], true], ['Ekip alkışlıyor', '', () => [[0, 'applause']], true],
  ]],
  ['Hurdadan klasiğe', [
    ['Örtü uçuyor', '', () => [[0, 'tarp']], true],
    ...[['bubble', 'Bubble 58'], ['woody', 'Woody Wagon'], ['surfvan', 'Surf Bus'], ['hotrod', 'Flame Rod'], ['finback', 'Finback Eight'], ['gt', 'Gran Corsa']].map(([type, n]) => [`${n}: ilk çalışma`, 'İki deneme, patlama, sonra kendi motoru', () => first(type), true]),
    ['Bir yanı parladı', '', () => [[0, 'polish-side']], true], ['Klasik hazır', '', () => [[0, 'classic-done']], true], ['Klasik satıldı', 'Yazarkasa ve el sıkışma', () => [[0, 'classic-sold']], true], ['Satılık tabelası', '', () => [[0, 'sign-flip']], true],
  ]],
  ['Yerler', [
    ['Araba yıkama', 'Su, fırçalar, kurutucu. Araba ilerledikçe sırayla', () => [[0, 'wash'], [0, '~wash_water', { sec: 3 }], [2, '~wash_brush', { sec: 3.2 }], [4.4, '~wash_blow', { sec: 3 }]], true],
    ['Boya kabini', 'Kapılar kapalıyken çalışan fan', () => [[0, '~booth_fan', { sec: 6 }]], true],
    ['Bekleme salonu', 'Uzak mırıltı, oturan kişi kadar', () => [[0, '~murmur', { sec: 8 }]], true], ['Kahve makinesi', '', () => [[0, 'espresso']], true],
    ['Rıhtım', 'Taşa vuran küçük dalgalar', () => [[0, '~quay', { sec: 10 }]], true], ['Martılar', '', () => row(3, 1.7, 'gull')], ['Uzaktaki gemi', '', () => [[0, 'farHorn']], true],
    ['Parktaki çeşme', '', () => [[0, '~fountain', { sec: 6 }]], true], ['Açık hava', 'Neredeyse yok, sadece biraz rüzgâr', () => [[0, '~outside', { sec: 8 }]], true],
  ]],
  ['Müşterilerin sesi', [
    ...['Sakin adam', 'Kadın', 'İri adam', 'Genç', 'Yumuşak sesli', 'Konuşkan'].map((n, who) => [n, 'Hm, oh, yaşasın', () => [[0, 'voice', { mood: 'hm', who }], [0.9, 'voice', { mood: 'oh', who }], [1.8, 'voice', { mood: 'yay', who }]], true]),
    ['Sabırsız müşteri', 'Cık cık', () => row(3, 0.9, 'voice', () => ({ mood: 'tsk', who: 0 })), true],
  ]],
];
/** A tank fills: nozzle, fuel that climbs fast and then slowly, and what comes after. */
function tank(sec, top, after) { return [[0, 'pump-nozzle'], [1.1, '=pump-flow', { sec, say: (u) => ({ fill: top * (1 - (1 - u) ** 1.7) }) }], ...after]; }
/** One cast of the rod: the float goes under twice, you pull, you reel in; end = [name, seconds later]. */
function fish(end, load) { return [[0, 'rod-cast'], [0.75, 'float-plop'], [2.6, 'float-dip', { shy: true }], [3.9, 'float-dip'], [4.3, 'rod-strike'], [4.7, '=reel', { sec: 3.4, say: (u) => ({ load: load(u) }) }], ...end.map(([n, d = 0]) => [8.15 + d, n])]; }
/** The knock of an engine: two hits close together, then a pause (models/special/fx.js). */
function knock(at, n) { return Array.from({ length: n }, (_, i) => [[at + i * 1.15, 'fault-knock'], [at + i * 1.15 + 0.42, 'fault-knock']]).flat(); }
/** The first start of a wreck, with the times of the game (game/project.js BEATS). */
function first(type) { const turn = Math.sqrt(kindOf(type).tune); return [[0, 'classic-crank', { turn, run: 0 }], [0.85, 'classic-crank', { turn, run: 1 }], [1.8, 'classic-bang', { turn }], [1.95, 'classic-runs', { turn }], [1.95, '~engine', { type, delay: 1.05, sec: 6 }]]; }
/** A repair as the game plays it: the loop while it runs (old: six ticks a second), then "finished". */
function work(type) { const d = { tire: 2.2, oil: 2.4, battery: 2.6, engine: 2.7, paint: 3 }[type]; return [[0, '~work_' + type, { sec: d }], ...row(Math.floor(d * 6), 1 / 6, 'wrench'), [d, 'fix', { job: 1 }]]; }

// ---------------------------------------------------------------- sound
let ctx = null, player = null, oldOut = null, fileOut = null, loading = null, now = null;
const files = {};
async function wake() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext; if (TEST) { try { ctx = new AC({ sinkId: { type: 'none' } }); } catch { /* Safari */ } } ctx ||= new AC();
    try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch { /* ignore */ }        // for listening: also with the silent switch on
    const dest = TEST ? ctx.createMediaStreamDestination() : ctx.destination;
    player = createPlayer(ctx, { dest, log: TEST ? (e) => log.push(e) : null });
    oldOut = ctx.createGain(); oldOut.gain.value = 10 ** (OLD_UP / 20); oldOut.connect(dest); fileOut = ctx.createGain(); fileOut.connect(dest);
    loading = player.bank.load(ctx);
  }
  if (ctx.state !== 'running') await ctx.resume();
  if (!player.bank.done) { say('Sesler yükleniyor…'); await loading; }
  if (player.bank.failed) say(`${player.bank.failed} ses yüklenemedi. Sayfayı yenile.`);
}
/** Stop whatever plays and give its button back. */
function stop() {
  if (!now) return; const n = now; now = null; clearTimeout(n.timer); cancelAnimationFrame(n.raf); n.timers.forEach(clearTimeout); n.stops.forEach((f) => f());
  n.btn.classList.remove('on'); n.btn.textContent = n.was; if (n.bar) n.bar.style.width = '0';
}
function begin(btn, sec, extra = {}) {
  stop(); now = { btn, was: btn.dataset.was || btn.textContent, timers: [], stops: [], ...extra }; btn.classList.add('on'); btn.textContent = 'Dur';
  if (sec) now.timer = setTimeout(stop, sec * 1000); return now;
}
async function playList(btn, side, list) {
  if (now?.btn === btn) return stop();
  await wake(); say(''); const real = list.filter(([, n]) => (side === 'old' ? !/^[~=]/.test(n) && n !== 'clickUp' : n !== 'wrench' && n !== 'spray')), len = Math.max(...real.map(([t, , x]) => t + (x?.sec || 0))), run = begin(btn, len + 1.3);
  if (side === 'old') { const bus = ctx.createGain(); bus.connect(oldOut); run.stops.push(() => bus.disconnect()); for (const [t, n] of real) run.timers.push(setTimeout(() => { playOld(ctx, bus, n); if (TEST) log.push({ t: ctx.currentTime, k: 'old', name: n }); }, t * 1000)); return; }
  for (const [t, n, x] of real) run.timers.push(setTimeout(() => {
    if (n === '~engine') return motor(x, run);
    if (n[0] === '=') return turned(n.slice(1), x, run);
    if (n[0] !== '~') return player.play(n, { x: { run: 0, ...x } });
    const h = n === '~hall' ? [player.loop('hall', { bus: 'ambience', pan: -0.7, fade: 0.6 }), player.loop('hall', { bus: 'ambience', pan: 0.7, rate: 0.93, from: 0.45, fade: 0.6 })] : [player.loop(n.slice(1), { bus: BUS[n.slice(1)] || 'player', fade: BUS[n.slice(1)] ? 0.4 : undefined })];
    const end = () => h.forEach((l) => l?.stop(0.05)); run.stops.push(end); run.timers.push(setTimeout(end, x.sec * 1000));
  }, t * 1000));
}
/** A loop the game turns itself (src/audio/live.js), or tyres that go by from left to right. */
function turned(name, x, run) {
  const by = name === 'pass', h = by ? player.loop(x.id, { bus: 'world', vol: 0.02, pan: -0.6, fade: 0.3 }) : createLive(player, name, { bus: 'player', vol: 1 }), t0 = performance.now(); let was = t0;
  const end = () => { clearInterval(id); h?.stop(by ? 0.3 : undefined); }, id = setInterval(() => { const t = performance.now(), u = Math.min(1, (t - t0) / 1000 / x.sec), dt = (t - was) / 1000; was = t; h?.set(by ? { vol: Math.max(0.03, Math.sin(Math.PI * u) ** 1.6), pan: 1.2 * u - 0.6, rate: 1.08 } : { ...x.say?.(u), vol: 1, pan: 0 }, by ? undefined : dt); }, 30);
  run.stops.push(end); run.timers.push(setTimeout(end, x.sec * 1000));
}
const BUS = { terrace: 'ambience', wash_water: 'world', wash_brush: 'world', wash_blow: 'world', booth_fan: 'world', murmur: 'ambience', 'club-room': 'ambience', quay: 'ambience', fountain: 'ambience', outside: 'ambience' };      // as loud as in the game
const engineOf = (type, o) => { const k = kindOf(type); return player.engine(k.kind, { bus: 'player', tune: k.tune, tone: k.tone, valves: k.valves, ...o }); };
/** An engine by itself for a while: idle, two pushes on the pedal, idle. x.revs: blips of 0.8 s at these seconds instead (as the game does for a fire car). */
function motor(x, run) {
  const e = engineOf(x.type, { delay: x.delay }), t0 = performance.now(), end = () => { clearInterval(id); e?.stop(0.3); }, id = setInterval(() => { const t = (performance.now() - t0) / 1000 - (x.delay || 0), p = (a, d) => Math.max(0, Math.sin(Math.PI * Math.min(1, Math.max(0, (t - a) / d)))), rpm = x.revs ? 0.72 * Math.max(...x.revs.map((a) => Math.min(1, Math.max(0, t - a) / 0.12) * Math.min(1, Math.max(0, a + 0.8 - t) / 0.35))) : 0.45 * p(1.2, 0.9) + 0.75 * p(2.4, 1.4); e?.set({ rpm, load: 0.12 + rpm }); }, 40);
  run.stops.push(end); run.timers.push(setTimeout(end, x.sec * 1000));
}
async function playFile(btn) {
  const id = btn.dataset.file, was = now?.btn === btn; if (was) return stop();
  await wake(); say(files[id] ? '' : 'Kayıt yükleniyor…');
  try { files[id] ||= await ctx.decodeAudioData(await (await fetch(`./audio/${id}.m4a`)).arrayBuffer()); } catch { return say('Bu kayıt açılamadı. Sayfayı yenile.'); }
  say(''); const buf = files[id], bar = document.querySelector(`[data-bar="${id.replace(/-(old|new)$/, '')}"]`), run = begin(btn, buf.duration, { bar }), s = ctx.createBufferSource(), g = ctx.createGain(), t0 = ctx.currentTime;
  s.buffer = buf; g.gain.value = 10 ** (({ 'garage-old': 4.2, 'wash-old': 2.3, 'booth-old': 3, 'harbour-old': 1.4, 'radio-a': -5, 'radio-b': -5 }[id] || 0) / 20); s.connect(g); g.connect(fileOut); s.start(); run.stops.push(() => { try { s.stop(); } catch { /* ended */ } }); if (TEST) log.push({ t: t0, k: 'file', name: id, sec: buf.duration });
  const draw = () => { if (now !== run) return; bar.style.width = Math.min(100, (ctx.currentTime - t0) / buf.duration * 100) + '%'; run.raf = requestAnimationFrame(draw); }; draw();
}

// ---------------------------------------------------------------- the page
const KEY = 'wrench-bay-listen', saved = (() => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } })(); saved.flags ||= {};
const keep = () => { try { localStorage.setItem(KEY, JSON.stringify(saved)); } catch { /* private tab */ } };
const make = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; return e; };
function flag(name) {
  const f = make('button', 'flag', '⚑'); f.setAttribute('aria-label', `${name}: beğenmedim`); f.setAttribute('aria-pressed', !!saved.flags[name]);
  f.onclick = () => { if (saved.flags[name]) delete saved.flags[name]; else saved.flags[name] = 1; f.setAttribute('aria-pressed', !!saved.flags[name]); keep(); }; return f;
}
for (const [title, rows] of GROUPS) {
  const box = make('div', 'card'); $('#list').append(make('h2', '', title), box);
  for (const [name, hint, list, fresh] of rows) {
    const r = make('div', 'row'), t = make('div'), o = make('button', fresh ? 'no' : 'old', fresh ? 'yoktu' : 'Eski'), n = make('button', '', 'Yeni');
    t.append(make('b', '', name)); if (hint) t.append(make('small', '', hint));
    if (fresh) o.disabled = true; else { o.dataset.was = 'Eski'; o.setAttribute('aria-label', `${name}, eski`); o.onclick = () => playList(o, 'old', list()); }
    n.dataset.was = 'Yeni'; n.setAttribute('aria-label', `${name}, yeni`); n.onclick = () => playList(n, 'new', list()); r.append(t, o, n, flag(name)); box.append(r);
  }
}
for (const [type, name] of [['compact', 'Küçük araba'], ['sedan', 'Sedan'], ['van', 'Minibüs'], ['sports', 'Spor araba'], ['hatch', 'Hatchback'], ['pickup', 'Pikap'], ['suv', 'Arazi aracı'], ['camper', 'Karavan'], ['roadster', 'Roadster'], ['rally', 'Ralli arabası'], ['muscle', 'Amerikan kası'], ['limo', 'Limuzin'], ['supercar', 'Süper spor'], ['tow', 'Senin çekicin'],
  ['bubble', 'Bubble 58'], ['woody', 'Woody Wagon'], ['surfvan', 'Surf Bus'], ['hotrod', 'Flame Rod'], ['finback', 'Finback Eight'], ['gt', 'Gran Corsa']]) {
  const m = make('div', 'motor'), b = make('button', '', 'Çalıştır'), s = make('input'); s.type = 'range'; s.min = 0; s.max = 100; s.value = 0; s.setAttribute('aria-label', name + ', gaz'); b.dataset.was = 'Çalıştır'; b.setAttribute('aria-label', name + ', motoru çalıştır');
  m.append(make('b', '', name), b, s); $('#motors').append(m);
  b.onclick = async () => {
    if (now?.btn === b) return stop();
    await wake(); say(''); s.value = 0; const run = begin(b, 0), k = kindOf(type); player.play('engine', { x: { kind: k.kind, tune: k.tune } });
    const e = engineOf(type, { delay: 0.45 }); let rpm = 0, load = 0.1, last = performance.now(); run.stops.push(() => { e?.stop(0.25); s.value = 0; });
    const step = (t) => { if (now !== run || !e) return; const dt = Math.min(0.1, (t - last) / 1000), want = s.value / 100; last = t; load += ((want > rpm + 0.02 ? 0.95 : 0.15 + 0.4 * want) - load) * Math.min(1, dt * 9); rpm += (want - rpm) * Math.min(1, dt * (want > rpm ? 5 : 3)); e.set({ rpm, load }); run.raf = requestAnimationFrame(step); }; run.raf = requestAnimationFrame(step);
  };
}
document.querySelectorAll('[data-file]').forEach((b) => { b.onclick = () => playFile(b); });
$('#note').value = saved.note || ''; $('#note').oninput = (e) => { saved.note = e.target.value; keep(); };
$('#copy').onclick = async () => {
  const f = Object.keys(saved.flags), text = [f.length ? 'Beğenmediklerim: ' + f.join(', ') : 'Beğenmediğim ses yok.', saved.note || ''].filter(Boolean).join('\n');
  try { await navigator.clipboard.writeText(text); $('#copy').textContent = 'Kopyalandı'; } catch { $('#note').value = text; $('#note').select(); $('#copy').textContent = 'Metni elle kopyala'; } setTimeout(() => { $('#copy').textContent = 'Notları kopyala'; }, 1800);
};
document.addEventListener('visibilitychange', () => { if (document.hidden) stop(); });
if (TEST) window.__listen = { log, get now() { return now; }, get player() { return player; }, get ctx() { return ctx; } };
