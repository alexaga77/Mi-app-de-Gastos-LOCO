// Genera src/components/ui/icons.js con los iconos de Phosphor (MIT) que usa la app, sin depender del paquete.
// Uso: npm i --no-save @phosphor-icons/core  →  node scripts/make-icons.mjs [carpeta assets]
import { readFileSync, writeFileSync } from 'node:fs';
const dir = process.argv[2] || 'node_modules/@phosphor-icons/core/assets';
const read = (name, weight) => [...readFileSync(`${dir}/${weight}/${name}-${weight}.svg`, 'utf8').matchAll(/ d="([^"]+)"/g)].map(m => m[1]).join('');

// Interfaz: nombre en la app → Phosphor (trazo grueso)
const UI = {
  home: 'house', chart: 'chart-bar', list: 'list-bullets', wallet: 'wallet', check: 'check', reconcile: 'receipt', settings: 'gear-six',
  plus: 'plus', minus: 'minus', expand: 'corners-out', fit: 'arrows-horizontal', filter: 'funnel-simple', sort: 'sort-ascending', swap: 'arrows-left-right',
  close: 'x', search: 'magnifying-glass', upload: 'upload-simple', download: 'download-simple', trash: 'trash',
  chevron: 'caret-down', left: 'caret-left', right: 'caret-right', up: 'caret-up', down: 'caret-down', logout: 'sign-out', user: 'user', edit: 'pencil-simple',
  bolt: 'lightning', tag: 'tag', target: 'target', folder: 'folder', cloud: 'cloud', cloudOff: 'cloud-slash', refresh: 'arrows-clockwise', phone: 'device-mobile',
  backspace: 'backspace', merge: 'git-merge', archive: 'archive', info: 'info', star: 'star', calendar: 'calendar-blank', file: 'file', sun: 'sun', moon: 'moon',
  compare: 'scales', arrowUp: 'arrow-up', arrowDown: 'arrow-down',
};
// Sección activa del menú: el mismo icono, relleno
const SOLID = ['home', 'chart', 'list', 'wallet', 'reconcile', 'settings'];
// Los emojis guardados en las categorías se dibujan con el icono de la casa; el dato no cambia
const EMOJI = {
  '🏠': 'house', '🛒': 'shopping-cart', '🍽': 'fork-knife', '☕': 'coffee', '🚗': 'car', '⛽': 'gas-pump', '🚆': 'train-simple', '💪': 'barbell', '💊': 'pill',
  '🎓': 'graduation-cap', '📱': 'device-mobile', '🛍': 'handbag', '👕': 't-shirt', '🎁': 'gift', '🎉': 'confetti', '🎮': 'game-controller', '✈': 'airplane-tilt',
  '🏖': 'umbrella-simple', '🐶': 'paw-print', '👶': 'baby', '💡': 'lightbulb', '🔧': 'wrench', '📚': 'books', '💼': 'briefcase', '🏦': 'bank', '📦': 'package',
  '💶': 'money', '💵': 'money', '🛠': 'toolbox', '🏷': 'tag', '↩': 'arrow-u-up-left', '🤝': 'handshake', '📈': 'trend-up', '💻': 'laptop', '🎨': 'palette', '🎵': 'music-notes',
  '🧾': 'receipt', '⭐': 'star', '🍀': 'clover', '❔': 'question',
  '📆': 'calendar-dots', '📅': 'calendar-blank', '🗓': 'calendar-check', '🧘': 'leaf', '🔥': 'flame', '💥': 'lightning', '✍': 'pencil-simple', '🎯': 'target',
  '🏔': 'mountains', '🍻': 'beer-stein', '🥧': 'chart-pie-slice', '🏅': 'medal', '🔎': 'magnifying-glass', '⚖': 'scales', '👋': 'hand-waving', '🔮': 'magic-wand', '📊': 'chart-bar',
};
const obj = o => `{\n${Object.entries(o).map(([k, v]) => `  '${k}': '${v}',`).join('\n')}\n}`;
const map = (o, w) => Object.fromEntries(Object.entries(o).map(([k, n]) => [k, read(n, w)]));
writeFileSync(new URL('../src/components/ui/icons.js', import.meta.url), `// Generado por scripts/make-icons.mjs · Phosphor Icons (MIT). No editar a mano
export const UI = ${obj(map(UI, 'bold'))};
export const SOLID = ${obj(map(Object.fromEntries(SOLID.map(k => [k, UI[k]])), 'fill'))};
export const GLYPHS = ${obj(map(EMOJI, 'fill'))};
`);
