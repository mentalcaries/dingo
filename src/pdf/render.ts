import {
  PDFDocument,
  StandardFonts,
  rgb,
  type PDFFont,
  type PDFImage,
  type PDFPage,
} from 'pdf-lib';
import { pdfLogo } from '@/data/logo';
import { formatDateDMY, formatTTD, pdfFilename } from '@/domain/money';
import type { PayslipProjection } from '@/paper/projection';
import { PAPER_POINTS, planPages, type LedgerLine } from '@/paper/layout';
import { saveBinaryFile } from '@/platform/files';

type RgbColor = ReturnType<typeof rgb>;

const COLORS = {
  ink: '#18222C',
  secondary: '#414B55',
  rule: '#C9CED3',
  netBand: '#E6F8DB',
} as const;

const MARGIN_X = 40;
const MARGIN_TOP = 38;
const MARGIN_BOTTOM = 34;
const LEDGER_COLUMN_GAP = 18;
const LEDGER_AMOUNT_WIDTH = 102;

function hexColor(hex: string): RgbColor {
  const value = Number.parseInt(hex.replace('#', ''), 16);
  return rgb(((value >> 16) & 0xff) / 255, ((value >> 8) & 0xff) / 255, (value & 0xff) / 255);
}

const INK = hexColor(COLORS.ink);
const SECONDARY = hexColor(COLORS.secondary);
const RULE = hexColor(COLORS.rule);
const NET_BAND = hexColor(COLORS.netBand);

interface TextKit {
  regular: PDFFont;
  bold: PDFFont;
  bulletSupported: boolean;
}

interface PageContext {
  page: PDFPage;
  pageHeight: number;
  pageWidth: number;
  kit: TextKit;
}

interface EmbeddedLogo {
  image: PDFImage;
  width: number;
  height: number;
}

function canEncode(font: PDFFont, text: string): boolean {
  try {
    font.encodeText(text);
    return true;
  } catch {
    return false;
  }
}

function asciiFallback(text: string): string {
  let out = '';
  for (const ch of text) {
    const cp = ch.codePointAt(0) ?? 0;
    if (cp === 0x0a) out += '\n';
    else if (cp === 0x09) out += ' ';
    else if (cp >= 0x20 && cp <= 0x7e) out += ch;
  }
  return out;
}

function normalizePdfText(raw: string, bulletSupported: boolean): string {
  const text = raw
    .replace(/\r\n?/g, '\n')
    .replace(/\t/g, ' ')
    .replace(/\u00a0/g, ' ')
    .replace(/\u2212/g, '-')
    .replace(/[\u2010\u2011\u2012\u2013]/g, '-')
    .replace(/\u2014/g, '--')
    .replace(/\u00b7/g, bulletSupported ? '\u2022' : '-')
    .replace(/[\u2018\u2019\u201a\u2032]/g, "'")
    .replace(/[\u201c\u201d\u201e\u2033]/g, '"')
    .replace(/\u2026/g, '...');

  let out = '';
  for (const ch of text) {
    if (ch === '\n') {
      out += '\n';
      continue;
    }
    const cp = ch.codePointAt(0) ?? 0;
    if (cp === 0x2022) {
      out += bulletSupported ? ch : '-';
      continue;
    }
    if (cp === 0xad) {
      out += '-';
      continue;
    }
    if ((cp >= 0x20 && cp <= 0x7e) || (cp >= 0xa0 && cp <= 0xff)) {
      out += ch;
    }
  }
  return out;
}

function cleanText(kit: TextKit, raw: string): string {
  return normalizePdfText(raw ?? '', kit.bulletSupported);
}

function measureText(font: PDFFont, text: string, size: number): number {
  if (!text) return 0;
  try {
    return font.widthOfTextAtSize(text, size);
  } catch {
    try {
      return font.widthOfTextAtSize(asciiFallback(text).replace(/\n/g, ' '), size);
    } catch {
      return 0;
    }
  }
}

function fitSingleLine(text: string, font: PDFFont, size: number, maxWidth: number): string {
  if (maxWidth <= 0) return '';
  if (measureText(font, text, size) <= maxWidth) return text;
  const chars = Array.from(text);
  const ellipsis = '...';
  let low = 0;
  let high = chars.length;
  while (low < high) {
    const mid = Math.ceil((low + high) / 2);
    const candidate = `${chars.slice(0, mid).join('').trimEnd()}${ellipsis}`;
    if (measureText(font, candidate, size) <= maxWidth) low = mid;
    else high = mid - 1;
  }
  if (low <= 0) return measureText(font, ellipsis, size) <= maxWidth ? ellipsis : '';
  return `${chars.slice(0, low).join('').trimEnd()}${ellipsis}`;
}

