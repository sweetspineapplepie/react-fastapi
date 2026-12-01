# Dockerfile di ROOT repo (sejajar dengan folder backend/ dan frontend/).
FROM python:3.13-slim

ENV PYTHONUNBUFFERED=1 \
    PYTHONDONTWRITEBYTECODE=1 \
    PIP_NO_CACHE_DIR=1 \
    FASTEMBED_CACHE_PATH=/app/.cache/fastembed \
    EMBEDDING_MODEL=sentence-transformers/all-MiniLM-L6-v2

WORKDIR /app

# Install dependency dulu (layer ini di-cache selama requirements.txt tidak berubah)
COPY backend/requirements.txt .
RUN pip install -r requirements.txt

# Unduh model embedding saat build, supaya tidak diunduh ulang tiap container bangun
RUN python -c "from fastembed import TextEmbedding; TextEmbedding('sentence-transformers/all-MiniLM-L6-v2')"

# Kode backend (main.py, src/, dst.)
COPY backend/ .

# Jalankan sebagai user biasa, bukan root
RUN useradd -m -u 1000 appuser && chown -R appuser:appuser /app
USER appuser

EXPOSE 8080

# $PORT diisi platform kalau ada; kalau tidak, pakai 8080
CMD ["sh", "-c", "uvicorn main:app --host 0.0.0.0 --port ${PORT:-8080} --proxy-headers --forwarded-allow-ips '*'"]