import {
  PDFDocument,
  StandardFonts,
  rgb,
  type PDFFont,
  type PDFImage,
  type PDFPage,
} from 'pdf-lib';
import { pdfLogo } from '@/data/logo';
import { todayInPortOfSpain } from '@/domain/calendar';
import { formatDateDMY, formatTTD, monthHeading } from '@/domain/money';
import { quarterLabel, type LevyLine, type Quarter } from '@/domain/levies';
import type { IncomeTaxBracketLine } from '@/domain/incomeTax';
import { saveBinaryFile, type SaveResult } from '@/platform/files';

type RgbColor = ReturnType<typeof rgb>;

const COLORS = {
  ink: '#1D2523',
  secondary: '#50616A',
  rule: '#D2DFE4',
  netBand: '#E6F8DB',
} as const;

const PAGE_WIDTH = 595;
const PAGE_HEIGHT = 842;
const MARGIN_X = 40;
const MARGIN_TOP = 38;
const MARGIN_BOTTOM = 34;
const CONTENT_WIDTH = PAGE_WIDTH - MARGIN_X * 2;
const FOOTER_RULE_OFFSET = 16;
const FOOTER_TEXT_OFFSET = 7;
const TABLE_GAP = 12;

function formatGeneratedDate(date: Date): string {
  return formatDateDMY(todayInPortOfSpain(date));
}

function centeredTop(rowTop: number, rowHeight: number, size: number): number {
  return rowTop + (rowHeight - size) / 2;
}

function hexColor(hex: string): RgbColor {
  const value = Number.parseInt(hex.replace('#', ''), 16);
  return rgb(((value >> 16) & 0xff) / 255, ((value >> 8) & 0xff) / 255, (value & 0xff) / 255);
}

const INK = hexColor(COLORS.ink);
const SECONDARY = hexColor(COLORS.secondary);
const RULE = hexColor(COLORS.rule);
const NET_BAND = hexColor(COLORS.netBand);

export interface SuiteReportCompany {
  legalName: string;
  tradeName?: string;
  address?: string;
  phone?: string;
  email?: string;
  birFileNumber?: string;
  payeAccountNumber?: string;
  nisEmployerRegistrationNumber?: string;
  logoDataUrl?: string;
}

export interface NisReportEmployee {
  fullName: string;
  grossSalaryCents: number;
  nisEmployeeCents: number;
  nisEmployerCents: number;
  totalCents: number;
}

export interface NisReportData {
  company: SuiteReportCompany;
  year: number;
  month: number;
  employees: NisReportEmployee[];
  totals: { employeeCents: number; employerCents: number; totalCents: number };
  createdAt?: Date;
}

export interface BirReportEmployee {
  fullName: string;
  grossSalaryCents: number;
  healthSurchargeCents: number;
  payeCents: number;
  totalCents: number;
}

export interface BirReportData {
  company: SuiteReportCompany;
  year: number;
  month: number;
  employees: BirReportEmployee[];
  totals: { healthSurchargeCents: number; payeCents: number; totalCents: number };
  createdAt?: Date;
}

export interface LeviesReportData {
  company: SuiteReportCompany;
  year: number;
  quarter: Quarter;
  grossReceiptsCents: number;
  netProfitCents?: number;
  registeredWithinThreeYears: boolean;
  corporationTaxCents?: number;
  businessLevyCents: number;
  greenFundLevyCents: number;
  totalCents: number;
  lines: LevyLine[];
  createdAt?: Date;
}

export interface IncomeTaxReportData {
  company: SuiteReportCompany;
  taxYear: number;
  annualGrossCents: number;
  annualEmployeeNisCents: number;
  personalAllowanceCents: number;
  deductibleNisCents: number;
  chargeableIncomeCents: number;
  annualTaxCents: number;
  monthlyEquivalentCents: number;
  brackets: IncomeTaxBracketLine[];
  createdAt?: Date;
}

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

interface ReportHeaderInfo {
  company: SuiteReportCompany;
  title: string;
  periodLabel: string;
}

interface TableColumn {
  label: string;
  width: number;
  align: 'left' | 'right';
}

interface KeyValueRow {
  label: string;
  amountCents: number;
}

interface TotalsBandLine {
  label: string;
  amountCents: number;
}

interface TotalsBandSubline {
  label: string;
  value: string;
}

