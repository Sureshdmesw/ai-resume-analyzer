import { CircularProgressbar, buildStyles } from "react-circular-progressbar";
import "react-circular-progressbar/dist/styles.css";
import { useState } from "react";
import { Card, CardTitle, SectionLabel, AnimatedBar, Chip, PriorityBadge } from "./ui";
import { SkillGapCard, BenchmarkCard, StrengthWeaknessCard, LearningRoadmapCard } from "./AnalysisCards";

// ── Shared tab bar ─────────────────────────────────────────────────
function TabBar({ tabs, active, onTab }) {
  return (
    <div style={{
      display: "flex", gap: "2px", padding: "4px",
      background: "var(--bg-surface)", border: "1px solid var(--border-silver)",
      borderRadius: "8px", width: "fit-content", overflowX: "auto",
    }}>
      {tabs.map(tab => (
        <button key={tab} onClick={() => onTab(tab)}
          style={{
            padding: "7px 18px", fontSize: "11px", fontWeight: 500,
            letterSpacing: "0.04em", borderRadius: "6px", border: "none",
            cursor: "pointer", whiteSpace: "nowrap", flexShrink: 0,
            transition: "all 0.15s",
            background: active === tab ? "var(--titanium)" : "transparent",
            color: active === tab ? "var(--text-primary)" : "var(--text-muted)",
          }}>
          {tab}
        </button>
      ))}
    </div>
  );
}

function ScoreCard({ label, value, max, color }) {
  const pct = Math.round((value / max) * 100);
  return (
    <div style={{
      background: "var(--bg-elevated)", border: "1px solid var(--border-silver)",
      borderRadius: "8px", padding: "14px", textAlign: "center",
    }}>
      <div style={{ fontSize: "10px", letterSpacing: "0.08em", textTransform: "uppercase", color: "var(--text-muted)", marginBottom: "6px" }}>{label}</div>
      <div style={{ fontWeight: 700, fontSize: "18px", color }}>
        {value}<span style={{ fontSize: "11px", fontWeight: 400, color: "var(--text-muted)" }}>/{max}</span>
      </div>
      <div style={{ marginTop: "8px" }}><AnimatedBar pct={pct} color={color} /></div>
    </div>
  );
}

function ATSScoreCard({ score }) {
  const color = score >= 75 ? "var(--success)" : score >= 50 ? "var(--warning)" : "var(--error)";
  const label = score >= 95 ? "Excellent — ATS Ready" : score >= 75 ? "Strong Match" : score >= 50 ? "Moderate Match" : "Needs Improvement";
  return (
    <Card>
      <CardTitle>ATS Compatibility Score</CardTitle>
      <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: "16px" }}>
        <div style={{ width: 120, height: 120 }}>
          <CircularProgressbar value={score} text={`${score}`}
            styles={buildStyles({
              pathColor: color, textColor: "var(--text-primary)",
              trailColor: "var(--bg-elevated)", textSize: "22px",
              pathTransitionDuration: 1.2,
            })} />
        </div>
        <span style={{
          fontSize: "11px", fontWeight: 600, letterSpacing: "0.06em",
          padding: "5px 14px", borderRadius: "4px",
          background: `${color}14`, color, border: `1px solid ${color}30`,
        }}>
          {label}
        </span>
        <p style={{ fontSize: "11px", textAlign: "center", color: "var(--text-muted)", lineHeight: 1.6 }}>
          Evaluated across semantic similarity, keyword coverage, domain terminology, action verbs, section completeness, and formatting
        </p>
      </div>
    </Card>
  );
}

