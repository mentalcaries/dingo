import { isDesktop } from './runtime';
import { MAX_BACKUP_FILE_BYTES } from '@/data/constants';

export type FileFilter = { name: string; extensions: string[] };

export type SaveResult =
  | { status: 'saved'; via: 'tauri' | 'browser'; path?: string; fileName: string }
  | { status: 'cancelled' }
  | { status: 'error'; message: string };

export type OpenTextResult =
  | { status: 'opened'; path: string; text: string }
  | { status: 'cancelled' }
  | { status: 'error'; message: string };

function errorMessage(err: unknown): string {
  return err instanceof Error ? err.message : String(err);
}

function ensureExtension(name: string, extensions: string[]): string {
  if (extensions.length === 0) return name;
  const clean = name.replace(/[\\/:*?"<>|]/g, '-').trim() || 'file';
  const lower = clean.toLowerCase();
  if (extensions.some((ext) => lower.endsWith(`.${ext.toLowerCase()}`))) return clean;
  return `${clean}.${extensions[0]}`;
}

function baseName(path: string): string {
  const parts = path.split(/[\\/]/);
  return parts[parts.length - 1] || path;
}

function browserDownload(fileName: string, blob: Blob): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = fileName;
  a.rel = 'noopener';
  a.style.display = 'none';
  document.body.appendChild(a);
  a.click();
  a.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 15_000);
}

export async function saveBinaryFile(opts: {
  suggestedName: string;
  data: Uint8Array | Blob;
  mimeType: string;
  filters: FileFilter[];
  title?: string;
}): Promise<SaveResult> {
  const { suggestedName, data, mimeType, filters, title } = opts;
  const extensions = filters[0]?.extensions ?? [];
  const safeName = ensureExtension(suggestedName, extensions);
  let bytes: Uint8Array;
  try {
    bytes = data instanceof Uint8Array ? data : new Uint8Array(await data.arrayBuffer());
  } catch (err) {
    return { status: 'error', message: errorMessage(err) };
  }

  if (isDesktop()) {
    try {
      const [{ save }, { writeFile }] = await Promise.all([
        import('@tauri-apps/plugin-dialog'),
        import('@tauri-apps/plugin-fs'),
      ]);
      const chosen = await save({
        title: title ?? 'Save file',
        defaultPath: safeName,
        filters,
      });
      if (!chosen) return { status: 'cancelled' };
      await writeFile(chosen, bytes);
      return { status: 'saved', via: 'tauri', path: chosen, fileName: baseName(chosen) };
    } catch (err) {
      return { status: 'error', message: errorMessage(err) };
    }
  }

  try {
    const blob = data instanceof Blob ? data : new Blob([bytes.slice()], { type: mimeType });
    browserDownload(safeName, blob);
    return { status: 'saved', via: 'browser', fileName: safeName };
  } catch (err) {
    return { status: 'error', message: errorMessage(err) };
  }
}

export async function saveTextFile(opts: {
  suggestedName: string;
  text: string;
  filters: FileFilter[];
  mimeType?: string;
  title?: string;
}): Promise<SaveResult> {
  return saveBinaryFile({
    suggestedName: opts.suggestedName,
    data: new TextEncoder().encode(opts.text),
    mimeType: opts.mimeType ?? 'application/json',
    filters: opts.filters,
    title: opts.title,
  });
}

export async function openTextFileDesktop(opts: {
  filters: FileFilter[];
  title?: string;
}): Promise<OpenTextResult> {
  if (!isDesktop()) {
    return { status: 'error', message: 'Native file picker is only available in the desktop app.' };
  }
  try {
    const [{ open }, { readTextFile }] = await Promise.all([
      import('@tauri-apps/plugin-dialog'),
      import('@tauri-apps/plugin-fs'),
    ]);
    const selected = await open({
      title: opts.title ?? 'Open file',
      multiple: false,
      directory: false,
      filters: opts.filters,
    });
    const path = Array.isArray(selected) ? selected[0] : selected;
    if (!path) return { status: 'cancelled' };
    const text = await readTextFile(path);
    return { status: 'opened', path, text };
  } catch (err) {
    return { status: 'error', message: errorMessage(err) };
  }
}

export function pickTextFileInBrowser(accept = '.json,application/json'): Promise<{ name: string; text: string } | null> {
  return new Promise((resolve, reject) => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = accept;
    input.oncancel = () => {
      input.remove();
      resolve(null);
    };
    input.style.display = 'none';
    input.onchange = async () => {
      const file = input.files?.[0];
      input.remove();
      if (!file) {
        resolve(null);
        return;
      }
      try {
        if (file.size > MAX_BACKUP_FILE_BYTES) throw new Error('Backup exceeds 50 MiB.');
        resolve({ name: file.name, text: await file.text() });
      } catch (err) {
        reject(err);
      }
    };
    document.body.appendChild(input);
    input.click();
  });
}

export async function openTextFile(opts: {
  filters: FileFilter[];
  title?: string;
  accept?: string;
}): Promise<OpenTextResult> {
  if (isDesktop()) return openTextFileDesktop({ filters: opts.filters, title: opts.title });
  try {
    const picked = await pickTextFileInBrowser(opts.accept);
    if (!picked) return { status: 'cancelled' };
    return { status: 'opened', path: picked.name, text: picked.text };
  } catch (err) {
    return { status: 'error', message: errorMessage(err) };
  }
}
