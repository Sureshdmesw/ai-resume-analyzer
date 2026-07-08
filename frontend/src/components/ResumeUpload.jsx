import { useCallback, useState } from "react";
import { useDropzone } from "react-dropzone";

export default function ResumeUpload({ file, onFile }) {
  const [dragOver, setDragOver] = useState(false);

  const onDrop = useCallback((accepted) => {
    setDragOver(false);
    if (accepted[0]) onFile(accepted[0]);
  }, [onFile]);

  const { getRootProps, getInputProps } = useDropzone({
    onDrop,
    onDragEnter: () => setDragOver(true),
    onDragLeave: () => setDragOver(false),
    accept: {
      "application/pdf": [".pdf"],
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document": [".docx"],
    },
    maxFiles: 1,
    maxSize: 5 * 1024 * 1024,
  });

  const sizeKB = file ? (file.size / 1024).toFixed(1) : null;

  return (
    <div
      {...getRootProps()}
      style={{
        background: dragOver ? "rgba(192,192,192,0.04)" : "var(--bg-panel)",
        border: `1px solid ${dragOver ? "var(--silver)" : file ? "rgba(122,158,126,0.4)" : "var(--border-silver)"}`,
        borderRadius: "12px",
        padding: "32px 24px",
        minHeight: "220px",
        display: "flex", flexDirection: "column",
        alignItems: "center", justifyContent: "center",
        gap: "16px", cursor: "pointer",
        transition: "all 0.2s",
        borderStyle: "dashed",
      }}
    >
      <input {...getInputProps()} />

      <div style={{
        width: 48, height: 48, borderRadius: "10px",
        background: "var(--bg-elevated)",
        border: `1px solid ${file ? "rgba(122,158,126,0.35)" : "var(--border-silver)"}`,
        display: "flex", alignItems: "center", justifyContent: "center",
        transition: "all 0.2s",
      }}>
        {file ? (
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="var(--success)" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
            <polyline points="20 6 9 17 4 12"/>
          </svg>
        ) : (
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="var(--text-muted)" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
            <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/>
            <polyline points="14 2 14 8 20 8"/>
            <line x1="12" y1="18" x2="12" y2="12"/>
            <line x1="9" y1="15" x2="15" y2="15"/>
          </svg>
        )}
      </div>

      {file ? (
        <div style={{ textAlign: "center", display: "flex", flexDirection: "column", gap: "4px" }}>
          <p style={{ fontSize: "13px", fontWeight: 500, color: "var(--success)" }}>{file.name}</p>
          <p style={{ fontSize: "11px", color: "var(--text-muted)" }}>{sizeKB} KB — Click to replace</p>
          <span style={{
            display: "inline-block", marginTop: "4px",
            padding: "2px 8px", borderRadius: "3px",
            fontSize: "10px", fontWeight: 600, letterSpacing: "0.08em",
            background: "rgba(122,158,126,0.1)", color: "var(--success)",
            border: "1px solid rgba(122,158,126,0.25)",
          }}>
            {file.name.split(".").pop().toUpperCase()}
          </span>
        </div>
      ) : (
        <div style={{ textAlign: "center", display: "flex", flexDirection: "column", gap: "6px", alignItems: "center" }}>
          <p style={{ fontSize: "13px", fontWeight: 500, color: "var(--text-secondary)" }}>
            {dragOver ? "Release to upload" : "Drag & drop your resume"}
          </p>
          <p style={{ fontSize: "11px", color: "var(--text-muted)" }}>PDF or DOCX — Maximum 5 MB</p>
          <button
            type="button"
            style={{
              marginTop: "6px", padding: "7px 16px",
              fontSize: "11px", fontWeight: 500, letterSpacing: "0.04em",
              borderRadius: "6px", cursor: "pointer",
              background: "var(--bg-elevated)",
              border: "1px solid var(--border-silver)",
              color: "var(--text-secondary)",
              transition: "border-color 0.15s",
            }}
            onMouseEnter={e => e.currentTarget.style.borderColor = "var(--silver)"}
            onMouseLeave={e => e.currentTarget.style.borderColor = "var(--border-silver)"}
          >
            Browse File
          </button>
        </div>
      )}
    </div>
  );
}
