import { useEffect, useMemo, useState } from 'react';
import { useApp } from '../../context/AppContext.jsx';
import { useLedger } from '../../context/LedgerContext.jsx';
import { save, remove } from '../../db/mutations.js';
import Modal from '../../components/ui/Modal.jsx';
import Icon from '../../components/ui/Icon.jsx';
import Segmented from '../../components/ui/Segmented.jsx';
import CategoryIcon from '../../components/ui/CategoryIcon.jsx';
import Keypad, { pressKey } from './Keypad.jsx';
import { useMediaQuery } from '../../hooks/useMediaQuery.js';
import { addDays, todayLocal } from '../../lib/dates.js';
import { haptic } from '../../lib/native.js';
import { centsToInput, eur, keypadToCents } from '../../lib/money.js';
import { cleanTag, noteSuggestions, popularTags } from '../../lib/tags.js';
import Glyph from '../../components/ui/Glyph.jsx';

// Hoja para apuntar o editar un gasto o un ingreso: 1) categoría  2) importe, fecha, nota y etiquetas
export default function ExpenseSheet() {
  const { sheet, closeSheet } = useApp();
  if (!sheet) return null;
  return <SheetBody key={`${sheet.kind}-${sheet.row?.id || JSON.stringify(sheet.prefill)}`} sheet={sheet} onClose={closeSheet} />;
}

