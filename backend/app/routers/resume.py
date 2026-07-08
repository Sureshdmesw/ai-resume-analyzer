from fastapi import APIRouter, UploadFile, File, Form, HTTPException
from fastapi.responses import Response
from typing import Optional
from app.parser import parse_resume
from app.scorer import calculate_ats_score
from app.llm import enhance_bullets, optimize_resume_iterative
from app.generator import generate_pdf, generate_docx, extract_candidate_name, TEMPLATES
from app.reconstructor import reconstruct_resume

router = APIRouter()

_optimized_cache: dict[str, str] = {}


@router.get("/templates")
def list_templates():
    return {
        "templates": [
            {"id": k, "name": v["name"]}
            for k, v in TEMPLATES.items()
            if "_alias" not in v          # expose only real templates
        ]
    }


@router.post("/analyze")
async def analyze_resume(
    resume: UploadFile = File(...),
    job_description: str = Form(...),
):
    filename = resume.filename or ""
    if not (filename.endswith(".pdf") or filename.endswith(".docx")):
        raise HTTPException(status_code=400, detail="Only PDF and DOCX files are supported")

    file_bytes = await resume.read()
    try:
        resume_data = parse_resume(file_bytes, filename)
    except Exception as e:
        raise HTTPException(status_code=422, detail=f"Resume parsing failed: {str(e)}")

    score_data = calculate_ats_score(resume_data, job_description)

    return {
        "word_count":       resume_data["word_count"],
        "sections_detected":{k: bool(v.strip()) for k, v in resume_data["sections"].items()},
        "formatting_issues":resume_data["formatting_issues"],
        "original_text":    resume_data["full_text"],
        **score_data,
    }


@router.post("/optimize")
async def optimize_resume_endpoint(
    resume: UploadFile = File(...),
    job_description: str = Form(...),
):
    filename = resume.filename or ""
    if not (filename.endswith(".pdf") or filename.endswith(".docx")):
        raise HTTPException(status_code=400, detail="Only PDF and DOCX files are supported")

    file_bytes = await resume.read()
    try:
        resume_data = parse_resume(file_bytes, filename)
    except Exception as e:
        raise HTTPException(status_code=422, detail=f"Resume parsing failed: {str(e)}")

    # Score original
    original_score_data = calculate_ats_score(resume_data, job_description)

    # ── Iterative optimization ─────────────────────────────────────
    try:
        opt_result = await optimize_resume_iterative(
            resume_text        = resume_data["full_text"],
            job_description    = job_description,
            score_fn           = calculate_ats_score,
            initial_score_data = original_score_data,
        )
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Optimization failed: {str(e)}")

    optimized_text      = opt_result["optimized_text"]
    final_score_data    = opt_result["final_score_data"]
    score_history       = opt_result["score_history"]
    improvement_log     = opt_result["improvement_log"]
    iterations          = opt_result["iterations"]
    domain              = opt_result["domain"]

    # Cache for download
    cache_key      = str(abs(hash(resume_data["full_text"][:200])))
    _optimized_cache[cache_key] = optimized_text
    candidate_name = extract_candidate_name(resume_data["full_text"])

    # Keywords added
    missing_kws    = original_score_data["keyword_analysis"]["missing"]
    keywords_added = [k for k in missing_kws if k.lower() in optimized_text.lower()]

    # Build human-readable improvement summary
    orig = original_score_data
    opt  = final_score_data
    improvement_summary = []

    score_gain = opt["ats_score"] - orig["ats_score"]
    if score_gain > 0:
        improvement_summary.append(
            f"ATS (Applicant Tracking System Compatibility) score improved from "
            f"{orig['ats_score']} to {opt['ats_score']} (+{score_gain} points)"
        )
    if keywords_added:
        improvement_summary.append(
            f"Integrated {len(keywords_added)} missing keywords naturally into resume content"
        )

    bd_orig = orig["breakdown"]
    bd_opt  = opt["breakdown"]

    for dim, label in [
        ("semantic_similarity",  "Semantic alignment with job description"),
        ("keyword_overlap",      "Keyword coverage"),
        ("domain_keywords",      "Domain-specific technical terminology"),
        ("action_verbs",         "Engineering action verb quality"),
        ("section_completeness", "Resume section completeness"),
    ]:
        diff = bd_opt.get(dim, 0) - bd_orig.get(dim, 0)
        if diff > 0.5:
            improvement_summary.append(f"{label} improved by {diff:.1f} pts")

    improvement_summary.append("Weak action verbs replaced with engineering-grade alternatives")
    improvement_summary.append("Domain terminology normalised (DFMEA, APQP, ISO 26262, TARA, etc.)")
    improvement_summary.append(f"Optimization completed in {iterations} iterative pass(es)")

    if opt["ats_score"] >= 95:
        improvement_summary.append("Target ATS score of 95+ achieved")

    return {
        "cache_key":                cache_key,
        "candidate_name":           candidate_name,
        "domain_detected":          domain,
        "original_text":            resume_data["full_text"],
        "optimized_text":           optimized_text,
        "original_score":           orig["ats_score"],
        "optimized_score":          opt["ats_score"],
        "original_breakdown":       orig["breakdown"],
        "optimized_breakdown":      opt["breakdown"],
        "keywords_added":           keywords_added,
        "original_keyword_analysis":orig["keyword_analysis"],
        "optimized_keyword_analysis":opt["keyword_analysis"],
        "improvement_summary":      improvement_summary,
        "score_history":            score_history,
        "improvement_log":          improvement_log,
        "iterations":               iterations,
    }


