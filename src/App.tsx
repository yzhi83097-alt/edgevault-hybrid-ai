import { useEffect, useState } from 'react';
import {
  ShieldCheck,
  Cpu,
  Cloud,
  AlertTriangle,
  CheckCircle2,
  Settings,
  Play,
  FileText,
  Lock,
  Activity,
} from 'lucide-react';
import {
  InferenceMode,
  InferenceSource,
  isFirebaseConfigured,
  probeChromeOnDeviceStatus,
  runHybridAudit,
  type FirebaseConfigInput,
  type HybridAuditResponse,
  type OnDeviceStatus,
} from './lib/hybridAi';
import { SAMPLE_DOCUMENTS } from './lib/samples';

const STORAGE_KEY = 'edgevault.firebaseConfig.v1';

const DEFAULT_CONFIG: FirebaseConfigInput = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY ?? '',
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN ?? '',
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID ?? '',
  appId: import.meta.env.VITE_FIREBASE_APP_ID ?? '',
};

const MODE_LABELS: Record<InferenceMode, { title: string; subtitle: string }> = {
  [InferenceMode.PREFER_ON_DEVICE]: {
    title: 'Prefer On-Device',
    subtitle: 'Runs Chrome Gemini Nano locally first; falls back to Cloud Gemini automatically.',
  },
  [InferenceMode.ONLY_ON_DEVICE]: {
    title: 'Only On-Device',
    subtitle: 'Strict zero-egress mode. Fails closed if local Gemini Nano is unavailable.',
  },
  [InferenceMode.PREFER_IN_CLOUD]: {
    title: 'Prefer In-Cloud',
    subtitle: 'Uses Cloud Gemini on redacted text first; falls back on-device if offline.',
  },
  [InferenceMode.ONLY_IN_CLOUD]: {
    title: 'Only In-Cloud',
    subtitle: 'Routes redacted text strictly to Cloud Gemini.',
  },
};

