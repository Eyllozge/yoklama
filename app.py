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

# Windows'ta Tesseract genelde PATH'e otomatik eklenmiyor.
# Varsayılan kurulum yolunu burada sabitliyoruz — kendi kurulum yolun
# farklıysa (özel bir klasöre kurduysan) aşağıdaki satırı güncelle.
import platform
if platform.system() == "Windows":
    _default_path = r"C:\Program Files\Tesseract-OCR\tesseract.exe"
    import os
    if os.path.exists(_default_path):
        pytesseract.pytesseract.tesseract_cmd = _default_path


@dataclass
class MatchResult:
    ocr_name: str
    matched_name: str | None
    score: float
    row_index: int | None
    status: str  # "auto" | "review"


def preprocess_image_bytes(image_bytes: bytes):
    """Zoom kutucuklarındaki isim etiketlerini OCR için hazırla.

    Not: Agresif threshold/binarize denendi ama Zoom'un karışık arka planlarında
    (koyu şeritler + renkli avatar kareleri karışık) ismi bozuyordu. Gerçek test
    görüntülerinde en iyi sonucu sade gri tonlama + 2x büyütme verdi.
    """
    arr = np.frombuffer(image_bytes, np.uint8)
    img = cv2.imdecode(arr, cv2.IMREAD_COLOR)
    gray = cv2.cvtColor(img, cv2.COLOR_BGR2GRAY)
    h, w = gray.shape
    upscaled = cv2.resize(gray, (w * 2, h * 2), interpolation=cv2.INTER_CUBIC)
    return upscaled


def extract_names_raw(image_bytes: bytes) -> list[str]:
    processed = preprocess_image_bytes(image_bytes)
    # --psm 11: "sparse text" modu. Zoom galerisi gibi karışık, düzensiz
    # yerleşimli sayfalarda varsayılan moddan (tüm sayfayı tek blok gibi
    # okuma) çok daha iyi kapsama sağlıyor — video kutucuğu üstündeki
    # yarı saydam isim etiketleri gibi zor satırları da yakalıyor.
    raw_text = pytesseract.image_to_string(processed, lang=OCR_LANG, config="--psm 11")
    candidates = []
    for line in raw_text.splitlines():
        line = line.strip()
        if not line or len(line) < 2:
            continue
        if re.search(r"katılımcı|participant|mute|host|\d{2}:\d{2}", line, re.I):
            continue
        # Satırın tamamı yerine, içindeki en uzun "isim benzeri" alt diziyi
        # çıkar — satır başı/sonundaki mikrofon ikonu kalıntıları, tek
        # rakamlar gibi gürültüler tüm satırı geçersiz kılmasın.
        name_chunks = re.findall(r"[A-Za-zÇĞİÖŞÜçğıöşü][A-Za-zÇĞİÖŞÜçğıöşü.\-'\s]{2,40}", line)
        if name_chunks:
            best_chunk = max(name_chunks, key=len).strip()
            if len(best_chunk) >= 3:
                candidates.append(best_chunk)
    return candidates


TR_MAP = str.maketrans("üöçşğıÜÖÇŞĞİ", "uocsgiUOCSGI")


def normalize_tr(s: str) -> str:
    """OCR'ın sık bozduğu Türkçe karakterleri (ü,ö,ç,ş,ğ,ı) sadeleştirip
    skorlama tutarlılığını artırır — orijinal isim ekranda değişmeden kalır,
    bu sadece eşleştirme skoru için kullanılır."""
    return s.translate(TR_MAP).lower()


def clean_name(name: str) -> str:
    name = re.sub(r"[_\-]", " ", name)
    name = re.sub(r"\(.*?\)", "", name)
    name = re.sub(r"\b(law|lawducation)\b", "", name, flags=re.I)
    name = re.sub(r"\s+", " ", name).strip()
    return name


def match_against_roster(ocr_names: list[str], roster: list[str]) -> list[MatchResult]:
    roster_norm = [normalize_tr(r) for r in roster]
    results = []
    for raw in ocr_names:
        cleaned = clean_name(raw)
        if not cleaned:
            continue
        cleaned_norm = normalize_tr(cleaned)
        best = process.extractOne(cleaned_norm, roster_norm, scorer=fuzz.WRatio)
        if best:
            _, score, idx = best
            matched_name = roster[idx]  # orijinal (Türkçe karakterli) ismi göster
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