import { Capacitor, registerPlugin, SystemBars } from '@capacitor/core';

// Puente con la parte nativa de Android (widget y barras del sistema). En web no hace nada.
export const isNative = Capacitor.isNativePlatform();
const Widget = registerPlugin('GastosWidget');
const quiet = p => p?.catch?.(() => {});

// Barra de estado siempre sobre negro tiza (iconos claros); la de gestos sigue al tema
export function paintSystemBars(theme) {
  if (!isNative) return;
  quiet(SystemBars.setStyle({ style: 'DARK', bar: 'StatusBar' }));
  quiet(SystemBars.setStyle({ style: theme === 'dark' ? 'DARK' : 'LIGHT', bar: 'NavigationBar' }));
}

// Datos ya formateados para el widget de la pantalla de inicio
export function updateWidget(data) {
  if (isNative) quiet(Widget.update(data));
}

// Botón "+" del widget: vale tanto si la app estaba cerrada como abierta
export function onWidgetAdd(cb) {
  if (!isNative) return () => {};
  quiet(Widget.takeLaunchAction().then(r => r?.action === 'add' && cb()));
  const handle = Widget.addListener('action', e => e?.action === 'add' && cb());
  return () => quiet(handle.then(h => h.remove()));
}

// Vibración corta al guardar o borrar (en web, la del navegador si la hay)
export function haptic(kind = 'success') {
  if (isNative) {
    import('@capacitor/haptics').then(({ Haptics, ImpactStyle, NotificationType }) =>
      quiet(kind === 'success' ? Haptics.notification({ type: NotificationType.Success }) : Haptics.impact({ style: ImpactStyle.Medium })));
  } else navigator.vibrate?.(kind === 'success' ? 15 : [10, 40, 10]);
}
