// Всё, что можно выбрать перед созданием города.

const T = (humans, rest = '') => `humans:${humans}${rest ? ',' + rest : ''}`

/** Культура: облик домов в 3D, палитра крыш на плане, имена и обычный состав жителей. */
export const CULTURES = {
  empire: { name: 'Срединные земли', note: 'фахверк и рыжая черепица', names: 'west', folk: T(88, 'halflings:7,dwarves:5') },
  alpine: { name: 'Альпийская', note: 'белёный камень, тёмное дерево', names: 'west', folk: T(85, 'dwarves:15') },
  oak: { name: 'Купеческая', note: 'светлые стены, бордовые крыши', names: 'west', folk: T(92, 'gnomes:8') },
  league: { name: 'Торговая лига', note: 'серый камень и синий сланец', names: 'north', folk: T(86, 'nords:8,halflings:6') },
  gloom: { name: 'Мрачная готика', note: 'тёмный камень, острые крыши', names: 'dark', folk: T(80, 'tieflings:12,vampires:8') },
  forge: { name: 'Чёрная сталь', note: 'светлый камень, чёрные кровли', names: 'west', folk: T(90, 'dwarves:10') },
  church: { name: 'Белый камень', note: 'светлые стены, голубая кровля', names: 'west', folk: T(96, 'high-elves:4') },
  norse: { name: 'Северная', note: 'смолёное дерево, дёрн на крышах', names: 'north', folk: 'nords:92,goliaths:8' },
  fjord: { name: 'Фьорды', note: 'срубы, крутой гонт, частокол', names: 'north', folk: 'nords:100' },
  terem: { name: 'Терема', note: 'брёвна и высокие шатры', names: 'east', folk: T(75, 'nords:25') },
  thatch: { name: 'Хуторская', note: 'мазанки под соломой', names: 'east', folk: T(100) },
  yew: { name: 'Лесная', note: 'доски и зелёный гонт', names: 'west', folk: T(70, 'wood-elves:30') },
  shore: { name: 'Приморская', note: 'белые стены, синие крыши', names: 'south', folk: T(90, 'birdfolk:5,lizardfolk:5') },
  harbor: { name: 'Вольная гавань', note: 'пёстрые портовые дома', names: 'south', folk: T(62, 'orcs:12,tieflings:10,catfolk:10,halflings:6') },
  south: { name: 'Южная', note: 'охра и терракота', names: 'south', folk: T(80, 'southerners:20') },
  tuscan: { name: 'Холмы и виноград', note: 'кремовые стены, яркая черепица', names: 'south', folk: T(100) },
  hacienda: { name: 'Гасиенды', note: 'песчаник и покатые крыши', names: 'south', folk: T(75, 'southerners:25') },
  desert: { name: 'Пустынная', note: 'плоские кровли, саман', names: 'desert', folk: 'southerners:80,humans:14,catfolk:6' },
  adobe: { name: 'Глиняная', note: 'глинобитные дома, мало дерева', names: 'desert', folk: 'southerners:85,lizardfolk:15' },
  windtower: { name: 'Город ветроловов', note: 'белые дома с башнями-ветроловами', names: 'desert', folk: 'southerners:90,humans:10' },
  redclay: { name: 'Красная глина', note: 'приземистые дома кочевников', names: 'orc', folk: 'orcs:85,goblins:10,ogres:5' },
  dragon: { name: 'Восточная империя', note: 'изогнутые серые крыши', names: 'far', folk: T(100) },
  paper: { name: 'Островной восток', note: 'дерево, бумага и сланец', names: 'far', folk: T(100) },
  islands: { name: 'Сёгунат', note: 'камень и винные крыши', names: 'far', folk: T(100) },
  cloud: { name: 'Горные монастыри', note: 'трапеции окон, пёстрые кровли', names: 'far', folk: T(80, 'goliaths:20') },
  elf: { name: 'Эльфийская', note: 'светлые дома с листвой', names: 'elf', folk: 'high-elves:70,wood-elves:22,humans:8' },
  grove: { name: 'Живая роща', note: 'дома, заросшие зеленью', names: 'elf', folk: 'wood-elves:70,treefolk:30' },
  night: { name: 'Тёмные эльфы', note: 'чёрный камень и лиловые крыши', names: 'dark', folk: 'dark-elves:85,tieflings:15' },
  dwarf: { name: 'Дварфийская', note: 'гранит и каменные кровли', names: 'dwarf', folk: 'dwarves:85,gnomes:10,humans:5' },
  gnome: { name: 'Гномья', note: 'разноцветные стены и крыши', names: 'dwarf', folk: 'gnomes:80,dwarves:12,halflings:8' }
}