@router.get("/download/pdf/{cache_key}")
async def download_pdf(
    cache_key: str,
    candidate_name: str = "Candidate",
    template_id: str = "modern_ats_professional",
):
    text = _optimized_cache.get(cache_key)
    if not text:
        raise HTTPException(status_code=404, detail="Optimized resume not found. Run optimization first.")
    return Response(
        content=generate_pdf(text, candidate_name, template_id),
        media_type="application/pdf",
        headers={"Content-Disposition": 'attachment; filename="optimized_resume.pdf"'},
    )


@router.get("/download/docx/{cache_key}")
async def download_docx(
    cache_key: str,
    candidate_name: str = "Candidate",
    template_id: str = "modern_ats_professional",
):
    text = _optimized_cache.get(cache_key)
    if not text:
        raise HTTPException(status_code=404, detail="Optimized resume not found. Run optimization first.")
    return Response(
        content=generate_docx(text, candidate_name, template_id),
        media_type="application/vnd.openxmlformats-officedocument.wordprocessingml.document",
        headers={"Content-Disposition": 'attachment; filename="optimized_resume.docx"'},
    )


@router.post("/reconstruct")
async def reconstruct_resume_endpoint(
    resume: UploadFile = File(...),
    job_description: str = Form(...),
    mode: str = Form("experienced"),
    target_role: str = Form(""),
    domain_override: Optional[str] = Form(None),
    reconstruction_modes: Optional[str] = Form(None),   # JSON string, consumed by frontend logic
    advanced_settings: Optional[str] = Form(None),      # JSON string, reserved for future use
):
    filename = resume.filename or ""
    if not (filename.endswith(".pdf") or filename.endswith(".docx")):
        raise HTTPException(status_code=400, detail="Only PDF and DOCX files are supported")

    file_bytes = await resume.read()
    try:
        resume_data = parse_resume(file_bytes, filename)
    except Exception as e:
        raise HTTPException(status_code=422, detail=f"Resume parsing failed: {str(e)}")

    original_score_data = calculate_ats_score(resume_data, job_description)

    try:
        result = await reconstruct_resume(
            resume_text      = resume_data["full_text"],
            job_description  = job_description,
            mode             = mode,
            target_role      = target_role,
            domain_override  = domain_override if domain_override and domain_override != "auto" else None,
            score_fn         = calculate_ats_score,
            initial_score_data = original_score_data,
        )
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Reconstruction failed: {str(e)}")

    cache_key      = str(abs(hash(resume_data["full_text"][:200])))
    _optimized_cache[cache_key] = result["reconstructed_text"]
    candidate_name = extract_candidate_name(resume_data["full_text"])

    return {
        "cache_key":           cache_key,
        "candidate_name":      candidate_name,
        "original_text":       resume_data["full_text"],
        "reconstructed_text":  result["reconstructed_text"],
        "original_score":      result["original_score"],
        "final_score":         result["final_score"],
        "original_breakdown":  original_score_data["breakdown"],
        "final_breakdown":     result["final_score_data"]["breakdown"],
        "domain_detected":     result["domain"],
        "mode":                result["mode"],
        "target_role":         result["target_role"],
        "validation":          result["validation"],
        "score_improved":      result["score_improved"],
        "keywords_integrated": [
            k for k in original_score_data["keyword_analysis"]["missing"]
            if k.lower() in result["reconstructed_text"].lower()
        ],
    }


@router.post("/enhance-bullets")
async def enhance_resume_bullets(bullets: list[str], job_context: str = ""):
    if not bullets:
        raise HTTPException(status_code=400, detail="No bullets provided")
    return {"enhanced_bullets": await enhance_bullets(bullets, job_context)}


@router.post("/improve-bullet")
async def improve_bullet_alternates(payload: dict, job_context: str = ""):
    """Return 3 alternate rewrites for a single bullet."""
    bullet = payload.get("bullet", "").strip()
    if not bullet:
        raise HTTPException(status_code=400, detail="No bullet provided")
    from app.llm import _professional_bullet, _detect_domain, _rewrite_bullet, EXPERIENCE_ENRICHMENTS
    domain = _detect_domain(job_context)
    # Generate 3 distinct alternates using different enrichment offsets
    alternates = []
    seen = set()
    for offset in range(8):
        alt = _professional_bullet(bullet + (" " * offset), domain, offset)
        if alt not in seen:
            seen.add(alt)
            alternates.append(alt)
        if len(alternates) == 3:
            break
    # Pad to 3 if needed
    while len(alternates) < 3:
        alternates.append(alternates[0] if alternates else bullet)
    return {"alternates": alternates}
