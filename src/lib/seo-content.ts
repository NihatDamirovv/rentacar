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
  az: { h2: "Bakıda avtomobil icarəsi — hava limanına çatdırılma, tam sığorta",
    p: v => `RentacarDost Bakıda, Azərbaycanda avtomobil icarəsi şirkətidir. ${v.count} avtomobil arasından seçin — ekonom, sedan, SUV, 4x4 və lüks — gündə ${v.min} AZN-dən (≈ $${usd(v.min)}). Hər icarəyə tam sığorta və gündə 250 km daxildir, avtomobili Bakıda istənilən ünvana, o cümlədən Heydər Əliyev Beynəlxalq Aeroportuna (GYD) çatdırırıq. Tarixləri WhatsApp-a yazın — operator rezervasiyanı təsdiqləyəcək.` },
  en: { h2: "Rent a car in Baku — airport delivery, full insurance",
    p: v => `RentacarDost is a car rental company in Baku, Azerbaijan. Choose from ${v.count} cars — economy, sedan, SUV, 4x4 and luxury — from ${v.min} AZN (≈ $${usd(v.min)}) per day. Every rental includes full insurance and 250 km per day, and we deliver the car to any address in Baku, including Heydar Aliyev International Airport (GYD). Send your dates on WhatsApp and an operator confirms your reservation.` },
  ru: { h2: "Аренда авто в Баку — доставка в аэропорт, полная страховка",
    p: v => `RentacarDost — прокат автомобилей в Баку, Азербайджан. ${v.count} автомобилей — эконом, седаны, SUV, внедорожники и люкс — от ${v.min} AZN (≈ $${usd(v.min)}) в сутки. В каждую аренду входят полная страховка и 250 км в день; доставляем автомобиль по любому адресу в Баку, включая международный аэропорт Гейдар Алиев (GYD). Напишите даты в WhatsApp — оператор подтвердит бронирование.` },
  ur: { h2: "باکو میں کار کرایہ — ایئرپورٹ ڈیلیوری، مکمل انشورنس",
    p: v => `RentacarDost باکو، آذربائیجان میں کار کرایہ کی کمپنی ہے۔ ${v.count} گاڑیوں میں سے انتخاب کریں — اکانومی، سیڈان، SUV، 4x4 اور لگژری — ${v.min} AZN (≈ $${usd(v.min)}) یومیہ سے۔ ہر کرایہ میں مکمل انشورنس اور روزانہ 250 کلومیٹر شامل ہیں، اور ہم گاڑی باکو میں کسی بھی پتے پر، بشمول حیدر علیوف بین الاقوامی ایئرپورٹ (GYD)، پہنچاتے ہیں۔ واٹس ایپ پر تاریخیں بھیجیں، آپریٹر بکنگ کی تصدیق کرے گا۔` },
  ar: { h2: "تأجير سيارات في باكو — توصيل إلى المطار وتأمين شامل",
    p: v => `RentacarDost شركة تأجير سيارات في باكو، أذربيجان. اختر من بين ${v.count} سيارة — اقتصادية وسيدان وSUV ودفع رباعي وفاخرة — ابتداءً من ${v.min} مانات (≈ ${usd(v.min)} دولار) في اليوم. يشمل كل إيجار تأميناً شاملاً و250 كم يومياً، ونوصل السيارة إلى أي عنوان في باكو، بما في ذلك مطار حيدر علييف الدولي (GYD). أرسل التواريخ عبر واتساب وسيؤكد الموظف حجزك.` },
  tr: { h2: "Bakü'de araç kiralama — havalimanına teslim, tam sigorta",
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
