"""
Engineering Resume Intelligence Engine — Iterative ATS Optimizer
Target: ATS >= 95 through up to MAX_ITERATIONS passes.
Each pass targets the weakest scoring dimension.
Works fully offline; Ollama/tinyllama used for language polish only.
"""
import re
import requests

OLLAMA_BASE_URL  = "http://localhost:11434"
OLLAMA_MODEL     = "tinyllama"
TARGET_ATS_SCORE = 95
MAX_ITERATIONS   = 4

# ── Weak verb replacement map ──────────────────────────────────────
WEAK_VERB_MAP = {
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
    r"\bdeveloped and tested\b": "Engineered and validated",
    r"\btested\b":               "Validated",
    r"\bfixed\b":                "Resolved",
    r"\bwrote\b":                "Authored",
    r"\bran\b":                  "Executed",
    r"\bset up\b":               "Configured and deployed",
    r"\bworked with\b":          "Collaborated with",
    r"\bresponsible for\b":      "Accountable for",
    r"\bsupport(?:ed)?\b":       "Supported",
    r"\bcoordinate(?:d)?\b":     "Coordinated",
}

# ── Domain normalisation ───────────────────────────────────────────
DOMAIN_NORMALISE = {
    r"\bdab\b":          "Driver Airbag (DAB)",
    r"\bkab\b":          "Knee Airbag (KAB)",
    r"\bsab\b":          "Side Airbag (SAB)",
    r"\bpab\b":          "Passenger Airbag (PAB)",
    r"\bcab\b":          "Curtain Airbag (CAB)",
    r"\bdfmea\b":        "DFMEA",
    r"\bpfmea\b":        "PFMEA",
    r"\bapqp\b":         "APQP",
    r"\bppap\b":         "PPAP",
    r"\bdvp&r\b":        "DVP&R",
    r"\bgd&t\b":         "GD&T",
    r"\basil-?d\b":      "ASIL-D",
    r"\basil-?b\b":      "ASIL-B",
    r"\biso\s*26262\b":  "ISO 26262",
    r"\biso.?sae\s*21434\b": "ISO/SAE 21434",
    r"\bsae\s*j3061\b":  "SAE J3061",
    r"\btara\b":         "TARA",
    r"\bstride\b":       "STRIDE",
    r"\bv-model\b":      "V-Model",
    r"\bhil\b":          "HiL",
    r"\bsil\b":          "SiL",
    r"\bmil\b":          "MiL",
    r"\bcanfd\b":        "CAN FD",
    r"\bautosar\b":      "AUTOSAR",
    r"\bmisra\b":        "MISRA C",
    r"\bsomeip\b":       "SOME/IP",
    r"\bdoip\b":         "DoIP",
    r"\buds\b":          "UDS",
    r"\bota\b":          "OTA",
    r"\becus?\b":        "ECU",
    r"\badas\b":         "ADAS",
    r"\bfusa\b":         "FuSa",
    r"\bhsm\b":          "HSM",
    r"\bsecoc\b":        "SecOC",
    r"\bpki\b":          "PKI",
    r"\bmlops\b":        "MLOps",
    r"\bci/cd\b":        "CI/CD",
    r"\bv2x\b":          "V2X",
}