export const SIZES = {
  hamlet: { name: 'Деревня', houses: 32, folk: 'до 200 жителей' },
  town: { name: 'Городок', houses: 150, folk: 'около тысячи' },
  city: { name: 'Город', houses: 420, folk: '3–5 тысяч' },
  large: { name: 'Большой город', houses: 900, folk: 'около 10 тысяч' },
  capital: { name: 'Столица', houses: 1600, folk: '20 тысяч и больше' }
}
export const FORMS = {
  round: 'Овал', blob: 'Неровный', square: 'Квадрат', triangle: 'Треугольник', hexagon: 'Шестиугольник', star: 'Звезда', bean: 'Подкова', drop: 'Капля', cross: 'Крест дорог'
}
export const STREETS = { rings: 'Кольца', bends: 'Кривые улочки', grid: 'Сетка', terrace: 'Террасы', shore: 'Вдоль берега', canal: 'Каналы' }
export const WATERS = { none: 'Без воды', river: 'Река', sea: 'Море' }
export const LANDS = { plain: 'Равнина', hills: 'Холмы', rocky: 'Горы' }
export const AROUND = { near: 'Тесная', mid: 'Обычная', wide: 'Просторная' }
export const LOOKS2D = { color: 'Цветная', parchment: 'Пергамент', ink: 'Чертёж', night: 'Ночная', districts: 'По кварталам', age: 'По возрасту' }
export const LOTS = { row: 'Стена к стене', court: 'Замкнутые дворы', yards: 'Отдельные дворы' }
export const WALLS = { auto: 'По размеру', none: 'Без стен', wall: 'Стены', high: 'Крепостные', huge: 'Исполинские' }
export const CASTLES = { none: 'Нет', castle: 'Замок с башнями', ring: 'Круглый донжон', burg: 'Горный бург', rampart: 'Бастионы', spire: 'Замок шпилей', white: 'Белая цитадель' }
/** Разные крепости: место в городе у них одно, облик и двор свои. */
export const CASTLE_KINDS = ['castle', 'ring', 'burg', 'rampart', 'spire']

export const PLACES = {
  cathedral: 'Храм', townhall: 'Ратуша', market: 'Крытый рынок', belltower: 'Часовая башня', palace: 'Дворец', bank: 'Банк', academy: 'Академия', fort: 'Казармы',
  arena: 'Арена', factory: 'Мастерские', warehouse: 'Склады', shipyard: 'Верфь', lighthouse: 'Маяк', longhouse: 'Длинный дом', darktower: 'Башня мага', castle: 'Замок', ring: 'Круглый донжон', burg: 'Горный бург', rampart: 'Бастионы', spire: 'Замок шпилей', whitecitadel: 'Белая цитадель',
  worldtree: 'Исполинская ива', skytower: 'Великая башня', greatdome: 'Великий купол', ziggurat: 'Висячие сады', pagoda: 'Девять ярусов', kinghall: 'Врата предков', starspire: 'Звёздный шпиль', meadhall: 'Чертог героев', clockwork: 'Великие часы',
  throneportico: 'Зал с колоннадой', basaltkeep: 'Чёрный замок', bellloggia: 'Большая колокольня', beaconabbey: 'Собор-маяк', compasslight: 'Смотровая башня', sevenarches: 'Семь арок', brazierchurch: 'Собор пламени', shieldhall: 'Зал щитов', timbercrown: 'Бревенчатый дворец', astraldome: 'Собор со звездой', claylantern: 'Башня-фонарь', vaultclock: 'Банк с часами'
}
/** Чудо города: одна огромная постройка посередине. У каждой культуры своё, но можно выбрать любое. */
export const WONDER_KINDS = ['worldtree', 'skytower', 'greatdome', 'ziggurat', 'pagoda', 'kinghall', 'starspire', 'meadhall', 'clockwork',
  'throneportico', 'basaltkeep', 'bellloggia', 'beaconabbey', 'compasslight', 'sevenarches', 'brazierchurch', 'shieldhall', 'timbercrown', 'astraldome', 'claylantern', 'vaultclock']
