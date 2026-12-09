// Equivalencias de las categorías planas de "Gestor de gastos" con el nuevo árbol [categoría, subcategoría].
// Lo que no aparezca aquí se importa como categoría nueva con su nombre original.
const MAP = {
  'Alquiler': ['Vivienda', 'Alquiler'],
  'Casa': ['Vivienda', 'Hogar y menaje'],
  'Cafetería': ['Comer fuera', 'Cafetería'],
  'Restaurante': ['Comer fuera', 'Restaurante'],
  'Mcdonals': ['Comer fuera', 'Comida rápida'],
  'Gasolina': ['Coche', 'Gasolina'],
  'Gastos BMW': ['Coche', 'Mantenimiento y seguro'],
  'ITV': ['Coche', 'ITV'],
  'Peajes': ['Coche', 'Peajes'],
  'Parking': ['Coche', 'Parking'],
  'Renfe': ['Transporte', 'Renfe'],
  'Mcfit': ['Salud y deporte', 'Gimnasio'],
  'Salud': ['Salud y deporte', 'Salud'],
  'Peluquería': ['Salud y deporte', 'Peluquería'],
  'Rutina': ['Salud y deporte', 'Deporte'],
  'Colegio farmacéutico': ['Trabajo y formación', 'Colegio farmacéutico'],
  'Educación': ['Trabajo y formación', 'Formación'],
  'Movil': ['Móvil y suscripciones', 'Móvil'],
  'Ropa': ['Compras', 'Ropa'],
  'Zapatillas y complementos': ['Compras', 'Calzado y complementos'],
  'Xiaomi 12T': ['Compras', 'Tecnología'],
  'Amazon': ['Compras', 'Amazon'],
  'AliExpress': ['Compras', 'AliExpress'],
  'Regalos': ['Regalos', null],
  'Ocio': ['Ocio', 'Planes'],
  'Fiesta': ['Ocio', 'Fiesta'],
  'Gaming': ['Ocio', 'Gaming'],
  'Napoles': ['Viajes', 'Nápoles'],
  'Madeira': ['Viajes', 'Madeira'],
  'Budapest': ['Viajes', 'Budapest'],
  'Fuerteventura': ['Viajes', 'Fuerteventura'],
  'Malaga': ['Viajes', 'Málaga'],
  'Gran canaria': ['Viajes', 'Gran Canaria'],
  'Lanzarote': ['Viajes', 'Lanzarote'],
  'Mallorca': ['Viajes', 'Mallorca'],
  'Portugal vacaciones': ['Viajes', 'Portugal'],
  'Viaje Viena- Praga': ['Viajes', 'Viena-Praga'],
  'Otros': ['Otros', null],
};

const has = (note, ...words) => words.some(w => note.includes(w));

/** Devuelve [categoría, subcategoría | null] para una categoría antigua y su comentario. */
export function mapLegacy(oldCat, note = '') {
  const n = note.toLowerCase();
  if (oldCat === 'Alimentación') return ['Alimentación', has(n, 'café', 'cafés', 'cafe') ? 'Cafés trabajo' : 'Supermercado'];
  if (oldCat === 'Gastos hogar') {
    if (has(n, 'luz')) return ['Vivienda', 'Luz'];
    if (has(n, 'agua')) return ['Vivienda', 'Agua'];
    return ['Vivienda', 'Hogar y menaje'];
  }
  if (oldCat === 'Transporte') return has(n, 'peaje') ? ['Coche', 'Peajes'] : ['Transporte', 'Bus y metro'];
  return MAP[oldCat] || [oldCat || 'Otros', null];
}
