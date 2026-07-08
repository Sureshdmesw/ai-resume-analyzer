import { useState } from "react";
import { Card, CardTitle, SectionLabel, AnimatedBar, Chip } from "./ui";

// ── Skill Gap Analysis ─────────────────────────────────────────────
export function SkillGapCard({ resumeKeywords, jdKeywords }) {
  const resumeSet = new Set(resumeKeywords.map(k => k.toLowerCase()));
  const jdSet = new Set(jdKeywords.map(k => k.toLowerCase()));

  const have    = jdKeywords.filter(k => resumeSet.has(k.toLowerCase())).slice(0, 12);
  const missing = jdKeywords.filter(k => !resumeSet.has(k.toLowerCase())).slice(0, 12);
  const extra   = resumeKeywords.filter(k => !jdSet.has(k.toLowerCase())).slice(0, 8);

  return (
    <Card>
      <CardTitle>Skill Gap Analysis</CardTitle>
      <div style={{ display: "flex", flexDirection: "column", gap: "20px" }}>
        <div>
          <SectionLabel>Already Have ({have.length})</SectionLabel>
          <div style={{ display: "flex", flexWrap: "wrap", gap: "6px" }}>
            {have.map(k => <Chip key={k} label={k} variant="success" />)}
            {have.length === 0 && <p style={{ fontSize: "11px", color: "var(--text-muted)" }}>None matched</p>}
          </div>
        </div>
        <div>
          <SectionLabel>Missing from Resume ({missing.length})</SectionLabel>
          <div style={{ display: "flex", flexWrap: "wrap", gap: "6px" }}>
            {missing.map(k => <Chip key={k} label={k} variant="danger" />)}
            {missing.length === 0 && <p style={{ fontSize: "11px", color: "var(--text-muted)" }}>No gaps detected</p>}
          </div>
        </div>
        {extra.length > 0 && (
          <div>
            <SectionLabel>Additional Skills (not in JD)</SectionLabel>
            <div style={{ display: "flex", flexWrap: "wrap", gap: "6px" }}>
              {extra.map(k => <Chip key={k} label={k} variant="neutral" />)}
            </div>
          </div>
        )}
      </div>
    </Card>
  );
}

// ── Benchmark Card — OEM/Tier-1 recruiter-grade benchmark ────────
const OEM_BENCHMARK = {
  semantic:    { label: "Semantic Alignment",    target: 22, key: "semantic_similarity" },
  keywords:    { label: "Keyword Coverage",      target: 16, key: "keyword_overlap" },
  domain:      { label: "Domain Terminology",    target: 15, key: "domain_keywords" },
  readability: { label: "Recruiter Readability", target: 10, key: "recruiter_readability" },
  depth:       { label: "Technical Depth",       target: 8,  key: "technical_depth" },
  sections:    { label: "Section Completeness",  target: 9,  key: "section_completeness" },
};

// High-value professional guidance — domain-aware, recruiter-grade
const PROFESSIONAL_GUIDANCE = {
  low_semantic: "Strengthen role alignment — rewrite your summary and experience bullets to directly reflect the target role's language, scope, and seniority expectations",
  low_domain:   "Deepen domain terminology — reference engineering standards, methodologies, and tools specific to your field (ISO 26262, AUTOSAR, TARA, MLOps, V-Model)",
  low_readability: "Improve ownership language — lead every bullet with a strong action verb (Led, Engineered, Delivered, Validated) and reflect personal accountability",
  low_depth:    "Increase technical depth — reference system-level architecture, cross-domain integration, and engineering lifecycle ownership rather than task-level activities",
  no_leadership: "Strengthen leadership positioning — highlight cross-functional program coordination, stakeholder management, and engineering decision ownership",
  no_impact:    "Add measurable engineering impact — quantify outcomes where possible (reduced defect rate, improved test coverage, delivered on schedule)",
  weak_summary: "Rewrite your professional summary — it should position your seniority, domain expertise, and value proposition in 3 concise, recruiter-grade sentences",
  no_projects:  "Add a Projects section — demonstrate hands-on engineering ownership with technical context, your specific contribution, and measurable outcomes",
  short_bullets: "Expand experience bullets — each statement should reflect technical scope, your ownership role, and the engineering outcome or impact",
};

