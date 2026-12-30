import { isNative } from './native.js';

// Pila de hojas abiertas: Escape y el botón atrás de Android cierran solo la de arriba
const stack = [];
export function pushLayer(close) {
  const layer = { close };
  stack.push(layer);
  document.body.style.overflow = 'hidden';
  return () => {
    stack.splice(stack.indexOf(layer), 1);
    if (!stack.length) document.body.style.overflow = '';
  };
}
export const isTopLayer = close => stack.at(-1)?.close === close;
export function closeTopLayer() {
  const top = stack.at(-1);
  top?.close();
  return !!top;
}

/** Botón atrás: cierra hojas, luego vuelve a Inicio y, desde Inicio, sale */
export function onBackButton(goBack) {
  if (!isNative) return () => {};
  const handle = import('@capacitor/app').then(({ App }) => App.addListener('backButton', () => { if (!closeTopLayer() && !goBack()) App.minimizeApp(); }));
  return () => { handle.then(h => h.remove()).catch(() => {}); };
}
