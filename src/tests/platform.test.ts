import { afterEach, expect, it, vi } from 'vitest';
import { isDesktop } from '@/platform/runtime';
import { saveTextFile } from '@/platform/files';

const { save, writeFile } = vi.hoisted(() => ({ save: vi.fn(), writeFile: vi.fn() }));
vi.mock('@tauri-apps/plugin-dialog', () => ({ save }));
vi.mock('@tauri-apps/plugin-fs', () => ({ writeFile }));

afterEach(() => {
  vi.unstubAllGlobals();
  vi.clearAllMocks();
});

it('runs without a desktop bridge in Node and on the web', () => {
  expect(isDesktop()).toBe(false);
  vi.stubGlobal('window', {});
  expect(isDesktop()).toBe(false);
});

it.each(['/Users/Sam/My Files/pay.json', 'C:\\My Files\\pay.json', null])('respects native selection %s', async path => {
  vi.stubGlobal('window', { __TAURI_INTERNALS__: { invoke: vi.fn() } });
  save.mockResolvedValue(path);
  const result = await saveTextFile({
    suggestedName: 'pay/roll', text: '{}', filters: [{ name: 'JSON', extensions: ['json'] }],
  });
  expect(save).toHaveBeenCalledWith(expect.objectContaining({ defaultPath: 'pay-roll.json' }));
  if (path) {
    expect(writeFile).toHaveBeenCalledWith(path, new TextEncoder().encode('{}'));
    expect(result).toMatchObject({ status: 'saved', fileName: 'pay.json', path });
  } else {
    expect(result.status).toBe('cancelled');
    expect(writeFile).not.toHaveBeenCalled();
  }
});
