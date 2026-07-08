"""
AI Resume Reconstruction Engine
Rebuilds resumes completely — professional, human-quality, recruiter-grade.
Supports: Fresher Mode, Experienced Mode, Role-Specific, Domain-Aware.
"""
import re
import requests

OLLAMA_BASE_URL = "http://localhost:11434"
OLLAMA_MODEL    = "tinyllama"

DOMAIN_PROFILES = {
    "automotive_safety": {
        "label": "Automotive Safety Engineering",
        "keywords": ["iso 26262","asil","dfmea","apqp","ppap","dvp&r","homologation","restraint","airbag","fusa"],
        "action_verbs": ["Led","Engineered","Validated","Coordinated","Released","Executed","Delivered","Managed","Designed","Qualified"],
        "skill_groups": {
            "Functional Safety": ["ISO 26262","ASIL-D","DFMEA","PFMEA","APQP","PPAP","DVP&R","FuSa"],
            "Restraint Systems": ["DAB","KAB","SAB","PAB","CAB","Squib","Inflator","Pretensioner"],
            "Vehicle Networks":  ["CAN bus","CAN FD","LIN bus","AUTOSAR","UDS","DoIP"],
            "Tools & Methods":   ["GD&T","V-Model","HiL","SiL","CATIA","MATLAB","Simulink"],
        },
    },
    "cybersecurity": {
        "label": "Automotive Cybersecurity Engineering",
        "keywords": ["iso/sae 21434","tara","stride","secoc","hsm","pki","secure boot","threat","vulnerability"],
        "action_verbs": ["Architected","Assessed","Implemented","Hardened","Validated","Designed","Conducted","Integrated","Delivered","Led"],
        "skill_groups": {
            "Cybersecurity Standards": ["ISO/SAE 21434","SAE J3061","UNECE WP.29","TARA"],
            "Security Engineering":    ["STRIDE","SecOC","HSM","PKI","Secure Boot","OTA"],
            "Protocols & Networks":    ["CAN bus","Ethernet","SOME/IP","DoIP","TLS","IPsec"],
            "Tools":                   ["Wireshark","CANalyzer","Vector Tools","Python","Git"],
        },
    },
    "ai_ml": {
        "label": "AI / ML Engineering",
        "keywords": ["pytorch","tensorflow","machine learning","deep learning","llm","mlops","hugging face","langchain"],
        "action_verbs": ["Designed","Developed","Deployed","Optimized","Engineered","Built","Trained","Implemented","Delivered","Led"],
        "skill_groups": {
            "AI/ML Frameworks":   ["PyTorch","TensorFlow","scikit-learn","Hugging Face","LangChain"],
            "Languages":          ["Python","SQL","Bash"],
            "MLOps & Deployment": ["Docker","Kubernetes","CI/CD","MLflow","FastAPI"],
            "Data & Analytics":   ["Pandas","NumPy","Spark","PostgreSQL"],
        },
    },
    "systems_engineering": {
        "label": "Systems Engineering",
        "keywords": ["v-model","mbse","sysml","doors","hil","sil","mil","autosar","requirements","system integration"],
        "action_verbs": ["Managed","Coordinated","Validated","Integrated","Designed","Led","Executed","Delivered","Architected","Owned"],
        "skill_groups": {
            "Systems Methods":  ["V-Model","MBSE","SysML","DOORS","FMEA","FTA"],
            "Testing":          ["HiL","SiL","MiL","Test Automation","Regression Testing"],
            "Vehicle Networks": ["CAN bus","AUTOSAR","LIN bus","Ethernet"],
            "Tools":            ["MATLAB","Simulink","CATIA","Python","Git"],
        },
    },
    "generic": {
        "label": "Engineering",
        "keywords": ["systems design","requirements","fmea","agile","scrum","python","git"],
        "action_verbs": ["Led","Delivered","Designed","Developed","Managed","Implemented","Coordinated","Built","Optimized","Executed"],
        "skill_groups": {
            "Engineering":        ["Systems Design","Requirements Management","V-Model","FMEA"],
            "Software":           ["Python","Git","CI/CD","Docker"],
            "Project Management": ["Agile","Scrum","Cross-functional Collaboration"],
        },
    },
}

