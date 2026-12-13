// Site content and fallback prices for the native booking form live here.
// The EasyWeek booking route gets its prices from easyweek-prices.json.
// A barber missing from `prices` does not offer that service. `from: true` means "від N".
// hours: { open, close } per weekday, `null` = closed.

const day = { open: "10:00", close: "21:00" };

export const site = {
  name: "Strand",
  tagline: "Кожне пасмо має значення",
  city: "Житомир",
  address: "Велика Бердичівська, 49а, Житомир, 10008",
  addressShort: "Велика Бердичівська, 49а",
  postalCode: "10008",
  phone: "+380673112099",
  phoneDisplay: "+380 67 311 2099",
  geo: { lat: 50.2501429, lng: 28.6766117 },
  timezone: "Europe/Kyiv",
  hours: { mon: day, tue: day, wed: day, thu: day, fri: day, sat: day, sun: day },
  booking: {
    daysAhead: 30, slotMinutes: 60, minLeadMinutes: 60, // must match DAYS_AHEAD, SLOT_MIN, MIN_LEAD_MIN in Code.gs
    maxBlocks: 4, // longest visit in slots; must match MAX_BLOCKS in integrations/google-sheets/Code.gs
    // The shop's EasyWeek booking (straight to it, not the shop's page there): every "book" button opens it while
    // the site's form is off (no web app). null: those buttons call instead.
    externalUrl: "https://booking.easyweek.com.ua/strand?lang=uk-UA&theme=custom",
    // The same with the barber already chosen: {id} takes team[].easyweekId (their id in EasyWeek's team list).
    externalBarberUrl: "https://booking.easyweek.com.ua/strand/team/303068/{id}?lang=uk-UA&theme=custom",
    // Barber and service chosen, only the time is left: {service} takes externalServices[barber][serviceId].
    externalServiceUrl: "https://booking.easyweek.com.ua/strand/team/303068/{id}/{service}?lang=uk-UA&theme=custom",
    // A service the same for every barber who does it (one id shared by all of them): EasyWeek asks for the barber.
    externalAnyBarberUrl: "https://booking.easyweek.com.ua/strand/303068/{service}?lang=uk-UA&theme=custom",
    // Public widget service IDs checked against each barber’s catalog on 2026-12-06.
    externalServices: {
      "oleh-dok": { haircut: 961628, scissors: 967112, clipper: 961634, beard: 961631, kids: 961643, "gray-head": 961640, "gray-beard": 961700, "face-care": 961706, "scalp-care": 1012288, "scalp-peeling": 961505, styling: 961703 },
      "liubov-zainchkovska": { haircut: 961325, scissors: 961484, clipper: 961496, beard: 961490, kids: 961502, "gray-head": 961640, "gray-beard": 961700, perm: 961715, "face-care": 961706, "scalp-care": 1012288, "scalp-peeling": 961505, styling: 961703 },
      "liliia-pavlenko": { haircut: 994714, clipper: 994717, beard: 994720, kids: 994723, "gray-head": 961640, "gray-beard": 961700, perm: 961715, "face-care": 961706, "scalp-care": 1012288, "scalp-peeling": 961505, styling: 961703 },
      "daryna-badio": { haircut: 995008, clipper: 995014, beard: 995017, kids: 995020, "gray-head": 961640, "gray-beard": 961700, "face-care": 961706, "scalp-care": 1012288, "scalp-peeling": 961505, styling: 961703 },
      "roman-mykhailovskyi": { haircut: 1058261, clipper: 1058267, beard: 1058264, kids: 1058270, "scalp-peeling": 961505 },
      "dmytro-puhach": { haircut: 1058261, clipper: 1058267, beard: 1058264, kids: 1058270, "scalp-care": 1012288, "scalp-peeling": 961505 }
    },
    // Services offered as extras to the main one in the booking form (ids from `services`, in display order).
    addons: ["scalp-peeling", "face-care", "gray-beard", "gray-head", "kids", "beard"]
  },
  social: { instagram: "https://www.instagram.com/strand_barbershop/" },
  images: {
    hero: "/images/strand/hero-desktop.webp",
    heroMobile: "/images/strand/hero-portrait-864.webp",
    heroMobileSmall: "/images/strand/hero-portrait-480.webp",
    heroVideo: "/images/strand/hero.mp4",
    heroVideoAv1: "/images/strand/hero-av1.mp4",
    about: "/images/strand/interior.webp",
    aboutTools: "/images/strand/tools.webp",
    facade: "/images/strand/facade.webp",
    logo: null, // the Montserrat text wordmark (Logo.jsx); an image path here would replace it
    og: "/images/og.jpg", // 1200x630 link-preview card: logo, tagline, address over the hero photo
    // Booking form thumbnails by service id: per barber slug and/or `all`.
    // A barber without an own photo gets `all`, then another barber's photo of the same service.
    services: {
      haircut: {
        "oleh-dok": "/images/services/haircut-oleh-dok.webp", "liubov-zainchkovska": "/images/services/haircut-liubov-zainchkovska.webp",
        "liliia-pavlenko": "/images/services/haircut-liliia-pavlenko.webp", "daryna-badio": "/images/services/haircut-daryna-badio.webp"
      },
      scissors: { "oleh-dok": "/images/services/scissors-oleh-dok.webp", "liubov-zainchkovska": "/images/services/scissors-liubov-zainchkovska.webp" },
      clipper: {
        "oleh-dok": "/images/services/clipper-oleh-dok.webp", "liubov-zainchkovska": "/images/services/clipper-liubov-zainchkovska.webp",
        "daryna-badio": "/images/services/clipper-daryna-badio.webp"
      },
      beard: {
        all: "/images/services/beard.webp",
        "oleh-dok": "/images/services/beard-oleh-dok.webp", "liubov-zainchkovska": "/images/services/beard-liubov-zainchkovska.webp",
        "liliia-pavlenko": "/images/services/beard-liliia-pavlenko.webp", "daryna-badio": "/images/services/beard-daryna-badio.webp"
      },
      kids: {
        all: "/images/services/kids.webp",
        "oleh-dok": "/images/services/kids-oleh-dok.webp", "liubov-zainchkovska": "/images/services/kids-liubov-zainchkovska.webp",
        "daryna-badio": "/images/services/kids-daryna-badio.webp"
      },
      "gray-head": { all: "/images/services/gray-head.webp" },
      "gray-beard": { all: "/images/services/gray-beard.webp" },
      perm: { all: "/images/services/perm.webp" },
      "face-care": { all: "/images/services/face-care.webp" },
      "scalp-peeling": { all: "/images/services/scalp-peeling.webp" },
      styling: { all: "/images/services/styling.webp" }
      // TODO: "scalp-care" (Nevitaly) has no photo yet
    },
    // Barber portraits by slug, 4:5. Only the ones that exist: a barber without one shows initials, no request.
    team: {
      "oleh-dok": "/images/team/oleh-dok-portrait.webp",
      "liubov-zainchkovska": "/images/team/liubov-zainchkovska.webp",
      "liliia-pavlenko": "/images/team/liliia-pavlenko.webp",
      "daryna-badio": "/images/team/daryna-badio.webp",
      "roman-mykhailovskyi": "/images/team/roman-mykhailovskyi.webp",
      "dmytro-puhach": "/images/team/dmytro-puhach.webp"
    },
    teamThumbs: {
      "oleh-dok": { src: "/images/team/oleh-dok-168.webp", width: 168, fullWidth: 480 },
      "liubov-zainchkovska": { src: "/images/team/liubov-zainchkovska-168.webp", width: 168, fullWidth: 480 },
      "liliia-pavlenko": { src: "/images/team/liliia-pavlenko-168.webp", width: 168, fullWidth: 480 },
      "daryna-badio": { src: "/images/team/daryna-badio-168.webp", width: 168, fullWidth: 480 },
      "roman-mykhailovskyi": { src: "/images/team/roman-mykhailovskyi-168.webp", width: 168, fullWidth: 480 },
      "dmytro-puhach": { src: "/images/team/dmytro-puhach-168.webp", width: 168, fullWidth: 480 }
    },
    favicon: "/images/favicon.webp" // LOGO.webp at 192px
  },
  seo: {
    title: "Strand Barbershop — барбершоп у Житомирі · Запис онлайн",
    description: "Чоловічі стрижки, борода та догляд у Житомирі. Велика Бердичівська, 49а. Працюємо щодня з 10:00 до 21:00. Запишіться онлайн."
  },
  amenities: ["Безкоштовний Wi-Fi", "Громадська парковка", "Кондиціонер", "Безкоштовні напої", "Кавоварка", "Підходить для дітей", "Доступно для людей з інвалідністю"],
  about: [
    "STRAND Barbershop — простір чоловічого стилю, де бездоганний сервіс поєднується з майстерністю та увагою до деталей.",
    "Назва походить від англійського strand — «пасмо волосся»: з одного пасма починається новий образ. Ми дбаємо про стерильність інструментів і професійну косметику від перевірених світових брендів. Кожен візит — це персональний підхід і консультація."
  ],
  // featured: shown as a large card in Services (the cuts); the rest make up the compact price menu below them.
  services: [
    { id: "haircut", featured: true, name: "Стрижка", durationMin: 60, description: "Класична чоловіча стрижка. Волосся зверху підстригаємо ножицями, боки й потилицю — машинкою.",
      prices: { "oleh-dok": 900, "liubov-zainchkovska": 1200, "liliia-pavlenko": 900, "daryna-badio": 650, "roman-mykhailovskyi": 400, "dmytro-puhach": 400 } },
    { id: "scissors", featured: true, name: "Стрижка ножицями", durationMin: 60, description: "Підстригаємо все волосся ножицями.",
      prices: { "oleh-dok": 1000, "liubov-zainchkovska": 1300 } },
    { id: "clipper", featured: true, name: "Коротка стрижка під насадку", durationMin: 60, description: "Коротка стрижка машинкою з однією або кількома насадками.",
      prices: { "oleh-dok": 800, "liubov-zainchkovska": 1000, "liliia-pavlenko": 800, "daryna-badio": 600, "roman-mykhailovskyi": 350, "dmytro-puhach": 350 } },
    { id: "beard", featured: true, name: "Стрижка бороди", durationMin: 60, description: "Моделювання бороди з урахуванням рис обличчя: розпарювання гарячими рушниками, підрівнювання довжини, гоління лезом для чітких контурів.",
      prices: { "oleh-dok": 800, "liubov-zainchkovska": 1000, "liliia-pavlenko": 800, "daryna-badio": 600, "roman-mykhailovskyi": 350, "dmytro-puhach": 350 } },
    { id: "kids", featured: true, name: "Дитяча стрижка", durationMin: 60, note: "Для дітей від 5 до 12 років", description: "Форму й довжину стрижки можна обговорити з майстром.",
      prices: { "oleh-dok": 800, "liubov-zainchkovska": 1100, "liliia-pavlenko": 800, "daryna-badio": 600, "roman-mykhailovskyi": 350, "dmytro-puhach": 350 } },
    { id: "gray-head", name: "Камуфляж сивини голови", durationMin: 60, description: "Делікатне тонування, яке природно маскує сивину без ефекту фарбованого волосся.",
      prices: { "oleh-dok": 600, "liubov-zainchkovska": 600, "liliia-pavlenko": 600, "daryna-badio": 600 } },
    { id: "gray-beard", name: "Камуфляж сивини бороди", durationMin: 60, description: "Професійне тонування, що м'яко приховує сивину бороди.",
      prices: { "oleh-dok": 550, "liubov-zainchkovska": 550, "liliia-pavlenko": 550, "daryna-badio": 550 } },
    { id: "perm", name: "Біозавивка", durationMin: 120, from: true, note: "Обов'язкова попередня консультація", description: "Сучасна процедура зі створення природних локонів, хвиль або додаткового об'єму.",
      prices: { "liubov-zainchkovska": 3000, "liliia-pavlenko": 3000 } },
    { id: "face-care", name: "Догляд за обличчям Mr.Scrubber", durationMin: 60, description: "Комплексна процедура для очищення, зволоження та відновлення шкіри.",
      prices: { "oleh-dok": 600, "liubov-zainchkovska": 600, "liliia-pavlenko": 600, "daryna-badio": 600 } },
    { id: "scalp-care", name: "Догляд за шкірою голови Nevitaly", durationMin: 15, description: "Професійний догляд для глибокого очищення, відновлення та оздоровлення шкіри голови.",
      prices: { "oleh-dok": 350, "liubov-zainchkovska": 350, "liliia-pavlenko": 350, "daryna-badio": 350, "dmytro-puhach": 350 } },
    { id: "scalp-peeling", name: "Пілінг шкіри голови Luxina", durationMin: 15, description: "Професійна процедура глибокого очищення шкіри голови.",
      prices: { "oleh-dok": 150, "liubov-zainchkovska": 150, "liliia-pavlenko": 150, "daryna-badio": 150, "roman-mykhailovskyi": 150, "dmytro-puhach": 150 } },
    { id: "styling", name: "Укладання волосся", durationMin: 15, description: "Професійне укладання з використанням преміальних стайлінгових засобів.",
      prices: { "oleh-dok": 150, "liubov-zainchkovska": 150, "liliia-pavlenko": 150, "daryna-badio": 150 } }
  ],
  team: [
    { slug: "oleh-dok", name: "Олег Док", role: "Барбер", rating: 5.0, instagram: "https://www.instagram.com/olegdok_/", easyweekId: 319634 },
    { slug: "liubov-zainchkovska", name: "Люба Зайнчковська", role: "Барбер", rating: 5.0, instagram: "https://www.instagram.com/luybka_barber/", easyweekId: 319649 },
    { slug: "liliia-pavlenko", name: "Лілія Павленко", role: "Барбер", rating: 5.0, instagram: "https://www.instagram.com/pavlenko_lilya_/", easyweekId: 329977 },
    { slug: "daryna-badio", name: "Дарина Бадьо", role: "Барбер", rating: 5.0, instagram: "https://www.instagram.com/darina.bado/", easyweekId: 330004 },
    { slug: "roman-mykhailovskyi", name: "Роман Михайловський", role: "Молодший барбер", rating: null, instagram: "https://www.instagram.com/rmn_mkhlvski/", easyweekId: 346199 },
    { slug: "dmytro-puhach", name: "Дмитро Пугач", role: "Молодший барбер", rating: null, instagram: "https://www.instagram.com/puhach.dm/", easyweekId: 349136 }
  ],
  // width / height: the photo's own size, so the masonry keeps its place before the photo loads.
  // New photos: WebP, at most 1200 px wide (a phone at 3x fills the lightbox with that), about 100-250 KB.
  // work-02 is a grainy photo that WebP compresses badly at 1200 px: it is 1000 px wide instead.
  // TODO: alt texts name only the barber; describe each cut when possible.
  // barber: team slug; the barber's profile lists their works. thumb: a 600px copy for phones and the orbit
  // (photos that are small already have none).
  works: [
    { src: "/images/works/work-01.webp", thumb: "/images/works/thumbs/work-01.webp", width: 1200, height: 1600, barber: "liubov-zainchkovska", alt: "Робота барбера Люби Зайнчковської, фото 1, Strand" },
    { src: "/images/works/work-02.webp", thumb: "/images/works/thumbs/work-02.webp", width: 1000, height: 1333, barber: "liubov-zainchkovska", alt: "Робота барбера Люби Зайнчковської, фото 2, Strand" },
    { src: "/images/works/work-03.webp", width: 612, height: 654, barber: "oleh-dok", alt: "Робота барбера Олега Дока, фото 3, Strand" },
    { src: "/images/works/work-04.webp", thumb: "/images/works/thumbs/work-04.webp", width: 1200, height: 1600, barber: "liubov-zainchkovska", alt: "Робота барбера Люби Зайнчковської, фото 4, Strand" },
    { src: "/images/works/work-05.webp", thumb: "/images/works/thumbs/work-05.webp", width: 1200, height: 1600, barber: "liubov-zainchkovska", alt: "Робота барбера Люби Зайнчковської, фото 5, Strand" },
    { src: "/images/works/work-06.webp", thumb: "/images/works/thumbs/work-06.webp", width: 1200, height: 1600, barber: "liubov-zainchkovska", alt: "Робота барбера Люби Зайнчковської, фото 6, Strand" },
    // TODO: work-07, 09, 11, 13–15 are ~400px screenshots, soft on retina and in the lightbox; swap for originals.
    { src: "/images/works/work-07.webp", width: 426, height: 391, barber: "oleh-dok", alt: "Робота барбера Олега Дока, фото 7, Strand" },
    { src: "/images/works/work-08.webp", thumb: "/images/works/thumbs/work-08.webp", width: 1200, height: 1600, barber: "liubov-zainchkovska", alt: "Робота барбера Люби Зайнчковської, фото 8, Strand" },
    { src: "/images/works/work-09.webp", width: 399, height: 351, barber: "oleh-dok", alt: "Робота барбера Олега Дока, фото 9, Strand" },
    { src: "/images/works/work-10.webp", thumb: "/images/works/thumbs/work-10.webp", width: 1200, height: 1600, barber: "liubov-zainchkovska", alt: "Робота барбера Люби Зайнчковської, фото 10, Strand" },
    { src: "/images/works/work-11.webp", width: 398, height: 415, barber: "oleh-dok", alt: "Робота барбера Олега Дока, фото 11, Strand" },
    { src: "/images/works/work-12.webp", thumb: "/images/works/thumbs/work-12.webp", width: 1200, height: 1600, barber: "liubov-zainchkovska", alt: "Робота барбера Люби Зайнчковської, фото 12, Strand" },
    { src: "/images/works/work-13.webp", width: 462, height: 401, barber: "oleh-dok", alt: "Робота барбера Олега Дока, фото 13, Strand" },
    { src: "/images/works/work-14.webp", width: 404, height: 333, barber: "oleh-dok", alt: "Робота барбера Олега Дока, фото 14, Strand" },
    { src: "/images/works/work-15.webp", width: 480, height: 462, barber: "oleh-dok", alt: "Робота барбера Олега Дока, фото 15, Strand" },
  ],
  googleReviews: [
    {
      author: "Natalya Kucheruk", rating: 5, url: "https://maps.app.goo.gl/eeA8DsvBu7vETwUQ9",
      text: "З Лілею та її професійним підходом ми вже не перший рік і це говорить саме за себе!",
    },
    {
      author: "Сніжана", rating: 5, url: "https://maps.app.goo.gl/v3ay7okW5zZhC31BA",
      text: "Приємна атмосфера, стильний та затишний простір, де справді комфортно перебувати☺️",
    },
    {
      author: "Назар Ильминский", rating: 5, url: "https://maps.app.goo.gl/HmTtA1UquSEK8V687",
      text: "Гарний сервіс, привітний адмін.  Майстер, який надав послугу профі, врахував всі мої побажання 🤝🔥🔝",
    },
    {
      author: "Анна Чуріна", rating: 5, url: "https://maps.app.goo.gl/bbCefDVvrUaLoBTS6",
      text: "Майстри уважні до деталей, працюють якісно й акуратно. Завжди чудовий результат, сервіс і ставлення до клієнтів.",
    },
  ],
  // ---- UI copy (every visible string that is not business data) ----
  // Need a new string later? Add it here first, then use it in the component.
  ui: {
    nav: [
      { id: "about", label: "Про нас" },
      { id: "services", label: "Послуги й ціни" },
      { id: "team", label: "Майстри" },
      { id: "works", label: "Роботи" },
      { id: "reviews", label: "Відгуки" },
      { id: "contacts", label: "Контакти" }
    ],
    cta: {
      book: "Записатися онлайн",
      bookByPhone: "Запис за телефоном", // the main action while the online form is off (no booking endpoint)
      bookAgain: "Записатися ще раз",
      services: "Послуги й ціни",
      call: "Зателефонувати",
      route: "Маршрут",
      openMap: "Відкрити на карті",
      skip: "Перейти до вмісту",
      skipIntro: "Пропустити анімацію", // jumps past the hero's cut and flight to the section under it
      bookWithBarber: "Записатися до майстра",
      bookShort: "Запис",
      // What is still to choose once EasyWeek opens (booking.js externalChoiceFor), shown beside price-row links.
      handoff: {
        time: "В EasyWeek майстер і послуга вже обрані. Якщо з’являться додаткові послуги, оберіть потрібні або натисніть «Пропустити». Далі оберіть час.",
        barber: "В EasyWeek послуга вже обрана. Якщо з’являться додаткові послуги, їх можна пропустити. Далі оберіть майстра й час.",
        service: "В EasyWeek майстер уже обраний. Оберіть послугу, за потреби пропустіть додаткові й виберіть час.",
        all: "У EasyWeek оберете майстра, послугу й час."
      },
      moreWorks: "Більше робіт в Instagram",
      menu: "Меню",
      close: "Закрити"
    },
    bookingWidget: {
      frameTitle: "Онлайн-запис STRAND через EasyWeek",
      loading: "Завантажуємо EasyWeek…",
      loadSlow: "EasyWeek ще завантажується. Ви можете відкрити запис напряму.",
      openDirect: "Відкрити EasyWeek напряму",
      continue: "Продовжити запис"
    },
    status: { open: "Відчинено до {time}", reopens: "Зачинено · з {time}", closed: "Зараз зачинено" }, // {time}: HH:MM from `hours`
    hero: { subline: "Барбершоп у Житомирі", playVideo: "Відтворити відео", pauseVideo: "Призупинити відео" },
    alt: {
      hero: "Барбершоп Strand у Житомирі",
      about: "Зал Strand із барберськими кріслами",
      aboutTools: "Машинки та інструменти на робочому місці барбера",
      facade: "Фасад барбершопу з вивіскою STRAND",
    },
    sections: { about: "Про нас", services: "Послуги й ціни", team: "Майстри", works: "Наші роботи", reviews: "Відгуки", faq: "Поширені запитання", contacts: "Контакти" },
    amenities: "Зручності барбершопу",
    services: {
      main: "Стрижки та борода", more: "Догляд і тонування", priceNote: "Відкрийте послугу, щоб побачити ціни майстрів і записатися.", from: "від",
      priceNotice: {
        easyweek: "Підсумкову вартість перевірте в EasyWeek під час запису.",
        cached: "Показуємо останній збережений прайс. Якщо ціни змінилися, уточніть вартість телефоном.",
        partial: "Частину цін показуємо за базовим прайсом. Уточніть вартість телефоном.",
        fallback: "Показуємо орієнтовні ціни. Актуальну вартість можна уточнити телефоном."
      }
    },
    faq: {
      booking: "Як записатися?",
      external: "В EasyWeek оберіть майстра, послугу та вільний час. Якщо з’являться додаткові послуги, їх можна пропустити. Також можна записатися телефоном.",
      form: "Оберіть послугу й час у формі та надішліть заявку. Ми зателефонуємо для підтвердження.",
      phone: "Зателефонуйте, щоб обрати послугу й домовитися про час.",
      barber: "Як обрати майстра?",
      barberAnswer: "У профілі майстра є роботи, перелік послуг, тривалість і ціни. Записатися можна одразу з профілю.",
      price: "Де подивитися вартість і тривалість?",
      priceAnswer: "Тривалість видно в рядку послуги. Відкрийте рядок, щоб порівняти ціни майстрів. Позначка «від» вказує на мінімальну вартість.",
      today: "Як дізнатися, чи є місце сьогодні?",
      todayAnswer: "Перевірте вільний час у відкритому розкладі. Якщо сьогодні зручного часу немає, можна зателефонувати й уточнити.",
      move: "Як перенести або скасувати запис?",
      moveAnswer: "Зателефонуйте в барбершоп. Підкажемо, як змінити ваш запис.",
      kids: "З якого віку можна записати дитину?",
      perm: "Чи потрібна консультація перед біозавивкою?",
      location: "Де ви знаходитеся?"
    },
    units: { min: "хв", hour: "год", currency: "₴" },
    team: { instagram: "Instagram", instagramProfile: "Переглянути Instagram", serviceExamples: "Приклади послуг", prices: "Ціни майстра", rating: "Рейтинг", profile: "Профіль майстра", works: "Роботи майстра" },
    works: { author: "Майстер", openPhoto: "Відкрити фото", prev: "Попереднє фото", next: "Наступне фото", showAll: "Показати всі роботи", collapse: "Згорнути роботи", toGrid: "До сітки" },
    brand: { sub: "Barbershop" },
    reviews: {
      count: ["відгук", "відгуки", "відгуків"],
      onGoogle: "у Google",
      googleMaps: "Google Maps", // Google's attribution: keep as is, never translate
      url: "https://www.google.com/maps/place/Strand+Barbershop/data=!4m4!3m3!1s0x472c6571fd54746b:0xdae5e9097b57c4b!9m1!1b1",
      all: "Усі відгуки в Google Maps",
      excerpts: "Вибрані цитати з Google Maps",
      order: "Відгуки з Google Maps, впорядковані за релевантністю. Google не перевіряє відгуки, але видаляє неправдиві.",
      open: "Відкрити в Google Maps",
      translated: "Перекладено Google",
      ratingOf: "Оцінка"
    },
    contacts: {
      address: "Адреса",
      phone: "Телефон",
      hours: "Графік роботи",
      today: "Сьогодні",
      map: "Strand на карті Google",
      closed: "Вихідний",
      everyDay: "Щодня", // one row instead of seven when every day has the same hours
      days: { mon: "Понеділок", tue: "Вівторок", wed: "Середа", thu: "Четвер", fri: "П'ятниця", sat: "Субота", sun: "Неділя" }
    },
    form: {
      title: "Запис онлайн",
      subtitle: "Залиште заявку — ми зателефонуємо для підтвердження",
      fields: { name: "Ім'я", phone: "Телефон", barber: "Майстер", service: "Послуга", addons: "Додаткові послуги", date: "Дата", time: "Час", comment: "Коментар (необов'язково)" },
      addonsFull: "Решта послуг не вміщається в один запис — напишіть про них у коментарі.",
      addonsAdd: "+ Додати послугу",
      addonsHide: "Згорнути",
      addonsChosen: "Обрано:",
      steps: { choice: "Майстер і послуга", when: "Дата і час", contacts: "Ваші контакти" },
      calendar: { prev: "Попередній місяць", next: "Наступний місяць", expand: "Календар", collapse: "Згорнути" },
      summary: { title: "Ваш запис", barber: "Майстер", services: "Послуги", when: "Дата і час", duration: "Тривалість", total: "Разом", empty: "—" },
      ticket: { title: "Ваш талон", stub: "Контроль" },
      placeholders: { name: "Ваше ім'я", phone: "+380 XX XXX XX XX", barber: "Оберіть майстра", service: "Оберіть послугу", comment: "Побажання до стрижки" },
      submit: "Записатись",
      sending: "Надсилаємо…",
      consent: "Натискаючи «Записатись», ви погоджуєтесь на обробку персональних даних для запису.",
      serviceReset: "Цей майстер не виконує обрану послугу — оберіть іншу.",
      change: "Змінити", // shows every barber again when one came chosen (a price row, a profile)
      notOffered: "Не виконує цю послугу",
      errors: {
        nameRequired: "Вкажіть ім'я",
        nameShort: "Ім'я має містити щонайменше 2 літери",
        phoneRequired: "Вкажіть номер телефону",
        phoneInvalid: "Введіть номер у форматі +380 XX XXX XX XX",
        barberRequired: "Оберіть майстра",
        serviceRequired: "Оберіть послугу",
        dateRequired: "Оберіть дату",
        timeRequired: "Оберіть час"
      },
      slots: {
        loading: "Перевіряємо вільний час…",
        pickService: "Оберіть майстра та послугу, щоб побачити вільний час",
        none: "На цей день вільного часу немає — оберіть іншу дату або майстра.",
        taken: "Цей час уже недоступний. Список оновлено — оберіть інший.",
        loadFailed: "Не вдалося завантажити вільний час, тож обрати його поки не можна. Спробуйте ще раз або зателефонуйте — запишемо вас по телефону:",
        stale: "Не вдалося оновити список. Показуємо вільний час з останньої перевірки — перед записом перевіримо його ще раз.",
        retry: "Перевірити ще раз"
      },
      success: "Заявку отримано. Зателефонуємо для підтвердження",
      errorText: "Не вдалося надіслати заявку. Зателефонуйте нам:",
      unavailable: "Онлайн-запис тимчасово не працює. Зателефонуйте — запишемо вас на зручний час.",
      external: "В EasyWeek можна обрати майстра, послугу й вільний час."
    }
  }
};
