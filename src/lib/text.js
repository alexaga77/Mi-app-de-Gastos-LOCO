// Comparación sin tildes ni mayúsculas: "Nápoles" = "napoles"
export const norm = s => String(s ?? '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').trim();