function SheetBody({ sheet, onClose }) {
  const { pid, notify, flash, openAdd } = useApp();
  const L = useLedger(sheet.kind);
  const { tree, list, shortcuts } = L;
  const editing = sheet.row || null;
  const pre = editing || sheet.prefill || {};
  const coarse = useMediaQuery('(pointer: coarse)');

  const [step, setStep] = useState(pre.category_id ? 'details' : 'cat');
  const [parentId, setParentId] = useState(null); // padre abierto para elegir subcategoría
  const [categoryId, setCategoryId] = useState(pre.category_id || null);
  const [amount, setAmount] = useState(centsToInput(pre.amount_cents));
  const [date, setDate] = useState(pre.date || todayLocal());
  const [note, setNote] = useState(pre.note || '');
  const [tags, setTags] = useState(pre.tags || []);
  const [typing, setTyping] = useState(false);
  const cents = keypadToCents(amount);

  const pickCategory = id => {
    const subs = tree.subsOf(id).filter(s => !s.archived);
    if (!tree.byId.get(id)?.parent_id && subs.length && parentId !== id) return setParentId(id);
    setCategoryId(id);
    setStep('details');
  };

  const applyShortcut = s => {
    setCategoryId(s.category_id);
    if (s.amount_cents) setAmount(centsToInput(s.amount_cents));
    if (s.note) setNote(s.note);
    if (s.tags?.length) setTags(s.tags);
    setStep('details');
  };

  // "hoy", "ayer" o la fecha, para el aviso
  const when = iso => (iso === todayLocal() ? 'hoy' : iso === addDays(todayLocal(), -1) ? 'ayer' : iso.split('-').reverse().join('/'));

  const submit = async e => {
    e?.preventDefault();
    if (!cents || !categoryId) return;
    const row = await save(L.table, { ...(editing || {}), profile_id: pid, category_id: categoryId, date, amount_cents: cents, note: note.trim(), tags });
    onClose();
    haptic('success');
    flash(row.id);
    const detail = `${eur(cents)} · ${tree.labelOf(categoryId)} · ${when(date)}`;
    if (editing) notify('Cambios guardados', { label: 'Deshacer', run: async () => { await save(L.table, editing); flash(editing.id); } }, { tone: 'success', detail });
    else notify(`${L.One} guardado`, { label: 'Deshacer', run: () => remove(L.table, row) }, { tone: 'success', detail });
  };

  const del = async () => {
    await remove(L.table, editing);
    onClose();
    haptic('delete');
    notify(`${L.One} eliminado`, { label: 'Deshacer', run: async () => { await save(L.table, { ...editing, deleted: false }); flash(editing.id); } },
      { tone: 'delete', detail: `${eur(editing.amount_cents)} · ${editing.note || tree.labelOf(editing.category_id)} · ${when(editing.date)}` });
  };

  const saveShortcut = async () => {
    const name = note.trim() || tree.nameOf(categoryId);
    await save(L.quickTable, { profile_id: pid, name, category_id: categoryId, amount_cents: cents || null, note: note.trim(), tags, position: shortcuts.length });
    notify(`${L.One} rápido «${name}» creado`, null, { tone: 'success', detail: 'Saldrá arriba la próxima vez que apuntes' });
  };

  // Enter guarda en escritorio
  useEffect(() => {
    if (step !== 'details') return;
    const onKey = e => { if (e.key === 'Enter' && !e.shiftKey && e.target.tagName !== 'TEXTAREA') submit(e); };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  });

  const title = editing ? `Editar ${L.one}` : `Nuevo ${L.one}`;

  if (step === 'cat') {
    const open = parentId && tree.byId.get(parentId);
    return (
      <Modal open title={title} onClose={onClose} autoFocus={false}>
        {!editing && !open && !sheet.prefill?.amount_cents && (
          <Segmented className="mb-4" label="Qué apuntas" value={sheet.kind} onChange={kind => openAdd({}, kind)}
            options={[{ value: 'expenses', label: 'Gasto' }, { value: 'incomes', label: 'Ingreso' }]} />
        )}
        {cents > 0 && (
          <div className={`mb-4 rounded-xl px-3 py-2 text-sm ${L.soft}`}>
            <b>{eur(cents)}</b> · {date.split('-').reverse().join('/')}{note && <> · <span className="break-all">{note}</span></>}
          </div>
        )}
        {!open && shortcuts.length > 0 && !editing && !sheet.prefill?.amount_cents && (
          <div className="mb-4">
            <div className="label">{L.Many} rápidos</div>
            <div className="no-scrollbar -mx-5 flex gap-2 overflow-x-auto px-5">
              {shortcuts.map(s => (
                <button key={s.id} onClick={() => applyShortcut(s)} className="flex min-h-10 shrink-0 items-center gap-1.5 cut border [--cut:9px] border-slate-200 bg-surface px-3 text-sm font-semibold hover:bg-slate-50">
                  <Glyph icon={tree.iconOf(s.category_id)} color={tree.colorOf(s.category_id)} />{s.name}
                  {s.amount_cents ? <span className="font-normal text-slate-500">{eur(s.amount_cents)}</span> : null}
                </button>
              ))}
            </div>
          </div>
        )}
        {open ? (
          <div>
            <button onClick={() => setParentId(null)} className="mb-3 flex min-h-10 items-center gap-2 rounded-xl pr-3 text-sm font-semibold text-slate-600 hover:text-slate-900">
              <Icon name="left" /> <CategoryIcon icon={open.icon} color={open.color} size="sm" /> {open.name}
            </button>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
              {tree.subsOf(open.id).filter(s => !s.archived).map(s => (
                <button key={s.id} onClick={() => pickCategory(s.id)} className="min-h-12 rounded-xl border border-slate-200 px-3 text-left text-sm font-semibold hover:border-slate-300 hover:bg-slate-50">
                  {s.name}
                </button>
              ))}
              <button onClick={() => pickCategory(open.id)} className="min-h-12 rounded-xl border border-dashed border-slate-300 px-3 text-left text-sm font-semibold text-slate-500 hover:bg-slate-50">
                Solo «{open.name}»
              </button>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-4 gap-x-1 gap-y-3 sm:grid-cols-5">
            {tree.active.map(c => (
              <button key={c.id} onClick={() => pickCategory(c.id)} className="flex flex-col items-center gap-1 rounded-xl p-1.5 text-center hover:bg-slate-50">
                <CategoryIcon icon={c.icon} color={c.color} size="lg" />
                <span className="line-clamp-2 text-[11px] font-semibold leading-tight text-slate-700">{c.name}</span>
              </button>
            ))}
          </div>
        )}
      </Modal>
    );
  }

  const cat = tree.byId.get(categoryId);
  const suggestions = noteSuggestions(list, categoryId).filter(n => n !== note);
  const tagOptions = [...new Set([...tags, ...popularTags(list, 6), ...L.defaultTags])];
  const today = todayLocal();

  return (
    <Modal open title={title} onClose={onClose} autoFocus={!coarse}
      footer={
        <div className="space-y-3">
          {coarse && !typing && <Keypad onKey={k => setAmount(v => pressKey(v, k))} />}
          <div className="flex gap-2">
            {editing && <button type="button" className="btn-danger" onClick={del} aria-label={`Eliminar ${L.one}`}><Icon name="trash" /></button>}
            <button type="button" className={`${L.btn} flex-1 text-base`} disabled={!cents} onClick={submit}>
              {editing ? 'Guardar cambios' : cents ? `Guardar ${eur(cents)}` : 'Escribe el importe'}
            </button>
          </div>
        </div>
      }>
      <form onSubmit={submit} className="space-y-4">
        <div className="flex items-center gap-2">
          <button type="button" onClick={() => { setParentId(cat?.parent_id || null); setStep('cat'); }}
            className="flex min-h-11 min-w-0 flex-1 items-center gap-2 rounded-xl border border-slate-200 px-2 text-left text-sm font-semibold hover:bg-slate-50">
            <CategoryIcon icon={tree.iconOf(categoryId)} color={tree.colorOf(categoryId)} size="sm" />
            <span className="min-w-0 flex-1 truncate">{tree.labelOf(categoryId)}</span>
            <span className={`pr-1 text-xs font-semibold ${L.ink}`}>Cambiar</span>
          </button>
          {!editing && (
            <button type="button" className="icon-btn border border-slate-200" onClick={saveShortcut} disabled={!categoryId} title={`Guardar como ${L.one} rápido`} aria-label={`Guardar como ${L.one} rápido`}>
              <Icon name="star" />
            </button>
          )}
        </div>

        {coarse ? (
          <div className="py-1 text-center num text-4xl " aria-live="polite">
            {amount || '0'}<span className="ml-1 text-2xl text-slate-400">€</span>
          </div>
        ) : (
          <label className="block">
            <span className="label">Importe</span>
            <div className="relative">
              <input data-autofocus className="field pr-8 text-2xl font-bold tabular-nums" inputMode="decimal" placeholder="0,00" value={amount}
                onChange={e => setAmount(e.target.value.replace(/[^\d,.]/g, '').replace('.', ','))} aria-label="Importe en euros" />
              <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-lg text-slate-400">€</span>
            </div>
          </label>
        )}

        <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Fecha">
          {[[today, 'Hoy'], [addDays(today, -1), 'Ayer']].map(([d, l]) => (
            <Chip key={l} tone={L.on} on={date === d} onClick={() => setDate(d)}>{l}</Chip>
          ))}
          <label className={`flex min-h-9 items-center gap-1.5 cut border [--cut:9px] px-3 text-sm font-semibold ${date !== today && date !== addDays(today, -1) ? `${L.on} [color-scheme:dark] dark:[color-scheme:light]` : 'border-slate-200 text-slate-600'}`}>
            <Icon name="calendar" className="size-4" />
            <input type="date" value={date} max="2100-12-31" onChange={e => e.target.value && setDate(e.target.value)} className="w-[8.5rem] bg-transparent outline-none" aria-label="Elegir fecha" />
          </label>
        </div>

        <div>
          <input className="field" placeholder={L.notePlaceholder} value={note} onChange={e => setNote(e.target.value)}
            onFocus={() => setTyping(true)} onBlur={() => setTimeout(() => setTyping(false), 150)} aria-label="Nota" />
          {suggestions.length > 0 && (
            <div className="no-scrollbar -mx-5 mt-2 flex gap-1.5 overflow-x-auto px-5">
              {suggestions.map(s => <Chip key={s} onClick={() => setNote(s)} small>{s}</Chip>)}
            </div>
          )}
        </div>

        <TagPicker tags={tags} setTags={setTags} options={tagOptions} onTyping={setTyping} tone={L.on} />
      </form>
    </Modal>
  );
}