_SUMMARY = {
    "automotive_safety": (
        "{title} with {exp} of experience in automotive restraint systems, functional safety (ISO 26262), "
        "and cross-functional product development across passenger vehicle platforms. Proven track record "
        "in DFMEA, APQP/PPAP, DVP&R, and homologation activities. Adept at leading validation programs "
        "and collaborating with OEM and Tier-1 stakeholders to deliver safety-critical systems on schedule "
        "and within quality targets."
    ),
    "cybersecurity": (
        "{title} with {exp} of experience in threat analysis (TARA), ISO/SAE 21434 compliance, and secure "
        "embedded systems design. Skilled in STRIDE threat modelling, SecOC, HSM integration, and OTA "
        "security architecture. Experienced in bridging functional safety and cybersecurity requirements "
        "across AUTOSAR-based ECU development programs for OEM and Tier-1 environments."
    ),
    "ai_ml": (
        "{title} with {exp} of experience designing and deploying machine learning pipelines, LLM-based "
        "applications, and production data systems. Proficient in Python, PyTorch, and MLOps practices "
        "including CI/CD, model monitoring, and scalable deployment. Experienced in translating complex "
        "business requirements into maintainable, high-performance AI solutions."
    ),
    "systems_engineering": (
        "{title} with {exp} of experience in requirements management, V-Model development lifecycle, and "
        "cross-domain hardware/software integration. Skilled in HiL/SiL/MiL testing, DFMEA, and "
        "system-level validation across automotive and embedded platforms. Experienced in coordinating "
        "multi-disciplinary teams across OEM and Tier-1 supplier environments."
    ),
    "generic": (
        "{title} with {exp} of experience delivering complex technical programs across cross-functional "
        "teams. Skilled in system design, validation, and stakeholder management. Proven ability to drive "
        "technical excellence and deliver results in fast-paced, quality-critical engineering environments."
    ),
}

_FRESHER_SUMMARY = {
    "automotive_safety": (
        "Motivated {title} with strong academic foundation in automotive systems, functional safety, and "
        "vehicle dynamics. Hands-on experience through academic projects and internships in restraint "
        "systems, DFMEA, and APQP methodologies. Eager to contribute technical expertise to OEM and "
        "Tier-1 engineering programs."
    ),
    "cybersecurity": (
        "Aspiring {title} with academic grounding in cybersecurity principles, threat modelling, and "
        "embedded systems security. Completed coursework and projects in TARA, STRIDE analysis, and "
        "secure communication protocols. Committed to building a career in automotive cybersecurity "
        "aligned with ISO/SAE 21434 standards."
    ),
    "ai_ml": (
        "Emerging {title} with strong foundation in machine learning, deep learning, and data engineering. "
        "Delivered academic and personal projects using PyTorch, scikit-learn, and Python-based ML "
        "pipelines. Passionate about building production-grade AI systems and contributing to "
        "cross-functional data science teams."
    ),
    "systems_engineering": (
        "Driven {title} with academic background in systems engineering, embedded systems, and V-Model "
        "development processes. Completed projects involving requirements management, system integration, "
        "and HiL/SiL testing concepts. Ready to contribute to complex engineering programs in "
        "automotive and embedded domains."
    ),
    "generic": (
        "Motivated {title} with strong technical foundation and hands-on project experience. "
        "Demonstrated ability to apply engineering principles to real-world problems through academic "
        "projects, internships, and collaborative team environments. Eager to contribute to "
        "engineering excellence in a professional setting."
    ),
}

_ENRICHMENTS = {
    "automotive_safety": [
        "supporting DFMEA, APQP, and homologation compliance",
        "across passenger vehicle platforms in collaboration with OEM and Tier-1 stakeholders",
        "ensuring alignment with ISO 26262 functional safety requirements",
        "coordinating cross-functional engineering reviews and design release activities",
        "supporting DVP&R planning and validation milestone tracking",
    ],
    "cybersecurity": [
        "in alignment with ISO/SAE 21434 cybersecurity engineering requirements",
        "conducting TARA and STRIDE-based threat modelling activities",
        "supporting SecOC and HSM integration for secure ECU communication",
        "coordinating with OEM security teams on vulnerability assessment and remediation",
        "ensuring compliance with UNECE WP.29 cybersecurity regulations",
    ],
    "ai_ml": [
        "achieving measurable improvements in model accuracy and inference performance",
        "deployed to production using CI/CD pipelines and containerised infrastructure",
        "in collaboration with cross-functional data science and engineering teams",
        "supporting MLOps practices including model versioning, monitoring, and retraining",
        "aligned with business objectives and scalability requirements",
    ],
    "systems_engineering": [
        "across the full V-Model development lifecycle from requirements to validation",
        "coordinating HiL/SiL test execution and defect resolution",
        "supporting system integration and interface management activities",
        "in collaboration with software, hardware, and validation engineering teams",
        "ensuring traceability from system requirements to test evidence",
    ],
    "generic": [
        "delivering measurable improvements in quality and efficiency",
        "in collaboration with cross-functional engineering teams",
        "aligned with project timelines and quality targets",
        "supporting continuous improvement and technical excellence initiatives",
    ],
}

