import { describe, expect, it } from 'vitest';
import { apkOutdated, bundleDecision } from '../src/lib/updates.js';

const m = { bundle: { id: '1.0.0-20261210', url: 'https://x/b.zip', minNativeBuild: 2 }, apk: { versionCode: 2 } };

describe('actualizaciones', () => {
  it('baja el paquete nuevo si el APK lo soporta', () => {
    expect(bundleDecision(m, 'builtin', 2)).toBe('download');
    expect(bundleDecision(m, 'builtin', 3)).toBe('download');
  });
  it('no repite si ya lo tiene', () => expect(bundleDecision(m, '1.0.0-20261210', 2)).toBe('none'));
  it('no vuelve a bajar una versión que tuvo que deshacer', () => expect(bundleDecision(m, 'builtin', 2, '1.0.0-20261210')).toBe('none'));
  it('si el APK es viejo, pide instalar el nuevo en vez de romper la app', () => {
    expect(bundleDecision(m, 'builtin', 1)).toBe('needs-apk');
    expect(apkOutdated(m, 1)).toBe(true);
    expect(apkOutdated(m, 2)).toBe(false);
  });
  it('sin manifiesto no hace nada', () => expect(bundleDecision(null, 'x', 1)).toBe('none'));
});
