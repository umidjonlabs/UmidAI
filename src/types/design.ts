export type DesignPresetId =
  | 'obsidian'
  | 'arctic'
  | 'midnight_cobalt'
  | 'ivory_editorial'
  | 'forest_emerald'
  | 'graphite_bronze'
  | 'nordic_slate'
  | 'cyber_matrix'
  | 'royal_violet'
  | 'terracotta_sand'
  | 'sakura_mist'
  | 'crimson_noir'
  | 'aurora_teal'
  | 'solar_gold'
  | 'ocean_deep'
  | 'lavender_silk'
  | 'champagne_atelier'
  | 'monolith_zinc'
  | 'imperial_emerald'
  | 'cyber_indigo';

export type BackdropStyle =
  | 'orbital_brand'
  | 'aurora_waves'
  | 'solar_orbits'
  | 'pulse_waves'
  | 'neural_constellation'
  | 'prism_beams'
  | 'particle_nebula'
  | 'matrix_rain'
  | 'cyber_grid'
  | 'sacred_geometry'
  | 'starfield_mesh'
  | 'blueprint_studio'
  | 'kinetic_ribbons'
  | 'isometric_cubes'
  | 'harmonic_waves'
  | 'horizon_aurora'
  | 'minimal_watermark'
  | 'minimal_clean';

export type ChatDensity = 'standard' | 'wide';
export type UiSurfaceStyle = 'soft' | 'glass' | 'crisp';

export interface DesignPresetDefinition {
  id: DesignPresetId;
  mode: 'dark' | 'light';
  fontLabel: string;
  swatches: [string, string, string]; // [canvas, surface, accent]
  names: {
    uz_latn: string;
    uz_cyrl: string;
    ru: string;
    en: string;
  };
  descriptions: {
    uz_latn: string;
    uz_cyrl: string;
    ru: string;
    en: string;
  };
}

export interface BackdropStyleDefinition {
  id: BackdropStyle;
  names: {
    uz_latn: string;
    uz_cyrl: string;
    ru: string;
    en: string;
  };
  descriptions: {
    uz_latn: string;
    uz_cyrl: string;
    ru: string;
    en: string;
  };
}

