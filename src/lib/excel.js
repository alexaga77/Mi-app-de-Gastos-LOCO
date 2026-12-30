// Lectura y exportación de Excel. SheetJS se carga solo cuando hace falta (pesa ~400 KB)
import { loadChunk } from './loadChunk.js';
import { toLocalISO } from './dates.js';
import { parseCents } from './money.js';
import { norm } from './text.js';

const loadXLSX = () => loadChunk(() => import('xlsx'));

/** Fecha de celda (Date, "2026-12-07", "07/12/2026", "7-12-26", nº de serie Excel) → "YYYY-MM-DD" o "" */
export function parseDate(raw) {
  // +12 h: robusto tanto si SheetJS da medianoche local como UTC
  if (raw instanceof Date && !isNaN(raw)) return toLocalISO(new Date(raw.getTime() + 12 * 3600 * 1000));
  if (typeof raw === 'number' && raw > 20000 && raw < 80000) return toLocalISO(new Date(Date.UTC(1899, 11, 30) + (raw + 0.5) * 864e5));
  const s = String(raw ?? '').trim();
  let m = s.match(/^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})/);
  if (m) return `${m[1]}-${m[2].padStart(2, '0')}-${m[3].padStart(2, '0')}`;
  m = s.match(/^(\d{1,2})[-/.](\d{1,2})[-/.](\d{2}|\d{4})\b/);
  if (m) return `${m[3].length === 2 ? '20' + m[3] : m[3]}-${m[2].padStart(2, '0')}-${m[1].padStart(2, '0')}`;
  return '';
}

/**
 * Lee una hoja como filas de celdas. Sin `sheet`: la llamada "Gastos" o la primera.
 * Con `sheet` ('gastos' | 'ingresos') no deja importar unos como si fueran los otros.
 */
export async function readSheetRows(file, sheet) {
  const XLSX = await loadXLSX();
  const wb = XLSX.read(new Uint8Array(await file.arrayBuffer()), { type: 'array', cellDates: true });
  const name = pickSheet(wb.SheetNames, sheet);
  return XLSX.utils.sheet_to_json(wb.Sheets[name], { header: 1, defval: '', raw: true });
}

export function pickSheet(names, sheet) {
  const find = s => names.find(n => norm(n) === s);
  const other = { gastos: 'ingresos', ingresos: 'gastos' }[sheet];
  const own = find(sheet || 'gastos');
  if (!own && other && find(other)) throw new Error(`Este Excel tiene ${other}, pero no una hoja de ${sheet}.`);
  return own || names[0];
}

function findHeader(rows, test, maxRows = 40) {
  for (let i = 0; i < Math.min(maxRows, rows.length); i++) {
    const cells = (rows[i] || []).map(norm);
    if (test(cells)) return i;
  }
  return -1;
}

const finder = head => (...patterns) => {
  for (const re of patterns) { const i = head.findIndex(c => re.test(c)); if (i >= 0) return i; }
  return -1;
};

/**
 * Historial de su app anterior (o el Excel que exporta esta app).
 * Columnas: Fecha · Categoría · [Subcategoría] · Cantidad/Importe · Comentario/Nota · [Etiquetas]
 */
export function parseHistory(rows) {
  const h = findHeader(rows, c => c.some(x => x.includes('fecha')) && c.some(x => /categor|cantidad|importe/.test(x)));
  if (h < 0) throw new Error('No encuentro la cabecera (Fecha, Categoría, Cantidad) en el archivo.');
  const col = finder(rows[h].map(norm));
  const iDate = col(/fecha/), iCat = col(/^categor/), iSub = col(/subcategor/);
  const iAmount = col(/^cantidad/, /^importe/, /cantidad|importe/), iNote = col(/comentario|nota|concepto/), iTags = col(/etiqueta/);
  if (iDate < 0 || iAmount < 0) throw new Error('Faltan las columnas de fecha o importe.');

  const out = [];
  for (const r of rows.slice(h + 1)) {
    if (!r?.length) continue;
    const date = parseDate(r[iDate]);
    const cents = parseCents(r[iAmount]);
    if (!date || !Number.isFinite(cents) || cents === 0) continue;
    out.push({
      date,
      cents: Math.abs(cents),
      cat: String(iCat >= 0 ? r[iCat] : '').trim(),
      sub: String(iSub >= 0 ? r[iSub] : '').trim(),
      note: String(iNote >= 0 ? r[iNote] : '').trim(),
      tags: iTags >= 0 ? String(r[iTags]).split(/[,;]/).map(t => t.trim().toLowerCase()).filter(Boolean) : [],
    });
  }
  return { rows: out, hasSub: iSub >= 0 };
}

