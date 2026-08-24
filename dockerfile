FROM python:3.11-slim

# Tesseract OCR motoru + Türkçe dil paketi
RUN apt-get update && apt-get install -y --no-install-recommends \
    tesseract-ocr \
    tesseract-ocr-tur \
    libgl1 \
    libglib2.0-0 \
    && rm -rf /var/lib/apt/lists/*

WORKDIR /app

COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

COPY . .

# Render $PORT ortam değişkenini kullanır, sabit port yazmıyoruz
CMD uvicorn app:app --host 0.0.0.0 --port ${PORT:-8000}