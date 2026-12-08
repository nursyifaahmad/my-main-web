import type { DatabaseSync } from "node:sqlite";
import { hashPassword } from "./auth";

export const DEFAULT_SITE_SETTINGS: Record<string, string> = {
  site_name: "Nursyifa Project",
  site_tagline: "Etalase Karya & Inovasi Web Digital",
  hero_title: "Koleksi Website & Aplikasi Karya Nursyifa Project",
  hero_description:
    "Temukan berbagai website, sistem informasi, dan tools digital yang dirancang dengan performa ringan, tampilan modern, dan siap digunakan.",
  owner_name: "Nursyifa Project",
  contact_email: "ahmadnursyifa11.04.an@gmail.com",
  whatsapp_url: "",
  github_url: "https://github.com/nursyifaahmad",
  instagram_url: "",
  linkedin_url: "",
  footer_text: "© 2026 Nursyifa Project — an.my.id",
};

interface SeedProject {
  slug: string;
  title: string;
  tagline: string;
  summary: string;
  url: string;
  thumbnail_url: string;
  category: string;
  status: "live" | "beta" | "maintenance";
  tech_stack: string[];
  featured: number;
  sort_order: number;
  click_count: number;
  view_count: number;
}

const DEMO_PROJECTS: SeedProject[] = [
  {
    slug: "klinik-simrs-nursyifa",
    title: "SIM Klinik & Rekam Medis",
    tagline:
      "Sistem informasi manajemen pasien, antrean poli, dan rekam medis digital berbasis web.",
    summary:
      "Aplikasi manajemen klinik modern yang memudahkan pendaftaran pasien, pengelolaan antrean dokter secara real-time, pencatatan rekam medis elektronik (RME), hingga cetak resep dan laporan kunjungan harian.\n\nDibangun agar ringan dijalankan di server lokal maupun cloud dengan dukungan hak akses multi-peran untuk admin, dokter, dan apoteker.",
    url: "https://klinik.an.my.id",
    thumbnail_url: "/placeholders/project-klinik.svg",
    category: "Sistem Informasi",
    status: "live",
    tech_stack: ["Next.js", "TypeScript", "SQLite", "Tailwind CSS"],
    featured: 1,
    sort_order: 1,
    click_count: 42,
    view_count: 89,
  },
  {
    slug: "lms-ruang-belajar",
    title: "Ruang Belajar Digital (LMS)",
    tagline:
      "Portal pembelajaran online interaktif dengan modul materi, kuis otomatis, dan sertifikat.",
    summary:
      "Platform e-learning yang dirancang untuk kelas pelatihan, lembaga kursus, maupun sekolah. Mendukung pengelolaan kursus terstruktur, pemutar video pembelajaran, kuis dengan penilaian otomatis, serta pelacakan progres belajar peserta.\n\nDilengkapi tampilan responsif yang nyaman diakses melalui laptop maupun smartphone.",
    url: "https://belajar.an.my.id",
    thumbnail_url: "/placeholders/project-lms.svg",
    category: "Edukasi",
    status: "live",
    tech_stack: ["React", "Next.js", "PostgreSQL", "Docker"],
    featured: 1,
    sort_order: 2,
    click_count: 31,
    view_count: 67,
  },
  {
    slug: "katalog-umkm-digital",
    title: "Etalase Toko & Katalog UMKM",
    tagline:
      "Website katalog produk cepat dengan keranjang belanja dan checkout langsung ke WhatsApp.",
    summary:
      "Solusi toko online praktis bagi pelaku UMKM untuk menampilkan katalog produk lengkap dengan variasi harga, promo, dan stok. Pembeli dapat memilih produk ke keranjang lalu langsung mengirim rincian pesanan ke WhatsApp penjual secara otomatis.\n\nTerdapat panel pengelola produk yang mudah digunakan dari HP.",
    url: "https://toko.an.my.id",
    thumbnail_url: "/placeholders/project-toko.svg",
    category: "E-Commerce",
    status: "live",
    tech_stack: ["Next.js", "Tailwind CSS", "WhatsApp API"],
    featured: 0,
    sort_order: 3,
    click_count: 27,
    view_count: 58,
  },
  {
    slug: "pos-kasir-inventori",
    title: "Kasir Pintar & Inventori",
    tagline:
      "Aplikasi Point of Sale (POS) ringan dengan scan barcode, struk termal, dan laporan laba.",
    summary:
      "Sistem kasir web yang membantu operasional toko ritel dan kedai harian. Mencakup transaksi cepat dengan dukungan barcode scanner, manajemen stok masuk/keluar, cetak struk thermal 58mm/80mm, serta ringkasan omzet dan laba bersih otomatis.\n\nDirancang tetap responsif pada perangkat tablet maupun komputer kasir spesifikasi ringan.",
    url: "https://kasir.an.my.id",
    thumbnail_url: "/placeholders/project-pos.svg",
    category: "Web App",
    status: "live",
    tech_stack: ["TypeScript", "Node.js", "SQLite", "PWA"],
    featured: 0,
    sort_order: 4,
    click_count: 19,
    view_count: 44,
  },
  {
    slug: "dashboard-monitoring-iot",
    title: "Monitoring Server & Sensor IoT",
    tagline:
      "Dashboard telemetri real-time untuk memantau suhu ruangan, daya listrik, dan status Mini PC.",
    summary:
      "Panel pemantauan perangkat IoT dan homelab Mini PC secara langsung melalui browser. Menampilkan grafik suhu, kelembapan, penggunaan CPU/RAM, uptime layanan Docker, serta notifikasi Telegram otomatis jika terjadi anomali.\n\nSaat ini sedang dalam tahap uji coba fitur baru untuk dukungan perangkat ESP32 & MQTT.",
    url: "https://monitor.an.my.id",
    thumbnail_url: "/placeholders/project-iot.svg",
    category: "Tools",
    status: "beta",
    tech_stack: ["Next.js", "MQTT", "Docker", "Chart"],
    featured: 0,
    sort_order: 5,
    click_count: 24,
    view_count: 51,
  },
  {
    slug: "shortlink-qr-generator",
    title: "Shortlink & QR Code Studio",
    tagline:
      "Pemendek tautan custom domain dan pembuat QR Code resolusi tinggi siap cetak.",
    summary:
      "Alat bantu serbaguna untuk membuat tautan pendek bermerk sendiri lengkap dengan statistik jumlah klik, masa berlaku tautan, serta generator QR Code (PNG/SVG) yang dapat dikustomisasi warna dan logonya.\n\nCocok untuk kebutuhan promosi, undangan digital, hingga manajemen tautan internal tim.",
    url: "https://s.an.my.id",
    thumbnail_url: "/placeholders/project-tools.svg",
    category: "Tools",
    status: "maintenance",
    tech_stack: ["Node.js", "SQLite", "Cloudflare Tunnel"],
    featured: 0,
    sort_order: 6,
    click_count: 15,
    view_count: 36,
  },
];

