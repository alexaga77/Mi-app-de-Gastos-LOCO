// Matemáticas de las gráficas: ventana visible, escalas y trazos SVG
const MIN_SPAN = 4;

/** Ventana [a, b) en índices, siempre dentro de los datos y con un mínimo de puntos */
export function clampWindow([a, b], n) {
  const span = Math.min(n, Math.max(Math.min(MIN_SPAN, n), b - a));
  const from = Math.min(n - span, Math.max(0, a));
  return [from, from + span];
}

/** Amplía (f < 1) o aleja (f > 1) dejando quieto el punto `at` (0 = izquierda, 1 = derecha) */
export function zoomWindow([a, b], n, f, at = 0.5) {
  const span = Math.min(n, Math.max(Math.min(MIN_SPAN, n), (b - a) * f));
  const c = a + (b - a) * at;
  return clampWindow([c - span * at, c + span * (1 - at)], n);
}

/** Escala con cortes redondos (en céntimos) */
export function niceScale(lo, hi, count = 4) {
  const raw = (hi - lo) / count || 1;
  const pow = 10 ** Math.floor(Math.log10(raw));
  const step = [1, 2, 2.5, 5, 10].find(m => m * pow >= raw) * pow;
  const min = Math.floor(lo / step) * step, max = Math.ceil(hi / step) * step;
  const ticks = [];
  for (let k = 0; min + k * step <= max + step / 2; k++) ticks.push(min + k * step);
  return { min, max, ticks };
}

/** Barra de y0 a y1 con el extremo del dato redondeado. gap separa los tramos apilados */
export function bandPath(x, y0, w, y1, r = 0, gap = 0) {
  const up = y1 <= y0, base = y0 - (up ? gap : -gap), h = Math.abs(base - y1), q = Math.min(r, h), d = up ? 1 : -1;
  return `M${x} ${base}V${y1 + q * d}Q${x} ${y1} ${x + q} ${y1}H${x + w - q}Q${x + w} ${y1} ${x + w} ${y1 + q * d}V${base}Z`;
}

/** Línea suave que no inventa picos (interpolación monótona). Los null cortan el trazo */
export function linePath(points, zero) {
  let line = '', area = '', run = [];
  const flush = () => {
    if (run.length > 1) {
      const seg = curve(run);
      line += seg;
      area += `${seg}L${run.at(-1)[0]} ${zero}L${run[0][0]} ${zero}Z`;
    }
    run = [];
  };
  for (const p of points) p ? run.push(p) : flush();
  flush();
  return { line, area };
}

function curve(p) {
  const n = p.length, m = [], t = [];
  for (let i = 0; i < n - 1; i++) m.push((p[i + 1][1] - p[i][1]) / (p[i + 1][0] - p[i][0]));
  t[0] = m[0]; t[n - 1] = m[n - 2];
  for (let i = 1; i < n - 1; i++) t[i] = m[i - 1] * m[i] <= 0 ? 0 : (2 * m[i - 1] * m[i]) / (m[i - 1] + m[i]);
  let d = `M${p[0][0]} ${p[0][1]}`;
  for (let i = 0; i < n - 1; i++) {
    const h = (p[i + 1][0] - p[i][0]) / 3;
    d += `C${p[i][0] + h} ${p[i][1] + t[i] * h} ${p[i + 1][0] - h} ${p[i + 1][1] - t[i + 1] * h} ${p[i + 1][0]} ${p[i + 1][1]}`;
  }
  return d;
}
