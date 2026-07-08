# AI Resume Analyzer & ATS Optimizer

An AI-powered web app that analyzes resumes against job descriptions, generates ATS compatibility scores, detects missing keywords, and enhances bullet points using LLMs.

## Features
- PDF/DOCX resume parsing with section detection
- ATS score (0–100) with breakdown across 4 dimensions
- Semantic similarity via Sentence Transformers (`all-MiniLM-L6-v2`)
- TF-IDF keyword extraction — matched vs. missing keywords
- ATS formatting issue detection (tables, images, missing contact info)
- AI bullet point enhancement via OpenAI GPT-3.5 or Ollama (local)

## Tech Stack
| Layer | Technology |
|-------|-----------|
| Frontend | React 18, Tailwind CSS |
| Backend | FastAPI, Python 3.11 |
| NLP | spaCy, scikit-learn, Sentence Transformers |
| Parsing | pdfplumber, python-docx |
| LLM | OpenAI API / Ollama (Llama 3 / Mistral) |
| Deploy | Vercel (frontend), Render/Railway (backend) |

## Project Structure
```
ai-resume-analyzer/
├── backend/
│   ├── app/
│   │   ├── main.py          # FastAPI app + CORS
│   │   ├── parser.py        # Resume parsing & section detection
│   │   ├── scorer.py        # ATS scoring engine
│   │   ├── llm.py           # LLM bullet enhancement
│   │   └── routers/
│   │       └── resume.py    # API endpoints
│   ├── main.py              # Uvicorn entry point
│   ├── requirements.txt
│   └── .env.example
└── frontend/
    ├── src/
    │   ├── api/client.js        # Axios API calls
    │   ├── components/
    │   │   ├── ResumeUpload.jsx # Drag-and-drop uploader
    │   │   ├── ScoreDashboard.jsx # ATS score + keyword UI
    │   │   └── BulletEnhancer.jsx # LLM bullet improvement UI
    │   └── pages/Home.jsx       # Main page
    ├── package.json
    └── .env.example
```

## Setup

### Backend
```bash
cd backend

# Create and activate virtual environment
python -m venv venv
venv\Scripts\activate        # Windows
# source venv/bin/activate   # macOS/Linux

# Install dependencies
pip install -r requirements.txt

# Download spaCy model
python -m spacy download en_core_web_sm

# Configure environment
copy .env.example .env
# Edit .env — add your OPENAI_API_KEY or set USE_OLLAMA=true

# Run
uvicorn main:app --reload --port 8000
```

### Frontend
```bash
cd frontend

# Install dependencies
npm install

# Configure environment
copy .env.example .env
# Edit .env if your backend runs on a different port

# Run
npm start
```

Open [http://localhost:3000](http://localhost:3000)

## API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/analyze` | Upload resume + JD → ATS score & analysis |
| POST | `/api/enhance-bullets` | Enhance resume bullet points via LLM |
| GET | `/health` | Health check |

### POST `/api/analyze`
- **Form data:** `resume` (file), `job_description` (string)
- **Returns:** ATS score, breakdown, keyword analysis, formatting issues, section detection

### POST `/api/enhance-bullets`
- **Body:** JSON array of bullet strings
- **Query param:** `job_context` (optional)
- **Returns:** Array of `{ original, improved }` objects

## ATS Score Breakdown
| Component | Max Points | Method |
|-----------|-----------|--------|
| Semantic Similarity | 35 | Sentence Transformer cosine similarity |
| Keyword Overlap | 30 | TF-IDF top keywords matched |
| Section Completeness | 20 | Detected sections / total sections |
| Formatting | 15 | Penalty per ATS-unfriendly element |

## Using Ollama (Local LLM)
```bash
# Install Ollama: https://ollama.com
ollama pull llama3

# In backend/.env:
USE_OLLAMA=true
OLLAMA_MODEL=llama3
OLLAMA_BASE_URL=http://localhost:11434
```

## Deployment

**Backend (Render):**
1. Connect GitHub repo → New Web Service
2. Build command: `pip install -r requirements.txt && python -m spacy download en_core_web_sm`
3. Start command: `uvicorn main:app --host 0.0.0.0 --port $PORT`
4. Add environment variables in Render dashboard

**Frontend (Vercel):**
1. Connect GitHub repo → New Project → select `frontend/` as root
2. Set `REACT_APP_API_URL` to your Render backend URL