function StrengthCard({ breakdown }) {
  const items = [
    { label: "Semantic Alignment",    value: breakdown.semantic_similarity,   max: 25, color: "#C0C0C0" },
    { label: "Keyword Coverage",      value: breakdown.keyword_overlap,       max: 20, color: "#9BB5CC" },
    { label: "Domain Terminology",    value: breakdown.domain_keywords ?? 0,  max: 18, color: "#7A9BB5" },
    { label: "Recruiter Readability", value: breakdown.recruiter_readability ?? breakdown.action_verbs ?? 0, max: 12, color: "#C8A84B" },
    { label: "Technical Depth",       value: breakdown.technical_depth ?? 0,  max: 10, color: "#A89060" },
    { label: "Section Completeness",  value: breakdown.section_completeness,  max: 10, color: "var(--steelblue)" },
    { label: "Formatting",            value: breakdown.formatting,            max: 5,  color: "var(--text-muted)" },
  ];
  return (
    <Card>
      <CardTitle>Resume Intelligence Score</CardTitle>
      <div style={{ display: "flex", flexDirection: "column", gap: "14px" }}>
        {items.map(({ label, value, max, color }) => (
          <div key={label}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "5px" }}>
              <span style={{ fontSize: "11px", color: "var(--text-secondary)", letterSpacing: "0.01em" }}>{label}</span>
              <span style={{ fontSize: "11px", fontWeight: 600, color }}>
                {value}<span style={{ color: "var(--text-muted)", fontWeight: 400, fontSize: "10px" }}>/{max}</span>
              </span>
            </div>
            <AnimatedBar pct={Math.round((value / max) * 100)} color={color} />
          </div>
        ))}
      </div>
    </Card>
  );
}

function SemanticCard({ score }) {
  const pct = Math.round((score / 25) * 100);
  return (
    <Card>
      <CardTitle>Semantic Match</CardTitle>
      <div style={{ display: "flex", alignItems: "center", gap: "16px" }}>
        <div style={{ width: 72, height: 72, flexShrink: 0 }}>
          <CircularProgressbar value={pct} text={`${pct}%`}
            styles={buildStyles({
              pathColor: "var(--silver)", textColor: "var(--text-primary)",
              trailColor: "var(--bg-elevated)", textSize: "22px",
              pathTransitionDuration: 1.2,
            })} />
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: "4px" }}>
          <p style={{ fontSize: "12px", fontWeight: 600, color: "var(--text-primary)" }}>
            {pct}% alignment with job requirements
          </p>
          <p style={{ fontSize: "11px", lineHeight: 1.6, color: "var(--text-muted)" }}>
            Detects conceptual similarity beyond exact keywords — synonyms, related technologies, and contextual relevance.
          </p>
        </div>
      </div>
    </Card>
  );
}

function KeywordsCard({ matched, missing }) {
  const [tab, setTab] = useState("missing");
  return (
    <Card>
      <CardTitle>Keyword Analysis</CardTitle>
      <div style={{
        display: "flex", gap: "2px", padding: "3px",
        background: "var(--bg-elevated)", borderRadius: "6px",
        width: "fit-content", marginBottom: "16px",
      }}>
        {["missing", "matched"].map(t => (
          <button key={t} onClick={() => setTab(t)}
            style={{
              padding: "5px 14px", fontSize: "11px", fontWeight: 500,
              borderRadius: "4px", border: "none", cursor: "pointer",
              letterSpacing: "0.04em", textTransform: "capitalize",
              transition: "all 0.15s",
              background: tab === t ? "var(--titanium)" : "transparent",
              color: tab === t ? "var(--text-primary)" : "var(--text-muted)",
            }}>
            {t} ({t === "missing" ? missing.length : matched.length})
          </button>
        ))}
      </div>
      <div style={{ display: "flex", flexWrap: "wrap", gap: "6px" }}>
        {(tab === "missing" ? missing : matched).slice(0, 30).map(kw => (
          <Chip key={kw} label={kw} variant={tab === "missing" ? "danger" : "success"} />
        ))}
        {(tab === "missing" ? missing : matched).length === 0 && (
          <p style={{ fontSize: "12px", color: "var(--text-muted)" }}>
            {tab === "missing" ? "No missing keywords." : "No matched keywords."}
          </p>
        )}
      </div>
    </Card>
  );
}