_WEAK_VERB_MAP = {
    r"\bworked on\b":            "Led development of",
    r"\bhelped with\b":          "Contributed to",
    r"\bwas responsible for\b":  "Owned and managed",
    r"\bwas involved in\b":      "Actively contributed to",
    r"\bparticipated in\b":      "Collaborated on",
    r"\bassisted (?:with|in)\b": "Supported",
    r"\bdid\b":                  "Executed",
    r"\bmade\b":                 "Developed",
    r"\bused\b":                 "Leveraged",
    r"\bhandled\b":              "Managed",
    r"\bwas part of\b":          "Contributed to",
    r"\btried to\b":             "Worked to",
    r"\bhelped\b":               "Supported",
    r"\btested\b":               "Validated",
    r"\bfixed\b":                "Resolved",
    r"\bwrote\b":                "Authored",
    r"\bset up\b":               "Configured and deployed",
    r"\bworked with\b":          "Collaborated with",
    r"\bresponsible for\b":      "Accountable for",
}

_DOMAIN_NORM = {
    r"\bdfmea\b": "DFMEA", r"\bpfmea\b": "PFMEA", r"\bapqp\b": "APQP",
    r"\bppap\b": "PPAP", r"\bdvp&r\b": "DVP&R", r"\bgd&t\b": "GD&T",
    r"\basil-?d\b": "ASIL-D", r"\basil-?b\b": "ASIL-B",
    r"\biso\s*26262\b": "ISO 26262", r"\biso.?sae\s*21434\b": "ISO/SAE 21434",
    r"\btara\b": "TARA", r"\bstride\b": "STRIDE", r"\bv-model\b": "V-Model",
    r"\bhil\b": "HiL", r"\bsil\b": "SiL", r"\bmil\b": "MiL",
    r"\bcanfd\b": "CAN FD", r"\bautosar\b": "AUTOSAR", r"\bmisra\b": "MISRA C",
    r"\bsomeip\b": "SOME/IP", r"\bdoip\b": "DoIP", r"\buds\b": "UDS",
    r"\bota\b": "OTA", r"\becus?\b": "ECU", r"\badas\b": "ADAS",
    r"\bfusa\b": "FuSa", r"\bhsm\b": "HSM", r"\bsecoc\b": "SecOC",
    r"\bpki\b": "PKI", r"\bmlops\b": "MLOps", r"\bci/cd\b": "CI/CD",
    r"\bdab\b": "DAB", r"\bkab\b": "KAB", r"\bsab\b": "SAB",
    r"\bpab\b": "PAB", r"\bcab\b": "CAB",
}


# ── Contact header extraction ──────────────────────────────────────

def extract_contact_header(resume_text: str) -> dict:
    """Extract name, designation, email, phone, LinkedIn from raw resume text."""
    lines = [l.strip() for l in resume_text.split("\n") if l.strip()]

    name = ""
    for line in lines[:6]:
        if (1 < len(line.split()) <= 5
                and not re.search(r"[@/|\d:()]", line)
                and not any(kw in line.lower() for kw in
                            ["resume", "cv", "engineer", "summary", "profile", "objective"])):
            name = line
            break

    designation = ""
    title_kws = ["engineer", "manager", "analyst", "developer", "architect", "lead",
                 "director", "specialist", "consultant", "designer", "scientist", "learner"]
    for line in lines[:12]:
        if any(kw in line.lower() for kw in title_kws) and len(line) < 120:
            designation = line
            break

    email_m    = re.search(r"[\w.+-]+@[\w-]+\.\w+", resume_text)
    phone_m    = re.search(r"(\+?[\d][\d\s\-().]{7,}\d)", resume_text)
    linkedin_m = re.search(r"linkedin\.com/in/[\w\-]+", resume_text, re.IGNORECASE)
    location_m = re.search(
        r"\b([A-Z][a-z]+(?:\s[A-Z][a-z]+)*,\s*(?:India|Germany|USA|UK|France|Japan|Canada|Australia))\b",
        resume_text
    )

    return {
        "name":        name,
        "designation": designation,
        "email":       email_m.group() if email_m else "",
        "phone":       phone_m.group().strip() if phone_m else "",
        "linkedin":    linkedin_m.group() if linkedin_m else "",
        "location":    location_m.group() if location_m else "",
    }


