import { useState, useEffect, useRef } from "react";
import { Card, CardTitle, SectionLabel, AnimatedBar, LoadingSpinner } from "./ui";
import { reconstructResume, getDownloadUrl, fetchTemplates } from "../api/client";

// ── Reconstruction Mode Definitions ───────────────────────────────
const MODES = [
  {
    id: "full_reconstruction",
    label: "Full Reconstruction",
    shortDesc: "Every section rebuilt",
    tooltip: "Completely rebuilds resume structure and language for executive-level recruiter presentation.",
    icon: (
      <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        <polyline points="23 4 23 10 17 10"/><polyline points="1 20 1 14 7 14"/>
        <path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15"/>
      </svg>
    ),
    defaultOn: true,
    lockable: false,
  },
  {
    id: "role_targeted",
    label: "Role-Targeted",
    shortDesc: "Aligned to your target",
    tooltip: "Aligns experience and technical positioning to the target role requirements.",
    icon: (
      <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        <circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="6"/><circle cx="12" cy="12" r="2"/>
      </svg>
    ),
    defaultOn: true,
    lockable: false,
  },
  {
    id: "fact_preserved",
    label: "Fact-Preserved",
    shortDesc: "Real experience kept",
    tooltip: "Ensures factual integrity — never invents companies, certifications, projects, or experience.",
    icon: (
      <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>
      </svg>
    ),
    defaultOn: true,
    lockable: true, // always on, cannot be disabled
  },
  {
    id: "recruiter_validated",
    label: "Recruiter-Validated",
    shortDesc: "Quality checked",
    tooltip: "Applies recruiter-grade review — grammar, ATS formatting, keyword placement, executive presentation.",
    icon: (
      <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        <polyline points="20 6 9 17 4 12"/>
      </svg>
    ),
    defaultOn: true,
    lockable: false,
  },
];

const ADVANCED_DEFAULTS = {
  ats_strength:        "high",
  recruiter_tone:      "professional",
  executive_tone:      "moderate",
  technical_depth:     "deep",
  leadership_emphasis: "moderate",
  domain_specialization: "auto",
};

