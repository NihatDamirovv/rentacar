/* Visible, crawlable copy for the landing pages that tourists search for.
   Only states facts the site already makes elsewhere: full insurance, 250 km/day,
   delivery to any address (incl. the airport), 24/7 WhatsApp, operator-confirmed bookings.
   Numbers (car count, min price, brands) are filled in from the live fleet. */
import type { Locale } from "./seo";

/** AZN is pegged to the US dollar (1 USD = 1.70 AZN), so a USD hint is stable. */
export const AZN_PER_USD = 1.7;
export const usd = (azn: number) => Math.round(azn / AZN_PER_USD);

type Vars = { count: number; min: number; brands?: string };
type Block = { h2: string; p: (v: Vars) => string };

export const HOME_INTRO: Record<Locale, Block> = {
  az: { h2: "Bakıda depozitsiz avtomobil icarəsi — hava limanına çatdırılma, tam sığorta",
    p: v => `RentacarDost Bakıda, Azərbaycanda avtomobil icarəsi şirkətidir. ${v.count} avtomobil arasından seçin — ekonom, sedan, SUV, 4x4 və lüks — gündə ${v.min} AZN-dən (≈ $${usd(v.min)}). Hər icarəyə tam sığorta və gündə 250 km daxildir, avtomobili Bakıda istənilən ünvana, o cümlədən Heydər Əliyev Beynəlxalq Aeroportuna (GYD) çatdırırıq. Tarixləri WhatsApp-a yazın — operator rezervasiyanı təsdiqləyəcək.` },
  en: { h2: "Rent a car in Baku with no deposit — airport delivery, full insurance",
    p: v => `RentacarDost is a car rental company in Baku, Azerbaijan. Choose from ${v.count} cars — economy, sedan, SUV, 4x4 and luxury — from ${v.min} AZN (≈ $${usd(v.min)}) per day. Every rental includes full insurance and 250 km per day, and we deliver the car to any address in Baku, including Heydar Aliyev International Airport (GYD). Send your dates on WhatsApp and an operator confirms your reservation.` },
  ru: { h2: "Аренда авто в Баку без залога — доставка в аэропорт, полная страховка",
    p: v => `RentacarDost — прокат автомобилей в Баку, Азербайджан. ${v.count} автомобилей — эконом, седаны, SUV, внедорожники и люкс — от ${v.min} AZN (≈ $${usd(v.min)}) в сутки. В каждую аренду входят полная страховка и 250 км в день; доставляем автомобиль по любому адресу в Баку, включая международный аэропорт Гейдар Алиев (GYD). Напишите даты в WhatsApp — оператор подтвердит бронирование.` },
  ur: { h2: "باکو میں بغیر ڈپازٹ کار کرایہ — ایئرپورٹ ڈیلیوری، مکمل انشورنس",
    p: v => `RentacarDost باکو، آذربائیجان میں کار کرایہ کی کمپنی ہے۔ ${v.count} گاڑیوں میں سے انتخاب کریں — اکانومی، سیڈان، SUV، 4x4 اور لگژری — ${v.min} AZN (≈ $${usd(v.min)}) یومیہ سے۔ ہر کرایہ میں مکمل انشورنس اور روزانہ 250 کلومیٹر شامل ہیں، اور ہم گاڑی باکو میں کسی بھی پتے پر، بشمول حیدر علیوف بین الاقوامی ایئرپورٹ (GYD)، پہنچاتے ہیں۔ واٹس ایپ پر تاریخیں بھیجیں، آپریٹر بکنگ کی تصدیق کرے گا۔` },
  ar: { h2: "تأجير سيارات في باكو بدون عربون — توصيل إلى المطار وتأمين شامل",
    p: v => `RentacarDost شركة تأجير سيارات في باكو، أذربيجان. اختر من بين ${v.count} سيارة — اقتصادية وسيدان وSUV ودفع رباعي وفاخرة — ابتداءً من ${v.min} مانات (≈ ${usd(v.min)} دولار) في اليوم. يشمل كل إيجار تأميناً شاملاً و250 كم يومياً، ونوصل السيارة إلى أي عنوان في باكو، بما في ذلك مطار حيدر علييف الدولي (GYD). أرسل التواريخ عبر واتساب وسيؤكد الموظف حجزك.` },
  tr: { h2: "Bakü'de depozitosuz araç kiralama — havalimanına teslim, tam sigorta",
    p: v => `RentacarDost, Bakü, Azerbaycan'da bir araç kiralama şirketidir. Ekonomi, sedan, SUV, 4x4 ve lüks olmak üzere ${v.count} araç arasından seçin — günlük ${v.min} AZN'den (≈ $${usd(v.min)}) başlayan fiyatlarla. Her kiralamada tam sigorta ve günde 250 km dahildir; aracı Haydar Aliyev Uluslararası Havalimanı (GYD) dahil Bakü'deki her adrese teslim ediyoruz. Tarihlerinizi WhatsApp'tan gönderin, operatör rezervasyonunuzu onaylasın.` },
};

