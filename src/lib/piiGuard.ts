export interface RedactionMatch {
  type: 'EMAIL' | 'PHONE' | 'IBAN_OR_ACCOUNT' | 'SSN_OR_TAX_ID' | 'CARD_NUMBER';
  token: string;
  originalPreview: string;
}

export interface RedactionResult {
  sanitizedText: string;
  matches: RedactionMatch[];
  countsByType: Record<RedactionMatch['type'], number>;
}

const RULES: Array<{ type: RedactionMatch['type']; pattern: RegExp }> = [
  {
    type: 'EMAIL',
    pattern: /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b/g,
  },
  {
    type: 'SSN_OR_TAX_ID',
    pattern: /\b\d{3}-\d{2}-\d{4}\b|\bEIN[:\s#]*\d{2}-\d{7}\b/gi,
  },
  {
    type: 'IBAN_OR_ACCOUNT',
    pattern: /\b[A-Z]{2}\d{2}[A-Z0-9]{10,30}\b|\b(?:Routing|Account|Acct|SWIFT|IBAN)[:\s#]*[A-Z0-9-]{6,24}\b/gi,
  },
  {
    type: 'CARD_NUMBER',
    pattern: /\b(?:\d[ -]*?){13,16}\b/g,
  },
  {
    type: 'PHONE',
    pattern: /(?:\+\d{1,3}[\s.-]?)?\(?\d{3}\)?[\s.-]\d{3}[\s.-]\d{4}\b/g,
  },
];

function maskPreview(value: string): string {
  const trimmed = value.trim();
  if (trimmed.length <= 4) return '****';
  return `${trimmed.slice(0, 2)}***${trimmed.slice(-2)}`;
}

/**
 * Deterministically scrubs sensitive PII and payment identifiers before any
 * text can cross from Stage 1 (On-Device) to Stage 2 (Cloud fallback).
 */
export function redactSensitiveText(rawText: string): RedactionResult {
  let sanitized = rawText;
  const matches: RedactionMatch[] = [];
  const countsByType: Record<RedactionMatch['type'], number> = {
    EMAIL: 0,
    PHONE: 0,
    IBAN_OR_ACCOUNT: 0,
    SSN_OR_TAX_ID: 0,
    CARD_NUMBER: 0,
  };

  for (const rule of RULES) {
    sanitized = sanitized.replace(rule.pattern, (found) => {
      countsByType[rule.type] += 1;
      const token = `[REDACTED_${rule.type}_${countsByType[rule.type]}]`;
      matches.push({
        type: rule.type,
        token,
        originalPreview: maskPreview(found),
      });
      return token;
    });
  }

  return { sanitizedText: sanitized, matches, countsByType };
}
