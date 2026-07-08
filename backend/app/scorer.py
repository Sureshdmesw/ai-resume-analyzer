"""
Recruiter-Grade ATS Intelligence Engine — 100-point model.

Scoring dimensions:
  Semantic alignment        25 pts  (sentence-transformer cosine — contextual, not keyword)
  Keyword coverage          20 pts  (TF-IDF top-40 JD terms — contextual placement rewarded)
  Domain terminology        18 pts  (engineering/domain-specific terms, depth rewarded)
  Recruiter readability      12 pts  (ownership language, action verbs, sentence quality)
  Technical depth             10 pts  (systems, architecture, standards, tools depth)
  Section completeness        10 pts  (5 core sections)
  Formatting compliance        5 pts  (ATS-safe structure)

Philosophy:
  Score reflects ACTUAL resume quality — not inflated by keyword stuffing.
  A score of 95+ requires genuine semantic alignment, technical depth,
  strong ownership language, and recruiter-grade readability.
"""
import re
import spacy
import numpy as np
from sklearn.feature_extraction.text import TfidfVectorizer
from sentence_transformers import SentenceTransformer
from sklearn.metrics.pairwise import cosine_similarity

nlp      = spacy.load("en_core_web_sm")
embedder = SentenceTransformer("all-MiniLM-L6-v2")

# ── Engineering domain keyword patterns ───────────────────────────
_TECH_RE = re.compile(
    r"\b(python|java|javascript|typescript|react|node\.?js|fastapi|django|flask|"
    r"sql|nosql|mongodb|postgresql|mysql|redis|docker|kubernetes|aws|azure|gcp|"
    r"machine learning|deep learning|nlp|pytorch|tensorflow|scikit.?learn|"
    r"git|ci/cd|rest|graphql|html|css|linux|agile|scrum|spark|hadoop|"
    r"llm|langchain|transformers|pandas|numpy|"
    r"iso 26262|iso.?sae 21434|asil|dfmea|pfmea|apqp|ppap|dvp.?r|"
    r"autosar|can bus|can fd|lin bus|some.?ip|doip|uds|ota|"
    r"hil|sil|mil|v-model|matlab|simulink|catia|"
    r"tara|stride|secoc|hsm|pki|secure boot|"
    r"airbag|restraint|homologation|fusa|functional safety)\b",
    re.IGNORECASE,
)

# Strong engineering action verbs — ownership and leadership language
_STRONG_VERBS = {
    "led", "architected", "engineered", "designed", "developed", "implemented",
    "delivered", "deployed", "optimized", "streamlined", "reduced", "improved",
    "validated", "verified", "qualified", "spearheaded", "championed", "directed",
    "orchestrated", "collaborated", "coordinated", "managed", "owned", "launched",
    "built", "integrated", "automated", "analysed", "evaluated", "established",
    "accelerated", "authored", "executed", "released", "resolved", "drove",
    "defined", "structured", "oversaw", "mentored", "reviewed", "assessed",
}

# Ownership / leadership language patterns — reward executive positioning
_OWNERSHIP_PATTERNS = [
    r"\b(led|owned|drove|directed|oversaw|championed|spearheaded)\b",
    r"\b(responsible for|accountable for|managed end-to-end|delivered)\b",
    r"\b(cross-functional|stakeholder|program|initiative|strategy)\b",
    r"\b(reduced|improved|increased|achieved|saved|accelerated)\s+\w+\s+by\b",
]

# Technical depth indicators — architecture, standards, systems thinking
_DEPTH_PATTERNS = [
    r"\b(architecture|system.level|end-to-end|lifecycle|framework|platform)\b",
    r"\b(iso 26262|iso.?sae 21434|asil|autosar|v-model|mbse|sysml)\b",
    r"\b(requirements|traceability|validation|verification|qualification)\b",
    r"\b(integration|interface|protocol|specification|compliance)\b",
    r"\b(hil|sil|mil|dfmea|pfmea|apqp|ppap|dvp.?r|tara|stride)\b",
    r"\b(pytorch|tensorflow|mlops|kubernetes|microservices|ci.?cd)\b",
]

_CORE_SECTIONS = {"summary", "skills", "experience", "education", "projects"}


def extract_keywords(text: str) -> list[str]:
    doc      = nlp(text.lower())
    keywords = set()
    for ent in doc.ents:
        if ent.label_ in ("ORG", "PRODUCT", "GPE"):
            keywords.add(ent.text.lower())
    for m in _TECH_RE.finditer(text):
        keywords.add(m.group().lower())
    for chunk in doc.noun_chunks:
        if 1 < len(chunk.text.split()) <= 3:
            keywords.add(chunk.text.lower())
    return list(keywords)


def semantic_similarity(text1: str, text2: str) -> float:
    e1, e2 = embedder.encode([text1[:2000], text2[:2000]])
    return float(cosine_similarity([e1], [e2])[0][0])


