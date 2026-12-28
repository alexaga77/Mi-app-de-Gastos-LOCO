// Fechas siempre en hora local: toISOString usa UTC y en España da el día anterior de madrugada
export const MONTHS_SHORT = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic'];
export const MONTHS_FULL = ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'];

export function toLocalISO(dt) {
  const y = dt.getFullYear();
  const m = String(dt.getMonth() + 1).padStart(2, '0');
  const d = String(dt.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export const todayLocal = () => toLocalISO(new Date());
export const currentYear = () => new Date().getFullYear();

// Suma meses sin desbordar: 31-ene + 1 mes = 28/29-feb
export function addMonthsClamped(isoDate, months) {
  const [y, m, d] = isoDate.split('-').map(Number);
  const lastDay = new Date(y, m + months, 0).getDate();
  return toLocalISO(new Date(y, m - 1 + months, Math.min(d, lastDay)));
}

export const MONTHS_LOWER = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
export const ym = iso => iso.slice(0, 7);
export const daysInMonth = (y, m) => new Date(y, m, 0).getDate();
export const addDays = (iso, n) => { const [y, m, d] = iso.split('-').map(Number); return toLocalISO(new Date(y, m - 1, d + n)); };
export const prevMonth = ymStr => { const [y, m] = ymStr.split('-').map(Number); return m === 1 ? `${y - 1}-12` : `${y}-${String(m - 1).padStart(2, '0')}`; };
export const nextMonth = m => { const [y, mo] = m.split('-').map(Number); return mo === 12 ? `${y + 1}-01` : `${y}-${String(mo + 1).padStart(2, '0')}`; };
export const monthLabel = ymStr => `${MONTHS_FULL[Number(ymStr.slice(5, 7)) - 1]} ${ymStr.slice(0, 4)}`;
export const dayDiff = (a, b) => Math.round((Date.parse(a) - Date.parse(b)) / 864e5);
export const monthIndex = iso => parseInt(iso.slice(5, 7), 10) - 1;
