import { plural } from '@/lib/plural';

/**
 * Тексты новой выдачи ДЗ (docs/kabinet-dz2.md): кнопка «В домашку»,
 * корзина и мастер выдачи, список ДЗ учителя. Учителю — на «вы», без «мы».
 */

/* Ошибки не от базы (lib/dz2/oshibka.ts): сайт обновился, вход истёк, нет сети. */
const OBSHCHIE_VY: Record<string, string> = {
  /* Выдать ДЗ — только с подтверждённой почтой (миграция …_registraciya.sql). */
  pochta_ne_podtverzhdena:
    'Подтвердите почту — ссылка в письме после регистрации. Без этого выдать ДЗ не получится.',
  sayt_obnovilsya: 'Сайт обновился, пока страница была открыта. Обновите страницу (F5): корзина «В домашку» сохранится.',
  sessiya: 'Вход истёк. Обновите страницу и, если попросит, войдите снова.',
  set: 'Нет связи с сервером. Проверьте интернет и попробуйте ещё раз.',
};
const OBSHCHIE_TY: Record<string, string> = {
  sayt_obnovilsya: 'Сайт обновился, пока страница была открыта. Обнови страницу (F5): отправленные ответы сохранены.',
  sessiya: 'Вход истёк. Обнови страницу и, если попросит, войди снова.',
  set: 'Нет связи с сервером. Проверь интернет и попробуй ещё раз.',
};

