// La "O con flecha" del logo LOCO. Se pinta con currentColor; la flecha queda hueca.
export default function BrandMark({ className = 'h-8' }) {
  return (
    <svg viewBox="40 40 672 545" className={className} aria-hidden="true">
      <path fill="currentColor" fillRule="evenodd"
        d="M230 47H668L705 92 598 520 530 578H85L47 520 155 103Z M290 82H462V320H615L377 552 135 320H290Z" />
    </svg>
  );
}
