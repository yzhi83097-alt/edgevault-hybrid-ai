import { initializeApp, getApps, getApp, type FirebaseOptions } from 'firebase/app';
import {
  getAI,
  getGenerativeModel,
  GoogleAIBackend,
  InferenceMode,
  InferenceSource,
} from 'firebase/ai';
import { redactSensitiveText, type RedactionResult } from './piiGuard';

export interface FirebaseConfigInput {
  apiKey: string;
  authDomain: string;
  projectId: string;
  appId: string;
}

export type OnDeviceStatus =
  | 'available'
  | 'downloadable'
  | 'downloading'
  | 'unavailable'
  | 'unsupported';

export interface AuditFinding {
  severity: 'HIGH' | 'MEDIUM' | 'LOW';
  title: string;
  detail: string;
  recommendation: string;
}

export interface AuditReport {
  summary: string;
  overallRisk: 'HIGH' | 'MEDIUM' | 'LOW';
  findings: AuditFinding[];
  mathCheck?: string;
}

export interface RunTelemetry {
  requestedMode: InferenceMode;
  actualSource: InferenceSource | 'simulated_preview';
  latencyMs: number;
  redactedCount: number;
  cloudBytesSent: number;
  rawBytesKeptLocal: number;
  isLiveSdk: boolean;
  cloudModel: string;
  timestamp: string;
}

export interface HybridAuditResponse {
  redaction: RedactionResult;
  report: AuditReport;
  telemetry: RunTelemetry;
  rawModelOutput: string;
}

declare global {
  interface Window {
    LanguageModel?: {
      availability?: () => Promise<string>;
    };
    ai?: {
      languageModel?: {
        capabilities?: () => Promise<{ available?: string }>;
      };
    };
  }
}

export async function probeChromeOnDeviceStatus(): Promise<OnDeviceStatus> {
  if (typeof window === 'undefined') return 'unsupported';
  try {
    if (window.LanguageModel?.availability) {
      const state = await window.LanguageModel.availability();
      if (state === 'readily' || state === 'available') return 'available';
      if (state === 'after-download' || state === 'downloadable') return 'downloadable';
      if (state === 'downloading') return 'downloading';
      return 'unavailable';
    }
    if (window.ai?.languageModel?.capabilities) {
      const caps = await window.ai.languageModel.capabilities();
      if (caps.available === 'readily') return 'available';
      if (caps.available === 'after-download') return 'downloadable';
      return 'unavailable';
    }
  } catch {
    return 'unavailable';
  }
  return 'unsupported';
}

export function isFirebaseConfigured(cfg: FirebaseConfigInput): boolean {
  return Boolean(cfg.apiKey.trim() && cfg.projectId.trim() && cfg.appId.trim());
}

function getOrCreateFirebaseApp(cfg: FirebaseConfigInput) {
  const appName = `edgevault-${cfg.projectId.trim()}`;
  const existing = getApps().find((a) => a.name === appName);
  if (existing) return existing;
  const options: FirebaseOptions = {
    apiKey: cfg.apiKey.trim(),
    authDomain: cfg.authDomain.trim() || `${cfg.projectId.trim()}.firebaseapp.com`,
    projectId: cfg.projectId.trim(),
    appId: cfg.appId.trim(),
  };
  return initializeApp(options, appName);
}

function parseAuditReport(text: string): AuditReport {
  const fenced = text.match(/```json\s*([\s\S]*?)```/i);
  const candidate = fenced ? fenced[1] : text;
  const jsonMatch = candidate.match(/\{[\s\S]*\}/);
  if (jsonMatch) {
    try {
      const parsed = JSON.parse(jsonMatch[0]) as Partial<AuditReport>;
      if (parsed.summary && Array.isArray(parsed.findings)) {
        return {
          summary: parsed.summary,
          overallRisk:
            parsed.overallRisk === 'HIGH' ||
            parsed.overallRisk === 'MEDIUM' ||
            parsed.overallRisk === 'LOW'
              ? parsed.overallRisk
              : 'MEDIUM',
          findings: parsed.findings.slice(0, 6),
          mathCheck: parsed.mathCheck,
        };
      }
    } catch {
      // Fall through to plain-text wrapping
    }
  }
  return {
    summary: text.trim().slice(0, 500) || 'Analysis complete.',
    overallRisk: 'MEDIUM',
    findings: [
      {
        severity: 'MEDIUM',
        title: 'Unstructured Model Output',
        detail: text.trim(),
        recommendation: 'Review raw model response below.',
      },
    ],
  };
}

