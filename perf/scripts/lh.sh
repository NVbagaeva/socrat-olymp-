#!/usr/bin/env bash
# Lighthouse (mobile, троттлинг по умолчанию), 3 прогона на URL.
# Использование: perf/scripts/lh.sh <метка> <база> <путь>...
set -u
LABEL=$1; BASE=$2; shift 2
OUT="$(dirname "$0")/../reports/$LABEL"; mkdir -p "$OUT"
export CHROME_PATH=${CHROME_PATH:-$(ls -d /opt/pw-browsers/chromium-*/chrome-linux64/chrome 2>/dev/null | head -1)}
for p in "$@"; do
  name=$(echo "$p" | sed 's#^/##; s#/$##; s#/#_#g'); [ -z "$name" ] && name=root
  for i in 1 2 3; do
    npx -y lighthouse@12.8.2 "$BASE$p" --quiet --only-categories=performance \
      --chrome-flags="--headless=new --no-sandbox --ignore-certificate-errors" --output=json \
      --output-path="$OUT/$name.$i.json" >/dev/null 2>&1 || echo "FAIL $p $i"
  done
done