function FormattingCard({ issues, sections }) {
  return (
    <Card>
      <CardTitle>ATS Compatibility</CardTitle>
      <div style={{ display: "flex", flexDirection: "column", gap: "20px" }}>
        <div>
          <SectionLabel>Section Completeness</SectionLabel>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "8px" }}>
            {Object.entries(sections).map(([name, found]) => (
              <div key={name} style={{ display: "flex", alignItems: "center", gap: "8px", fontSize: "12px" }}>
                <span style={{ color: found ? "var(--success)" : "var(--error)", fontSize: "8px" }}>{found ? "●" : "○"}</span>
                <span style={{ textTransform: "capitalize", color: found ? "var(--text-secondary)" : "var(--text-muted)" }}>{name}</span>
              </div>
            ))}
          </div>
        </div>
        {issues.length > 0 ? (
          <div>
            <SectionLabel>Formatting Warnings</SectionLabel>
            <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
              {issues.map((issue, i) => (
                <div key={i} style={{
                  display: "flex", alignItems: "flex-start", gap: "10px",
                  padding: "10px 12px", borderRadius: "6px", fontSize: "12px",
                  background: "rgba(158,90,90,0.06)", border: "1px solid rgba(158,90,90,0.15)",
                }}>
                  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="var(--error)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ marginTop: "1px", flexShrink: 0 }}>
                    <circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/>
                  </svg>
                  <span style={{ color: "var(--text-secondary)" }}>{issue}</span>
                </div>
              ))}
            </div>
          </div>
        ) : (
          <div style={{ display: "flex", alignItems: "center", gap: "8px", fontSize: "12px", color: "var(--success)" }}>
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <polyline points="20 6 9 17 4 12"/>
            </svg>
            No ATS formatting issues detected
          </div>
        )}
      </div>
    </Card>
  );
}

function SuggestionsCard({ missing, sections, score }) {
  const suggestions = [];
  if (score < 50) suggestions.push({ priority: "High", text: "Overall ATS score is low. Prioritize adding missing keywords from the job description." });
  if (!sections.skills) suggestions.push({ priority: "High", text: "Add a dedicated Skills section — ATS systems specifically scan for this." });
  if (!sections.experience) suggestions.push({ priority: "High", text: "Add a Work Experience section with quantified achievements." });
  if (missing.length > 10) suggestions.push({ priority: "High", text: `Incorporate ${missing.slice(0, 5).join(", ")} and other missing keywords naturally.` });
  if (!sections.certifications) suggestions.push({ priority: "Medium", text: "Add relevant certifications to strengthen your profile." });
  if (!sections.projects) suggestions.push({ priority: "Medium", text: "Add a Projects section to demonstrate hands-on experience." });
  if (score >= 50 && score < 75) suggestions.push({ priority: "Medium", text: "Improve keyword density with more job-specific terminology." });
  suggestions.push({ priority: "Low", text: "Use standard section headings for better ATS parsing." });
  suggestions.push({ priority: "Low", text: "Quantify achievements with metrics and percentages." });

  return (
    <Card>
      <CardTitle>Improvement Suggestions</CardTitle>
      <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
        {suggestions.slice(0, 6).map((s, i) => (
          <div key={i} style={{
            display: "flex", alignItems: "flex-start", gap: "12px",
            padding: "10px 12px", borderRadius: "6px",
            background: "var(--bg-elevated)", border: "1px solid var(--border-silver)",
          }}>
            <PriorityBadge level={s.priority} />
            <p style={{ fontSize: "12px", lineHeight: 1.6, color: "var(--text-secondary)" }}>{s.text}</p>
          </div>
        ))}
      </div>
    </Card>
  );
}

function ReadabilityCard({ wordCount, sections }) {
  const filledSections = Object.values(sections).filter(Boolean).length;
  const completeness = Math.round((filledSections / Object.keys(sections).length) * 100);
  const readabilityScore = Math.min(100, Math.round((wordCount > 200 ? 40 : (wordCount / 200) * 40) + (completeness * 0.4) + 20));
  const actionVerbs = ["Developed", "Implemented", "Designed", "Led", "Optimized", "Delivered", "Managed", "Built", "Architected", "Reduced"];

  return (
    <Card>
      <CardTitle>Resume Readability</CardTitle>
      <div style={{ display: "flex", flexDirection: "column", gap: "20px" }}>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: "8px" }}>
          {[
            { label: "Readability",  value: `${readabilityScore}%`, color: readabilityScore > 70 ? "var(--success)" : "var(--warning)" },
            { label: "Completeness", value: `${completeness}%`,     color: completeness > 70 ? "var(--success)" : "var(--warning)" },
            { label: "Word Count",   value: wordCount,               color: "var(--silver)" },
          ].map(({ label, value, color }) => (
            <div key={label} style={{
              textAlign: "center", padding: "12px 8px", borderRadius: "8px",
              background: "var(--bg-elevated)", border: "1px solid var(--border-silver)",
            }}>
              <div style={{ fontWeight: 700, fontSize: "18px", color }}>{value}</div>
              <div style={{ fontSize: "10px", marginTop: "4px", letterSpacing: "0.06em", textTransform: "uppercase", color: "var(--text-muted)" }}>{label}</div>
            </div>
          ))}
        </div>
        <div>
          <SectionLabel>Recommended Action Verbs</SectionLabel>
          <div style={{ display: "flex", flexWrap: "wrap", gap: "6px" }}>
            {actionVerbs.map(v => <Chip key={v} label={v} variant="accent" />)}
          </div>
        </div>
      </div>
    </Card>
  );
}

