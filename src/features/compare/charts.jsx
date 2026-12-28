import { BarElement, CategoryScale, Chart, Filler, Legend, LinearScale, LineElement, PointElement, Tooltip } from 'chart.js';
import { useMemo } from 'react';
import { Bar, Line } from 'react-chartjs-2';
import { useTheme } from '../../context/ThemeContext.jsx';
import { eur, eurShort } from '../../lib/money.js';

Chart.register(BarElement, CategoryScale, Filler, Legend, LinearScale, LineElement, PointElement, Tooltip);
Chart.defaults.font.family = 'Inter, system-ui, sans-serif';

// Colores por papel: periodo A (principal, rojo marca), periodo B (comparado), referencia (apagada).
// Son variables CSS (cambian con el tema); el canvas necesita el valor real, que leemos con cssVar.
export const SERIES = { a: 'var(--chart-a)', b: 'var(--chart-b)', ref: 'var(--chart-ref)' };

const cssVar = name => getComputedStyle(document.documentElement).getPropertyValue(name).trim();
const solid = c => (c?.startsWith('var(') ? cssVar(c.slice(4, -1)) : c);

// Colores de ejes, rejilla y tooltip del tema activo
function useInk() {
  const { theme } = useTheme();
  return useMemo(() => ({
    theme,
    tick: cssVar('--chart-tick'), grid: cssVar('--chart-grid'), legend: cssVar('--chart-legend'),
    tooltip: cssVar('--chart-tooltip'), ring: cssVar('--chart-ring'),
  }), [theme]);
}

const base = (ink, legend = true) => ({
  color: ink.tick,
  responsive: true,
  maintainAspectRatio: false,
  animation: { duration: 250 },
  transitions: { resize: { animation: { duration: 0 } } },
  interaction: { mode: 'index', intersect: false },
  plugins: {
    legend: { display: legend, position: 'top', align: 'start', labels: { usePointStyle: true, pointStyle: 'circle', boxWidth: 8, boxHeight: 8, padding: 14, font: { size: 12, weight: 600 }, color: ink.legend } },
    tooltip: {
      backgroundColor: ink.tooltip, padding: 10, cornerRadius: 10, boxPadding: 4, usePointStyle: true,
      callbacks: { label: c => ` ${c.dataset.label}: ${eur(Math.round(c.parsed.y * 100))}` },
    },
  },
  scales: {
    x: { grid: { display: false }, border: { display: false }, ticks: { color: ink.tick, maxRotation: 0, autoSkipPadding: 8, font: { size: 11 } } },
    y: { beginAtZero: true, grid: { color: ink.grid }, border: { display: false }, ticks: { color: ink.tick, maxTicksLimit: 5, font: { size: 11 }, callback: v => eurShort(v * 100) } },
  },
});

const euros = arr => arr.map(v => (v == null ? null : v / 100));

/** Gasto acumulado por día: una línea por periodo */
export function CumulativeChart({ series, height = 'h-56', label = 'Gasto acumulado por día' }) {
  const ink = useInk();
  const days = Math.max(...series.map(s => s.data.length));
  const data = {
    labels: Array.from({ length: days }, (_, i) => i + 1),
    datasets: series.map((s, i) => {
      const c = solid(s.color);
      return {
        label: s.label, data: euros(s.data), borderColor: c, backgroundColor: i === 0 ? `${c}${ink.theme === 'dark' ? '2e' : '1a'}` : 'transparent', pointBackgroundColor: c,
        fill: i === 0 ? 'origin' : false, borderWidth: 2, pointRadius: 0, pointHoverRadius: 5, pointHoverBorderWidth: 2, pointHoverBorderColor: ink.ring, tension: 0.25, spanGaps: false,
      };
    }),
  };
  const options = base(ink, series.length > 1);
  options.plugins.tooltip.callbacks.title = items => `Día ${items[0].label}`;
  return <div className={height}><Line data={data} options={options} aria-label={label} role="img" /></div>;
}

/** Varias líneas (p. ej. años). La primera es la principal: más gruesa, con relleno y por encima */
export function LinesChart({ labels, series, height = 'h-64', onPick, label }) {
  const ink = useInk();
  const data = {
    labels,
    datasets: series.map((s, i) => {
      const c = solid(s.color);
      return {
        label: s.label, data: euros(s.data), order: i, borderColor: c, pointBackgroundColor: c,
        backgroundColor: i === 0 ? `${c}${ink.theme === 'dark' ? '2e' : '1a'}` : 'transparent', fill: i === 0 ? 'origin' : false,
        borderWidth: i === 0 ? 3 : 2, pointRadius: i === 0 ? 3 : 0, pointHoverRadius: 5, pointHoverBorderWidth: 2, pointHoverBorderColor: ink.ring, tension: 0.25,
      };
    }),
  };
  const options = base(ink, series.length > 1);
  if (onPick) options.onClick = (_, els) => els[0] && onPick(els[0].index);
  return <div className={height}><Line data={data} options={options} aria-label={label} role="img" /></div>;
}

/** Barras agrupadas (p. ej. meses de dos años) */
export function BarsChart({ labels, series, height = 'h-64', onPick, label = 'Gasto por mes' }) {
  const ink = useInk();
  const data = {
    labels,
    datasets: series.map(s => ({
      label: s.label, data: euros(s.data), backgroundColor: solid(s.color), hoverBackgroundColor: solid(s.color),
      borderRadius: 4, borderSkipped: 'start', maxBarThickness: 24, categoryPercentage: 0.75, barPercentage: 0.9,
    })),
  };
  const options = base(ink, series.length > 1);
  if (onPick) options.onClick = (_, els) => els[0] && onPick(els[0].index);
  return <div className={height}><Bar data={data} options={options} aria-label={label} role="img" /></div>;
}