export const SERVICE_INTRO: Record<"airport" | "baku", Record<Locale, Block>> = {
  airport: {
    az: { h2: "Heydər Əliyev Aeroportunda (GYD) avtomobil icarəsi", p: v => `Bakıya uçursunuz? İcarə avtomobilini şəhər mərkəzindən təxminən 25 km aralıda yerləşən Heydər Əliyev Beynəlxalq Aeroportuna çatdırırıq — terminaldan birbaşa yola çıxa bilərsiniz. Rezervasiya edərkən gəliş vaxtınızı yazın, təhvil detallarını operator sizinlə razılaşdıracaq. ${v.count} avtomobil, gündə ${v.min} AZN-dən (≈ $${usd(v.min)}); tam sığorta və gündə 250 km daxildir.` },
    en: { h2: "Car rental at Baku Heydar Aliyev Airport (GYD)", p: v => `Flying into Baku? We deliver your rental car to Heydar Aliyev International Airport, about 25 km from the city centre, so you can drive straight from the terminal. Tell us your arrival time when you book and the operator confirms the hand-over details with you. ${v.count} cars from ${v.min} AZN (≈ $${usd(v.min)}) per day, with full insurance and 250 km per day included.` },
    ru: { h2: "Аренда авто в аэропорту Баку Гейдар Алиев (GYD)", p: v => `Прилетаете в Баку? Доставим арендованный автомобиль в международный аэропорт Гейдар Алиев (около 25 км от центра) — можно ехать прямо от терминала. При бронировании укажите время прилёта, оператор согласует с вами детали передачи. ${v.count} автомобилей от ${v.min} AZN (≈ $${usd(v.min)}) в сутки, полная страховка и 250 км в день включены.` },
    ur: { h2: "باکو حیدر علیوف ایئرپورٹ (GYD) پر کار کرایہ", p: v => `باکو آ رہے ہیں؟ ہم آپ کی کرایہ کی گاڑی شہر سے تقریباً 25 کلومیٹر دور حیدر علیوف بین الاقوامی ایئرپورٹ پر پہنچاتے ہیں، تاکہ آپ ٹرمینل سے سیدھے روانہ ہو سکیں۔ بکنگ کے وقت اپنی آمد کا وقت بتائیں، آپریٹر حوالگی کی تفصیلات طے کرے گا۔ ${v.count} گاڑیاں، ${v.min} AZN (≈ $${usd(v.min)}) یومیہ سے، مکمل انشورنس اور روزانہ 250 کلومیٹر شامل۔` },
    ar: { h2: "تأجير سيارات في مطار حيدر علييف بباكو (GYD)", p: v => `هل أنت قادم إلى باكو؟ نوصل سيارتك المستأجرة إلى مطار حيدر علييف الدولي، على بعد نحو 25 كم من وسط المدينة، لتنطلق مباشرة من صالة الوصول. أخبرنا بموعد وصولك عند الحجز وسيتفق معك الموظف على تفاصيل التسليم. ${v.count} سيارة ابتداءً من ${v.min} مانات (≈ ${usd(v.min)} دولار) يومياً، مع تأمين شامل و250 كم يومياً.` },
    tr: { h2: "Bakü Haydar Aliyev Havalimanı'nda (GYD) araç kiralama", p: v => `Bakü'ye mi uçuyorsunuz? Kiralık aracınızı şehir merkezine yaklaşık 25 km uzaklıktaki Haydar Aliyev Uluslararası Havalimanı'na teslim ediyoruz; terminalden doğrudan yola çıkabilirsiniz. Rezervasyon yaparken varış saatinizi yazın, teslim detaylarını operatör sizinle netleştirir. ${v.count} araç, günlük ${v.min} AZN'den (≈ $${usd(v.min)}); tam sigorta ve günde 250 km dahil.` },
  },
  baku: {
    az: { h2: "Bakıda günlük, həftəlik və aylıq avtomobil kirayəsi", p: v => `Avtomobili otelinizə və ya Bakıda istənilən ünvana çatdırırıq. Gündəlik, həftəlik və aylıq tariflər mövcuddur. Bakını, eləcə də Qəbələ, Şəki, Quba və Şahdağ istiqamətlərini öz cədvəlinizlə gəzin. ${v.count} avtomobil, gündə ${v.min} AZN-dən (≈ $${usd(v.min)}).` },
    en: { h2: "Daily, weekly and monthly car hire in Baku", p: v => `We deliver the car to your hotel or any address in Baku, with daily, weekly and monthly rates. Explore Baku and take road trips to Gabala, Sheki, Quba or Shahdag on your own schedule. ${v.count} cars from ${v.min} AZN (≈ $${usd(v.min)}) per day.` },
    ru: { h2: "Посуточная, недельная и месячная аренда авто в Баку", p: v => `Доставим автомобиль в ваш отель или по любому адресу в Баку; есть посуточные, недельные и месячные тарифы. Путешествуйте по Баку и в Габалу, Шеки, Губу или Шахдаг по своему графику. ${v.count} автомобилей от ${v.min} AZN (≈ $${usd(v.min)}) в сутки.` },
    ur: { h2: "باکو میں روزانہ، ہفتہ وار اور ماہانہ کار کرایہ", p: v => `ہم گاڑی آپ کے ہوٹل یا باکو میں کسی بھی پتے پر پہنچاتے ہیں؛ روزانہ، ہفتہ وار اور ماہانہ نرخ دستیاب ہیں۔ باکو اور قبالہ، شیکی، قوبا یا شاہداغ کا سفر اپنی مرضی سے کریں۔ ${v.count} گاڑیاں، ${v.min} AZN (≈ $${usd(v.min)}) یومیہ سے۔` },
    ar: { h2: "تأجير سيارات يومي وأسبوعي وشهري في باكو", p: v => `نوصل السيارة إلى فندقك أو إلى أي عنوان في باكو، بأسعار يومية وأسبوعية وشهرية. استكشف باكو وانطلق في رحلات إلى قبالا وشكي وقوبا وشاهداغ وفق جدولك الخاص. ${v.count} سيارة ابتداءً من ${v.min} مانات (≈ ${usd(v.min)} دولار) يومياً.` },
    tr: { h2: "Bakü'de günlük, haftalık ve aylık araç kiralama", p: v => `Aracı otelinize veya Bakü'deki herhangi bir adrese teslim ediyoruz; günlük, haftalık ve aylık fiyatlar mevcut. Bakü'yü gezin, Gebele, Şeki, Kuba veya Şahdağ'a kendi programınızla yolculuk yapın. ${v.count} araç, günlük ${v.min} AZN'den (≈ $${usd(v.min)}).` },
  },
};

