/**
 * Пример кабинета завуча на /dlya-shkol/: выдуманный центр, выдуманные
 * учителя и классы. Числа — правдоподобные для второй недели пилота.
 */

import type { MoyaShkola } from '@/lib/shkoly/api';

export const PRIMER_PODPIS = 'Пилот: 9-й день из 14';

export const PRIMER_SHKOLY: MoyaShkola = {
  id: 'primer',
  nazvanie: 'Учебный центр «Интеграл»',
  pilot_do: '2099-01-01T00:00:00Z',
  rol: 'admin',
  admin: ['Елена Викторовна'],
  uchitelya: [
    {
      user_id: 'u1',
      imya: 'Елена Викторовна',
      email: 'zavuch@integral.example',
      rol: 'admin',
      joined_at: '2026-12-01T09:00:00Z',
      ya: true,
      klassov: 0,
      uchenikov: 0,
      rabot: 0,
    },
    {
      user_id: 'u2',
      imya: 'Ольга Николаевна',
      email: 'olga@integral.example',
      rol: 'uchitel',
      joined_at: '2026-12-01T10:00:00Z',
      ya: false,
      klassov: 2,
      uchenikov: 41,
      rabot: 5,
    },
    {
      user_id: 'u3',
      imya: 'Сергей Андреевич',
      email: 'sergey@integral.example',
      rol: 'uchitel',
      joined_at: '2026-12-02T10:00:00Z',
      ya: false,
      klassov: 1,
      uchenikov: 18,
      rabot: 3,
    },
  ],
  priglasheniya: [
    {
      id: 'p1',
      email: 'marina@integral.example',
      rol: 'uchitel',
      created_at: '2026-12-08T10:00:00Z',
      expires_at: '2026-12-22T10:00:00Z',
      otpravleno: true,
    },
  ],
  klassy: [
    {
      id: 'k1',
      klass: '11 «А», профиль',
      uchitel: 'Ольга Николаевна',
      uchenikov: 22,
      rabot: 3,
      sdano: 86,
      verno: 71,
    },
    {
      id: 'k2',
      klass: '11 «Б»',
      uchitel: 'Ольга Николаевна',
      uchenikov: 19,
      rabot: 2,
      sdano: 68,
      verno: 58,
    },
    {
      id: 'k3',
      klass: 'Группа субботы',
      uchitel: 'Сергей Андреевич',
      uchenikov: 18,
      rabot: 3,
      sdano: 91,
      verno: 64,
    },
  ],
  raboty: [
    {
      id: 'r1',
      nazvanie: 'Пробный вариант — первая часть',
      uchitel: 'Ольга Николаевна',
      klassy: ['11 «А», профиль'],
      vydano_at: '2026-12-08T07:00:00Z',
      srok: '2026-12-10T18:00:00Z',
      zadaniy: 12,
      poluchateley: 22,
      sdali: 19,
      verno: 73,
    },
    {
      id: 'r2',
      nazvanie: 'Логарифмические уравнения',
      uchitel: 'Сергей Андреевич',
      klassy: ['Группа субботы'],
      vydano_at: '2026-12-06T09:00:00Z',
      srok: '2026-12-09T18:00:00Z',
      zadaniy: 8,
      poluchateley: 18,
      sdali: 17,
      verno: 61,
    },
    {
      id: 'r3',
      nazvanie: 'Вероятность: тренажёр',
      uchitel: 'Ольга Николаевна',
      klassy: ['11 «Б»'],
      vydano_at: '2026-12-05T07:00:00Z',
      zadaniy: 10,
      poluchateley: 19,
      sdali: 13,
      verno: 58,
    },
  ],
};