export const BACKDROP_STYLES: BackdropStyleDefinition[] = [
  {
    id: 'orbital_brand',
    names: {
      uz_latn: 'Orbital UmidjonAi',
      uz_cyrl: 'Орбитал UmidjonAi',
      ru: 'Орбита UmidjonAi',
      en: 'Orbital UmidjonAi',
    },
    descriptions: {
      uz_latn: 'Xira aylanuvchi halqa va mayin nur',
      uz_cyrl: 'Хира айланувчи ҳалқа ва майин нур',
      ru: 'Мягкое вращающееся кольцо бренда',
      en: 'Dimmed rotating ring & studio glow',
    },
  },
  {
    id: 'aurora_waves',
    names: {
      uz_latn: 'Avrora Toʻlqinlari',
      uz_cyrl: 'Аврора Тўлқинлари',
      ru: 'Северное сияние',
      en: 'Aurora Ribbons',
    },
    descriptions: {
      uz_latn: 'Suzuvchi rang nurlari + orbital yozuv',
      uz_cyrl: 'Сузувчи ранг нурлари + орбитал ёзув',
      ru: 'Плавные волны света и орбита',
      en: 'Flowing ambient light + orbital mark',
    },
  },
  {
    id: 'solar_orbits',
    names: {
      uz_latn: 'Sayyora Orbitalari',
      uz_cyrl: 'Сайёра Орбиталари',
      ru: 'Планетарные орбиты',
      en: 'Planetary Orbits',
    },
    descriptions: {
      uz_latn: 'Koʻp qavatli aylanuvchi sayyora halqalari',
      uz_cyrl: 'Кўп қаватли айланувчи сайёра ҳалқалари',
      ru: 'Многослойные вращающиеся орбиты',
      en: 'Multi-ring kinetic planetary trajectories',
    },
  },
  {
    id: 'pulse_waves',
    names: {
      uz_latn: 'Toʻlqinli Impuls',
      uz_cyrl: 'Тўлқинли Импульс',
      ru: 'Волновой импульс',
      en: 'Acoustic Ripples',
    },
    descriptions: {
      uz_latn: 'Kengayib turuvchi silliq halqa toʻlqinlari',
      uz_cyrl: 'Кенгайиб турувчи силлиқ ҳалқа тўлқинлари',
      ru: 'Расходящиеся концентрические волны',
      en: 'Expanding concentric sonar waves',
    },
  },
  {
    id: 'neural_constellation',
    names: {
      uz_latn: 'Neyron Tarmoq',
      uz_cyrl: 'Нейрон Тармоқ',
      ru: 'Нейронная сеть',
      en: 'Neural Mesh',
    },
    descriptions: {
      uz_latn: 'Harakatlanuvchi sinaptik nuqtalar va chiziqlar',
      uz_cyrl: 'Ҳаракатланувчи синаптик нуқталар ва чизиқлар',
      ru: 'Движущаяся сеть связей и узлов',
      en: 'Drifting geometric neural constellation',
    },
  },
  {
    id: 'prism_beams',
    names: {
      uz_latn: 'Prizma Nurlari',
      uz_cyrl: 'Призма Нурлари',
      ru: 'Лучи призмы',
      en: 'Kinetic Prism Beams',
    },
    descriptions: {
      uz_latn: 'Silliq siljiydigan shisha yorugʻlik nurlari',
      uz_cyrl: 'Силлиқ силжийдиган шиша ёруғлик нурлари',
      ru: 'Скользящие диагональные лучи света',
      en: 'Gliding diagonal studio light shafts',
    },
  },
  {
    id: 'particle_nebula',
    names: {
      uz_latn: 'Koinot Tumanligi',
      uz_cyrl: 'Коинот Туманлиги',
      ru: 'Космическая туманность',
      en: 'Cosmic Nebula',
    },
    descriptions: {
      uz_latn: 'Suzuvchi yulduz zarralari va fazo nuri',
      uz_cyrl: 'Сузувчи юлдуз зарралари ва фазо нури',
      ru: 'Плывущие звёзды и сияние космоса',
      en: 'Twinkling drifting stardust parallax',
    },
  },
  {
    id: 'matrix_rain',
    names: {
      uz_latn: 'Raqamli Yomgʻir',
      uz_cyrl: 'Рақамли Ёмғир',
      ru: 'Цифровой поток',
      en: 'Kinetic Data Rain',
    },
    descriptions: {
      uz_latn: 'Pastga oquvchi nozik nurli chiziqlar',
      uz_cyrl: 'Пастга оқувчи нозик нурли чизиқлар',
      ru: 'Вертикальные падающие потоки света',
      en: 'Smooth vertical falling light streams',
    },
  },
  {
    id: 'cyber_grid',
    names: {
      uz_latn: 'Kiber Toʻr & Radar',
      uz_cyrl: 'Кибер Тўр ва Радар',
      ru: 'Кибер-сетка и радар',
      en: 'Cyber Grid & Radar',
    },
    descriptions: {
      uz_latn: 'Aylanuvchi radar nuri va skaner chizigʻi',
      uz_cyrl: 'Айланувчи радар нури ва сканер чизиғи',
      ru: 'Вращающийся радар и сканер сетки',
      en: 'Sweeping radar beam + horizon scanline',
    },
  },
  {
    id: 'sacred_geometry',
    names: {
      uz_latn: 'Geometrik Mandala',
      uz_cyrl: 'Геометрик Мандала',
      ru: 'Геометрия и компас',
      en: 'Architectural Compass',
    },
    descriptions: {
      uz_latn: 'Qarama-qarshi aylanuvchi sharqona naqshlar',
      uz_cyrl: 'Қарама-қарши айланувчи шарқона нақшлар',
      ru: 'Вращающиеся навстречу орнаменты',
      en: 'Counter-rotating octagonal precision rings',
    },
  },
  {
    id: 'starfield_mesh',
    names: {
      uz_latn: 'Yulduzli Fazolar',
      uz_cyrl: 'Юлдузли Фазолар',
      ru: 'Звёздное созвездие',
      en: 'Starlight Drift',
    },
    descriptions: {
      uz_latn: 'Astalik bilan suzuvchi yulduzli osmon',
      uz_cyrl: 'Асталик билан сузувчи юлдузли осмон',
      ru: 'Медленно плывущее звёздное поле',
      en: 'Slow parallax starfield & orbital halo',
    },
  },
  {
    id: 'blueprint_studio',
    names: {
      uz_latn: 'Muhandislik Chizmasi',
      uz_cyrl: 'Муҳандислик Чизмаси',
      ru: 'Инженерный чертёж',
      en: 'Architect Blueprint',
    },
    descriptions: {
      uz_latn: 'Aylanuvchi gradus shkalasi va oʻqlar',
      uz_cyrl: 'Айланувчи градус шкаласи ва ўқлар',
      ru: 'Вращающаяся шкала и оси чертежа',
      en: 'Rotating dial crosshairs & blueprint grid',
    },
  },
  {
    id: 'kinetic_ribbons',
    names: {
      uz_latn: 'Ipak Nurlari',
      uz_cyrl: 'Ипак Нурлари',
      ru: 'Шёлковые ленты',
      en: 'Silk Light Ribbons',
    },
    descriptions: {
      uz_latn: 'Silliq siljiydigan ipak yorugʻlik lentalari',
      uz_cyrl: 'Силлиқ силжийдиган ипак ёруғлик ленталари',
      ru: 'Плавные скользящие световые ленты',
      en: 'Fluid diagonal silk ribbons in motion',
    },
  },
  {
    id: 'isometric_cubes',
    names: {
      uz_latn: 'Izometrik Toʻr',
      uz_cyrl: 'Изометрик Тўр',
      ru: 'Изометрическая сетка',
      en: 'Isometric Lattice',
    },
    descriptions: {
      uz_latn: 'Mayin suzuvchi geometrik romb chizmalari',
      uz_cyrl: 'Майин сузувчи геометрик ромб чизмалари',
      ru: 'Плывущая геометрическая изометрия',
      en: 'Slow-panning architectural diamond lattice',
    },
  },
  {
    id: 'harmonic_waves',
    names: {
      uz_latn: 'Garmonik Toʻlqin',
      uz_cyrl: 'Гармоник Тўлқин',
      ru: 'Гармонические волны',
      en: 'Harmonic Sine Waves',
    },
    descriptions: {
      uz_latn: 'Tinch oquvchi vektor sinusoida toʻlqinlari',
      uz_cyrl: 'Тинч оқувчи вектор синусоида тўлқинлари',
      ru: 'Плавные векторные синусоиды света',
      en: 'Layered flowing harmonic frequency curves',
    },
  },
  {
    id: 'horizon_aurora',
    names: {
      uz_latn: 'Ufq Shafaqi',
      uz_cyrl: 'Уфқ Шафағи',
      ru: 'Горизонт сияния',
      en: 'Horizon Glow & Dial',
    },
    descriptions: {
      uz_latn: 'Ufqdagi iliq shafaq va sokin aylanish',
      uz_cyrl: 'Уфқдаги илиқ шафақ ва сокин айланиш',
      ru: 'Свечение горизонта и плавный компас',
      en: 'Elevated horizon luminescence + studio dial',
    },
  },
  {
    id: 'minimal_watermark',
    names: {
      uz_latn: 'Sokin UmidjonAi',
      uz_cyrl: 'Сокин UmidjonAi',
      ru: 'Тихий бренд',
      en: 'Pure Orbital Mark',
    },
    descriptions: {
      uz_latn: 'Faqat xira aylanuvchi UmidjonAi yozuvi',
      uz_cyrl: 'Фақат хира айланувчи UmidjonAi ёзуви',
      ru: 'Только мягкий вращающийся логотип',
      en: 'Pure dimmed rotating UmidjonAi only',
    },
  },
  {
    id: 'minimal_clean',
    names: {
      uz_latn: 'Sof Minimal',
      uz_cyrl: 'Соф Минимал',
      ru: 'Чистый минимал',
      en: 'Minimal Ambient',
    },
    descriptions: {
      uz_latn: 'Faqat sokin gradient fon',
      uz_cyrl: 'Фақат сокин градиент фон',
      ru: 'Только спокойный градиент фона',
      en: 'Pure quiet surface gradient only',
    },
  },
];