/** Keyword-led title + one-line intro per class; `brands` comes from the live cars in the class. */
export const CATEGORY_COPY: Record<string, Record<Locale, { title: string; p: (v: Vars) => string }>> = {
  SUV: {
    az: { title: "Bakıda SUV icarəsi", p: v => `Şəhər və Şahdağ, Qəbələ, Quba kimi dağ yolları üçün SUV və krossoverlər: ${v.brands}. ${v.count} avtomobil, gündə ${v.min} AZN-dən.` },
    en: { title: "SUV rental in Baku", p: v => `SUVs and crossovers for the city and for mountain roads to Shahdag, Gabala and Quba: ${v.brands}. ${v.count} cars from ${v.min} AZN (≈ $${usd(v.min)}) per day.` },
    ru: { title: "Аренда SUV в Баку", p: v => `Внедорожники и кроссоверы для города и горных дорог в Шахдаг, Габалу и Губу: ${v.brands}. ${v.count} авто от ${v.min} AZN в сутки.` },
    ur: { title: "باکو میں SUV کرایہ پر", p: v => `شہر اور شاہداغ، قبالہ اور قوبا کی پہاڑی سڑکوں کے لیے SUV: ${v.brands}۔ ${v.count} گاڑیاں، ${v.min} AZN یومیہ سے۔` },
    ar: { title: "تأجير سيارات SUV في باكو", p: v => `سيارات SUV وكروس أوفر للمدينة وللطرق الجبلية إلى شاهداغ وقبالا وقوبا: ${v.brands}. ${v.count} سيارة ابتداءً من ${v.min} مانات يومياً.` },
    tr: { title: "Bakü'de SUV kiralama", p: v => `Şehir içi ve Şahdağ, Gebele, Kuba dağ yolları için SUV ve crossover araçlar: ${v.brands}. ${v.count} araç, günlük ${v.min} AZN'den.` },
  },
  LUX: {
    az: { title: "Bakıda lüks avtomobil icarəsi", p: v => `İşgüzar səfərlər, toy və xüsusi günlər üçün lüks və premium avtomobillər: ${v.brands}. ${v.count} avtomobil, gündə ${v.min} AZN-dən.` },
    en: { title: "Luxury car rental in Baku", p: v => `Luxury and premium cars for business trips, weddings and special occasions in Baku: ${v.brands}. ${v.count} cars from ${v.min} AZN (≈ $${usd(v.min)}) per day.` },
    ru: { title: "Аренда люксовых автомобилей в Баку", p: v => `Премиальные автомобили для деловых поездок, свадеб и особых случаев: ${v.brands}. ${v.count} авто от ${v.min} AZN в сутки.` },
    ur: { title: "باکو میں لگژری کار کرایہ پر", p: v => `کاروباری سفر، شادی اور خاص مواقع کے لیے لگژری گاڑیاں: ${v.brands}۔ ${v.count} گاڑیاں، ${v.min} AZN یومیہ سے۔` },
    ar: { title: "تأجير سيارات فاخرة في باكو", p: v => `سيارات فاخرة ومميزة لرحلات العمل وحفلات الزفاف والمناسبات الخاصة في باكو: ${v.brands}. ${v.count} سيارة ابتداءً من ${v.min} مانات يومياً.` },
    tr: { title: "Bakü'de lüks araç kiralama", p: v => `İş seyahatleri, düğünler ve özel günler için lüks ve premium araçlar: ${v.brands}. ${v.count} araç, günlük ${v.min} AZN'den.` },
  },
  SEDAN: {
    az: { title: "Bakıda sedan icarəsi", p: v => `Şəhərdaxili sürüş, işgüzar səfər və hava limanı transferi üçün rahat sedanlar: ${v.brands}. ${v.count} avtomobil, gündə ${v.min} AZN-dən.` },
    en: { title: "Sedan rental in Baku", p: v => `Comfortable sedans for city driving, business travel and airport transfers: ${v.brands}. ${v.count} cars from ${v.min} AZN (≈ $${usd(v.min)}) per day.` },
    ru: { title: "Аренда седана в Баку", p: v => `Комфортные седаны для города, деловых поездок и трансфера из аэропорта: ${v.brands}. ${v.count} авто от ${v.min} AZN в сутки.` },
    ur: { title: "باکو میں سیڈان کرایہ پر", p: v => `شہر، کاروباری سفر اور ایئرپورٹ ٹرانسفر کے لیے آرام دہ سیڈان: ${v.brands}۔ ${v.count} گاڑیاں، ${v.min} AZN یومیہ سے۔` },
    ar: { title: "تأجير سيارات سيدان في باكو", p: v => `سيارات سيدان مريحة للتنقل في المدينة ورحلات العمل والانتقال من المطار: ${v.brands}. ${v.count} سيارة ابتداءً من ${v.min} مانات يومياً.` },
    tr: { title: "Bakü'de sedan kiralama", p: v => `Şehir içi, iş seyahati ve havalimanı transferi için konforlu sedanlar: ${v.brands}. ${v.count} araç, günlük ${v.min} AZN'den.` },
  },
  OFFROAD: {
    az: { title: "Bakıda 4x4 yolsuzluq avtomobili icarəsi", p: v => `Dağ yolları və Bakıdan kənar səfərlər üçün 4x4 avtomobillər: ${v.brands}. ${v.count} avtomobil, gündə ${v.min} AZN-dən.` },
    en: { title: "4x4 off-road car rental in Baku", p: v => `4x4 off-road vehicles for mountain roads and trips outside Baku: ${v.brands}. ${v.count} cars from ${v.min} AZN (≈ $${usd(v.min)}) per day.` },
    ru: { title: "Аренда внедорожника 4x4 в Баку", p: v => `Внедорожники 4x4 для горных дорог и поездок за пределы Баку: ${v.brands}. ${v.count} авто от ${v.min} AZN в сутки.` },
    ur: { title: "باکو میں 4x4 آف روڈ گاڑی کرایہ پر", p: v => `پہاڑی سڑکوں اور باکو سے باہر سفر کے لیے 4x4 گاڑیاں: ${v.brands}۔ ${v.count} گاڑیاں، ${v.min} AZN یومیہ سے۔` },
    ar: { title: "تأجير سيارات دفع رباعي 4x4 في باكو", p: v => `سيارات دفع رباعي للطرق الجبلية والرحلات خارج باكو: ${v.brands}. ${v.count} سيارة ابتداءً من ${v.min} مانات يومياً.` },
    tr: { title: "Bakü'de 4x4 arazi aracı kiralama", p: v => `Dağ yolları ve Bakü dışı geziler için 4x4 arazi araçları: ${v.brands}. ${v.count} araç, günlük ${v.min} AZN'den.` },
  },
  COUPE: {
    az: { title: "Bakıda idman avtomobili və kupe icarəsi", p: v => `Bakı bulvarında unudulmaz sürüş üçün idman avtomobilləri və kupelər: ${v.brands}. ${v.count} avtomobil, gündə ${v.min} AZN-dən.` },
    en: { title: "Sports car & coupe rental in Baku", p: v => `Sports cars and coupes for an unforgettable drive along the Baku Boulevard: ${v.brands}. ${v.count} cars from ${v.min} AZN (≈ $${usd(v.min)}) per day.` },
    ru: { title: "Аренда спорткара и купе в Баку", p: v => `Спортивные автомобили и купе для незабываемой поездки по Бакинскому бульвару: ${v.brands}. ${v.count} авто от ${v.min} AZN в сутки.` },
    ur: { title: "باکو میں اسپورٹس کار اور کوپے کرایہ پر", p: v => `باکو بلیوارڈ پر یادگار ڈرائیو کے لیے اسپورٹس کاریں اور کوپے: ${v.brands}۔ ${v.count} گاڑیاں، ${v.min} AZN یومیہ سے۔` },
    ar: { title: "تأجير سيارات رياضية وكوبيه في باكو", p: v => `سيارات رياضية وكوبيه لقيادة لا تُنسى على كورنيش باكو: ${v.brands}. ${v.count} سيارة ابتداءً من ${v.min} مانات يومياً.` },
    tr: { title: "Bakü'de spor araç ve coupe kiralama", p: v => `Bakü Bulvarı'nda unutulmaz bir sürüş için spor araçlar ve coupe modeller: ${v.brands}. ${v.count} araç, günlük ${v.min} AZN'den.` },
  },
  ECONOM: {
    az: { title: "Bakıda ucuz avtomobil icarəsi — ekonom sinif", p: v => `Bakıda gəzməyin ən sərfəli yolu — ekonom sinif avtomobillər: ${v.brands}. ${v.count} avtomobil, gündə ${v.min} AZN-dən.` },
    en: { title: "Cheap car rental in Baku — economy cars", p: v => `The most affordable way to get around Baku — economy cars: ${v.brands}. ${v.count} cars from ${v.min} AZN (≈ $${usd(v.min)}) per day.` },
    ru: { title: "Дешёвая аренда авто в Баку — эконом-класс", p: v => `Самый выгодный способ передвигаться по Баку — автомобили эконом-класса: ${v.brands}. ${v.count} авто от ${v.min} AZN в сутки.` },
    ur: { title: "باکو میں سستی کار کرایہ — اکانومی گاڑیاں", p: v => `باکو میں گھومنے کا سب سے سستا طریقہ — اکانومی گاڑیاں: ${v.brands}۔ ${v.count} گاڑیاں، ${v.min} AZN یومیہ سے۔` },
    ar: { title: "تأجير سيارات رخيصة في باكو — الفئة الاقتصادية", p: v => `الطريقة الأوفر للتنقل في باكو — سيارات اقتصادية: ${v.brands}. ${v.count} سيارة ابتداءً من ${v.min} مانات يومياً.` },
    tr: { title: "Bakü'de ucuz araç kiralama — ekonomi sınıfı", p: v => `Bakü'de dolaşmanın en uygun yolu — ekonomi sınıfı araçlar: ${v.brands}. ${v.count} araç, günlük ${v.min} AZN'den.` },
  },
};

