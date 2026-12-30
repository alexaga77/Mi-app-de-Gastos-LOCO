import { useApp } from '../../context/AppContext.jsx';
import { todayLocal } from '../../lib/dates.js';
import BrandMark from '../../components/ui/BrandMark.jsx';

const CHAMFER = 'polygon(14% 0, 100% 0, 100% 86%, 86% 100%, 0 100%, 0 14%)';
import { WRAPPED_YEAR, wrappedAvailable } from './schedule.js';

// Tarjeta de Inicio para volver a ver el Wrapped (del 20 de diciembre al 20 de enero)
export default function WrappedBanner() {
  const { openWrapped } = useApp();
  if (!wrappedAvailable(todayLocal())) return null;
  return (
    <button onClick={openWrapped} className="relative col-span-full flex items-center gap-4 overflow-hidden bg-[#1c1b1a] p-4 text-left text-[#f4efe6] transition active:scale-[0.98]"
      style={{ clipPath: 'polygon(0 0, 100% 0, 100% calc(100% - 16px), calc(100% - 16px) 100%, 0 100%)' }}>
      <div className="absolute -right-6 -top-6 size-28 animate-[spin_14s_linear_infinite] bg-[#d9163d]" style={{ clipPath: CHAMFER }} aria-hidden="true" />
      <BrandMark className="relative h-10 shrink-0 text-[#d9163d]" />
      <div className="relative min-w-0 flex-1">
        <div className="text-xl font-display font-black uppercase italic leading-none">Tu {WRAPPED_YEAR} en gastos</div>
        <div className="mt-1 text-sm opacity-70">Tu año resumido. Con sorpresas.</div>
      </div>
      <span className="relative text-2xl font-display font-black" aria-hidden="true">▶</span>
    </button>
  );
}
