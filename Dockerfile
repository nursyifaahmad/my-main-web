# Multi-stage Dockerfile untuk Nursyifa Project (an.my.id)
# Kompatibel penuh dengan Mini PC Linux AMD64 maupun ARM64 (Ubuntu/Debian/Armbian)
# Menggunakan Node.js 24 dengan modul bawaan node:sqlite (tanpa kompilasi native C++)

FROM node:24-slim AS base
WORKDIR /app
ENV NEXT_TELEMETRY_DISABLED=1

# Stage 1: Install dependensi
FROM base AS deps
COPY package.json package-lock.json* ./
RUN npm ci

# Stage 2: Build aplikasi Next.js (output standalone)
FROM base AS builder
COPY --from=deps /app/node_modules ./node_modules
COPY . .
RUN npm run build

# Stage 3: Runtime produksi yang ramping & aman
FROM base AS runner
ENV NODE_ENV=production
ENV PORT=3000
ENV HOSTNAME=0.0.0.0
ENV DATA_DIR=/app/data

# Salin hasil standalone build dan aset publik
COPY --from=builder --chown=node:node /app/public ./public
COPY --from=builder --chown=node:node /app/.next/standalone ./
COPY --from=builder --chown=node:node /app/.next/static ./.next/static

# Siapkan direktori data persisten (SQLite + uploaded thumbnails)
RUN mkdir -p /app/data/uploads && chown -R node:node /app/data

# Jalankan sebagai user non-root bawaan (uid 1000, cocok dengan user standar Linux Mini PC)
USER node

EXPOSE 3000

HEALTHCHECK --interval=30s --timeout=5s --start-period=15s --retries=3 \
  CMD node -e "fetch('http://127.0.0.1:3000/api/health').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"

CMD ["node", "server.js"]
