from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.routers.resume import router

app = FastAPI(title="AI Resume Engineering Platform API", version="2.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=False,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(router, prefix="/api")


@app.get("/")
def root():
    return {"message": "AI Resume Analyzer Backend Running"}


@app.get("/health")
def health():
    return {"status": "ok"}