def format_contact_block(contact: dict) -> str:
    """Format contact info as a clean text header block for the reconstructed resume."""
    lines = []
    if contact["name"]:
        lines.append(contact["name"].upper())
    if contact["designation"]:
        lines.append(contact["designation"])
    parts = []
    if contact["email"]:    parts.append(f"Email: {contact['email']}")
    if contact["phone"]:    parts.append(f"Phone: {contact['phone']}")
    if contact["linkedin"]: parts.append(f"LinkedIn: {contact['linkedin']}")
    if contact["location"]: parts.append(contact["location"])
    if parts:
        lines.append(" | ".join(parts))
    return "\n".join(lines)


# ── Core helpers ───────────────────────────────────────────────────

def _detect_domain(text: str) -> str:
    t = text.lower()
    scores = {
        "automotive_safety":   sum(1 for kw in DOMAIN_PROFILES["automotive_safety"]["keywords"] if kw in t),
        "cybersecurity":       sum(1 for kw in DOMAIN_PROFILES["cybersecurity"]["keywords"] if kw in t),
        "ai_ml":               sum(1 for kw in DOMAIN_PROFILES["ai_ml"]["keywords"] if kw in t),
        "systems_engineering": sum(1 for kw in DOMAIN_PROFILES["systems_engineering"]["keywords"] if kw in t),
    }
    best = max(scores, key=scores.get)
    return best if scores[best] >= 2 else "generic"


def _estimate_experience(text: str) -> str:
    years = re.findall(r"(20\d{2}|19\d{2})", text)
    if len(years) >= 2:
        span = max(int(y) for y in years) - min(int(y) for y in years)
        if span >= 10: return "10+ years"
        if span >= 8:  return "8+ years"
        if span >= 5:  return "5+ years"
        if span >= 3:  return "3+ years"
        return "2+ years"
    return "several years"


def _detect_title(text: str, target_role: str = "") -> str:
    if target_role and len(target_role) > 3:
        return target_role.strip().title()
    patterns = [
        (r"senior\s+\w+\s+engineer",  "Senior Engineer"),
        (r"lead\s+\w+\s+engineer",     "Lead Engineer"),
        (r"principal\s+engineer",      "Principal Engineer"),
        (r"systems?\s+engineer",       "Systems Engineer"),
        (r"safety\s+engineer",         "Safety Engineer"),
        (r"software\s+engineer",       "Software Engineer"),
        (r"validation\s+engineer",     "Validation Engineer"),
        (r"cybersecurity\s+engineer",  "Cybersecurity Engineer"),
        (r"ai\s+engineer",             "AI Engineer"),
        (r"ml\s+engineer",             "ML Engineer"),
        (r"product\s+engineer",        "Product Engineer"),
        (r"design\s+engineer",         "Design Engineer"),
    ]
    t = text.lower()
    for pattern, title in patterns:
        if re.search(pattern, t):
            return title
    return "Engineering Professional"


def _fix_verbs(text: str) -> str:
    for pattern, replacement in _WEAK_VERB_MAP.items():
        text = re.sub(pattern, replacement, text, flags=re.IGNORECASE)
    return text


def _normalise(text: str) -> str:
    for pattern, replacement in _DOMAIN_NORM.items():
        text = re.sub(pattern, replacement, text, flags=re.IGNORECASE)
    return text


