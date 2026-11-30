import { describe, it, expect } from 'vitest';
import { redactSensitiveText } from './piiGuard';

describe('redactSensitiveText', () => {
  it('scrubs emails, SSNs, EINs, IBANs, phone numbers, and card numbers locally', () => {
    const raw = [
      'Contact: alice.smith@acme-corp.io or +1 (415) 555-0199',
      'Tax ID EIN: 47-2910482 | SSN: 123-45-6789',
      'Wire IBAN: DE89370400440532013000 | Account: 984012938412',
      'Card: 4532 8910 2234 5678',
    ].join('\n');

    const res = redactSensitiveText(raw);

    expect(res.sanitizedText).not.toContain('alice.smith@acme-corp.io');
    expect(res.sanitizedText).not.toContain('123-45-6789');
    expect(res.sanitizedText).not.toContain('47-2910482');
    expect(res.sanitizedText).not.toContain('DE89370400440532013000');
    expect(res.sanitizedText).not.toContain('984012938412');
    expect(res.sanitizedText).not.toContain('4532 8910 2234 5678');
    expect(res.sanitizedText).toContain('[REDACTED_EMAIL_1]');
    expect(res.matches.length).toBeGreaterThanOrEqual(6);
  });

  it('preserves non-sensitive clause numbers and monetary line items for audit math', () => {
    const raw = 'Subtotal: $4,950.00 | Late Penalty: 8.5% | Liability cap: 90 days';
    const res = redactSensitiveText(raw);

    expect(res.matches.length).toBe(0);
    expect(res.sanitizedText).toBe(raw);
  });
});
