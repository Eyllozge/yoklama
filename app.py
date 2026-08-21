"""
Lawducation Yoklama Otomasyonu — FastAPI Backend
===================================================
AI Studio'da yapılacak frontend'in bağlanacağı API.

Kurulum:
    pip install fastapi uvicorn python-multipart pytesseract rapidfuzz gspread google-auth pillow opencv-python-headless
    sudo apt install tesseract-ocr tesseract-ocr-tur
    Google Cloud'dan service account JSON'ı indirip service_account.json olarak kaydet,
    Sheet'i o service account e-postasıyla paylaş (Editor).

Çalıştırma:
    uvicorn app:app --reload --port 8000

CORS açık (frontend farklı origin'den çağıracak, örn. AI Studio preview URL'i).
"""

import re
from dataclasses import dataclass, asdict

import cv2
import pytesseract
from fastapi import FastAPI, UploadFile, File, Form, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from rapidfuzz import fuzz, process
import numpy as np

app = FastAPI(title="Lawducation Yoklama API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # prod'da AI Studio preview domain'i ile daralt
    allow_methods=["*"],
    allow_headers=["*"],
)

CREDS_PATH = "service_account.json"
MATCH_THRESHOLD = 85
OCR_LANG = "tur+eng"


@dataclass
class MatchResult:
    ocr_name: str
    matched_name: str | None
    score: float
    row_index: int | None
    status: str  # "auto" | "review"


def preprocess_image_bytes(image_bytes: bytes):
    arr = np.frombuffer(image_bytes, np.uint8)
    img = cv2.imdecode(arr, cv2.IMREAD_COLOR)
    gray = cv2.cvtColor(img, cv2.COLOR_BGR2GRAY)
    gray = cv2.convertScaleAbs(gray, alpha=1.4, beta=10)
    gray = cv2.medianBlur(gray, 3)
    _, thresh = cv2.threshold(gray, 0, 255, cv2.THRESH_BINARY_INV + cv2.THRESH_OTSU)
    return thresh


def extract_names_raw(image_bytes: bytes) -> list[str]:
    processed = preprocess_image_bytes(image_bytes)
    raw_text = pytesseract.image_to_string(processed, lang=OCR_LANG)
    candidates = []
    for line in raw_text.splitlines():
        line = line.strip()
        if not line or len(line) < 2:
            continue
        if re.search(r"katılımcı|participant|mute|host|\d{2}:\d{2}", line, re.I):
            continue
        if re.match(r"^[A-Za-zÇĞİÖŞÜçğıöşü\s.\-']{3,40}$", line):
            candidates.append(line)
    return candidates


def clean_name(name: str) -> str:
    name = re.sub(r"[_\-]", " ", name)
    name = re.sub(r"\(.*?\)", "", name)
    name = re.sub(r"\b(law|lawducation)\b", "", name, flags=re.I)
    name = re.sub(r"\s+", " ", name).strip()
    return name


def match_against_roster(ocr_names: list[str], roster: list[str]) -> list[MatchResult]:
    results = []
    for raw in ocr_names:
        cleaned = clean_name(raw)
        if not cleaned:
            continue
        best = process.extractOne(cleaned, roster, scorer=fuzz.WRatio)
        if best:
            matched_name, score, idx = best
            status = "auto" if score >= MATCH_THRESHOLD else "review"
            results.append(MatchResult(raw, matched_name, score, idx, status))
        else:
            results.append(MatchResult(raw, None, 0, None, "review"))
    return results


def get_sheets_client():
    import gspread
    from google.oauth2.service_account import Credentials
    scopes = ["https://www.googleapis.com/auth/spreadsheets"]
    creds = Credentials.from_service_account_file(CREDS_PATH, scopes=scopes)
    return gspread.authorize(creds)


@app.post("/analyze")
async def analyze(
    image: UploadFile = File(...),
    sheet_id: str = Form(...),
    worksheet: str = Form("Yoklama"),
    roster_col: str = Form("A"),
):
    """Görüntüyü OCR'dan geçirip roster ile eşleştirir. Sheet'e YAZMAZ, sadece sonucu döner."""
    image_bytes = await image.read()
    ocr_names = extract_names_raw(image_bytes)

    try:
        gc = get_sheets_client()
        ws = gc.open_by_key(sheet_id).worksheet(worksheet)
        col_idx = ord(roster_col.upper()) - ord("A") + 1
        roster = ws.col_values(col_idx)[1:]  # header hariç
    except Exception as e:
        raise HTTPException(status_code=400, detail=f"Sheet okunamadı: {e}")

    results = match_against_roster(ocr_names, roster)
    return {
        "ocr_raw_count": len(ocr_names),
        "results": [asdict(r) for r in results],
    }


@app.post("/confirm")
async def confirm(
    sheet_id: str = Form(...),
    worksheet: str = Form("Yoklama"),
    attendance_col: str = Form("E"),
    row_indices: str = Form(...),  # virgülle ayrılmış: "3,7,12"
):
    """Onaylanan (manuel veya otomatik) satırları sheet'te tikler."""
    try:
        gc = get_sheets_client()
        ws = gc.open_by_key(sheet_id).worksheet(worksheet)
        indices = [int(i) for i in row_indices.split(",") if i.strip() != ""]
        for idx in indices:
            ws.update_acell(f"{attendance_col}{idx + 2}", "TRUE")
        return {"checked": len(indices)}
    except Exception as e:
        raise HTTPException(status_code=400, detail=f"Sheet yazılamadı: {e}")


@app.get("/health")
async def health():
    return {"status": "ok"}