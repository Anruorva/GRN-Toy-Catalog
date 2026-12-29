/**
 * Formats a product price with currency symbol and clean Mexican Pesos decimals.
 */
export function formatPrice(price: number | null, currencySymbol = '$'): string {
  if (price === null || !Number.isFinite(price)) {
    return 'Consultar precio';
  }
  const hasDecimals = Math.abs(price % 1) > 0.001;
  const formatted = price.toLocaleString('es-MX', {
    minimumFractionDigits: hasDecimals ? 2 : 0,
    maximumFractionDigits: 2,
  });
  return `${currencySymbol}${formatted}`;
}

/**
 * Formats byte count into a compact human-readable label (KB / MB).
 */
export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  const kb = bytes / 1024;
  if (kb < 1024) return `${Math.round(kb)} KB`;
  return `${(kb / 1024).toFixed(2)} MB`;
}

/**
 * Returns a natural Spanish date string (e.g., "29 de diciembre de 2026").
 */
export function formatSpanishDate(date: Date = new Date()): string {
  return date.toLocaleDateString('es-MX', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
}

/**
 * Returns an ISO-like filename-safe date (YYYY-MM-DD).
 */
export function formatFileDate(date: Date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

/**
 * Strips non-digits from a WhatsApp number and prepends Mexico code (52) for 10-digit numbers.
 */
export function normalizeWhatsAppDigits(raw: string): string {
  const digits = raw.replace(/\D/g, '');
  if (digits.length === 10) return `52${digits}`;
  return digits;
}

/**
 * Generates a unique client-side ID without external dependencies.
 */
export function generateId(prefix = 'prod'): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}-${crypto.randomUUID().slice(0, 12)}`;
  }
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

/**
 * Cleans a filename into a friendly default product name for multi-photo batch import.
 */
export function filenameToProductName(filename: string): string {
  const withoutExt = filename.replace(/\.[^/.]+$/, '');
  const cleaned = withoutExt
    .replace(/[_-]+/g, ' ')
    .replace(/\b(IMG|WA|DSC|PXL|PHOTO|Screenshot)\b/gi, '')
    .replace(/\s+/g, ' ')
    .trim();

  if (!cleaned || /^\d+$/.test(cleaned)) {
    return 'Nuevo producto';
  }

  return cleaned.charAt(0).toUpperCase() + cleaned.slice(1);
}
