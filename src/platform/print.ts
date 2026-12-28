export function requestPrint(): { ok: true } | { ok: false; error: string } {
  try {
    if (typeof window === 'undefined' || typeof window.print !== 'function') {
      return { ok: false, error: 'Printing is not available in this environment. Save the PDF and print from your PDF viewer.' };
    }
    window.print();
    return { ok: true };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'Printing was blocked. Save the PDF and print from your viewer.',
    };
  }
}