function splitWordToFit(word: string, font: PDFFont, size: number, maxWidth: number): string[] {
  const chunks: string[] = [];
  let chunk = '';
  for (const ch of Array.from(word)) {
    if (!chunk || measureText(font, chunk + ch, size) <= maxWidth) {
      chunk += ch;
    } else {
      chunks.push(chunk);
      chunk = ch;
    }
  }
  if (chunk) chunks.push(chunk);
  return chunks.length > 0 ? chunks : [''];
}

function wrapText(
  kit: TextKit,
  raw: string,
  font: PDFFont,
  size: number,
  maxWidth: number,
  maxLines?: number,
): string[] {
  const limit = maxLines ?? Number.MAX_SAFE_INTEGER;
  const cleaned = cleanText(kit, raw ?? '');
  const lines: string[] = [];
  let truncated = false;

  const push = (text: string): boolean => {
    if (lines.length >= limit) {
      truncated = true;
      return false;
    }
    lines.push(text);
    return true;
  };

  const paragraphs = cleaned.split('\n');
  outer: for (let pi = 0; pi < paragraphs.length; pi++) {
    const paragraph = paragraphs[pi].trim();
    if (!paragraph) {
      if (paragraphs.length > 1 && !push('')) break;
      continue;
    }
    const words = paragraph.split(/\s+/);
    let line = '';
    for (const word of words) {
      if (!line) {
        if (measureText(font, word, size) <= maxWidth) {
          line = word;
          continue;
        }
        const chunks = splitWordToFit(word, font, size, maxWidth);
        for (let ci = 0; ci < chunks.length; ci++) {
          if (ci === chunks.length - 1) line = chunks[ci];
          else if (!push(chunks[ci])) break outer;
        }
      } else {
        const candidate = `${line} ${word}`;
        if (measureText(font, candidate, size) <= maxWidth) {
          line = candidate;
          continue;
        }
        if (!push(line)) break outer;
        line = '';
        if (measureText(font, word, size) <= maxWidth) {
          line = word;
          continue;
        }
        const chunks = splitWordToFit(word, font, size, maxWidth);
        for (let ci = 0; ci < chunks.length; ci++) {
          if (ci === chunks.length - 1) line = chunks[ci];
          else if (!push(chunks[ci])) break outer;
        }
      }
    }
    if (line && !push(line)) break;
  }

  if (truncated && lines.length > 0) {
    const last = lines[lines.length - 1];
    lines[lines.length - 1] = fitSingleLine(`${last}...`, font, size, maxWidth);
  }
  return lines;
}

interface DrawLineOptions {
  x: number;
  top: number;
  size: number;
  font: PDFFont;
  color: RgbColor;
  maxWidth?: number;
  align?: 'left' | 'right';
}

function drawLine(ctx: PageContext, raw: string, options: DrawLineOptions): number {
  const cleaned = cleanText(ctx.kit, raw ?? '').replace(/\n+/g, ' ');
  const text =
    options.maxWidth !== undefined
      ? fitSingleLine(cleaned, options.font, options.size, options.maxWidth)
      : cleaned;
  if (!text) return 0;
  const width = measureText(options.font, text, options.size);
  const x = options.align === 'right' ? options.x - width : options.x;
  const y = ctx.pageHeight - (options.top + options.size * 0.8);
  try {
    ctx.page.drawText(text, {
      x,
      y,
      size: options.size,
      font: options.font,
      color: options.color,
    });
  } catch {
    const fallback = asciiFallback(text).replace(/\n/g, ' ');
    if (!fallback) return 0;
    const fallbackWidth = measureText(options.font, fallback, options.size);
    const fallbackX = options.align === 'right' ? options.x - fallbackWidth : options.x;
    ctx.page.drawText(fallback, {
      x: fallbackX,
      y,
      size: options.size,
      font: options.font,
      color: options.color,
    });
  }
  return width;
}

