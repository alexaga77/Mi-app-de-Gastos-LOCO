import { SOLID, UI } from './icons.js';

// Iconos de la interfaz (Phosphor). solid = versión rellena, para la sección activa
export default function Icon({ name, className = 'size-5', solid = false }) {
  return <svg viewBox="0 0 256 256" fill="currentColor" className={className} aria-hidden="true"><path d={(solid && SOLID[name]) || UI[name]} /></svg>;
}
