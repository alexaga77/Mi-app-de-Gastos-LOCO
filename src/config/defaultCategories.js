// Árbol de categorías inicial, pensado a partir de su historial 2023-2026. Se edita en Ajustes → Categorías.
export const DEFAULT_TREE = [
  { name: 'Vivienda', icon: '🏠', color: '#4f46e5', subs: ['Alquiler', 'Luz', 'Agua', 'Hogar y menaje'] },
  { name: 'Alimentación', icon: '🛒', color: '#10b981', subs: ['Supermercado', 'Cafés trabajo'] },
  { name: 'Comer fuera', icon: '🍽️', color: '#f97316', subs: ['Restaurante', 'Cafetería', 'Comida rápida'] },
  { name: 'Coche', icon: '🚗', color: '#dc2626', subs: ['Gasolina', 'Mantenimiento y seguro', 'ITV', 'Peajes', 'Parking'] },
  { name: 'Transporte', icon: '🚆', color: '#7c3aed', subs: ['Renfe', 'Bus y metro'] },
  { name: 'Salud y deporte', icon: '💪', color: '#059669', subs: ['Gimnasio', 'Salud', 'Peluquería', 'Deporte'] },
  { name: 'Trabajo y formación', icon: '🎓', color: '#0d9488', subs: ['Colegio farmacéutico', 'Formación'] },
  { name: 'Móvil y suscripciones', icon: '📱', color: '#2563eb', subs: ['Móvil', 'Suscripciones'] },
  { name: 'Compras', icon: '🛍️', color: '#db2777', subs: ['Ropa', 'Calzado y complementos', 'Tecnología', 'Amazon', 'AliExpress'] },
  { name: 'Regalos', icon: '🎁', color: '#e11d48', subs: [] },
  { name: 'Ocio', icon: '🎉', color: '#9333ea', subs: ['Planes', 'Fiesta', 'Gaming'] },
  { name: 'Viajes', icon: '✈️', color: '#0ea5e9', subs: ['Nápoles', 'Madeira', 'Budapest', 'Fuerteventura', 'Málaga', 'Gran Canaria', 'Lanzarote', 'Mallorca', 'Portugal', 'Viena-Praga'] },
  { name: 'Otros', icon: '📦', color: '#64748b', subs: [] },
];

export const PALETTE = ['#d9163d', '#4f46e5', '#2563eb', '#0ea5e9', '#0d9488', '#10b981', '#059669', '#84cc16', '#eab308', '#f97316', '#dc2626', '#e11d48', '#db2777', '#9333ea', '#7c3aed', '#64748b'];
export const ICONS = ['🏠', '🛒', '🍽️', '☕', '🚗', '⛽', '🚆', '💪', '💊', '🎓', '📱', '🛍️', '👕', '🎁', '🎉', '🎮', '✈️', '🏖️', '🐶', '👶', '💡', '🔧', '📚', '💼', '🏦', '📦'];
