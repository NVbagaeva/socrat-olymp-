/**
 * Цвета чернил и чертежей лаборатории. Это данные доски, а не тема:
 * выбранный цвет сохраняется в доске, уходит в ссылку, PNG и WebGL и
 * должен выглядеть одинаково у всех участников. Поэтому hex — здесь
 * одним списком (исключение в scripts/tsveta-isklyucheniya.json).
 */
export const LC = {
  amber: '#d97d0b',
  black: '#222',
  blue: '#1f5fd0',
  brown: '#8d6e63',
  crimson: '#c0392b',
  green: '#0a9a6e',
  grey: '#667389',
  ink: '#101728',
  lime: '#7cb342',
  navy: '#16326b',
  pink: '#e0559a',
  red: '#dc2626',
  rust: '#b5520f',
  silver: '#9aa3b2',
  snow: '#f4f6f8',
  teal: '#0e8fb0',
  violet: '#7c4dcc',
  white: '#fff',
  yellow: '#e6b800',
} as const;
