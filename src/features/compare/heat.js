// Escala secuencial de un solo tono (rojo claro → oscuro). Los colores viven en index.css
// (--heat-1 … --heat-7) y cambian con el tema.
const N = 7;

// La escala va del mes más barato al más caro, para que se vean las diferencias aunque todos los meses se parezcan
export function heatColor(value, max, min = 0) {
  if (!value || !max) return { bg: 'var(--heat-0)', fg: 'var(--color-slate-400)' };
  const t = max > min ? (value - min) / (max - min) : 1;
  const i = Math.min(N, Math.max(1, 1 + Math.round(t * (N - 1))));
  return { bg: `var(--heat-${i})`, fg: `var(--heat-fg-${i})` };
}
