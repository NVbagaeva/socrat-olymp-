/**
 * Тексты экранов прогресса: учитель (класс, ученик, задача, вариант,
 * печать) и ученик («Моя статистика»). Без «мы». Пометка «очень быстро» —
 * сигнал, без обвинительных формулировок (решение В-7).
 */

export const PROGRESS = {
  zagruzka: 'Загрузка…',
  oshibka: 'Не получилось загрузить. Проверьте связь и обновите страницу.',
  nuzhenVkhodUchitelya: 'Войдите в кабинет учителя.',
  tolkoUchitel: 'Эта страница — для учителя.',
  tolkoUchitelLead: 'Прогресс учеников видит их учитель.',
  oshibkaLead: 'Вернитесь в кабинет и откройте страницу снова.',
  tolkoUchenik: 'Статистика — в кабинете ученика.',
  nuzhenVkhod: 'Войдите, чтобы увидеть статистику.',
  neTvoy: 'Этого ученика нет среди ваших учеников.',
  neNaydeno: 'Запись не найдена: её нет или она решена до того, как ученик пришёл к вам.',
  vykl: 'Статистика пока выключена.',
  vyklLead: 'Она появится здесь, когда её включат на сайте.',
  vKabinet: 'В кабинет',

  filtry: {
    period: 'Период',
    razdel: 'Задание',
    vse: 'Все задания',
  },
  vremya: {
    aktivnoe: 'Активное время',
    podskazka: (obshchee: string) =>
      `Общее время — ${obshchee}. Активное идёт, только когда вкладка открыта и ученик что-то делает: после 2 минут без действий таймер стоит.`,
  },
  vygruzka: {
    excel: 'Excel',
    pdf: 'PDF',
    pechat: 'Сохранить PDF',
    pechatPodskazka: 'В окне печати выберите «Сохранить как PDF».',
  },

  klass: {
    zagolovok: (name: string) => `Прогресс класса «${name}»`,
    knopka: 'Прогресс класса',
    nazad: 'К классу',
    karta: 'Успешность по заданиям',
    kartaLead: 'Доля верных ответов за период. Клик по имени — подробности об ученике.',
    uchenik: 'Ученик',
    nedelya: 'За неделю',
    nedelyaYacheyka: (solved: string, vremya: string, dni: number) =>
      `${solved}, ${vremya}, дней: ${dni}`,
    pusto: 'В классе пока нет учеников.',
    pustoLead: 'Отправьте ученикам код или ссылку-приглашение со страницы класса.',
    pustoKarta: 'За период ученики ещё ничего не решали.',
    skryto: (n: number) => `Ещё ${n} — ученики, которых вы больше не ведёте: их записи закрыты.`,
    davno: 'Давно не заходили',
    davnoLead: 'Больше недели без решённых задач.',
    nikogda: 'ещё не заходил',
    dneyNazad: (n: number) => `${n} дн. назад`,
    davnoPusto: 'Все заходили на этой неделе.',
    neNachali: 'Не начали текущее ДЗ',
    neNachaliPusto: 'Текущее ДЗ начали все.',
    legenda: {
      net: 'не решал',
      slabo: 'меньше 40 %',
      sredne: '40–59 %',
      khorosho: '60–79 %',
      otlichno: '80 % и выше',
    },
    yacheyka: (p: number, solved: number) => `${p} % из ${solved}`,
    /* Журнал по датам: ученики × дни, как классный журнал. */
    vidy: { daty: 'По датам', zadaniya: 'По заданиям' },
    vidyPodpis: 'Как показать журнал',
    daty: 'Журнал по датам',
    datyLead:
      'В клетке — сколько задач ученик решил за день, цвет — доля верных. Нажмите на клетку, чтобы увидеть, что он решал.',
    nedeli: 'По неделям: в клетке — задачи за неделю, начиная с понедельника.',
    itogo: 'Итого',
    verno: 'Верно',
    vremya: 'Время',
    dney: 'Дней',
    kletka: (imya: string, den: string, solved: number, p: number | null, vremya: string) =>
      solved === 0
        ? `${imya}, ${den}: не решал`
        : `${imya}, ${den}: решено ${solved}${p === null ? '' : `, верно ${p} %`}, ${vremya}`,
    den: {
      zagolovok: (imya: string, den: string) => `${imya} — ${den}`,
      itog: (solved: string, p: number | null, vremya: string) =>
        `${solved}${p === null ? '' : ` · верно ${p} %`} · ${vremya}`,
      zagruzka: 'Загружаю задачи…',
      podrobnee: 'Все занятия ученика',
      zakryt: 'Закрыть',
    },
    malo: (solved: number) => `${solved} — мало для вывода`,
  },

  uchenik: {
    nazad: 'К классу',
    sMomenta: (data: string) => `Записи видны с ${data} — дня, когда ученик пришёл к вам.`,
    bezSoglasiya: 'Прогресс ученика не сохраняется до согласия родителя.',
    svodka: 'Сводка',
    reshenoZadach: 'Решено задач',
    tochnost: 'Верно',
    poZadaniyam: 'Точность по заданиям',
    tochnostRano: 'мало задач',
    varianty: 'Варианты: тестовый балл',
    variantyPusto: 'Вариантов за период нет.',
    pervichnyy: (a: number, b: number) => `${a} из ${b} перв.`,
    testovyy: (n: number) => `${n} тест.`,
    slabye: 'Слабые типы задач',
    slabyePusto: 'Нужно от трёх задач одного типа, чтобы найти слабые места.',
    kalendar: 'Календарь активности',
    kalendarDen: (data: string, solved: string, vremya: string) => `${data}: ${solved}, ${vremya}`,
    lenta: 'Что решал',
    lentaPusto: 'За период ничего не решено.',
    eshche: 'Показать ещё',
    popytok: (n: number) => `попыток: ${n}`,
    podskazki: (n: number) => `подсказка: ${n} шаг.`,
    reshenie: 'открыто решение',
    svoystvo: 'открыто свойство',
    bystro: 'очень быстро',
    bystroPodskazka:
      'Верный ответ на задачу повышенной сложности за несколько секунд — быстрее, чем обычно на этом типе. Это сигнал посмотреть внимательнее, а не вывод.',
    nePrisvoeno: 'не закончена',
  },

  zadacha: {
    zagolovok: 'Задача',
    nazad: 'К ученику',
    kakVidel: 'Как её видел ученик',
    poZapisi:
      'Задача показана по записи: генератор задачи с тех пор обновлён, поэтому собрать её заново с теми же числами не получилось.',
    netPokaza: 'Условие этой задачи пока не показывается в кабинете.',
    vernyy: 'Верный ответ',
    vernyyNeizvesten: 'Верный ответ — в разборе задачи.',
    popytki: 'Попытки',
    popytkiPusto: 'Ответов не было.',
    nomer: (n: number) => `${n}.`,
    format: 'неверная запись, попытка не засчитана',
    drob: 'верное значение обыкновенной дробью, попытка не засчитана',
    podskazka: 'Подсказка',
    shagovOtkryto: (n: number) => (n === 0 ? 'не открывалась' : `открыто шагов: ${n}`),
    oshibkiNaShagakh: (list: string) => `ошибка на шагах: ${list}`,
    reshenie: '«Показать решение»',
    svoystvo: '«Показать свойство»',
    propusk: '«Пропустить»',
    da: 'открыто',
    net: 'нет',
    propushchena: 'да',
    vremya: 'Время',
    proverka: {
      server: 'Ответ проверен сервером.',
      brauzer: 'Самостоятельная тренировка: ответ проверял браузер ученика.',
    },
    mesto: 'Где решал',
  },

  variant: {
    nazad: 'К ученику',
    zadanie: 'Задание',
    otvetUchenika: 'Ответ ученика',
    vernyy: 'Верный ответ',
    vremya: 'Время',
    podskazki: 'Подсказки',
    bal: 'Баллы',
    netOtveta: '—',
    chast2: 'Часть 2 — самопроверка ученика',
    chast2Lead:
      'Решение ученик пишет на бумаге. На сайте он вписывает ответ, сверяет его, открывает решение с критериями и сам ставит себе балл.',
    chast2Itog: (b: number, max: number, oceneno: number, vsego: number) =>
      oceneno === vsego
        ? `Часть 2: ${b} из ${max}`
        : `Часть 2: ${b} из ${max}, оценено заданий ${oceneno} из ${vsego}`,
    sverka: 'Сверка',
    sverki: {
      sovpadaet: 'совпал',
      'ne-sovpadaet': 'не совпал',
      uchitel: 'сверяет учитель',
    } as Record<string, string>,
    samoocenka: 'Балл (сам)',
    neOcenil: 'не оценил',
    reshenieOtkryto: 'решение открыто',
  },

  statistika: {
    zagolovok: 'Моя статистика',
    lead: 'Сколько решено, где получается и где стоит потренироваться.',
    pusto:
      'Пока ничего не решено. Решённые задачи из тренажёра, опорных задач и вариантов появятся здесь.',
    slabye: 'Что стоит повторить',
  },

  pechat: {
    zagolovok: (name: string) => `Прогресс: ${name}`,
    period: (a: string, b: string) => `Период: ${a} — ${b}`,
    sozdano: (data: string) => `Сформировано ${data}`,
  },

  excel: {
    list: 'Прогресс',
    klass: ['Ученик', 'Задание', 'Решено', 'Верно', 'Точность, %', 'Активное время, мин'],
    uchenik: [
      'Дата',
      'Задание',
      'Тип',
      'Где',
      'Итог',
      'Ответ ученика',
      'Верный ответ',
      'Попыток',
      'Шагов подсказки',
      'Решение открыто',
      'Активное время, с',
      'Общее время, с',
    ],
  },
} as const;