interface TotalsBandOptions {
  heading: string;
  totalCents: number;
  lines?: readonly TotalsBandLine[];
  subline?: TotalsBandSubline;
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

async function resolveLogoDataUrl(dataUrl?: string): Promise<string | undefined> {
  if (!dataUrl) return undefined;
  try {
    return await pdfLogo(dataUrl);
  } catch {
    return undefined;
  }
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

function drawReportHeader(
  ctx: PageContext,
  info: ReportHeaderInfo,
  logo: EmbeddedLogo | null,
): number {
  const contentWidth = contentWidthOf(ctx);
  const top = MARGIN_TOP;
  const rightBlockWidth = 250;
  const rightX = MARGIN_X + contentWidth;
  const rightLeft = rightX - rightBlockWidth;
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

  const company = info.company;
  const legalName = (company.legalName ?? '').trim();
  const tradeName = (company.tradeName ?? '').trim();
  const address = (company.address ?? '').trim();
  const primaryName = legalName || tradeName;
  const contact = [company.phone, company.email]
    .map((value) => (value ?? '').trim())
    .filter(Boolean)
    .join(' \u00b7 ');
  const ids: string[] = [];
  const birFileNumber = (company.birFileNumber ?? '').trim();
  const payeAccountNumber = (company.payeAccountNumber ?? '').trim();
  const nisNumber = (company.nisEmployerRegistrationNumber ?? '').trim();
  if (birFileNumber) ids.push(`BIR File No. ${birFileNumber}`);
  if (payeAccountNumber) ids.push(`PAYE A/C ${payeAccountNumber}`);

  const hasCompanyContent =
    Boolean(primaryName) ||
    Boolean(tradeName && tradeName !== primaryName) ||
    Boolean(address) ||
    Boolean(contact) ||
    ids.length > 0 ||
    Boolean(nisNumber) ||
    Boolean(logo);

  const companyWidth = Math.max(60, rightLeft - 10 - companyX);
  let leftTop = top;

  const drawCompanyBlock = (
    text: string,
    options: { size: number; font: PDFFont; color: RgbColor; lineHeight: number; maxLines: number },
  ): void => {
    const trimmed = text.trim();
    if (!trimmed) return;
    const block = drawWrappedText(ctx, trimmed, {
      x: companyX,
      top: leftTop,
      width: companyWidth,
      size: options.size,
      font: options.font,
      color: options.color,
      lineHeight: options.lineHeight,
      maxLines: options.maxLines,
    });
    leftTop = block.bottom;
  };

  if (hasCompanyContent) {
    if (primaryName) {
      drawCompanyBlock(primaryName, {
        size: 13,
        font: ctx.kit.bold,
        color: INK,
        lineHeight: 16,
        maxLines: 3,
      });
    }
    if (tradeName && tradeName !== primaryName) {
      drawCompanyBlock(tradeName, {
        size: 8,
        font: ctx.kit.regular,
        color: SECONDARY,
        lineHeight: 10.5,
        maxLines: 2,
      });
    }
    if (address) {
      drawCompanyBlock(address, {
        size: 8,
        font: ctx.kit.regular,
        color: SECONDARY,
        lineHeight: 10.5,
        maxLines: 3,
      });
    }
    if (contact) {
      drawCompanyBlock(contact, {
        size: 8,
        font: ctx.kit.regular,
        color: SECONDARY,
        lineHeight: 10.5,
        maxLines: 2,
      });
    }
    if (ids.length > 0) {
      drawCompanyBlock(ids.join(' \u00b7 '), {
        size: 8,
        font: ctx.kit.regular,
        color: SECONDARY,
        lineHeight: 10.5,
        maxLines: 2,
      });
    }
    if (nisNumber) {
      drawCompanyBlock(`NIS Employer Reg. No. ${nisNumber}`, {
        size: 8,
        font: ctx.kit.regular,
        color: SECONDARY,
        lineHeight: 10.5,
        maxLines: 2,
      });
    }
  }

  let rightTop = top;
  const titleX = hasCompanyContent ? rightLeft : MARGIN_X;
  const titleWidth = hasCompanyContent ? rightBlockWidth : contentWidth;
  const titleAlign = hasCompanyContent ? 'right' : 'left';
  const titleBlock = drawWrappedText(ctx, info.title, {
    x: titleX,
    top: rightTop,
    width: titleWidth,
    size: 15,
    font: ctx.kit.bold,
    color: INK,
    lineHeight: 18,
    maxLines: 2,
    align: titleAlign,
  });
  rightTop = titleBlock.bottom;
  const periodBlock = drawWrappedText(ctx, info.periodLabel, {
    x: titleX,
    top: rightTop,
    width: titleWidth,
    size: 8.5,
    font: ctx.kit.regular,
    color: SECONDARY,
    lineHeight: 11,
    maxLines: 2,
    align: titleAlign,
  });
  rightTop = periodBlock.bottom;

  const ruleTop = Math.max(leftTop, rightTop, logoBottom, top + 44) + 14;
  drawRule(ctx, MARGIN_X, ruleTop, contentWidth, 1.25, INK);
  return ruleTop;
}

export function reportPageLabel(pageNumber: number, pageCount: number): string | null {
  if (pageCount <= 1) return null;
  return `Page ${pageNumber} of ${pageCount}`;
}

function drawReportFooter(
  ctx: PageContext,
  pageNumber: number,
  pageCount: number,
  generatedLabel: string,
): void {
  const contentWidth = contentWidthOf(ctx);
  const ruleTop = ctx.pageHeight - MARGIN_BOTTOM - FOOTER_RULE_OFFSET;
  drawRule(ctx, MARGIN_X, ruleTop, contentWidth, 0.5, RULE);
  const label = reportPageLabel(pageNumber, pageCount);
  const generatedMaxWidth = label ? contentWidth - 110 : contentWidth;
  drawLine(ctx, generatedLabel, {
    x: MARGIN_X,
    top: ruleTop + FOOTER_TEXT_OFFSET,
    size: 8,
    font: ctx.kit.regular,
    color: SECONDARY,
    maxWidth: generatedMaxWidth,
  });
  if (!label) return;
  drawLine(ctx, label, {
    x: MARGIN_X + contentWidth,
    top: ruleTop + FOOTER_TEXT_OFFSET,
    size: 8,
    font: ctx.kit.regular,
    color: SECONDARY,
    maxWidth: 100,
    align: 'right',
  });
}

class ReportLayout {
  readonly pdfDoc: PDFDocument;
  readonly kit: TextKit;
  readonly logo: EmbeddedLogo | null;
  readonly info: ReportHeaderInfo;
  readonly pages: PageContext[] = [];
  current!: PageContext;
  top = 0;
  readonly bottomLimit = PAGE_HEIGHT - MARGIN_BOTTOM - (FOOTER_RULE_OFFSET + 14);

  constructor(
    pdfDoc: PDFDocument,
    kit: TextKit,
    logo: EmbeddedLogo | null,
    info: ReportHeaderInfo,
  ) {
    this.pdfDoc = pdfDoc;
    this.kit = kit;
    this.logo = logo;
    this.info = info;
    this.addPage();
  }

  addPage(): void {
    const page = this.pdfDoc.addPage([PAGE_WIDTH, PAGE_HEIGHT]);
    const ctx: PageContext = {
      page,
      pageHeight: PAGE_HEIGHT,
      pageWidth: PAGE_WIDTH,
      kit: this.kit,
    };
    this.pages.push(ctx);
    this.current = ctx;
    const headerBottom = drawReportHeader(ctx, this.info, this.logo);
    this.top = headerBottom + 22;
  }
}

function tableColumnX(columns: readonly TableColumn[], index: number): number {
  let x = MARGIN_X;
  for (let i = 0; i < index; i++) x += columns[i].width + TABLE_GAP;
  return x;
}

function drawTableHeader(layout: ReportLayout, columns: readonly TableColumn[]): void {
  const cellLines = columns.map((column) =>
    wrapText(layout.kit, column.label, layout.kit.bold, 8, column.width, 2),
  );
  const maxLines = Math.max(1, ...cellLines.map((lines) => lines.length));
  const height = maxLines * 10 + 6;

  if (layout.top + height + 26 > layout.bottomLimit) layout.addPage();

  const ctx = layout.current;
  const top = layout.top;
  columns.forEach((column, index) => {
    const x = tableColumnX(columns, index);
    const lines = cellLines[index];
    for (let lineIndex = 0; lineIndex < lines.length; lineIndex++) {
      drawLine(ctx, lines[lineIndex], {
        x: column.align === 'right' ? x + column.width : x,
        top: top + 2 + lineIndex * 10,
        size: 8,
        font: layout.kit.bold,
        color: INK,
        maxWidth: column.width,
        align: column.align,
      });
    }
  });
  const ruleTop = top + height;
  drawRule(ctx, MARGIN_X, ruleTop, contentWidthOf(ctx), 0.5, RULE);
  layout.top = ruleTop + 5;
}

function layoutTableRow(
  kit: TextKit,
  columns: readonly TableColumn[],
  cells: readonly string[],
): { lines: string[][]; height: number } {
  const lines = columns.map((column, index) => {
    const value = cells[index] ?? '';
    if (!value) return [];
    return wrapText(kit, value, kit.regular, 8.5, column.width, 2);
  });
  const maxLines = Math.max(1, ...lines.map((cellLines) => cellLines.length));
  return { lines, height: maxLines * 11 + 7 };
}

function drawTableRow(
  layout: ReportLayout,
  columns: readonly TableColumn[],
  cells: readonly string[],
): void {
  const row = layoutTableRow(layout.kit, columns, cells);
  if (layout.top + row.height > layout.bottomLimit) {
    layout.addPage();
    drawTableHeader(layout, columns);
  }

  const ctx = layout.current;
  const top = layout.top;
  columns.forEach((column, index) => {
    const x = tableColumnX(columns, index);
    const lines = row.lines[index];
    for (let lineIndex = 0; lineIndex < lines.length; lineIndex++) {
      drawLine(ctx, lines[lineIndex], {
        x: column.align === 'right' ? x + column.width : x,
        top: top + 3 + lineIndex * 11,
        size: 8.5,
        font: layout.kit.regular,
        color: INK,
        maxWidth: column.width,
        align: column.align,
      });
    }
  });
  const ruleTop = top + row.height;
  drawRule(ctx, MARGIN_X, ruleTop, contentWidthOf(ctx), 0.35, RULE);
  layout.top = ruleTop + 1;
}

function drawKeyValueRows(layout: ReportLayout, rows: readonly KeyValueRow[]): void {
  const amountWidth = 160;
  const labelWidth = CONTENT_WIDTH - amountWidth - 12;

  for (const row of rows) {
    if (!(row.amountCents > 0)) continue;
    const labelLines = wrapText(layout.kit, row.label, layout.kit.regular, 9, labelWidth, 2);
    const lineCount = Math.max(1, labelLines.length);
    const height = lineCount * 12 + 8;
    if (layout.top + height > layout.bottomLimit) layout.addPage();

    const ctx = layout.current;
    const top = layout.top;
    for (let lineIndex = 0; lineIndex < labelLines.length; lineIndex++) {
      drawLine(ctx, labelLines[lineIndex], {
        x: MARGIN_X,
        top: top + 3 + lineIndex * 12,
        size: 9,
        font: layout.kit.regular,
        color: INK,
        maxWidth: labelWidth,
      });
    }
    drawLine(ctx, formatTTD(row.amountCents), {
      x: MARGIN_X + CONTENT_WIDTH,
      top: top + 3,
      size: 9,
      font: layout.kit.bold,
      color: INK,
      maxWidth: amountWidth,
      align: 'right',
    });
    drawRule(ctx, MARGIN_X, top + height, contentWidthOf(ctx), 0.35, RULE);
    layout.top = top + height + 1;
  }
}

function drawTotalsBand(layout: ReportLayout, options: TotalsBandOptions): void {
  const breakdown = (options.lines ?? []).filter((line) => line.amountCents > 0);
  const showTotal = options.totalCents > 0;
  if (!showTotal && breakdown.length === 0) return;

  const hasBreakdown = breakdown.length > 0;
  const subline = options.subline;
  const hasSubline = Boolean(subline && (subline.label || subline.value));
  const paddingX = 12;
  const singleRowHeight = 36;
  const sublineHeight = 18;
  const breakdownTopPad = 8;
  const breakdownRowHeight = 12;
  const hairlineGap = 3;
  const totalGap = 4;
  const totalRowHeight = 24;
  const bottomPad = 6;

  let height: number;
  let breakdownStart = 0;
  let ruleOffset = 0;
  let totalRowOffset = 0;
  let sublineRowOffset = 0;

  if (hasBreakdown) {
    breakdownStart = breakdownTopPad;
    ruleOffset = breakdownStart + breakdown.length * breakdownRowHeight + hairlineGap;
    totalRowOffset = ruleOffset + 1 + totalGap;
    sublineRowOffset = totalRowOffset + totalRowHeight;
    height =
      sublineRowOffset +
      (hasSubline ? sublineHeight : 0) +
      bottomPad;
  } else {
    totalRowOffset = 0;
    sublineRowOffset = singleRowHeight;
    height = singleRowHeight + (hasSubline ? sublineHeight : 0);
  }

  const gap = 18;
  if (layout.top + gap + height > layout.bottomLimit) layout.addPage();

  const ctx = layout.current;
  const top = layout.top + gap;
  const x = MARGIN_X;
  ctx.page.drawRectangle({
    x,
    y: ctx.pageHeight - (top + height),
    width: CONTENT_WIDTH,
    height,
    color: NET_BAND,
  });
  drawRule(ctx, x, top, CONTENT_WIDTH, 1, INK);

  if (hasBreakdown) {
    const ruleTop = top + ruleOffset;
    drawRule(ctx, x + paddingX, ruleTop, CONTENT_WIDTH - paddingX * 2, 0.5, INK);
    for (let index = 0; index < breakdown.length; index++) {
      const line = breakdown[index];
      const rowTop = top + breakdownStart + index * breakdownRowHeight;
      const textTop = centeredTop(rowTop, breakdownRowHeight, 8.5);
      drawLine(ctx, line.label, {
        x: x + paddingX,
        top: textTop,
        size: 8.5,
        font: layout.kit.regular,
        color: INK,
        maxWidth: CONTENT_WIDTH - paddingX * 2 - 150 - 10,
      });
      drawLine(ctx, formatTTD(line.amountCents), {
        x: x + CONTENT_WIDTH - paddingX,
        top: textTop,
        size: 8.5,
        font: layout.kit.bold,
        color: INK,
        maxWidth: 150,
        align: 'right',
      });
    }
  }

  const totalRowTop = top + totalRowOffset;
  const totalLabelSize = 10;
  const totalValueSize = 16;
  const centeredRowHeight = hasBreakdown ? totalRowHeight : singleRowHeight;
  const totalLabelTop = centeredTop(totalRowTop, centeredRowHeight, totalLabelSize);
  const totalValueTop = centeredTop(totalRowTop, centeredRowHeight, totalValueSize);
  const baselineAlignedLabelTop =
    totalValueTop + totalValueSize * 0.8 - totalLabelSize * 0.8;
  drawLine(ctx, options.heading, {
    x: x + paddingX,
    top: hasBreakdown ? baselineAlignedLabelTop : totalLabelTop,
    size: totalLabelSize,
    font: layout.kit.bold,
    color: INK,
    maxWidth: CONTENT_WIDTH - paddingX * 2 - 170,
  });
  if (showTotal) {
    drawLine(ctx, formatTTD(options.totalCents), {
      x: x + CONTENT_WIDTH - paddingX,
      top: totalValueTop,
      size: totalValueSize,
      font: layout.kit.bold,
      color: INK,
      maxWidth: 170,
      align: 'right',
    });
  }

  if (hasSubline && subline) {
    const rowTop = top + sublineRowOffset;
    const labelSize = 9;
    const valueSize = 9.5;
    drawLine(ctx, subline.label, {
      x: x + paddingX,
      top: centeredTop(rowTop, sublineHeight, labelSize),
      size: labelSize,
      font: layout.kit.regular,
      color: SECONDARY,
      maxWidth: CONTENT_WIDTH - paddingX * 2 - 160 - 10,
    });
    drawLine(ctx, subline.value, {
      x: x + CONTENT_WIDTH - paddingX,
      top: centeredTop(rowTop, sublineHeight, valueSize),
      size: valueSize,
      font: layout.kit.bold,
      color: INK,
      maxWidth: 160,
      align: 'right',
    });
  }

  layout.top = top + height;
}

function moneyCell(cents: number): string {
  if (!Number.isFinite(cents)) return '';
  return Math.round(cents) !== 0 ? formatTTD(cents) : '';
}

function hasNonZeroValue(...values: number[]): boolean {
  return values.some((value) => Number.isFinite(value) && Math.round(value) !== 0);
}

interface ReportBuildOptions {
  company: SuiteReportCompany;
  title: string;
  periodLabel: string;
  pdfTitle: string;
  subject: string;
  createdAt?: Date;
  drawBody: (layout: ReportLayout) => void;
}

async function buildReportPdf(options: ReportBuildOptions): Promise<Uint8Array> {
  const pdfDoc = await PDFDocument.create();
  pdfDoc.setCreator('Dingo');
  pdfDoc.setProducer('Dingo');
  pdfDoc.setTitle(options.pdfTitle);
  pdfDoc.setSubject(options.subject);
  const legalName = (options.company.legalName ?? '').trim();
  if (legalName) pdfDoc.setAuthor(legalName);
  const createdAt = options.createdAt ?? new Date();
  pdfDoc.setCreationDate(createdAt);
  pdfDoc.setModificationDate(createdAt);

  const regular = await pdfDoc.embedFont(StandardFonts.Helvetica);
  const bold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);
  const bulletSupported = canEncode(regular, '\u2022') && canEncode(bold, '\u2022');
  const kit: TextKit = { regular, bold, bulletSupported };
  const logoDataUrl = await resolveLogoDataUrl(options.company.logoDataUrl);
  const logo = await embedLogo(pdfDoc, logoDataUrl);

  const layout = new ReportLayout(pdfDoc, kit, logo, {
    company: options.company,
    title: options.title,
    periodLabel: options.periodLabel,
  });
  options.drawBody(layout);
  const generatedLabel = `Generated ${formatGeneratedDate(createdAt)}.`;
  layout.pages.forEach((ctx, index) =>
    drawReportFooter(ctx, index + 1, layout.pages.length, generatedLabel),
  );
  return pdfDoc.save();
}

function filenameCompany(companyName: string): string {
  const alnum = (companyName ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^A-Za-z0-9]/g, '');
  return alnum.length > 0 ? alnum : 'Dingo';
}

