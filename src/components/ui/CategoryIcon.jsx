import Glyph from './Glyph.jsx';

// Icono oscuro sobre los colores claros (lima, amarillo) y blanco sobre el resto
const ink = hex => {
  const [r, g, b] = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16));
  return 0.299 * r + 0.587 * g + 0.114 * b > 160 ? '#1c1b1a' : '#ffffff';
};

// Ficha de la categoría: su color macizo con las esquinas cortadas del logo
export default function CategoryIcon({ icon, color, size = 'md' }) {
  const [box, glyph] = { sm: ['size-8 [--cut:7px]', 'size-4.5'], md: ['size-10 [--cut:9px]', 'size-5.5'], lg: ['size-12 [--cut:11px]', 'size-7'] }[size];
  return (
    <span className={`cut ${box} inline-flex shrink-0 items-center justify-center`} style={{ backgroundColor: color, color: ink(color) }} aria-hidden="true">
      <Glyph icon={icon} className={glyph} />
    </span>
  );
}