export function App() {
  const [docText, setDocText] = useState(SAMPLE_DOCUMENTS[0].content);
  const [selectedSampleId, setSelectedSampleId] = useState(SAMPLE_DOCUMENTS[0].id);
  const [mode, setMode] = useState<InferenceMode>(InferenceMode.PREFER_ON_DEVICE);
  const [cloudModel, setCloudModel] = useState('gemini-3.5-flash');
  const [deviceStatus, setDeviceStatus] = useState<OnDeviceStatus>('unavailable');
  const [showConfig, setShowConfig] = useState(false);
  const [config, setConfig] = useState<FirebaseConfigInput>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) return { ...DEFAULT_CONFIG, ...JSON.parse(saved) };
    } catch {
      // Ignore storage errors
    }
    return DEFAULT_CONFIG;
  });

  const [running, setRunning] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<HybridAuditResponse | null>(null);
  const [history, setHistory] = useState<HybridAuditResponse['telemetry'][]>([]);

  useEffect(() => {
    void probeChromeOnDeviceStatus().then(setDeviceStatus);
  }, []);

  const saveConfig = (next: FirebaseConfigInput) => {
    setConfig(next);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Ignore storage errors
    }
  };

  const handleSelectSample = (id: string) => {
    const found = SAMPLE_DOCUMENTS.find((s) => s.id === id);
    if (!found) return;
    setSelectedSampleId(id);
    setDocText(found.content);
    setError(null);
  };

  const handleRun = async () => {
    if (!docText.trim()) return;
    setRunning(true);
    setError(null);
    try {
      const res = await runHybridAudit({
        rawDocument: docText,
        mode,
        cloudModel,
        firebaseConfig: config,
      });
      setResult(res);
      setHistory((prev) => [res.telemetry, ...prev].slice(0, 6));
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setRunning(false);
    }
  };

  const liveReady = isFirebaseConfigured(config);

  return (
    <div className="shell">
      <header className="topbar">
        <div className="brand">
          <ShieldCheck className="brand-icon" size={24} />
          <div>
            <h1>EdgeVault</h1>
            <p className="subtitle">Privacy-First Hybrid AI Contract &amp; Invoice Auditor</p>
          </div>
        </div>

        <div className="status-strip">
          <span className={`pill ${deviceStatus === 'available' ? 'pill-green' : 'pill-amber'}`}>
            <Cpu size={14} />
            Chrome Gemini Nano: {deviceStatus}
          </span>
          <span className={`pill ${liveReady ? 'pill-green' : 'pill-slate'}`}>
            <Cloud size={14} />
            {liveReady ? `Firebase Live (${config.projectId})` : 'Preview Mode (Add Firebase Key)'}
          </span>
          <button
            type="button"
            className="btn-secondary"
            onClick={() => setShowConfig((v) => !v)}
          >
            <Settings size={15} />
            Firebase Config
          </button>
        </div>
      </header>

      {showConfig && (
        <section className="card config-panel">
          <div className="card-header">
            <h2>Firebase AI Logic Configuration (Stored Locally in Browser)</h2>
            <span className="hint">Free Spark plan + Gemini Developer API via GoogleAIBackend</span>
          </div>
          <div className="config-grid">
            <label>
              <span>API Key</span>
              <input
                type="password"
                placeholder="AIza..."
                value={config.apiKey}
                onChange={(e) => saveConfig({ ...config, apiKey: e.target.value })}
              />
            </label>
            <label>
              <span>Project ID</span>
              <input
                type="text"
                placeholder="my-hybrid-ai-project"
                value={config.projectId}
                onChange={(e) => saveConfig({ ...config, projectId: e.target.value })}
              />
            </label>
            <label>
              <span>App ID</span>
              <input
                type="text"
                placeholder="1:123456:web:abcdef"
                value={config.appId}
                onChange={(e) => saveConfig({ ...config, appId: e.target.value })}
              />
            </label>
            <label>
              <span>Cloud Fallback Model</span>
              <input
                type="text"
                value={cloudModel}
                onChange={(e) => setCloudModel(e.target.value)}
              />
            </label>
          </div>
        </section>
      )}

      <main className="grid">
        <section className="card">
          <div className="card-header">
            <h2>
              <FileText size={18} /> 1. Raw Document (Local Only)
            </h2>
            <div className="sample-tabs">
              {SAMPLE_DOCUMENTS.map((s) => (
                <button
                  key={s.id}
                  type="button"
                  className={selectedSampleId === s.id ? 'tab active' : 'tab'}
                  onClick={() => handleSelectSample(s.id)}
                >
                  {s.category}
                </button>
              ))}
            </div>
          </div>

          <textarea
            className="doc-input"
            rows={13}
            value={docText}
            onChange={(e) => setDocText(e.target.value)}
            placeholder="Paste an invoice, NDA, or freelance contract..."
          />

          <div className="controls">
            <div className="mode-grid">
              {(Object.keys(MODE_LABELS) as InferenceMode[]).map((m) => (
                <button
                  key={m}
                  type="button"
                  className={mode === m ? 'mode-btn active' : 'mode-btn'}
                  onClick={() => setMode(m)}
                >
                  <strong>{MODE_LABELS[m].title}</strong>
                  <span>{MODE_LABELS[m].subtitle}</span>
                </button>
              ))}
            </div>

            <button
              type="button"
              className="btn-primary"
              disabled={running || !docText.trim()}
              onClick={handleRun}
            >
              <Play size={16} />
              {running ? 'Running Hybrid Audit...' : 'Run 2-Stage Hybrid Audit'}
            </button>
          </div>

          {error && (
            <div className="alert-error">
              <AlertTriangle size={16} />
              <span>{error}</span>
            </div>
          )}
        </section>

        <section className="card">
          <div className="card-header">
            <h2>
              <Lock size={18} /> 2. Stage 1 Privacy Shield &amp; Stage 2 Risk Brief
            </h2>
            {result && (
              <span
                className={`pill ${
                  result.telemetry.actualSource === InferenceSource.ON_DEVICE
                    ? 'pill-green'
                    : result.telemetry.actualSource === InferenceSource.IN_CLOUD
                    ? 'pill-blue'
                    : 'pill-amber'
                }`}
              >
                Source: {result.telemetry.actualSource} · {result.telemetry.latencyMs}ms
              </span>
            )}
          </div>

          {!result ? (
            <div className="empty-state">
              <Activity size={28} />
              <p>
                Click <strong>Run 2-Stage Hybrid Audit</strong> to scrub PII locally first and route
                only redacted clauses through Firebase AI Logic (<code>InferenceMode</code>).
              </p>
            </div>
          ) : (
            <div className="results-stack">
              <div className="telemetry-bar">
                <div>
                  <small>PII Scrubbed Locally</small>
                  <strong>{result.telemetry.redactedCount} items</strong>
                </div>
                <div>
                  <small>Raw Bytes Kept Local</small>
                  <strong>{result.telemetry.rawBytesKeptLocal} B</strong>
                </div>
                <div>
                  <small>Bytes Sent to Cloud</small>
                  <strong>{result.telemetry.cloudBytesSent} B</strong>
                </div>
                <div>
                  <small>Overall Risk</small>
                  <strong className={`risk-${result.report.overallRisk.toLowerCase()}`}>
                    {result.report.overallRisk}
                  </strong>
                </div>
              </div>

              <div className="subbox">
                <h3>Sanitized Payload (Zero Raw PII)</h3>
                <pre className="redacted-pre">{result.redaction.sanitizedText}</pre>
              </div>

              <div className="subbox">
                <h3>Executive Summary</h3>
                <p>{result.report.summary}</p>
                {result.report.mathCheck && (
                  <p className="math-check">Math Check: {result.report.mathCheck}</p>
                )}
              </div>

              <div className="findings">
                {result.report.findings.map((f, idx) => (
                  <article key={`${f.title}-${idx}`} className={`finding finding-${f.severity.toLowerCase()}`}>
                    <div className="finding-head">
                      <span className={`badge badge-${f.severity.toLowerCase()}`}>{f.severity}</span>
                      <strong>{f.title}</strong>
                    </div>
                    <p>{f.detail}</p>
                    <p className="rec">
                      <CheckCircle2 size={14} /> {f.recommendation}
                    </p>
                  </article>
                ))}
              </div>

              {history.length > 0 && (
                <div className="subbox">
                  <h3>Recent Routing Telemetry</h3>
                  <ul className="telemetry-list">
                    {history.map((h, i) => (
                      <li key={`${h.timestamp}-${i}`}>
                        <code>{h.requestedMode}</code> → <strong>{h.actualSource}</strong> ({h.latencyMs}
                        ms, {h.redactedCount} PII scrubbed, {h.cloudBytesSent}B cloud)
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          )}
        </section>
      </main>
    </div>
  );
}

export default App;
