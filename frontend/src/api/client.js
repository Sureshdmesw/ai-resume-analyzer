import axios from "axios";

const API_BASE_URL = "http://127.0.0.1:8000";
const api = axios.create({ baseURL: API_BASE_URL });

function extractError(error) {
  console.error("API Error:", error.response || error);
  return error.response?.data?.detail || error.message || "Unknown error";
}

export async function checkHealth() {
  const { data } = await api.get("/health");
  return data;
}

export async function analyzeResume(file, jobDescription) {
  const form = new FormData();
  form.append("resume", file);
  form.append("job_description", jobDescription);
  try {
    const { data } = await api.post("/api/analyze", form);
    return data;
  } catch (error) {
    throw new Error(`Resume analysis failed: ${extractError(error)}`);
  }
}

export async function optimizeResume(file, jobDescription) {
  const form = new FormData();
  form.append("resume", file);
  form.append("job_description", jobDescription);
  try {
    const { data } = await api.post("/api/optimize", form);
    return data;
  } catch (error) {
    throw new Error(`Resume optimization failed: ${extractError(error)}`);
  }
}

export async function reconstructResume(file, jobDescription, mode, targetRole, domainOverride, activeModes = {}, advanced = {}) {
  const form = new FormData();
  form.append("resume", file);
  form.append("job_description", jobDescription);
  form.append("mode", mode || "experienced");
  form.append("target_role", targetRole || "");
  form.append("domain_override", domainOverride || "auto");
  form.append("reconstruction_modes", JSON.stringify(activeModes));
  form.append("advanced_settings", JSON.stringify(advanced));
  try {
    const { data } = await api.post("/api/reconstruct", form);
    return data;
  } catch (error) {
    throw new Error(`Resume reconstruction failed: ${extractError(error)}`);
  }
}

export function getDownloadUrl(format, cacheKey, candidateName, templateId = "modern_ats_professional") {
  const name = encodeURIComponent(candidateName || "Candidate");
  return `${API_BASE_URL}/api/download/${format}/${cacheKey}?candidate_name=${name}&template_id=${templateId}`;
}

export async function fetchTemplates() {
  try {
    const { data } = await api.get("/api/templates");
    return data.templates;
  } catch {
    return [];
  }
}

export async function enhanceBullets(bullets, jobContext = "") {
  try {
    const { data } = await api.post("/api/enhance-bullets", bullets, {
      params: { job_context: jobContext },
    });
    return data.enhanced_bullets;
  } catch (error) {
    throw new Error(`Bullet enhancement failed: ${extractError(error)}`);
  }
}

export async function improveBulletAlternates(bullet, jobContext = "") {
  try {
    const { data } = await api.post("/api/improve-bullet", { bullet }, {
      params: { job_context: jobContext },
    });
    return data.alternates;
  } catch (error) {
    throw new Error(`Bullet improvement failed: ${extractError(error)}`);
  }
}
