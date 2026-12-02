/** The RoadMap menu: Тану · Талдау · Басқару · Бағыттау. Pages from Key To Life live in src/ktl. */
export type MenuItem = { path: string; label: string; icon: string; group: string; short?: string }

export const MENU: MenuItem[] = [
  { path: '/students', label: 'Оқушылар', icon: 'users', group: 'Тану' },
  { path: '/surveys', label: 'Сауалнамалар', icon: 'file', group: 'Тану' },
  { path: '/', label: 'Шолу', icon: 'today', group: 'Талдау' },
  { path: '/analytics', label: 'Анализдер', icon: 'chart', group: 'Талдау' },
  { path: '/conduct', label: 'Тәртіп ескертпелері', short: 'Ескертпе', icon: 'flag', group: 'Талдау' },
  { path: '/leaves', label: 'Рұқсаттар', icon: 'out', group: 'Басқару' },
  { path: '/council', label: 'Тапсырмалар', icon: 'council', group: 'Басқару' },
  { path: '/dorm', label: 'Жатақхана', icon: 'home', group: 'Басқару' },
  { path: '/journal', label: 'Сынып күнтізбесі', short: 'Күнтізбе', icon: 'map', group: 'Бағыттау' },
  { path: '/resources', label: 'Ресурстар', icon: 'book', group: 'Бағыттау' },
]

/** Phone: four buttons at the bottom, the rest behind «Тағы». */
export const PHONE_TABS = ['/', '/students', '/conduct', '/journal']