export function BenchmarkCard({ score, resumeKeywords, sections, breakdown = {} }) {
  const oemTarget = 87;
  const gap = Math.max(0, oemTarget - score);

  // Identify weakest dimensions vs OEM benchmark
  const dimensionGaps = Object.values(OEM_BENCHMARK).map(({ label, target, key }) => {
    const actual = breakdown[key] ?? 0;
    return { label, gap: Math.max(0, target - actual), actual, target };
  }).sort((a, b) => b.gap - a.gap);

  // Generate high-value guidance based on actual gaps
  const guidance = [];
  const bd = breakdown;
  if ((bd.semantic_similarity ?? 0) < 18)  guidance.push(PROFESSIONAL_GUIDANCE.low_semantic);
  if ((bd.domain_keywords ?? 0) < 12)      guidance.push(PROFESSIONAL_GUIDANCE.low_domain);
  if ((bd.recruiter_readability ?? bd.action_verbs ?? 0) < 8) guidance.push(PROFESSIONAL_GUIDANCE.low_readability);
  if ((bd.technical_depth ?? 0) < 6)       guidance.push(PROFESSIONAL_GUIDANCE.low_depth);
  if (!sections.projects)                  guidance.push(PROFESSIONAL_GUIDANCE.no_projects);
  if (score < 70)                          guidance.push(PROFESSIONAL_GUIDANCE.weak_summary);
  guidance.push(PROFESSIONAL_GUIDANCE.no_impact);
  if (score >= 70 && score < oemTarget)    guidance.push(PROFESSIONAL_GUIDANCE.no_leadership);

  const companies = ["Mercedes-Benz", "Bosch", "Continental", "NVIDIA", "Qualcomm", "Apple"];
  const readyFor  = score >= oemTarget ? companies : companies.slice(0, Math.max(1, Math.floor((score / oemTarget) * companies.length)));

  return (
    <Card>
      <CardTitle>OEM / Tier-1 Benchmark</CardTitle>
      <div style={{ display: "flex", flexDirection: "column", gap: "20px" }}>

        {/* Score comparison */}
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "10px" }}>
          {[
            { label: "OEM Target",  value: oemTarget, color: "#C0C0C0" },
            { label: "Your Resume", value: score,     color: score >= oemTarget ? "#C0C0C0" : score >= 65 ? "#C8A84B" : "var(--error)" },
          ].map(({ label, value, color }) => (
            <div key={label} style={{
              textAlign: "center", padding: "16px", borderRadius: "6px",
              background: "var(--bg-elevated)", border: "1px solid var(--border-silver)",
            }}>
              <div style={{ fontSize: "28px", fontWeight: 700, color }}>{value}</div>
              <div style={{ fontSize: "10px", marginTop: "4px", letterSpacing: "0.08em", textTransform: "uppercase", color: "var(--text-muted)" }}>{label}</div>
              <div style={{ marginTop: "10px" }}><AnimatedBar pct={value} color={color} /></div>
            </div>
          ))}
        </div>

        {/* Dimension gaps vs OEM benchmark */}
        <div>
          <SectionLabel>Dimension Gap Analysis</SectionLabel>
          <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
            {dimensionGaps.slice(0, 4).map(({ label, actual, target, gap }) => (
              <div key={label}>
                <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "4px" }}>
                  <span style={{ fontSize: "11px", color: "var(--text-secondary)" }}>{label}</span>
                  <span style={{ fontSize: "10px", color: gap === 0 ? "#C0C0C0" : "#C8A84B" }}>
                    {actual}/{target} {gap === 0 ? "✓" : `−${gap.toFixed(1)}`}
                  </span>
                </div>
                <AnimatedBar pct={Math.round((actual / target) * 100)} color={gap === 0 ? "#C0C0C0" : "#C8A84B"} />
              </div>
            ))}
          </div>
        </div>

        {/* Professional guidance */}
        <div>
          <SectionLabel>Professional Improvement Guidance</SectionLabel>
          <div style={{ display: "flex", flexDirection: "column", gap: "7px" }}>
            {guidance.slice(0, 4).map((g, i) => (
              <div key={i} style={{
                display: "flex", alignItems: "flex-start", gap: "10px",
                padding: "10px 12px", borderRadius: "5px", fontSize: "11px",
                background: "rgba(192,192,192,0.05)", border: "1px solid var(--border-silver)",
              }}>
                <span style={{ color: "#C8A84B", flexShrink: 0, marginTop: "1px", fontSize: "8px" }}>▸</span>
                <span style={{ color: "var(--text-secondary)", lineHeight: 1.6 }}>{g}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Target companies */}
        <div>
          <SectionLabel>Profile Suitable For</SectionLabel>
          <div style={{ display: "flex", flexWrap: "wrap", gap: "6px" }}>
            {companies.map(c => (
              <span key={c} style={{
                fontSize: "10px", padding: "3px 10px", borderRadius: "3px",
                letterSpacing: "0.04em",
                background: readyFor.includes(c) ? "rgba(192,192,192,0.08)" : "transparent",
                border: `1px solid ${readyFor.includes(c) ? "rgba(192,192,192,0.25)" : "var(--border-silver)"}`,
                color: readyFor.includes(c) ? "var(--text-secondary)" : "var(--text-muted)",
                opacity: readyFor.includes(c) ? 1 : 0.45,
              }}>{c}</span>
            ))}
          </div>
        </div>
      </div>
    </Card>
  );
}

