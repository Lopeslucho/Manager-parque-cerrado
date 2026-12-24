#!/bin/bash
# uso: get.sh archivo_con_titulos
while IFS= read -r t; do [ -z "$t" ] && continue
 f="$(echo "$t" | tr ' /' '__')"
 [ -s "../dl/$f.wiki" ] && continue
 enc=$(python3 -I -c 'import sys,urllib.parse;print(urllib.parse.quote(sys.argv[1]))' "$t")
 code=$(curl -sL -m 40 -o "../dl/$f.wiki" -w '%{http_code}' -A 'Mozilla/5.0 (compatible; research)' "https://en.wikipedia.org/w/index.php?title=$enc&action=raw")
 echo "$code $(stat -c %s "../dl/$f.wiki") $t"; [ "$code" != 200 ] && rm -f "../dl/$f.wiki"
 sleep 0.4
done < "$1"