function fourDigitYear(year: number): string {
  return String(Math.trunc(year)).padStart(4, '0');
}

export function nisReportFilename(companyName: string, year: number, month: number): string {
  const yyyy = fourDigitYear(year);
  const mm = String(Math.trunc(month)).padStart(2, '0');
  return `${filenameCompany(companyName)}_NIS_${yyyy}-${mm}.pdf`;
}

export function birReportFilename(companyName: string, year: number, month: number): string {
  const yyyy = fourDigitYear(year);
  const mm = String(Math.trunc(month)).padStart(2, '0');
  return `${filenameCompany(companyName)}_BIR_${yyyy}-${mm}.pdf`;
}

export function leviesReportFilename(companyName: string, year: number, quarter: Quarter): string {
  const yyyy = fourDigitYear(year);
  return `${filenameCompany(companyName)}_QuarterlyTaxes_${yyyy}-Q${quarter}.pdf`;
}

export function incomeTaxReportFilename(companyName: string, taxYear: number): string {
  const yyyy = fourDigitYear(taxYear);
  return `${filenameCompany(companyName)}_IncomeTax_${yyyy}.pdf`;
}

function companyDisplayName(company: SuiteReportCompany): string {
  return (company.legalName ?? '').trim() || (company.tradeName ?? '').trim();
}

