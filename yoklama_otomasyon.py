"""
Lawducation Yoklama Otomasyonu — MVP
======================================
Zoom galeri ekran görüntülerinden katılımcı isimlerini OCR ile çıkarır,
Google Sheets'teki katılımcı listesiyle fuzzy-match yapar, eşleşenleri
otomatik tikler, düşük güvenli eşleşmeleri manuel onay listesine atar.

Kurulum:
    pip install pytesseract rapidfuzz gspread google-auth pillow opencv-python-headless
    sudo apt install tesseract-ocr tesseract-ocr-tur   # Türkçe dil paketi önemli
    Google Cloud Console'dan bir Service Account oluştur, Sheets API'yi aç,
    JSON key dosyasını indir, path'i CREDS_PATH'e yaz. Sheet'i o service
    account'un e-postasıyla paylaş (Editor izniyle).

Kullanım:
    python yoklama_otomasyon.py --image ss1.png --sheet-id <SHEET_ID> --egitim "Marka Patent 101"
"""

import argparse
import re
import sys
from dataclasses import dataclass

import cv2
import pytesseract
from PIL import Image
from rapidfuzz import fuzz, process

# ── Ayarlar ────────────────────────────────────────────────────────────
CREDS_PATH = "service_account.json"   # Google service account key
MATCH_THRESHOLD = 85                  # Bunun altı -> manuel kontrol kuyruğu
OCR_LANG = "tur+eng"                  # Türkçe karakterler için şart


@dataclass
class MatchResult:
    ocr_name: str
    matched_name: str | None
    score: float
    row_index: int | None


def preprocess_image(path: str):
    """Zoom kutucuklarındaki isim etiketlerini OCR için netleştir."""
    img = cv2.imread(path)
    gray = cv2.cvtColor(img, cv2.COLOR_BGR2GRAY)
    # Kontrastı artır, hafif blur ile gürültü azalt
    gray = cv2.convertScaleAbs(gray, alpha=1.4, beta=10)
    gray = cv2.medianBlur(gray, 3)
    # Otsu threshold — isim etiketi genelde koyu şerit üstünde beyaz yazı
    _, thresh = cv2.threshold(gray, 0, 255, cv2.THRESH_BINARY_INV + cv2.THRESH_OTSU)
    return thresh


def extract_names_raw(path: str) -> list[str]:
    """OCR ile ham metin satırlarını çıkar, gürültü satırlarını ele."""
    processed = preprocess_image(path)
    raw_text = pytesseract.image_to_string(processed, lang=OCR_LANG)

    candidates = []
    for line in raw_text.splitlines():
        line = line.strip()
        if not line or len(line) < 2:
            continue
        # Zoom UI gürültüsünü ele (mikrofon ikonları, "Katılımcılar (12)" gibi)
        if re.search(r"katılımcı|participant|mute|host|\d{2}:\d{2}", line, re.I):
            continue
        # Sadece harf/boşluk/nokta içeren, makul uzunlukta satırlar isim adayı
        if re.match(r"^[A-Za-zÇĞİÖŞÜçğıöşü\s.\-']{3,40}$", line):
            candidates.append(line)
    return candidates


def clean_name(name: str) -> str:
    """'ayse_kaya_LAW', 'Ayşe K. (Katılımcı)' gibi varyasyonları sadeleştir."""
    name = re.sub(r"[_\-]", " ", name)
    name = re.sub(r"\(.*?\)", "", name)          # parantez içini at
    name = re.sub(r"\b(law|lawducation)\b", "", name, flags=re.I)
    name = re.sub(r"\s+", " ", name).strip()
    return name


def match_against_roster(ocr_names: list[str], roster: list[str]) -> list[MatchResult]:
    """Her OCR ismini kayıt listesindeki en yakın isimle eşleştir."""
    results = []
    for raw in ocr_names:
        cleaned = clean_name(raw)
        if not cleaned:
            continue
        best = process.extractOne(cleaned, roster, scorer=fuzz.WRatio)
        if best:
            matched_name, score, idx = best
            results.append(MatchResult(raw, matched_name, score, idx))
        else:
            results.append(MatchResult(raw, None, 0, None))
    return results


def write_to_sheet(sheet_id: str, worksheet_name: str, results: list[MatchResult],
                    attendance_col: str = "E"):
    """Eşik üstü eşleşmeleri Google Sheets'te ilgili satıra otomatik tikle."""
    import gspread
    from google.oauth2.service_account import Credentials

    scopes = ["https://www.googleapis.com/auth/spreadsheets"]
    creds = Credentials.from_service_account_file(CREDS_PATH, scopes=scopes)
    gc = gspread.authorize(creds)
    ws = gc.open_by_key(sheet_id).worksheet(worksheet_name)

    auto_checked, manual_review = [], []
    for r in results:
        if r.matched_name and r.score >= MATCH_THRESHOLD:
            # row_index roster listesindeki sıra; sheet'te header varsa +2 gerekebilir
            ws.update_acell(f"{attendance_col}{r.row_index + 2}", "TRUE")
            auto_checked.append(r)
        else:
            manual_review.append(r)

    return auto_checked, manual_review


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--image", required=True, help="Zoom ekran görüntüsü path")
    parser.add_argument("--sheet-id", required=True, help="Google Sheet ID (URL'den)")
    parser.add_argument("--worksheet", default="Yoklama", help="Sekme adı")
    parser.add_argument("--dry-run", action="store_true", help="Sheet'e yazma, sadece sonucu göster")
    args = parser.parse_args()

    print(f"[1/3] OCR çalıştırılıyor: {args.image}")
    ocr_names = extract_names_raw(args.image)
    print(f"    {len(ocr_names)} aday isim bulundu: {ocr_names}")

    print("[2/3] Sheets'ten katılımcı listesi çekiliyor...")
    if args.dry_run:
        # Test için sahte roster — gerçek kullanımda sheet'ten çek
        roster = ["Ayşe Kaya", "Mehmet Demir", "Zeynep Yıldız"]
    else:
        import gspread
        from google.oauth2.service_account import Credentials
        scopes = ["https://www.googleapis.com/auth/spreadsheets.readonly"]
        creds = Credentials.from_service_account_file(CREDS_PATH, scopes=scopes)
        gc = gspread.authorize(creds)
        ws = gc.open_by_key(args.sheet_id).worksheet(args.worksheet)
        roster = ws.col_values(1)[1:]  # A sütunu, header hariç — kendi sheet yapına göre ayarla

    results = match_against_roster(ocr_names, roster)

    print("[3/3] Eşleştirme sonucu:")
    for r in results:
        status = "✓ OTOMATIK" if r.score >= MATCH_THRESHOLD else "⚠ MANUEL KONTROL"
        print(f"    {status:18s} | OCR: '{r.ocr_name}' -> '{r.matched_name}' (skor: {r.score:.0f})")

    if not args.dry_run:
        auto, manual = write_to_sheet(args.sheet_id, args.worksheet, results)
        print(f"\n{len(auto)} kişi otomatik tiklendi, {len(manual)} kişi manuel kontrol bekliyor.")


if __name__ == "__main__":
    sys.exit(main())