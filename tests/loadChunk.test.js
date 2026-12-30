import { afterEach, describe, expect, it, vi } from 'vitest';
import { loadChunk } from '../src/lib/loadChunk.js';

const URL_JS = 'https://x.test/app/assets/Birthday-abc.js';
const fail = () => Promise.reject(new TypeError(`Failed to fetch dynamically imported module: ${URL_JS}`));

describe('loadChunk', () => {
  afterEach(() => vi.unstubAllGlobals());
  const stub = fetch => { vi.stubGlobal('document', { querySelectorAll: () => [] }); vi.stubGlobal('fetch', fetch); };

  it('si falla, refresca la caché y lo pide con otra dirección', async () => {
    const fetch = vi.fn(() => Promise.resolve());
    stub(fetch);
    const retry = vi.fn(() => Promise.resolve('ok'));
    expect(await loadChunk(fail, retry)).toBe('ok');
    expect(fetch).toHaveBeenCalledWith(URL_JS, { cache: 'reload' });
    expect(retry.mock.calls[0][0]).toMatch(`${URL_JS}?r=`);
  });

  it('sin conexión, el error llega a quien la pidió', async () => {
    stub(() => Promise.reject(new Error('offline')));
    await expect(loadChunk(fail, vi.fn())).rejects.toThrow('offline');
  });
});