export async function buildNisReportPdfBytes(data: NisReportData): Promise<Uint8Array> {
  const periodLabel = monthHeading(data.year, data.month);
  const columns: TableColumn[] = [
    { label: 'Employee', width: 179, align: 'left' },
    { label: 'Gross salary', width: 92, align: 'right' },
    { label: 'Employee NIS', width: 92, align: 'right' },
    { label: 'NIS employer contribution', width: 116, align: 'right' },
  ];
  const rows = data.employees
    .filter((employee) =>
      hasNonZeroValue(
        employee.grossSalaryCents,
        employee.nisEmployeeCents,
        employee.nisEmployerCents,
        employee.totalCents,
      ),
    )
    .map((employee) => [
      employee.fullName,
      moneyCell(employee.grossSalaryCents),
      moneyCell(employee.nisEmployeeCents),
      moneyCell(employee.nisEmployerCents),
    ]);

  return buildReportPdf({
    company: data.company,
    title: 'NIS Payments',
    periodLabel,
    pdfTitle: `NIS Payments - ${periodLabel}`,
    subject: 'NIS payments report',
    createdAt: data.createdAt,
    drawBody: (layout) => {
      if (rows.length > 0) {
        drawTableHeader(layout, columns);
        for (const row of rows) drawTableRow(layout, columns, row);
      }
      drawTotalsBand(layout, {
        heading: 'Total NIBTT Remittance',
        totalCents: data.totals.totalCents,
        lines: [
          { label: 'Employee NIS', amountCents: data.totals.employeeCents },
          { label: 'NIS employer contribution', amountCents: data.totals.employerCents },
        ],
      });
    },
  });
}

