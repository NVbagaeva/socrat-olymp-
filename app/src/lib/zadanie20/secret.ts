/**
 * Отпечатки ответов опорных задач задания 19 «Задачи на числа»: тот же
 * механизм, что у №2, №3, №8, №21, со своей солью (lib/otpechatok.ts).
 */

import { createOtpechatok } from '../otpechatok';

const sekret = createOtpechatok('z20:v1:');

export const { sealAnswer, answerMatches, sealText, openText } = sekret;
