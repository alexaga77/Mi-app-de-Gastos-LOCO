// Cumpleaños de Alex: 5 de enero. Pantalla grande desde las 10:00 (hora de Madrid), guiño todo el día.
// Vista previa para Tebii con ?preview=birthday
export const BIRTHDAY = '2027-01-05';
export const PARTY_HOUR = 10;
export const NAME = 'Alex';
// Mensaje personal de Tebii (se puede cambiar)
export const MESSAGE = 'Que este año gastes y disfrutes más. Te quiero.';
const SEEN_KEY = `mg_birthday_${BIRTHDAY}_seen`;

/** Fecha y hora en Madrid, sea cual sea la zona del dispositivo */
export function madridNow(d = new Date()) {
  const parts = Object.fromEntries(new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Madrid', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', hourCycle: 'h23' })
    .formatToParts(d).map(p => [p.type, p.value]));
  return { date: `${parts.year}-${parts.month}-${parts.day}`, hour: Number(parts.hour) };
}

export const isPreview = () => new URLSearchParams(window.location.search).get('preview') === 'birthday';
export const isBirthday = (now = madridNow()) => isPreview() || now.date === BIRTHDAY;
export const isPartyTime = (now = madridNow()) => now.date === BIRTHDAY && now.hour >= PARTY_HOUR;
export const shouldAutoOpen = (now = madridNow()) => isPreview() || (isPartyTime(now) && !localStorage.getItem(SEEN_KEY));
export const markSeen = () => { if (!isPreview()) localStorage.setItem(SEEN_KEY, '1'); };
