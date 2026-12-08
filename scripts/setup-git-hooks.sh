#!/bin/sh
# Mengaktifkan Git hooks lokal (.githooks/post-commit) di Linux / macOS
set -e

chmod +x .githooks/post-commit
git config core.hooksPath .githooks
echo "[OK] Git hooks aktif: core.hooksPath -> .githooks"
echo "Setiap kali Anda melakukan 'git commit', perubahan akan otomatis di-push ke GitHub (origin)."