interface DrawWrappedOptions {
  x: number;
  top: number;
  width: number;
  size: number;
  font: PDFFont;
  color: RgbColor;
  lineHeight: number;
  maxLines?: number;
  align?: 'left' | 'right';
}

function drawWrappedText(
  ctx: PageContext,
  raw: string,
  options: DrawWrappedOptions,
): { bottom: number; lines: string[] } {
  const lines = wrapText(ctx.kit, raw, options.font, options.size, options.width, options.maxLines);
  let top = options.top;
  for (const line of lines) {
    drawLine(ctx, line, {
      x: options.align === 'right' ? options.x + options.width : options.x,
      top,
      size: options.size,
      font: options.font,
      color: options.color,
      maxWidth: options.width,
      align: options.align,
    });
    top += options.lineHeight;
  }
  return { bottom: top, lines };
}

function drawRule(ctx: PageContext, x: number, top: number, width: number, thickness: number, color: RgbColor): void {
  const y = ctx.pageHeight - top;
  ctx.page.drawLine({
    start: { x, y },
    end: { x: x + width, y },
    thickness,
    color,
  });
}

function contentWidthOf(ctx: PageContext): number {
  return ctx.pageWidth - MARGIN_X * 2;
}

function decodeBase64DataUrl(dataUrl: string): Uint8Array | null {
  const trimmed = dataUrl.trim();
  if (!/^data:image\/[^;,]+(?:;[^,]*)?;base64,/i.test(trimmed)) return null;
  const comma = trimmed.indexOf(',');
  if (comma < 0) return null;
  const base64 = trimmed.slice(comma + 1).replace(/\s+/g, '');
  if (!base64) return null;
  try {
    const binary = atob(base64);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
    return bytes;
  } catch {
    return null;
  }
}

function isPng(bytes: Uint8Array): boolean {
  return (
    bytes.length >= 8 &&
    bytes[0] === 0x89 &&
    bytes[1] === 0x50 &&
    bytes[2] === 0x4e &&
    bytes[3] === 0x47
  );
}

function isJpeg(bytes: Uint8Array): boolean {
  return bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
}

async function embedLogo(pdfDoc: PDFDocument, dataUrl?: string): Promise<EmbeddedLogo | null> {
  if (!dataUrl) return null;
  const bytes = decodeBase64DataUrl(dataUrl);
  if (!bytes) return null;
  try {
    const image = isPng(bytes)
      ? await pdfDoc.embedPng(bytes)
      : isJpeg(bytes)
        ? await pdfDoc.embedJpg(bytes)
        : null;
    if (!image) return null;
    const scaled = image.scaleToFit(72, 36);
    return {
      image,
      width: Math.max(1, Math.min(72, scaled.width)),
      height: Math.max(1, Math.min(36, scaled.height)),
    };
  } catch {
    return null;
  }
}

