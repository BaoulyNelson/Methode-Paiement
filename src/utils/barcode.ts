export type BarcodeFormat = 'CODE128' | 'EAN13' | 'EAN8' | 'UPC' | 'CODE39' | 'ITF14';

export interface BarcodeFormatSpec {
  id: BarcodeFormat;
  label: string;
  shortDesc: string;
  usage: string;
  example: string;
  rule: string;
}

export const BARCODE_FORMATS: BarcodeFormatSpec[] = [
  {
    id: 'EAN13',
    label: 'EAN-13',
    shortDesc: '13 chiffres · Clé GS1 auto',
    usage: 'Standard international grande distribution & commerce de détail',
    example: '5901234123457',
    rule: 'Saisissez 12 ou 13 chiffres (la 13e clé de contrôle est calculée automatiquement).',
  },
  {
    id: 'UPC',
    label: 'UPC-A',
    shortDesc: '12 chiffres · Amérique du Nord',
    usage: 'Standard produits importés États-Unis / Canada / Haïti',
    example: '036000291452',
    rule: 'Saisissez 11 ou 12 chiffres (la 12e clé de contrôle est calculée automatiquement).',
  },
  {
    id: 'EAN8',
    label: 'EAN-8',
    shortDesc: '8 chiffres · Petit format',
    usage: 'Petits emballages, accessoires, cosmétiques compacts',
    example: '96385074',
    rule: 'Saisissez 7 ou 8 chiffres (la 8e clé de contrôle est calculée automatiquement).',
  },
  {
    id: 'CODE128',
    label: 'CODE 128',
    shortDesc: 'Alphanumérique universel',
    usage: 'Étiquettes internes magasin, SKU, numéros de série et tickets POS',
    example: 'PL-TECH-00142',
    rule: 'Lettres ASCII, chiffres et tirets (2 à 24 caractères).',
  },
  {
    id: 'CODE39',
    label: 'CODE 39',
    shortDesc: 'Majuscules & chiffres',
    usage: 'Entrepôts, logistique, inventaire matériel et industrie',
    example: 'INV-2026-08',
    rule: 'Lettres majuscules A-Z, chiffres 0-9 et symboles - . $ / + %.',
  },
  {
    id: 'ITF14',
    label: 'ITF-14',
    shortDesc: '14 chiffres · Cartons & lots',
    usage: 'Unités logistiques, cartons grossistes et palettes',
    example: '10012345678902',
    rule: 'Saisissez 13 ou 14 chiffres (la 14e clé de contrôle est calculée automatiquement).',
  },
];

/**
 * GS1 Modulo-10 check digit calculation for EAN-13, EAN-8, UPC-A, and ITF-14.
 */
export function computeGs1CheckDigit(digits: string): string {
  let sum = 0;
  const reversed = digits.split('').reverse();
  for (let i = 0; i < reversed.length; i += 1) {
    const n = Number(reversed[i]);
    sum += i % 2 === 0 ? n * 3 : n;
  }
  const mod = sum % 10;
  return String(mod === 0 ? 0 : 10 - mod);
}

