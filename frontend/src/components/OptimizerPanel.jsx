import { useState, useEffect } from "react";
import { Card, CardTitle, SectionLabel, LoadingSpinner } from "./ui";
import { optimizeResume, getDownloadUrl, fetchTemplates } from "../api/client";

function TemplateSelector({ templates, selected, onSelect }) {
  return (
    <div>
      <SectionLabel>Resume Template</SectionLabel>
      <div className="grid grid-cols-2 md:grid-cols-3 gap-2">
        {templates.map(t => (
          <button key={t.id} onClick={() => onSelect(t.id)}
            className="text-left px-3 py-2.5 rounded-xl text-xs font-medium transition-all duration-150"
            style={{
              background: selected === t.id ? "rgba(94,92,230,0.15)" : "var(--bg-elevated)",
              border: `1px solid ${selected === t.id ? "var(--accent)" : "var(--border)"}`,
              color: selected === t.id ? "var(--accent2)" : "var(--text-secondary)",
              cursor: "pointer",
            }}>
            {t.name}
          </button>
        ))}
      </div>
    </div>
  );
}

function DiffStat({ label, before, after }) {
  const diff   = Number((after - before).toFixed(1));
  const improved = diff > 0;
  return (
    <div className="p-3 rounded-xl" style={{ background: "var(--bg-elevated)", border: "1px solid var(--border)" }}>
      <div className="text-xs mb-2" style={{ color: "var(--text-muted)" }}>{label}</div>
      <div className="flex items-center justify-between">
        <span className="font-semibold text-sm" style={{ color: "var(--text-secondary)" }}>{before}</span>
        <span className="text-xs font-bold px-2 py-0.5 rounded-full" style={{
          background: improved ? "rgba(46,204,113,0.12)" : diff < 0 ? "rgba(231,76,60,0.12)" : "rgba(245,176,65,0.12)",
          color: improved ? "var(--success)" : diff < 0 ? "var(--error)" : "var(--warning)",
        }}>
          {improved ? "+" : ""}{diff}
        </span>
        <span className="font-semibold text-sm" style={{ color: "var(--text-primary)" }}>{after}</span>
      </div>
    </div>
  );
}

// Score history sparkline
function ScoreHistory({ history }) {
  if (!history || history.length < 2) return null;
  const max = 100, min = 0;
  const w = 280, h = 48;
  const pts = history.map((s, i) => {
    const x = (i / (history.length - 1)) * w;
    const y = h - ((s - min) / (max - min)) * h;
    return `${x},${y}`;
  }).join(" ");

  return (
    <div>
      <SectionLabel>Score Progression ({history.length} passes)</SectionLabel>
      <div className="flex items-end gap-3">
        <svg width={w} height={h} style={{ overflow: "visible" }}>
          <polyline points={pts} fill="none" stroke="var(--accent2)" strokeWidth="2" strokeLinejoin="round" />
          {history.map((s, i) => {
            const x = (i / (history.length - 1)) * w;
            const y = h - ((s - min) / (max - min)) * h;
            return (
              <g key={i}>
                <circle cx={x} cy={y} r="4" fill="var(--accent)" />
                <text x={x} y={y - 8} textAnchor="middle" fontSize="9" fill="var(--text-muted)">{s}</text>
              </g>
            );
          })}
        </svg>
      </div>
    </div>
  );
}