export const WONDERS = { none: 'Нет', auto: 'По культуре', ...Object.fromEntries(WONDER_KINDS.map((k) => [k, PLACES[k]])) }
const OWN_WONDER = {
  worldtree: 'elf grove thatch', skytower: 'empire', greatdome: 'church tuscan', ziggurat: 'desert adobe', pagoda: 'paper islands cloud',
  kinghall: 'dwarf', starspire: 'night', meadhall: 'norse terem oak', clockwork: 'gnome',
  basaltkeep: 'gloom', beaconabbey: 'shore harbor', shieldhall: 'fjord', timbercrown: 'yew', claylantern: 'dragon', vaultclock: 'alpine', sevenarches: 'redclay', throneportico: 'league', bellloggia: 'south', compasslight: 'windtower', astraldome: 'hacienda', brazierchurch: 'forge'
}
export const wonderOf = (o) => (o.wonder === 'auto' ? WONDER_KINDS.find((k) => OWN_WONDER[k].split(' ').includes(o.culture)) ?? 'skytower' : WONDER_KINDS.includes(o.wonder) ? o.wonder : null)
export const EXTRA = ['market', 'belltower', 'palace', 'bank', 'academy', 'fort', 'arena', 'factory', 'warehouse', 'shipyard', 'lighthouse', 'darktower']

/** За городской стеной: промыслы и дворы, которые кормят город */
export const OUTSIDE = {
  farm: 'Хутора', barn: 'Амбары', cowshed: 'Коровники', pigsty: 'Свинарники', granary: 'Житницы', mill: 'Ветряная мельница', watermill: 'Водяная мельница', inn: 'Постоялый двор', smithy: 'Кузница',
  sawmill: 'Лесопилка', mine: 'Рудник', quarry: 'Каменоломня', tannery: 'Кожевня', graveyard: 'Кладбище'
}
/** Имя одного здания на плане */
export const OUTSIDE_ONE = { ...OUTSIDE, farm: 'Хутор', barn: 'Амбар', cowshed: 'Коровник', pigsty: 'Свинарник', granary: 'Житница' }

export const ROOFS = { '': 'По культуре', 'щипцовая': 'Двускатная', 'крутая щипцовая': 'Крутая', 'вальмовая': 'Вальмовая', 'шатровая': 'Шатровая', 'плоская': 'Плоская', 'изогнутая': 'Изогнутая' }
export const ROOF_MATS = { '': 'По культуре', 'черепица': 'Черепица', 'сланец': 'Сланец', 'гонт': 'Гонт', 'солома': 'Солома', 'дёрн': 'Дёрн', 'медь': 'Медь' }
export const WALL_MATS = { '': 'По культуре', 'фахверк, штукатурка': 'Фахверк', 'штукатурка': 'Штукатурка', 'кирпич': 'Кирпич', 'камень': 'Камень', 'бревна': 'Брёвна', 'доски': 'Доски', 'глина': 'Глина' }

export const DEFAULTS = {
  name: '', seed: '', culture: 'empire', size: 'city', houses: 420, form: 'blob', streets: 'rings', stretch: 1.3, axis: 20, roads: 3, water: 'none', land: 'plain', forest: 0.24, around: 'mid',
  lots: 'row', walls: 'auto', castle: 'none', wonder: 'none', temple: true, hall: true, extra: ['market', 'belltower'], outside: ['farm', 'barn', 'cowshed', 'pigsty', 'mill', 'inn', 'smithy', 'graveyard'],
  hand: null, roof: '', roofMat: '', wallMat: '', roofColor: '', wallColor: '', folk: ''
}