export function normalizeAndValidateBarcode(
  raw: string,
  format: BarcodeFormat
): { valid: boolean; value: string; error?: string; autoCheckDigit?: boolean } {
  const trimmed = raw.trim();
  if (!trimmed) {
    return { valid: false, value: '', error: 'Saisissez un code ou générez-en un automatiquement.' };
  }

  if (format === 'EAN13') {
    const digits = trimmed.replace(/\D/g, '');
    if (digits.length === 12) {
      return { valid: true, value: digits + computeGs1CheckDigit(digits), autoCheckDigit: true };
    }
    if (digits.length === 13) {
      const expected = computeGs1CheckDigit(digits.slice(0, 12));
      const finalValue = digits.slice(0, 12) + expected;
      return {
        valid: true,
        value: finalValue,
        autoCheckDigit: expected !== digits[12],
      };
    }
    return { valid: false, value: digits, error: 'EAN-13 requiert 12 ou 13 chiffres.' };
  }

  if (format === 'UPC') {
    const digits = trimmed.replace(/\D/g, '');
    if (digits.length === 11) {
      return { valid: true, value: digits + computeGs1CheckDigit(digits), autoCheckDigit: true };
    }
    if (digits.length === 12) {
      const expected = computeGs1CheckDigit(digits.slice(0, 11));
      return {
        valid: true,
        value: digits.slice(0, 11) + expected,
        autoCheckDigit: expected !== digits[11],
      };
    }
    return { valid: false, value: digits, error: 'UPC-A requiert 11 ou 12 chiffres.' };
  }

  if (format === 'EAN8') {
    const digits = trimmed.replace(/\D/g, '');
    if (digits.length === 7) {
      return { valid: true, value: digits + computeGs1CheckDigit(digits), autoCheckDigit: true };
    }
    if (digits.length === 8) {
      const expected = computeGs1CheckDigit(digits.slice(0, 7));
      return {
        valid: true,
        value: digits.slice(0, 7) + expected,
        autoCheckDigit: expected !== digits[7],
      };
    }
    return { valid: false, value: digits, error: 'EAN-8 requiert 7 ou 8 chiffres.' };
  }

  if (format === 'ITF14') {
    const digits = trimmed.replace(/\D/g, '');
    if (digits.length === 13) {
      return { valid: true, value: digits + computeGs1CheckDigit(digits), autoCheckDigit: true };
    }
    if (digits.length === 14) {
      const expected = computeGs1CheckDigit(digits.slice(0, 13));
      return {
        valid: true,
        value: digits.slice(0, 13) + expected,
        autoCheckDigit: expected !== digits[13],
      };
    }
    return { valid: false, value: digits, error: 'ITF-14 requiert 13 ou 14 chiffres.' };
  }

  if (format === 'CODE39') {
    const upper = trimmed.toUpperCase();
    if (!/^[A-Z0-9\-. $/+%]+$/.test(upper)) {
      return {
        valid: false,
        value: upper,
        error: 'CODE 39 accepte uniquement A-Z, 0-9 et - . $ / + %.',
      };
    }
    return { valid: true, value: upper.slice(0, 24) };
  }

  // CODE128
  if (!/^[\x20-\x7E]+$/.test(trimmed)) {
    return { valid: false, value: trimmed, error: 'CODE 128 accepte les caractères ASCII standards.' };
  }
  return { valid: true, value: trimmed.slice(0, 28) };
}

function randomDigits(count: number): string {
  let out = '';
  for (let i = 0; i < count; i += 1) {
    out += Math.floor(Math.random() * 10);
  }
  return out;
}

export function generateValidBarcode(format: BarcodeFormat, prefix = '200'): string {
  if (format === 'EAN13') {
    // Prefix 200-299 is reserved by GS1 for in-store internal variable barcodes
    const base = (prefix.replace(/\D/g, '').slice(0, 3) || '200').padEnd(3, '0') + randomDigits(9);
    return base + computeGs1CheckDigit(base);
  }
  if (format === 'UPC') {
    const base = '0' + randomDigits(10);
    return base + computeGs1CheckDigit(base);
  }
  if (format === 'EAN8') {
    const base = '20' + randomDigits(5);
    return base + computeGs1CheckDigit(base);
  }
  if (format === 'ITF14') {
    const base = '10200' + randomDigits(8);
    return base + computeGs1CheckDigit(base);
  }
  if (format === 'CODE39') {
    return `POS-${randomDigits(5)}`;
  }
  return `PL-${randomDigits(4)}-${randomDigits(4)}`;
}

export function getJsBarcodeFormatName(format: BarcodeFormat): string {
  if (format === 'UPC') return 'UPC';
  if (format === 'EAN13') return 'EAN13';
  if (format === 'EAN8') return 'EAN8';
  if (format === 'CODE39') return 'CODE39';
  if (format === 'ITF14') return 'ITF14';
  return 'CODE128';
}
