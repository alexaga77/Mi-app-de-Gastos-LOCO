import { useEffect, useMemo, useRef, useState } from 'react';
import { useApp } from '../../context/AppContext.jsx';
import { getMeta, setMeta } from '../../db/db.js';
import { save } from '../../db/mutations.js';
import { parseBank, readSheetRows } from '../../lib/excel.js';
import { reconcile } from '../../lib/reconcile.js';
import { eur } from '../../lib/money.js';
import Icon from '../../components/ui/Icon.jsx';
import Segmented from '../../components/ui/Segmented.jsx';
import ExpenseRow from '../../components/ExpenseRow.jsx';
import Glyph from '../../components/ui/Glyph.jsx';

const fmt = iso => iso.split('-').reverse().join('/');
// "COMPRA MERCADONA SL" → "Compra Mercadona Sl" (más legible como nota)
const pretty = s => (s === s.toUpperCase() ? s.toLowerCase().replace(/(^|\s)\S/g, c => c.toUpperCase()) : s);

export default function ReconcileView() {
  const { pid, expenses, openAdd, notify } = useApp();
  const [bank, setBank] = useState(undefined);
  const [ignored, setIgnored] = useState(new Set());
  const [tolerance, setTolerance] = useState(3);
  const [tab, setTab] = useState('missing');
  const [error, setError] = useState('');
  const file = useRef(null);

  useEffect(() => {
    (async () => {
      setBank(await getMeta(`bank:${pid}`, null));
      setIgnored(new Set(await getMeta(`bankIgnored:${pid}`, [])));
    })();
  }, [pid]);

  const result = useMemo(() => (bank?.rows?.length ? reconcile(bank.rows, expenses, { tolerance, ignored }) : null), [bank, expenses, tolerance, ignored]);

  const onFile = async e => {
    const f = e.target.files?.[0];
    e.target.value = '';
    if (!f) return;
    setError('');
    try {
      const parsed = parseBank(await readSheetRows(f));
      if (!parsed.rows.length) throw new Error('El archivo no tiene cargos que comparar.');
      const data = { ...parsed, fileName: f.name, importedAt: new Date().toISOString() };
      await setMeta(`bank:${pid}`, data);
      setBank(data);
      setTab('missing');
    } catch (err) {
      setError(err.message || 'No he podido leer el archivo.');
    }
  };

  const toggleIgnore = async key => {
    const next = new Set(ignored);
    next.has(key) ? next.delete(key) : next.add(key);
    setIgnored(next);
    await setMeta(`bankIgnored:${pid}`, [...next]);
  };

  const clear = async () => { await setMeta(`bank:${pid}`, null); setBank(null); };
  const markCash = async e => { await save('expenses', { ...e, tags: [...new Set([...(e.tags || []), 'efectivo'])] }); notify('Marcado como efectivo'); };
  const fixAmount = async (e, cents) => { await save('expenses', { ...e, amount_cents: cents }); notify(`Importe corregido a ${eur(cents)}`); };

  if (bank === undefined) return null;

  return (
    <div className="space-y-4">
      <input ref={file} type="file" accept=".xlsx,.xls,.csv" className="hidden" onChange={onFile} />
      {!result ? (
        <section className="card p-5 sm:p-6">
          <h2 className="title text-xl">Cuadra tus gastos con el banco</h2>
          <p className="mt-1 text-sm text-slate-600">La app compara lo que has apuntado con los cargos del extracto y te dice qué <b>falta</b> por apuntar y qué <b>sobra</b> (normalmente, pagos en efectivo). No se conecta al banco: tú subes el archivo y se queda en este dispositivo.</p>
          <ol className="mt-4 space-y-2 text-sm">
            <Step n="1">En la app de <b>ABANCA</b>, abre los movimientos de tu cuenta o tarjeta.</Step>
            <Step n="2">Pulsa <b>Compartir → Exportar movimientos</b> y elige <b>Excel</b>. En la web de ABANCA también puedes descargarlos en Excel.</Step>
            <Step n="3">Sube aquí ese archivo.</Step>
          </ol>
          <button className="btn-primary mt-5 w-full sm:w-auto" onClick={() => file.current.click()}><Icon name="upload" /> Elegir Excel del banco</button>
          {error && <p role="alert" className="mt-3 rounded-xl bg-rose-50 px-3 py-2 text-sm text-rose-700">{error}</p>}
        </section>
      ) : (
        <>
          <section className="card p-4">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div className="min-w-0">
                <h2 className="title">Del {fmt(result.from)} al {fmt(result.to)}</h2>
                <p className="truncate text-xs text-slate-500">{bank.fileName} · {bank.rows.length} cargos{bank.income ? ` · ${bank.income} ${bank.income === 1 ? 'ingreso descartado' : 'ingresos descartados'}` : ''}</p>
              </div>
              <div className="flex gap-1">
                <button className="btn-ghost min-h-9 px-3" onClick={() => file.current.click()}><Icon name="upload" className="size-4" /> Otro</button>
                <button className="icon-btn size-9" onClick={clear} aria-label="Quitar extracto"><Icon name="close" className="size-4" /></button>
              </div>
            </div>
            {bank.allPositive && <p className="mt-2 rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-800">No he podido distinguir cargos de ingresos (todos los importes son positivos): se comparan todos.</p>}
            <dl className="mt-3 grid grid-cols-3 gap-2 text-center">
              <Num label="Banco" value={eur(result.bankTotal, 0)} />
              <Num label="Apuntado" value={eur(result.appTotal, 0)} />
              <Num label="Diferencia" value={eur(result.bankTotal - result.appTotal, 0)} strong />
            </dl>
            <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-600">
              <span className="inline-flex items-center gap-1"><Icon name="check" className="size-4 text-emerald-600" /> {result.matched.length} cuadrados</span>
              {result.cash.length > 0 && <span><Glyph icon="💵" /> {result.cash.length} en efectivo</span>}
              {result.ignored.length > 0 && <span>{result.ignored.length} ignorados</span>}
              <label className="ml-auto inline-flex items-center gap-1">Margen
                <select value={tolerance} onChange={e => setTolerance(Number(e.target.value))} className="rounded-lg border border-slate-200 px-1 py-0.5">
                  {[0, 1, 2, 3, 5, 7].map(n => <option key={n} value={n}>±{n} días</option>)}
                </select>
              </label>
            </div>
          </section>

          <Segmented value={tab} onChange={setTab} label="Resultado" options={[
            { value: 'missing', label: `Faltan (${result.missing.length})` },
            { value: 'extra', label: `Sobran (${result.extra.length})` },
            { value: 'matched', label: `Bien (${result.matched.length})` },
          ]} />

          {tab === 'missing' && (
            <List empty="Todo lo del banco está apuntado." hint="Cargos del banco que no encuentro en la app (mismo importe, fecha cercana).">
              {result.missing.map(b => (
                <li key={b.key} className="px-4 py-3">
                  <div className="flex items-start gap-3">
                    <div className="min-w-0 flex-1">
                      <div className="truncate text-sm font-semibold">{pretty(b.concept) || 'Sin concepto'}</div>
                      <div className="text-xs text-slate-500">{fmt(b.date)}</div>
                    </div>
                    <div className="shrink-0 text-sm font-bold tabular-nums">{eur(b.cents)}</div>
                  </div>
                  {b.near && (
                    <div className="mt-2 flex flex-wrap items-center gap-2 rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-900">
                      <span>¿Es «{b.near.note || 'gasto'}» del {fmt(b.near.date)} por {eur(b.near.amount_cents)}?</span>
                      <button className="font-bold underline" onClick={() => fixAmount(b.near, b.cents)}>Corregir a {eur(b.cents)}</button>
                    </div>
                  )}
                  <div className="mt-2 flex gap-2">
                    <button className="btn-ink min-h-9 px-3" onClick={() => openAdd({ date: b.date, amount_cents: b.cents, note: pretty(b.concept) })}><Icon name="plus" className="size-4" /> Apuntar</button>
                    <button className="btn-ghost min-h-9 px-3" onClick={() => toggleIgnore(b.key)}>Ignorar</button>
                  </div>
                </li>
              ))}
            </List>
          )}

          {tab === 'extra' && (
            <List empty="Nada sobra: todo lo apuntado está en el banco o es efectivo." hint="Apuntados en la app que no salen en el banco. Si los pagaste en efectivo, márcalos y dejarán de salir aquí.">
              {result.extra.map(e => (
                <ExpenseRow key={e.id} e={e} showDate action={
                  <button className="cut border [--cut:9px] border-slate-200 px-2.5 py-1.5 text-xs font-semibold hover:bg-slate-100" onClick={() => markCash(e)}><Glyph icon="💵" /> Efectivo</button>
                } />
              ))}
            </List>
          )}

          {tab === 'matched' && (
            <List empty="Aún no hay coincidencias." hint="Cargos del banco emparejados con un gasto apuntado.">
              {result.matched.map(b => (
                <li key={b.key} className="flex items-center gap-3 px-4 py-2.5 text-sm">
                  <Icon name="check" className="size-4 shrink-0 text-emerald-600" />
                  <div className="min-w-0 flex-1">
                    <div className="truncate font-semibold">{b.expense.note || pretty(b.concept)}</div>
                    <div className="truncate text-xs text-slate-500">{fmt(b.date)} · banco: {pretty(b.concept)}</div>
                  </div>
                  <span className="font-bold tabular-nums">{eur(b.cents)}</span>
                </li>
              ))}
            </List>
          )}

          {result.ignored.length > 0 && (
            <details className="card px-4 py-3 text-sm">
              <summary className="cursor-pointer font-semibold text-slate-600">Ignorados ({result.ignored.length})</summary>
              <ul className="mt-2 divide-y divide-slate-100">
                {result.ignored.map(b => (
                  <li key={b.key} className="flex items-center gap-2 py-2">
                    <span className="min-w-0 flex-1 truncate">{fmt(b.date)} · {pretty(b.concept)}</span>
                    <span className="tabular-nums">{eur(b.cents)}</span>
                    <button className="text-xs font-semibold text-brand-ink" onClick={() => toggleIgnore(b.key)}>Restaurar</button>
                  </li>
                ))}
              </ul>
            </details>
          )}
        </>
      )}
    </div>
  );
}

const Step = ({ n, children }) => (
  <li className="flex gap-3"><span className="flex size-6 shrink-0 items-center justify-center cut [--cut:7px] bg-brand text-xs font-bold text-white">{n}</span><span className="pt-0.5 text-slate-700">{children}</span></li>
);

const Num = ({ label, value, strong }) => (
  <div className={`rounded-xl px-2 py-2 ${strong ? 'bg-chrome text-white' : 'bg-slate-50'}`}>
    <dt className={`text-[11px] font-semibold ${strong ? 'text-white/70' : 'text-slate-500'}`}>{label}</dt>
    <dd className="text-base font-extrabold tabular-nums">{value}</dd>
  </div>
);

function List({ children, empty, hint }) {
  const items = [children].flat().filter(Boolean);
  return (
    <section className="card overflow-hidden">
      <p className="border-b border-slate-100 px-4 py-2.5 text-xs text-slate-500">{hint}</p>
      {items.length ? <ul className="divide-y divide-slate-100">{children}</ul> : <p className="px-4 py-8 text-center text-sm text-slate-500">{empty}</p>}
    </section>
  );
}