function drawHeader(ctx: PageContext, p: PayslipProjection, logo: EmbeddedLogo | null): number {
  const contentWidth = contentWidthOf(ctx);
  const top = MARGIN_TOP;
  const rightBlockWidth = 150;
  const rightX = MARGIN_X + contentWidth;
  let companyX = MARGIN_X;
  let logoBottom = top;

  if (logo) {
    ctx.page.drawImage(logo.image, {
      x: MARGIN_X,
      y: ctx.pageHeight - (top + logo.height),
      width: logo.width,
      height: logo.height,
    });
    companyX = MARGIN_X + 72 + 10;
    logoBottom = top + logo.height;
  }

  const rightLeft = rightX - rightBlockWidth;
  const companyWidth = Math.max(60, rightLeft - 10 - companyX);
  let leftTop = top;
  const legal = drawWrappedText(ctx, p.company.legalName || '', {
    x: companyX,
    top: leftTop,
    width: companyWidth,
    size: 13,
    font: ctx.kit.bold,
    color: INK,
    lineHeight: 16,
    maxLines: 3,
  });
  leftTop = legal.bottom;

  const drawCompanyLine = (text: string, maxLines = 2): void => {
    if (!text) return;
    const wrapped = drawWrappedText(ctx, text, {
      x: companyX,
      top: leftTop,
      width: companyWidth,
      size: 8,
      font: ctx.kit.regular,
      color: SECONDARY,
      lineHeight: 10.5,
      maxLines,
    });
    leftTop = wrapped.bottom;
  };

  if (p.company.tradeName) drawCompanyLine(p.company.tradeName, 2);
  if (p.company.address) drawCompanyLine(p.company.address, 3);
  if (p.company.phone || p.company.email) {
    drawCompanyLine([p.company.phone, p.company.email].filter(Boolean).join(' \u00b7 '), 2);
  }
  const ids: string[] = [];
  if (p.company.birFileNumber) ids.push(`BIR File No. ${p.company.birFileNumber}`);
  if (p.company.payeAccountNumber) ids.push(`PAYE A/C ${p.company.payeAccountNumber}`);
  if (ids.length > 0) drawCompanyLine(ids.join(' \u00b7 '), 2);
  if (p.company.nisEmployerRegistrationNumber) {
    drawCompanyLine(`NIS Employer Reg. No. ${p.company.nisEmployerRegistrationNumber}`, 2);
  }

  let rightTop = top;
  drawLine(ctx, 'PAYSLIP', {
    x: rightX,
    top: rightTop,
    size: 18,
    font: ctx.kit.bold,
    color: INK,
    maxWidth: rightBlockWidth,
    align: 'right',
  });
  rightTop += 21;

  const drawRightMeta = (text: string): void => {
    drawLine(ctx, text, {
      x: rightX,
      top: rightTop,
      size: 8,
      font: ctx.kit.regular,
      color: SECONDARY,
      maxWidth: rightBlockWidth,
      align: 'right',
    });
    rightTop += 10.5;
  };
  drawRightMeta(p.periodLabel);
  if (p.issueRef) drawRightMeta(`Ref ${p.issueRef}`);
  if (p.preview) drawRightMeta('PREVIEW - NOT ISSUED');

  const ruleTop = Math.max(leftTop, rightTop, logoBottom, top + 44) + 14;
  drawRule(ctx, MARGIN_X, ruleTop, contentWidth, 1.25, INK);
  return ruleTop;
}

function drawMetadata(ctx: PageContext, p: PayslipProjection, top: number): number {
  const contentWidth = contentWidthOf(ctx);
  const halfWidth = contentWidth / 2;
  const leftX = MARGIN_X;
  const leftWidth = halfWidth - 8;
  const rightX = MARGIN_X + contentWidth;
  const rightWidth = halfWidth - 4;
  const startTop = top + 14;
  let leftTop = startTop;

  const name = [p.employee.fullName, p.employee.employeeNumber].filter(Boolean).join(' \u00b7 ');
  const nameBlock = drawWrappedText(ctx, name, {
    x: leftX,
    top: leftTop,
    width: leftWidth,
    size: 10,
    font: ctx.kit.bold,
    color: INK,
    lineHeight: 13.5,
    maxLines: 2,
  });
  leftTop = nameBlock.bottom;

  const drawMetaLine = (text: string): void => {
    if (!text) return;
    const block = drawWrappedText(ctx, text, {
      x: leftX,
      top: leftTop,
      width: leftWidth,
      size: 8,
      font: ctx.kit.regular,
      color: SECONDARY,
      lineHeight: 10.5,
      maxLines: 2,
    });
    leftTop = block.bottom;
  };

  const job = [p.employee.jobTitle, p.employee.department].filter(Boolean).join(' \u00b7 ');
  if (job) drawMetaLine(job);
  const ids: string[] = [];
  if (p.employee.nisNumber) ids.push(`NIS No. ${p.employee.nisNumber}`);
  if (p.employee.birNumber) ids.push(`BIR/TIN ${p.employee.birNumber}`);
  if (ids.length > 0) drawMetaLine(ids.join(' \u00b7 '));
  let bankLine = '';
  if (p.employee.bankName && p.employee.accountLast4) {
    bankLine = `${p.employee.bankName} \u00b7\u00b7\u00b7\u00b7 ${p.employee.accountLast4}`;
  } else if (p.employee.accountLast4) {
    bankLine = `Account \u00b7\u00b7\u00b7\u00b7 ${p.employee.accountLast4}`;
  } else if (p.employee.bankName) {
    bankLine = p.employee.bankName;
  }
  if (bankLine) drawMetaLine(bankLine);

  let rightTop = startTop;
  const periodLine = `Period ${formatDateDMY(p.pay.startDate)} \u2013 ${formatDateDMY(p.pay.endDate)}`;
  drawLine(ctx, periodLine, {
    x: rightX,
    top: rightTop,
    size: 8,
    font: ctx.kit.regular,
    color: SECONDARY,
    maxWidth: rightWidth,
    align: 'right',
  });
  rightTop += 11.5;
  if (p.pay.payDate) {
    drawLine(ctx, `Pay date ${formatDateDMY(p.pay.payDate)}`, {
      x: rightX,
      top: rightTop,
      size: 8,
      font: ctx.kit.regular,
      color: SECONDARY,
      maxWidth: rightWidth,
      align: 'right',
    });
    rightTop += 11.5;
  }

  const ruleTop = Math.max(leftTop, rightTop, startTop + 14) + 14;
  drawRule(ctx, MARGIN_X, ruleTop, contentWidth, 0.5, RULE);
  return ruleTop;
}

