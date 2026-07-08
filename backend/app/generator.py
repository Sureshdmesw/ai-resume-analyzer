"""
Professional Engineering Resume Generator
Produces OEM/Tier-1 quality PDF and DOCX output.
"""
import io
import re
from docx import Document
from docx.shared import Pt, RGBColor, Inches, Cm
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.oxml.ns import qn
from docx.oxml import OxmlElement
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import ParagraphStyle
from reportlab.lib.units import inch, mm
from reportlab.lib import colors
from reportlab.platypus import (
    SimpleDocTemplate, Paragraph, Spacer, HRFlowable, KeepTogether
)
from reportlab.lib.enums import TA_LEFT, TA_CENTER, TA_JUSTIFY

SECTION_ORDER = ["summary", "skills", "experience", "projects", "education", "certifications"]

SECTION_ALIASES = {
    "summary":        ["summary", "professional summary", "objective", "profile", "about", "career summary"],
    "skills":         ["skills", "technical skills", "core competencies", "technologies", "tools", "expertise"],
    "experience":     ["experience", "work experience", "employment", "professional experience", "work history", "career history"],
    "projects":       ["projects", "personal projects", "key projects", "portfolio", "selected projects"],
    "education":      ["education", "academic background", "qualifications", "degrees", "academic"],
    "certifications": ["certifications", "certificates", "licenses", "credentials", "awards", "training"],
}

# ── Template registry ──────────────────────────────────────────────
TEMPLATES = {
    # All templates use A4 (210×297mm), consistent margins, professional typography
    "automotive_oem": {
        "name":          "Automotive OEM",
        "accent":        "#003087",
        "subaccent":     "#0066CC",
        "heading_color": "#001A4D",
        "body_color":    "#1A1A1A",
        "name_size":     22,
        "section_size":  9,
        "body_size":     9,
        "line_spacing":  13,
    },
    "tier1_engineering": {
        "name":          "Tier-1 Engineering",
        "accent":        "#1B3A6B",
        "subaccent":     "#2E6DA4",
        "heading_color": "#0D2137",
        "body_color":    "#1A1A1A",
        "name_size":     21,
        "section_size":  9,
        "body_size":     9,
        "line_spacing":  13,
    },
    "technical_leadership": {
        "name":          "Technical Leadership",
        "accent":        "#1A1A2E",
        "subaccent":     "#4A4A8A",
        "heading_color": "#0A0A1A",
        "body_color":    "#1A1A1A",
        "name_size":     23,
        "section_size":  9,
        "body_size":     9,
        "line_spacing":  13,
    },
    "cybersecurity_engineer": {
        "name":          "Cybersecurity Engineer",
        "accent":        "#006B5E",
        "subaccent":     "#00897B",
        "heading_color": "#003D35",
        "body_color":    "#1A1A1A",
        "name_size":     21,
        "section_size":  9,
        "body_size":     9,
        "line_spacing":  13,
    },
    "ai_ml_engineer": {
        "name":          "AI / ML Engineer",
        "accent":        "#4A1D96",
        "subaccent":     "#7C3AED",
        "heading_color": "#2D1060",
        "body_color":    "#1A1A1A",
        "name_size":     21,
        "section_size":  9,
        "body_size":     9,
        "line_spacing":  13,
    },
    "systems_engineering": {
        "name":          "Systems Engineering",
        "accent":        "#1A3A5C",
        "subaccent":     "#2E6DA4",
        "heading_color": "#0D2137",
        "body_color":    "#1A1A1A",
        "name_size":     21,
        "section_size":  9,
        "body_size":     9,
        "line_spacing":  13,
    },
    "executive_engineering": {
        "name":          "Executive Engineering",
        "accent":        "#1A1A1A",
        "subaccent":     "#555555",
        "heading_color": "#000000",
        "body_color":    "#1A1A1A",
        "name_size":     24,
        "section_size":  9,
        "body_size":     9,
        "line_spacing":  13,
    },
    "modern_ats_professional": {
        "name":          "Modern ATS Professional",
        "accent":        "#2C3E50",
        "subaccent":     "#3498DB",
        "heading_color": "#1A252F",
        "body_color":    "#1A1A1A",
        "name_size":     21,
        "section_size":  9,
        "body_size":     9,
        "line_spacing":  13,
    },
    "automotive_cyber_physical": {
        "name":          "Automotive Cyber-Physical Systems",
        "accent":        "#8B0000",
        "subaccent":     "#C0392B",
        "heading_color": "#3D0000",
        "body_color":    "#1A1A1A",
        "name_size":     21,
        "section_size":  9,
        "body_size":     9,
        "line_spacing":  13,
    },
    # Legacy aliases kept for backward compatibility
    "modern_professional":   {"name": "Modern ATS Professional", "_alias": "modern_ats_professional"},
    "ats_classic":           {"name": "ATS Classic",             "_alias": "modern_ats_professional"},
    "executive":             {"name": "Executive Engineering",   "_alias": "executive_engineering"},
    "minimal_corporate":     {"name": "Minimal Corporate",       "_alias": "executive_engineering"},
    "technical_engineer":    {"name": "Technical Engineer",      "_alias": "tier1_engineering"},
    "ai_software_engineer":  {"name": "AI / ML Engineer",        "_alias": "ai_ml_engineer"},
    "automotive_engineering":{"name": "Automotive Engineering",  "_alias": "automotive_oem"},
    "cyber_security":        {"name": "Cyber Security",          "_alias": "cybersecurity_engineer"},
}

