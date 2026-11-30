export interface SampleDocument {
  id: string;
  title: string;
  category: 'Invoice' | 'Contract' | 'NDA';
  description: string;
  content: string;
}

export const SAMPLE_DOCUMENTS: SampleDocument[] = [
  {
    id: 'invoice-anomaly',
    title: 'Northwind Vendor Invoice #INV-2026-884',
    category: 'Invoice',
    description: 'Contains bank routing numbers, EIN, contact email, and a line-item total mismatch.',
    content: `VENDOR INVOICE #INV-2026-884
Issued: 2026-11-18 | Due: 2026-11-28 (Net 10)
Vendor: Northwind Logistics LLC (EIN: 47-2910482)
Billing Contact: maria.chen@northwind-logistics.example | (415) 555-0192
Remit To: Account: 984012938412 | Routing: 121000358 | IBAN: DE89370400440532013000

Line Items:
1. Cold-chain freight corridor A (12 pallets x $350.00) = $4,200.00
2. Customs clearance & manifest filing = $450.00
3. Priority weekend surcharge = $300.00

Subtotal Listed: $5,450.00
Late Penalty Clause: 8.5% compounded weekly after Day 10.
Total Due: $5,450.00`,
  },
  {
    id: 'freelance-msa',
    title: 'Apex Studio Contractor MSA (Draft v2)',
    category: 'Contract',
    description: 'Contains SSN, personal phone, IP assignment trap, and unlimited indemnity clause.',
    content: `INDEPENDENT CONTRACTOR MASTER SERVICES AGREEMENT
Contractor: Jordan Patel | SSN: 123-45-6789 | Phone: +1 206-555-0148
Email: jordan.patel@studio-example.org | Payout Card Backup: 4532 8910 2234 5678

Key Terms:
- Scope: Build analytics dashboard MVP for $4,500 fixed fee.
- Payment Schedule: 100% payable 90 days after final acceptance, conditional on client end-user revenue milestone.
- Intellectual Property: Contractor assigns all pre-existing libraries, personal toolkits, and background tools used during the project exclusively to Client.
- Liability & Indemnity: Contractor assumes unlimited liability for any indirect, consequential, or third-party claims without cap.
- Non-Compete: 36-month global restriction across all SaaS analytics products.`,
  },
  {
    id: 'mutual-nda',
    title: 'Helios BioLabs Mutual NDA',
    category: 'NDA',
    description: 'Contains contact details, perpetual confidentiality obligation, and hidden exclusivity.',
    content: `MUTUAL NON-DISCLOSURE AGREEMENT
Party B Signatory: Elena Rostova | Email: elena@helios-bio.example | Tel: (650) 555-0184
Wire Verification Account: Acct: 7749201184

Terms:
1. Definition of Confidential Information includes all verbal remarks even if unmarked and never reduced to writing.
2. Survival Period: Obligations remain in effect in perpetuity across all public and non-public domains.
3. Exclusivity Covenant: During evaluation (180 days), Recipient shall not collaborate with or provide software consulting to any healthcare or biotech entity globally.
4. Governing Law: Binding arbitration in Delaware; prevailing party recovers all legal fees.`,
  },
];