# ── Domain-specific skill groups ───────────────────────────────────
SKILL_GROUPS = {
    "automotive_safety": {
        "Functional Safety":  ["ISO 26262", "ASIL-D", "DFMEA", "PFMEA", "APQP", "PPAP", "DVP&R", "FuSa"],
        "Restraint Systems":  ["DAB", "KAB", "SAB", "PAB", "CAB", "Squib", "Inflator", "Pretensioner"],
        "Vehicle Networks":   ["CAN bus", "CAN FD", "LIN bus", "AUTOSAR", "UDS", "DoIP"],
        "Tools & Methods":    ["GD&T", "V-Model", "HiL", "SiL", "CATIA", "MATLAB", "Simulink"],
    },
    "cybersecurity": {
        "Cybersecurity Standards": ["ISO/SAE 21434", "SAE J3061", "UNECE WP.29", "TARA"],
        "Security Engineering":    ["STRIDE", "SecOC", "HSM", "PKI", "Secure Boot", "OTA"],
        "Protocols & Networks":    ["CAN bus", "Ethernet", "SOME/IP", "DoIP", "TLS", "IPsec"],
        "Tools":                   ["Wireshark", "CANalyzer", "Vector Tools", "Python", "Git"],
    },
    "ai_ml": {
        "AI/ML Frameworks":   ["PyTorch", "TensorFlow", "scikit-learn", "Hugging Face", "LangChain"],
        "Languages":          ["Python", "SQL", "Bash"],
        "MLOps & Deployment": ["Docker", "Kubernetes", "CI/CD", "MLflow", "FastAPI"],
        "Data & Analytics":   ["Pandas", "NumPy", "Spark", "PostgreSQL"],
    },
    "systems_engineering": {
        "Systems Methods":    ["V-Model", "MBSE", "SysML", "DOORS", "FMEA", "FTA"],
        "Testing":            ["HiL", "SiL", "MiL", "Test Automation", "Regression Testing"],
        "Vehicle Networks":   ["CAN bus", "AUTOSAR", "LIN bus", "Ethernet"],
        "Tools":              ["MATLAB", "Simulink", "CATIA", "Python", "Git"],
    },
    "generic": {
        "Engineering":        ["Systems Design", "Requirements Management", "V-Model", "FMEA"],
        "Software":           ["Python", "Git", "CI/CD", "Docker"],
        "Project Management": ["Agile", "Scrum", "Cross-functional Collaboration"],
    },
}

# ── Professional summary templates ────────────────────────────────
SUMMARY_TEMPLATES = {
    "automotive_safety": (
        "Results-driven {title} with {exp} of experience in automotive restraint systems, "
        "functional safety (ISO 26262), and cross-functional product development across "
        "passenger vehicle platforms. Proven track record in DFMEA, APQP/PPAP, DVP&R, "
        "and homologation activities. Adept at leading validation programs and collaborating "
        "with OEM and Tier-1 stakeholders to deliver safety-critical systems on schedule "
        "and within quality targets."
    ),
    "cybersecurity": (
        "Automotive cybersecurity engineer with {exp} of experience in threat analysis (TARA), "
        "ISO/SAE 21434 compliance, and secure embedded systems design. "
        "Skilled in STRIDE threat modelling, SecOC, HSM integration, and OTA security architecture. "
        "Experienced in bridging functional safety and cybersecurity requirements across "
        "AUTOSAR-based ECU development programs for OEM and Tier-1 environments."
    ),
    "ai_ml": (
        "AI/ML engineer with {exp} of experience designing and deploying machine learning "
        "pipelines, LLM-based applications, and production data systems. "
        "Proficient in Python, PyTorch, and MLOps practices including CI/CD, model monitoring, "
        "and scalable deployment. Experienced in translating complex business requirements "
        "into maintainable, high-performance AI solutions."
    ),
    "systems_engineering": (
        "Systems engineer with {exp} of experience in requirements management, "
        "V-Model development lifecycle, and cross-domain hardware/software integration. "
        "Skilled in HiL/SiL/MiL testing, DFMEA, and system-level validation across "
        "automotive and embedded platforms. Experienced in coordinating multi-disciplinary "
        "teams across OEM and Tier-1 supplier environments."
    ),
    "generic": (
        "Engineering professional with {exp} of experience delivering complex technical programs "
        "across cross-functional teams. Skilled in system design, validation, and stakeholder "
        "management. Proven ability to drive technical excellence and deliver results in "
        "fast-paced, quality-critical engineering environments."
    ),
}