def _rewrite_bullet(line: str, domain: str, enrichments: list, idx: int) -> str:
    clean = line.strip().lstrip("-•* ").strip()
    if not clean:
        return ""
    clean = _fix_verbs(clean)
    clean = _normalise(clean)
    if len(clean.split()) < 12 and enrichments:
        phrase = enrichments[idx % len(enrichments)]
        if phrase.lower() not in clean.lower():
            clean = clean.rstrip(".") + ", " + phrase
    clean = clean[0].upper() + clean[1:]
    if not clean.endswith((".", ";")):
        clean += "."
    return clean


def _call_ollama(prompt: str, max_tokens: int = 120) -> str:
    try:
        resp = requests.post(
            f"{OLLAMA_BASE_URL}/api/generate",
            json={
                "model": OLLAMA_MODEL,
                "prompt": prompt,
                "stream": False,
                "options": {
                    "num_predict": max_tokens,
                    "temperature": 0.4,
                    "top_p": 0.85,
                    "repeat_penalty": 1.2,
                    "stop": ["\n\n", "###", "Original:", "Note:", "Input:"],
                },
            },
            timeout=45,
        )
        resp.raise_for_status()
        out = resp.json().get("response", "").strip()
        if len(out) < 12 or out.lower()[:6] in ("sure,", "here ", "i wil", "as an"):
            return ""
        return out
    except Exception:
        return ""


def _llm_bullet(bullet: str, domain: str) -> str:
    ctx = DOMAIN_PROFILES.get(domain, DOMAIN_PROFILES["generic"])["label"]
    out = _call_ollama(
        f"Rewrite as one professional {ctx} resume bullet. "
        f"Start with a strong action verb. Show ownership and technical impact. 20 words max.\n"
        f"Input: {bullet}\nOutput:",
        max_tokens=60,
    )
    if out and len(out) > 12:
        out = out[0].upper() + out[1:]
        if not out.endswith("."): out += "."
        return out
    return ""


def _build_skills_section(original_skills: str, domain: str, missing_kws: list) -> str:
    existing = {s.strip().lower() for s in re.split(r"[,\n|•\-]", original_skills) if s.strip()}
    groups   = DOMAIN_PROFILES.get(domain, DOMAIN_PROFILES["generic"])["skill_groups"]
    lines    = []
    if original_skills.strip():
        lines.append(original_skills.strip())
    missing_lower = " ".join(missing_kws).lower()
    for category, skills in groups.items():
        to_add = [
            s for s in skills
            if s.lower() not in existing
            and (s.lower() in missing_lower or any(w in missing_lower for w in s.lower().split()))
        ]
        if to_add:
            lines.append(f"{category}: {', '.join(to_add)}")
    return "\n".join(lines)


def _build_experience_section(exp_text: str, domain: str, mode: str) -> str:
    enrichments = _ENRICHMENTS.get(domain, _ENRICHMENTS["generic"])
    lines       = exp_text.split("\n")
    result      = []
    bullet_idx  = 0
    for line in lines:
        stripped = line.strip()
        if not stripped:
            continue
        is_bullet = stripped.startswith(("-", "•", "*")) or (
            len(stripped) < 120 and stripped and stripped[0].islower()
        )
        if is_bullet:
            rewritten = _rewrite_bullet(stripped, domain, enrichments, bullet_idx)
            if rewritten:
                if mode == "experienced":
                    llm_out = _llm_bullet(rewritten, domain)
                    if llm_out:
                        rewritten = llm_out
                result.append("- " + rewritten)
                bullet_idx += 1
        else:
            result.append(_normalise(stripped))
    return "\n".join(result)


def _build_summary(original: str, domain: str, resume_text: str, jd: str,
                   mode: str, target_role: str) -> str:
    title = _detect_title(resume_text, target_role)
    exp   = _estimate_experience(resume_text)
    if len(original.strip()) > 120 and mode == "experienced":
        enhanced = _fix_verbs(_normalise(original.strip()))
        llm_out = _call_ollama(
            f"Improve this engineering professional summary. 3 sentences. ATS-optimized. "
            f"No explanation. Target role: {target_role or 'engineering'}.\n"
            f"Job context: {jd[:200]}\nSummary: {enhanced[:350]}\nImproved:",
            max_tokens=130,
        )
        if llm_out and len(llm_out) > 60:
            return llm_out
        return enhanced
    templates = _FRESHER_SUMMARY if mode == "fresher" else _SUMMARY
    template  = templates.get(domain, templates["generic"])
    return template.format(title=title, exp=exp if mode != "fresher" else "academic and project")