// ── Mode Card ──────────────────────────────────────────────────────
function ModeCard({ mode, active, onToggle }) {
  const [hovered, setHovered] = useState(false);
  const [tipVisible, setTipVisible] = useState(false);
  const tipTimer = useRef(null);

  function handleMouseEnter() {
    setHovered(true);
    tipTimer.current = setTimeout(() => setTipVisible(true), 320);
  }
  function handleMouseLeave() {
    setHovered(false);
    clearTimeout(tipTimer.current);
    setTipVisible(false);
  }

  const isLocked = mode.lockable;

  return (
    <div style={{ position: "relative" }}
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}>
      <button
        onClick={() => !isLocked && onToggle(mode.id)}
        style={{
          width: "100%",
          padding: "14px 14px 12px",
          borderRadius: "10px",
          border: active
            ? "1px solid rgba(192,192,192,0.45)"
            : "1px solid rgba(192,192,192,0.12)",
          background: active
            ? "rgba(192,192,192,0.07)"
            : "var(--bg-elevated)",
          cursor: isLocked ? "default" : "pointer",
          textAlign: "left",
          transition: "all 0.18s ease",
          boxShadow: active
            ? "0 0 0 1px rgba(192,192,192,0.18), 0 4px 20px rgba(0,0,0,0.35)"
            : hovered
            ? "0 4px 16px rgba(0,0,0,0.4)"
            : "none",
          transform: hovered && !active ? "translateY(-1px)" : "none",
          position: "relative",
          overflow: "hidden",
        }}>

        {/* Subtle top accent line when active */}
        {active && (
          <div style={{
            position: "absolute", top: 0, left: 0, right: 0, height: "1px",
            background: "linear-gradient(90deg, transparent, rgba(192,192,192,0.5), transparent)",
          }} />
        )}

        <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", marginBottom: "8px" }}>
          <div style={{
            color: active ? "var(--text-primary)" : "var(--text-muted)",
            transition: "color 0.18s",
          }}>
            {mode.icon}
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: "5px" }}>
            {isLocked && (
              <svg width="9" height="9" viewBox="0 0 24 24" fill="none" stroke="var(--text-muted)" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                <rect x="3" y="11" width="18" height="11" rx="2" ry="2"/>
                <path d="M7 11V7a5 5 0 0 1 10 0v4"/>
              </svg>
            )}
            {/* Executive checkmark */}
            <div style={{
              width: 16, height: 16, borderRadius: "3px",
              border: active ? "1px solid rgba(192,192,192,0.5)" : "1px solid rgba(192,192,192,0.2)",
              background: active ? "rgba(192,192,192,0.15)" : "transparent",
              display: "flex", alignItems: "center", justifyContent: "center",
              transition: "all 0.18s",
              flexShrink: 0,
            }}>
              {active && (
                <svg width="9" height="9" viewBox="0 0 24 24" fill="none" stroke="var(--text-primary)" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                  <polyline points="20 6 9 17 4 12"/>
                </svg>
              )}
            </div>
          </div>
        </div>

        <div style={{
          fontSize: "11px", fontWeight: 600, letterSpacing: "0.06em",
          textTransform: "uppercase",
          color: active ? "var(--text-primary)" : "var(--text-secondary)",
          marginBottom: "3px", transition: "color 0.18s",
        }}>
          {mode.label}
        </div>
        <div style={{
          fontSize: "10px", color: "var(--text-muted)",
          letterSpacing: "0.02em", lineHeight: 1.4,
        }}>
          {mode.shortDesc}
        </div>
      </button>

      {/* Professional tooltip */}
      {tipVisible && (
        <div style={{
          position: "absolute", bottom: "calc(100% + 8px)", left: "50%",
          transform: "translateX(-50%)",
          background: "var(--bg-surface)",
          border: "1px solid rgba(192,192,192,0.2)",
          borderRadius: "6px", padding: "8px 12px",
          fontSize: "11px", lineHeight: 1.5,
          color: "var(--text-secondary)",
          whiteSpace: "nowrap", maxWidth: "240px",
          whiteSpaceCollapse: "collapse",
          boxShadow: "0 8px 24px rgba(0,0,0,0.5)",
          zIndex: 20, pointerEvents: "none",
          animation: "fadeInUp 0.15s ease forwards",
        }}>
          <div style={{ fontWeight: 600, fontSize: "10px", letterSpacing: "0.08em", textTransform: "uppercase", color: "var(--text-primary)", marginBottom: "4px" }}>
            {mode.label}
          </div>
          {mode.tooltip}
          {/* Arrow */}
          <div style={{
            position: "absolute", bottom: "-5px", left: "50%", transform: "translateX(-50%)",
            width: 8, height: 8, background: "var(--bg-surface)",
            border: "1px solid rgba(192,192,192,0.2)",
            borderTop: "none", borderLeft: "none",
            transform: "translateX(-50%) rotate(45deg)",
          }} />
        </div>
      )}
    </div>
  );
}

// ── Strategy Preview Strip ─────────────────────────────────────────
function StrategyPreview({ activeModes, advanced }) {
  const labels = {
    full_reconstruction: "Full Rebuild",
    role_targeted:       "Role-Targeted",
    fact_preserved:      "Fact-Preserved",
    recruiter_validated: "Recruiter-Validated",
  };
  const active = MODES.filter(m => activeModes[m.id]);
  if (!active.length) return null;

  const strategyText = [
    activeModes.full_reconstruction && "rebuilding all sections",
    activeModes.role_targeted && "aligning to target role",
    activeModes.fact_preserved && "preserving factual integrity",
    activeModes.recruiter_validated && "applying recruiter-grade validation",
  ].filter(Boolean).join(" · ");

  return (
    <div style={{
      padding: "10px 14px",
      borderRadius: "8px",
      background: "rgba(192,192,192,0.04)",
      border: "1px solid rgba(192,192,192,0.12)",
      display: "flex", alignItems: "center", gap: "10px", flexWrap: "wrap",
    }}>
      <span style={{ fontSize: "9px", fontWeight: 600, letterSpacing: "0.12em", textTransform: "uppercase", color: "var(--text-muted)", flexShrink: 0 }}>
        Strategy
      </span>
      <div style={{ display: "flex", gap: "5px", flexWrap: "wrap", flex: 1 }}>
        {active.map(m => (
          <span key={m.id} style={{
            fontSize: "10px", fontWeight: 500, padding: "2px 8px", borderRadius: "3px",
            background: "rgba(192,192,192,0.08)", border: "1px solid rgba(192,192,192,0.18)",
            color: "var(--text-secondary)", letterSpacing: "0.04em",
          }}>
            {labels[m.id]}
          </span>
        ))}
      </div>
      <span style={{ fontSize: "10px", color: "var(--text-muted)", fontStyle: "italic" }}>
        {strategyText}
      </span>
    </div>
  );
}

