import { useState } from 'react';
import { useApp } from '../../context/AppContext.jsx';
import { useLedger } from '../../context/LedgerContext.jsx';
import { remove, save } from '../../db/mutations.js';
import { centsToInput, eur, keypadToCents } from '../../lib/money.js';
import Modal from '../../components/ui/Modal.jsx';
import Icon from '../../components/ui/Icon.jsx';
import { Panel } from './Panel.jsx';
import Glyph from '../../components/ui/Glyph.jsx';

// Gastos (o ingresos) rápidos: lo que repite a menudo (gasolina, gym…). Salen arriba al apuntar. Nada se apunta solo
export default function ShortcutsPanel() {
  const { shortcuts, tree, quickTable, kind, one, Many } = useLedger();
  const [editing, setEditing] = useState(null); // {} = nuevo, fila = editar

  const move = async (i, dir) => {
    const list = [...shortcuts];
    [list[i], list[i + dir]] = [list[i + dir], list[i]];
    await save(quickTable, list.map((s, k) => ({ ...s, position: k })));
  };

  const add = (
    <button className="btn-ghost min-h-9 px-3 text-sm" onClick={() => setEditing({})}>
      <Icon name="plus" className="size-4" /> Nuevo
    </button>
  );

  return (
    <Panel id={quickTable} icon="star" title={`${Many} rápidos`} action={add}>
      {!shortcuts.length ? (
        <p className="text-sm text-slate-600">{kind === 'incomes' ? 'Lo que cobras a menudo (nómina, guardias…)' : 'Lo que apuntas a menudo (gasolina, gym, peluquería…)'} con su importe. Saldrán arriba al apuntar, para hacerlo con dos toques. También puedes crearlos con la <b>★</b> al apuntar un {one}.</p>
      ) : (
        <ul className="divide-y divide-slate-100">
          {shortcuts.map((s, i) => (
            <li key={s.id} className="flex items-center gap-1">
              <button className="flex min-h-12 min-w-0 flex-1 items-center gap-2 rounded-lg py-2 text-left hover:bg-slate-50" onClick={() => setEditing(s)} aria-label={`Editar ${s.name}`}>
                <Glyph icon={tree.iconOf(s.category_id)} color={tree.colorOf(s.category_id)} className="size-5" />
                <div className="min-w-0 flex-1">
                  <div className="truncate text-sm font-semibold">{s.name}</div>
                  <div className="truncate text-xs text-slate-500">{tree.labelOf(s.category_id)}{s.amount_cents ? ` · ${eur(s.amount_cents)}` : ''}</div>
                </div>
              </button>
              <button className="icon-btn size-9 disabled:opacity-25" disabled={i === 0} onClick={() => move(i, -1)} aria-label="Subir"><Icon name="up" className="size-4" /></button>
              <button className="icon-btn size-9 disabled:opacity-25" disabled={i === shortcuts.length - 1} onClick={() => move(i, 1)} aria-label="Bajar"><Icon name="down" className="size-4" /></button>
            </li>
          ))}
        </ul>
      )}
      {editing && <QuickEditor row={editing} onClose={() => setEditing(null)} />}
    </Panel>
  );
}

// Crear o editar un acceso rápido
function QuickEditor({ row, onClose }) {
  const { pid, notify } = useApp();
  const { tree, shortcuts, quickTable, quickPlaceholder, one, One, btn } = useLedger();
  const isNew = !row.id;
  const [name, setName] = useState(row.name || '');
  const [categoryId, setCategoryId] = useState(row.category_id || '');
  const [amount, setAmount] = useState(centsToInput(row.amount_cents));
  const [note, setNote] = useState(row.note || '');
  const valid = name.trim() && categoryId;

  const submit = async e => {
    e?.preventDefault();
    if (!valid) return;
    const cents = keypadToCents(amount);
    await save(quickTable, {
      ...row, profile_id: pid, name: name.trim(), category_id: categoryId,
      amount_cents: cents || null, note: note.trim(), tags: row.tags || [],
      position: isNew ? shortcuts.length : row.position,
    });
    notify(isNew ? `${One} rápido «${name.trim()}» creado` : `${One} rápido guardado`);
    onClose();
  };

  const del = async () => {
    await remove(quickTable, row);
    onClose();
    notify(`«${row.name}» borrado`, { label: 'Deshacer', run: () => save(quickTable, { ...row, deleted: false }) });
  };

  return (
    <Modal open title={isNew ? `Nuevo ${one} rápido` : `Editar ${one} rápido`} onClose={onClose}
      footer={
        <div className="flex gap-2">
          {!isNew && <button className="btn-ghost text-rose-700" onClick={del} aria-label={`Borrar ${one} rápido`}><Icon name="trash" className="size-4" /></button>}
          <button className={`${btn} flex-1`} onClick={submit} disabled={!valid}>{isNew ? 'Crear' : 'Guardar'}</button>
        </div>
      }>
      <form onSubmit={submit} className="space-y-4">
        <label className="block"><span className="label">Nombre</span>
          <input className="field" value={name} onChange={e => setName(e.target.value)} maxLength={30} placeholder={quickPlaceholder} />
        </label>
        <label className="block"><span className="label">Categoría</span>
          <select className="field" value={categoryId} onChange={e => setCategoryId(e.target.value)}>
            <option value="" disabled>Elige una categoría</option>
            {tree.active.map(r => (
              <optgroup key={r.id} label={`${r.icon} ${r.name}`}>
                <option value={r.id}>Solo «{r.name}»</option>
                {tree.subsOf(r.id).filter(s => !s.archived).map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
              </optgroup>
            ))}
          </select>
        </label>
        <label className="block"><span className="label">Importe (opcional)</span>
          <div className="relative">
            <input className="field pr-8" inputMode="decimal" value={amount} onChange={e => setAmount(e.target.value)} placeholder="Vacío = lo escribes al apuntar" />
            <span className="pointer-events-none absolute inset-y-0 right-3 flex items-center text-slate-400">€</span>
          </div>
        </label>
        <label className="block"><span className="label">Nota (opcional)</span>
          <input className="field" value={note} onChange={e => setNote(e.target.value)} maxLength={60} />
        </label>
      </form>
    </Modal>
  );
}
