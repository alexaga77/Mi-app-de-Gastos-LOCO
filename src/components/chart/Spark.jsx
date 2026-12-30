import { bandPath } from './geometry.js';

// Minigráfica de barras para listas y tarjetas; la última barra va a color
export default function Spark({ data, color, width = 72, height = 24 }) {
  const max = Math.max(1, ...data), w = width / data.length;
  return (
    <svg width={width} height={height} className="shrink-0" aria-hidden="true">
      {data.map((v, i) => v > 0 && (
        <path key={i} d={bandPath(i * w, height, Math.max(1, w - 1), height - Math.max(1.5, (v / max) * height), Math.min(1.5, w / 3))} fill={i === data.length - 1 ? color : 'var(--chart-ref)'} opacity={i === data.length - 1 ? 1 : 0.55} />
      ))}
    </svg>
  );
}