export async function buildBirReportPdfBytes(data: BirReportData): Promise<Uint8Array> {
  const periodLabel = monthHeading(data.year, data.month);
  const columns: TableColumn[] = [
    { label: 'Employee', width: 145, align: 'left' },
    { label: 'Gross salary', width: 84, align: 'right' },
    { label: 'Health Surcharge', width: 86, align: 'right' },
    { label: 'PAYE', width: 68, align: 'right' },
    { label: 'Total', width: 84, align: 'right' },
  ];
  const rows = data.employees
    .filter((employee) =>
      hasNonZeroValue(
        employee.grossSalaryCents,
        employee.healthSurchargeCents,
        employee.payeCents,
        employee.totalCents,
      ),
    )
    .map((employee) => [
      employee.fullName,
      moneyCell(employee.grossSalaryCents),
      moneyCell(employee.healthSurchargeCents),
      moneyCell(employee.payeCents),
      moneyCell(employee.totalCents),
    ]);

  return buildReportPdf({
    company: data.company,
    title: 'Health Surcharge & PAYE',
    periodLabel,
    pdfTitle: `Health Surcharge & PAYE - ${periodLabel}`,
    subject: 'Health Surcharge and PAYE report',
    createdAt: data.createdAt,
    drawBody: (layout) => {
      if (rows.length > 0) {
        drawTableHeader(layout, columns);
        for (const row of rows) drawTableRow(layout, columns, row);
      }
      drawTotalsBand(layout, {
        heading: 'Total BIR Remittance',
        totalCents: data.totals.totalCents,
        lines: [
          { label: 'Health Surcharge', amountCents: data.totals.healthSurchargeCents },
          { label: 'PAYE', amountCents: data.totals.payeCents },
        ],
      });
    },
  });
}