// Skill map — OEM Mercedes-Benz palette
// Matched    : Platinum/Silver  — confirmed, present in both
// Resume only: Steel Blue       — informational, in resume not required by JD
// JD only    : Amber Gold       — caution, required by JD but missing from resume
const SKILL_COLORS = {
  both:       { bg: "rgba(192,192,192,0.09)", border: "rgba(192,192,192,0.28)", dot: "#C0C0C0", label: "#E5E5E5", tag: "Matched"  },
  resumeOnly: { bg: "rgba(110,123,139,0.10)", border: "rgba(110,123,139,0.28)", dot: "#7A9BB5", label: "#9BB5CC", tag: "Resume"   },
  jdOnly:     { bg: "rgba(168,144,96,0.10)",  border: "rgba(168,144,96,0.32)",  dot: "#C8A84B", label: "#D4B86A", tag: "Required" },
};

function SkillHeatmapCard({ resumeKeywords, jdKeywords }) {
  const inResume = new Set(resumeKeywords.map(k => k.toLowerCase()));
  const inJD     = new Set(jdKeywords.map(k => k.toLowerCase()));

  const allSkills = [...new Set([
    ...resumeKeywords.slice(0, 14),
    ...jdKeywords.slice(0, 14),
  ])].slice(0, 24).map(skill => {
    const r = inResume.has(skill.toLowerCase());
    const j = inJD.has(skill.toLowerCase());
    const status = r && j ? "both" : r ? "resumeOnly" : "jdOnly";
    return { skill, status };
  }).sort((a, b) =>
    ({ both: 0, resumeOnly: 1, jdOnly: 2 }[a.status] - { both: 0, resumeOnly: 1, jdOnly: 2 }[b.status])
  );

  const counts = {
    both:       allSkills.filter(s => s.status === "both").length,
    resumeOnly: allSkills.filter(s => s.status === "resumeOnly").length,
    jdOnly:     allSkills.filter(s => s.status === "jdOnly").length,
  };

  return (
    <Card>
      <CardTitle>Skill Map</CardTitle>

      {/* Summary counts */}
      <div style={{ display: "flex", gap: "8px", marginBottom: "16px", flexWrap: "wrap" }}>
        {[
          { key: "both",       label: "Matched" },
          { key: "resumeOnly", label: "Resume only" },
          { key: "jdOnly",     label: "Required — missing" },
        ].map(({ key, label }) => {
          const c = SKILL_COLORS[key];
          return (
            <div key={key} style={{
              display: "flex", alignItems: "center", gap: "7px",
              padding: "5px 12px", borderRadius: "4px",
              background: c.bg, border: `1px solid ${c.border}`,
            }}>
              <span style={{ width: 8, height: 8, borderRadius: "50%", background: c.dot, flexShrink: 0 }} />
              <span style={{ fontSize: "13px", fontWeight: 700, color: c.label }}>{counts[key]}</span>
              <span style={{ fontSize: "11px", color: "var(--text-muted)", letterSpacing: "0.02em" }}>{label}</span>
            </div>
          );
        })}
      </div>

      {/* Skill grid */}
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "5px" }}>
        {allSkills.map(({ skill, status }) => {
          const c = SKILL_COLORS[status];
          return (
            <div key={skill} style={{
              display: "flex", alignItems: "center", justifyContent: "space-between",
              padding: "7px 11px", borderRadius: "4px",
              background: c.bg, border: `1px solid ${c.border}`,
            }}>
              <div style={{ display: "flex", alignItems: "center", gap: "7px", minWidth: 0 }}>
                <span style={{ width: 6, height: 6, borderRadius: "50%", background: c.dot, flexShrink: 0 }} />
                <span style={{
                  fontSize: "11px", fontWeight: 500, textTransform: "capitalize",
                  color: c.label, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap",
                }}>
                  {skill}
                </span>
              </div>
              <span style={{
                fontSize: "9px", fontWeight: 600, letterSpacing: "0.07em",
                textTransform: "uppercase", padding: "2px 6px", borderRadius: "2px",
                background: c.dot + "18", color: c.dot,
                border: `1px solid ${c.dot}38`, flexShrink: 0, marginLeft: "6px",
              }}>
                {c.tag}
              </span>
            </div>
          );
        })}
      </div>

      {/* Legend */}
      <div style={{
        display: "flex", gap: "20px", marginTop: "14px", flexWrap: "wrap",
        paddingTop: "12px", borderTop: "1px solid var(--border-silver)",
      }}>
        {[
          { key: "both",       label: "In resume & job description" },
          { key: "resumeOnly", label: "In your resume only" },
          { key: "jdOnly",     label: "Required by JD — add to resume" },
        ].map(({ key, label }) => (
          <div key={key} style={{ display: "flex", alignItems: "center", gap: "6px", fontSize: "10px", color: "var(--text-muted)", letterSpacing: "0.03em" }}>
            <span style={{ width: 7, height: 7, borderRadius: "50%", background: SKILL_COLORS[key].dot, flexShrink: 0 }} />
            {label}
          </div>
        ))}
      </div>
    </Card>
  );
}