/** "Baku" for the hero H1 (visually hidden: the 3D hero keeps its three-word design). */
export const H1_SUFFIX: Record<Locale, string> = { az: " — Bakıda", en: " in Baku", ru: " в Баку", ur: " باکو میں", ar: " في باكو", tr: " — Bakü" };

/* ------------------------------------------------------------------ location & rental conditions
   Confirmed by the owner on 2026-11-28: office inside the LUKOIL petrol station in Ahmadli
   (Google plus code 9XP3+WQ7), no deposit on any car, a driving licence from any country,
   at least 6 months of driving experience. */
export const MAP_URL = "https://maps.app.goo.gl/2G2CWe6YT4KSroKz9";
export const GEO = { latitude: 40.3872886, longitude: 49.9544098 };

/** Office address; line 1 = place, line 2 = city/country (footer, contact page, schema). */
export const ADDRESS: Record<Locale, string> = {
  az: "LUKOIL YDM, Əhmədli (Sarayevo küç. yaxınlığı)\nBakı, Azərbaycan",
  en: "LUKOIL petrol station, Ahmadli (near Sarayevo St.)\nBaku, Azerbaijan",
  ru: "АЗС LUKOIL, Ахмедлы (возле ул. Сараево)\nБаку, Азербайджан",
  ur: "LUKOIL پیٹرول اسٹیشن، احمدلی (سرائیوو اسٹریٹ کے قریب)\nباکو، آذربائیجان",
  ar: "محطة وقود LUKOIL، أحمدلي (بالقرب من شارع سراييفو)\nباكو، أذربيجان",
  tr: "LUKOIL akaryakıt istasyonu, Ehmedli (Sarayevo Cd. yakını)\nBakü, Azerbaycan",
};
export const MAP_LABEL: Record<Locale, string> = { az: "Xəritədə aç", en: "Open in Google Maps", ru: "Открыть на карте", ur: "نقشے پر کھولیں", ar: "افتح في خرائط Google", tr: "Haritada aç" };

