# EdgeVault — #BuildHybridAI 2026 Submission Draft

- **Track / Hackathon**: `#BuildHybridAI 2026` (https://firebasehybridaihackathon.devpost.com/)
- **Deadline**: 2026-11-30 22:00 UTC (`2026-12-01 06:00 CST`)
- **Recommended Prize Categories**: Best Web/Chrome Integration (`$3,000`), Grand Prize (`$10,000`)

## Tagline
Privacy-first contract & invoice risk auditor powered by Firebase AI Logic Hybrid Inference — scrubbing PII locally before routing to on-device Chrome Gemini Nano or Cloud Gemini fallback.

## Inspiration
Freelancers, legal teams, and small businesses routinely paste raw invoices, NDAs, and service contracts containing SSNs, EINs, IBANs, routing numbers, and personal emails into cloud LLMs. EdgeVault solves this privacy gap by combining deterministic client-side PII redaction with **Firebase AI Logic (`firebase/ai`)** hybrid inference so sensitive payloads stay on-device whenever Chrome's Prompt API (Gemini Nano) is available and never leak raw identifiers even during cloud fallback.

## What It Does
1. **Stage 1 — Local Privacy Shield (`src/lib/piiGuard.ts`)**: Deterministically detects and masks emails, phone numbers, SSNs, EINs, IBANs, bank routing/account numbers, and credit card numbers inside the browser before any model invocation.
2. **Stage 2 — Hybrid Risk & Arithmetic Audit (`src/lib/hybridAi.ts`)**: Uses `getAI(app, { backend: new GoogleAIBackend() })` and `getGenerativeModel` across all four `InferenceMode` options (`PREFER_ON_DEVICE`, `ONLY_ON_DEVICE`, `PREFER_IN_CLOUD`, `ONLY_IN_CLOUD`) to audit:
   - Invoice line-item arithmetic mismatches
   - Uncapped contractor liability & background IP overreach
   - Pay-when-paid traps, perpetual NDAs, and compounding penalties
3. **Live Routing Telemetry**: Displays `result.response.inferenceSource` (`on_device` vs `in_cloud`), latency in ms, count of scrubbed PII items, raw bytes kept local, and exact sanitized bytes sent to cloud (`0 B` when running on-device or in `ONLY_ON_DEVICE` mode).

## How We Built It
- **Frontend**: React 19 + TypeScript + Vite
- **Hybrid AI SDK**: `firebase` (`firebase/app` + `firebase/ai` with `GoogleAIBackend`, `InferenceMode`, `InferenceSource`)
- **Testing**: Vitest unit tests covering deterministic PII scrubbing (`src/lib/piiGuard.test.ts`) and TypeScript strict production build (`tsc && vite build`).

## 3-Minute Demo Video Script
1. **0:00–0:35 (Problem & Architecture)**: Show EdgeVault top bar (`Chrome Gemini Nano` probe + `Firebase AI Logic` status) and explain the 2-stage local-shield + `InferenceMode` architecture.
2. **0:35–1:25 (Stage 1 Local Redaction + On-Device Mode)**: Load the *Overcharged Vendor Invoice* sample containing real-format SSN/IBAN/email/card strings; switch to `ONLY_ON_DEVICE` (or `PREFER_ON_DEVICE`), run audit, highlight `PII Scrubbed Locally`, `0 B` sent to cloud when on-device, and the `$500` arithmetic mismatch caught.
3. **1:25–2:20 (Hybrid Cloud Fallback & Contract Audit)**: Switch to the *Freelance MSA* and *Mutual NDA* samples with `PREFER_ON_DEVICE` / `PREFER_IN_CLOUD`, inspect `result.response.inferenceSource`, redacted payload (`[REDACTED_EMAIL]`, `[REDACTED_SSN]`, etc.), and structured HIGH/MEDIUM findings + counter-proposals.
4. **2:20–3:00 (Telemetry & Close)**: Show the *Recent Routing Telemetry* log comparing `on_device` vs `in_cloud` runs and bytes protected.
