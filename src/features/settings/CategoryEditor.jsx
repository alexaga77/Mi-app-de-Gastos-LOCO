import { useState } from 'react';
import { useApp } from '../../context/AppContext.jsx';
import { useLedger } from '../../context/LedgerContext.jsx';
import { deleteCategory, mergeInto, moveTo, updateCategory, addCategory } from '../../db/categoryOps.js';
import { PALETTE } from '../../config/defaultCategories.js';
import { db } from '../../db/db.js';
import Glyph from '../../components/ui/Glyph.jsx';
import Modal from '../../components/ui/Modal.jsx';
import Confirm from '../../components/ui/Confirm.jsx';
import Icon from '../../components/ui/Icon.jsx';

// Crear o editar una categoría: nombre, icono y color, mover, archivar, fusionar o borrar
export default function CategoryEditor({ target, counts, onClose }) {
  const { pid, notify } = useApp();
  const L = useLedger();
  const { tree, one, many } = L;
  const cat = target.id ? tree.byId.get(target.id) : null;
  const isNew = !cat;
  const [name, setName] = useState(cat?.name || '');
  const [icon, setIcon] = useState(cat?.icon || L.newIcon);
  const [color, setColor] = useState(cat?.color || PALETTE[tree.roots.length % PALETTE.length]);
  const [parentId, setParentId] = useState(cat ? cat.parent_id || '' : target.parentId || '');
  const [mergeId, setMergeId] = useState('');
  const [confirm, setConfirm] = useState(null);
  const [error, setError] = useState('');

  const subs = cat ? tree.subsOf(cat.id) : [];
  const count = cat ? (counts.get(cat.id) || 0) : 0;
  const isRoot = !parentId;
  const mergeTargets = tree.roots.flatMap(r => [r, ...(subs.length ? [] : tree.subsOf(r.id))]).filter(c => c.id !== cat?.id && c.parent_id !== cat?.id);

  const run = async fn => {
    try { await fn(); onClose(); } catch (e) { setError(e.message); }
  };

  const submit = e => {
    e.preventDefault();
    if (!name.trim()) return;
    run(async () => {
      if (isNew) {
        await addCategory(tree, pid, { name, parentId: parentId || null, icon, color }, L);
        notify(`Categoría «${name.trim()}» creada`);
        return;
      }
      if ((cat.parent_id || '') !== parentId) await moveTo(tree, cat, parentId || null, L);
      const fresh = await db[L.catTable].get(cat.id);
      await updateCategory(fresh, { name: name.trim(), ...(isRoot ? { icon, color } : {}) }, L);
      notify('Categoría guardada');
    });
  };

  const total = count + subs.reduce((s, x) => s + (counts.get(x.id) || 0), 0);
  const mergeTarget = mergeId && tree.byId.get(mergeId);

  return (
    <Modal open title={isNew ? (target.parentId ? 'Nueva subcategoría' : 'Nueva categoría') : 'Editar categoría'} onClose={onClose}
      footer={<button className="btn-primary w-full" onClick={submit} disabled={!name.trim()}>{isNew ? 'Crear' : 'Guardar'}</button>}>
      <form onSubmit={submit} className="space-y-4">
        <label className="block"><span className="label">Nombre</span>
          <input className="field" value={name} onChange={e => setName(e.target.value)} maxLength={40} placeholder={L.catPlaceholder} />
        </label>

        <label className="block"><span className="label">Dónde va</span>
          <select className="field" value={parentId} onChange={e => setParentId(e.target.value)} disabled={subs.length > 0}>
            <option value="">Categoría principal</option>
            {tree.roots.filter(r => r.id !== cat?.id).map(r => <option key={r.id} value={r.id}>Dentro de {r.icon} {r.name}</option>)}
          </select>
          {subs.length > 0 && <span className="mt-1 block text-xs text-slate-500">Tiene subcategorías: para moverla, fusiónala o vacía sus subcategorías.</span>}
        </label>

        {isRoot && (
          <>
            <div>
              <span className="label">Icono</span>
              <div className="grid grid-cols-8 gap-1">
                {L.icons.map(i => (
                  <button type="button" key={i} onClick={() => setIcon(i)} aria-pressed={icon === i}
                    className={`flex aspect-square items-center justify-center rounded-lg text-xl ${icon === i ? 'cut bg-slate-900 text-surface [--cut:9px]' : 'hover:bg-slate-100'}`}><Glyph icon={i} color={icon === i ? undefined : color} className="size-6" /></button>
                ))}
              </div>
            </div>
            <div>
              <span className="label">Color</span>
              <div className="flex flex-wrap gap-2">
                {PALETTE.map(c => (
                  <button type="button" key={c} onClick={() => setColor(c)} aria-label={`Color ${c}`} aria-pressed={color === c}
                    className={`size-8 rounded-[3px] ${color === c ? 'ring-2 ring-slate-900 ring-offset-2 ring-offset-surface' : ''}`} style={{ backgroundColor: c }} />
                ))}
              </div>
            </div>
          </>
        )}
      </form>

      {!isNew && (
        <div className="mt-6 space-y-3 border-t border-slate-100 pt-4">
          <p className="text-xs text-slate-500">{total} {total === 1 ? one : many}{subs.length ? ` (contando sus ${subs.length} subcategorías)` : ''}</p>

          <div className="flex flex-col gap-2 sm:flex-row">
            <select className="field" value={mergeId} onChange={e => setMergeId(e.target.value)} aria-label="Fusionar con">
              <option value="">Fusionar con…</option>
              {mergeTargets.map(c => <option key={c.id} value={c.id}>{tree.labelOf(c.id)}</option>)}
            </select>
            <button className="btn-ghost shrink-0" disabled={!mergeId} onClick={() => setConfirm('merge')}><Icon name="merge" className="size-4" /> Fusionar</button>
          </div>

          <div className="flex flex-wrap gap-2">
            <button className="btn-ghost" onClick={() => run(async () => { await updateCategory(cat, { archived: !cat.archived }, L); notify(cat.archived ? 'Categoría recuperada' : 'Categoría archivada: ya no sale al apuntar'); })}>
              <Icon name="archive" className="size-4" /> {cat.archived ? 'Desarchivar' : 'Archivar'}
            </button>
            <button className="btn-danger" disabled={count > 0 || subs.length > 0} onClick={() => setConfirm('delete')} title={count || subs.length ? `Tiene ${many}: fusiónala o archívala` : ''}>
              <Icon name="trash" className="size-4" /> Borrar
            </button>
          </div>
          {(count > 0 || subs.length > 0) && <p className="text-xs text-slate-500">Archivar la oculta al apuntar pero conserva su historial. Para borrarla, fusiónala antes con otra.</p>}
          {error && <p role="alert" className="rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-700">{error}</p>}
        </div>
      )}

      <Confirm open={confirm === 'merge'} title="Fusionar categorías" confirmLabel="Fusionar" onClose={() => setConfirm(null)}
        text={mergeTarget ? `Los ${total} ${many} de «${cat?.name}»${subs.length ? ' y sus subcategorías' : ''} pasarán a «${tree.labelOf(mergeTarget.id)}», y «${cat?.name}» desaparecerá.` : ''}
        onConfirm={() => run(async () => { await mergeInto(tree, cat, mergeTarget, L); notify('Categorías fusionadas'); })} />
      <Confirm open={confirm === 'delete'} title="Borrar categoría" danger confirmLabel="Borrar" onClose={() => setConfirm(null)}
        text={`«${cat?.name}» no tiene ${many}. ¿La borro?`} onConfirm={() => run(async () => { await deleteCategory(tree, cat, count, L); notify('Categoría borrada'); })} />
    </Modal>
  );
}
