import { useState } from 'react';
import { useApp } from '../../context/AppContext.jsx';
import { db, SYNC_TABLES } from '../../db/db.js';
import { remove, save } from '../../db/mutations.js';
import { createProfile } from '../../db/seed.js';
import Modal from '../../components/ui/Modal.jsx';
import Confirm from '../../components/ui/Confirm.jsx';
import Icon from '../../components/ui/Icon.jsx';
import { Avatar } from '../../components/layout/ProfileSwitcher.jsx';
import { Panel } from './Panel.jsx';

// Perfiles dentro de la misma cuenta (p. ej. él y otra persona): cada uno con sus gastos, ingresos y categorías
export default function ProfilesPanel() {
  const { profiles, active, switchProfile, notify } = useApp();
  const [edit, setEdit] = useState(null);
  const [del, setDel] = useState(null);

  const deleteProfile = async p => {
    for (const t of SYNC_TABLES.filter(t => t !== 'profiles')) {
      const rows = (await db[t].where('profile_id').equals(p.id).toArray()).filter(r => !r.deleted);
      for (let i = 0; i < rows.length; i += 500) await remove(t, rows.slice(i, i + 500));
    }
    await remove('profiles', p);
    if (p.id === active.id) switchProfile(profiles.find(x => x.id !== p.id)?.id);
    notify(`Perfil «${p.name}» borrado`);
  };

  return (
    <Panel id="profiles" icon="user" title="Perfiles" action={<button className="btn-ghost min-h-9 px-3" onClick={() => setEdit({})}><Icon name="plus" className="size-4" /> Nuevo</button>}>
      <ul className="space-y-1">
        {profiles.map(p => (
          <li key={p.id} className={`flex items-center gap-3 rounded-xl px-2 py-1.5 ${p.id === active.id ? 'bg-brand-soft' : ''}`}>
            <Avatar profile={p} size="size-8" />
            <button className="min-w-0 flex-1 truncate text-left text-sm font-semibold" onClick={() => switchProfile(p.id)}>
              {p.name} {p.id === active.id && <span className="text-xs font-normal text-brand-ink">· en uso</span>}
            </button>
            <button className="icon-btn size-9" onClick={() => setEdit(p)} aria-label={`Editar ${p.name}`}><Icon name="edit" className="size-4" /></button>
            {profiles.length > 1 && <button className="icon-btn size-9 hover:text-rose-600" onClick={() => setDel(p)} aria-label={`Borrar ${p.name}`}><Icon name="trash" className="size-4" /></button>}
          </li>
        ))}
      </ul>
      {edit && <ProfileForm profile={edit} onClose={() => setEdit(null)} onCreated={p => { switchProfile(p.id); notify(`Perfil «${p.name}» creado con las categorías básicas`); }} />}
      <Confirm open={!!del} danger title="Borrar perfil" confirmLabel="Borrar perfil" onClose={() => setDel(null)} onConfirm={() => deleteProfile(del)}
        text={`Se borrarán «${del?.name}» y todos sus gastos, ingresos y categorías, también de la nube. No se puede deshacer.`} />
    </Panel>
  );
}

function ProfileForm({ profile, onClose, onCreated }) {
  const [name, setName] = useState(profile.name || '');
  const submit = async e => {
    e.preventDefault();
    if (!name.trim()) return;
    if (profile.id) await save('profiles', { ...profile, name: name.trim() });
    else onCreated(await createProfile(name.trim()));
    onClose();
  };
  return (
    <Modal open title={profile.id ? 'Editar perfil' : 'Nuevo perfil'} onClose={onClose}>
      <form onSubmit={submit} className="space-y-4">
        <label className="block"><span className="label">Nombre</span><input className="field" value={name} onChange={e => setName(e.target.value)} maxLength={30} placeholder="Ej.: Casa, Pareja…" /></label>
        <button className="btn-primary w-full" disabled={!name.trim()}>{profile.id ? 'Guardar' : 'Crear perfil'}</button>
      </form>
    </Modal>
  );
}
