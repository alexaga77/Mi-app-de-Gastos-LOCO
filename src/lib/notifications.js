import { isNative } from './native.js';

// Notificaciones locales programadas (sin servidor): el Wrapped el 20 de diciembre y el cumpleaños el 5, a las 10:00 de Madrid
export const SURPRISES = [
  { id: 202701, at: '2026-12-20T09:00:00Z', title: 'Tu 2026 en gastos ya está aquí', body: 'Abre la app: tenemos que hablar de tu año… 👀' },
  { id: 202705, at: '2027-01-05T09:00:00Z', title: '🎂 ¡Feliz cumpleaños, Alex!', body: 'Hoy no se apunta nada. Abre la app, que hay sorpresa 🎉' },
];

/** Se llama al arrancar: programa las que falten y reprograma las que cambien con una actualización */
export async function scheduleSurprises(now = Date.now()) {
  if (!isNative) return;
  const future = SURPRISES.filter(n => Date.parse(n.at) > now);
  if (!future.length) return;
  const { LocalNotifications } = await import('@capacitor/local-notifications');
  let perm = await LocalNotifications.checkPermissions();
  if (perm.display === 'prompt' || perm.display === 'prompt-with-rationale') perm = await LocalNotifications.requestPermissions();
  if (perm.display !== 'granted') return;
  // Reconciliar: si una actualización cambia fecha o texto, se reprograma; las que ya no existen se cancelan
  const pending = (await LocalNotifications.getPending()).notifications.filter(n => n.id >= 200000 && n.id < 300000);
  const same = (p, n) => p.title === n.title && p.body === n.body && Date.parse(p.schedule?.at) === Date.parse(n.at);
  const stale = pending.filter(p => !future.some(n => n.id === p.id && same(p, n)));
  if (stale.length) await LocalNotifications.cancel({ notifications: stale.map(p => ({ id: p.id })) });
  const keep = new Set(pending.filter(p => !stale.includes(p)).map(p => p.id));
  const todo = future.filter(n => !keep.has(n.id));
  if (!todo.length) return;
  await LocalNotifications.schedule({
    notifications: todo.map(n => ({
      id: n.id, title: n.title, body: n.body,
      schedule: { at: new Date(n.at), allowWhileIdle: true },
      smallIcon: 'ic_stat_gastos', iconColor: '#d9163d',
    })),
  });
}