# ── Experience enrichment phrases by domain ────────────────────────
EXPERIENCE_ENRICHMENTS = {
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


# ── Domain detection ───────────────────────────────────────────────

def _detect_domain(text: str) -> str:
    t = text.lower()
    scores = {
        "automotive_safety":   sum(1 for kw in ["airbag","restraint","dfmea","apqp","ppap","homologation","iso 26262","asil","fusa","dab","kab","sab","dvp"] if kw in t),
        "cybersecurity":       sum(1 for kw in ["cybersecurity","tara","iso 21434","stride","secoc","hsm","pki","secure boot","threat","vulnerability","21434"] if kw in t),
        "ai_ml":               sum(1 for kw in ["machine learning","deep learning","pytorch","tensorflow","llm","neural","nlp","mlops","model training","hugging"] if kw in t),
        "systems_engineering": sum(1 for kw in ["hil","sil","mil","v-model","autosar","requirements","system integration","ecu","can bus","mbse"] if kw in t),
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


def _detect_title(text: str) -> str:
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
        (r"r&d\s+engineer",            "R&D Engineer"),
    ]
    t = text.lower()
    for pattern, title in patterns:
        if re.search(pattern, t):
            return title
    return "Engineering Professional"


# ── Text transforms ────────────────────────────────────────────────

def _fix_weak_verbs(text: str) -> str:
    for pattern, replacement in WEAK_VERB_MAP.items():
        text = re.sub(pattern, replacement, text, flags=re.IGNORECASE)
    return text


def _normalise_domain(text: str) -> str:
    for pattern, replacement in DOMAIN_NORMALISE.items():
        text = re.sub(pattern, replacement, text, flags=re.IGNORECASE)
    return text


def _rewrite_bullet(line: str, domain: str, enrichments: list[str], idx: int) -> str:
    """Rewrite a single bullet with verb fix + domain normalisation + enrichment phrase."""
    clean = line.strip().lstrip("-•* ").strip()
    if not clean:
        return clean

    clean = _fix_weak_verbs(clean)
    clean = _normalise_domain(clean)

    # Append enrichment phrase if bullet is short and doesn't already have context
    if len(clean.split()) < 12 and enrichments:
        phrase = enrichments[idx % len(enrichments)]
        if phrase.lower() not in clean.lower():
            clean = clean.rstrip(".") + ", " + phrase

    # Ensure proper capitalisation and punctuation
    clean = clean[0].upper() + clean[1:] if clean else clean
    if clean and not clean.endswith((".", ";")):
        clean += "."

    return clean


def _rewrite_experience(section_text: str, domain: str, missing_kws: list[str]) -> str:
    enrichments = EXPERIENCE_ENRICHMENTS.get(domain, EXPERIENCE_ENRICHMENTS["generic"])
    lines       = section_text.split("\n")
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
            result.append("- " + _rewrite_bullet(stripped, domain, enrichments, bullet_idx))
            bullet_idx += 1
        else:
            result.append(_normalise_domain(stripped))

    return "\n".join(result)


def _build_skills(original: str, missing_kws: list[str], domain: str) -> str:
    """
    Structured skills section — no raw keyword dumping.
    Groups missing keywords into named categories.
    """
    existing = set(
        s.strip().lower()
        for s in re.split(r"[,\n|•\-]", original)
        if s.strip()
    )
    groups  = SKILL_GROUPS.get(domain, SKILL_GROUPS["generic"])
    lines   = []

    if original.strip():
        lines.append(original.strip())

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


def _build_summary(original: str, domain: str, resume_text: str, jd_snippet: str) -> str:
    if len(original.strip()) > 100:
        enhanced = _fix_weak_verbs(original)
        enhanced = _normalise_domain(enhanced)
        return enhanced
    template = SUMMARY_TEMPLATES.get(domain, SUMMARY_TEMPLATES["generic"])
    return template.format(
        title=_detect_title(resume_text),
        exp=_estimate_experience(resume_text),
    )


# ── Ollama LLM — polish layer ──────────────────────────────────────

def _call_ollama(prompt: str, max_tokens: int = 100) -> str:
    try:
        resp = requests.post(
            f"{OLLAMA_BASE_URL}/api/generate",
            json={
                "model": OLLAMA_MODEL,
                "prompt": prompt,
                "stream": False,
                "options": {
                    "num_predict": max_tokens,
                    "temperature": 0.45,
                    "top_p": 0.85,
                    "repeat_penalty": 1.2,
                    "stop": ["\n\n", "###", "Original:", "Note:", "Input:", "Example:"],
                },
            },
            timeout=40,
        )
        resp.raise_for_status()
        out = resp.json().get("response", "").strip()
        # Reject filler responses
        if len(out) < 12 or out.lower()[:6] in ("sure,", "here ", "i wil", "the fo", "as an"):
            return ""
        return out
    except Exception:
        return ""


def _llm_bullet(bullet: str, domain: str) -> str:
    ctx = {
        "automotive_safety":   "automotive safety engineering",
        "cybersecurity":       "automotive cybersecurity",
        "ai_ml":               "AI/ML engineering",
        "systems_engineering": "systems engineering",
        "generic":             "engineering",
    }.get(domain, "engineering")
    out = _call_ollama(
        f"Rewrite as one {ctx} resume bullet. Action verb first. Show impact. 20 words max.\n"
        f"Input: {bullet}\nOutput:",
        max_tokens=55,
    )
    if out and len(out) > 12:
        out = out[0].upper() + out[1:]
        if not out.endswith("."): out += "."
    return out


def _llm_summary(summary: str, domain: str, jd_snippet: str) -> str:
    out = _call_ollama(
        f"Improve this engineering summary. 3 sentences. ATS-optimized. No explanation.\n"
        f"Job: {jd_snippet[:180]}\nSummary: {summary[:300]}\nImproved:",
        max_tokens=110,
    )
    return out if out and len(out) > 40 else ""


# ── Single optimization pass ───────────────────────────────────────

def _single_pass(
    resume_text: str,
    job_description: str,
    missing_kws: list[str],
    domain: str,
    target_dimension: str,
) -> str:
    """
    One optimization pass targeting a specific weak dimension.
    target_dimension: 'semantic' | 'keywords' | 'domain' | 'verbs' | 'sections'
    """
    from app.parser import detect_sections
    sections   = detect_sections(resume_text)
    jd_snippet = job_description[:400]

    # Always apply base transforms
    new_summary = _build_summary(sections.get("summary", ""), domain, resume_text, jd_snippet)
    new_skills  = _build_skills(sections.get("skills", ""), missing_kws, domain)
    new_exp     = _rewrite_experience(sections.get("experience", ""), domain, missing_kws)
    new_proj    = _rewrite_experience(sections.get("projects", ""), domain, missing_kws)
    new_edu     = _normalise_domain(sections.get("education", ""))
    new_certs   = _normalise_domain(sections.get("certifications", ""))

    # Targeted LLM polish based on weakest dimension
    if target_dimension in ("semantic", "verbs"):
        # Polish summary with LLM
        llm_sum = _llm_summary(new_summary, domain, jd_snippet)
        if llm_sum:
            new_summary = llm_sum

        # Polish experience bullets with LLM
        exp_lines = new_exp.split("\n")
        polished  = []
        for line in exp_lines:
            s = line.strip()
            if s.startswith("-") and len(s) > 20:
                bullet_text = s.lstrip("- ").strip()
                llm_out = _llm_bullet(bullet_text, domain)
                polished.append("- " + llm_out if llm_out else line)
            else:
                polished.append(line)
        new_exp = "\n".join(polished)

    elif target_dimension == "keywords":
        # Inject missing keywords more aggressively into skills
        extra_kws = [k for k in missing_kws if k.lower() not in new_skills.lower()]
        if extra_kws:
            new_skills += "\nAdditional Competencies: " + ", ".join(
                k.title() for k in extra_kws[:8]
                if len(k) > 3 and not k.isdigit()
            )

    elif target_dimension == "sections":
        # Ensure all core sections exist
        if not new_summary.strip():
            tmpl = SUMMARY_TEMPLATES.get(domain, SUMMARY_TEMPLATES["generic"])
            new_summary = tmpl.format(
                title=_detect_title(resume_text),
                exp=_estimate_experience(resume_text),
            )

    # Reassemble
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

    result = "\n\n".join(parts)
    return result if len(result) > 150 else resume_text


def _pick_target_dimension(breakdown: dict) -> str:
    """Choose which dimension to target next based on current scores."""
    # Max possible per dimension
    maxes = {
        "semantic":  25,
        "keywords":  25,
        "domain":    20,
        "sections":  15,
        "verbs":     10,
    }
    # Map breakdown keys to dimension names
    dim_map = {
        "semantic_similarity":  "semantic",
        "keyword_overlap":      "keywords",
        "domain_keywords":      "domain",
        "section_completeness": "sections",
        "action_verbs":         "verbs",
    }
    gaps = {}
    for bk, dim in dim_map.items():
        score = breakdown.get(bk, 0)
        gaps[dim] = maxes[dim] - score

    return max(gaps, key=gaps.get)


# ── Professional sentence templates keyed by topic keyword ────────
# Each entry maps a keyword found in the bullet to a complete professional sentence.
# The engine picks the best match and returns a full, human-quality statement.
_BULLET_TEMPLATES = {
    # Automotive / restraint
    "airbag":        "Executed validation and verification activities for occupant restraint systems, supporting functional compliance, defect resolution, and cross-functional engineering coordination.",
    "restraint":     "Executed validation and verification activities for occupant restraint systems, supporting functional compliance, defect resolution, and cross-functional engineering coordination.",
    "dfmea":         "Supported DFMEA development and risk assessment activities for safety-critical automotive systems, contributing to design validation and failure prevention strategies.",
    "apqp":          "Coordinated APQP activities across cross-functional engineering teams, ensuring milestone compliance, design readiness, and supplier quality alignment.",
    "ppap":          "Managed PPAP submission activities including dimensional reports, material certifications, and design validation evidence for OEM approval.",
    "homologation":  "Supported homologation and regulatory compliance activities for passenger vehicle systems, coordinating documentation and test evidence across engineering and quality teams.",
    "dvp":           "Developed and maintained DVP&R plans for safety-critical automotive components, tracking validation milestones and test completion across program phases.",
    "iso 26262":     "Applied ISO 26262 functional safety requirements across system development activities, supporting ASIL classification, safety analysis, and compliance documentation.",
    "asil":          "Applied ISO 26262 functional safety requirements across system development activities, supporting ASIL classification, safety analysis, and compliance documentation.",
    "fusa":          "Contributed to functional safety engineering activities including hazard analysis, safety goal definition, and safety case development in alignment with ISO 26262.",
    # Cybersecurity
    "tara":          "Conducted TARA-based threat analysis and risk assessment activities for automotive ECU systems, identifying security objectives and countermeasures in alignment with ISO/SAE 21434.",
    "stride":        "Performed STRIDE threat modelling for embedded automotive systems, identifying attack vectors and recommending security controls to mitigate identified risks.",
    "secoc":         "Supported SecOC integration and configuration for secure in-vehicle communication, ensuring message authentication and replay protection across CAN-based networks.",
    "hsm":           "Integrated HSM-based cryptographic services for secure key management and authentication in AUTOSAR ECU environments.",
    "cybersecurity": "Contributed to automotive cybersecurity engineering activities including threat analysis, security requirement definition, and compliance verification per ISO/SAE 21434.",
    "vulnerability": "Conducted vulnerability assessment and penetration testing activities for automotive ECU platforms, supporting remediation planning and security validation.",
    # Software / validation
    "validation":    "Performed software validation and functional verification activities to ensure system reliability, compliance, and integration readiness across engineering workflows.",
    "testing":       "Executed structured test activities including test case development, execution, defect logging, and regression verification to support system qualification.",
    "software":      "Contributed to software development and integration activities, supporting requirements traceability, code review, and functional verification across the development lifecycle.",
    "hil":           "Executed HiL-based test campaigns for embedded automotive systems, validating functional behaviour, fault injection scenarios, and diagnostic coverage.",
    "sil":           "Conducted SiL testing activities to validate software models against system requirements, supporting early defect detection and integration readiness.",
    "autosar":       "Contributed to AUTOSAR-based ECU software configuration and integration, supporting BSW module setup, RTE generation, and component interface alignment.",
    # AI / ML
    "machine learning": "Designed and implemented machine learning pipelines for production deployment, achieving measurable improvements in model accuracy and inference performance.",
    "deep learning": "Developed deep learning models for classification and prediction tasks, leveraging PyTorch and optimised training workflows for production-grade performance.",
    "pytorch":       "Engineered neural network architectures using PyTorch, implementing training pipelines, model evaluation, and deployment workflows for production AI systems.",
    "tensorflow":    "Built and deployed TensorFlow-based machine learning models, supporting data preprocessing, model training, evaluation, and serving infrastructure.",
    "mlops":         "Implemented MLOps practices including model versioning, automated retraining pipelines, and performance monitoring to support production AI system reliability.",
    "llm":           "Developed LLM-based applications leveraging prompt engineering, retrieval-augmented generation, and fine-tuning techniques for domain-specific use cases.",
    "nlp":           "Built NLP pipelines for text classification, entity extraction, and semantic search, delivering measurable improvements in information retrieval and processing efficiency.",
    # Systems / general engineering
    "requirements":  "Managed system requirements definition, decomposition, and traceability activities using DOORS, ensuring alignment between stakeholder needs and engineering deliverables.",
    "v-model":       "Executed engineering activities across the full V-Model development lifecycle, ensuring requirements traceability from system specification through integration and validation.",
    "system integration": "Led system integration activities across hardware, software, and mechanical domains, coordinating interface management and resolving cross-functional technical issues.",
    "can bus":       "Configured and validated CAN bus communication networks for automotive ECU systems, supporting diagnostic, control, and data exchange requirements.",
    "catia":         "Developed and released 3D component designs using CATIA V5, supporting design reviews, tolerance analysis, and manufacturing interface coordination.",
    "matlab":        "Developed MATLAB/Simulink models for system simulation and algorithm validation, supporting model-based design and code generation workflows.",
    # Project / team
    "team":          "Coordinated cross-functional engineering activities, task tracking, and technical issue resolution to support program milestones and deliverables.",
    "project":       "Managed engineering project activities including planning, milestone tracking, risk identification, and stakeholder communication to ensure on-time delivery.",
    "documentation": "Authored and maintained technical documentation including design specifications, test reports, and compliance records to support engineering and quality processes.",
    "report":        "Prepared and presented technical reports summarising engineering findings, test results, and programme status to cross-functional stakeholders.",
    "design":        "Contributed to engineering design activities including concept development, design review participation, and design release coordination across programme phases.",
    "analysis":      "Conducted engineering analysis activities to evaluate system performance, identify failure modes, and support data-driven design and validation decisions.",
    "process":       "Supported process improvement initiatives by identifying inefficiencies, implementing corrective actions, and documenting updated procedures to enhance engineering quality.",
    "quality":       "Contributed to quality engineering activities including non-conformance investigation, corrective action implementation, and process audit support.",
    "supplier":      "Coordinated supplier engineering activities including technical reviews, quality audits, and issue resolution to ensure component compliance and delivery performance.",
    "customer":      "Managed customer-facing engineering activities including technical presentations, issue resolution, and change management to maintain programme alignment and satisfaction.",
}


def _professional_bullet(raw: str, domain: str, idx: int) -> str:
    """
    Deterministic professional bullet generator.
    Matches the raw bullet against topic keywords and returns a complete
    professional engineering sentence. Falls back to enrichment-based rewrite.
    Always returns a full sentence — never a fragment.
    """
    lower = raw.lower()

    # 1. Try template lookup — longest keyword match wins
    best_key, best_len = None, 0
    for kw, sentence in _BULLET_TEMPLATES.items():
        if kw in lower and len(kw) > best_len:
            best_key, best_len = kw, len(kw)

    if best_key:
        return _BULLET_TEMPLATES[best_key]

    # 2. Fall back to verb-fix + enrichment rewrite
    enrichments = EXPERIENCE_ENRICHMENTS.get(domain, EXPERIENCE_ENRICHMENTS["generic"])
    rewritten   = _rewrite_bullet(raw, domain, enrichments, idx)

    # 3. Ensure minimum length — if still too short, wrap with domain context
    if len(rewritten.split()) < 10:
        ctx = {
            "automotive_safety":   "automotive safety engineering activities, supporting cross-functional program delivery and quality compliance.",
            "cybersecurity":       "automotive cybersecurity engineering activities, supporting threat analysis, security validation, and compliance.",
            "ai_ml":               "AI/ML engineering activities, supporting model development, deployment, and production system reliability.",
            "systems_engineering": "systems engineering activities, supporting requirements management, integration, and validation across the development lifecycle.",
            "generic":             "engineering activities, supporting cross-functional collaboration, technical delivery, and quality objectives.",
        }.get(domain, "engineering activities, supporting cross-functional collaboration and technical delivery.")
        verb = EXPERIENCE_ENRICHMENTS.get(domain, EXPERIENCE_ENRICHMENTS["generic"])[idx % 5]
        rewritten = f"Contributed to {ctx}"

    return rewritten


# ── Public API ─────────────────────────────────────────────────────

async def enhance_bullets(bullets: list[str], job_context: str = "") -> list[dict]:
    """
    Enhance every bullet in the list.
    Returns ALL bullets in original order — never skips, never returns fragments.
    """
    domain = _detect_domain(job_context)
    results = []
    for i, bullet in enumerate(bullets):
        raw = bullet.strip()
        if not raw:
            continue
        improved = _professional_bullet(raw, domain, i)
        # Ensure sentence ends with period
        if improved and not improved.endswith("."):
            improved += "."
        results.append({"original": bullet, "improved": improved})
    return results


async def optimize_resume_iterative(
    resume_text: str,
    job_description: str,
    score_fn,                    # callable: (resume_data, jd) -> score_dict
    initial_score_data: dict,
) -> dict:
    """
    Iterative optimization loop.
    Returns: {
        optimized_text, final_score, iterations, score_history, improvement_log
    }
    """
    from app.parser import detect_sections, clean_text

    domain       = _detect_domain(resume_text + " " + job_description)
    current_text = resume_text
    current_score_data = initial_score_data
    score_history      = [initial_score_data["ats_score"]]
    improvement_log    = []
    iterations         = 0

    for iteration in range(MAX_ITERATIONS):
        current_ats = current_score_data["ats_score"]

        if current_ats >= TARGET_ATS_SCORE:
            improvement_log.append(f"Target ATS score of {TARGET_ATS_SCORE} reached after {iteration} iterations")
            break

        missing_kws    = current_score_data["keyword_analysis"]["missing"]
        target_dim     = _pick_target_dimension(current_score_data["breakdown"])
        improvement_log.append(
            f"Pass {iteration + 1}: ATS {current_ats} — targeting '{target_dim}' dimension"
        )

        # Run one optimization pass
        new_text = _single_pass(
            current_text, job_description, missing_kws, domain, target_dim
        )

        # Re-score
        new_sections = detect_sections(new_text)
        new_resume_data = {
            "full_text":        new_text,
            "sections":         new_sections,
            "formatting_issues": [],
            "word_count":       len(new_text.split()),
        }
        new_score_data = score_fn(new_resume_data, job_description)
        new_ats        = new_score_data["ats_score"]

        score_history.append(new_ats)
        improvement_log.append(
            f"  → Score after pass {iteration + 1}: {new_ats} "
            f"(+{new_ats - current_ats})"
        )

        # Accept if improved or same (don't regress)
        if new_ats >= current_ats:
            current_text       = new_text
            current_score_data = new_score_data

        iterations = iteration + 1

    return {
        "optimized_text":   current_text,
        "final_score_data": current_score_data,
        "iterations":       iterations,
        "score_history":    score_history,
        "improvement_log":  improvement_log,
        "domain":           domain,
    }


# ── Legacy single-pass wrapper (used by enhance_bullets route) ─────
async def optimize_resume(
    resume_text: str,
    job_description: str,
    missing_keywords: list[str],
) -> str:
    """Single-pass wrapper kept for backward compatibility."""
    domain = _detect_domain(resume_text + " " + job_description)
    return _single_pass(resume_text, job_description, missing_keywords, domain, "semantic")
