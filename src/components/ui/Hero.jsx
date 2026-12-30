import BrandMark from './BrandMark.jsx';

// Panel protagonista en negro tiza, igual en claro y en oscuro. bleed: en móvil sale de la cabecera de borde a borde
export default function Hero({ label, bleed = false, className = '', children }) {
  return (
    <section data-theme="dark" aria-label={label} style={{ '--cut': '22px' }}
      className={`relative overflow-hidden bg-chrome p-4 text-slate-900 sm:p-5 ${bleed ? 'notch -mx-3 -mt-4 pb-7 sm:-mx-6 lg:cut lg:m-0 lg:pb-5 lg:[clip-path:none]' : 'cut'} ${className}`}>
      <BrandMark className="pointer-events-none absolute -right-16 -top-6 h-64 text-white/[0.035]" />
      <div className="relative">{children}</div>
    </section>
  );
}
