import { useState } from 'react';
import { useLedger } from '../../context/LedgerContext.jsx';
import { signedEur } from '../../lib/money.js';
import Glyph from '../../components/ui/Glyph.jsx';
import Card from '../../components/ui/Card.jsx';

const LIMIT = 6;

// Qué categorías explican la diferencia: barras a la izquierda (menos) o a la derecha (más)
export default function Movers({ rows, versus, onOpen }) {
  const { tree, upIsGood } = useLedger();
  const [all, setAll] = useState(false);
  const max = Math.abs(rows[0].diff), net = rows.reduce((s, r) => s + r.diff, 0);
  const lead = rows.find(r => Math.sign(r.diff) === Math.sign(net));
  return (
    <Card title="Qué ha cambiado" sub={`Frente a ${versus}`}>
      {lead && <p className="-mt-1 mb-3 text-sm text-slate-700"><b>{signedEur(net)}</b> en total, y lo que más empuja es <b>{tree.nameOf(lead.id)}</b> ({signedEur(lead.diff)}).</p>}
      <ul>
        {(all ? rows : rows.slice(0, LIMIT)).map(r => {
          const up = r.diff > 0, good = up === upIsGood;
          return (
            <li key={r.id}>
              <button onClick={() => onOpen(r.id)} className="-mx-2 grid min-h-11 w-[calc(100%+1rem)] grid-cols-[minmax(0,7.5rem)_1fr_4.5rem] items-center gap-2 rounded-lg px-2 text-sm transition hover:bg-slate-50 sm:grid-cols-[12rem_1fr_6rem]">
                <span className="truncate text-left font-semibold"><Glyph icon={tree.iconOf(r.id)} color={tree.colorOf(r.id)} className="mr-1 size-4.5" /> {tree.nameOf(r.id)}</span>
                <span className="relative h-4" aria-hidden="true">
                  <span className="absolute inset-y-0 left-1/2 w-px bg-slate-300" />
                  <span className={`absolute inset-y-0.5 -skew-x-[14deg] rounded-[2px] ${good ? 'bg-emerald-500' : 'bg-rose-500'}`} style={{ width: `${(Math.abs(r.diff) / max) * 50}%`, [up ? 'left' : 'right']: '50%' }} />
                </span>
                <span className={`text-right font-bold tabular-nums ${good ? 'text-emerald-700' : 'text-rose-700'}`}>{signedEur(r.diff)}</span>
              </button>
            </li>
          );
        })}
      </ul>
      {rows.length > LIMIT && <button className="link mt-2 text-slate-600" onClick={() => setAll(!all)}>{all ? 'Ver menos' : `Ver las ${rows.length}`}</button>}
    </Card>
  );
}
