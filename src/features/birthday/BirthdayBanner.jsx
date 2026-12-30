import { useApp } from '../../context/AppContext.jsx';
import { isBirthday, NAME } from './schedule.js';

// Guiño en Inicio todo el 5 de enero (hora de Madrid). Al tocarlo se abre la felicitación
export default function BirthdayBanner() {
  const { openBirthday } = useApp();
  if (!isBirthday()) return null;
  return (
    <button onClick={openBirthday} className="relative col-span-full flex items-center gap-4 overflow-hidden bg-[#d9163d] p-4 text-left text-white transition active:scale-[0.98]"
      style={{ clipPath: 'polygon(0 0, 100% 0, 100% calc(100% - 16px), calc(100% - 16px) 100%, 0 100%)' }}>
      <span className="animate-bounce text-4xl" aria-hidden="true">🎂</span>
      <div className="min-w-0 flex-1">
        <div className="text-xl font-display font-black uppercase italic leading-none">¡Feliz cumple, {NAME}!</div>
        <div className="mt-1 text-sm opacity-90">Hoy los gastos no cuentan. Toca aquí 🎉</div>
      </div>
    </button>
  );
}
