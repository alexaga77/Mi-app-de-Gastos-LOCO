import { GLYPHS } from './icons.js';

const bare = s => (s || '❔').replace(/\uFE0F/g, '');

// Dibuja el emoji guardado con el icono de la app; si no hay uno para él, sale el emoji tal cual.
// color: tinta de la categoría (se aclara sola en oscuro)
export default function Glyph({ icon, color, className = 'size-4' }) {
  const d = GLYPHS[bare(icon)];
  if (!d) return <span aria-hidden="true" className="not-italic leading-none">{icon}</span>;
  return <svg viewBox="0 0 256 256" fill="currentColor" aria-hidden="true" className={`inline-block shrink-0 align-[-0.15em] ${color ? 'cat-ink' : ''} ${className}`} style={color ? { '--cat': color } : undefined}><path d={d} /></svg>;
}
