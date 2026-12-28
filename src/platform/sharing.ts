import { formatTTD, monthHeading } from '@/domain/money';

export interface EmailShareInput {
  firstName: string;
  recipientEmail?: string;
  companyName: string;
  year: number;
  month: number;
  includeAmounts: boolean;
  grossCents?: number;
  netCents?: number;
}

export interface EmailContent {
  subject: string;
  body: string;
  recipient: string;
  mailtoUrl: string | null;
  encodedLength: number;
  rawBodyLength: number;
  droppedOptional: boolean;
  fallbackCopyOnly: boolean;
  error?: string;
}

function stripHeader(value: string): string {
  return value.replace(/[\r\n]+/g, ' ').trim();
}

export function isValidEmail(value: string | undefined): boolean {
  if (!value) return false;
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim());
}

export function buildEmailContent(input: EmailShareInput): EmailContent {
  const period = monthHeading(input.year, input.month);
  const firstName = stripHeader(input.firstName) || 'there';
  const company = stripHeader(input.companyName) || 'our company';
  const subject = stripHeader(`Payslip — ${period}`);
  const recipient = stripHeader(input.recipientEmail ?? '');

  const baseBody = `Hello ${firstName}, here is your payslip for ${period} from ${company}. Please contact us with any questions.`;
  let body = baseBody;
  let droppedOptional = false;
  if (input.includeAmounts && input.grossCents !== undefined && input.netCents !== undefined) {
    const withAmounts = `${baseBody}\nGross pay: ${formatTTD(input.grossCents)}\nNet pay: ${formatTTD(input.netCents)}`;
    const candidateUrl = buildMailto(recipient, subject, withAmounts);
    if (withAmounts.length <= 900 && candidateUrl.length <= 1800) {
      body = withAmounts;
    } else {
      droppedOptional = true;
    }
  }

  const mailtoUrl = buildMailto(recipient, subject, body);
  const rawBodyLength = body.length;
  const encodedLength = mailtoUrl.length;
  const validRecipient = isValidEmail(recipient);
  const withinBudget = rawBodyLength <= 900 && encodedLength <= 1800;
  const fallbackCopyOnly = !withinBudget;
  const hasUrl = validRecipient && withinBudget;

  return {
    subject,
    body,
    recipient,
    mailtoUrl: hasUrl ? mailtoUrl : null,
    encodedLength,
    rawBodyLength,
    droppedOptional,
    fallbackCopyOnly,
    error: !validRecipient
      ? 'Enter a valid recipient email address to open your email app. You can still copy or save the PDF.'
      : !withinBudget
        ? 'This message exceeds the safe mailto length. Copy the summary or attach the PDF manually.'
        : undefined,
  };
}

function buildMailto(recipient: string, subject: string, body: string): string {
  const to = encodeURIComponent(recipient);
  const qs = `subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
  return `mailto:${to}?${qs}`;
}

export function buildShareSummaryText(opts: {
  employeeFullName: string;
  employeeNumber: string;
  companyName: string;
  year: number;
  month: number;
  grossCents?: number;
  netCents?: number;
  issueRef?: string;
  includeAmounts?: boolean;
}): string {
  const period = monthHeading(opts.year, opts.month);
  const lines = [
    `Payslip — ${period}`,
    `${opts.employeeFullName}${opts.employeeNumber ? ` (${opts.employeeNumber})` : ''}`,
    `From: ${opts.companyName || 'Company pending'}`,
  ];
  if (opts.includeAmounts && opts.grossCents !== undefined && opts.netCents !== undefined) {
    lines.push(`Gross pay: ${formatTTD(opts.grossCents)}`);
    lines.push(`Net pay: ${formatTTD(opts.netCents)}`);
  }
  if (opts.issueRef) lines.push(`Reference: ${opts.issueRef}`);
  lines.push('The PDF payslip is a separate file — attach it manually. This app does not send email.');
  return lines.join('\n');
}

export function buildWhatsAppUrl(text: string): string {
  return `https://wa.me/?text=${encodeURIComponent(text)}`;
}

export async function copyTextToClipboard(text: string): Promise<boolean> {
  try {
    if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {}
  return false;
}