export const DESIGN_PRESETS: DesignPresetDefinition[] = [
  {
    id: 'obsidian',
    mode: 'dark',
    fontLabel: 'Outfit · Plus Jakarta',
    swatches: ['#111317', '#1b1e25', '#f8fafc'],
    names: {
      uz_latn: 'Obsidian Studiya',
      uz_cyrl: 'Обсидиан Студия',
      ru: 'Обсидиан Студио',
      en: 'Obsidian Studio',
    },
    descriptions: {
      uz_latn: 'Qorongʻi minimalist klassika',
      uz_cyrl: 'Қоронғи минималист классика',
      ru: 'Тёмный минималистичный стандарт',
      en: 'Classic deep obsidian minimalism',
    },
  },
  {
    id: 'arctic',
    mode: 'light',
    fontLabel: 'Outfit · Plus Jakarta',
    swatches: ['#ffffff', '#f1f5f9', '#0f172a'],
    names: {
      uz_latn: 'Arktika Yorugʻ',
      uz_cyrl: 'Арктика Ёруғ',
      ru: 'Арктический светлый',
      en: 'Arctic Daylight',
    },
    descriptions: {
      uz_latn: 'Shaffof oq va tiniq kontrast',
      uz_cyrl: 'Шаффоф оқ ва тиниқ контраст',
      ru: 'Чистый белый лист и чёткий контраст',
      en: 'Crisp Swiss paper with high contrast',
    },
  },
  {
    id: 'midnight_cobalt',
    mode: 'dark',
    fontLabel: 'Outfit · Manrope',
    swatches: ['#0b111e', '#141e33', '#3b82f6'],
    names: {
      uz_latn: 'Kobalt Arxitektura',
      uz_cyrl: 'Кобальт Архитектура',
      ru: 'Кобальт Архитектор',
      en: 'Cobalt Architect',
    },
    descriptions: {
      uz_latn: 'Muhandislik uchun koʻk-slate uslub',
      uz_cyrl: 'Муҳандислик учун кўк-слейт услуб',
      ru: 'Глубокий синий для анализа и кода',
      en: 'Deep maritime slate for systems & code',
    },
  },
  {
    id: 'ivory_editorial',
    mode: 'light',
    fontLabel: 'Playfair · Lora',
    swatches: ['#faf9f5', '#efebe3', '#14532d'],
    names: {
      uz_latn: 'Tahririy Nashr',
      uz_cyrl: 'Таҳририй Нашр',
      ru: 'Журнальный стиль',
      en: 'Editorial Broadsheet',
    },
    descriptions: {
      uz_latn: 'Mutolaa va yozuv uchun iliq serif',
      uz_cyrl: 'Мутолаа ва ёзув учун илиқ сериф',
      ru: 'Тёплая бумага и книжная типографика',
      en: 'Warm paper surface with book typography',
    },
  },
  {
    id: 'forest_emerald',
    mode: 'dark',
    fontLabel: 'Bricolage · DM Sans',
    swatches: ['#0c1311', '#15221e', '#10b981'],
    names: {
      uz_latn: 'Zumrad Oʻrmon',
      uz_cyrl: 'Зумрад Ўрмон',
      ru: 'Изумрудный лес',
      en: 'Verdant Emerald',
    },
    descriptions: {
      uz_latn: 'Koʻzni asrovchi sokin yashil tun',
      uz_cyrl: 'Кўзни асровчи сокин яшил тун',
      ru: 'Спокойный изумрудный тон для работы',
      en: 'Calm dark botanical tone for deep focus',
    },
  },
  {
    id: 'graphite_bronze',
    mode: 'dark',
    fontLabel: 'Outfit · DM Sans',
    swatches: ['#141414', '#212121', '#d97706'],
    names: {
      uz_latn: 'Grafit va Bronza',
      uz_cyrl: 'Графит ва Бронза',
      ru: 'Графит и бронза',
      en: 'Graphite & Amber',
    },
    descriptions: {
      uz_latn: 'Monoxrom grafit va iliq urgʻu',
      uz_cyrl: 'Монохром графит ва илиқ урғу',
      ru: 'Монохромный графит с тёплым акцентом',
      en: 'Precision monochrome graphite & amber',
    },
  },
  {
    id: 'nordic_slate',
    mode: 'light',
    fontLabel: 'Outfit · Plus Jakarta',
    swatches: ['#f4f7fb', '#e6edf6', '#0284c7'],
    names: {
      uz_latn: 'Skandinaviya Muz',
      uz_cyrl: 'Скандинавия Муз',
      ru: 'Скандинавский лёд',
      en: 'Nordic Glacier',
    },
    descriptions: {
      uz_latn: 'Salqin havorang va toza muvozanat',
      uz_cyrl: 'Салқин ҳаворанг ва тоза мувозанат',
      ru: 'Прохладный голубой и чистая геометрия',
      en: 'Cool Nordic mist with sky-blue precision',
    },
  },
  {
    id: 'cyber_matrix',
    mode: 'dark',
    fontLabel: 'Bricolage · DM Sans',
    swatches: ['#070a0f', '#0f1724', '#06b6d4'],
    names: {
      uz_latn: 'Kiber Terminal',
      uz_cyrl: 'Кибер Терминал',
      ru: 'Кибер Терминал',
      en: 'Cyber Terminal',
    },
    descriptions: {
      uz_latn: 'Dasturchilar uchun texnologik neon',
      uz_cyrl: 'Дастурчилар учун технологик неон',
      ru: 'Технологичный неон для разработчиков',
      en: 'Precision cyan telemetry for builders',
    },
  },
  {
    id: 'royal_violet',
    mode: 'dark',
    fontLabel: 'Outfit · Manrope',
    swatches: ['#0c0a18', '#17132c', '#a855f7'],
    names: {
      uz_latn: 'Qirollik Binafsha',
      uz_cyrl: 'Қироллик Бинафша',
      ru: 'Королевский аметист',
      en: 'Royal Amethyst',
    },
    descriptions: {
      uz_latn: 'Chuqur indigo va binafsha uygʻunligi',
      uz_cyrl: 'Чуқур индиго ва бинафша уйғунлиги',
      ru: 'Глубокий индиго и бархатный аметист',
      en: 'Velvet indigo night with violet glow',
    },
  },
  {
    id: 'terracotta_sand',
    mode: 'light',
    fontLabel: 'Playfair · DM Sans',
    swatches: ['#fbf7f1', '#f1e7da', '#c2410c'],
    names: {
      uz_latn: 'Issiq Qum & Loy',
      uz_cyrl: 'Иссиқ Қум ва Лой',
      ru: 'Терракота и песок',
      en: 'Terracotta Atelier',
    },
    descriptions: {
      uz_latn: 'Quyoshli krem va tabiiy terrakota',
      uz_cyrl: 'Қуёшли крем ва табиий терракота',
      ru: 'Тёплый травертин и терракотовый акцент',
      en: 'Sun-warmed travertine & earthen clay',
    },
  },
  {
    id: 'sakura_mist',
    mode: 'light',
    fontLabel: 'Outfit · Plus Jakarta',
    swatches: ['#fdf8fa', '#f6eaf0', '#be185d'],
    names: {
      uz_latn: 'Sakura Tumani',
      uz_cyrl: 'Сакура Тумани',
      ru: 'Туман сакуры',
      en: 'Sakura Pearl',
    },
    descriptions: {
      uz_latn: 'Mayin marvarid va yoqimli atirgul',
      uz_cyrl: 'Майин марварид ва ёқимли атиргул',
      ru: 'Нежный жемчуг и глубокий розовый',
      en: 'Soft pearl blush with rosewood contrast',
    },
  },
  {
    id: 'crimson_noir',
    mode: 'dark',
    fontLabel: 'Bricolage · DM Sans',
    swatches: ['#0e0a0b', '#1b1215', '#e11d48'],
    names: {
      uz_latn: 'Qizil Noir',
      uz_cyrl: 'Қизил Ноир',
      ru: 'Карбон и рубин',
      en: 'Crimson Noir',
    },
    descriptions: {
      uz_latn: 'Qora karbon va yorqin rubin aktsenti',
      uz_cyrl: 'Қора карбон ва ёрқин рубин акценти',
      ru: 'Угольный карбон с рубиновым акцентом',
      en: 'Matte carbon dark with ruby accents',
    },
  },
  {
    id: 'aurora_teal',
    mode: 'dark',
    fontLabel: 'Bricolage · Manrope',
    swatches: ['#081418', '#0f2329', '#2dd4bf'],
    names: {
      uz_latn: 'Avrora Firuza',
      uz_cyrl: 'Аврора Фируза',
      ru: 'Бирюзовая Аврора',
      en: 'Aurora Teal',
    },
    descriptions: {
      uz_latn: 'Shimoliy shafaq va firuza yorqinligi',
      uz_cyrl: 'Шимолий шафақ ва фируза ёрқинлиги',
      ru: 'Северное сияние и бирюзовый тон',
      en: 'Northern lights & crystalline teal',
    },
  },
  {
    id: 'solar_gold',
    mode: 'dark',
    fontLabel: 'Playfair · DM Sans',
    swatches: ['#12100b', '#1f1b12', '#eab308'],
    names: {
      uz_latn: 'Oltin Imperiya',
      uz_cyrl: 'Олтин Империя',
      ru: 'Золотой Люкс',
      en: 'Solar Gold Studio',
    },
    descriptions: {
      uz_latn: 'Qora baxmal va tillarang hashamat',
      uz_cyrl: 'Қора бахмал ва тилларанг ҳашамат',
      ru: 'Тёмный бархат и золотой блеск',
      en: 'Obsidian velvet with warm sovereign gold',
    },
  },
  {
    id: 'ocean_deep',
    mode: 'dark',
    fontLabel: 'Outfit · Plus Jakarta',
    swatches: ['#07111b', '#0d1f30', '#38bdf8'],
    names: {
      uz_latn: 'Chuqur Okean',
      uz_cyrl: 'Чуқур Океан',
      ru: 'Глубокий Океан',
      en: 'Abyssal Ocean',
    },
    descriptions: {
      uz_latn: 'Tinch dengiz tubi va moviy nur',
      uz_cyrl: 'Тинч денгиз туби ва мовий нур',
      ru: 'Глубина океана и небесный свет',
      en: 'Quiet abyssal blue with cerulean accents',
    },
  },
  {
    id: 'lavender_silk',
    mode: 'light',
    fontLabel: 'Manrope · Outfit',
    swatches: ['#f8f6fc', '#ede9f7', '#6d28d9'],
    names: {
      uz_latn: 'Lavanda Ipak',
      uz_cyrl: 'Лаванда Ипак',
      ru: 'Лавандовый Шёлк',
      en: 'Lavender Silk',
    },
    descriptions: {
      uz_latn: 'Yengil binafsha ipak va tiniq oq',
      uz_cyrl: 'Енгил бинафша ипак ва тиниқ оқ',
      ru: 'Нежная лаванда и шёлковый свет',
      en: 'Airy lavender silk with royal violet ink',
    },
  },
  {
    id: 'champagne_atelier',
    mode: 'light',
    fontLabel: 'Playfair · Lora',
    swatches: ['#faf6ef', '#efe7da', '#9a3412'],
    names: {
      uz_latn: 'Shampan Atelye',
      uz_cyrl: 'Шампан Ателье',
      ru: 'Шампань Ателье',
      en: 'Champagne Atelier',
    },
    descriptions: {
      uz_latn: 'Hashamatli fil suyagi va mis urgʻu',
      uz_cyrl: 'Ҳашаматли фил суяги ва мис урғу',
      ru: 'Тёплая слоновая кость и медь',
      en: 'Warm champagne ivory with burnished copper',
    },
  },
  {
    id: 'monolith_zinc',
    mode: 'dark',
    fontLabel: 'Bricolage · Plus Jakarta',
    swatches: ['#0e1013', '#171a20', '#14b8a6'],
    names: {
      uz_latn: 'Monolit Titan',
      uz_cyrl: 'Монолит Титан',
      ru: 'Монолит Титан',
      en: 'Monolith Titanium',
    },
    descriptions: {
      uz_latn: 'Mat titan kulrang va firuza urgʻu',
      uz_cyrl: 'Мат титан кулранг ва фируза урғу',
      ru: 'Матовый титан и бирюзовая точность',
      en: 'Architectural titanium steel & crisp teal',
    },
  },
  {
    id: 'imperial_emerald',
    mode: 'light',
    fontLabel: 'Outfit · Manrope',
    swatches: ['#f4f9f6', '#ffffff', '#047857'],
    names: {
      uz_latn: 'Zumrad Saroy',
      uz_cyrl: 'Зумрад Сарой',
      ru: 'Изумрудный Дворец',
      en: 'Imperial Sage',
    },
    descriptions: {
      uz_latn: 'Tiniq oq va sokin zumrad uygʻunligi',
      uz_cyrl: 'Тиниқ оқ ва сокин зумрад уйғунлиги',
      ru: 'Чистый белый лист и глубокий изумруд',
      en: 'Crisp alabaster & sovereign botanical green',
    },
  },
  {
    id: 'cyber_indigo',
    mode: 'dark',
    fontLabel: 'Bricolage · Manrope',
    swatches: ['#090c1a', '#11162e', '#6366f1'],
    names: {
      uz_latn: 'Kiber Indigo',
      uz_cyrl: 'Кибер Индиго',
      ru: 'Кибер Индиго',
      en: 'Cyber Indigo',
    },
    descriptions: {
      uz_latn: 'Tun koʻki va elektr indigo studiyasi',
      uz_cyrl: 'Тун кўки ва электр индиго студияси',
      ru: 'Полночный индиго для инженеров',
      en: 'Midnight studio ink & luminous indigo',
    },
  },
];

export function getDesignPreset(id?: string | null): DesignPresetDefinition {
  return DESIGN_PRESETS.find((p) => p.id === id) || DESIGN_PRESETS[0];
}
