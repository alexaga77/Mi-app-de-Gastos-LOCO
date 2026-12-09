import Icon from '../../components/ui/Icon.jsx';

const KEYS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', ',', '0', 'del'];

/** Aplica una tecla al importe en texto: máx. 2 decimales y 7 cifras enteras */
export function pressKey(value, key) {
  if (key === 'del') return value.slice(0, -1);
  if (key === ',') return value.includes(',') ? value : (value || '0') + ',';
  const [int, dec] = value.split(',');
  if (dec !== undefined) return dec.length >= 2 ? value : value + key;
  if (int === '0') return key;
  return int.length >= 7 ? value : value + key;
}

export default function Keypad({ onKey }) {
  return (
    <div className="grid grid-cols-3 gap-1.5" aria-label="Teclado numérico">
      {KEYS.map(k => (
        <button key={k} type="button" onClick={() => onKey(k)} aria-label={k === 'del' ? 'Borrar' : k}
          className="flex h-12 items-center justify-center rounded-xl bg-slate-100 text-xl font-semibold text-slate-800 transition active:scale-95 active:bg-slate-200">
          {k === 'del' ? <Icon name="backspace" className="size-6" /> : k}
        </button>
      ))}
    </div>
  );
}