function drawLedgerColumn(
  ctx: PageContext,
  lines: LedgerLine[],
  x: number,
  width: number,
  top: number,
  heading: string,
): number {
  if (lines.length === 0) return top;
  let y = top;
  drawLine(ctx, heading, {
    x,
    top: y,
    size: 9,
    font: ctx.kit.bold,
    color: INK,
    maxWidth: width,
  });
  y += 14;

  const labelWidth = Math.max(20, width - LEDGER_AMOUNT_WIDTH - 6);
  for (const line of lines) {
    const labelFont = line.subtotal ? ctx.kit.bold : ctx.kit.regular;
    const amountFont = labelFont;
    if (line.subtotal) {
      y += 4;
      drawRule(ctx, x, y, width, 0.5, RULE);
      y += 4;
    } else {
      y += 2;
    }

    const labelLines = wrapText(ctx.kit, line.label, labelFont, 8.5, labelWidth, 4);
    if (labelLines.length === 0) labelLines.push('');
    const detailLines = line.detail
      ? wrapText(ctx.kit, line.detail, ctx.kit.regular, 8, labelWidth, 2)
      : [];

    let textTop = y;
    for (const labelLine of labelLines) {
      drawLine(ctx, labelLine, {
        x,
        top: textTop,
        size: 8.5,
        font: labelFont,
        color: INK,
        maxWidth: labelWidth,
      });
      textTop += 11;
    }
    for (const detailLine of detailLines) {
      drawLine(ctx, detailLine, {
        x,
        top: textTop,
        size: 8,
        font: ctx.kit.regular,
        color: SECONDARY,
        maxWidth: labelWidth,
      });
      textTop += 10;
    }

    drawLine(ctx, formatTTD(line.amountCents), {
      x: x + width,
      top: y,
      size: 8.5,
      font: amountFont,
      color: INK,
      maxWidth: LEDGER_AMOUNT_WIDTH,
      align: 'right',
    });
    y = textTop + 3;
  }
  return y;
}

const NET_BAND_HEIGHT = 46;
const EMPLOYER_ROW_HEIGHT = 28;
const YTD_BLOCK_HEIGHT = 62;

function drawNetBand(ctx: PageContext, p: PayslipProjection, top: number): number {
  const contentWidth = contentWidthOf(ctx);
  const height = NET_BAND_HEIGHT;
  const x = MARGIN_X;
  ctx.page.drawRectangle({
    x,
    y: ctx.pageHeight - (top + height),
    width: contentWidth,
    height,
    color: NET_BAND,
  });
  drawRule(ctx, x, top, contentWidth, 1, INK);

  const amountMaxWidth = 170;
  const leftMaxWidth = Math.max(80, contentWidth - 20 - amountMaxWidth - 8);
  drawLine(ctx, 'NET PAY', {
    x: x + 10,
    top: top + 8,
    size: 10,
    font: ctx.kit.bold,
    color: INK,
    maxWidth: leftMaxWidth,
  });
  drawLine(
    ctx,
    `Cash gross ${formatTTD(p.earnings.cashGrossCents)} less total deductions ${formatTTD(
      p.totals.totalDeductionsCents,
    )}`,
    {
      x: x + 10,
      top: top + 23,
      size: 7.5,
      font: ctx.kit.regular,
      color: SECONDARY,
      maxWidth: leftMaxWidth,
    },
  );
  drawLine(ctx, formatTTD(p.totals.netPayCents), {
    x: x + contentWidth - 10,
    top: top + 12,
    size: 17,
    font: ctx.kit.bold,
    color: INK,
    maxWidth: amountMaxWidth,
    align: 'right',
  });
  return top + height;
}