/**
 * Movimientos exportados de ABANCA (u otro banco). El formato exacto puede variar:
 * se busca la cabecera y se reconocen columnas por nombre. Solo devuelve cargos (gastos).
 */
export function parseBank(rows) {
  const h = findHeader(rows, c => c.some(x => x.includes('fecha')) && c.some(x => /importe|cargo|cantidad|debe/.test(x)));
  if (h < 0) throw new Error('No encuentro la cabecera del extracto (Fecha, Concepto, Importe). ¿Es el Excel de movimientos?');
  const col = finder(rows[h].map(norm));
  const iDate = col(/fecha\s*(de\s*)?operac/, /f\.?\s*operac/, /^fecha$/, /fecha/);
  const iAmount = col(/^importe/, /importe/, /^cantidad/);
  const iDebit = col(/^cargo|^debe|^gasto/);
  const iCredit = col(/^abono|^haber|^ingreso/);
  const iConcept = col(/concepto/, /descripci/, /movimiento/, /detalle/, /comercio/, /referencia/);
  const useDebit = iDebit >= 0 && iDebit !== iAmount;
  if (iDate < 0 || (iAmount < 0 && !useDebit)) throw new Error('Faltan las columnas de fecha o importe en el extracto.');

  const parsed = [];
  for (const r of rows.slice(h + 1)) {
    if (!r?.length) continue;
    const date = parseDate(r[iDate]);
    if (!date) continue;
    let cents;
    if (useDebit) {
      const d = parseCents(r[iDebit]);
      if (!Number.isFinite(d) || d === 0) continue; // fila de abono
      cents = -Math.abs(d);
    } else {
      cents = parseCents(r[iAmount]);
      if (!Number.isFinite(cents) || cents === 0) continue;
    }
    parsed.push({ date, cents, concept: String(iConcept >= 0 ? r[iConcept] : '').replace(/\s+/g, ' ').trim() });
  }
  // Sin negativos en la columna de importe no se pueden separar cargos de ingresos
  const allPositive = !useDebit && parsed.length > 0 && parsed.every(p => p.cents > 0);
  const charges = parsed.filter(p => allPositive || p.cents < 0);

  const seen = new Map();
  const list = charges.map(p => {
    const cents = Math.abs(p.cents);
    const base = `${p.date}|${cents}|${norm(p.concept)}`;
    const n = (seen.get(base) || 0) + 1;
    seen.set(base, n);
    return { key: `${base}#${n}`, date: p.date, cents, concept: p.concept };
  }).sort((a, b) => a.date.localeCompare(b.date));

  return { rows: list, income: parsed.length - charges.length, allPositive };
}

/** Exporta una hoja por libro ({ sheet, list, tree }), con categoría y subcategoría separadas */
export async function exportExcel(sheets, fileName) {
  const XLSX = await loadXLSX();
  const wb = XLSX.utils.book_new();
  for (const { sheet, list, tree } of sheets) {
    const rows = [...list].sort((a, b) => b.date.localeCompare(a.date)).map(e => {
      const c = tree.byId.get(e.category_id);
      const parent = c?.parent_id ? tree.byId.get(c.parent_id) : c;
      return {
        Fecha: e.date,
        'Categoría': parent?.name || '',
        'Subcategoría': c?.parent_id ? c.name : '',
        Importe: e.amount_cents / 100,
        Nota: e.note || '',
        Etiquetas: (e.tags || []).join(', '),
      };
    });
    const ws = XLSX.utils.json_to_sheet(rows);
    ws['!cols'] = [{ wch: 11 }, { wch: 20 }, { wch: 20 }, { wch: 10 }, { wch: 40 }, { wch: 20 }];
    XLSX.utils.book_append_sheet(wb, ws, sheet);
  }
  XLSX.writeFile(wb, fileName);
}