export const DZ2 = {
  knopka: {
    dobavit: 'В домашку',
    dobavleno: 'В домашке',
    otkryt: 'Открыть корзину',
    sobiraem: 'Собираю задачи…',
    oshibka: 'Не получилось собрать задачи. Обновите страницу и попробуйте ещё раз.',
    podskazka: 'Добавить в корзину домашнего задания. Из корзины ДЗ выдаётся одним заданием.',
  },
  /** «В домашку» на отдельной задаче блока (components/dz2/VDomashkuZadacha.tsx). */
  zadacha: {
    podskazka: 'Добавить эту задачу в домашнее задание. Задачи копятся в корзине — выдаёте их одним ДЗ.',
    ubratPodskazka: 'Задача уже в домашке. Нажмите, чтобы убрать.',
    neIdet: 'Эту задачу нельзя выдать: база проверяет только числовой ответ.',
  },
  /** «В домашку» у собранного варианта (components/dz2/VDomashkuVariant.tsx). */
  variantKnopka: {
    zagolovok: 'Задать как домашку',
    tekst: 'Вариант уйдёт в ДЗ набором задач: ученик решает их по очереди, ответы проверяются сразу.',
    vybor: 'Какой вариант',
    variantN: (n: number) => `Вариант ${n}`,
    nazvanie: (n: number, kod: string, baza = false) =>
      `${baza ? 'Вариант базы' : 'Вариант'} ${n} (код ${kod})`,
  },
  /**
   * «В домашку» у листа генератора (components/dz2/VDomashkuGenerator.tsx,
   * lib/dz2/generator.ts).
   */
  generator: {
    zagolovok: 'Задать лист как домашку',
    tekst: 'Задачи листа уйдут в ДЗ: ученик решает их по очереди, ответы проверяются сразу. Рамки теории и разобранные примеры в ДЗ не идут.',
    snachala: 'Сначала нажмите «Сгенерировать»: в домашку идёт собранный лист.',
    vybor: 'Какой вариант',
    variantN: (n: number) => `Вариант ${n}`,
    kazhdomu: 'Каждому ученику свой вариант',
    kazhdomuPodskazka:
      'Варианты листа раздаются ученикам по очереди. Включите «индивидуальные числа» в правилах выдачи — без них у всех будут одни задачи.',
    /** «Генератор №11: самостоятельная, 8 задач, вариант 2». */
    nazvanie: (nomer: number, baza: boolean, vid: string, n: number, variant: number | null) =>
      `${baza ? `Генератор базы №${nomer}` : `Генератор №${nomer}`}: ${vid === '' ? 'лист' : vid}, ` +
      `${n} ${plural(n, 'задача', 'задачи', 'задач')}` +
      (variant === null ? '' : variant === 0 ? ', каждому свой вариант' : `, вариант ${variant}`),
    /** Сколько задач листа не идёт в ДЗ и почему — до добавления. */
    neIdut: (v: { vybor: number; ne_chislo: number; tip: number }) => {
      const z = (n: number) => `${n} ${plural(n, 'задача', 'задачи', 'задач')}`;
      const chasti = [
        v.vybor > 0 ? `${z(v.vybor)} с выбором ответа` : '',
        v.ne_chislo > 0 ? `${z(v.ne_chislo)} с ответом не числом` : '',
        v.tip > 0 ? `${z(v.tip)} «Определи тип»` : '',
      ].filter((x) => x !== '');
      const vsego = v.vybor + v.ne_chislo + v.tip;
      return chasti.length === 0
        ? ''
        : `${chasti.join(', ')} в ДЗ не ${vsego === 1 ? 'пойдёт' : 'пойдут'}: база проверяет только ответ, который можно сверить, — число.`;
    },
    nechego: 'В этом варианте нет задач, ответ которых проверяет база: в ДЗ выдать нечего.',
    vidElementa: 'Лист генератора',
  },
  /** Выбор для домашки внутри кабинета (components/dz2/VyborVKabinete.tsx). */
  vyborVKabinete: {
    zagolovok: 'Выбор для домашки',
    podskazka: 'Откройте раздел слева и нажимайте «В домашку» на задачах, блоках, тренажёре или теории — всё копится в корзине.',
    razdely: 'Разделы',
    variant: 'Собрать вариант',
    razdelyBazy: 'База: тренажёр',
    variantBazy: 'Вариант базы',
    frame: 'Раздел банка заданий',
    zakryt: 'Закрыть',
    gotovo: (n: number) => `Готово — в корзине ${n}`,
    dobavitEshche: '+ Добавить из банка',
  },
  /** Вход в выдачу: две плашки, пока корзина пуста. */
  vybor: {
    lid: 'Что задаём?',
    variant: {
      nazvanie: 'Вариант',
      tekst: 'Целый вариант в формате ЕГЭ: соберите его здесь и нажмите «В домашку» — ученик решает задачи варианта, ответы проверяются сразу.',
      knopka: 'Собрать вариант здесь',
    },
    zadaniya: {
      nazvanie: 'Отдельные задания',
      tekst: 'Задачи на выбор из любого раздела — прямо здесь, в кабинете: нажимайте «В домашку» на нужных, как «На доску». Блок, тренажёр или теорию — целиком.',
      knopka: 'Выбрать задачи',
    },
    ustnyy: {
      nazvanie: 'Устный счёт',
      tekst: 'Приёмы устного счёта на выбор, уровень и цель: сколько примеров решить верно или сколько минут тренироваться. Ученик решает прямо в ДЗ.',
      knopka: 'Выбрать приёмы',
    },
  },
  elementy: {
    trenazher: (nomer: number, tipov: number) =>
      tipov === 0 ? `Тренажёр №${nomer}: все типы` : `Тренажёр №${nomer}: типов — ${tipov}`,
    opornye: (nomer: number, blok: string) => `Опорные задачи №${nomer}: ${blok}`,
    kartochki: (nomer: number, n: number) => `Карточки №${nomer}: ${n} шт.`,
    teoriya: (nomer: number, glava: string) => `Теория №${nomer}: «${glava}»`,
    variant: (nazvanie: string) => `Вариант: ${nazvanie}`,
    /** Тренажёр задания базовой математики. */
    trenazherBazy: (nomer: number, tipov: number) =>
      tipov === 0 ? `Тренажёр базы №${nomer}: все типы` : `Тренажёр базы №${nomer}: типов — ${tipov}`,
  },
  /** Номер задания у элемента: профиль — «№7», база — «база №7». */
  nomerElementa: (nomer: number | null, baza: boolean) =>
    baza ? (nomer === null ? 'база' : `база №${nomer}`) : `№${nomer ?? ''}`,
  vidy: {
    opornye: 'Опорные задачи',
    trenazher: 'Тренажёр',
    kartochki: 'Карточки',
    variant: 'Вариант',
    teoriya: 'Теория',
    ustnyy: 'Устный счёт',
  } as Record<string, string>,
  /* Устный счёт в ДЗ: учителю — в мастере, ученику — на экране ДЗ. */
  ustnyy: {
    dobavit: '+ Устный счёт',
    dobavitLead: 'Приёмы, уровень и цель — сколько примеров решить верно или сколько минут тренироваться.',
    nazvanie: 'Устный счёт',
    priyomy: 'Какие приёмы отрабатывает ученик',
    vybranoPriyomov: (n: number) => `Отмечено приёмов: ${n}`,
    vseGruppy: 'Отметить все',
    snyatGruppy: 'Снять все',
    uroven: 'Уровень',
    urovni: { 1: 'Лёгкий', 2: 'Средний', 3: 'Сложный' } as Record<number, string>,
    cel: 'Цель',
    celi: { verno: 'Решить верно столько-то примеров', vremya: 'Тренироваться столько-то минут' },
    n: 'Сколько верных примеров',
    minut: 'Сколько минут',
    kratko: (priyomov: number, cel: 'verno' | 'vremya', n: number, minut: number) =>
      `${priyomov} ${plural(priyomov, 'приём', 'приёма', 'приёмов')} · ` +
      (cel === 'verno' ? `${n} ${plural(n, 'верный пример', 'верных примера', 'верных примеров')}` : `${minut} мин`),
    /* Ученику. */
    tekstVerno: (n: number) =>
      `Реши верно ${n} ${plural(n, 'пример', 'примера', 'примеров')}. Можно в несколько подходов — верные из каждого подхода складываются.`,
    tekstVremya: (minut: number) =>
      `Потренируйся ${minut} мин. Можно в несколько подходов — время складывается.`,
    nachat: 'Начать подход',
    prodolzhit: 'Ещё подход',
    zapisyvayu: 'Записываю подход…',
    zapisano: (plus: string) => `Подход засчитан: ${plus}.`,
    plusVerno: (n: number) => `+${n} ${plural(n, 'верный', 'верных', 'верных')}`,
    plusVremya: (sek: number) => `+${Math.floor(sek / 60)} мин ${sek % 60} с`,
    neZapisano: 'Подход не записался. Проверьте связь и решите ещё подход — он засчитается.',
    gotovo: 'Цель выполнена — можно сдавать ДЗ.',
    nazad: 'К заданиям ДЗ',
  },
  spisok: {
    zagolovok: 'Домашние задания',
    lead: 'Черновики, шаблоны и выданные ДЗ.',
    novoe: 'Новое ДЗ',
    pusto: 'Пока нет ни одного ДЗ.',
    pustoLead: 'Нажмите «В домашку» в тренажёре, опорных задачах, карточках или теории раздела — элементы соберутся в корзину.',
    statusy: {
      draft: 'Черновик',
      template: 'Шаблон',
      published: 'Выдано',
      closed: 'Закрыто',
    } as Record<string, string>,
    otlozheno: (kogda: string) => `Откроется ${kogda}`,
    srok: (kogda: string) => `до ${kogda}`,
    sdali: (a: number, b: number) => `сдали ${a} из ${b}`,
    elementov: (n: number) => `элементов: ${n}`,
    otkryt: 'Открыть',
    itogi: 'Итоги',
    povtorit: 'Повторить',
    povtoritPodskazka: 'Копия в черновик — выдать другому классу',
    vShablon: 'В шаблоны',
    izShablona: 'ДЗ из шаблона',
    udalit: 'Удалить',
    udalitVopros: 'Удалить черновик?',
    zakryt: 'Закрыть приём',
    otkrytPriem: 'Открыть приём',
    papki: {
      variant: { nazvanie: 'Варианты', lead: 'Собранные варианты ЕГЭ' },
      zadaniya: { nazvanie: 'Задания', lead: 'Подборки задач по разделам' },
    },
    shtuk: (n: number) => (n % 10 === 1 && n % 100 !== 11 ? `${n} комплект` : n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 10 || n % 100 >= 20) ? `${n} комплекта` : `${n} комплектов`),
    filtrVse: 'Все',
    gruppy: {
      published: 'Выданы',
      draft: 'Черновики',
      template: 'Шаблоны',
      closed: 'Приём закрыт',
    } as Record<string, string>,
    papkaPusto: {
      variant: 'Здесь будут варианты. Соберите вариант и задайте его как домашку.',
      zadaniya: 'Здесь будут подборки задач. Отметьте задачи «В домашку» — и выдайте.',
    },
    ptica: {
      pusto: 'Привет! Давайте соберём первую домашку — я разложу всё по папкам.',
      sdali: (a: number, b: number) => `Сдали ${a} из ${b}. Загляните в итоги!`,
      chernoviki: (n: number) => `Черновиков: ${n}. Допишем и выдадим?`,
      vsyoOk: 'Все домашки разложены по папкам. Порядок!',
    },
  },
  master: {
    zagolovok: 'Выдать домашнее задание',
    chernovikZag: 'Черновик ДЗ',
    korzina: 'Что задаём',
    korzinaPusto: 'Корзина пуста. Нажмите «В домашку» в разделе — элемент появится здесь.',
    vverh: 'Выше',
    vniz: 'Ниже',
    ubrat: 'Убрать',
    zadach: (n: number) => `задач: ${n}`,
    zadachIz: (n: number, iz: number) => `задач: ${n} из ${iz}`,
    vybratZadachi: 'Выбрать задачи',
    vybratTipy: 'Выбрать типы',
    tipovIz: (n: number, iz: number) => `типов: ${n} из ${iz}`,
    vybratVse: 'Отметить все',
    snyatVse: 'Снять все',
    zadachaN: (n: number) => `Задача ${n}`,
    otvet: (o: string) => `Ответ: ${o}`,
    zapas: 'Задач в запасе',
    cel: 'Когда выполнено',
    celi: {
      all: 'Решить все',
      count: 'Решить часть задач',
      streak: 'Верных подряд',
    },
    celN: 'Сколько задач (или верных подряд)',
    kogo: 'Кому',
    klassy: 'Классы',
    ucheniki: 'Отдельные ученики',
    netKlassov: 'Классов пока нет — создайте класс в кабинете.',
    nazvanie: 'Название',
    nazvaniePlaceholder: 'ДЗ к пятнице',
    poyasnenie: 'Пояснение ученикам',
    publikaciya: 'Открыть ученикам',
    publikaciyaSrazu: 'сразу (пусто) или дата и время по Москве',
    srok: 'Дедлайн',
    srokPodskazka: 'Дата и время по Москве. Ученик увидит в своём часовом поясе.',
    posleSroka: 'После дедлайна',
    posleSrokaVarianty: {
      late_ok: 'Можно сдать — с пометкой «с опозданием»',
      closed: 'ДЗ закрыто',
    },
    podskazki: 'Можно подсказки',
    popytki: 'Попыток на задачу',
    popytkiBez: 'без ограничения',
    resheniya: 'Когда показывать решения',
    resheniyaVarianty: {
      instant: 'Сразу после задачи',
      after_due: 'После дедлайна',
      never: 'Никогда',
    },
    individual: 'Индивидуальные числа',
    individualPodskazka: 'Каждому ученику — свой набор задач тренажёра, чтобы нельзя было списать.',
    kontrol: 'Контрольная',
    kontrolPodskazka: 'Одна попытка, без подсказок; «Запомни» и разобранный пример выключены.',
    sohranit: 'Сохранить черновик',
    shablon: 'Сохранить как шаблон',
    vydat: 'Выдать',
    vydaetsya: 'Выдаю…',
    sohraneno: 'Черновик сохранён.',
    shablonSohranen: 'Шаблон сохранён.',
    vydano: (n: number, kogda: string | null) =>
      kogda === null ? `ДЗ выдано: учеников — ${n}.` : `ДЗ выдано: учеников — ${n}. Ученики увидят его ${kogda}.`,
    kSpisku: 'Ко всем ДЗ',
    oshibki: {
      net_nazvaniya: 'Назовите ДЗ.',
      net_elementov: 'Добавьте хотя бы один элемент.',
      net_poluchateley: 'Выберите класс или учеников.',
      srok_proshel: 'Дедлайн уже прошёл.',
      srok_ranshe_publikacii: 'Дедлайн раньше, чем ДЗ откроется ученикам.',
      reshenia_bez_sroka: 'Решения «после дедлайна» — нужен дедлайн.',
      cel_bolshe_zapasa: 'Цель тренажёра больше, чем задач в запасе.',
      net_vybrannyh_zadach: 'В одном из блоков опорных не отмечено ни одной задачи.',
      net_tipov: 'В одном из тренажёров не отмечено ни одного типа.',
      net_priyomov: 'В устном счёте не отмечено ни одного приёма.',
      kazhdomu_bez_individualnyh:
        'Лист генератора «каждому свой вариант» выдаётся с индивидуальными числами: включите их в правилах.',
    } as Record<string, string>,
    prichina: (s: string) => `Причина: «${s}».`,
    oshibkaBazy: (kod: string) =>
      ({
        dz2_off: 'Новая выдача ДЗ пока выключена на сервере.',
        no_recipients: 'В выбранных классах нет учеников, которых вы ведёте.',
        not_your_student: 'Среди учеников есть те, кого вы не ведёте.',
        bad_due: 'Проверьте дедлайн и время публикации.',
        no_tasks: 'В элементе нет задач — уберите его и добавьте заново.',
        bad_goal: 'Цель тренажёра больше, чем задач в запасе.',
        chast2_not_ready: 'Задания второй части с фото появятся позже.',
        bad_task_no: 'Этот раздел пока не подключён к ДЗ.',
        bad_answer: 'У одной из задач ответ не в записи ЕГЭ. Уберите элемент и добавьте его заново.',
        too_many_tasks: 'Слишком много задач в ДЗ. Уберите часть элементов.',
        /* Лист генератора (lib/dz2/generator.ts): при индивидуальных числах у каждого ученика свои задачи. */
        mnogo_zadach_generatora:
          'Лист генератора с индивидуальными числами даёт больше 600 задач на класс. Отметьте в элементе меньше задач или выдайте лист без индивидуальных чисел.',
        generator_ne_sobralsya:
          'Не получилось собрать лист генератора заново. Обновите страницу и попробуйте ещё раз.',
        too_big: 'ДЗ слишком большое. Уберите часть элементов.',
        no_items: 'Добавьте хотя бы один элемент.',
        not_draft: 'Это ДЗ уже выдано. Откройте его из списка ДЗ.',
        bad_variant: 'Этот вариант выдан не вами.',
        forbidden: 'Нет доступа к этому ДЗ или классу.',
        ...OBSHCHIE_VY,
      })[kod] ?? 'Не получилось. Обновите страницу и попробуйте ещё раз.',
  },
  /* Итоги ДЗ у учителя (PR 2г): «ученики × элементы». Учителю — на «вы». */
  itogi: {
    zagolovok: 'Итоги ДЗ',
    nazad: '← Все ДЗ',
    sdali: (a: number, b: number) => `сдали ${a} из ${b}`,
    srok: (kogda: string) => `дедлайн ${kogda} (мск)`,
    bezSroka: 'без дедлайна',
    otkroetsya: (kogda: string) => `откроется ученикам ${kogda} (мск)`,
    uchenik: 'Ученик',
    status: 'Статус',
    vremya: 'Время',
    vypolnili: 'Выполнили',
    netUchenikov: 'У ДЗ нет получателей.',
    otkrytUchenika: (imya: string) => `Ответы: ${imya}`,
    statusy: {
      not_started: 'Не начато',
      in_progress: 'В работе',
      submitted: 'Сдано',
      late: 'Сдано с опозданием',
      missed: 'Не сдано',
      returned: 'На доработке',
    } as Record<string, string>,
    yacheyka: {
      gotovo: 'выполнено',
      nachato: 'начато',
      net: 'не начато',
    },
    minut: (sekund: number) =>
      sekund === 0 ? '—' : sekund < 60 ? 'меньше минуты' : `${Math.round(sekund / 60)} мин`,
    otvetyZag: (imya: string) => `${imya}: ответы`,
    zakryt: 'Свернуть',
    zadacha: (n: number) => `Задача ${n}`,
    vernyy: (o: string) => `верный ответ: ${o}`,
    otvetyUchenika: 'Ответы',
    netOtvetov: 'ответа нет',
    netronuty: (nomera: number[]) =>
      nomera.length === 1 ? `Задача ${nomera[0]} ещё не решалась.` : `Ещё не решались задачи: ${nomera.join(', ')}.`,
    popytok: (n: number) => `попыток: ${n}`,
    podskazok: (n: number) => `шагов подсказки: ${n}`,
    sostoyaniya: {
      open: 'не закрыта',
      right: 'верно',
      wrong: 'неверно',
      revealed: 'открыто решение',
    } as Record<string, string>,
    bezZadach: 'В этом элементе нет задач с ответом: смотрите отметку в таблице.',
    kommentariy: 'Комментарий ученику',
    kommentariyPodskazka: 'Ученик увидит его в ДЗ.',
    sohranitKommentariy: 'Сохранить комментарий',
    kommentariySohranen: 'Комментарий сохранён.',
    vernut: 'Вернуть на доработку',
    vernutPodskazka: 'Сдача снимается, ученик снова может решать. Комментарий увидит вверху ДЗ.',
    vernutKommentariy: 'Что доделать',
    vernutVopros: 'Вернуть ДЗ на доработку?',
    vernuto: 'ДЗ возвращено на доработку.',
    chast2: 'Вторая часть с фото — после подключения хранилища фото.',
    oshibkaLead: 'Итоги видит только учитель, который выдал ДЗ.',
    oshibka: (kod: string) =>
      ({
        forbidden: 'Это ДЗ выдано другим учителем.',
        not_submitted: 'ДЗ ещё не сдано.',
        dz2_off: 'Новая выдача ДЗ пока выключена на сервере.',
        ...OBSHCHIE_VY,
      })[kod] ?? 'Не получилось. Обновите страницу и попробуйте ещё раз.',
  },
  /* Ученик (PR 2в): «Мои домашки» и решение. Ученику — на «ты». */
  uchenik: {
    zagolovok: 'Мои домашки',
    lead: 'Домашние задания от учителя. Ответы проверяются сразу, ход решения сохраняется.',
    pusto: 'Домашних заданий пока нет.',
    pustoLead: 'Когда учитель выдаст ДЗ, оно появится здесь и в кабинете.',
    aktivnye: 'Нужно сделать',
    proshlye: 'Сданные и закрытые',
    otkryt: 'Открыть',
    prodolzhit: 'Продолжить',
    posmotret: 'Посмотреть',
    vseDomashki: 'Все домашки',
    kartochkaPusto: 'Новых домашек нет.',
    statusy: {
      not_started: 'Не начато',
      in_progress: 'В работе',
      submitted: 'Сдано',
      late: 'Сдано с опозданием',
      missed: 'Срок прошёл',
      returned: 'На доработке',
    } as Record<string, string>,
    ot: (kto: string) => `от учителя: ${kto}`,
    srok: (kogda: string) => `до ${kogda} (мск)`,
    bezSroka: 'без срока',
    elementov: (a: number, b: number) => `выполнено ${a} из ${b}`,
    kontrol: 'Контрольная',
    nazad: '← Мои домашки',
    poyasnenie: 'Учитель пишет',
    vozvrat: 'Учитель вернул на доработку',
    kommentariy: 'Комментарий учителя',
    zakryto: {
      homework_closed: 'Учитель закрыл приём: ДЗ можно только посмотреть.',
      already_submitted: 'Ответы больше не меняются.',
      due_passed: 'Срок прошёл, приём закрыт: ДЗ можно только посмотреть.',
    } as Record<string, string>,
    pozdno: 'Срок прошёл, но сдать ещё можно — ДЗ отметится «с опозданием».',
    pravila: {
      kontrol: 'Контрольная: одна попытка, без подсказок.',
      popytki: (n: number) => `Попыток на задачу: ${n}.`,
      bezLimita: 'Попыток сколько угодно.',
      resheniya: {
        instant: 'Решение откроется, когда задача закрыта.',
        after_due: 'Решения откроются после срока.',
        never: 'Решения учитель не показывает.',
      } as Record<string, string>,
    },
    vidy: {
      opornye: 'Опорные задачи',
      trenazher: 'Тренажёр',
      kartochki: 'Карточки',
      variant: 'Вариант',
      chast2: 'Вторая часть',
      teoriya: 'Теория',
      ustnyy: 'Устный счёт',
    } as Record<string, string>,
    cel: {
      all: (a: number, b: number) => `решено ${a} из ${b}`,
      count: (a: number, b: number) => `решено ${a} из ${b} нужных`,
      streak: (a: number, b: number) => `верных подряд: ${a} из ${b}`,
      kartochki: (a: number, b: number) => `карточек пройдено: ${a} из ${b}`,
      teoriya: (prochitano: boolean) => (prochitano ? 'прочитано' : 'не прочитано'),
      ustnyyVerno: (a: number, b: number) => `верных примеров: ${a} из ${b}`,
      ustnyyVremya: (a: number, b: number) => `тренировка: ${a} из ${b} мин`,
    },
    gotovo: 'Выполнено',
    zadacha: (i: number, n: number) => `Задача ${i} из ${n}`,
    lenta: 'Задачи элемента',
    otvet: 'Ответ',
    proverit: 'Проверить',
    proveryayu: 'Проверяю…',
    dalshe: 'Следующая',
    verno: 'Верно!',
    neverno: 'Неверно. Попробуй ещё раз.',
    nevernoZakryto: 'Неверно — попытки закончились.',
    ostalos: (n: number) => `Осталось попыток: ${n}`,
    bezOgranicheniy: 'Попыток сколько угодно',
    podskazka: 'Подсказка',
    sleduyushchiyShag: 'Ещё шаг',
    podskazkiVse: 'Больше шагов нет.',
    podskazkaPometka: 'Подсказки видит учитель.',
    reshenie: 'Решение',
    vernyyOtvet: (o: string) => `Ответ: ${o}`,
    resheniePozzhe: {
      after_due: 'Решение откроется после срока.',
      never: 'Решение учитель не показывает.',
    } as Record<string, string>,
    tvoiOtvety: 'Твои ответы',
    kartochkiTekst: 'Пройди карточки раздела — каждая пройденная карточка засчитается в ДЗ.',
    kartochkiOtkryt: 'Открыть карточки',
    teoriyaTekst: 'Прочитай главу, потом отметь «Прочитано».',
    teoriyaOtkryt: 'Открыть главу',
    prochitano: 'Прочитано',
    prochitanoOk: 'Отмечено: прочитано.',
    variantTekst: 'Вариант откроется по ссылке учителя.',
    chast2Tekst: 'Вторая часть с фото решения появится позже.',
    sdat: 'Сдать ДЗ',
    sdatVopros: 'Сдать ДЗ?',
    sdatTekst: (ostalos: number) =>
      ostalos === 0
        ? 'Всё выполнено. После сдачи ответы менять нельзя.'
        : `Не выполнено элементов: ${ostalos}. После сдачи ответы менять нельзя.`,
    sdano: (kogda: string) => `ДЗ сдано ${kogda}.`,
    sdanoPozdno: (kogda: string) => `ДЗ сдано ${kogda} — с опозданием.`,
    sohranyaetsya: 'Ход решения сохраняется сам: можно закрыть страницу и вернуться.',
    vkladkaDz: 'Засчитывается в ДЗ',
    vkladkaDzTekst: (nazvanie: string) => `Карточки засчитываются в ДЗ «${nazvanie}».`,
    vernutsyaVDz: 'Вернуться к ДЗ',
    tolkoUchenik: 'Эта страница — для ученика.',
    tolkoUchenikLead: 'Здесь ученик решает домашние задания. Выданные ДЗ учителя — в разделе «Домашние задания».',
    neNaydeno: 'ДЗ не найдено.',
    neNaydenoLead: 'Возможно, учитель его удалил или ссылка неполная.',
    oshibka: (kod: string) =>
      ({
        not_your_homework: 'Это ДЗ выдано не тебе.',
        not_your_task: 'Эта задача не из твоего ДЗ.',
        forbidden: 'Нет доступа.',
        homework_closed: 'Учитель закрыл приём ДЗ.',
        already_submitted: 'ДЗ уже сдано.',
        due_passed: 'Срок прошёл, приём закрыт.',
        progress_not_allowed: 'Решения сохраняются, когда родитель подтвердит согласие. Письмо родителю — в профиле.',
        not_allowed: 'Подсказки в этом ДЗ выключены.',
        dz2_off: 'Новые ДЗ пока выключены на сервере.',
        ...OBSHCHIE_TY,
      })[kod] ?? 'Не получилось. Обнови страницу и попробуй ещё раз.',
    /** «Работа над ошибками» после сдачи (RabotaNadOshibkami.tsx). */
    oshibki: {
      zagolovok: 'Работа над ошибками',
      lead: (n: number) =>
        n === 1
          ? 'В ДЗ одна ошибка. Сначала разберись, в чём она, потом закрепи на похожих задачах.'
          : `Ошибок в ДЗ: ${n}. Сначала разберись, в чём каждая, потом закрепи на похожих задачах.`,
      zadacha: (nomer: number | string, k: number) => `Задание ${nomer}, задача ${k}`,
      /** Задание базовой математики в заголовке ошибки: «Задание 7 (база)». */
      nomerBazy: (nomer: number) => `${nomer} (база)`,
      otvetPokazan: 'Ответ был показан',
      ponyat: 'Разобраться в ошибке',
      netVoprosov:
        'К этой задаче нет подсказок-вопросов. Сравни свой ход решения с верным ответом и разбором, когда учитель их откроет.',
      zakrepit: 'Закрепить на похожих',
      pohozhaya: (k: number, n: number) => `Похожая задача ${k} из ${n}`,
      netPohozhih: 'Похожих задач этого типа нет — достаточно разобраться в ошибке.',
      proverit: 'Проверить',
      verno: 'Верно!',
      neverno: 'Пока неверно. Попробуй ещё раз или открой подсказку.',
      podskazka: 'Подсказка',
      reshenie: 'Показать решение',
      gotovo: (sdelano: number, vsego: number) => `Закреплено: ${sdelano} из ${vsego}`,
      vseGotovo: 'Все ошибки разобраны и закреплены.',
      gruzim: 'Подбираю похожие задачи…',
      oshibkaZagruzki: 'Не удалось загрузить. Проверь интернет и попробуй снова.',
    },
  },
  tolkoUchitel: 'Эта страница — для учителя.',
  tolkoUchitelLead: 'Домашние задания выдаёт учитель из своего кабинета.',
  vykl: 'Новая выдача ДЗ пока выключена.',
  vyklLead: 'Она появится здесь, когда её включат на сайте.',
  vKabinet: 'В кабинет',
} as const;