export async function buildLeviesReportPdfBytes(data: LeviesReportData): Promise<Uint8Array> {
  const periodLabel = quarterLabel(data.year, data.quarter);
  const taxLines = data.lines.filter((line) => line.amountCents > 0);
  const netProfitCents = data.netProfitCents ?? 0;

  return buildReportPdf({
    company: data.company,
    title: 'Quarterly Taxes',
    periodLabel,
    pdfTitle: `Quarterly Taxes - ${periodLabel}`,
    subject: 'Quarterly taxes report',
    createdAt: data.createdAt,
    drawBody: (layout) => {
      const rows: KeyValueRow[] = [];
      if (data.grossReceiptsCents > 0) {
        rows.push({ label: 'Quarterly revenue', amountCents: data.grossReceiptsCents });
      }
      if (netProfitCents > 0) {
        rows.push({ label: 'Quarterly net profit', amountCents: netProfitCents });
      }
      drawKeyValueRows(layout, rows);
      if (taxLines.length > 0) {
        if (rows.length > 0) layout.top += 10;
        drawKeyValueRows(layout, taxLines);
      }
      drawTotalsBand(layout, {
        heading: 'Total Quarterly Taxes',
        totalCents: data.totalCents,
      });
    },
  });
}

export async function buildIncomeTaxReportPdfBytes(data: IncomeTaxReportData): Promise<Uint8Array> {
  const periodLabel = `Tax year ${data.taxYear}`;
  const bracketColumns: TableColumn[] = [
    { label: 'Bracket', width: 191, align: 'left' },
    { label: 'Taxable income', width: 150, align: 'right' },
    { label: 'Tax', width: 150, align: 'right' },
  ];
  const brackets = data.brackets.filter(
    (bracket) => bracket.taxableCents > 0 && bracket.taxCents > 0,
  );

  return buildReportPdf({
    company: data.company,
    title: 'Income Tax',
    periodLabel,
    pdfTitle: `Income Tax - ${periodLabel}`,
    subject: 'Annual income tax report',
    createdAt: data.createdAt,
    drawBody: (layout) => {
      const rows: KeyValueRow[] = [];
      if (data.annualGrossCents > 0) {
        rows.push({ label: 'Annual gross income', amountCents: data.annualGrossCents });
        if (data.personalAllowanceCents > 0) {
          rows.push({ label: 'Personal allowance', amountCents: data.personalAllowanceCents });
        }
      }
      if (data.deductibleNisCents > 0) {
        rows.push({ label: 'NIS relief (70%)', amountCents: data.deductibleNisCents });
      }
      if (data.chargeableIncomeCents > 0) {
        rows.push({ label: 'Chargeable income', amountCents: data.chargeableIncomeCents });
      }
      drawKeyValueRows(layout, rows);

      if (brackets.length > 0) {
        if (rows.length > 0) layout.top += 14;
        drawTableHeader(layout, bracketColumns);
        for (const bracket of brackets) {
          drawTableRow(layout, bracketColumns, [
            bracket.label,
            moneyCell(bracket.taxableCents),
            moneyCell(bracket.taxCents),
          ]);
        }
      }

      const monthlyLine =
        data.annualTaxCents > 0 && data.monthlyEquivalentCents > 0
          ? {
              label: 'Monthly equivalent',
              value: formatTTD(data.monthlyEquivalentCents),
            }
          : undefined;
      drawTotalsBand(layout, {
        heading: 'Annual Tax',
        totalCents: data.annualTaxCents,
        subline: monthlyLine,
      });
    },
  });
}

