import pdfplumber
import docx
import re
from io import BytesIO

SECTION_PATTERNS = {
    "skills":         r"(skills|technical skills|core competencies|technologies|tools)",
    "experience":     r"(experience|work experience|employment|professional experience|work history)",
    "education":      r"(education|academic|qualifications|degrees)",
    "projects":       r"(projects|personal projects|key projects|portfolio)",
    "certifications": r"(certifications|certificates|licenses|credentials|awards)",
}

# ── Artifact cleaning ──────────────────────────────────────────────
_CID_RE      = re.compile(r"\(cid:\d+\)")
_CTRL_RE     = re.compile(r"[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]")
_MULTI_SP    = re.compile(r"[ \t]{2,}")
_MULTI_NL    = re.compile(r"\n{3,}")
_STRAY_SEMI  = re.compile(r"(?<=[A-Za-z&])\s*;\s*(?=[A-Za-z\s])")   # GD&T; → GD&T
_BULLET_JUNK = re.compile(r"^[\uf0b7\uf0a7\u25cf\u2022\u2023\u25e6\u2043\*]+\s*", re.MULTILINE)


def clean_text(text: str) -> str:
    text = _CID_RE.sub("", text)                    # remove (cid:127) artifacts
    text = _CTRL_RE.sub("", text)                   # remove control chars
    text = text.replace("\u00a0", " ")              # non-breaking space
    text = text.replace("\u2019", "'").replace("\u2018", "'")
    text = text.replace("\u201c", '"').replace("\u201d", '"')
    text = text.replace("\u2013", "-").replace("\u2014", "-")
    text = _STRAY_SEMI.sub(lambda m: m.group().rstrip("; "), text)
    text = _BULLET_JUNK.sub("- ", text)             # normalise exotic bullets → -
    text = _MULTI_SP.sub(" ", text)
    text = _MULTI_NL.sub("\n\n", text)
    return text.strip()


def extract_text_from_pdf(file_bytes: bytes) -> str:
    with pdfplumber.open(BytesIO(file_bytes)) as pdf:
        pages = []
        for page in pdf.pages:
            raw = page.extract_text(x_tolerance=2, y_tolerance=3) or ""
            pages.append(raw)
        return clean_text("\n".join(pages))


def extract_text_from_docx(file_bytes: bytes) -> str:
    doc = docx.Document(BytesIO(file_bytes))
    return clean_text("\n".join(p.text for p in doc.paragraphs))


def detect_sections(text: str) -> dict:
    lines = text.split("\n")
    sections = {k: [] for k in SECTION_PATTERNS}
    current_section = None

    for line in lines:
        line_lower = line.lower().strip()
        matched = False
        for section, pattern in SECTION_PATTERNS.items():
            if re.search(pattern, line_lower) and len(line_lower) < 60:
                current_section = section
                matched = True
                break
        if not matched and current_section and line.strip():
            sections[current_section].append(line.strip())

    return {k: "\n".join(v) for k, v in sections.items()}


def detect_ats_formatting_issues(file_bytes: bytes, filename: str) -> list:
    issues = []
    if filename.endswith(".pdf"):
        with pdfplumber.open(BytesIO(file_bytes)) as pdf:
            for page in pdf.pages:
                if page.images:
                    issues.append("Contains images/icons which ATS cannot parse")
                    break
                if page.extract_tables():
                    issues.append("Contains tables which may break ATS parsing")
                    break
                words = page.extract_words()
                if words:
                    x_positions = [w["x0"] for w in words]
                    if max(x_positions) - min(x_positions) > page.width * 0.5:
                        if len(set(round(x / 50) for x in x_positions)) > 6:
                            issues.append("Possible multi-column layout detected")
                            break
    return issues


def parse_resume(file_bytes: bytes, filename: str) -> dict:
    if filename.endswith(".pdf"):
        text = extract_text_from_pdf(file_bytes)
    elif filename.endswith(".docx"):
        text = extract_text_from_docx(file_bytes)
    else:
        raise ValueError("Unsupported file format")

    sections = detect_sections(text)
    formatting_issues = detect_ats_formatting_issues(file_bytes, filename)

    if not re.search(r"[\w.+-]+@[\w-]+\.\w+", text):
        formatting_issues.append("Missing email address")
    if not re.search(r"(\+?\d[\d\s\-().]{7,}\d)", text):
        formatting_issues.append("Missing phone number")

    return {
        "full_text": text,
        "sections": sections,
        "formatting_issues": formatting_issues,
        "char_count": len(text),
        "word_count": len(text.split()),
    }