// ── Strength & Weakness Card — recruiter-grade intelligence ────────
export function StrengthWeaknessCard({ result }) {
  const { ats_score, sections_detected, keyword_analysis, word_count, breakdown = {} } = result;

  const strengths  = [];
  const weaknesses = [];

  // Strengths — recruiter-grade positive signals
  if ((breakdown.semantic_similarity ?? 0) >= 18)
    strengths.push("Strong semantic alignment with the target role and job description");
  if ((breakdown.domain_keywords ?? 0) >= 14)
    strengths.push("Good domain terminology depth — engineering standards and tools well represented");
  if ((breakdown.recruiter_readability ?? breakdown.action_verbs ?? 0) >= 8)
    strengths.push("Ownership language is strong — bullets reflect engineering accountability");
  if ((breakdown.technical_depth ?? 0) >= 7)
    strengths.push("Technical depth is evident — system-level and architecture language present");
  if (sections_detected.skills)     strengths.push("Dedicated skills section present and structured");
  if (sections_detected.experience) strengths.push("Work experience section included with engineering context");
  if (sections_detected.projects)   strengths.push("Projects section demonstrates hands-on engineering ownership");
  if (word_count > 350)             strengths.push("Resume has sufficient depth and content coverage");
  if (keyword_analysis.matched.length > 8)
    strengths.push(`${keyword_analysis.matched.length} role-relevant keywords naturally integrated`);
  if (ats_score >= 75)              strengths.push("Overall ATS compatibility is strong — likely to pass automated screening");

  // Weaknesses — high-value professional guidance, not shallow suggestions
  if ((breakdown.semantic_similarity ?? 0) < 15)
    weaknesses.push("Semantic alignment is weak — rewrite summary and bullets to reflect the target role's language and scope");
  if ((breakdown.domain_keywords ?? 0) < 10)
    weaknesses.push("Domain terminology is shallow — reference engineering standards, methodologies, and tools relevant to your field");
  if ((breakdown.recruiter_readability ?? breakdown.action_verbs ?? 0) < 7)
    weaknesses.push("Ownership language needs strengthening — lead bullets with Led, Engineered, Delivered, Validated, Architected");
  if ((breakdown.technical_depth ?? 0) < 5)
    weaknesses.push("Technical depth is insufficient — reference system-level architecture, lifecycle ownership, and engineering standards");
  if (!sections_detected.projects)
    weaknesses.push("No Projects section — add engineering projects with technical scope, your contribution, and measurable outcomes");
  if (!sections_detected.skills)
    weaknesses.push("Missing Skills section — ATS systems specifically scan for structured technical skills");
  if (keyword_analysis.missing.length > 10)
    weaknesses.push(`${keyword_analysis.missing.length} role-relevant terms absent — integrate them contextually into experience bullets`);
  if (word_count < 250)
    weaknesses.push("Resume is too brief — expand experience descriptions with technical context and engineering ownership");
  if (ats_score < 55)
    weaknesses.push("Low overall score — use the Reconstruct Resume engine to rebuild professionally");

  return (
    <Card>
      <CardTitle>Recruiter Intelligence Report</CardTitle>
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "16px" }}>
        <div>
          <SectionLabel>Strengths</SectionLabel>
          <div style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
            {strengths.slice(0, 5).map((s, i) => (
              <div key={i} style={{
                display: "flex", alignItems: "flex-start", gap: "8px",
                fontSize: "11px", padding: "8px 10px", borderRadius: "5px",
                background: "rgba(192,192,192,0.06)", border: "1px solid rgba(192,192,192,0.15)",
              }}>
                <span style={{ color: "#C0C0C0", flexShrink: 0, fontSize: "8px", marginTop: "2px" }}>●</span>
                <span style={{ color: "var(--text-secondary)", lineHeight: 1.5 }}>{s}</span>
              </div>
            ))}
            {strengths.length === 0 && (
              <p style={{ fontSize: "11px", color: "var(--text-muted)" }}>Upload resume to detect strengths</p>
            )}
          </div>
        </div>
        <div>
          <SectionLabel>Areas to Improve</SectionLabel>
          <div style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
            {weaknesses.slice(0, 5).map((w, i) => (
              <div key={i} style={{
                display: "flex", alignItems: "flex-start", gap: "8px",
                fontSize: "11px", padding: "8px 10px", borderRadius: "5px",
                background: "rgba(200,168,75,0.06)", border: "1px solid rgba(200,168,75,0.18)",
              }}>
                <span style={{ color: "#C8A84B", flexShrink: 0, fontSize: "8px", marginTop: "2px" }}>●</span>
                <span style={{ color: "var(--text-secondary)", lineHeight: 1.5 }}>{w}</span>
              </div>
            ))}
            {weaknesses.length === 0 && (
              <p style={{ fontSize: "11px", color: "#C0C0C0" }}>No major weaknesses detected</p>
            )}
          </div>
        </div>
      </div>
    </Card>
  );
}

