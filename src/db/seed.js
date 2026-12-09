import { db } from './db.js';
import { save } from './mutations.js';
import { DEFAULT_TREE } from '../config/defaultCategories.js';
import { newId } from '../lib/format.js';

// Crea las categorías por defecto de un perfil
export function buildDefaultCategories(profileId) {
  const rows = [];
  DEFAULT_TREE.forEach((p, i) => {
    const id = newId();
    rows.push({ id, profile_id: profileId, parent_id: null, name: p.name, icon: p.icon, color: p.color, position: i, archived: false });
    p.subs.forEach((name, j) => rows.push({ id: newId(), profile_id: profileId, parent_id: id, name, icon: null, color: null, position: j, archived: false }));
  });
  return rows;
}

export async function createProfile(name, color = '#d9163d') {
  const profile = await save('profiles', { id: newId(), name, color });
  await save('categories', buildDefaultCategories(profile.id));
  return profile;
}

// Primer arranque: un perfil con sus categorías. Las llamadas simultáneas comparten la misma promesa
let seeding = null;
export function ensureSeed() {
  seeding ??= (async () => {
    const live = (await db.profiles.toArray()).filter(p => !p.deleted);
    if (!live.length) await createProfile('Principal');
  })().finally(() => { seeding = null; });
  return seeding;
}