export function seedIfEmpty(db: DatabaseSync): void {
  // 1. Seed default admin user jika belum ada satu pun admin
  const adminCountRow = db
    .prepare("SELECT COUNT(*) as count FROM admin_users")
    .get() as { count: number };

  if (adminCountRow.count === 0) {
    const username = (process.env.ADMIN_USERNAME || "admin").trim();
    const password = process.env.ADMIN_PASSWORD || "nursyifa2026";
    const passwordHash = hashPassword(password);

    db.prepare(
      "INSERT INTO admin_users (username, password_hash) VALUES (?, ?)"
    ).run(username, passwordHash);
  }

  // 2. Seed site_settings default (INSERT OR IGNORE agar tidak menimpa data user)
  const insertSetting = db.prepare(
    "INSERT OR IGNORE INTO site_settings (key, value) VALUES (?, ?)"
  );
  for (const [key, value] of Object.entries(DEFAULT_SITE_SETTINGS)) {
    insertSetting.run(key, value);
  }

  // 3. Seed proyek contoh HANYA sekali saat inisialisasi pertama
  const seedFlag = db
    .prepare("SELECT value FROM site_settings WHERE key = 'initial_seed_done'")
    .get() as { value: string } | undefined;

  if (!seedFlag) {
    const projectCountRow = db
      .prepare("SELECT COUNT(*) as count FROM projects")
      .get() as { count: number };

    if (projectCountRow.count === 0) {
      const insertProject = db.prepare(`
        INSERT INTO projects (
          slug, title, tagline, summary, url, thumbnail_url,
          category, status, tech_stack, featured, is_published,
          sort_order, click_count, view_count
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?, ?, ?)
      `);

      const insertLog = db.prepare(`
        INSERT INTO click_logs (project_id, event_type, created_at)
        VALUES (?, ?, datetime('now', ?))
      `);

      DEMO_PROJECTS.forEach((project, idx) => {
        const result = insertProject.run(
          project.slug,
          project.title,
          project.tagline,
          project.summary,
          project.url,
          project.thumbnail_url,
          project.category,
          project.status,
          JSON.stringify(project.tech_stack),
          project.featured,
          project.sort_order,
          project.click_count,
          project.view_count
        );

        const projectId = Number(result.lastInsertRowid);
        // Tambahkan beberapa sampel log 7 hari terakhir agar grafik dashboard langsung informatif
        for (let d = 0; d < 7; d++) {
          const visits = ((idx + d * 2) % 4) + 1;
          for (let v = 0; v < visits; v++) {
            insertLog.run(projectId, "visit", `-${d} days`);
          }
          const opens = ((idx + d) % 3) + 1;
          for (let o = 0; o < opens; o++) {
            insertLog.run(projectId, "modal_open", `-${d} days`);
          }
        }
      });
    }

    db.prepare(
      "INSERT OR REPLACE INTO site_settings (key, value) VALUES ('initial_seed_done', '1')"
    ).run();
  }
}
