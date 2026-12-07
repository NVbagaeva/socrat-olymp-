/**
 * Ответ ученика в опорных задачах — по общему правилу записи ответа
 * (lib/otvet): целое число или конечная десятичная дробь.
 */

import { readAnswer, type Reading } from '@/lib/otvet';
import { answerMatches } from './secret';

export function readSealed20(vvod: string, seal: string): Reading {
  return readAnswer(vvod, 'trenazher', (value) => answerMatches(value, seal));
}
