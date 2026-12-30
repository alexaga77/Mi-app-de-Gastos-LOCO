import BrandMark from './BrandMark.jsx';
import Glyph from './Glyph.jsx';

export default function EmptyState({ icon = '🧾', title, text, action }) {
  return (
    <div className="card relative flex flex-col items-center gap-2 overflow-hidden px-6 py-14 text-center">
      <BrandMark className="absolute -bottom-16 -right-16 h-44 text-slate-50" />
      <span className="cut relative mb-2 flex size-16 items-center justify-center bg-brand text-white [--cut:15px]" aria-hidden="true"><Glyph icon={icon} className="size-8" /></span>
      <h3 className="title relative text-2xl">{title}</h3>
      {text && <p className="relative max-w-sm text-sm text-slate-600">{text}</p>}
      {action && <div className="relative mt-3">{action}</div>}
    </div>
  );
}
