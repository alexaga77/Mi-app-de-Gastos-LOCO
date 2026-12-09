import { buildTree } from '../src/lib/tree.js';

// Árbol pequeño de prueba: Comida (Súper, Restaurante) y Coche (Gasolina)
export function sampleTree() {
  const rows = [
    { id: 'food', parent_id: null, name: 'Comida', icon: '🛒', color: '#10b981', position: 0 },
    { id: 'super', parent_id: 'food', name: 'Súper', position: 0 },
    { id: 'rest', parent_id: 'food', name: 'Restaurante', position: 1 },
    { id: 'car', parent_id: null, name: 'Coche', icon: '🚗', color: '#dc2626', position: 1 },
    { id: 'gas', parent_id: 'car', name: 'Gasolina', position: 0 },
  ];
  return buildTree(rows);
}

let n = 0;
export const exp = (date, euros, category_id = 'super', extra = {}) => ({ id: `e${++n}`, date, amount_cents: Math.round(euros * 100), category_id, note: '', tags: [], ...extra });
