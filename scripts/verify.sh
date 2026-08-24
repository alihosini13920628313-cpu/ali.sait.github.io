#!/usr/bin/env bash
# Local verification of the exported site.
#   npm run build && npx serve out -l 3200 && bash scripts/verify.sh
set -u
BASE=${BASE:-http://localhost:3200}
P=0; F=0
ok(){ printf "  \033[32m✓\033[0m %s\n" "$1"; P=$((P+1)); }
bad(){ printf "  \033[31m✗\033[0m %s (%s)\n" "$1" "$2"; F=$((F+1)); }
chk(){ c=$(curl -s -o /dev/null -w '%{http_code}' -m 30 "$BASE$1"); [ "$c" = "$2" ] && ok "$1 → $c" || bad "$1" "$c"; }

echo "── Pages"
for p in / /about/ /projects/ /research/ /articles/ /programs/ /resources/ /achievements/ /learning/ /assistant/ /contact/ /search/; do chk "$p" 200; done

echo "── SEO assets"
for p in /sitemap.xml /robots.txt /manifest.webmanifest /.nojekyll; do chk "$p" 200; done

echo "── Internal links"
BROKEN=0; TOTAL=0
for l in $(grep -rhoE 'href="/[^"#?]*"' out --include=*.html | sed 's/href="//;s/"//' | sort -u); do
  TOTAL=$((TOTAL+1)); f="out${l}"
  [ -f "$f" ] || [ -f "${f%/}/index.html" ] || [ -f "${f}index.html" ] || [ -f "${f%/}.html" ] || { echo "      broken: $l"; BROKEN=$((BROKEN+1)); }
done
[ "$BROKEN" -eq 0 ] && ok "all $TOTAL internal links resolve" || bad "internal links" "$BROKEN broken"

echo "── SEO tags"
for pat in '<title>' 'name="description"' 'property="og:title"' 'rel="canonical"' 'application/ld.json'; do
  grep -q "$pat" out/index.html && ok "$pat" || bad "$pat" "missing"
done

echo
printf "\033[1mRESULT: %d passed, %d failed\033[0m\n" "$P" "$F"
exit $([ "$F" -eq 0 ] && echo 0 || echo 1)
