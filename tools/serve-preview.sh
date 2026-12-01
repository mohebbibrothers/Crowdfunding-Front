#!/usr/bin/env bash
# ساخت و اجرای پیش‌نمایش تولیدی روی پورت دلخواه (پیش‌فرض ۳۰۷۰)
set -euo pipefail
cd "$(dirname "$0")/.."
PORT="${PORT:-3070}"
API_BASE_URL="${API_BASE_URL:-https://api.alavi-fars.ir}" npm run build >/tmp/build.log 2>&1 || { tail -30 /tmp/build.log; exit 1; }
mkdir -p .next/standalone/.next/static && cp -r .next/static/. .next/standalone/.next/static/
cp -r public/. .next/standalone/public/
# آزادکردن پورت: fuser روی همهٔ تصاویر نیست؛ از ss هم کمک می‌گیریم
for _ in 1 2 3; do
  PIDS=$(ss -ltnp 2>/dev/null | awk -v p=":$PORT\$" '$4 ~ p' | grep -o 'pid=[0-9]*' | cut -d= -f2 | sort -u || true)
  [ -z "${PIDS:-}" ] && break
  # shellcheck disable=SC2086
  kill $PIDS 2>/dev/null || true
  sleep 1
done
echo "build ok — سرور را با start_process یا: cd .next/standalone && PORT=$PORT node server.js اجرا کن"
