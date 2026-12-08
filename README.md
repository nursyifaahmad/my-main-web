# Nursyifa Project (`an.my.id`)

Website utama etalase karya web **Nursyifa Project** yang dibangun dengan **Next.js 15 (App Router)**, **Tailwind CSS v4**, dan **SQLite bawaan Node.js 24 (`node:sqlite`)**, lengkap dengan **Portal Admin CRUD**, upload gambar thumbnail, statistik kunjungan, dukungan **Light & Dark Mode**, serta kesiapan deploy **Docker + Cloudflare Tunnel** untuk Mini PC Linux.

---

## Fitur Utama

### Halaman Utama (`/`)
- **Etalase Kartu Karya Responsif**: Menampilkan thumbnail 16:10, kategori, badge status (`Live` / `Beta` / `Maintenance`), badge `Unggulan`, tech stack, dan jumlah kunjungan.
- **Pop-up Modal Ringkasan**: Klik kartu website untuk melihat ringkasan lengkap, teknologi, statistik, tombol **Salin Link**, dan tombol utama **Kunjungi Website** (otomatis mencatat statistik klik).
- **Pencarian & Filter Instan**: Pencarian real-time berdasarkan judul/deskripsi/teknologi serta filter kategori dan status.
- **Light & Dark Mode**: Tema bersih aksen Emerald/Teal & Slate dengan persistensi preferensi pengguna.

### Portal Admin (`/admin`)
- **Login Aman**: Hashing password `scrypt`, session cookie `HttpOnly` HMAC-SHA256, dan rate-limiting login berbasis IP Cloudflare.
- **Dashboard Statistik**: KPI total website, jumlah klik kunjungan, jumlah buka pop-up, grafik aktivitas 7 hari terakhir, dan peringkat website terpopuler.
- **CRUD Website Lengkap**: Tambah, edit, hapus, atur urutan tampil, toggle cepat Publikasi/Draft, serta **upload thumbnail langsung** atau input URL gambar.
- **Pengaturan Profil & Keamanan**: Ubah judul hero, bio, link kontak/sosmed (WhatsApp, Email, GitHub, Instagram, LinkedIn), footer, serta ganti password admin.

---

## Menjalankan Secara Lokal (Development)

Persyaratan: **Node.js 24+**

```bash
# 1. Install dependensi
npm install

# 2. Salin konfigurasi environment
cp .env.example .env
# Untuk lokal http://localhost:3000 pastikan COOKIE_SECURE=false di .env

# 3. Jalankan server development
npm run dev
```

Akses di browser:
- Website Utama: `http://localhost:3000`
- Portal Admin: `http://localhost:3000/admin` (kredensial awal mengikuti `ADMIN_USERNAME` dan `ADMIN_PASSWORD` di `.env`)

---

## Otomatisasi Push ke GitHub (`post-commit` Hook)

Proyek ini menyertakan Git hook `.githooks/post-commit` sehingga setiap kali Anda melakukan `git commit`, perubahan otomatis di-push ke repository GitHub (`origin`).

Aktifkan hook (cukup sekali per perangkat):

- **Windows (PowerShell)**:
  ```powershell
  .\scripts\setup-git-hooks.ps1
  ```
- **Linux / macOS**:
  ```bash
  ./scripts/setup-git-hooks.sh
  ```

Atau gunakan 1 perintah praktis untuk stage + commit + otomatis push ke GitHub:

```bash
npm run save -- "feat: perbarui tampilan etalase"
```

---

## Deployment ke Mini PC (Docker + Cloudflare Tunnel)

Lihat panduan lengkap langkah demi langkah di [DEPLOY.md](./DEPLOY.md).