function JobRolesCard({ resumeKeywords }) {
  const kws = resumeKeywords.map(k => k.toLowerCase());
  const roles = [
    { title: "Full Stack Developer", tags: ["react", "node", "javascript", "typescript", "sql"] },
    { title: "Data Scientist",       tags: ["python", "machine learning", "pandas", "numpy", "sql"] },
    { title: "DevOps Engineer",      tags: ["docker", "kubernetes", "aws", "ci/cd", "linux"] },
    { title: "ML Engineer",          tags: ["pytorch", "tensorflow", "python", "deep learning", "nlp"] },
    { title: "Backend Developer",    tags: ["python", "java", "rest", "sql", "docker"] },
    { title: "Cloud Architect",      tags: ["aws", "azure", "gcp", "kubernetes", "terraform"] },
  ].map(r => ({
    ...r,
    match: Math.round((r.tags.filter(t => kws.some(k => k.includes(t))).length / r.tags.length) * 100),
  })).sort((a, b) => b.match - a.match);

  return (
    <Card>
      <CardTitle>Job Role Recommendations</CardTitle>
      <div style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
        {roles.slice(0, 4).map(({ title, match }) => (
          <div key={title}>
            <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "6px" }}>
              <span style={{ fontSize: "12px", fontWeight: 500, color: "var(--text-primary)" }}>{title}</span>
              <span style={{ fontSize: "11px", fontWeight: 600, color: match >= 60 ? "var(--success)" : "var(--text-muted)" }}>{match}%</span>
            </div>
            <AnimatedBar pct={match} color={match >= 60 ? "var(--success)" : match >= 40 ? "var(--warning)" : "var(--error)"} />
          </div>
        ))}
      </div>
    </Card>
  );
}

function InterviewCard({ resumeKeywords, sections }) {
  const skills = resumeKeywords.slice(0, 5);
  const questions = [
    `Walk me through a project where you used ${skills[0] || "your primary skill"}.`,
    `How have you handled a situation where ${skills[1] || "a key technology"} was not performing as expected?`,
    sections.experience ? "Describe your most impactful professional achievement and how you measured success." : "What projects best demonstrate your technical capabilities?",
    `How do you stay current with developments in ${skills[2] || "your field"}?`,
    "Describe a time you had to learn a new technology quickly under deadline pressure.",
    sections.certifications ? "How have your certifications contributed to your professional work?" : "What certifications are you planning to pursue?",
  ];
  return (
    <Card>
      <CardTitle>Interview Preparation</CardTitle>
      <p style={{ fontSize: "11px", color: "var(--text-muted)", marginBottom: "16px" }}>Generated based on your resume profile</p>
      <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
        {questions.map((q, i) => (
          <div key={i} style={{
            display: "flex", gap: "12px", padding: "12px",
            borderRadius: "6px", background: "var(--bg-elevated)",
            border: "1px solid var(--border-silver)",
          }}>
            <span style={{ fontSize: "10px", fontWeight: 700, marginTop: "1px", flexShrink: 0, letterSpacing: "0.04em", color: "var(--silver)" }}>Q{i + 1}</span>
            <p style={{ fontSize: "12px", lineHeight: 1.6, color: "var(--text-secondary)" }}>{q}</p>
          </div>
        ))}
      </div>
    </Card>
  );
}

