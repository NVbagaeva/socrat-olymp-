/**
 * Страница /admin/polzovateli/ — все зарегистрированные и их последний
 * заход (миграция …_admin_polzovateli.sql). Видит только администратор.
 */

export const POLZOVATELI_HREF = '/admin/polzovateli/';

export const POLZOVATELI = {
  title: 'Пользователи',
  lead: 'Все, кто зарегистрировался на сайте, и когда каждый заходил последний раз.',
  neAdmin: 'Раздел только для администратора сайта.',
  voyti: 'Войти',
  oshibka: 'Список не загрузился. Проверьте связь и попробуйте ещё раз.',
  povtorit: 'Повторить',
  pusto: 'Пока никто не зарегистрировался.',
  nichegoNeNashlos: 'Никого не нашлось — измените поиск или фильтр.',
  poisk: 'Поиск по имени или почте',
  vseRoli: 'Все роли',
  csv: 'Скачать CSV',
  pokazatEshche: (n: number) => `Показать ещё ${n}`,
  nashlos: (n: number, vsego: number) => `Показано ${n} из ${vsego}`,
  svodka: {
    vsego: 'Всего',
    novyh: 'Новых за 7 дней',
    segodnya: 'Заходили сегодня',
    nedelya: 'За 7 дней',
    mesyac: 'За 30 дней',
    nikogda: 'Ни разу не заходили',
  },
  kolonki: {
    imya: 'Пользователь',
    rol: 'Роль',
    zaregistrirovan: 'Регистрация',
    posledniy: 'Последний заход',
  },
  rol: { student: 'Ученик', tutor: 'Учитель', admin: 'Администратор' },
  pochtaNePodtverzhdena: 'почта не подтверждена',
  klass: (k: number) => `${k} класс`,
  nikogda: 'не заходил(а)',
} as const;
