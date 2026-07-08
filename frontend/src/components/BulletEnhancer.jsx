import { useState, useCallback } from "react";
import { enhanceBullets, improveBulletAlternates } from "../api/client";
import { Card, CardTitle, SectionLabel, LoadingSpinner } from "./ui";

const EXAMPLES = [
  { before: "Worked on airbags", after: "Executed validation and verification activities for occupant restraint systems, supporting functional compliance, defect resolution, and cross-functional engineering coordination." },
  { before: "Helped with DFMEA documentation", after: "Supported DFMEA development and risk assessment activities for safety-critical automotive systems, contributing to design validation and failure prevention strategies." },
  { before: "Did software validation", after: "Performed software validation and functional verification activities to ensure system reliability, compliance, and integration readiness across engineering workflows." },
  { before: "Managed team tasks", after: "Coordinated cross-functional engineering activities, task tracking, and technical issue resolution to support program milestones and deliverables." },
];

function BulletRow({ r, idx, onEdit, onDelete, onImprove, onAddToResume, improving }) {
  const [showAlts, setShowAlts] = useState(false);

  return (
    <div className="p-4 rounded-lg" style={{ background: "var(--bg-elevated)", border: "1px solid var(--border)" }}>
      {r.original && (
        <div className="flex items-start gap-2 text-xs mb-3">
          <span className="font-semibold px-2 py-0.5 rounded flex-shrink-0"
            style={{ background: "rgba(231,76,60,0.1)", color: "var(--error)", border: "1px solid rgba(231,76,60,0.18)" }}>
            Before
          </span>
          <span style={{ color: "var(--text-muted)", textDecoration: "line-through", lineHeight: 1.6 }}>{r.original}</span>
        </div>
      )}

      <div className="flex items-start gap-2">
        <span className="text-xs font-semibold px-2 py-0.5 rounded flex-shrink-0 mt-1"
          style={{ background: "rgba(46,204,113,0.1)", color: "var(--success)", border: "1px solid rgba(46,204,113,0.18)" }}>
          After
        </span>
        <textarea
          value={r.improved}
          onChange={e => onEdit(idx, e.target.value)}
          rows={2}
          className="flex-1 text-sm leading-relaxed resize-none transition-all"
          style={{ background: "transparent", border: "1px solid transparent", color: "var(--text-primary)", outline: "none", borderRadius: "6px", padding: "4px 6px" }}
          onFocus={e => e.target.style.borderColor = "var(--accent)"}
          onBlur={e => e.target.style.borderColor = "transparent"}
        />
        <div className="flex flex-col gap-1.5 flex-shrink-0">
          <button onClick={() => { onImprove(idx); setShowAlts(true); }} disabled={improving}
            className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium transition-all"
            style={{ background: "rgba(94,92,230,0.1)", color: "var(--accent2)", border: "1px solid rgba(94,92,230,0.2)", cursor: "pointer" }}
            title="Get 3 alternate rewrites">
            {improving ? <LoadingSpinner size={10} /> : (
              <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                <path d="M12 20h9"/><path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"/>
              </svg>
            )}
            {improving ? "" : "Improve"}
          </button>
          <button onClick={() => onAddToResume(r.improved)}
            className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium transition-all"
            style={{ background: "rgba(46,204,113,0.08)", color: "var(--success)", border: "1px solid rgba(46,204,113,0.18)", cursor: "pointer" }}
            title="Add to resume">
            <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/>
            </svg>
          </button>
          <button onClick={() => onDelete(idx)}
            className="flex items-center justify-center px-2.5 py-1.5 rounded-lg text-xs transition-all"
            style={{ background: "rgba(231,76,60,0.08)", border: "1px solid rgba(231,76,60,0.15)", cursor: "pointer" }}
            title="Remove">
            <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="var(--error)" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>
            </svg>
          </button>
        </div>
      </div>

      {/* Alternates panel */}
      {showAlts && r.alternates?.length > 0 && (
        <div className="mt-3 space-y-2">
          <div className="text-xs font-semibold uppercase tracking-widest" style={{ color: "var(--text-muted)" }}>
            Alternate Versions — click to use
          </div>
          {r.alternates.map((alt, ai) => (
            <button key={ai} onClick={() => { onEdit(idx, alt); setShowAlts(false); }}
              className="w-full text-left text-xs p-2.5 rounded-lg transition-all"
              style={{ background: "var(--bg-panel)", border: "1px solid var(--border)", color: "var(--text-secondary)", lineHeight: 1.6, cursor: "pointer" }}
              onMouseEnter={e => e.currentTarget.style.borderColor = "var(--accent)"}
              onMouseLeave={e => e.currentTarget.style.borderColor = "var(--border)"}>
              <span className="font-semibold mr-2" style={{ color: "var(--accent2)" }}>v{ai + 1}</span>{alt}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

export default function BulletEnhancer({ jobContext, onAddBulletsToResume }) {
  const [input, setInput]       = useState("");
  const [results, setResults]   = useState([]);
  const [loading, setLoading]   = useState(false);
  const [error, setError]       = useState("");
  const [exIdx, setExIdx]       = useState(0);
  const [improving, setImproving] = useState({});
  const [copied, setCopied]     = useState(false);

  async function handleEnhance() {
    const bullets = input.split("\n").map(b => b.trim()).filter(Boolean);
    if (!bullets.length) return;
    setLoading(true); setError("");
    try {
      const enhanced = await enhanceBullets(bullets, jobContext);
      setResults(enhanced.map(r => ({ ...r, alternates: [] })));
    } catch (e) {
      setError(e.message || "Enhancement failed. Ensure the backend is running.");
    } finally {
      setLoading(false);
    }
  }

  async function handleImproveOne(idx) {
    setImproving(p => ({ ...p, [idx]: true }));
    try {
      const alts = await improveBulletAlternates(results[idx].improved, jobContext);
      setResults(prev => prev.map((r, i) => i === idx ? { ...r, alternates: alts, improved: alts[0] || r.improved } : r));
    } catch (_) {}
    setImproving(p => ({ ...p, [idx]: false }));
  }

  async function handleRegenerateAll() {
    const bullets = results.map(r => r.original || r.improved).filter(Boolean);
    if (!bullets.length) return;
    setLoading(true);
    try {
      const enhanced = await enhanceBullets(bullets, jobContext);
      setResults(enhanced.map(r => ({ ...r, alternates: [] })));
    } catch (e) { setError(e.message); }
    finally { setLoading(false); }
  }

  function handleEdit(idx, val) {
    setResults(prev => prev.map((r, i) => i === idx ? { ...r, improved: val } : r));
  }

  function handleDelete(idx) {
    setResults(prev => prev.filter((_, i) => i !== idx));
  }

  function handleAddResult() {
    setResults(prev => [...prev, { original: "", improved: "", alternates: [] }]);
  }

  function handleCopyAll() {
    const text = results.map(r => `• ${r.improved}`).join("\n");
    navigator.clipboard.writeText(text).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  }

  function handleExportTxt() {
    const text = results.map((r, i) => `${i + 1}. ${r.improved}`).join("\n");
    const blob = new Blob([text], { type: "text/plain" });
    const url  = URL.createObjectURL(blob);
    const a    = document.createElement("a");
    a.href = url; a.download = "enhanced_bullets.txt"; a.click();
    URL.revokeObjectURL(url);
  }

  function handleAddAllToResume() {
    if (onAddBulletsToResume) {
      onAddBulletsToResume(results.map(r => r.improved).filter(Boolean));
    }
  }

  const ex = EXAMPLES[exIdx];

  return (
    <div className="space-y-5">
      <Card>
        <div className="flex items-start justify-between mb-1">
          <CardTitle>Professional Bullet Enhancement</CardTitle>
          <span className="text-xs px-2.5 py-1 rounded font-medium"
            style={{ background: "var(--bg-elevated)", color: "var(--text-muted)", border: "1px solid var(--border)" }}>
            Unlimited Bullets
          </span>
        </div>
        <p className="text-sm mb-5" style={{ color: "var(--text-muted)" }}>
          Paste any number of bullet points — one per line. Every bullet is rewritten as a complete
          professional engineering statement with action verbs and domain depth.
        </p>

        {/* Example carousel */}
        <div className="mb-5 p-4 rounded-lg" style={{ background: "var(--bg-elevated)", border: "1px solid var(--border)" }}>
          <div className="flex items-center justify-between mb-3">
            <SectionLabel>Example Transformation</SectionLabel>
            <div className="flex gap-1">
              {EXAMPLES.map((_, i) => (
                <button key={i} onClick={() => setExIdx(i)}
                  style={{ width: 6, height: 6, borderRadius: "50%", padding: 0, border: "none", cursor: "pointer",
                    background: i === exIdx ? "var(--accent)" : "var(--border)" }} />
              ))}
            </div>
          </div>
          <div className="space-y-2.5">
            <div className="flex items-start gap-3 text-xs">
              <span className="font-semibold px-2 py-0.5 rounded flex-shrink-0"
                style={{ background: "rgba(231,76,60,0.1)", color: "var(--error)", border: "1px solid rgba(231,76,60,0.18)" }}>Before</span>
              <span style={{ color: "var(--text-muted)", textDecoration: "line-through", lineHeight: 1.6 }}>{ex.before}</span>
            </div>
            <div className="flex items-start gap-3 text-xs">
              <span className="font-semibold px-2 py-0.5 rounded flex-shrink-0"
                style={{ background: "rgba(46,204,113,0.1)", color: "var(--success)", border: "1px solid rgba(46,204,113,0.18)" }}>After</span>
              <span style={{ color: "var(--text-secondary)", lineHeight: 1.6 }}>{ex.after}</span>
            </div>
          </div>
        </div>

        <div className="space-y-2 mb-4">
          <label className="text-xs font-semibold uppercase tracking-widest" style={{ color: "var(--text-muted)" }}>
            Your Bullet Points (one per line — unlimited)
          </label>
          <textarea
            value={input}
            onChange={e => setInput(e.target.value)}
            placeholder={"Worked on airbag testing\nHelped with DFMEA documentation\nDid software validation\nManaged team tasks\n...paste as many as needed"}
            rows={6}
            className="w-full resize-none text-sm leading-relaxed transition-all"
            style={{ background: "var(--bg-elevated)", border: "1px solid var(--border)", borderRadius: "10px",
              padding: "12px 14px", color: "var(--text-primary)", outline: "none" }}
            onFocus={e => e.target.style.borderColor = "var(--accent)"}
            onBlur={e => e.target.style.borderColor = "var(--border)"}
          />
          <div className="text-xs" style={{ color: "var(--text-muted)" }}>
            {input.split("\n").filter(l => l.trim()).length} bullet{input.split("\n").filter(l => l.trim()).length !== 1 ? "s" : ""} detected
          </div>
        </div>

        <button onClick={handleEnhance} disabled={loading || !input.trim()}
          className="w-full font-semibold text-sm transition-all duration-200"
          style={{
            background: (!loading && input.trim()) ? "var(--accent)" : "var(--bg-elevated)",
            color: (!loading && input.trim()) ? "#fff" : "var(--text-muted)",
            borderRadius: "10px", padding: "12px", border: "none",
            cursor: (!loading && input.trim()) ? "pointer" : "not-allowed",
            boxShadow: (!loading && input.trim()) ? "0 4px 18px rgba(94,92,230,0.25)" : "none",
          }}>
          {loading ? (
            <span className="flex items-center justify-center gap-2">
              <LoadingSpinner size={13} /> Enhancing {input.split("\n").filter(l => l.trim()).length} bullets...
            </span>
          ) : "Enhance All Bullets Professionally"}
        </button>

        {error && (
          <div className="mt-3 p-3 rounded-lg text-xs"
            style={{ background: "rgba(231,76,60,0.07)", border: "1px solid rgba(231,76,60,0.18)", color: "var(--error)" }}>
            {error}
          </div>
        )}
      </Card>

      {results.length > 0 && (
        <Card>
          <div className="flex items-center justify-between mb-1">
            <CardTitle>Enhanced Results — {results.length} bullet{results.length !== 1 ? "s" : ""}</CardTitle>
            <button onClick={handleAddResult}
              className="flex items-center gap-1.5 text-xs font-medium px-3 py-1.5 rounded-lg transition-all"
              style={{ background: "var(--bg-elevated)", color: "var(--text-secondary)", border: "1px solid var(--border)", cursor: "pointer" }}>
              <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                <line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/>
              </svg>
              Add Bullet
            </button>
          </div>
          <p className="text-xs mb-4" style={{ color: "var(--text-muted)" }}>
            Click <strong>Improve</strong> on any bullet to get 3 alternate professional versions. Edit inline. Delete instantly.
          </p>

          {/* Bulk action bar */}
          <div className="flex flex-wrap gap-2 mb-4 p-3 rounded-lg" style={{ background: "var(--bg-elevated)", border: "1px solid var(--border)" }}>
            <button onClick={handleCopyAll}
              className="flex items-center gap-1.5 text-xs font-medium px-3 py-2 rounded-lg transition-all"
              style={{ background: copied ? "rgba(46,204,113,0.12)" : "var(--bg-panel)", color: copied ? "var(--success)" : "var(--text-secondary)", border: `1px solid ${copied ? "rgba(46,204,113,0.3)" : "var(--border)"}`, cursor: "pointer" }}>
              <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                <rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>
              </svg>
              {copied ? "Copied!" : "Copy All"}
            </button>

            <button onClick={handleAddAllToResume} disabled={!onAddBulletsToResume}
              className="flex items-center gap-1.5 text-xs font-medium px-3 py-2 rounded-lg transition-all"
              style={{ background: "rgba(94,92,230,0.08)", color: "var(--accent2)", border: "1px solid rgba(94,92,230,0.2)", cursor: onAddBulletsToResume ? "pointer" : "not-allowed", opacity: onAddBulletsToResume ? 1 : 0.5 }}>
              <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/>
                <line x1="12" y1="18" x2="12" y2="12"/><line x1="9" y1="15" x2="15" y2="15"/>
              </svg>
              Add All to Resume
            </button>

            <button onClick={handleRegenerateAll} disabled={loading}
              className="flex items-center gap-1.5 text-xs font-medium px-3 py-2 rounded-lg transition-all"
              style={{ background: "var(--bg-panel)", color: "var(--text-secondary)", border: "1px solid var(--border)", cursor: "pointer" }}>
              {loading ? <LoadingSpinner size={10} /> : (
                <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                  <polyline points="23 4 23 10 17 10"/><polyline points="1 20 1 14 7 14"/>
                  <path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15"/>
                </svg>
              )}
              Regenerate All
            </button>

            <button onClick={handleExportTxt}
              className="flex items-center gap-1.5 text-xs font-medium px-3 py-2 rounded-lg transition-all"
              style={{ background: "var(--bg-panel)", color: "var(--text-secondary)", border: "1px solid var(--border)", cursor: "pointer" }}>
              <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/>
                <polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/>
              </svg>
              Export .txt
            </button>
          </div>

          <div className="space-y-3">
            {results.map((r, i) => (
              <BulletRow key={i} r={r} idx={i}
                onEdit={handleEdit}
                onDelete={handleDelete}
                onImprove={handleImproveOne}
                onAddToResume={bullet => {
                  if (onAddBulletsToResume) onAddBulletsToResume([bullet]);
                }}
                improving={!!improving[i]}
              />
            ))}
          </div>
        </Card>
      )}
    </div>
  );
}