function drawEmployerBox(ctx: PageContext, p: PayslipProjection, top: number): number {
  const contentWidth = contentWidthOf(ctx);
  const x = MARGIN_X;
  const height = EMPLOYER_ROW_HEIGHT;
  ctx.page.drawRectangle({
    x,
    y: ctx.pageHeight - (top + height),
    width: contentWidth,
    height,
    borderColor: RULE,
    borderWidth: 0.75,
  });
  const textTop = top + 9;
  drawLine(ctx, 'NIS employer contribution', {
    x: x + 10,
    top: textTop,
    size: 8.5,
    font: ctx.kit.bold,
    color: INK,
    maxWidth: contentWidth - 130,
  });
  drawLine(ctx, formatTTD(p.employer.totalCents), {
    x: x + contentWidth - 10,
    top: textTop,
    size: 8.5,
    font: ctx.kit.bold,
    color: INK,
    maxWidth: 110,
    align: 'right',
  });
  return top + height;
}

function drawYtdBlock(ctx: PageContext, p: PayslipProjection, top: number): number {
  const contentWidth = contentWidthOf(ctx);
  drawRule(ctx, MARGIN_X, top, contentWidth, 0.5, RULE);
  let y = top + 6;
  drawLine(ctx, `Year to date \u00b7 ${p.ytd.coverageLabel}`, {
    x: MARGIN_X,
    top: y,
    size: 9,
    font: ctx.kit.bold,
    color: INK,
    maxWidth: contentWidth,
  });
  y += 14;

  const cellWidth = contentWidth / 4;
  const rows: Array<Array<{ label: string; value: string }>> = [
    [
      { label: 'Cash gross', value: formatTTD(p.ytd.cashGrossCents) },
      { label: 'Taxable gross', value: formatTTD(p.ytd.taxableGrossCents) },
      { label: 'NIS employee', value: formatTTD(p.ytd.employeeNisCents) },
      { label: 'NIS employer contribution', value: formatTTD(p.ytd.employerNisCents) },
    ],
    [
      { label: 'Health Surcharge', value: formatTTD(p.ytd.hsCents) },
      { label: 'PAYE', value: formatTTD(p.ytd.payeCents) },
      { label: 'Net pay', value: formatTTD(p.ytd.netCents) },
      { label: 'Coverage', value: p.ytd.coverageLabel },
    ],
  ];

  for (const row of rows) {
    const rowTop = y;
    for (let i = 0; i < row.length; i++) {
      const cellX = MARGIN_X + i * cellWidth;
      const width = cellWidth - 8;
      drawLine(ctx, row[i].label, {
        x: cellX,
        top: rowTop,
        size: 7,
        font: ctx.kit.regular,
        color: SECONDARY,
        maxWidth: width,
      });
      drawLine(ctx, row[i].value, {
        x: cellX,
        top: rowTop + 9,
        size: 8.5,
        font: ctx.kit.bold,
        color: INK,
        maxWidth: width,
      });
    }
    y += 21;
  }
  return y;
}

function buildFooterLines(kit: TextKit, p: PayslipProjection, contentWidth: number): string[] {
  const leftWidth = contentWidth - 64;
  const lines: string[] = [];
  if (p.employee.isOneOff) {
    lines.push(...wrapText(kit, `Generated ${formatDateDMY(p.generatedDate)}.`, kit.regular, 8, leftWidth));
    lines.push(...wrapText(kit, p.disclaimer, kit.regular, 8, leftWidth));
    return lines;
  }
  lines.push(...wrapText(kit, p.remittanceCopy, kit.regular, 8, leftWidth));
  const parts = [
    `Generated ${formatDateDMY(p.generatedDate)}`,
    ...(p.issueRef ? [`Ref ${p.issueRef}`] : []),
    p.rateSetId,
    p.methodLabel,
    `Rates verified ${formatDateDMY(p.pay.verifiedAt)}.`,
  ];
  lines.push(...wrapText(kit, parts.join(' \u00b7 '), kit.regular, 8, leftWidth));
  lines.push(...wrapText(kit, p.disclaimer, kit.regular, 8, leftWidth));
  return lines;
}

