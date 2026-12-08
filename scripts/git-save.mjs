import { execSync } from "node:child_process";

const customMessage = process.argv.slice(2).join(" ").trim();
const timestamp = new Date().toISOString().replace("T", " ").slice(0, 19);
const message = customMessage || `chore: update Nursyifa Project (${timestamp})`;

function run(cmd) {
  execSync(cmd, { stdio: "inherit" });
}

try {
  const status = execSync("git status --porcelain", { encoding: "utf8" }).trim();
  if (!status) {
    console.log("[save] Tidak ada perubahan file untuk di-commit.");
    process.exit(0);
  }

  run("git add -A");
  run(`git commit -m ${JSON.stringify(message)}`);
  console.log("[save] Selesai! Hook post-commit otomatis mengirimkan perubahan ke GitHub.");
} catch (error) {
  console.error("[save] Gagal menjalankan commit/push:", error.message);
  process.exit(1);
}