async function printPdfBytes(
  bytes: Uint8Array,
): Promise<{ ok: true } | { ok: false; error: string }> {
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return { ok: false, error: 'Printing is unavailable in this environment.' };
  }
  try {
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
        win.addEventListener(
          'afterprint',
          () => {
            window.clearTimeout(timer);
            cleanup();
          },
          { once: true },
        );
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
      error: err instanceof Error ? err.message : 'Could not prepare report for printing.',
    };
  }
}

async function printReport(
  build: () => Promise<Uint8Array>,
): Promise<{ ok: true } | { ok: false; error: string }> {
  try {
    const bytes = await build();
    return await printPdfBytes(bytes);
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'Could not prepare report for printing.',
    };
  }
}

async function exportPdfBytes(bytes: Uint8Array, suggestedName: string): Promise<SaveResult> {
  return saveBinaryFile({
    suggestedName,
    data: bytes,
    mimeType: 'application/pdf',
    filters: [{ name: 'PDF', extensions: ['pdf'] }],
    title: 'Export PDF',
  });
}

export async function exportNisReportPdf(data: NisReportData): Promise<SaveResult> {
  const bytes = await buildNisReportPdfBytes(data);
  return exportPdfBytes(
    bytes,
    nisReportFilename(companyDisplayName(data.company), data.year, data.month),
  );
}