DEFAULT_TEMPLATE = "modern_ats_professional"


def get_template(template_id: str) -> dict:
    tmpl = TEMPLATES.get(template_id, TEMPLATES[DEFAULT_TEMPLATE])
    if "_alias" in tmpl:
        return TEMPLATES[tmpl["_alias"]]
    return tmpl


def _parse_sections_from_text(text: str) -> dict:
    lines = text.split("\n")
    sections = {s: [] for s in SECTION_ORDER}
    current = None

    for line in lines:
        stripped = line.strip()
        if not stripped:
            continue
        lower = stripped.lower().rstrip(":")
        matched = False
        for section, aliases in SECTION_ALIASES.items():
            if any(lower == alias or lower.startswith(alias) for alias in aliases):
                current = section
                matched = True
                break
        if not matched and current:
            sections[current].append(stripped)

    if all(len(v) == 0 for v in sections.values()):
        sections["experience"] = [l.strip() for l in lines if l.strip()]

    return sections


def _hex_to_rgb(hex_color: str) -> tuple:
    h = hex_color.lstrip("#")
    return tuple(int(h[i:i+2], 16) for i in (0, 2, 4))


def _safe_xml(text: str) -> str:
    return text.replace("&", "&amp;").replace("<", "&lt;").replace(">", "&gt;")


# ── PDF generation ─────────────────────────────────────────────────

# A4 dimensions: 210mm × 297mm
# Margins: 20mm left/right, 18mm top/bottom — professional print-safe
_A4_LEFT   = 20 * mm
_A4_RIGHT  = 20 * mm
_A4_TOP    = 18 * mm
_A4_BOTTOM = 18 * mm


