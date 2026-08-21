# Lawducation Yoklama Otomasyonu — Kurulum

## 1. Dosyalar
- `app.py` — FastAPI backend (bu repo'ya/projeye koy)
- `requirements.txt` — Python bağımlılıkları

## 2. Sistem paketi (ÖNEMLİ — pip ile gelmez)
Tesseract OCR motorunun kendisi ve Türkçe dil paketi ayrıca kurulmalı:

**Render (build command'a ekle):**
```
apt-get update && apt-get install -y tesseract-ocr tesseract-ocr-tur
```
Render'da bunun için bir `render-build.sh` script'i ya da Dockerfile kullanman gerekebilir —
native buildpack apt-get'e izin vermeyebiliyor. En garantili yol: Dockerfile ile deploy.

**Dockerfile örneği (Render/Vercel yerine Docker destekli bir servis kullanırsan):**
```dockerfile
FROM python:3.11-slim
RUN apt-get update && apt-get install -y tesseract-ocr tesseract-ocr-tur && rm -rf /var/lib/apt/lists/*
WORKDIR /app
COPY requirements.txt .
RUN pip install -r requirements.txt
COPY . .
CMD ["uvicorn", "app:app", "--host", "0.0.0.0", "--port", "10000"]
```

**Not:** Vercel serverless fonksiyonlarında sistem paketi kurulumu desteklenmiyor —
bu yüzden bu backend'i Vercel yerine Render (Docker) veya Railway gibi bir servise
almanı öneririm. Frontend (AI Studio çıktısı) yine Vercel'de kalabilir, sadece
bu OCR backend'i ayrı bir yerde barınsın.

## 3. Google Sheets erişimi
1. Google Cloud Console → yeni proje → "Google Sheets API"yi etkinleştir.
2. IAM & Admin → Service Accounts → yeni service account oluştur.
3. Bu service account için bir JSON key indir, adını `service_account.json` yap,
   `app.py` ile aynı klasöre koy (deploy'da secret/env dosyası olarak ekle).
4. Google Sheet'ini aç → Paylaş → service account'un e-posta adresini
   (örn. `xxx@proje-adi.iam.gserviceaccount.com`) **Editor** yetkisiyle ekle.

## 4. Yerel test
```bash
pip install -r requirements.txt
sudo apt install tesseract-ocr tesseract-ocr-tur   # Linux/WSL
uvicorn app:app --reload --port 8000
```
Tarayıcıda `http://localhost:8000/docs` ile endpoint'leri test edebilirsin.

## 5. AI Studio'ya bağlama
Deploy URL'in hazır olunca `ai_studio_prompt.txt` içindeki `{BURAYA_DEPLOY_URL}`
yerine gerçek URL'i yaz, prompt'u AI Studio'ya öyle ver.
