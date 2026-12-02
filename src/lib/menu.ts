/** The RoadMap menu: own screens plus the class-management screens moved over from Key To Life (src/ktl). */
export type MenuItem = { path: string; label: string; icon: string; group: string; short?: string }

export const MENU: MenuItem[] = [
  { path: '/', label: 'Бүгін', icon: 'today', group: 'Сынып' },
  { path: '/students', label: 'Оқушылар', icon: 'users', group: 'Сынып' },
  { path: '/class', label: 'Менің сыныбым', icon: 'class', group: 'Сынып' },
  { path: '/mentor', label: 'Анкета', icon: 'file', group: 'Сынып' },
  { path: '/journal', label: 'Сынып күнтізбесі', short: 'Күнтізбе', icon: 'map', group: 'Жоспарлау' },
  { path: '/resources', label: 'Ресурстар', icon: 'book', group: 'Жоспарлау' },
  { path: '/council', label: 'Ішкі кеңес', icon: 'council', group: 'Жоспарлау' },
  { path: '/conduct', label: 'Тәртіп ескертпелері', short: 'Ескертпе', icon: 'flag', group: 'Бақылау' },
  { path: '/leaves', label: 'Рұқсаттар', icon: 'out', group: 'Бақылау' },
  { path: '/dorm', label: 'Жатақхана', icon: 'home', group: 'Бақылау' },
  { path: '/map', label: 'Араласу картасы', icon: 'share', group: 'Бақылау' },
]

/** Phone: four buttons at the bottom, the rest behind «Тағы». */
export const PHONE_TABS = ['/', '/students', '/journal', '/conduct']