def generate_pdf(
    optimized_text: str,
    candidate_name: str = "Candidate",
    template_id: str = DEFAULT_TEMPLATE,
) -> bytes:
    tmpl   = get_template(template_id)
    buffer = io.BytesIO()

    doc = SimpleDocTemplate(
        buffer,
        pagesize=A4,
        leftMargin=_A4_LEFT,
        rightMargin=_A4_RIGHT,
        topMargin=_A4_TOP,
        bottomMargin=_A4_BOTTOM,
    )

    accent    = colors.HexColor(tmpl["accent"])
    subaccent = colors.HexColor(tmpl["subaccent"])
    heading_c = colors.HexColor(tmpl["heading_color"])
    body_c    = colors.HexColor(tmpl["body_color"])
    bs        = tmpl["body_size"]
    ls        = tmpl["line_spacing"]

    # ── Style definitions — no overlapping, consistent leading ─────
    name_style = ParagraphStyle(
        "Name",
        fontSize=tmpl["name_size"],
        fontName="Helvetica-Bold",
        textColor=heading_c,
        alignment=TA_CENTER,
        leading=tmpl["name_size"] * 1.25,
        spaceAfter=3,
        spaceBefore=0,
    )
    contact_style = ParagraphStyle(
        "Contact",
        fontSize=8,
        fontName="Helvetica",
        textColor=colors.HexColor("#555555"),
        alignment=TA_CENTER,
        leading=11,
        spaceAfter=6,
    )
    section_style = ParagraphStyle(
        "Section",
        fontSize=tmpl["section_size"],
        fontName="Helvetica-Bold",
        textColor=accent,
        spaceBefore=10,
        spaceAfter=2,
        leading=tmpl["section_size"] + 3,
    )
    body_style = ParagraphStyle(
        "Body",
        fontSize=bs,
        fontName="Helvetica",
        textColor=body_c,
        leading=ls,
        spaceAfter=2,
        spaceBefore=0,
        alignment=TA_LEFT,
        wordWrap="LTR",
    )
    bullet_style = ParagraphStyle(
        "Bullet",
        fontSize=bs,
        fontName="Helvetica",
        textColor=body_c,
        leading=ls,
        leftIndent=10,
        firstLineIndent=-6,
        spaceAfter=2,
        spaceBefore=0,
        wordWrap="LTR",
    )
    job_title_style = ParagraphStyle(
        "JobTitle",
        fontSize=bs + 0.5,
        fontName="Helvetica-Bold",
        textColor=colors.HexColor(tmpl["subaccent"]),
        leading=ls + 1,
        spaceAfter=1,
        spaceBefore=5,
    )

    sections = _parse_sections_from_text(optimized_text)
    story    = []

    # ── Header: name + contact line ───────────────────────────────
    # Parse contact block from top of text (lines before first section heading)
    header_lines = []
    for line in optimized_text.split("\n"):
        s = line.strip()
        if not s:
            continue
        lower = s.lower().rstrip(":")
        is_section = any(
            any(lower == alias or lower.startswith(alias) for alias in aliases)
            for aliases in SECTION_ALIASES.values()
        )
        if is_section:
            break
        header_lines.append(s)

    # Name: first header line
    display_name = header_lines[0] if header_lines else candidate_name
    story.append(Paragraph(_safe_xml(display_name), name_style))

    # Designation: second header line if present and not a contact line
    if len(header_lines) > 1 and "@" not in header_lines[1] and "+" not in header_lines[1][:3]:
        desig_style = ParagraphStyle(
            "Desig", fontSize=tmpl["body_size"] + 0.5, fontName="Helvetica",
            textColor=colors.HexColor(tmpl["subaccent"]),
            alignment=TA_CENTER, spaceAfter=2,
        )
        story.append(Paragraph(_safe_xml(header_lines[1]), desig_style))

    # Contact line: any header line containing @ or phone pattern
    for hl in header_lines[1:]:
        if "@" in hl or re.search(r"\+?\d[\d\s\-]{6,}", hl) or "linkedin" in hl.lower():
            story.append(Paragraph(_safe_xml(hl), contact_style))
            break

    story.append(HRFlowable(
        width="100%", thickness=2, color=accent,
        spaceAfter=4, spaceBefore=2,
    ))

    for section_key in SECTION_ORDER:
        content = sections.get(section_key, [])
        if not content:
            continue

        section_block = []
        section_block.append(Paragraph(section_key.upper(), section_style))
        section_block.append(HRFlowable(
            width="100%", thickness=0.5,
            color=colors.HexColor("#CCCCCC"),
            spaceAfter=3, spaceBefore=1,
        ))

        for line in content:
            safe = _safe_xml(line)
            is_bullet = line.startswith(("-", "•", "*"))
            is_job_title = (
                not is_bullet
                and len(line) < 80
                and section_key == "experience"
                and any(kw in line.lower() for kw in ["engineer", "manager", "analyst", "developer", "architect", "lead", "director", "specialist"])
            )

            if is_bullet:
                text = re.sub(r'^[-•*]+\s*', '', safe).strip()
                section_block.append(Paragraph(f"\u2022\u00a0{text}", bullet_style))
            elif is_job_title:
                section_block.append(Paragraph(safe, job_title_style))
            else:
                section_block.append(Paragraph(safe, body_style))

        section_block.append(Spacer(1, 3))
        # Keep section heading + rule + first 2 content lines together to prevent orphan headings
        story.append(KeepTogether(section_block[:4]))
        story.extend(section_block[4:])

    doc.build(story)
    return buffer.getvalue()


