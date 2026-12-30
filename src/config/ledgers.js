import { ICONS } from './defaultCategories.js';
import { INCOME_ICONS } from './incomeCategories.js';
import { mapLegacy } from './legacyMap.js';

// Los dos libros de la app. Gastos e ingresos viven en tablas separadas para que nunca se mezclen
// en los totales, el Cuadre o el widget; las pantallas comparten código y leen de aquí lo que cambia.
export const LEDGERS = {
  expenses: {
    kind: 'expenses',
    table: 'expenses', catTable: 'categories', quickTable: 'shortcuts', hasBudgets: true,
    one: 'gasto', many: 'gastos', One: 'Gasto', Many: 'Gastos',
    upIsGood: false,
    icons: ICONS, newIcon: '📦',
    mapLegacy,
    notePlaceholder: 'Nota (opcional): tienda, motivo…', quickPlaceholder: 'Ej.: Gasolina', catPlaceholder: 'Ej.: Mascotas',
    defaultTags: ['efectivo'],
    words: { max: 'Mes más caro', min: 'Mes más tranquilo', top: 'Donde más se fue', biggest: 'Gasto más grande', cumulative: 'Gasto acumulado', days: 'Días con gasto', rankHigh: 'entre los meses más caros', rankLow: 'entre los meses más baratos', quiet: 'sin gastar' },
    chart: 'var(--chart-a)', years: ['var(--chart-b)', 'var(--chart-c)', 'var(--chart-d)', 'var(--chart-e)'],
    btn: 'btn-primary', on: 'border-slate-900 bg-slate-900 text-surface', soft: 'bg-brand-soft text-brand-ink', ink: 'text-brand-ink',
  },
  incomes: {
    kind: 'incomes',
    table: 'incomes', catTable: 'income_categories', quickTable: 'income_shortcuts', hasBudgets: false,
    one: 'ingreso', many: 'ingresos', One: 'Ingreso', Many: 'Ingresos',
    upIsGood: true,
    icons: INCOME_ICONS, newIcon: '💶',
    mapLegacy: cat => [cat || 'Otros', null],
    notePlaceholder: 'Nota (opcional): quién paga, motivo…', quickPlaceholder: 'Ej.: Nómina', catPlaceholder: 'Ej.: Alquiler de piso',
    defaultTags: ['efectivo', 'extra'],
    words: { max: 'Mes con más ingresos', min: 'Mes con menos ingresos', top: 'De dónde vino más', biggest: 'Ingreso más grande', cumulative: 'Ingreso acumulado', days: 'Días con ingreso', rankHigh: 'entre los meses con más ingresos', rankLow: 'entre los meses con menos ingresos', quiet: 'sin ingresos' },
    chart: 'var(--chart-income)', years: ['var(--chart-b)', 'var(--chart-c)', 'var(--chart-d2)', 'var(--chart-e)'],
    btn: 'btn-income', on: 'border-slate-900 bg-slate-900 text-surface', soft: 'bg-income-soft text-income-ink', ink: 'text-income-ink',
  },
};
