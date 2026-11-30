# EdgeVault — Privacy-First Hybrid AI Contract & Invoice Auditor

Built for **#BuildHybridAI 2026** using **Firebase AI Logic (`firebase/ai`)** Hybrid Inference (`InferenceMode.PREFER_ON_DEVICE`, `ONLY_ON_DEVICE`, `PREFER_IN_CLOUD`, `ONLY_IN_CLOUD`).

## Why Hybrid AI Matters Here
1. **Stage 1 (Local Privacy Shield)**: Sensitive identifiers (emails, SSN/EIN, IBAN/routing/account numbers, card numbers, phone numbers) are scrubbed deterministically in the browser before any payload can cross to cloud fallback.
2. **Stage 2 (Hybrid Risk & Arithmetic Audit)**: Runs through `firebase/ai` (`getAI` + `GoogleAIBackend` + `getGenerativeModel`), preferring Chrome's on-device **Gemini Nano** and seamlessly falling back to Cloud Gemini when needed, while reporting exact `result.response.inferenceSource` (`on_device` vs `in_cloud`) and cloud egress byte counts.

## Local Setup
```bash
npm install
npm test
npm run dev
```

To enable live Firebase AI Logic calls, click **Firebase Config** in the top bar (or create `.env.local` with `VITE_FIREBASE_API_KEY`, `VITE_FIREBASE_PROJECT_ID`, `VITE_FIREBASE_APP_ID`) from a free Firebase Spark project with **AI Logic (Gemini Developer API)** enabled.
