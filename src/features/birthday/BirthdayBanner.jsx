import { useApp } from '../../context/AppContext.jsx';
import Cake from './Cake.jsx';
import { isBirthday, NAME } from './schedule.js';

// Aviso en Inicio todo el 5 de enero (hora de Madrid). Al tocarlo se abre la felicitación
export default function BirthdayBanner() {
  const { openBirthday } = useApp();
  if (!isBirthday()) return null;
  return (
    <button onClick={openBirthday} className="cut col-span-full flex items-center gap-4 overflow-hidden bg-[#1c1b1a] py-3 pl-4 pr-5 text-left text-[#f4efe6] transition active:scale-[0.98]" style={{ '--cut': '20px' }}>
      <Cake still className="w-20 shrink-0" />
      <span className="min-w-0 flex-1">
        <span className="title block text-xl leading-none">¡Feliz cumple, {NAME}!</span>
        <span className="mt-1.5 block text-sm opacity-75">Hoy los gastos no cuentan. Sopla las velas.</span>
      </span>
    </button>
  );
}
