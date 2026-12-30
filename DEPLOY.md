# Panduan Deployment — Nursyifa Project (`an.my.id`) di Mini PC Linux

Panduan ini menjelaskan cara menjalankan **Nursyifa Project** di server Mini PC (Ubuntu / Debian / Armbian — mendukung **AMD64** maupun **ARM64**) menggunakan **Docker Compose** dan mengeksposnya ke domain utama **`an.my.id`** melalui **Cloudflare Tunnel**.

---

## 1. Persiapan di Mini PC Linux

Pastikan Docker dan Docker Compose sudah terpasang:

```bash
docker --version
docker compose version
```

Clone repository dari GitHub:

```bash
git clone https://github.com/nursyifaahmad/my-main-web.git
cd my-main-web
```

Siapkan folder persisten `data/uploads` (agar kepemilikan folder sesuai user non-root `uid 1000`):

```bash
mkdir -p data/uploads
```

Salin file konfigurasi `.env.example` menjadi `.env`, lalu sesuaikan nilainya:

```bash
cp .env.example .env
nano .env
```

Isi konfigurasi penting pada `.env`:

```env
NEXT_PUBLIC_SITE_URL=https://an.my.id
ADMIN_USERNAME=admin
ADMIN_PASSWORD=GantiDenganPasswordKuatAnda!
SESSION_SECRET=GantiDenganOutputOpensslRandHex32
DATA_DIR=./data
COOKIE_SECURE=auto
BIND_HOST=0.0.0.0
PORT=3000
```

> **Tip Generate `SESSION_SECRET` aman:**
> ```bash
> openssl rand -hex 32
> ```

---

## 2. Jalankan Container Docker

Build dan jalankan container di background:

```bash
docker compose up -d --build
```

Periksa status kesehatan container (`healthy`):

```bash
docker compose ps
curl -s http://127.0.0.1:3000/api/health
```

Output yang diharapkan:
```json
{"status":"ok","service":"nursyifa-project","timestamp":"..."}
```

---

## 3. Hubungkan Domain `an.my.id` via Cloudflare Tunnel

Anda dapat memilih salah satu dari 2 cara berikut:

### Opsi A: Cloudflare Tunnel (`cloudflared`) sudah berjalan sebagai service di Mini PC
1. Buka **Cloudflare Zero Trust Dashboard** -> **Networks** -> **Tunnels**.
2. Pilih tunnel Mini PC Anda -> tab **Public Hostname** -> **Add a public hostname**.
3. Isi konfigurasi berikut:
   - **Subdomain**: *(kosongkan untuk domain utama `an.my.id`)*
   - **Domain**: `an.my.id`
   - **Service Type**: `HTTP`
   - **URL**: `localhost:3000`
4. *(Opsional)* Tambahkan juga Public Hostname untuk `www.an.my.id` mengarah ke `http://localhost:3000`.
5. Simpan — website langsung aktif di `https://an.my.id` dan Portal Admin di `https://an.my.id/admin`!

### Opsi B: Menjalankan `cloudflared` di dalam `docker-compose.yml` ini
1. Di Cloudflare Zero Trust -> **Tunnels** -> ambil **Tunnel Token** Anda.
2. Masukkan ke `.env`:
   ```env
   CLOUDFLARE_TUNNEL_TOKEN=eyJhIjoi...
   ```
3. Pada pengaturan Public Hostname di dashboard Cloudflare, arahkan **URL** ke:
   - `web:3000` *(karena berjalan di jaringan internal Docker Compose yang sama)*
4. Jalankan dengan profil `tunnel`:
   ```bash
   docker compose --profile tunnel up -d --build
   ```

---

## 4. Rekomendasi Keamanan Tambahan di Cloudflare (Opsional)

Portal Admin (`/admin`) sudah dilengkapi autentikasi cookie terenkripsi, hash password `scrypt`, dan rate-limit login berbasis `cf-connecting-ip`. Untuk lapisan perlindungan ekstra:
- Di Cloudflare Zero Trust -> **Access** -> **Applications**, Anda dapat menambahkan **Self-hosted Application** khusus pada path `an.my.id/admin` agar meminta verifikasi OTP email sebelum halaman login admin tampil.

---

## 5. Update Aplikasi & Backup Data

### Update dari GitHub
```bash
cd my-main-web
git pull origin main
docker compose up -d --build
```
*(Database SQLite dan seluruh gambar thumbnail yang di-upload di `./data` tidak akan hilang saat container di-rebuild.)*

### Backup Database & Gambar Upload
Cukup arsipkan folder `./data`:
```bash
tar -czvf backup-nursyifa-$(date +%F).tar.gz data/
```

---

## 6. Mengaktifkan Fitur AI Auto-Fill Website

Anda dapat mengisi otomatis seluruh form **Tambah Website** cukup dengan menempelkan URL website:

1. Login ke Portal Admin (`https://an.my.id/admin`) -> menu **Pengaturan** -> bagian **Konfigurasi AI Auto-Fill Website**.
2. Pilih provider (default **Google Gemini** `gemini-3.8-flash`, atau **Groq**, **OpenAI**, **OpenRouter**), lalu masukkan API Key Anda (API Key otomatis dienkripsi AES-256-GCM di SQLite). Klik **Muat Model Aktif** untuk menarik daftar model terbaru langsung dari API Key Anda.
3. Klik **Uji Koneksi AI** -> **Simpan Konfigurasi AI**.
4. *(Alternatif)* Anda juga dapat mengisi `AI_PROVIDER`, `AI_MODEL`, dan `AI_API_KEY` langsung di file `.env` server.
