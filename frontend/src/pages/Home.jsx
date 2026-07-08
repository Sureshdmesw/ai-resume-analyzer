import { useState } from "react";
import ResumeUpload from "../components/ResumeUpload";
import ScoreDashboard from "../components/ScoreDashboard";
import BulletEnhancer from "../components/BulletEnhancer";
import ReconstructPanel from "../components/ReconstructPanel";
import { analyzeResume } from "../api/client";
import { LoadingSpinner } from "../components/ui";

const DOMAINS = [
  { id: "auto",                label: "Auto-Detect" },
  { id: "automotive_safety",   label: "Automotive Safety" },
  { id: "cybersecurity",       label: "Cybersecurity" },
  { id: "ai_ml",               label: "AI / ML" },
  { id: "systems_engineering", label: "Systems Engineering" },
  { id: "generic",             label: "General Engineering" },
];

const MAIN_TABS = ["Analysis", "Reconstruct Resume", "Bullet Enhancer"];

// ── Shared input style ─────────────────────────────────────────────
const inputStyle = {
  background: "var(--bg-elevated)",
  border: "1px solid var(--border-silver)",
  borderRadius: "8px",
  padding: "10px 14px",
  color: "var(--text-primary)",
  outline: "none",
  fontSize: "13px",
  width: "100%",
  transition: "border-color 0.15s",
};

function ModeSelector({ mode, onMode }) {
  return (
    <div style={{ display: "flex", gap: "8px" }}>
      {[
        { id: "experienced", label: "Experienced Professional" },
        { id: "fresher",     label: "Fresher / New Graduate" },
      ].map(m => (
        <button key={m.id} onClick={() => onMode(m.id)}
          style={{
            flex: 1, padding: "9px 16px",
            borderRadius: "8px", fontSize: "12px", fontWeight: 500,
            letterSpacing: "0.02em", cursor: "pointer",
            transition: "all 0.15s",
            background: mode === m.id ? "var(--bg-elevated)" : "transparent",
            border: `1px solid ${mode === m.id ? "var(--silver)" : "var(--border-silver)"}`,
            color: mode === m.id ? "var(--text-primary)" : "var(--text-muted)",
          }}>
          {m.label}
        </button>
      ))}
    </div>
  );
}

function TargetRoleInput({ value, onChange }) {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
      <label style={{ fontSize: "10px", fontWeight: 600, letterSpacing: "0.1em", textTransform: "uppercase", color: "var(--text-muted)" }}>
        Target Role
      </label>
      <input
        value={value}
        onChange={e => onChange(e.target.value)}
        placeholder="e.g. Functional Safety Engineer, AI Engineer"
        style={inputStyle}
        onFocus={e => e.target.style.borderColor = "var(--silver)"}
        onBlur={e => e.target.style.borderColor = "var(--border-silver)"}
      />
    </div>
  );
}

function DomainSelector({ value, onChange }) {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
      <label style={{ fontSize: "10px", fontWeight: 600, letterSpacing: "0.1em", textTransform: "uppercase", color: "var(--text-muted)" }}>
        Industry Domain
      </label>
      <div style={{ display: "flex", flexWrap: "wrap", gap: "6px" }}>
        {DOMAINS.map(d => (
          <button key={d.id} onClick={() => onChange(d.id)}
            style={{
              padding: "6px 12px", borderRadius: "4px",
              fontSize: "11px", fontWeight: 500, cursor: "pointer",
              letterSpacing: "0.02em", transition: "all 0.15s",
              background: value === d.id ? "var(--bg-elevated)" : "transparent",
              border: `1px solid ${value === d.id ? "var(--silver)" : "var(--border-silver)"}`,
              color: value === d.id ? "var(--text-primary)" : "var(--text-muted)",
            }}>
            {d.label}
          </button>
        ))}
      </div>
    </div>
  );
}