const PARTS = {
  west: [['Аль', 'Бри', 'Вест', 'Гра', 'Дуб', 'Кла', 'Лин', 'Мар', 'Ост', 'Рав', 'Тор', 'Эль'], ['ден', 'мер', 'вик', 'гор', 'лен', 'стер'], ['брук', 'бург', 'форд', 'хольм', 'тал', 'вальд']],
  north: [['Скар', 'Хьо', 'Бьёр', 'Свар', 'Ульв', 'Снё', 'Рок', 'Хавн'], ['ге', 'ра', 'на', 'ви'], ['вик', 'хейм', 'фьорд', 'сунд', 'нес', 'гард']],
  east: [['Бело', 'Старо', 'Красно', 'Ветро', 'Чёрно', 'Высоко', 'Медо'], [''], ['горск', 'полье', 'лесье', 'речье', 'град', 'брод', 'ярье']],
  south: [['Сан', 'Монте', 'Порто', 'Вилла', 'Каса', 'Рока'], ['-Ли', '-Ве', '-Ро', '-Ма', '-Се'], ['рана', 'лоро', 'нетта', 'рица', 'дора', 'вета']],
  desert: [['Аль-', 'Каср-', 'Бир-', 'Дар-', 'Вади-'], ['На', 'Са', 'Ха', 'За', 'Ра'], ['дир', 'мира', 'лиф', 'хра', 'бан', 'рун']],
  far: [['Цзин', 'Лань', 'Юн', 'Хэ', 'Мидо', 'Кавара', 'Сира', 'Тай'], [''], ['шань', 'хай', 'чжоу', 'мидзу', 'яма', 'кё']],
  elf: [['Эла', 'Сили', 'Тира', 'Лоэ', 'Аэ', 'Нима'], ['ри', 'ли', 'на', 'те'], ['эль', 'дор', 'ион', 'виэн', 'лас']],
  dark: [['Мор', 'Нок', 'Вел', 'Зар', 'Крей', 'Тен'], ['ге', 'ва', 'ту', 'ри'], ['рат', 'штейн', 'мир', 'зул', 'гаст']],
  dwarf: [['Каз', 'Бал', 'Дур', 'Гим', 'Тор', 'Хаз'], ['а', 'ан', 'у', 'и'], ['дум', 'грим', 'хольд', 'барак', 'горн']],
  orc: [['Гра', 'Ур', 'Зог', 'Кра', 'Мог'], ['г', 'к', 'р'], ['наш', 'гар', 'дур', 'зук', 'мак']]
}
export const townName = (culture, r) => PARTS[CULTURES[culture].names].map((p) => p[Math.floor(r() * p.length)]).join('')

export const QUARTERS = ['Старый город', 'Ремесленный', 'Торговый', 'Верхний город', 'Кожевники', 'Гончарный', 'Садовый', 'Храмовый', 'Монетный', 'Кузнечный', 'Нижний город', 'Казарменный']
export const WET_QUARTERS = ['Причалы', 'Рыбный', 'Набережная']

export const rng = (seed) => { let h = 2166136261; for (const c of String(seed)) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return () => ((h = (Math.imul(h ^ (h >>> 15), 2246822507) + 0x9e3779b9) >>> 0), h / 4294967296) }

/** Случайные настройки: форма, вода, рельеф и культура сочетаются осмысленно. */
export function randomOptions(size, seed) {
  const r = rng('opt' + seed), pick = (a) => a[Math.floor(r() * a.length)]
  const culture = pick(Object.keys(CULTURES)), water = pick(['none', 'none', 'river', 'river', 'sea'])
  size ??= pick(['hamlet', 'town', 'town', 'city', 'city', 'large'])
  const big = !['hamlet', 'town'].includes(size), land = pick(water === 'sea' ? ['plain', 'hills'] : ['plain', 'plain', 'hills', 'rocky'])
  const streets = pick(land === 'rocky' ? ['terrace', 'bends', 'rings'] : water === 'sea' ? ['shore', 'rings', 'bends'] : ['rings', 'rings', 'bends', 'grid', ...(water === 'none' ? ['canal'] : [])])
  const extra = EXTRA.filter((k) => r() < (big ? 0.38 : 0.14) && (water !== 'none' || !['shipyard', 'lighthouse'].includes(k)))
  return {
    ...DEFAULTS, seed: String(seed), culture, size, houses: Math.round(SIZES[size].houses * (0.8 + r() * 0.45)), form: pick(Object.keys(FORMS)), streets,
    stretch: +(1 + r() * 0.9).toFixed(2), axis: Math.round(r() * 180 - 90), roads: 2 + Math.floor(r() * 3), water, land, forest: +(0.06 + r() * 0.42).toFixed(2),
    lots: pick(['row', 'row', 'court', 'yards']), walls: pick(['auto', 'auto', 'none', 'high']), castle: big && r() < 0.5 ? pick(land === 'rocky' ? ['burg', 'burg', 'spire', 'ring', 'castle'] : CASTLE_KINDS) : 'none', wonder: big && r() < 0.6 ? 'auto' : 'none', extra: extra.slice(0, big ? 7 : 2),
    outside: Object.keys(OUTSIDE).filter((k) => (k === 'mine' || k === 'quarry' ? land === 'rocky' : k === 'watermill' ? water === 'river' : k === 'tannery' ? big : k === 'farm' || r() < 0.65))
  }
}