// ── Learning Roadmap ───────────────────────────────────────────────
const LEARNING_MAP = {
  docker:             { steps: ["Learn Docker fundamentals & CLI", "Containerize a personal project", "Push image to Docker Hub"], time: "2–3 weeks" },
  kubernetes:         { steps: ["Understand pods, services, deployments", "Set up local cluster with Minikube", "Deploy a containerized app"], time: "3–4 weeks" },
  aws:                { steps: ["Complete AWS Cloud Practitioner", "Build a project using S3, EC2, Lambda", "Earn AWS Solutions Architect cert"], time: "4–6 weeks" },
  python:             { steps: ["Complete Python basics course", "Build 2 data/automation projects", "Contribute to an open-source repo"], time: "3–4 weeks" },
  "machine learning": { steps: ["Study ML fundamentals (Andrew Ng)", "Implement models with scikit-learn", "Publish a Kaggle notebook"], time: "6–8 weeks" },
  tensorflow:         { steps: ["Complete TensorFlow Developer course", "Build a classification project", "Deploy model via TF Serving"], time: "4–5 weeks" },
  pytorch:            { steps: ["Learn PyTorch tensors & autograd", "Implement a neural network from scratch", "Fine-tune a pre-trained model"], time: "4–5 weeks" },
  react:              { steps: ["Build a React CRUD app", "Learn hooks and state management", "Deploy to Vercel"], time: "2–3 weeks" },
  "ci/cd":            { steps: ["Set up GitHub Actions pipeline", "Add automated tests to a project", "Deploy via CD to cloud"], time: "1–2 weeks" },
  sql:                { steps: ["Practice SQL on LeetCode/HackerRank", "Build a database-backed project", "Learn query optimization"], time: "2–3 weeks" },
};

export function LearningRoadmapCard({ missingKeywords }) {
  const roadmap = missingKeywords.slice(0, 6).map(kw => {
    const key = kw.toLowerCase();
    const found = Object.entries(LEARNING_MAP).find(([k]) => key.includes(k));
    return found
      ? { skill: kw, ...found[1] }
      : { skill: kw, steps: [`Research ${kw} fundamentals`, `Build a project using ${kw}`, `Add ${kw} to resume with context`], time: "2–4 weeks" };
  });

  if (roadmap.length === 0) return null;

  return (
    <Card>
      <CardTitle>Personalized Learning Roadmap</CardTitle>
      <p style={{ fontSize: "11px", color: "var(--text-muted)", marginBottom: "16px", lineHeight: 1.6 }}>
        Targeted recommendations to close your skill gaps
      </p>
      <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
        {roadmap.map(({ skill, steps, time }) => (
          <div key={skill} style={{
            padding: "14px", borderRadius: "8px",
            background: "var(--bg-elevated)", border: "1px solid var(--border-silver)",
          }}>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "10px" }}>
              <span style={{ fontSize: "12px", fontWeight: 600, textTransform: "capitalize", color: "var(--text-primary)", letterSpacing: "0.02em" }}>
                {skill}
              </span>
              <span style={{
                fontSize: "10px", padding: "2px 8px", borderRadius: "3px",
                letterSpacing: "0.06em", textTransform: "uppercase",
                background: "rgba(192,192,192,0.08)", color: "var(--silver)",
                border: "1px solid var(--border-silver)",
              }}>
                {time}
              </span>
            </div>
            <div style={{ display: "flex", flexDirection: "column", gap: "5px" }}>
              {steps.map((step, i) => (
                <div key={i} style={{ display: "flex", alignItems: "flex-start", gap: "8px", fontSize: "11px", color: "var(--text-secondary)" }}>
                  <span style={{ fontWeight: 700, flexShrink: 0, color: "var(--text-muted)", minWidth: "14px" }}>{i + 1}.</span>
                  {step}
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </Card>
  );
}
