import type { Currency, Language } from '../types/business';

export function uid(prefix = 'id'): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}

export function formatMoney(amountUsd: number, currency: Currency, exchangeRate: number): string {
  if (currency === 'IQD') {
    const iqd = Math.round(amountUsd * exchangeRate);
    return `${iqd.toLocaleString('en-US')} د.ع`;
  }
  return `$${amountUsd.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

export function formatDualMoney(amountUsd: number, primary: Currency, exchangeRate: number) {
  const main = formatMoney(amountUsd, primary, exchangeRate);
  const secondaryCurrency: Currency = primary === 'USD' ? 'IQD' : 'USD';
  const secondary = formatMoney(amountUsd, secondaryCurrency, exchangeRate);
  return { main, secondary };
}

export function formatDateShort(isoOrDate: string, lang: Language = 'ar'): string {
  if (!isoOrDate) return '—';
  const d = new Date(isoOrDate);
  if (Number.isNaN(d.getTime())) return isoOrDate;
  return d.toLocaleDateString(lang === 'ar' ? 'ar-IQ' : 'en-GB', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}

export function buildWhatsAppUrl(phone: string, text: string): string {
  const digits = phone.replace(/[^\d]/g, '');
  let normalized = digits;
  if (normalized.startsWith('07') && normalized.length === 11) {
    normalized = `964${normalized.slice(1)}`;
  }
  const encoded = encodeURIComponent(text);
  return `https://wa.me/${normalized}?text=${encoded}`;
}

export function computeQuoteTotals(
  items: { quantity: number; unitPriceUsd: number }[],
  discountUsd: number,
  transportFeeUsd: number
) {
  const subtotalUsd = items.reduce((sum, item) => sum + Math.max(0, item.quantity) * Math.max(0, item.unitPriceUsd), 0);
  const totalUsd = Math.max(0, subtotalUsd - Math.max(0, discountUsd) + Math.max(0, transportFeeUsd));
  return { subtotalUsd, totalUsd };
}

export function downloadDataUrl(dataUrl: string, filename: string) {
  const a = document.createElement('a');
  a.href = dataUrl;
  a.download = filename;
  a.click();
}

export function downloadTextFile(content: string, filename: string, mime = 'text/plain;charset=utf-8') {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}