function TagPicker({ tags, setTags, options, onTyping, tone }) {
  const [draft, setDraft] = useState('');
  const toggle = t => setTags(tags.includes(t) ? tags.filter(x => x !== t) : [...tags, t]);
  const add = () => { const t = cleanTag(draft); if (t && !tags.includes(t)) setTags([...tags, t]); setDraft(''); };
  return (
    <div>
      <div className="label flex items-center gap-1"><Icon name="tag" className="size-3.5" /> Etiquetas</div>
      <div className="flex flex-wrap gap-1.5">
        {options.map(t => <Chip key={t} small tone={tone} on={tags.includes(t)} onClick={() => toggle(t)}>#{t}</Chip>)}
        <input value={draft} onChange={e => setDraft(e.target.value)} placeholder="+ nueva" aria-label="Nueva etiqueta"
          onKeyDown={e => { if (e.key === 'Enter' || e.key === ',') { e.preventDefault(); e.stopPropagation(); add(); } }}
          onFocus={() => onTyping(true)} onBlur={() => { add(); setTimeout(() => onTyping(false), 150); }}
          className="min-h-8 w-24 cut border [--cut:9px] border-dashed border-slate-300 px-3 text-xs outline-none focus:border-brand" />
      </div>
    </div>
  );
}

function Chip({ on, onClick, children, small, tone }) {
  return (
    <button type="button" onClick={onClick} aria-pressed={on}
      className={`shrink-0 cut border [--cut:9px] font-semibold transition ${small ? 'min-h-8 px-2.5 text-xs' : 'min-h-9 px-3.5 text-sm'} ${on ? tone : 'border-slate-200 bg-surface text-slate-600 hover:bg-slate-50'}`}>
      {children}
    </button>
  );
}
