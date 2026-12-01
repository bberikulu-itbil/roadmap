/** The RoadMap menu (planning doc, section 3). `ktl` = the Key To Life page that covers it until RoadMap has its own. */
export type MenuItem = { path: string; label: string; icon: string; ready: boolean; about: string; ktl?: (classId: string) => string }

export const MENU: MenuItem[] = [
  { path: '/', label: 'Бүгін', icon: 'today', ready: true, about: '' },
  { path: '/students', label: 'Оқушылар', icon: 'users', ready: true, about: '' },
  { path: '/plan', label: 'Жоспарлау', icon: 'map', ready: false, about: 'Жол картасы, тәрбие жоспары, күнтізбе және ресурстар.', ktl: (c) => `/journal/${c}` },
  { path: '/monitor', label: 'Бақылау', icon: 'chart', ready: false, about: 'Қатысу, тәртіп, рұқсаттар, жатақхана және жетістіктер — график пен тарих.', ktl: () => '/conduct' },
  { path: '/parents', label: 'Ата-аналар', icon: 'family', ready: false, about: 'Ата-ана байланыстары, жиналыс хаттамалары, сөйлесу жазбалары.', ktl: (c) => `/council/${c}` },
  { path: '/council', label: 'Сынып кеңесі', icon: 'council', ready: false, about: 'Сынып активі, кеңес жиналыстары мен тапсырмалары.', ktl: (c) => `/council/${c}` },
  { path: '/reports', label: 'Есептер', icon: 'file', ready: false, about: 'Тоқсандық және жылдық есеп бір батырмамен, PDF/Excel.' },
  { path: '/settings', label: 'Баптаулар', icon: 'gear', ready: false, about: 'Тәрбиешімен бөлісу, хабарландырулар.' },
]

/** Phone: five buttons at the bottom; the rest sit behind «Тағы». */
export const PHONE_TABS = ['/', '/students', '/plan', '/monitor']
