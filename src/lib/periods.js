/** Media de los periodos comparables (los marcados con `partial` no cuentan). null si no hay ninguno */
export function averageOf(others) {
  const full = others.filter(p => !p.partial);
  return full.length ? { cents: Math.round(full.reduce((s, p) => s + p.total, 0) / full.length), n: full.length } : null;
}
