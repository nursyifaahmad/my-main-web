# Mengaktifkan Git hooks lokal (.githooks/post-commit) di Windows PowerShell
$ErrorActionPreference = "Stop"

git config core.hooksPath .githooks
Write-Host "[OK] Git hooks aktif: core.hooksPath -> .githooks" -ForegroundColor Green
Write-Host "Setiap kali Anda melakukan 'git commit', perubahan akan otomatis di-push ke GitHub (origin)." -ForegroundColor Cyan
