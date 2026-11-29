/**
 * Очистка HTML условия задачи, пришедшего с доской (ссылка, совместная
 * работа, файл). Разрешено то, из чего состоят условия сайта: текст,
 * KaTeX (span, math, svg), картинки с нашего сайта или data:image.
 * Скрипты, обработчики on*, javascript:, iframe и стили-ловушки — вон.
 */
const DROP = new Set(['script', 'iframe', 'object', 'embed', 'link', 'meta', 'style', 'form', 'input', 'button', 'textarea', 'select', 'foreignobject', 'base']);

export function sanitizeHtml(html: string): string {
  if (typeof DOMParser === 'undefined') return '';
  const doc = new DOMParser().parseFromString(`<div>${html}</div>`, 'text/html');
  const root = doc.body.firstElementChild;
  if (!root) return '';
  const walk = (el: Element) => {
    for (const child of [...el.children]) {
      if (DROP.has(child.tagName.toLowerCase())) {
        child.remove();
        continue;
      }
      for (const a of [...child.attributes]) {
        const n = a.name.toLowerCase();
        const v = a.value.trim().toLowerCase();
        if (n.startsWith('on')) child.removeAttribute(a.name);
        else if ((n === 'href' || n === 'src' || n === 'xlink:href') && !(v.startsWith('/') || v.startsWith('#') || v.startsWith('data:image/') || v.startsWith('https://budetege.ru/'))) child.removeAttribute(a.name);
        else if (n === 'style' && /url\(|expression|javascript:/i.test(v)) child.removeAttribute(a.name);
      }
      walk(child);
    }
  };
  walk(root);
  return root.innerHTML;
}
