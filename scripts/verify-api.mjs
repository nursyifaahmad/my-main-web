import assert from "node:assert/strict";

const BASE_URL = process.env.VERIFY_BASE_URL || "http://127.0.0.1:3000";
const ADMIN_USERNAME = process.env.ADMIN_USERNAME || "admin";
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || "nursyifa2026";

// Valid 1x1 PNG pixel (transparent)
const TINY_PNG_BASE64 =
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=";

async function main() {
  console.log(`[verify] Menjalankan pengujian API terhadap ${BASE_URL}...`);

  // 1. Health check
  const healthRes = await fetch(`${BASE_URL}/api/health`);
  assert.equal(healthRes.status, 200, "GET /api/health harus 200");
  const healthJson = await healthRes.json();
  assert.equal(healthJson.status, "ok", "Health status harus 'ok'");
  console.log("  [OK] GET /api/health");

  // 2. Public projects & settings
  const pubRes = await fetch(`${BASE_URL}/api/projects`);
  assert.equal(pubRes.status, 200, "GET /api/projects harus 200");
  const pubJson = await pubRes.json();
  assert.ok(Array.isArray(pubJson.projects), "projects harus array");
  assert.ok(pubJson.projects.length >= 1, "Seed data awal harus tersedia");
  assert.ok(pubJson.settings?.site_name, "site_settings harus tersedia");
  console.log(
    `  [OK] GET /api/projects (${pubJson.projects.length} proyek terpublikasi)`
  );

  // 3. Unauthorized access blocked
  const unauthRes = await fetch(`${BASE_URL}/api/admin/projects`);
  assert.equal(
    unauthRes.status,
    401,
    "GET /api/admin/projects tanpa sesi harus 401"
  );
  console.log("  [OK] Proteksi endpoint /api/admin/* tanpa sesi -> 401");

  // 4. Login gagal
  const badLoginRes = await fetch(`${BASE_URL}/api/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      username: ADMIN_USERNAME,
      password: "password-salah-123",
    }),
  });
  assert.equal(badLoginRes.status, 401, "Login password salah harus 401");
  console.log("  [OK] POST /api/auth/login kredensial salah -> 401");

  // 5. Login berhasil
  const loginRes = await fetch(`${BASE_URL}/api/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      username: ADMIN_USERNAME,
      password: ADMIN_PASSWORD,
    }),
  });
  assert.equal(loginRes.status, 200, "Login valid harus 200");
  const setCookie = loginRes.headers.get("set-cookie");
  assert.ok(
    setCookie && setCookie.includes("nursyifa_session="),
    "Cookie nursyifa_session harus dikirim"
  );
  const cookieHeader = setCookie.split(";")[0];
  console.log("  [OK] POST /api/auth/login kredensial valid -> 200 + session cookie");

  // 6. Auth me check
  const meRes = await fetch(`${BASE_URL}/api/auth/me`, {
    headers: { Cookie: cookieHeader },
  });
  assert.equal(meRes.status, 200, "GET /api/auth/me dengan cookie harus 200");
  const meJson = await meRes.json();
  assert.equal(meJson.authenticated, true);
  console.log("  [OK] GET /api/auth/me");

  // 7. Upload thumbnail PNG (Desktop & Smartphone)
  const pngBuffer = Buffer.from(TINY_PNG_BASE64, "base64");
  const uploadTestPng = async (filename) => {
    const fd = new FormData();
    fd.append("file", new Blob([pngBuffer], { type: "image/png" }), filename);
    const res = await fetch(`${BASE_URL}/api/admin/upload`, {
      method: "POST",
      headers: { Cookie: cookieHeader },
      body: fd,
    });
    assert.equal(res.status, 201, "POST /api/admin/upload harus 201");
    const json = await res.json();
    assert.ok(
      json.url?.startsWith("/api/uploads/"),
      "URL hasil upload harus /api/uploads/..."
    );
    return json;
  };

  const uploadJson = await uploadTestPng("verify-desktop.png");
  const uploadMobileJson = await uploadTestPng("verify-mobile.png");

  // Verifikasi file gambar bisa diakses lewat route handler
  const imgRes = await fetch(`${BASE_URL}${uploadJson.url}`);
  assert.equal(imgRes.status, 200, "GET /api/uploads/:filename harus 200");
  assert.equal(imgRes.headers.get("content-type"), "image/png");
  console.log(`  [OK] Upload & penyajian gambar Desktop & HP (${uploadJson.url})`);

  // 8. CRUD Create Project (dengan thumbnail Desktop & Smartphone)
  const createRes = await fetch(`${BASE_URL}/api/admin/projects`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Cookie: cookieHeader,
    },
    body: JSON.stringify({
      title: "Proyek Verifikasi Otomatis",
      tagline: "Pengujian end-to-end CRUD Nursyifa Project",
      summary:
        "Ini adalah data proyek sementara untuk memastikan alur CRUD, upload gambar ganda, dan penghitungan klik berjalan sempurna.",
      url: "https://test.an.my.id",
      thumbnail_url: uploadJson.url,
      mobile_thumbnail_url: uploadMobileJson.url,
      category: "Tools",
      status: "beta",
      tech_stack: ["Next.js", "SQLite"],
      featured: false,
      is_published: true,
      sort_order: 99,
    }),
  });
  assert.equal(createRes.status, 201, "POST /api/admin/projects harus 201");
  const created = (await createRes.json()).project;
  assert.ok(created?.id, "Proyek baru harus punya ID");
  assert.equal(created.mobile_thumbnail_url, uploadMobileJson.url);
  console.log(`  [OK] Create project Desktop+HP (id=${created.id})`);

  // 9. CRUD Update Project
  const patchRes = await fetch(`${BASE_URL}/api/admin/projects/${created.id}`, {
    method: "PATCH",
    headers: {
      "Content-Type": "application/json",
      Cookie: cookieHeader,
    },
    body: JSON.stringify({
      title: "Proyek Verifikasi (Diperbarui)",
      status: "live",
    }),
  });
  assert.equal(patchRes.status, 200, "PATCH /api/admin/projects/:id harus 200");
  const patched = (await patchRes.json()).project;
  assert.equal(patched.title, "Proyek Verifikasi (Diperbarui)");
  assert.equal(patched.status, "live");
  console.log("  [OK] Update project (PATCH)");

  // 10. Click tracking (modal_open + visit)
  const openRes = await fetch(`${BASE_URL}/api/projects/${created.id}/click`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ type: "modal_open" }),
  });
  assert.equal(openRes.status, 200);
  const openJson = await openRes.json();
  assert.equal(openJson.view_count, 1);

  const visitRes = await fetch(`${BASE_URL}/api/projects/${created.id}/click`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ type: "visit" }),
  });
  assert.equal(visitRes.status, 200);
  const visitJson = await visitRes.json();
  assert.equal(visitJson.click_count, 1);
  console.log("  [OK] Tracking klik pop-up & kunjungan website");

  // 11. Admin Dashboard Stats
  const statsRes = await fetch(`${BASE_URL}/api/admin/stats`, {
    headers: { Cookie: cookieHeader },
  });
  assert.equal(statsRes.status, 200);
  const statsJson = await statsRes.json();
  assert.ok(statsJson.stats.totalProjects >= 1);
  assert.equal(statsJson.stats.dailyActivity.length, 7);
  console.log("  [OK] GET /api/admin/stats (7 hari terakhir)");

  // 12. Settings GET & PUT (round-trip tanpa mengubah nilai asli)
  const settingsGetRes = await fetch(`${BASE_URL}/api/admin/settings`, {
    headers: { Cookie: cookieHeader },
  });
  assert.equal(settingsGetRes.status, 200);
  const originalSettings = (await settingsGetRes.json()).settings;

  const settingsPutRes = await fetch(`${BASE_URL}/api/admin/settings`, {
    method: "PUT",
    headers: {
      "Content-Type": "application/json",
      Cookie: cookieHeader,
    },
    body: JSON.stringify(originalSettings),
  });
  assert.equal(settingsPutRes.status, 200);
  console.log("  [OK] GET & PUT /api/admin/settings");

  // 13. Delete Project + verifikasi cleanup file upload
  const delRes = await fetch(`${BASE_URL}/api/admin/projects/${created.id}`, {
    method: "DELETE",
    headers: { Cookie: cookieHeader },
  });
  assert.equal(delRes.status, 200, "DELETE /api/admin/projects/:id harus 200");

  const deletedImgRes = await fetch(`${BASE_URL}${uploadJson.url}`);
  assert.equal(
    deletedImgRes.status,
    404,
    "File thumbnail Desktop yatim harus otomatis dibersihkan setelah proyek dihapus"
  );
  const deletedMobileImgRes = await fetch(`${BASE_URL}${uploadMobileJson.url}`);
  assert.equal(
    deletedMobileImgRes.status,
    404,
    "File thumbnail Smartphone yatim harus otomatis dibersihkan setelah proyek dihapus"
  );
  console.log("  [OK] Delete project + cleanup gambar upload Desktop & HP otomatis");

  // 14. Proteksi endpoint AI & screenshots tanpa sesi -> 401
  const unauthAiRes = await fetch(`${BASE_URL}/api/admin/ai-settings`);
  assert.equal(unauthAiRes.status, 401, "GET /api/admin/ai-settings tanpa sesi harus 401");
  const unauthAnalyzeRes = await fetch(`${BASE_URL}/api/admin/projects/analyze`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ url: "https://example.com" }),
  });
  assert.equal(unauthAnalyzeRes.status, 401, "POST /api/admin/projects/analyze tanpa sesi harus 401");
  const unauthShotsRes = await fetch(`${BASE_URL}/api/admin/projects/screenshots`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ url: "https://example.com" }),
  });
  assert.equal(unauthShotsRes.status, 401, "POST /api/admin/projects/screenshots tanpa sesi harus 401");
  const unauthModelsRes = await fetch(`${BASE_URL}/api/admin/ai-settings/models`, {
    method: "POST",
  });
  assert.equal(unauthModelsRes.status, 401, "POST /api/admin/ai-settings/models tanpa sesi harus 401");
  console.log("  [OK] Proteksi endpoint /api/admin/ai-settings, models, screenshots & analyze -> 401");

  // 15. SSRF Guard menolak alamat lokal, metadata cloud, dan IP Tailscale/privat
  for (const blockedUrl of [
    "http://127.0.0.1:3000",
    "http://169.254.169.254/latest/meta-data",
    "http://100.98.183.112:4030",
    "http://localhost:3000",
  ]) {
    const ssrfRes = await fetch(`${BASE_URL}/api/admin/projects/analyze`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Cookie: cookieHeader,
      },
      body: JSON.stringify({ url: blockedUrl }),
    });
    assert.equal(
      ssrfRes.status,
      400,
      `SSRF Guard harus menolak ${blockedUrl} dengan 400`
    );
  }
  const ssrfShotRes = await fetch(`${BASE_URL}/api/admin/projects/screenshots`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Cookie: cookieHeader,
    },
    body: JSON.stringify({ url: "http://127.0.0.1:3000" }),
  });
  assert.equal(ssrfShotRes.status, 400, "SSRF Guard screenshots harus menolak 127.0.0.1");
  console.log("  [OK] SSRF Guard memblokir localhost, metadata cloud & IP privat");

  // 16. AI Settings round-trip: enkripsi, masking & tidak bocor ke publik
  const aiGetBefore = await fetch(`${BASE_URL}/api/admin/ai-settings`, {
    headers: { Cookie: cookieHeader },
  });
  assert.equal(aiGetBefore.status, 200);
  const originalAi = (await aiGetBefore.json()).settings;

  const aiPutRes = await fetch(`${BASE_URL}/api/admin/ai-settings`, {
    method: "PUT",
    headers: {
      "Content-Type": "application/json",
      Cookie: cookieHeader,
    },
    body: JSON.stringify({
      provider: "gemini",
      model: "gemini-2.5-flash",
      api_key: "AIzaTestSecretKey1234567890",
      clear_api_key: false,
      base_url: "",
      auto_screenshot: false,
    }),
  });
  assert.equal(aiPutRes.status, 200);
  const savedAi = (await aiPutRes.json()).settings;
  assert.equal(savedAi.has_api_key, true);
  assert.equal(savedAi.api_key_masked, "AIza••••••7890");
  assert.equal(savedAi.source, "database");

  // Pastikan API publik tidak membocorkan API key AI
  const pubAfterAi = await (await fetch(`${BASE_URL}/api/projects`)).text();
  assert.ok(!pubAfterAi.includes("AIzaTestSecretKey"), "API key tidak boleh bocor ke /api/projects");

  // Bersihkan test key dan kembalikan konfigurasi awal
  const aiRestoreRes = await fetch(`${BASE_URL}/api/admin/ai-settings`, {
    method: "PUT",
    headers: {
      "Content-Type": "application/json",
      Cookie: cookieHeader,
    },
    body: JSON.stringify({
      provider: originalAi.provider,
      model: originalAi.model,
      api_key: "",
      clear_api_key: true,
      base_url: originalAi.base_url || "",
      auto_screenshot: false,
    }),
  });
  assert.equal(aiRestoreRes.status, 200);
  console.log("  [OK] Enkripsi, masking & isolasi API Key AI di /api/admin/ai-settings");

  // 17. Analisis URL publik nyata (example.com) + kembalikan auto_screenshot
  const analyzeRes = await fetch(`${BASE_URL}/api/admin/projects/analyze`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Cookie: cookieHeader,
    },
    body: JSON.stringify({ url: "https://example.com" }),
  });
  assert.equal(analyzeRes.status, 200, "POST /api/admin/projects/analyze untuk URL publik harus 200");
  const analyzeJson = await analyzeRes.json();
  assert.ok(analyzeJson.result?.title, "Hasil analisis harus punya title");
  assert.ok(analyzeJson.result?.summary?.length >= 10, "Hasil analisis harus punya summary");
  assert.ok(analyzeJson.result?.sort_order >= 1, "sort_order otomatis harus >= 1");

  // Kembalikan auto_screenshot sesuai nilai semula
  await fetch(`${BASE_URL}/api/admin/ai-settings`, {
    method: "PUT",
    headers: {
      "Content-Type": "application/json",
      Cookie: cookieHeader,
    },
    body: JSON.stringify({
      provider: originalAi.provider,
      model: originalAi.model,
      api_key: "",
      clear_api_key: false,
      base_url: originalAi.base_url || "",
      auto_screenshot: originalAi.auto_screenshot,
    }),
  });
  console.log(
    `  [OK] Analisis URL publik (${analyzeJson.result.title} · sort_order=${analyzeJson.result.sort_order})`
  );

  console.log("\n[PASS] Semua 17 pengujian API Nursyifa Project berhasil!");
}

main().catch((err) => {
  console.error("\n[FAIL] Verifikasi API gagal:", err);
  process.exit(1);
});