function RecruiterViewCard({ score, sections, wordCount, missing }) {
  const verdict = score >= 75 ? "Proceed to Interview" : score >= 50 ? "Review Further" : "Not Recommended";
  const verdictColor = score >= 75 ? "var(--success)" : score >= 50 ? "var(--warning)" : "var(--error)";
  return (
    <Card>
      <CardTitle>Recruiter View</CardTitle>
      <p style={{ fontSize: "11px", color: "var(--text-muted)", marginBottom: "16px" }}>Simulated recruiter assessment</p>
      <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
        <div style={{
          display: "flex", alignItems: "center", justifyContent: "space-between",
          padding: "12px", borderRadius: "6px",
          background: "var(--bg-elevated)", border: `1px solid ${verdictColor}25`,
        }}>
          <span style={{ fontSize: "12px", color: "var(--text-secondary)" }}>Recruiter Verdict</span>
          <span style={{ fontSize: "12px", fontWeight: 600, color: verdictColor }}>{verdict}</span>
        </div>
        {[
          { label: "ATS Score",        value: `${score}/100` },
          { label: "Word Count",       value: wordCount },
          { label: "Sections Present", value: `${Object.values(sections).filter(Boolean).length}/${Object.keys(sections).length}` },
          { label: "Missing Keywords", value: missing.length },
        ].map(({ label, value }) => (
          <div key={label} style={{
            display: "flex", justifyContent: "space-between", fontSize: "12px",
            padding: "8px 0", borderBottom: "1px solid var(--border-silver)",
          }}>
            <span style={{ color: "var(--text-muted)" }}>{label}</span>
            <span style={{ fontWeight: 600, color: "var(--text-primary)" }}>{value}</span>
          </div>
        ))}
      </div>
    </Card>
  );
}

// ── Tab navigation ─────────────────────────────────────────────────
const TABS = ["Overview", "Keywords", "Skills", "Insights", "Interview"];

export default function ScoreDashboard({ result, jd }) {
  const [activeTab, setActiveTab] = useState("Overview");
  const { ats_score, breakdown, keyword_analysis, sections_detected, formatting_issues, word_count } = result;

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "20px" }}>
      <TabBar tabs={TABS} active={activeTab} onTab={setActiveTab} />

      {activeTab === "Overview" && (
        <div style={{ display: "flex", flexDirection: "column", gap: "20px" }} className="fade-in">
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: "16px" }}>
            <ATSScoreCard score={ats_score} />
            <StrengthCard breakdown={breakdown} />
            <div style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
              <SemanticCard score={breakdown.semantic_similarity} />
              <RecruiterViewCard score={ats_score} sections={sections_detected} wordCount={word_count} missing={keyword_analysis.missing} />
            </div>
          </div>
          <StrengthWeaknessCard result={result} />
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "16px" }}>
            <FormattingCard issues={formatting_issues} sections={sections_detected} />
            <ReadabilityCard wordCount={word_count} sections={sections_detected} />
          </div>
        </div>
      )}

      {activeTab === "Keywords" && (
        <div style={{ display: "flex", flexDirection: "column", gap: "16px" }} className="fade-in">
          <KeywordsCard matched={keyword_analysis.matched} missing={keyword_analysis.missing} />
          <SuggestionsCard missing={keyword_analysis.missing} sections={sections_detected} score={ats_score} />
        </div>
      )}

      {activeTab === "Skills" && (
        <div style={{ display: "flex", flexDirection: "column", gap: "16px" }} className="fade-in">
          <SkillGapCard resumeKeywords={result.resume_keywords} jdKeywords={result.jd_keywords} />
          <SkillHeatmapCard resumeKeywords={result.resume_keywords} jdKeywords={result.jd_keywords} />
          <LearningRoadmapCard missingKeywords={keyword_analysis.missing} />
        </div>
      )}

      {activeTab === "Insights" && (
        <div style={{ display: "flex", flexDirection: "column", gap: "16px" }} className="fade-in">
          <BenchmarkCard score={ats_score} resumeKeywords={result.resume_keywords} sections={sections_detected} breakdown={breakdown} />
          <JobRolesCard resumeKeywords={result.resume_keywords} />
        </div>
      )}

      {activeTab === "Interview" && (
        <div className="fade-in">
          <InterviewCard resumeKeywords={result.resume_keywords} sections={sections_detected} />
        </div>
      )}
    </div>
  );
}