export default function OptimizerPanel({ file, jd }) {
  const [result, setResult]         = useState(null);
  const [loading, setLoading]       = useState(false);
  const [error, setError]           = useState("");
  const [activeTab, setActiveTab]   = useState("comparison");
  const [templates, setTemplates]   = useState([]);
  const [templateId, setTemplateId] = useState("modern_ats_professional");
  const [showLog, setShowLog]       = useState(false);

  useEffect(() => {
    fetchTemplates().then(list => { if (list.length) setTemplates(list); });
  }, []);

  async function handleOptimize() {
    if (!file || !jd.trim()) return;
    setLoading(true);
    setError("");
    try {
      const data = await optimizeResume(file, jd);
      setResult(data);
      setActiveTab("comparison");
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }

  function handleDownload(fmt) {
    if (!result) return;
    window.open(getDownloadUrl(fmt, result.cache_key, result.candidate_name, templateId), "_blank");
  }

  const canOptimize    = !!file && jd.trim().length > 0 && !loading;
  const scoreGain      = result ? result.optimized_score - result.original_score : 0;
  const targetReached  = result?.optimized_score >= 95;

  return (
    <div className="space-y-6">

      {/* ── Control card ── */}
      <Card>
        <CardTitle>AI Resume Optimizer</CardTitle>
        <p className="text-sm mb-5" style={{ color: "var(--text-muted)" }}>
          Iterative optimization engine — runs up to 4 passes targeting the weakest ATS dimension
          each time until ATS (Applicant Tracking System Compatibility) score reaches 95 or above.
          Factual content is always preserved.
        </p>

        {templates.length > 0 && (
          <div className="mb-6">
            <TemplateSelector templates={templates} selected={templateId} onSelect={setTemplateId} />
          </div>
        )}

        <div className="flex flex-wrap gap-3">
          <button onClick={handleOptimize} disabled={!canOptimize}
            className="flex items-center gap-2 font-semibold text-sm px-6 py-3 transition-all duration-200"
            style={{
              background: canOptimize ? "var(--accent)" : "var(--bg-elevated)",
              color: canOptimize ? "#fff" : "var(--text-muted)",
              borderRadius: "14px", border: "none",
              cursor: canOptimize ? "pointer" : "not-allowed",
              boxShadow: canOptimize ? "0 6px 24px rgba(94,92,230,0.25)" : "none",
            }}
            onMouseEnter={e => { if (canOptimize) e.currentTarget.style.transform = "translateY(-1px)"; }}
            onMouseLeave={e => { e.currentTarget.style.transform = "translateY(0)"; }}>
            {loading ? <><LoadingSpinner size={14} /> Optimizing (iterative)...</> : (
              <>
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M12 20h9"/><path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"/>
                </svg>
                Optimize Resume
              </>
            )}
          </button>

          {result && [
            { fmt: "pdf",  label: "Download PDF",  bg: "rgba(46,204,113,0.1)",  color: "var(--success)", border: "rgba(46,204,113,0.25)" },
            { fmt: "docx", label: "Download DOCX", bg: "rgba(110,124,251,0.1)", color: "var(--accent2)", border: "rgba(110,124,251,0.25)" },
          ].map(({ fmt, label, bg, color, border }) => (
            <button key={fmt} onClick={() => handleDownload(fmt)}
              className="flex items-center gap-2 font-semibold text-sm px-5 py-3 transition-all duration-200"
              style={{ background: bg, color, border: `1px solid ${border}`, borderRadius: "14px", cursor: "pointer" }}>
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/>
                <polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/>
              </svg>
              {label}
            </button>
          ))}
        </div>

        {error && (
          <div className="mt-4 p-3 rounded-xl text-sm"
            style={{ background: "rgba(231,76,60,0.08)", border: "1px solid rgba(231,76,60,0.2)", color: "var(--error)" }}>
            {error}
          </div>
        )}
      </Card>

      {/* ── Results ── */}
      {result && (
        <>
          {/* Improvement summary */}
          <Card>
            <div className="flex items-center justify-between mb-4">
              <CardTitle>Optimization Improvement Summary</CardTitle>
              {result.domain_detected && (
                <span className="text-xs px-3 py-1 rounded-full font-medium capitalize"
                  style={{ background: "rgba(94,92,230,0.12)", color: "var(--accent2)", border: "1px solid rgba(94,92,230,0.2)" }}>
                  {result.domain_detected.replace(/_/g, " ")}
                </span>
              )}
            </div>

            {/* Target reached banner */}
            {targetReached && (
              <div className="mb-4 p-3 rounded-xl flex items-center gap-3"
                style={{ background: "rgba(46,204,113,0.1)", border: "1px solid rgba(46,204,113,0.3)" }}>
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="var(--success)" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                  <polyline points="20 6 9 17 4 12"/>
                </svg>
                <span className="text-sm font-semibold" style={{ color: "var(--success)" }}>
                  Target ATS score of 95+ achieved — resume is OEM/Tier-1 ready
                </span>
              </div>
            )}

            {/* Iteration metadata */}
            <div className="flex gap-4 mb-4">
              {[
                { label: "Passes Run",    value: result.iterations ?? 1 },
                { label: "Original ATS",  value: result.original_score },
                { label: "Final ATS",     value: result.optimized_score },
                { label: "Keywords Added",value: result.keywords_added?.length ?? 0 },
              ].map(({ label, value }) => (
                <div key={label} className="text-center px-4 py-2 rounded-xl flex-1"
                  style={{ background: "var(--bg-elevated)", border: "1px solid var(--border)" }}>
                  <div className="font-bold text-base" style={{ color: "var(--text-primary)" }}>{value}</div>
                  <div className="text-xs mt-0.5" style={{ color: "var(--text-muted)" }}>{label}</div>
                </div>
              ))}
            </div>

            {/* Score history sparkline */}
            {result.score_history && result.score_history.length > 1 && (
              <div className="mb-4 p-4 rounded-xl" style={{ background: "var(--bg-elevated)", border: "1px solid var(--border)" }}>
                <ScoreHistory history={result.score_history} />
              </div>
            )}

            {/* Improvement items */}
            <div className="space-y-1.5 mb-5">
              {result.improvement_summary.map((item, i) => (
                <div key={i} className="flex items-start gap-2 text-sm" style={{ color: "var(--text-secondary)" }}>
                  <span style={{ color: "var(--success)", fontWeight: 700, flexShrink: 0 }}>+</span>
                  {item}
                </div>
              ))}
            </div>

            {/* 6-dimension diff grid */}
            <div className="grid grid-cols-2 md:grid-cols-3 gap-3 mb-5">
              <DiffStat label="ATS (Applicant Tracking System Compatibility)" before={result.original_score} after={result.optimized_score} />
              <DiffStat label="Semantic Alignment" before={result.original_breakdown.semantic_similarity} after={result.optimized_breakdown.semantic_similarity} />
              <DiffStat label="Keyword Coverage" before={result.original_breakdown.keyword_overlap} after={result.optimized_breakdown.keyword_overlap} />
              <DiffStat label="Domain Terminology" before={result.original_breakdown.domain_keywords ?? 0} after={result.optimized_breakdown.domain_keywords ?? 0} />
              <DiffStat label="Action Verb Quality" before={result.original_breakdown.action_verbs ?? 0} after={result.optimized_breakdown.action_verbs ?? 0} />
              <DiffStat label="Formatting Compliance" before={result.original_breakdown.formatting} after={result.optimized_breakdown.formatting} />
            </div>

            {/* Keywords added */}
            {result.keywords_added?.length > 0 && (
              <div className="mb-4">
                <SectionLabel>Keywords Integrated ({result.keywords_added.length})</SectionLabel>
                <div className="flex flex-wrap gap-2">
                  {result.keywords_added.slice(0, 24).map(k => (
                    <span key={k} className="text-xs px-2 py-0.5 rounded-full font-medium"
                      style={{ background: "rgba(46,204,113,0.1)", color: "var(--success)", border: "1px solid rgba(46,204,113,0.2)" }}>
                      + {k}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {scoreGain > 0 && (
              <div className="p-3 rounded-xl flex items-center gap-3"
                style={{ background: "rgba(46,204,113,0.07)", border: "1px solid rgba(46,204,113,0.2)" }}>
                <span className="text-xl font-bold" style={{ color: "var(--success)" }}>+{scoreGain}</span>
                <span className="text-sm" style={{ color: "var(--text-secondary)" }}>
                  ATS (Applicant Tracking System Compatibility) score improvement
                </span>
              </div>
            )}

            {/* Iteration log toggle */}
            {result.improvement_log?.length > 0 && (
              <div className="mt-4">
                <button onClick={() => setShowLog(v => !v)}
                  className="text-xs font-medium flex items-center gap-1"
                  style={{ color: "var(--text-muted)", background: "none", border: "none", cursor: "pointer" }}>
                  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"
                    style={{ transform: showLog ? "rotate(90deg)" : "rotate(0)", transition: "transform 0.2s" }}>
                    <polyline points="9 18 15 12 9 6"/>
                  </svg>
                  {showLog ? "Hide" : "Show"} iteration log
                </button>
                {showLog && (
                  <div className="mt-2 p-3 rounded-xl text-xs space-y-1"
                    style={{ background: "var(--bg-elevated)", border: "1px solid var(--border)", fontFamily: "monospace" }}>
                    {result.improvement_log.map((line, i) => (
                      <div key={i} style={{ color: line.startsWith("  →") ? "var(--success)" : "var(--text-muted)" }}>
                        {line}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </Card>

          {/* Side-by-side comparison */}
          <Card>
            <div className="flex items-center justify-between mb-4">
              <CardTitle>Resume Comparison</CardTitle>
              <div className="flex gap-1 p-1 rounded-xl" style={{ background: "var(--bg-elevated)" }}>
                {["comparison", "original", "optimized"].map(t => (
                  <button key={t} onClick={() => setActiveTab(t)}
                    className="px-3 py-1.5 text-xs font-semibold rounded-lg transition-all capitalize"
                    style={{
                      background: activeTab === t ? "var(--accent)" : "transparent",
                      color: activeTab === t ? "#fff" : "var(--text-muted)",
                      border: "none", cursor: "pointer",
                    }}>
                    {t}
                  </button>
                ))}
              </div>
            </div>

            {activeTab === "comparison" && (
              <div className="grid md:grid-cols-2 gap-4">
                {[
                  { label: "Original Resume",  text: result.original_text,  score: result.original_score,  color: "var(--warning)" },
                  { label: "Optimized Resume", text: result.optimized_text, score: result.optimized_score, color: "var(--success)" },
                ].map(({ label, text, score, color }) => (
                  <div key={label}>
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-xs font-semibold uppercase tracking-widest" style={{ color: "var(--text-muted)" }}>{label}</span>
                      <span className="text-xs font-bold px-2 py-0.5 rounded-full"
                        style={{ background: `${color}18`, color, border: `1px solid ${color}35` }}>
                        ATS {score}
                      </span>
                    </div>
                    <div className="rounded-xl p-4 text-xs leading-relaxed overflow-y-auto"
                      style={{ background: "var(--bg-elevated)", border: "1px solid var(--border)", maxHeight: "420px", color: "var(--text-secondary)", whiteSpace: "pre-wrap", fontFamily: "monospace" }}>
                      {text}
                    </div>
                  </div>
                ))}
              </div>
            )}

            {activeTab !== "comparison" && (
              <div className="rounded-xl p-4 text-xs leading-relaxed overflow-y-auto"
                style={{ background: "var(--bg-elevated)", border: "1px solid var(--border)", maxHeight: "520px", color: "var(--text-secondary)", whiteSpace: "pre-wrap", fontFamily: "monospace" }}>
                {activeTab === "original" ? result.original_text : result.optimized_text}
              </div>
            )}
          </Card>
        </>
      )}
    </div>
  );
}
