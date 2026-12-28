import DOMPurify from 'dompurify';
import type { BrandAsset } from '@/domain/schemas';
import { makeId } from '@/domain/earnings';
import {
  MAX_LOGO_DATA_URL_CHARS,
  MAX_LOGO_DIMENSION,
  MAX_LOGO_INPUT_BYTES,
  MAX_LOGO_OUTPUT_BYTES,
  MAX_SVG_CHARS,
} from './constants';

export type LogoProcessResult =
  | { ok: true; asset: BrandAsset }
  | { ok: false; error: string };

type Sniffed = 'png' | 'jpeg' | 'webp' | 'svg';

export function sniffImageType(bytes: Uint8Array, textPreview?: string): Sniffed | null {
  if (bytes.length >= 8 && bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47) return 'png';
  if (bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return 'jpeg';
  if (
    bytes.length >= 12 &&
    bytes[0] === 0x52 &&
    bytes[1] === 0x49 &&
    bytes[2] === 0x46 &&
    bytes[3] === 0x46 &&
    bytes[8] === 0x57 &&
    bytes[9] === 0x45 &&
    bytes[10] === 0x42 &&
    bytes[11] === 0x50
  ) {
    return 'webp';
  }
  const preview = (textPreview ?? new TextDecoder().decode(bytes.slice(0, 512))).trimStart();
  if (preview.startsWith('<svg') || preview.startsWith('<?xml')) {
    if (preview.toLowerCase().includes('<svg')) return 'svg';
  }
  return null;
}

export function estimateDataUrlBytes(dataUrl: string): number {
  const comma = dataUrl.indexOf(',');
  if (comma < 0) return 0;
  const b64 = dataUrl.slice(comma + 1);
  const padding = b64.endsWith('==') ? 2 : b64.endsWith('=') ? 1 : 0;
  return Math.max(0, Math.floor((b64.length * 3) / 4) - padding);
}

export function validateLogoInput(file: { name?: string; size: number; type?: string }): { ok: true } | { ok: false; error: string } {
  if (file.size <= 0) return { ok: false, error: 'The selected file is empty.' };
  if (file.size > MAX_LOGO_INPUT_BYTES) return { ok: false, error: 'Logo must be 2 MB or smaller.' };
  const name = (file.name ?? '').toLowerCase();
  const type = (file.type ?? '').toLowerCase();
  const allowedExtension = /\.(png|jpe?g|webp|svg)$/.test(name);
  const allowedType = ['image/png', 'image/jpeg', 'image/jpg', 'image/webp', 'image/svg+xml'].includes(type);
  if (name && !allowedExtension && !allowedType) return { ok: false, error: 'Use PNG, JPEG, WebP or SVG.' };
  return { ok: true };
}

function sanitizeSvg(svgText: string): string | null {
  if (svgText.length > MAX_SVG_CHARS) return null;
  if (/<\s*(script|foreignObject|iframe|object|embed|image|animate|set)\b/i.test(svgText)) return null;
  if (/(href|src)\s*=\s*["']\s*(https?:|data:|javascript:)/i.test(svgText)) return null;
  if (/@import|url\s*\(\s*["']?\s*(https?:|javascript:)/i.test(svgText)) return null;
  if (/<\?xml-stylesheet|<!DOCTYPE|<!ENTITY|@import|url\s*\(\s*["']?(?!#)|(?:href|src)\s*=/i.test(svgText)) return null;
  const clean = DOMPurify.sanitize(svgText, {
    USE_PROFILES: { svg: true },
    FORBID_TAGS: ['script', 'foreignObject', 'iframe', 'object', 'embed', 'image', 'use', 'animate', 'set'],
    FORBID_ATTR: ['onload', 'onclick', 'onerror', 'href', 'xlink:href'],
  });
  if (!clean || !/<svg[\s>]/i.test(clean)) return null;
  return clean;
}

export async function pdfLogo(src?: string): Promise<string | undefined> {
  if (!src?.startsWith('data:image/webp;')) return src;
  const result = await rasterizeToAsset(await loadImage(src), new Date().toISOString());
  if (!result.ok) throw new Error(result.error);
  return result.asset.dataUrl;
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('The logo could not be decoded.'));
    img.src = src;
  });
}

async function rasterizeToAsset(img: HTMLImageElement, createdAt: string): Promise<LogoProcessResult> {
  const maxEdge = MAX_LOGO_DIMENSION;
  const naturalW = img.naturalWidth || img.width;
  const naturalH = img.naturalHeight || img.height;
  if (!naturalW || !naturalH) return { ok: false, error: 'The logo has no readable dimensions.' };
  let scale = Math.min(1, maxEdge / Math.max(naturalW, naturalH));
  for (let attempt = 0; attempt < 8; attempt++) {
    const w = Math.max(1, Math.round(naturalW * scale));
    const h = Math.max(1, Math.round(naturalH * scale));
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d');
    if (!ctx) return { ok: false, error: 'This browser cannot process images.' };
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.clearRect(0, 0, w, h);
    ctx.drawImage(img, 0, 0, w, h);

    const dataUrl = canvas.toDataURL('image/png');
    const byteSize = estimateDataUrlBytes(dataUrl);
    if (byteSize > 0 && byteSize <= MAX_LOGO_OUTPUT_BYTES && dataUrl.length <= MAX_LOGO_DATA_URL_CHARS) {
      return {
        ok: true,
        asset: { id: makeId('logo'), mime: 'image/png', dataUrl, width: w, height: h, byteSize, createdAt },
      };
    }
    scale *= 0.75;
  }
  return { ok: false, error: 'Logo could not be compressed below 160 KB. Try a simpler or smaller image.' };
}

export async function processLogoFile(file: File, now: Date = new Date()): Promise<LogoProcessResult> {
  const sizeCheck = validateLogoInput(file);
  if (!sizeCheck.ok) return sizeCheck;
  try {
    const bytes = new Uint8Array(await file.arrayBuffer());
    const kind = sniffImageType(bytes);
    if (!kind) return { ok: false, error: 'File content is not a valid PNG, JPEG, WebP or SVG image.' };
    const createdAt = now.toISOString();
    if (kind === 'svg') {
      if (file.size > MAX_SVG_CHARS * 4) return { ok: false, error: 'SVG is too large.' };
      const text = new TextDecoder().decode(bytes);
      if (text.length > MAX_SVG_CHARS) return { ok: false, error: 'SVG must be 300,000 characters or smaller.' };
      const clean = sanitizeSvg(text);
      if (!clean) return { ok: false, error: 'SVG contains external resources or active content, or is invalid.' };
      const url = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(clean)}`;
      const img = await loadImage(url);
      return rasterizeToAsset(img, createdAt);
    }
    const mime = kind === 'png' ? 'image/png' : kind === 'jpeg' ? 'image/jpeg' : 'image/webp';
    const blob = new Blob([bytes], { type: mime });
    const url = URL.createObjectURL(blob);
    try {
      const img = await loadImage(url);
      return await rasterizeToAsset(img, createdAt);
    } finally {
      URL.revokeObjectURL(url);
    }
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : 'Logo processing failed.' };
  }
}
