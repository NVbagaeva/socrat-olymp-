/** Временная пустая задача для глав, которые ещё пишутся. Удаляется, когда все главы готовы. */
import type { Zadacha20 } from './tipy';

export const ZAGLUSHKA_RAZBOR = (glava: string): Zadacha20 => ({
  id: `${glava}-r`,
  metody: [],
  uroven: 'ege',
  nazvanie: '',
  uslovie: '',
  punkty: [
    { bukva: 'а', vopros: '', otvet: { vid: 'danet', da: false }, otvetTekst: '', podskazki: [], dogadatsya: [], zapis: [] },
    { bukva: 'б', vopros: '', otvet: { vid: 'danet', da: false }, otvetTekst: '', podskazki: [], dogadatsya: [], zapis: [] },
    { bukva: 'в', vopros: '', otvet: { vid: 'danet', da: false }, otvetTekst: '', podskazki: [], dogadatsya: [], zapis: [] },
  ],
});
