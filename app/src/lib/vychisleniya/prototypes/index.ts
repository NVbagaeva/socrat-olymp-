/**
 * Реестр прототипов задания №8: 31 прототип по пяти группам.
 */

import type { Prototype } from '../types';
import { P8W, P8X, P8Y, P8Z } from './bukvennye';
import { P8B, P8E, P8F, P8G } from './korni';
import { P8H, P8I, P8J, P8K, P8L } from './logarifmy';
import { P8A, P8C, P8D } from './stepeni';
import { P8M, P8N, P8O, P8P } from './trig-chetvert';
import { P8R2, P8S2 } from './trig-dvoynoy';
import { P8T2 } from './trig-privedenie';
import { P8Q2 } from './trig-slozhenie';
import { P8O2 } from './trig-tangens';
import { P8Q, P8R, P8S, P8T, P8U, P8V } from './trig-preobr';

export const PROTOTYPES: Prototype[] = [
  P8A,
  P8B,
  P8C,
  P8D,
  P8E,
  P8F,
  P8G,
  P8H,
  P8I,
  P8J,
  P8K,
  P8L,
  P8M,
  P8N,
  P8O,
  P8P,
  P8Q,
  P8R,
  P8S,
  P8T,
  P8U,
  P8V,
  P8W,
  P8X,
  P8Y,
  P8Z,
  P8R2,
  P8S2,
  P8T2,
  P8Q2,
  P8O2,
];

export function prototypeById(id: string): Prototype | undefined {
  return PROTOTYPES.find((p) => p.id === id);
}