# Recruiter-grade quality signals
_LEADERSHIP_PATTERNS = [
    r"\b(led|owned|drove|directed|oversaw|championed|spearheaded)\b",
    r"\b(cross-functional|stakeholder|program|initiative|strategy)\b",
    r"\b(reduced|improved|increased|achieved|saved|accelerated)\s+\w+\s+by\b",
]
_DEPTH_SIGNALS = [
    r"\b(architecture|system.level|end-to-end|lifecycle|framework|platform)\b",
    r"\b(iso 26262|iso.?sae 21434|asil|autosar|v-model|requirements|traceability)\b",
    r"\b(validation|verification|qualification|integration|compliance|specification)\b",
    r"\b(hil|sil|dfmea|pfmea|apqp|tara|stride|pytorch|kubernetes|mlops)\b",
]


def _validate_quality(text: str, domain: str) -> dict:
    """
    Recruiter-grade quality validation.
    Generates high-value professional guidance — not shallow keyword suggestions.
    """
    issues = []
    score  = 100
    text_lower = text.lower()
    bullet_lines = [l.strip() for l in text.split("\n") if l.strip().startswith("-")]
    word_count   = len(text.split())

    # Content depth
    if word_count < 200:
        issues.append("Resume content is too brief — expand experience descriptions with technical context and ownership statements")
        score -= 20
    elif word_count < 350:
        issues.append("Strengthen content depth — add technical context, validation scope, and cross-functional coordination details")
        score -= 8

    # Bullet quality
    if len(bullet_lines) < 4:
        issues.append("Insufficient achievement statements — add 6–8 engineering accomplishment bullets per role with measurable outcomes")
        score -= 15

    # Action verb quality
    verbs = DOMAIN_PROFILES.get(domain, DOMAIN_PROFILES["generic"])["action_verbs"]
    verb_hits = sum(1 for b in bullet_lines if any(b.lstrip("- ").startswith(v) for v in verbs))
    if bullet_lines and verb_hits / len(bullet_lines) < 0.5:
        issues.append("Strengthen engineering ownership language — lead bullets with verbs like Led, Engineered, Delivered, Validated, Architected")
        score -= 10

    # Leadership visibility
    leadership_hits = sum(
        1 for p in _LEADERSHIP_PATTERNS
        if re.search(p, text_lower, re.IGNORECASE)
    )
    if leadership_hits < 2:
        issues.append("Improve leadership and ownership visibility — highlight cross-functional coordination, program ownership, and stakeholder management")
        score -= 8

    # Technical depth
    depth_hits = sum(
        1 for p in _DEPTH_SIGNALS
        if re.search(p, text_lower, re.IGNORECASE)
    )
    if depth_hits < 2:
        issues.append("Increase technical depth — reference system-level architecture, engineering standards, and domain-specific methodologies")
        score -= 10

    # Domain-specific guidance
    domain_guidance = {
        "automotive_safety": [
            (r"\b(dfmea|apqp|ppap|dvp.?r)\b", "Expand validation ownership within restraint system lifecycle — reference DFMEA, APQP, DVP&R activities explicitly"),
            (r"\b(iso 26262|asil|fusa)\b",     "Strengthen functional safety positioning — reference ASIL classification, safety analysis, and ISO 26262 compliance activities"),
        ],
        "cybersecurity": [
            (r"\b(tara|stride|threat)\b",       "Deepen cybersecurity engineering visibility — reference TARA methodology, threat modelling scope, and ISO/SAE 21434 alignment"),
            (r"\b(secoc|hsm|pki)\b",            "Strengthen secure systems integration contribution — reference SecOC, HSM, and cryptographic architecture involvement"),
        ],
        "ai_ml": [
            (r"\b(mlops|deployment|production)\b", "Improve production AI systems visibility — reference MLOps practices, model deployment pipelines, and monitoring infrastructure"),
            (r"\b(pytorch|tensorflow|model)\b",    "Strengthen model development depth — reference architecture decisions, training methodology, and performance outcomes"),
        ],
        "systems_engineering": [
            (r"\b(v-model|requirements|traceability)\b", "Expand systems engineering lifecycle contribution — reference requirements management, traceability, and V-Model phase ownership"),
            (r"\b(hil|sil|integration)\b",              "Strengthen systems integration contribution visibility — reference HiL/SiL test ownership and interface management activities"),
        ],
    }
    for pattern, guidance in domain_guidance.get(domain, []):
        if not re.search(pattern, text_lower, re.IGNORECASE):
            issues.append(guidance)
            score -= 5

    # Section completeness
    sections_present = sum(1 for kw in ["SUMMARY", "SKILLS", "EXPERIENCE", "EDUCATION"] if kw in text.upper())
    if sections_present < 3:
        issues.append("Missing core resume sections — ensure Professional Summary, Skills, Experience, and Education are clearly structured")
        score -= 15

    # Executive presence check
    if not re.search(r"\b(senior|lead|principal|architect|manager|director|head of)\b", text_lower)\
            and domain != "generic" and word_count > 300:
        issues.append("Consider strengthening seniority positioning — reflect leadership scope, program scale, and technical ownership more explicitly")
        score -= 3

    return {"quality_score": max(0, score), "issues": issues[:5], "passed": score >= 72}