function drawFooter(
  ctx: PageContext,
  lines: string[],
  footerTop: number,
  pageNumber: number,
  pageCount: number,
): void {
  const contentWidth = contentWidthOf(ctx);
  drawRule(ctx, MARGIN_X, footerTop, contentWidth, 0.5, RULE);
  const lineHeight = 9.5;
  let top = footerTop + 6;
  for (const line of lines) {
    drawLine(ctx, line, {
      x: MARGIN_X,
      top,
      size: 8,
      font: ctx.kit.regular,
      color: SECONDARY,
      maxWidth: contentWidth - 64,
    });
    top += lineHeight;
  }
  if (pageCount > 1) {
    drawLine(ctx, `Page ${pageNumber} of ${pageCount}`, {
      x: MARGIN_X + contentWidth,
      top: footerTop + 6,
      size: 8,
      font: ctx.kit.regular,
      color: SECONDARY,
      maxWidth: 60,
      align: 'right',
    });
  }
}

function drawSummaryBlocks(ctx: PageContext, p: PayslipProjection, startTop: number): void {
  const showEmployer = p.employer.totalCents > 0;
  const showYtd = !p.employee.isOneOff;
  let y = drawNetBand(ctx, p, startTop);
  if (showEmployer) {
    y += 10;
    y = drawEmployerBox(ctx, p, y);
  }
  if (showYtd) {
    y += 16;
    drawYtdBlock(ctx, p, y);
  }
}

function drawPage(
  ctx: PageContext,
  p: PayslipProjection,
  planned: ReturnType<typeof planPages>[number],
  logo: EmbeddedLogo | null,
): { overflowed: boolean } {
  const contentWidth = contentWidthOf(ctx);
  const headerBottom = drawHeader(ctx, p, logo);
  const metadataBottom = drawMetadata(ctx, p, headerBottom);
  const ledgerTop = metadataBottom + 22;

  const columnWidth = (contentWidth - LEDGER_COLUMN_GAP) / 2;
  const leftBottom = drawLedgerColumn(
    ctx,
    planned.columns[0],
    MARGIN_X,
    columnWidth,
    ledgerTop,
    'Earnings',
  );
  const rightBottom = drawLedgerColumn(
    ctx,
    planned.columns[1],
    MARGIN_X + columnWidth + LEDGER_COLUMN_GAP,
    columnWidth,
    ledgerTop,
    'Deductions',
  );
  const ledgerBottom = Math.max(leftBottom, rightBottom);

  let overflowed = false;
  if (planned.last) {
    const showEmployer = p.employer.totalCents > 0;
    const showYtd = !p.employee.isOneOff;
    const blocksHeight =
      NET_BAND_HEIGHT +
      (showEmployer ? 10 + EMPLOYER_ROW_HEIGHT : 0) +
      (showYtd ? 16 + YTD_BLOCK_HEIGHT : 0);
    const naturalTop = Math.max(ledgerBottom + 24, 348);
    const footerLines = buildFooterLines(ctx.kit, p, contentWidth);
    const footerTop = ctx.pageHeight - MARGIN_BOTTOM - (6 + footerLines.length * 9.5 + 2);
    if (naturalTop + blocksHeight <= footerTop - 12) {
      drawSummaryBlocks(ctx, p, naturalTop);
    } else {
      overflowed = true;
    }
  }
  return { overflowed };
}