// ── Advanced Settings Panel ────────────────────────────────────────
function AdvancedSettings({ settings, onChange }) {
  const [open, setOpen] = useState(false);

  const OPTIONS = {
    ats_strength:          { label: "ATS Optimisation Strength",  choices: ["standard", "high", "maximum"] },
    recruiter_tone:        { label: "Recruiter Tone",              choices: ["concise", "professional", "executive"] },
    executive_tone:        { label: "Executive Tone",             choices: ["minimal", "moderate", "strong"] },
    technical_depth:       { label: "Technical Depth",            choices: ["surface", "balanced", "deep"] },
    leadership_emphasis:   { label: "Leadership Emphasis",        choices: ["minimal", "moderate", "prominent"] },
    domain_specialization: { label: "Domain Specialisation",      choices: ["auto", "automotive", "cybersecurity", "ai_ml", "systems"] },
  };

  return (
    <div style={{ borderRadius: "8px", border: "1px solid rgba(192,192,192,0.1)", overflow: "hidden" }}>
      <button
        onClick={() => setOpen(v => !v)}
        style={{
          width: "100%", padding: "10px 14px",
          background: "var(--bg-elevated)",
          border: "none", cursor: "pointer",
          display: "flex", alignItems: "center", justifyContent: "space-between",
        }}>
        <span style={{ fontSize: "10px", fontWeight: 600, letterSpacing: "0.1em", textTransform: "uppercase", color: "var(--text-muted)" }}>
          Advanced Reconstruction Settings
        </span>
        <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="var(--text-muted)" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"
          style={{ transform: open ? "rotate(180deg)" : "none", transition: "transform 0.2s" }}>
          <polyline points="6 9 12 15 18 9"/>
        </svg>
      </button>

      {open && (
        <div style={{
          padding: "14px", background: "var(--bg-panel)",
          display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px",
          borderTop: "1px solid rgba(192,192,192,0.08)",
        }}>
          {Object.entries(OPTIONS).map(([key, { label, choices }]) => (
            <div key={key} style={{ display: "flex", flexDirection: "column", gap: "5px" }}>
              <label style={{ fontSize: "9px", fontWeight: 600, letterSpacing: "0.1em", textTransform: "uppercase", color: "var(--text-muted)" }}>
                {label}
              </label>
              <div style={{ display: "flex", gap: "4px" }}>
                {choices.map(c => (
                  <button key={c} onClick={() => onChange(key, c)}
                    style={{
                      flex: 1, padding: "4px 6px", borderRadius: "4px",
                      fontSize: "10px", fontWeight: 500, cursor: "pointer",
                      letterSpacing: "0.02em", transition: "all 0.15s",
                      background: settings[key] === c ? "rgba(192,192,192,0.12)" : "transparent",
                      border: `1px solid ${settings[key] === c ? "rgba(192,192,192,0.35)" : "rgba(192,192,192,0.1)"}`,
                      color: settings[key] === c ? "var(--text-primary)" : "var(--text-muted)",
                    }}>
                    {c}
                  </button>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function TemplateSelector({ templates, selected, onSelect }) {
  return (
    <div>
      <SectionLabel>Export Template</SectionLabel>
      <div className="grid grid-cols-2 md:grid-cols-3 gap-2">
        {templates.map(t => (
          <button key={t.id} onClick={() => onSelect(t.id)}
            className="text-left px-3 py-2 rounded-lg text-xs font-medium transition-all"
            style={{
              background: selected === t.id ? "rgba(94,92,230,0.12)" : "var(--bg-elevated)",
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

function ScoreDelta({ label, before, after }) {
  const diff  = Number((after - before).toFixed(1));
  const color = diff > 0 ? "var(--success)" : diff < 0 ? "var(--error)" : "var(--warning)";
  return (
    <div className="p-3 rounded-lg" style={{ background: "var(--bg-elevated)", border: "1px solid var(--border)" }}>
      <div className="text-xs mb-2" style={{ color: "var(--text-muted)" }}>{label}</div>
      <div className="flex items-center justify-between gap-2">
        <span className="font-semibold text-sm" style={{ color: "var(--text-secondary)" }}>{before}</span>
        <span className="text-xs font-bold px-2 py-0.5 rounded"
          style={{ background: `${color}15`, color, border: `1px solid ${color}30` }}>
          {diff > 0 ? "+" : ""}{diff}
        </span>
        <span className="font-bold text-sm" style={{ color: "var(--text-primary)" }}>{after}</span>
      </div>
    </div>
  );
}

function ValidationLayer({ validation }) {
  if (!validation) return null;
  const { quality_score, issues, passed } = validation;
  const color = passed ? "var(--success)" : "var(--warning)";
  return (
    <div className="p-4 rounded-lg" style={{
      background: passed ? "rgba(46,204,113,0.05)" : "rgba(245,176,65,0.05)",
      border: `1px solid ${passed ? "rgba(46,204,113,0.18)" : "rgba(245,176,65,0.18)"}`,
    }}>
      <div className="flex items-center justify-between mb-3">
        <span className="text-sm font-semibold" style={{ color }}>
          {passed ? "Recruiter-Grade Quality Validated" : "Quality Review Recommended"}
        </span>
        <span className="text-xs font-bold px-2 py-0.5 rounded"
          style={{ background: `${color}15`, color, border: `1px solid ${color}25` }}>
          {quality_score}/100
        </span>
      </div>
      <AnimatedBar pct={quality_score} color={color} />
      {issues.length > 0 && (
        <div className="mt-3 space-y-1">
          {issues.map((issue, i) => (
            <div key={i} className="flex items-start gap-2 text-xs" style={{ color: "var(--text-secondary)" }}>
              <span style={{ color: "var(--warning)", flexShrink: 0 }}>—</span>
              {issue}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// ── CRUD Resume Editor ─────────────────────────────────────────────
function ResumeEditor({ text, jobContext, onChange }) {
  const [bullets, setBullets] = useState(() =>
    text.split("\n").filter(l => l.trim().startsWith("-")).map(l => l.trim().replace(/^-\s*/, ""))
  );
  const [improving, setImproving] = useState({});
  const [newBullet, setNewBullet] = useState("");

  // Sync bullets from parent text when text prop changes externally
  const [prevText, setPrevText] = useState(text);
  if (text !== prevText) {
    const parsed = text.split("\n").filter(l => l.trim().startsWith("-")).map(l => l.trim().replace(/^-\s*/, ""));
    setBullets(parsed);
    setPrevText(text);
  }

  function updateParent(updated) {
    setBullets(updated);
    // Rebuild text preserving non-bullet lines, replacing bullet block
    const nonBullets = text.split("\n").filter(l => !l.trim().startsWith("-"));
    const newText = [...nonBullets, ...updated.map(b => `- ${b}`)].join("\n");
    onChange(newText);
  }

  async function handleImprove(idx) {
    setImproving(p => ({ ...p, [idx]: true }));
    try {
      const { improveBulletAlternates } = await import("../api/client");
      const alts = await improveBulletAlternates(bullets[idx], jobContext);
      const updated = [...bullets];
      updated[idx] = (alts[0] || bullets[idx]).replace(/^[-•]\s*/, "");
      updateParent(updated);
    } catch (_) {}
    setImproving(p => ({ ...p, [idx]: false }));
  }

  function handleEdit(idx, val) {
    const updated = [...bullets];
    updated[idx] = val;
    updateParent(updated);
  }

  function handleDelete(idx) {
    updateParent(bullets.filter((_, i) => i !== idx));
  }

  function handleAdd() {
    if (!newBullet.trim()) return;
    updateParent([...bullets, newBullet.trim()]);
    setNewBullet("");
  }

  if (!bullets.length) return null;

  return (
    <div className="space-y-3">
      <SectionLabel>Edit Bullets — Inline CRUD</SectionLabel>
      <div className="space-y-2">
        {bullets.map((b, i) => (
          <div key={i} className="flex items-start gap-2">
            <span className="text-xs mt-2.5 flex-shrink-0" style={{ color: "var(--text-muted)" }}>—</span>
            <input
              value={b}
              onChange={e => handleEdit(i, e.target.value)}
              className="flex-1 text-xs py-2 px-3 rounded-lg transition-all"
              style={{
                background: "var(--bg-elevated)", border: "1px solid var(--border)",
                color: "var(--text-primary)", outline: "none",
              }}
              onFocus={e => e.target.style.borderColor = "var(--accent)"}
              onBlur={e => e.target.style.borderColor = "var(--border)"}
            />
            <button onClick={() => handleImprove(i)} disabled={improving[i]}
              className="flex items-center gap-1 px-2.5 py-2 rounded-lg text-xs font-medium flex-shrink-0 transition-all"
              style={{
                background: "rgba(94,92,230,0.1)", color: "var(--accent2)",
                border: "1px solid rgba(94,92,230,0.2)", cursor: "pointer",
              }}
              title="Improve this bullet professionally">
              {improving[i] ? <LoadingSpinner size={10} /> : (
                <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M12 20h9"/><path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"/>
                </svg>
              )}
              {improving[i] ? "" : "Improve"}
            </button>
            <button onClick={() => handleDelete(i)}
              className="flex items-center justify-center w-8 h-8 rounded-lg flex-shrink-0 transition-all"
              style={{ background: "rgba(231,76,60,0.08)", border: "1px solid rgba(231,76,60,0.15)", cursor: "pointer" }}
              title="Remove bullet">
              <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="var(--error)" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                <line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>
              </svg>
            </button>
          </div>
        ))}
      </div>
      {/* Add new bullet */}
      <div className="flex gap-2 mt-3">
        <input
          value={newBullet}
          onChange={e => setNewBullet(e.target.value)}
          onKeyDown={e => e.key === "Enter" && handleAdd()}
          placeholder="Add a new bullet point..."
          className="flex-1 text-xs py-2 px-3 rounded-lg transition-all"
          style={{
            background: "var(--bg-elevated)", border: "1px solid var(--border)",
            color: "var(--text-primary)", outline: "none",
          }}
          onFocus={e => e.target.style.borderColor = "var(--accent)"}
          onBlur={e => e.target.style.borderColor = "var(--border)"}
        />
        <button onClick={handleAdd}
          className="flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium flex-shrink-0"
          style={{ background: "var(--accent)", color: "#fff", border: "none", cursor: "pointer" }}>
          <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
            <line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/>
          </svg>
          Add
        </button>
      </div>
    </div>
  );
}

function ResumeTextPane({ label, text, score, scoreColor, badge, jobContext, editable, onTextChange }) {
  const [editMode, setEditMode] = useState(false);

  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-center justify-between">
        <span className="text-xs font-semibold uppercase tracking-widest" style={{ color: "var(--text-muted)" }}>
          {label}
        </span>
        <div className="flex items-center gap-2">
          {badge && (
            <span className="text-xs px-2 py-0.5 rounded font-medium"
              style={{ background: "rgba(94,92,230,0.1)", color: "var(--accent2)", border: "1px solid rgba(94,92,230,0.18)" }}>
              {badge}
            </span>
          )}
          <span className="text-xs font-bold px-2 py-0.5 rounded"
            style={{ background: `${scoreColor}15`, color: scoreColor, border: `1px solid ${scoreColor}30` }}>
            ATS {score}
          </span>
          {editable && (
            <button onClick={() => setEditMode(v => !v)}
              className="text-xs px-2 py-0.5 rounded font-medium transition-all"
              style={{
                background: editMode ? "rgba(94,92,230,0.15)" : "var(--bg-elevated)",
                color: editMode ? "var(--accent2)" : "var(--text-muted)",
                border: `1px solid ${editMode ? "var(--accent)" : "var(--border)"}`,
                cursor: "pointer",
              }}>
              {editMode ? "Preview" : "Edit"}
            </button>
          )}
        </div>
      </div>

      {editable && editMode ? (
        <div className="rounded-lg p-4" style={{ background: "var(--bg-elevated)", border: "1px solid var(--border)" }}>
          <ResumeEditor text={text} jobContext={jobContext} onChange={onTextChange} />
        </div>
      ) : (
        <div className="rounded-lg p-4 text-xs leading-relaxed overflow-y-auto"
          style={{
            background: "var(--bg-elevated)", border: "1px solid var(--border)",
            maxHeight: "480px", color: "var(--text-secondary)",
            whiteSpace: "pre-wrap", fontFamily: "ui-monospace, monospace", lineHeight: "1.7",
          }}>
          {text}
        </div>
      )}
    </div>
  );
}

// ── Main ───────────────────────────────────────────────────────────
export default function ReconstructPanel({ file, jd, mode, targetRole, domainOverride, extraBullets = [] }) {
  const [result, setResult]           = useState(null);
  const [loading, setLoading]         = useState(false);
  const [error, setError]             = useState("");
  const [view, setView]               = useState("comparison");
  const [templates, setTemplates]     = useState([]);
  const [templateId, setTemplateId]   = useState("modern_ats_professional");
  const [editedText, setEditedText]   = useState("");
  const prevExtraLen = useState(0);

  // Reconstruction mode state
  const [activeModes, setActiveModes] = useState(() =>
    Object.fromEntries(MODES.map(m => [m.id, m.defaultOn]))
  );
  const [advanced, setAdvanced] = useState(ADVANCED_DEFAULTS);

  function toggleMode(id) {
    setActiveModes(prev => ({ ...prev, [id]: !prev[id] }));
  }
  function updateAdvanced(key, val) {
    setAdvanced(prev => ({ ...prev, [key]: val }));
  }

  useEffect(() => {
    fetchTemplates().then(list => { if (list.length) setTemplates(list); });
  }, []);

  // Append bullets pushed from BulletEnhancer into the live reconstructed text
  useEffect(() => {
    if (!extraBullets.length) return;
    const newBullets = extraBullets.slice(prevExtraLen[0]);
    if (!newBullets.length) return;
    prevExtraLen[0] = extraBullets.length;
    if (!editedText) return;
    setEditedText(prev => prev + "\n" + newBullets.map(b => `- ${b}`).join("\n"));
  }, [extraBullets.length]); // eslint-disable-line react-hooks/exhaustive-deps

  async function handleReconstruct() {
    if (!file || !jd.trim()) return;
    setLoading(true);
    setError("");
    setResult(null);
    try {
      const data = await reconstructResume(
        file, jd, mode, targetRole, domainOverride,
        activeModes, advanced
      );
      setResult(data);
      setEditedText(data.reconstructed_text);
      setView("comparison");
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

  const canRun    = !!file && jd.trim().length > 0 && !loading;
  const scoreGain = result ? result.final_score - result.original_score : 0;
  const oemReady  = result?.final_score >= 85;

  return (
    <div className="space-y-5">

      {/* Control */}
      <Card>
        <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", marginBottom: "4px" }}>
          <CardTitle>Resume Reconstruction Engine</CardTitle>
          <span style={{
            fontSize: "9px", fontWeight: 600, letterSpacing: "0.1em", textTransform: "uppercase",
            padding: "3px 8px", borderRadius: "3px",
            background: "var(--bg-elevated)", color: "var(--text-muted)", border: "1px solid var(--border)",
          }}>
            Interactive Workspace
          </span>
        </div>
        <p style={{ fontSize: "12px", marginBottom: "20px", lineHeight: 1.7, color: "var(--text-muted)" }}>
          Select reconstruction modes, combine strategies, and configure advanced settings before running.
          Fact-Preserved is always active to ensure factual integrity.
        </p>

        {/* Mode Cards */}
        <SectionLabel>Reconstruction Modes — Select to Enable</SectionLabel>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(2, 1fr)", gap: "10px", marginBottom: "14px" }}
          className="md:grid-cols-4">
          {MODES.map(m => (
            <ModeCard key={m.id} mode={m} active={activeModes[m.id]} onToggle={toggleMode} />
          ))}
        </div>

        {/* Strategy Preview */}
        <div style={{ marginBottom: "14px" }}>
          <StrategyPreview activeModes={activeModes} advanced={advanced} />
        </div>

        {/* Advanced Settings */}
        <div style={{ marginBottom: "20px" }}>
          <AdvancedSettings settings={advanced} onChange={updateAdvanced} />
        </div>

        {templates.length > 0 && (
          <div className="mb-5">
            <TemplateSelector templates={templates} selected={templateId} onSelect={setTemplateId} />
          </div>
        )}

        <div className="flex flex-wrap gap-3">
          <button onClick={handleReconstruct} disabled={!canRun}
            className="flex items-center gap-2 font-semibold text-sm px-6 py-2.5 transition-all duration-200"
            style={{
              background: canRun ? "var(--accent)" : "var(--bg-elevated)",
              color: canRun ? "#fff" : "var(--text-muted)",
              borderRadius: "10px", border: "none",
              cursor: canRun ? "pointer" : "not-allowed",
              boxShadow: canRun ? "0 4px 18px rgba(94,92,230,0.3)" : "none",
            }}
            onMouseEnter={e => { if (canRun) e.currentTarget.style.transform = "translateY(-1px)"; }}
            onMouseLeave={e => { e.currentTarget.style.transform = "translateY(0)"; }}>
            {loading ? <><LoadingSpinner size={13} /> Reconstructing...</> : (
              <>
                <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                  <polyline points="23 4 23 10 17 10"/><polyline points="1 20 1 14 7 14"/>
                  <path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15"/>
                </svg>
                Reconstruct Resume
              </>
            )}
          </button>

          {result && [
            { fmt: "pdf",  label: "Download PDF",  color: "var(--success)", border: "rgba(46,204,113,0.25)", bg: "rgba(46,204,113,0.08)" },
            { fmt: "docx", label: "Download DOCX", color: "var(--accent2)", border: "rgba(94,92,230,0.25)",  bg: "rgba(94,92,230,0.08)" },
          ].map(({ fmt, label, color, border, bg }) => (
            <button key={fmt} onClick={() => handleDownload(fmt)}
              className="flex items-center gap-2 font-semibold text-sm px-5 py-2.5 transition-all"
              style={{ background: bg, color, border: `1px solid ${border}`, borderRadius: "10px", cursor: "pointer" }}
              onMouseEnter={e => { e.currentTarget.style.transform = "translateY(-1px)"; }}
              onMouseLeave={e => { e.currentTarget.style.transform = "translateY(0)"; }}>
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/>
                <polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/>
              </svg>
              {label}
            </button>
          ))}
        </div>

        {error && (
          <div className="mt-4 p-3 rounded-lg text-sm"
            style={{ background: "rgba(231,76,60,0.07)", border: "1px solid rgba(231,76,60,0.18)", color: "var(--error)" }}>
            {error}
          </div>
        )}
      </Card>

      {loading && (
        <div className="space-y-3 fade-in">
          {[1, 2].map(i => <div key={i} className="skeleton h-36" style={{ borderRadius: "14px" }} />)}
        </div>
      )}

      {result && !loading && (
        <>
          {/* Summary */}
          <Card>
            <div className="flex items-start justify-between mb-4">
              <CardTitle>Reconstruction Complete</CardTitle>
              <div className="flex flex-wrap gap-2">
                <span className="text-xs px-2.5 py-1 rounded font-medium capitalize"
                  style={{ background: "var(--bg-elevated)", color: "var(--text-secondary)", border: "1px solid var(--border)" }}>
                  {result.mode === "fresher" ? "Fresher Mode" : "Experienced Mode"}
                </span>
                {result.domain_detected && (
                  <span className="text-xs px-2.5 py-1 rounded font-medium capitalize"
                    style={{ background: "rgba(94,92,230,0.1)", color: "var(--accent2)", border: "1px solid rgba(94,92,230,0.18)" }}>
                    {result.domain_detected.replace(/_/g, " ")}
                  </span>
                )}
                {result.target_role && (
                  <span className="text-xs px-2.5 py-1 rounded font-medium"
                    style={{ background: "var(--bg-elevated)", color: "var(--text-muted)", border: "1px solid var(--border)" }}>
                    {result.target_role}
                  </span>
                )}
              </div>
            </div>

            {oemReady && (
              <div className="mb-4 p-3 rounded-lg flex items-center gap-2"
                style={{ background: "rgba(46,204,113,0.07)", border: "1px solid rgba(46,204,113,0.2)" }}>
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="var(--success)" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                  <polyline points="20 6 9 17 4 12"/>
                </svg>
                <span className="text-sm font-semibold" style={{ color: "var(--success)" }}>
                  OEM / Tier-1 ready — ATS {result.final_score} · Export-ready
                </span>
              </div>
            )}

            <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-4">
              {[
                { label: "Original ATS",       value: result.original_score,                                    color: "var(--warning)" },
                { label: "Reconstructed ATS",  value: result.final_score,                                       color: "var(--success)" },
                { label: "Score Improvement",  value: scoreGain >= 0 ? `+${scoreGain}` : scoreGain,             color: scoreGain >= 0 ? "var(--success)" : "var(--error)" },
                { label: "Keywords Integrated",value: result.keywords_integrated?.length ?? 0,                  color: "var(--accent2)" },
              ].map(({ label, value, color }) => (
                <div key={label} className="text-center px-3 py-3 rounded-lg"
                  style={{ background: "var(--bg-elevated)", border: "1px solid var(--border)" }}>
                  <div className="font-bold text-xl" style={{ color }}>{value}</div>
                  <div className="text-xs mt-1" style={{ color: "var(--text-muted)" }}>{label}</div>
                </div>
              ))}
            </div>

            <div className="grid grid-cols-2 md:grid-cols-3 gap-3 mb-4">
              <ScoreDelta label="Overall ATS"         before={result.original_score}                              after={result.final_score} />
              <ScoreDelta label="Semantic Alignment"  before={result.original_breakdown?.semantic_similarity ?? 0} after={result.final_breakdown?.semantic_similarity ?? 0} />
              <ScoreDelta label="Keyword Coverage"    before={result.original_breakdown?.keyword_overlap ?? 0}    after={result.final_breakdown?.keyword_overlap ?? 0} />
              <ScoreDelta label="Domain Terminology"  before={result.original_breakdown?.domain_keywords ?? 0}    after={result.final_breakdown?.domain_keywords ?? 0} />
              <ScoreDelta label="Action Verb Quality" before={result.original_breakdown?.action_verbs ?? 0}       after={result.final_breakdown?.action_verbs ?? 0} />
              <ScoreDelta label="Formatting"          before={result.original_breakdown?.formatting ?? 0}         after={result.final_breakdown?.formatting ?? 0} />
            </div>

            {result.keywords_integrated?.length > 0 && (
              <div className="mb-4">
                <SectionLabel>Keywords Naturally Integrated ({result.keywords_integrated.length})</SectionLabel>
                <div className="flex flex-wrap gap-1.5">
                  {result.keywords_integrated.slice(0, 28).map(k => (
                    <span key={k} className="text-xs px-2 py-0.5 rounded font-medium"
                      style={{ background: "rgba(46,204,113,0.08)", color: "var(--success)", border: "1px solid rgba(46,204,113,0.18)" }}>
                      {k}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {result.validation && (
              <div className="mt-4">
                <SectionLabel>Recruiter-Grade Validation</SectionLabel>
                <ValidationLayer validation={result.validation} />
              </div>
            )}
          </Card>

          {/* Comparison */}
          <Card>
            <div className="flex items-center justify-between mb-4">
              <CardTitle>Resume Comparison</CardTitle>
              <div className="flex gap-1 p-1 rounded-lg" style={{ background: "var(--bg-elevated)" }}>
                {[
                  { id: "comparison",    label: "Side by Side" },
                  { id: "original",      label: "Original" },
                  { id: "reconstructed", label: "Reconstructed" },
                ].map(t => (
                  <button key={t.id} onClick={() => setView(t.id)}
                    className="px-3 py-1.5 text-xs font-semibold rounded-md transition-all"
                    style={{
                      background: view === t.id ? "var(--accent)" : "transparent",
                      color: view === t.id ? "#fff" : "var(--text-muted)",
                      border: "none", cursor: "pointer",
                    }}>
                    {t.label}
                  </button>
                ))}
              </div>
            </div>

            {view === "comparison" && (
              <div className="grid md:grid-cols-2 gap-4">
                <ResumeTextPane label="Original" text={result.original_text}
                  score={result.original_score} scoreColor="var(--warning)" />
                <ResumeTextPane label="Reconstructed" text={editedText}
                  score={result.final_score} scoreColor="var(--success)" badge="Rebuilt"
                  editable jobContext={jd} onTextChange={setEditedText} />
              </div>
            )}
            {view === "original" && (
              <ResumeTextPane label="Original" text={result.original_text}
                score={result.original_score} scoreColor="var(--warning)" />
            )}
            {view === "reconstructed" && (
              <ResumeTextPane label="Reconstructed" text={editedText}
                score={result.final_score} scoreColor="var(--success)" badge="Rebuilt"
                editable jobContext={jd} onTextChange={setEditedText} />
            )}
          </Card>
        </>
      )}
    </div>
  );
}
