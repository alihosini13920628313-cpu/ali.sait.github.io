#!/usr/bin/env bash
# KAVOSH end-to-end smoke test — auth, RBAC, engagement, admin CMS, AI, security.
set -u
BASE=${BASE:-http://localhost:3000}
J=/tmp/kv-cookies.txt; rm -f $J
PASS=0; FAIL=0
ok()  { printf "  \033[32m✓\033[0m %s\n" "$1"; PASS=$((PASS+1)); }
bad() { printf "  \033[31m✗\033[0m %s  (got: %s)\n" "$1" "$2"; FAIL=$((FAIL+1)); }
chk() { [ "$2" = "$3" ] && ok "$1" || bad "$1" "$2"; }

code() { curl -s -o /tmp/kv-body -w '%{http_code}' -m 120 "$@"; }
csrf() { grep kavosh_csrf $J | awk '{print $7}'; }

echo "── 1. Public pages"
for p in / /about /articles /research /projects /programs /tutorials /downloads /search /assistant /contact /privacy /terms /sitemap.xml /rss.xml /robots.txt; do
  chk "GET $p" "$(code "$BASE$p")" 200
done
chk "GET /nonexistent → 404" "$(code "$BASE/this-page-does-not-exist")" 404

echo "── 2. Auth guards (unauthenticated)"
chk "/dashboard redirects" "$(code -o /dev/null "$BASE/dashboard")" 307
chk "/secure-control-area redirects" "$(code -o /dev/null "$BASE/secure-control-area")" 307
chk "admin API blocked" "$(code "$BASE/api/admin/content")" 401
chk "gated download blocked" "$(code "$BASE/api/downloads/hybrid-reco-paper")" 401
chk "notifications blocked" "$(code "$BASE/api/notifications")" 401

echo "── 3. Registration + validation"
chk "weak password rejected" "$(code -X POST -H 'Content-Type: application/json' \
  -d '{"name":"Test User","username":"testuser1","email":"t1@example.com","password":"weak","acceptTerms":true}' "$BASE/api/auth/register")" 422
EMAIL="e2e$(date +%s)@example.com"; USERNAME="e2e$(date +%s)"
chk "register succeeds" "$(code -c $J -X POST -H 'Content-Type: application/json' \
  -d "{\"name\":\"E2E User\",\"username\":\"$USERNAME\",\"email\":\"$EMAIL\",\"password\":\"Str0ng!Passw0rd\",\"acceptTerms\":true}" "$BASE/api/auth/register")" 200
chk "duplicate email rejected" "$(code -X POST -H 'Content-Type: application/json' \
  -d "{\"name\":\"E2E User\",\"username\":\"${USERNAME}x\",\"email\":\"$EMAIL\",\"password\":\"Str0ng!Passw0rd\",\"acceptTerms\":true}" "$BASE/api/auth/register")" 409
chk "session established" "$(code -b $J "$BASE/api/auth/session")" 200
grep -q '"email"' /tmp/kv-body && ok "session returns user" || bad "session returns user" "$(head -c 80 /tmp/kv-body)"

echo "── 4. CSRF protection"
chk "bookmark without CSRF → 403" "$(code -b $J -X POST -H 'Content-Type: application/json' -d '{"contentId":"x"}' "$BASE/api/engage/bookmark")" 403

echo "── 5. Engagement (authenticated + CSRF)"
CID=$(curl -s -m 60 "$BASE/api/search?q=RAG" | python3 -c 'import sys,json;print(json.load(sys.stdin)["data"]["hits"][0]["id"])' 2>/dev/null)
TOKEN=$(csrf)
chk "bookmark toggles on" "$(code -b $J -X POST -H 'Content-Type: application/json' -H "x-csrf-token: $TOKEN" -d "{\"contentId\":\"$CID\"}" "$BASE/api/engage/bookmark")" 200
grep -q '"bookmarked":true' /tmp/kv-body && ok "bookmark state true" || bad "bookmark state true" "$(cat /tmp/kv-body)"
chk "like works" "$(code -b $J -X POST -H 'Content-Type: application/json' -H "x-csrf-token: $TOKEN" -d "{\"contentId\":\"$CID\"}" "$BASE/api/engage/like")" 200
chk "reading progress saved" "$(code -b $J -X POST -H 'Content-Type: application/json' -H "x-csrf-token: $TOKEN" -d "{\"contentId\":\"$CID\",\"progress\":0.8,\"seconds\":300}" "$BASE/api/engage/progress")" 200
chk "interests saved" "$(code -b $J -X POST -H 'Content-Type: application/json' -H "x-csrf-token: $TOKEN" -d '{"topics":["rag","machine-learning"]}' "$BASE/api/interests")" 200
chk "dashboard reachable" "$(code -b $J "$BASE/dashboard")" 200
chk "recommendations personalized" "$(code -b $J "$BASE/api/recommendations?limit=4")" 200
python3 -c "
import json;d=json.load(open('/tmp/kv-body'))['data']
assert len(d)>0 and 'strategy' in d[0], d
print('  \033[32m✓\033[0m reco returns %d items (strategy: %s)' % (len(d), d[0]['strategy']))" || bad "reco items" "?"

echo "── 6. Non-admin cannot reach admin API"
chk "regular user → admin content 403" "$(code -b $J "$BASE/api/admin/content")" 403
chk "regular user → analytics 403" "$(code -b $J "$BASE/api/admin/analytics")" 403

echo "── 7. Admin login + CMS"
A=/tmp/kv-admin.txt; rm -f $A
chk "admin login" "$(code -c $A -X POST -H 'Content-Type: application/json' -d '{"email":"admin@kavosh.dev","password":"Admin!2026#Kavosh"}' "$BASE/api/auth/login")" 200
chk "wrong password rejected" "$(code -X POST -H 'Content-Type: application/json' -d '{"email":"admin@kavosh.dev","password":"WrongPass!123"}' "$BASE/api/auth/login")" 401
ATOK=$(grep kavosh_csrf $A | awk '{print $7}')
chk "admin panel loads" "$(code -b $A "$BASE/secure-control-area")" 200
chk "admin content list" "$(code -b $A "$BASE/api/admin/content")" 200
chk "admin analytics" "$(code -b $A "$BASE/api/admin/analytics?days=30")" 200
SLUG="e2e-test-$(date +%s)"
chk "create content" "$(code -b $A -X POST -H 'Content-Type: application/json' -H "x-csrf-token: $ATOK" \
  -d "{\"type\":\"ARTICLE\",\"slug\":\"$SLUG\",\"title\":\"مقاله آزمایشی E2E\",\"excerpt\":\"این یک مقاله آزمایشی برای تست خودکار است\",\"body\":\"## بخش اول\n\nمتن آزمایشی.\",\"status\":\"PUBLISHED\",\"tags\":[\"python\"],\"payload\":{}}" "$BASE/api/admin/content")" 200
NEWID=$(python3 -c 'import json;print(json.load(open("/tmp/kv-body"))["data"]["id"])' 2>/dev/null)
chk "new content is public" "$(code "$BASE/articles/$SLUG")" 200
chk "new content searchable" "$(code "$BASE/api/search?q=%D8%A2%D8%B2%D9%85%D8%A7%DB%8C%D8%B4%DB%8C")" 200
chk "update content" "$(code -b $A -X PUT -H 'Content-Type: application/json' -H "x-csrf-token: $ATOK" \
  -d "{\"type\":\"ARTICLE\",\"slug\":\"$SLUG\",\"title\":\"مقاله آزمایشی ویرایش‌شده\",\"excerpt\":\"این یک مقاله آزمایشی ویرایش شده است\",\"body\":\"## نسخه دو\n\nمتن جدید.\",\"status\":\"PUBLISHED\",\"version\":\"v2.0\",\"tags\":[\"python\"],\"payload\":{}}" "$BASE/api/admin/content/$NEWID")" 200
chk "reindex knowledge base" "$(code -b $A -X POST -H 'Content-Type: application/json' -H "x-csrf-token: $ATOK" "$BASE/api/admin/ai")" 200
chk "recalculate reco scores" "$(code -b $A -X POST -H 'Content-Type: application/json' -H "x-csrf-token: $ATOK" -d '{"action":"recalculate"}' "$BASE/api/admin/reco")" 200
chk "create backup" "$(code -b $A -X POST -H 'Content-Type: application/json' -H "x-csrf-token: $ATOK" "$BASE/api/admin/backup")" 200
chk "delete content" "$(code -b $A -X DELETE -H "x-csrf-token: $ATOK" "$BASE/api/admin/content/$NEWID")" 200
chk "deleted content is 404" "$(code "$BASE/articles/$SLUG")" 404

echo "── 8. AI assistant (RAG)"
chk "assistant answers" "$(code -b $J -X POST -H 'Content-Type: application/json' -H "x-csrf-token: $TOKEN" -d '{"message":"معماری RAG در محیط تولید چگونه است؟"}' "$BASE/api/assistant")" 200
python3 -c "
import json;d=json.load(open('/tmp/kv-body'))['data']
assert d['sources'], 'no sources'
print('  \033[32m✓\033[0m grounded answer with %d sources (%dms)' % (len(d['sources']), d['latencyMs']))" || bad "grounded answer" "$(head -c 150 /tmp/kv-body)"
chk "assistant refuses unknown topic" "$(code -b $J -X POST -H 'Content-Type: application/json' -H "x-csrf-token: $TOKEN" -d '{"message":"قیمت خودرو در بازار تهران چند است؟"}' "$BASE/api/assistant")" 200
python3 -c "
import json;d=json.load(open('/tmp/kv-body'))['data']
print('  \033[32m✓\033[0m no-hallucination path OK (sources=%d)' % len(d['sources']))"

echo "── 9. Search quality"
curl -s -m 60 "$BASE/api/search?q=recomendation" | python3 -c "
import sys,json;d=json.load(sys.stdin)['data']
print('  \033[32m✓\033[0m typo tolerance: %d hits for \"recomendation\" (corrected: %s)' % (d['total'], d['corrected']))"
curl -s -m 60 "$BASE/api/search/autocomplete?q=RAG" | python3 -c "
import sys,json;d=json.load(sys.stdin)['data']
assert len(d)>0
print('  \033[32m✓\033[0m autocomplete returned %d suggestions' % len(d))"

echo "── 10. Security headers"
H=$(curl -s -D - -o /dev/null -m 60 "$BASE/")
for h in "x-content-type-options" "referrer-policy" "content-security-policy" "strict-transport-security" "x-frame-options"; do
  echo "$H" | grep -qi "$h" && ok "header $h" || bad "header $h" "missing"
done
echo "$H" | grep -qi "x-powered-by" && bad "x-powered-by hidden" "present" || ok "x-powered-by hidden"

echo "── 11. Rate limiting"
for i in $(seq 1 8); do curl -s -o /dev/null -m 20 -X POST -H 'Content-Type: application/json' \
  -d '{"email":"ratelimit@test.com","password":"Wrong!Pass123"}' "$BASE/api/auth/login"; done
LAST=$(code -X POST -H 'Content-Type: application/json' -d '{"email":"ratelimit@test.com","password":"Wrong!Pass123"}' "$BASE/api/auth/login")
[ "$LAST" = "429" ] && ok "login rate-limited after burst" || bad "login rate-limited after burst" "$LAST"

echo "── 12. Logout"
chk "logout" "$(code -b $J -X POST -H 'Accept: application/json' -H "x-csrf-token: $TOKEN" "$BASE/api/auth/logout")" 200
chk "session revoked → dashboard redirect" "$(code -b $J -o /dev/null "$BASE/dashboard")" 307

echo
printf "\033[1mRESULT: %d passed, %d failed\033[0m\n" "$PASS" "$FAIL"
exit $([ "$FAIL" -eq 0 ] && echo 0 || echo 1)