# ── Public API ─────────────────────────────────────────────────────

async def reconstruct_resume(
    resume_text: str,
    job_description: str,
    mode: str,
    target_role: str,
    domain_override: str | None,
    score_fn,
    initial_score_data: dict,
) -> dict:
    from app.parser import detect_sections

    domain      = domain_override or _detect_domain(resume_text + " " + job_description)
    sections    = detect_sections(resume_text)
    missing_kws = initial_score_data["keyword_analysis"]["missing"]

    # Extract contact header from original resume
    contact       = extract_contact_header(resume_text)
    contact_block = format_contact_block(contact)

    new_summary = _build_summary(
        sections.get("summary", ""), domain, resume_text,
        job_description, mode, target_role
    )
    new_skills  = _build_skills_section(sections.get("skills", ""), domain, missing_kws)
    new_exp     = _build_experience_section(sections.get("experience", ""), domain, mode)
    new_proj    = _build_experience_section(sections.get("projects", ""), domain, mode)
    new_edu     = _normalise(sections.get("education", ""))
    new_certs   = _normalise(sections.get("certifications", ""))

    parts = []
    for heading, content in [
        ("SUMMARY",        new_summary),
        ("SKILLS",         new_skills),
        ("EXPERIENCE",     new_exp),
        ("PROJECTS",       new_proj),
        ("EDUCATION",      new_edu),
        ("CERTIFICATIONS", new_certs),
    ]:
        if content.strip():
            parts.append(f"{heading}\n{content.strip()}")

    body = "\n\n".join(parts)
    # Prepend contact header — always present in reconstructed output
    reconstructed = (contact_block + "\n\n" + body).strip() if contact_block.strip() else body

    new_resume_data = {
        "full_text": reconstructed,
        "sections": detect_sections(reconstructed),
        "formatting_issues": [],
        "word_count": len(reconstructed.split()),
    }
    new_score_data = score_fn(new_resume_data, job_description)

    # Smart regeneration guard
    if new_score_data["ats_score"] < initial_score_data["ats_score"] - 5:
        new_exp  = _build_experience_section(sections.get("experience", ""), domain, "experienced")
        new_proj = _build_experience_section(sections.get("projects", ""), domain, "experienced")
        parts = []
        for heading, content in [
            ("SUMMARY",        new_summary),
            ("SKILLS",         new_skills),
            ("EXPERIENCE",     new_exp),
            ("PROJECTS",       new_proj),
            ("EDUCATION",      new_edu),
            ("CERTIFICATIONS", new_certs),
        ]:
            if content.strip():
                parts.append(f"{heading}\n{content.strip()}")
        body = "\n\n".join(parts)
        reconstructed = (contact_block + "\n\n" + body).strip() if contact_block.strip() else body
        new_resume_data["full_text"] = reconstructed
        new_resume_data["sections"]  = detect_sections(reconstructed)
        new_score_data = score_fn(new_resume_data, job_description)

    validation = _validate_quality(reconstructed, domain)

    return {
        "reconstructed_text": reconstructed,
        "contact":            contact,
        "final_score_data":   new_score_data,
        "original_score":     initial_score_data["ats_score"],
        "final_score":        new_score_data["ats_score"],
        "domain":             domain,
        "mode":               mode,
        "target_role":        target_role,
        "validation":         validation,
        "score_improved":     new_score_data["ats_score"] >= initial_score_data["ats_score"],
    }
