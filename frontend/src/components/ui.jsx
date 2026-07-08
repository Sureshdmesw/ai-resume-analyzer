// Executive OEM design primitives — Mercedes-Benz inspired

export function Card({ children, className = "" }) {
  return (
    <div className={`card-hover ${className}`} style={{
      background: "var(--bg-panel)",
      border: "1px solid var(--border-silver)",
      borderRadius: "12px",
      padding: "24px",
    }}>
      {children}
    </div>
  );
}

export function CardTitle({ children }) {
  return (
    <p style={{
      fontSize: "13px",
      fontWeight: 600,
      letterSpacing: "0.08em",
      textTransform: "uppercase",
      color: "var(--text-secondary)",
      marginBottom: "20px",
    }}>
      {children}
    </p>
  );
}

export function SectionLabel({ children }) {
  return (
    <p style={{
      fontSize: "10px",
      fontWeight: 600,
      letterSpacing: "0.12em",
      textTransform: "uppercase",
      color: "var(--text-muted)",
      marginBottom: "10px",
    }}>
      {children}
    </p>
  );
}

export function AnimatedBar({ pct, color }) {
  return (
    <div style={{ background: "var(--bg-elevated)", borderRadius: "2px", height: "3px", overflow: "hidden" }}>
      <div style={{
        height: "100%",
        borderRadius: "2px",
        background: color || "var(--silver)",
        width: `${Math.min(100, pct)}%`,
        transition: "width 1s cubic-bezier(0.4,0,0.2,1)",
      }} />
    </div>
  );
}

export function Chip({ label, variant = "neutral" }) {
  const styles = {
    success: { bg: "rgba(122,158,126,0.1)",  color: "var(--success)", border: "rgba(122,158,126,0.25)" },
    danger:  { bg: "rgba(158,90,90,0.1)",    color: "var(--error)",   border: "rgba(158,90,90,0.25)" },
    warning: { bg: "rgba(168,144,96,0.1)",   color: "var(--warning)", border: "rgba(168,144,96,0.25)" },
    accent:  { bg: "rgba(192,192,192,0.08)", color: "var(--silver)",  border: "rgba(192,192,192,0.2)" },
    neutral: { bg: "var(--bg-elevated)",     color: "var(--text-secondary)", border: "var(--border-silver)" },
  };
  const s = styles[variant] || styles.neutral;
  return (
    <span style={{
      display: "inline-flex", alignItems: "center",
      padding: "3px 10px",
      fontSize: "11px", fontWeight: 500,
      borderRadius: "4px",
      background: s.bg, color: s.color,
      border: `1px solid ${s.border}`,
      letterSpacing: "0.02em",
    }}>
      {label}
    </span>
  );
}

export function PriorityBadge({ level }) {
  const map = {
    High:   { bg: "rgba(158,90,90,0.12)",   color: "var(--error)",   border: "rgba(158,90,90,0.3)" },
    Medium: { bg: "rgba(168,144,96,0.12)",  color: "var(--warning)", border: "rgba(168,144,96,0.3)" },
    Low:    { bg: "rgba(122,158,126,0.12)", color: "var(--success)", border: "rgba(122,158,126,0.3)" },
  };
  const s = map[level] || map.Low;
  return (
    <span style={{
      fontSize: "10px", fontWeight: 600,
      padding: "2px 8px", borderRadius: "3px",
      letterSpacing: "0.06em", textTransform: "uppercase",
      background: s.bg, color: s.color,
      border: `1px solid ${s.border}`,
      flexShrink: 0,
    }}>
      {level}
    </span>
  );
}

export function LoadingSpinner({ size = 16 }) {
  return (
    <svg className="animate-spin" width={size} height={size} viewBox="0 0 24 24"
      fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
      <path d="M12 2v4M12 18v4M4.93 4.93l2.83 2.83M16.24 16.24l2.83 2.83M2 12h4M18 12h4M4.93 19.07l2.83-2.83M16.24 7.76l2.83-2.83"/>
    </svg>
  );
}