function buildSimulatedPreview(sanitizedText: string): AuditReport {
  const lower = sanitizedText.toLowerCase();
  const findings: AuditFinding[] = [];

  if (lower.includes('4,200') && lower.includes('450') && lower.includes('5,450')) {
    findings.push({
      severity: 'HIGH',
      title: 'Invoice Arithmetic Mismatch ($500 Overcharge)',
      detail: 'Line items sum to $4,200 + $450 + $300 = $4,950.00, whereas Subtotal/Total Due states $5,450.00.',
      recommendation: 'Hold remittance and request a corrected invoice matching the $4,950.00 line-item total.',
    });
  }
  if (lower.includes('8.5%') || lower.includes('compounded weekly')) {
    findings.push({
      severity: 'MEDIUM',
      title: 'Aggressive Compounding Late Penalty',
      detail: '8.5% compounded weekly penalty on Net 10 terms creates steep financing exposure.',
      recommendation: 'Negotiate simple interest (e.g., 1.5%/month) and Net 30 payment terms.',
    });
  }
  if (lower.includes('unlimited liability') || lower.includes('without cap')) {
    findings.push({
      severity: 'HIGH',
      title: 'Uncapped Contractor Liability',
      detail: 'Agreement imposes unlimited indirect and third-party liability on a $4,500 fixed-fee engagement.',
      recommendation: 'Cap total liability at fees paid under the contract and exclude consequential damages.',
    });
  }
  if (lower.includes('pre-existing libraries') || lower.includes('background tools')) {
    findings.push({
      severity: 'HIGH',
      title: 'Background IP Overreach',
      detail: 'IP clause assigns contractor pre-existing libraries and personal toolkits rather than project-specific deliverables.',
      recommendation: 'Carve out Background IP with a non-exclusive license to Client.',
    });
  }
  if (lower.includes('90 days') || lower.includes('revenue milestone')) {
    findings.push({
      severity: 'MEDIUM',
      title: 'Pay-When-Paid Milestone Contingency',
      detail: 'Payment is delayed 90 days and conditioned on client end-user revenue outside contractor control.',
      recommendation: 'Split into 50% deposit / 50% upon technical acceptance within Net 15.',
    });
  }
  if (lower.includes('in perpetuity') || lower.includes('exclusivity')) {
    findings.push({
      severity: 'HIGH',
      title: 'Perpetual NDA & Broad Sector Exclusivity',
      detail: '180-day global healthcare/biotech consulting ban plus perpetual confidentiality on unmarked verbal remarks.',
      recommendation: 'Strike sector exclusivity, require written marking within 15 days, and limit survival to 3 years.',
    });
  }
  if (findings.length === 0) {
    findings.push({
      severity: 'LOW',
      title: 'Preview Mode Verification',
      detail: 'Sensitive PII was scrubbed locally before analysis. Add your free Firebase Web config to execute live Gemini Nano / Cloud inference.',
      recommendation: 'Open Firebase Config and enter your Web App keys from Firebase Console -> AI Logic.',
    });
  }

  return {
    summary:
      'Preview-mode structural check on locally redacted text. Configure Firebase AI Logic keys to run live on-device Gemini Nano + cloud fallback inference.',
    overallRisk: findings.some((f) => f.severity === 'HIGH') ? 'HIGH' : 'MEDIUM',
    findings,
  };
}

export async function runHybridAudit(params: {
  rawDocument: string;
  mode: InferenceMode;
  cloudModel: string;
  firebaseConfig: FirebaseConfigInput;
}): Promise<HybridAuditResponse> {
  const started = performance.now();
  const redaction = redactSensitiveText(params.rawDocument);
  const sanitized = redaction.sanitizedText;

  const prompt = `You are EdgeVault, a contract & invoice risk auditor.
Analyze the ALREADY-REDACTED document below. Never ask for or reconstruct redacted tokens ([REDACTED_*]).
Check for:
1) Arithmetic mismatches in invoices (verify sums explicitly)
2) Uncapped liability, background IP grab, pay-when-paid traps, or excessive exclusivity/penalties
3) Concrete negotiation fixes

Return STRICT JSON matching:
{
  "summary": "2-sentence executive risk summary",
  "overallRisk": "HIGH" | "MEDIUM" | "LOW",
  "mathCheck": "optional arithmetic verification line",
  "findings": [
    {
      "severity": "HIGH" | "MEDIUM" | "LOW",
      "title": "short title",
      "detail": "specific clause or number found",
      "recommendation": "actionable counter-proposal"
    }
  ]
}

DOCUMENT:
${sanitized}`;

  if (!isFirebaseConfigured(params.firebaseConfig)) {
    const previewReport = buildSimulatedPreview(sanitized);
    const latencyMs = Math.max(12, Math.round(performance.now() - started));
    return {
      redaction,
      report: previewReport,
      rawModelOutput: JSON.stringify(previewReport, null, 2),
      telemetry: {
        requestedMode: params.mode,
        actualSource: 'simulated_preview',
        latencyMs,
        redactedCount: redaction.matches.length,
        cloudBytesSent: 0,
        rawBytesKeptLocal: params.rawDocument.length,
        isLiveSdk: false,
        cloudModel: params.cloudModel,
        timestamp: new Date().toISOString(),
      },
    };
  }

  const app = getOrCreateFirebaseApp(params.firebaseConfig);
  const ai = getAI(app, { backend: new GoogleAIBackend() });

  const model = getGenerativeModel(ai, {
    mode: params.mode,
    inCloudParams: {
      model: params.cloudModel || 'gemini-3.8-flash',
      generationConfig: {
        temperature: 0.2,
        responseMimeType: 'application/json',
      },
    },
    onDeviceParams: {
      createOptions: {
        expectedInputs: [{ type: 'text' }],
      },
    },
  });

  const result = await model.generateContent(prompt);
  const rawModelOutput = result.response.text();
  const actualSource = result.response.inferenceSource ?? InferenceSource.IN_CLOUD;
  const latencyMs = Math.round(performance.now() - started);

  return {
    redaction,
    report: parseAuditReport(rawModelOutput),
    rawModelOutput,
    telemetry: {
      requestedMode: params.mode,
      actualSource,
      latencyMs,
      redactedCount: redaction.matches.length,
      cloudBytesSent: actualSource === InferenceSource.IN_CLOUD ? sanitized.length : 0,
      rawBytesKeptLocal: params.rawDocument.length,
      isLiveSdk: true,
      cloudModel: params.cloudModel || 'gemini-2.5-flash',
      timestamp: new Date().toISOString(),
    },
  };
}

export { InferenceMode, InferenceSource };