export async function printNisReportPdf(
  data: NisReportData,
): Promise<{ ok: true } | { ok: false; error: string }> {
  return printReport(() => buildNisReportPdfBytes(data));
}

export async function exportBirReportPdf(data: BirReportData): Promise<SaveResult> {
  const bytes = await buildBirReportPdfBytes(data);
  return exportPdfBytes(
    bytes,
    birReportFilename(companyDisplayName(data.company), data.year, data.month),
  );
}

export async function printBirReportPdf(
  data: BirReportData,
): Promise<{ ok: true } | { ok: false; error: string }> {
  return printReport(() => buildBirReportPdfBytes(data));
}

export async function exportLeviesReportPdf(data: LeviesReportData): Promise<SaveResult> {
  const bytes = await buildLeviesReportPdfBytes(data);
  return exportPdfBytes(
    bytes,
    leviesReportFilename(companyDisplayName(data.company), data.year, data.quarter),
  );
}

export async function printLeviesReportPdf(
  data: LeviesReportData,
): Promise<{ ok: true } | { ok: false; error: string }> {
  return printReport(() => buildLeviesReportPdfBytes(data));
}

export async function exportIncomeTaxReportPdf(data: IncomeTaxReportData): Promise<SaveResult> {
  const bytes = await buildIncomeTaxReportPdfBytes(data);
  return exportPdfBytes(
    bytes,
    incomeTaxReportFilename(companyDisplayName(data.company), data.taxYear),
  );
}

export async function printIncomeTaxReportPdf(
  data: IncomeTaxReportData,
): Promise<{ ok: true } | { ok: false; error: string }> {
  return printReport(() => buildIncomeTaxReportPdfBytes(data));
}
