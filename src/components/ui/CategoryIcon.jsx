// Emoji de la categoría sobre un círculo con su color suave
export default function CategoryIcon({ icon, color, size = 'md' }) {
  const s = { sm: 'size-8 text-base', md: 'size-10 text-lg', lg: 'size-12 text-2xl' }[size];
  return (
    <span className={`${s} inline-flex shrink-0 items-center justify-center rounded-full`} style={{ backgroundColor: `${color}1f`, boxShadow: `inset 0 0 0 1px ${color}33` }} aria-hidden="true">
      {icon}
    </span>
  );
}