/** Short conditions line shown under the home intro. */
export const CONDITIONS: Record<Locale, string> = {
  az: "Depozit tələb olunmur. İstənilən ölkənin sürücülük vəsiqəsi qəbul edilir — minimum 6 ay sürücülük stajı kifayətdir.",
  en: "No deposit required. A driving licence from any country is accepted — at least 6 months of driving experience is all you need.",
  ru: "Без залога. Принимаем водительское удостоверение любой страны — достаточно стажа от 6 месяцев.",
  ur: "کوئی ڈپازٹ نہیں۔ کسی بھی ملک کا ڈرائیونگ لائسنس قبول ہے — کم از کم 6 ماہ کا ڈرائیونگ تجربہ کافی ہے۔",
  ar: "بدون تأمين نقدي (عربون). نقبل رخصة القيادة من أي دولة — يكفي أن تكون لديك خبرة قيادة لا تقل عن 6 أشهر.",
  tr: "Depozito yok. Her ülkenin sürücü belgesi kabul edilir — en az 6 aylık sürücülük deneyimi yeterlidir.",
};

export type Faq = { q: string; a: string };
export const FAQ_TITLE: Record<Locale, string> = {
  az: "Bakıda avtomobil icarəsi: tez-tez verilən suallar — depozit, vəsiqə, staj",
  en: "Car rental in Baku FAQ — deposit, foreign licence, requirements",
  ru: "Аренда авто в Баку: частые вопросы — залог, права, стаж",
  ur: "باکو میں کار کرایہ: اکثر پوچھے گئے سوالات — ڈپازٹ، لائسنس، شرائط",
  ar: "تأجير السيارات في باكو: الأسئلة الشائعة — العربون والرخصة والشروط",
  tr: "Bakü'de araç kiralama SSS — depozito, ehliyet, şartlar",
};
export const FAQ_DESCRIPTION: Record<Locale, string> = {
  az: "Depozitsiz avtomobil icarəsi Bakıda: istənilən ölkənin sürücülük vəsiqəsi, minimum 6 ay staj, hava limanına çatdırılma, tam sığorta və gündə 250 km.",
  en: "Car rental in Baku with no deposit: any country's driving licence, 6 months' minimum experience, airport delivery, full insurance and 250 km per day.",
  ru: "Аренда авто в Баку без залога: права любой страны, стаж от 6 месяцев, доставка в аэропорт, полная страховка и 250 км в день.",
  ur: "باکو میں بغیر ڈپازٹ کار کرایہ: کسی بھی ملک کا لائسنس، کم از کم 6 ماہ تجربہ، ایئرپورٹ ڈیلیوری، مکمل انشورنس۔",
  ar: "تأجير سيارات في باكو بدون عربون: رخصة من أي دولة، خبرة 6 أشهر على الأقل، توصيل إلى المطار، تأمين شامل و250 كم يومياً.",
  tr: "Bakü'de depozitosuz araç kiralama: her ülkenin ehliyeti, en az 6 ay deneyim, havalimanına teslim, tam sigorta ve günde 250 km.",
};
export const FAQ: Record<Locale, Faq[]> = {
  az: [
    { q: "Depozit tələb olunurmu?", a: "Xeyr. Heç bir avtomobil üçün depozit tələb etmirik." },
    { q: "Xarici sürücülük vəsiqəsi ilə avtomobil icarəyə götürmək olarmı?", a: "Bəli. İstənilən ölkənin sürücülük vəsiqəsini qəbul edirik — vacib olan etibarlı vəsiqənizin olmasıdır." },
    { q: "Minimum sürücülük stajı nə qədərdir?", a: "Minimum 6 ay sürücülük stajı tələb olunur." },
    { q: "Hansı sənədlər lazımdır?", a: "Sürücülük vəsiqəsi və pasport və ya şəxsiyyət vəsiqəsi. Şəkillərini WhatsApp-a göndərirsiniz, bir neçə dəqiqəyə təsdiqlənir." },
    { q: "Avtomobili hava limanına çatdırırsınızmı?", a: "Bəli. Avtomobili Heydər Əliyev Beynəlxalq Aeroportuna (GYD) və Bakıda istənilən ünvana çatdırırıq; çatdırılma 20 ₼-dır." },
    { q: "Qiymətə nə daxildir?", a: "Tam sığorta və gündə 250 km. Gizli ödəniş yoxdur." },
    { q: "Ofisiniz harada yerləşir?", a: "Bakıda, Əhmədlidə, Sarayevo küçəsi yaxınlığındakı LUKOIL yanacaqdoldurma məntəqəsinin içərisində." },
  ],
  en: [
    { q: "Do you require a deposit?", a: "No. We do not take a deposit for any car." },
    { q: "Can I rent a car in Baku with a foreign driving licence?", a: "Yes. We accept a driving licence from any country — all you need is a valid licence." },
    { q: "What is the minimum driving experience?", a: "At least 6 months of driving experience." },
    { q: "Which documents do I need?", a: "Your driving licence and your passport or ID card. Send photos of them on WhatsApp and they are approved within minutes." },
    { q: "Can you deliver the car to Baku airport?", a: "Yes. We deliver to Heydar Aliyev International Airport (GYD) and to any address in Baku; delivery costs 20 ₼." },
    { q: "What is included in the price?", a: "Full insurance and 250 km per day. There are no hidden fees." },
    { q: "Where is your office?", a: "In Baku, inside the LUKOIL petrol station in Ahmadli, near Sarayevo Street." },
  ],
  ru: [
    { q: "Нужен ли залог?", a: "Нет. Мы не берём залог ни за один автомобиль." },
    { q: "Можно ли арендовать авто в Баку с иностранными правами?", a: "Да. Принимаем водительское удостоверение любой страны — главное, чтобы оно было действительным." },
    { q: "Какой минимальный водительский стаж?", a: "Не менее 6 месяцев." },
    { q: "Какие документы нужны?", a: "Водительское удостоверение и паспорт или удостоверение личности. Отправьте фото в WhatsApp — подтверждение за несколько минут." },
    { q: "Доставляете ли автомобиль в аэропорт Баку?", a: "Да. Доставляем в международный аэропорт Гейдар Алиев (GYD) и по любому адресу в Баку; доставка — 20 ₼." },
    { q: "Что входит в стоимость?", a: "Полная страховка и 250 км в день. Скрытых платежей нет." },
    { q: "Где находится ваш офис?", a: "В Баку, на территории АЗС LUKOIL в Ахмедлы, возле улицы Сараево." },
  ],
  ur: [
    { q: "کیا ڈپازٹ درکار ہے؟", a: "نہیں۔ ہم کسی بھی گاڑی کے لیے ڈپازٹ نہیں لیتے۔" },
    { q: "کیا غیر ملکی ڈرائیونگ لائسنس کے ساتھ باکو میں گاڑی کرایہ پر لی جا سکتی ہے؟", a: "جی ہاں۔ ہم کسی بھی ملک کا ڈرائیونگ لائسنس قبول کرتے ہیں — بس لائسنس درست ہونا چاہیے۔" },
    { q: "کم از کم ڈرائیونگ تجربہ کتنا ہونا چاہیے؟", a: "کم از کم 6 ماہ۔" },
    { q: "کون سے دستاویزات درکار ہیں؟", a: "ڈرائیونگ لائسنس اور پاسپورٹ یا شناختی کارڈ۔ ان کی تصاویر واٹس ایپ پر بھیجیں، چند منٹ میں منظوری مل جاتی ہے۔" },
    { q: "کیا آپ گاڑی باکو ایئرپورٹ پر پہنچاتے ہیں؟", a: "جی ہاں۔ ہم حیدر علیوف بین الاقوامی ایئرپورٹ (GYD) اور باکو میں کسی بھی پتے پر پہنچاتے ہیں؛ ڈیلیوری 20 ₼ ہے۔" },
    { q: "قیمت میں کیا شامل ہے؟", a: "مکمل انشورنس اور روزانہ 250 کلومیٹر۔ کوئی پوشیدہ فیس نہیں۔" },
    { q: "آپ کا دفتر کہاں ہے؟", a: "باکو میں، احمدلی کے علاقے میں سرائیوو اسٹریٹ کے قریب LUKOIL پیٹرول اسٹیشن کے اندر۔" },
  ],
  ar: [
    { q: "هل تطلبون عربوناً (تأميناً نقدياً)؟", a: "لا. لا نأخذ أي عربون مقابل أي سيارة." },
    { q: "هل يمكنني استئجار سيارة في باكو برخصة قيادة أجنبية؟", a: "نعم. نقبل رخصة القيادة من أي دولة — المهم أن تكون رخصتك سارية." },
    { q: "ما هي الحد الأدنى لخبرة القيادة؟", a: "6 أشهر على الأقل." },
    { q: "ما المستندات المطلوبة؟", a: "رخصة القيادة وجواز السفر أو بطاقة الهوية. أرسل صورها عبر واتساب وتتم الموافقة خلال دقائق." },
    { q: "هل توصلون السيارة إلى مطار باكو؟", a: "نعم. نوصل السيارة إلى مطار حيدر علييف الدولي (GYD) وإلى أي عنوان في باكو؛ رسوم التوصيل 20 مانات." },
    { q: "ماذا يشمل السعر؟", a: "تأمين شامل و250 كم يومياً. لا توجد رسوم مخفية." },
    { q: "أين يقع مكتبكم؟", a: "في باكو، داخل محطة وقود LUKOIL في منطقة أحمدلي بالقرب من شارع سراييفو." },
  ],
  tr: [
    { q: "Depozito gerekiyor mu?", a: "Hayır. Hiçbir araç için depozito almıyoruz." },
    { q: "Yabancı ehliyetle Bakü'de araç kiralayabilir miyim?", a: "Evet. Her ülkenin sürücü belgesini kabul ediyoruz — önemli olan geçerli bir ehliyetinizin olması." },
    { q: "Minimum sürücülük deneyimi ne kadar?", a: "En az 6 ay." },
    { q: "Hangi belgeler gerekiyor?", a: "Sürücü belgeniz ve pasaportunuz veya kimlik kartınız. Fotoğraflarını WhatsApp'tan gönderin, dakikalar içinde onaylanır." },
    { q: "Aracı Bakü havalimanına teslim ediyor musunuz?", a: "Evet. Haydar Aliyev Uluslararası Havalimanı'na (GYD) ve Bakü'deki her adrese teslim ediyoruz; teslimat ücreti 20 ₼." },
    { q: "Fiyata neler dahil?", a: "Tam sigorta ve günde 250 km. Gizli ücret yok." },
    { q: "Ofisiniz nerede?", a: "Bakü'de, Ehmedli'de Sarayevo Caddesi yakınındaki LUKOIL akaryakıt istasyonunun içinde." },
  ],
};