def tfidf_keyword_overlap(resume_text: str, jd_text: str) -> dict:
    vec = TfidfVectorizer(stop_words="english", ngram_range=(1, 2), max_features=120)
    try:
        mat = vec.fit_transform([jd_text, resume_text])
    except ValueError:
        return {"overlap_score": 0.0, "jd_top_keywords": [], "matched": [], "missing": []}

    names      = vec.get_feature_names_out()
    jd_scores  = mat[0].toarray()[0]
    res_scores = mat[1].toarray()[0]

    top_idx  = jd_scores.argsort()[-40:][::-1]
    jd_top   = [names[i] for i in top_idx if jd_scores[i] > 0]
    name_idx = {n: i for i, n in enumerate(names)}

    matched = [kw for kw in jd_top if res_scores[name_idx[kw]] > 0]
    missing = [kw for kw in jd_top if kw not in matched]

    return {
        "overlap_score": len(matched) / len(jd_top) if jd_top else 0.0,
        "jd_top_keywords": jd_top,
        "matched": matched,
        "missing": missing,
    }


def _domain_keyword_score(resume_text: str, jd_text: str) -> float:
    """Score domain-specific engineering term depth — rewards contextual usage."""
    jd_domain  = set(m.group().lower() for m in _TECH_RE.finditer(jd_text))
    res_domain = set(m.group().lower() for m in _TECH_RE.finditer(resume_text))
    if not jd_domain:
        # No domain terms in JD — score based on resume's own technical depth
        return min(1.0, len(res_domain) / 8)
    overlap = len(jd_domain & res_domain) / len(jd_domain)
    # Bonus for technical depth beyond JD requirements
    depth_bonus = min(0.15, len(res_domain - jd_domain) * 0.02)
    return min(1.0, overlap + depth_bonus)


def _recruiter_readability_score(resume_text: str) -> float:
    """
    Measures recruiter-grade readability:
    - Strong action verbs on bullet lines
    - Ownership and leadership language
    - Sentence completeness (not fragments)
    """
    lines = resume_text.split("\n")
    bullet_lines = [
        ln.strip().lstrip("-•* ").strip()
        for ln in lines
        if ln.strip().startswith(("-", "•", "*")) or
           (ln.strip() and ln.strip()[0].isupper() and 15 < len(ln.strip()) < 200)
    ]
    if not bullet_lines:
        return 0.4

    # Action verb score
    verb_hits = sum(
        1 for b in bullet_lines
        if b.split() and b.split()[0].lower().rstrip(",") in _STRONG_VERBS
    )
    verb_score = verb_hits / len(bullet_lines)

    # Ownership language score
    full_text_lower = resume_text.lower()
    ownership_hits = sum(
        1 for p in _OWNERSHIP_PATTERNS
        if re.search(p, full_text_lower, re.IGNORECASE)
    )
    ownership_score = min(1.0, ownership_hits / len(_OWNERSHIP_PATTERNS))

    # Sentence completeness — penalise very short fragments
    complete = sum(1 for b in bullet_lines if len(b.split()) >= 8)
    completeness_score = complete / len(bullet_lines)

    return (verb_score * 0.4) + (ownership_score * 0.35) + (completeness_score * 0.25)


def _technical_depth_score(resume_text: str, jd_text: str) -> float:
    """
    Measures technical depth — architecture thinking, standards knowledge,
    systems-level language. Rewards depth over breadth.
    """
    combined = (resume_text + " " + jd_text).lower()
    hits = sum(
        1 for p in _DEPTH_PATTERNS
        if re.search(p, resume_text, re.IGNORECASE)
    )
    # Normalise: 4+ depth signals = full score
    return min(1.0, hits / 4)


def calculate_ats_score(resume_data: dict, jd_text: str) -> dict:
    resume_text       = resume_data["full_text"]
    sections          = resume_data["sections"]
    formatting_issues = resume_data.get("formatting_issues", [])

    # 1. Semantic alignment — 25 pts (contextual, not keyword-based)
    sem_raw   = semantic_similarity(resume_text, jd_text)
    sem_score = round(sem_raw * 25, 1)

    # 2. Keyword coverage — 20 pts (contextual placement, not raw count)
    kw_data  = tfidf_keyword_overlap(resume_text, jd_text)
    kw_score = round(kw_data["overlap_score"] * 20, 1)

    # 3. Domain terminology depth — 18 pts
    dom_score = round(_domain_keyword_score(resume_text, jd_text) * 18, 1)

    # 4. Recruiter readability — 12 pts (ownership, verbs, completeness)
    read_score = round(_recruiter_readability_score(resume_text) * 12, 1)

    # 5. Technical depth — 10 pts (architecture, standards, systems thinking)
    depth_score = round(_technical_depth_score(resume_text, jd_text) * 10, 1)

    # 6. Section completeness — 10 pts
    filled    = sum(1 for k, v in sections.items() if k in _CORE_SECTIONS and v.strip())
    sec_score = round((filled / len(_CORE_SECTIONS)) * 10, 1)

    # 7. Formatting compliance — 5 pts
    fmt_score = max(0.0, round(5.0 - len(formatting_issues) * 1.5, 1))

    total = min(100, round(
        sem_score + kw_score + dom_score + read_score + depth_score + sec_score + fmt_score
    ))

    return {
        "ats_score": total,
        "breakdown": {
            "semantic_similarity":  sem_score,
            "keyword_overlap":      kw_score,
            "domain_keywords":      dom_score,
            "recruiter_readability": read_score,
            "technical_depth":      depth_score,
            "section_completeness": sec_score,
            "formatting":           fmt_score,
        },
        "keyword_analysis": kw_data,
        "jd_keywords":      extract_keywords(jd_text),
        "resume_keywords":  extract_keywords(resume_text),
    }