async function buildPayslipPdf(
  projection: PayslipProjection,
  logoDataUrl: string | undefined,
): Promise<Uint8Array> {
  const pdfDoc = await PDFDocument.create();
  pdfDoc.setCreator('Dingo');
  pdfDoc.setProducer('Dingo');
  pdfDoc.setTitle(`Payslip - ${projection.periodLabel} - ${projection.employee.fullName}`);
  pdfDoc.setAuthor(projection.company.legalName);
  pdfDoc.setSubject(`Employee payslip ${projection.periodChip}`);

  const regular = await pdfDoc.embedFont(StandardFonts.Helvetica);
  const bold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);
  const bulletSupported = canEncode(regular, '\u2022') && canEncode(bold, '\u2022');
  const kit: TextKit = { regular, bold, bulletSupported };
  const logo = await embedLogo(pdfDoc, logoDataUrl);

  const paper = PAPER_POINTS[projection.paper];
  const pages = planPages(projection);
  const contentWidth = paper.width - MARGIN_X * 2;
  const footerLines = buildFooterLines(kit, projection, contentWidth);
  const footerLineHeight = 9.5;
  const footerHeight = 6 + footerLines.length * footerLineHeight + 2;
  const footerTop = paper.height - MARGIN_BOTTOM - footerHeight;

  const contexts: PageContext[] = [];
  let needsSummaryPage = false;
  for (let i = 0; i < pages.length; i++) {
    const page = pdfDoc.addPage([paper.width, paper.height]);
    const ctx: PageContext = {
      page,
      pageHeight: paper.height,
      pageWidth: paper.width,
      kit,
    };
    contexts.push(ctx);
    const { overflowed } = drawPage(ctx, projection, pages[i], logo);
    if (overflowed) needsSummaryPage = true;
  }

  if (needsSummaryPage) {
    const extraPage = pdfDoc.addPage([paper.width, paper.height]);
    const extraCtx: PageContext = {
      page: extraPage,
      pageHeight: paper.height,
      pageWidth: paper.width,
      kit,
    };
    const headerBottom = drawHeader(extraCtx, projection, logo);
    drawSummaryBlocks(extraCtx, projection, headerBottom + 24);
    contexts.push(extraCtx);
  }

  for (let i = 0; i < contexts.length; i++) {
    drawFooter(contexts[i], footerLines, footerTop, i + 1, contexts.length);
  }

  return pdfDoc.save();
}

export async function buildPayslipPdfBytes(projection: PayslipProjection): Promise<Uint8Array> {
  return buildPayslipPdf(projection, projection.company.logoDataUrl);
}

export async function exportPayslipPdf(projection: PayslipProjection) {
  let logoDataUrl: string | undefined;
  try {
    logoDataUrl = await pdfLogo(projection.company.logoDataUrl);
  } catch {
    logoDataUrl = undefined;
  }
  const company = { ...projection.company, logoDataUrl };
  const bytes = await buildPayslipPdf({ ...projection, company }, logoDataUrl);
  const nameKey =
    projection.employee.employeeNumber || projection.employee.fullName || 'payslip';
  return saveBinaryFile({
    suggestedName: pdfFilename(projection.year, projection.month, nameKey),
    data: bytes,
    mimeType: 'application/pdf',
    filters: [{ name: 'PDF', extensions: ['pdf'] }],
    title: 'Export payslip PDF',
  });
}

export async function printPayslipPdf(
  projection: PayslipProjection,
): Promise<{ ok: true } | { ok: false; error: string }> {
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return { ok: false, error: 'Printing is unavailable in this environment.' };
  }
  try {
    let logoDataUrl: string | undefined;
    try {
      logoDataUrl = await pdfLogo(projection.company.logoDataUrl);
    } catch {
      logoDataUrl = undefined;
    }
    const company = { ...projection.company, logoDataUrl };
    const bytes = await buildPayslipPdf({ ...projection, company }, logoDataUrl);
    const copy = new Uint8Array(bytes.byteLength);
    copy.set(bytes);
    const blob = new Blob([copy], { type: 'application/pdf' });
    const url = URL.createObjectURL(blob);

    const iframe = document.createElement('iframe');
    iframe.setAttribute('aria-hidden', 'true');
    iframe.setAttribute('data-dingo-print-frame', 'true');
    iframe.style.position = 'fixed';
    iframe.style.right = '0';
    iframe.style.bottom = '0';
    iframe.style.width = '0';
    iframe.style.height = '0';
    iframe.style.border = '0';
    iframe.style.visibility = 'hidden';

    let cleaned = false;
    const cleanup = () => {
      if (cleaned) return;
      cleaned = true;
      iframe.remove();
      URL.revokeObjectURL(url);
    };
    const timer = window.setTimeout(cleanup, 120_000);

    iframe.onload = () => {
      try {
        const win = iframe.contentWindow;
        if (!win) throw new Error('Print frame unavailable');
        win.addEventListener('afterprint', () => {
          window.clearTimeout(timer);
          cleanup();
        }, { once: true });
        win.focus();
        win.print();
      } catch {
        window.clearTimeout(timer);
        iframe.remove();
        window.open(url, '_blank', 'noopener,noreferrer');
        window.setTimeout(() => URL.revokeObjectURL(url), 60_000);
      }
    };
    iframe.src = url;
    document.body.appendChild(iframe);
    return { ok: true };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'Could not prepare payslip for printing.',
    };
  }
}