# ── DOCX generation ────────────────────────────────────────────────

def _add_section_border(para):
    """Add bottom border to a paragraph (section divider)."""
    pPr   = para._p.get_or_add_pPr()
    pBdr  = OxmlElement("w:pBdr")
    bottom = OxmlElement("w:bottom")
    bottom.set(qn("w:val"),   "single")
    bottom.set(qn("w:sz"),    "4")
    bottom.set(qn("w:space"), "1")
    bottom.set(qn("w:color"), "AAAAAA")
    pBdr.append(bottom)
    pPr.append(pBdr)


def _set_para_spacing(para, before_pt: float = 0, after_pt: float = 2, line_pt: float = 240):
    """Set paragraph spacing via XML."""
    pPr = para._p.get_or_add_pPr()
    pPPr = OxmlElement("w:spacing")
    pPPr.set(qn("w:before"), str(int(before_pt * 20)))
    pPPr.set(qn("w:after"),  str(int(after_pt  * 20)))
    pPPr.set(qn("w:line"),   str(int(line_pt)))
    pPPr.set(qn("w:lineRule"), "auto")
    pPr.append(pPPr)


def generate_docx(
    optimized_text: str,
    candidate_name: str = "Candidate",
    template_id: str = DEFAULT_TEMPLATE,
) -> bytes:
    tmpl = get_template(template_id)
    doc  = Document()

    # A4 page setup: 210mm × 297mm, 20mm margins
    for sec in doc.sections:
        sec.page_width    = Cm(21.0)
        sec.page_height   = Cm(29.7)
        sec.top_margin    = Cm(1.8)
        sec.bottom_margin = Cm(1.8)
        sec.left_margin   = Cm(2.0)
        sec.right_margin  = Cm(2.0)

    accent_rgb   = _hex_to_rgb(tmpl["accent"])
    subaccent_rgb= _hex_to_rgb(tmpl["subaccent"])
    heading_rgb  = _hex_to_rgb(tmpl["heading_color"])

    # ── Parse contact header from top of text ─────────────────────
    header_lines = []
    for line in optimized_text.split("\n"):
        s = line.strip()
        if not s:
            continue
        lower = s.lower().rstrip(":")
        is_section = any(
            any(lower == alias or lower.startswith(alias) for alias in aliases)
            for aliases in SECTION_ALIASES.values()
        )
        if is_section:
            break
        header_lines.append(s)

    display_name = header_lines[0] if header_lines else candidate_name

    # Name
    name_para = doc.add_paragraph()
    name_para.alignment = WD_ALIGN_PARAGRAPH.CENTER
    _set_para_spacing(name_para, before_pt=0, after_pt=2, line_pt=276)
    run = name_para.add_run(display_name)
    run.bold = True
    run.font.size = Pt(tmpl["name_size"])
    run.font.color.rgb = RGBColor(*heading_rgb)

    # Designation line
    if len(header_lines) > 1 and "@" not in header_lines[1] and not re.match(r"\+?\d", header_lines[1]):
        desig_para = doc.add_paragraph()
        desig_para.alignment = WD_ALIGN_PARAGRAPH.CENTER
        _set_para_spacing(desig_para, before_pt=0, after_pt=2, line_pt=240)
        dr = desig_para.add_run(header_lines[1])
        dr.font.size = Pt(tmpl["body_size"] + 0.5)
        dr.font.color.rgb = RGBColor(*subaccent_rgb)

    # Contact line
    for hl in header_lines[1:]:
        if "@" in hl or re.search(r"\+?\d[\d\s\-]{6,}", hl) or "linkedin" in hl.lower():
            contact_para = doc.add_paragraph()
            contact_para.alignment = WD_ALIGN_PARAGRAPH.CENTER
            _set_para_spacing(contact_para, before_pt=0, after_pt=4, line_pt=240)
            cr = contact_para.add_run(hl)
            cr.font.size = Pt(8.5)
            cr.font.color.rgb = RGBColor(85, 85, 85)
            break

    # Accent rule under header
    rule_para = doc.add_paragraph()
    _set_para_spacing(rule_para, before_pt=0, after_pt=6, line_pt=240)
    pPr  = rule_para._p.get_or_add_pPr()
    pBdr = OxmlElement("w:pBdr")
    bot  = OxmlElement("w:bottom")
    bot.set(qn("w:val"),   "single")
    bot.set(qn("w:sz"),    "12")
    bot.set(qn("w:space"), "1")
    bot.set(qn("w:color"), tmpl["accent"].lstrip("#"))
    pBdr.append(bot)
    pPr.append(pBdr)

    sections = _parse_sections_from_text(optimized_text)

    for section_key in SECTION_ORDER:
        content = sections.get(section_key, [])
        if not content:
            continue

        # Section heading
        h_para = doc.add_paragraph()
        _set_para_spacing(h_para, before_pt=9, after_pt=2, line_pt=240)
        h_run = h_para.add_run(section_key.upper())
        h_run.bold = True
        h_run.font.size = Pt(tmpl["section_size"])
        h_run.font.color.rgb = RGBColor(*accent_rgb)
        _add_section_border(h_para)

        for line in content:
            is_bullet = line.startswith(("-", "•", "*"))
            is_job_title = (
                not is_bullet
                and len(line) < 80
                and section_key == "experience"
                and any(kw in line.lower() for kw in ["engineer", "manager", "analyst", "developer", "architect", "lead", "director", "specialist"])
            )

            p = doc.add_paragraph()
            _set_para_spacing(p, before_pt=0, after_pt=1.5, line_pt=240)

            if is_bullet:
                clean_text = re.sub(r'^[-•*]+\s*', '', line).strip()
                p.style = "List Bullet"
                run = p.add_run(clean_text)
                run.font.size = Pt(tmpl["body_size"])
            elif is_job_title:
                run = p.add_run(line)
                run.bold = True
                run.font.size = Pt(tmpl["body_size"] + 0.5)
                run.font.color.rgb = RGBColor(*subaccent_rgb)
            else:
                run = p.add_run(line)
                run.font.size = Pt(tmpl["body_size"])

    buffer = io.BytesIO()
    doc.save(buffer)
    return buffer.getvalue()


# ── Utilities ──────────────────────────────────────────────────────

def extract_candidate_name(resume_text: str) -> str:
    for line in resume_text.split("\n"):
        stripped = line.strip()
        if (stripped
                and 1 < len(stripped.split()) <= 5
                and not re.search(r"[@/\\|@\d:()]", stripped)
                and not any(kw in stripped.lower() for kw in ["resume", "cv", "curriculum", "engineer", "summary"])):
            return stripped
    return "Candidate"
