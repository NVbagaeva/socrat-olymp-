/**
 * Адреса страниц для школ (docs/shkoly.md). Ссылки из писем рассыльщика
 * (infra/lite/notifier/pisma.mjs, SHKOLY_ADRESA) повторяют их — сверку
 * делает infra/lite/notifier/check.mjs.
 */
export const SHKOLY_HREF = {
  /** Публичная страница «Для школ и учебных центров» с формой пилота. */
  dlyaShkol: '/dlya-shkol/',
  /** Форма пилота на ней. */
  forma: '/dlya-shkol/#pilot',
  /** Школьный кабинет: завуч — учителя, классы, работы; учитель — о школе. */
  kabinet: '/kabinet/shkola/',
  vstupit: '/kabinet/shkola/vstupit/',
  /** Заявки школ — для владельца сайта. */
  admin: '/admin/shkoly/',
} as const;