// ── Tab bar ────────────────────────────────────────────────────────
function TabBar({ tabs, active, onTab }) {
  return (
    <div style={{
      display: "flex", gap: "2px", padding: "4px",
      background: "var(--bg-surface)",
      border: "1px solid var(--border-silver)",
      borderRadius: "8px", width: "fit-content",
    }}>
      {tabs.map(tab => (
        <button key={tab} onClick={() => onTab(tab)}
          style={{
            padding: "7px 18px", fontSize: "12px", fontWeight: 500,
            borderRadius: "6px", border: "none", cursor: "pointer",
            letterSpacing: "0.03em", transition: "all 0.15s",
            background: active === tab ? "var(--titanium)" : "transparent",
            color: active === tab ? "var(--text-primary)" : "var(--text-muted)",
          }}>
          {tab}
        </button>
      ))}
    </div>
  );
}

// ── Primary action button ──────────────────────────────────────────
function PrimaryButton({ onClick, disabled, loading, children }) {
  return (
    <button onClick={onClick} disabled={disabled}
      style={{
        display: "flex", alignItems: "center", gap: "8px",
        padding: "10px 28px", borderRadius: "8px", border: "none",
        fontSize: "12px", fontWeight: 600, letterSpacing: "0.06em",
        textTransform: "uppercase", cursor: disabled ? "not-allowed" : "pointer",
        background: disabled ? "var(--bg-elevated)" : "var(--silver)",
        color: disabled ? "var(--text-muted)" : "#0B0B0B",
        transition: "all 0.15s", minWidth: "160px", justifyContent: "center",
      }}
      onMouseEnter={e => { if (!disabled) e.currentTarget.style.background = "var(--platinum)"; }}
      onMouseLeave={e => { if (!disabled) e.currentTarget.style.background = "var(--silver)"; }}>
      {loading ? <><LoadingSpinner size={13} /> Processing...</> : children}
    </button>
  );
}

function SecondaryButton({ onClick, children }) {
  return (
    <button onClick={onClick}
      style={{
        display: "flex", alignItems: "center", gap: "8px",
        padding: "10px 20px", borderRadius: "8px",
        border: "1px solid var(--border-silver)",
        fontSize: "12px", fontWeight: 500, letterSpacing: "0.04em",
        cursor: "pointer", background: "transparent",
        color: "var(--text-secondary)", transition: "all 0.15s",
      }}
      onMouseEnter={e => { e.currentTarget.style.borderColor = "var(--silver)"; e.currentTarget.style.color = "var(--text-primary)"; }}
      onMouseLeave={e => { e.currentTarget.style.borderColor = "var(--border-silver)"; e.currentTarget.style.color = "var(--text-secondary)"; }}>
      {children}
    </button>
  );
}

