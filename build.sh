#!/bin/sh
# Copies the app into site/ and names the offline copy after its contents, so any change gives phones a new one.
cd "$(dirname "$0")" || exit 1
rm -rf site && mkdir site && cp src/* site/ || exit 1
h=$(cd site && ls | grep -v '^sw.js$' | sort | while read -r f; do printf '%s' "$f"; cat "$f"; done | sha256sum | cut -c1-12)
sed "s/__BUILD__/$h/" src/sw.js > site/sw.js