export default function Home() {
  const [file, setFile]             = useState(null);
  const [jd, setJd]                 = useState("");
  const [mode, setMode]             = useState("experienced");
  const [targetRole, setTargetRole] = useState("");
  const [domain, setDomain]         = useState("auto");
  const [result, setResult]         = useState(null);
  const [loading, setLoading]       = useState(false);
  const [error, setError]           = useState("");
  const [theme, setTheme]           = useState("dark");
  const [activeTab, setActiveTab]   = useState("Analysis");
  const [extraBullets, setExtraBullets] = useState([]);

  // Bullets added from BulletEnhancer flow into the reconstructed resume
  function handleAddBulletsToResume(bullets) {
    setExtraBullets(prev => [...prev, ...bullets]);
    setActiveTab("Reconstruct Resume");
    document.getElementById("results-section")?.scrollIntoView({ behavior: "smooth" });
  }

  async function handleAnalyze() {
    if (!file || !jd.trim()) return;
    setLoading(true); setError(""); setResult(null);
    try {
      const data = await analyzeResume(file, jd);
      setResult(data); setActiveTab("Analysis");
      setTimeout(() => document.getElementById("results-section")?.scrollIntoView({ behavior: "smooth" }), 100);
    } catch (e) { setError(e.message); }
    finally { setLoading(false); }
  }

  function toggleTheme() {
    const next = theme === "dark" ? "light" : "dark";
    setTheme(next);
    document.documentElement.classList.toggle("light", next === "light");
  }

  const canAnalyze = !!file && jd.trim().length > 0 && !loading;

  return (
    <div style={{ background: "var(--bg-primary)", minHeight: "100vh", color: "var(--text-primary)" }}>

      {/* ── Header ── */}
      <header style={{
        background: "var(--bg-surface)",
        borderBottom: "1px solid var(--border-silver)",
        position: "sticky", top: 0, zIndex: 50,
      }}>
        <div style={{ maxWidth: "1280px", margin: "0 auto", padding: "0 40px", height: "56px", display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          {/* Brand */}
          <div style={{ display: "flex", alignItems: "center", gap: "14px" }}>
            {/* REP logo — hexagon + circuit node mark */}
            <svg width="36" height="36" viewBox="0 0 36 36" fill="none" xmlns="http://www.w3.org/2000/svg" style={{ flexShrink: 0 }}>
              {/* Hexagon shell */}
              <polygon
                points="18,2 32,10 32,26 18,34 4,26 4,10"
                fill="none"
                stroke="var(--silver)"
                strokeWidth="1.2"
                strokeLinejoin="round"
              />
              {/* Inner accent hexagon */}
              <polygon
                points="18,7 27,12 27,24 18,29 9,24 9,12"
                fill="var(--bg-elevated)"
                stroke="rgba(192,192,192,0.18)"
                strokeWidth="0.8"
                strokeLinejoin="round"
              />
              {/* Stylised R letterform */}
              <path
                d="M14 13 L14 23 M14 13 L19.5 13 Q22 13 22 16 Q22 19 19.5 19 L14 19 M19.5 19 L22 23"
                stroke="var(--silver)"
                strokeWidth="1.6"
                strokeLinecap="round"
                strokeLinejoin="round"
                fill="none"
              />
              {/* Corner circuit nodes */}
              <circle cx="18" cy="2"  r="1.2" fill="var(--silver)" opacity="0.6" />
              <circle cx="32" cy="10" r="1.2" fill="var(--silver)" opacity="0.4" />
              <circle cx="32" cy="26" r="1.2" fill="var(--silver)" opacity="0.4" />
              <circle cx="18" cy="34" r="1.2" fill="var(--silver)" opacity="0.6" />
              <circle cx="4"  cy="26" r="1.2" fill="var(--silver)" opacity="0.4" />
              <circle cx="4"  cy="10" r="1.2" fill="var(--silver)" opacity="0.4" />
            </svg>
            <div>
              <div style={{ display: "flex", alignItems: "baseline", gap: "6px" }}>
                <span style={{ fontSize: "14px", fontWeight: 700, letterSpacing: "0.01em", color: "var(--text-primary)" }}>
                  REP
                </span>
                <span style={{ fontSize: "13px", fontWeight: 400, letterSpacing: "0.02em", color: "var(--text-secondary)" }}>
                  Resume Engineering Platform
                </span>
              </div>
              <div style={{ fontSize: "10px", letterSpacing: "0.1em", textTransform: "uppercase", color: "var(--text-muted)", marginTop: "2px" }}>
                AI-Powered · ATS-Safe · Recruiter-Grade
              </div>
            </div>
          </div>

          {/* Nav right */}
          <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
            <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
              {["ATS-Safe", "Recruiter-Grade", "Domain-Aware"].map(label => (
                <span key={label} style={{
                  fontSize: "10px", fontWeight: 500, letterSpacing: "0.06em",
                  textTransform: "uppercase", padding: "4px 10px", borderRadius: "3px",
                  background: "var(--bg-elevated)", border: "1px solid var(--border-silver)",
                  color: "var(--text-muted)",
                }}>
                  {label}
                </span>
              ))}
            </div>
            <button onClick={toggleTheme}
              style={{
                width: 32, height: 32, borderRadius: "6px", cursor: "pointer",
                background: "var(--bg-elevated)", border: "1px solid var(--border-silver)",
                display: "flex", alignItems: "center", justifyContent: "center",
                transition: "border-color 0.15s",
              }}
              onMouseEnter={e => e.currentTarget.style.borderColor = "var(--silver)"}
              onMouseLeave={e => e.currentTarget.style.borderColor = "var(--border-silver)"}>
              {theme === "dark" ? (
                <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="var(--text-muted)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <circle cx="12" cy="12" r="5"/>
                  <line x1="12" y1="1" x2="12" y2="3"/><line x1="12" y1="21" x2="12" y2="23"/>
                  <line x1="4.22" y1="4.22" x2="5.64" y2="5.64"/><line x1="18.36" y1="18.36" x2="19.78" y2="19.78"/>
                  <line x1="1" y1="12" x2="3" y2="12"/><line x1="21" y1="12" x2="23" y2="12"/>
                  <line x1="4.22" y1="19.78" x2="5.64" y2="18.36"/><line x1="18.36" y1="5.64" x2="19.78" y2="4.22"/>
                </svg>
              ) : (
                <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="var(--text-muted)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/>
                </svg>
              )}
            </button>
          </div>
        </div>
      </header>

      <main style={{ maxWidth: "1280px", margin: "0 auto", padding: "48px 40px", display: "flex", flexDirection: "column", gap: "32px" }}>

        {/* ── Hero ── */}
        <section className="fade-in" style={{ paddingBottom: "8px", borderBottom: "1px solid var(--border-silver)" }}>
          <div style={{ marginBottom: "6px", display: "flex", alignItems: "center", gap: "8px" }}>
            <span style={{
              fontSize: "10px", fontWeight: 600, letterSpacing: "0.12em",
              textTransform: "uppercase", color: "var(--text-muted)",
            }}>
              AI-Powered Resume Engineering
            </span>
            <span style={{ width: 4, height: 4, borderRadius: "50%", background: "var(--silver)", display: "inline-block" }} className="pulse-dot" />
          </div>
          <h1 style={{
            fontSize: "clamp(22px, 3vw, 36px)", fontWeight: 300,
            letterSpacing: "-0.02em", lineHeight: 1.2,
            color: "var(--text-primary)", marginBottom: "12px",
          }}>
            Engineer Your Resume for<br />
            <span style={{ fontWeight: 600 }}>Top Engineering &amp; Technical Roles</span>
          </h1>
          <p style={{ fontSize: "13px", color: "var(--text-muted)", maxWidth: "560px", lineHeight: 1.7, marginBottom: "16px" }}>
            A professional resume reconstruction platform — domain-aware, ATS-optimised, recruiter-approved.
            Rebuilds your resume from the ground up with engineering-grade precision and AI intelligence.
          </p>
          <div style={{ display: "flex", flexWrap: "wrap", gap: "6px" }}>
            {["BMW · Mercedes · Bosch", "Continental · ZF · Aptiv", "NVIDIA · Qualcomm", "AI/ML Startups", "Cybersecurity Firms"].map(label => (
              <span key={label} style={{
                padding: "4px 10px", borderRadius: "3px", fontSize: "11px",
                background: "var(--bg-elevated)", border: "1px solid var(--border-silver)",
                color: "var(--text-muted)", letterSpacing: "0.02em",
              }}>
                {label}
              </span>
            ))}
          </div>
        </section>

        {/* ── Configuration ── */}
        <section className="fade-in" style={{
          background: "var(--bg-panel)", border: "1px solid var(--border-silver)",
          borderRadius: "12px", padding: "24px", display: "flex", flexDirection: "column", gap: "20px",
        }}>
          <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="var(--text-muted)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="12" cy="12" r="3"/><path d="M19.07 4.93a10 10 0 0 1 0 14.14M4.93 4.93a10 10 0 0 0 0 14.14"/>
            </svg>
            <span style={{ fontSize: "10px", fontWeight: 600, letterSpacing: "0.1em", textTransform: "uppercase", color: "var(--text-muted)" }}>
              Configuration
            </span>
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
            <label style={{ fontSize: "10px", fontWeight: 600, letterSpacing: "0.1em", textTransform: "uppercase", color: "var(--text-muted)" }}>
              Experience Mode
            </label>
            <ModeSelector mode={mode} onMode={setMode} />
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "20px" }}>
            <TargetRoleInput value={targetRole} onChange={setTargetRole} />
            <DomainSelector value={domain} onChange={setDomain} />
          </div>
        </section>

        {/* ── Input ── */}
        <section className="fade-in" style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "24px" }}>
          <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
            <label style={{ fontSize: "10px", fontWeight: 600, letterSpacing: "0.1em", textTransform: "uppercase", color: "var(--text-muted)" }}>
              Resume Document
            </label>
            <ResumeUpload file={file} onFile={setFile} />
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <label style={{ fontSize: "10px", fontWeight: 600, letterSpacing: "0.1em", textTransform: "uppercase", color: "var(--text-muted)" }}>
                Job Description
              </label>
              <span style={{ fontSize: "11px", color: "var(--text-muted)" }}>{jd.length} chars</span>
            </div>
            <textarea
              value={jd}
              onChange={e => setJd(e.target.value)}
              placeholder="Paste the target job description here. The reconstruction engine uses this to align your resume to the exact role, domain, and seniority level."
              style={{
                ...inputStyle, flex: 1, minHeight: "220px",
                resize: "none", lineHeight: 1.7,
                background: "var(--bg-panel)",
              }}
              onFocus={e => e.target.style.borderColor = "var(--silver)"}
              onBlur={e => e.target.style.borderColor = "var(--border-silver)"}
            />
          </div>
        </section>

        {/* ── Actions ── */}
        <section className="fade-in" style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: "10px" }}>
          <PrimaryButton onClick={handleAnalyze} disabled={!canAnalyze} loading={loading}>
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/>
            </svg>
            Analyze Resume
          </PrimaryButton>

          {/* Bullet Enhancer is always accessible */}
          <SecondaryButton onClick={() => {
            setActiveTab("Bullet Enhancer");
            document.getElementById("results-section")?.scrollIntoView({ behavior: "smooth" });
          }}>
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <line x1="8" y1="6" x2="21" y2="6"/><line x1="8" y1="12" x2="21" y2="12"/>
              <line x1="8" y1="18" x2="21" y2="18"/><line x1="3" y1="6" x2="3.01" y2="6"/>
              <line x1="3" y1="12" x2="3.01" y2="12"/><line x1="3" y1="18" x2="3.01" y2="18"/>
            </svg>
            Enhance Bullets
          </SecondaryButton>

          {result && (
            <SecondaryButton onClick={() => { setActiveTab("Reconstruct Resume"); document.getElementById("results-section")?.scrollIntoView({ behavior: "smooth" }); }}>
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <polyline points="23 4 23 10 17 10"/><polyline points="1 20 1 14 7 14"/>
                <path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15"/>
              </svg>
              Reconstruct Resume
            </SecondaryButton>
          )}
        </section>

        {error && (
          <div className="fade-in" style={{
            padding: "12px 16px", fontSize: "12px", borderRadius: "8px",
            background: "rgba(158,90,90,0.08)", border: "1px solid rgba(158,90,90,0.2)",
            color: "var(--error)",
          }}>
            {error}
          </div>
        )}

        {loading && (
          <section style={{ display: "flex", flexDirection: "column", gap: "12px" }} className="fade-in">
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: "12px" }}>
              {[1, 2, 3].map(i => <div key={i} className="skeleton" style={{ height: "160px", borderRadius: "12px" }} />)}
            </div>
            <div className="skeleton" style={{ height: "200px", borderRadius: "12px" }} />
          </section>
        )}

        {/* Results section — always rendered so BulletEnhancer is accessible */}
        <div id="results-section" style={{ display: "flex", flexDirection: "column", gap: "20px" }} className="fade-in">
          <TabBar tabs={MAIN_TABS} active={activeTab} onTab={setActiveTab} />
          {activeTab === "Analysis" && result && !loading && <ScoreDashboard result={result} jd={jd} />}
          {activeTab === "Analysis" && !result && !loading && (
            <div style={{ padding: "40px", textAlign: "center", color: "var(--text-muted)", fontSize: "13px" }}>
              Upload a resume and paste a job description, then click Analyze Resume.
            </div>
          )}
          {activeTab === "Reconstruct Resume" && (
            <ReconstructPanel
              file={file} jd={jd} mode={mode}
              targetRole={targetRole}
              domainOverride={domain === "auto" ? null : domain}
              extraBullets={extraBullets}
            />
          )}
          {activeTab === "Bullet Enhancer" && (
            <BulletEnhancer
              jobContext={jd.slice(0, 300)}
              onAddBulletsToResume={handleAddBulletsToResume}
            />
          )}
        </div>
      </main>

      <footer style={{
        borderTop: "1px solid var(--border-silver)", marginTop: "64px",
        padding: "24px 40px", textAlign: "center",
        fontSize: "11px", letterSpacing: "0.06em", textTransform: "uppercase",
        color: "var(--text-muted)",
      }}>
        Resume Engineering Platform (REP) · AI-Powered · ATS-Safe · Recruiter-Grade Output
      </footer>
    </div>
  );
}
