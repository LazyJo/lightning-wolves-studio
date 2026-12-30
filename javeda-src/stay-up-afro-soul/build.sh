#!/bin/bash
# JAVEDA Level 29 (Savanna Leap): bundles game.js + audio.js + three.js into one page,
# client/public/javeda/levels/stay-up-afro-soul.html. Run from anywhere after `cd client && npm install`.
set -e
cd "$(dirname "$0")"
ROOT=../..
NODE_PATH=$ROOT/client/node_modules $ROOT/client/node_modules/.bin/esbuild game.js --bundle --minify --format=iife --outfile=/tmp/savanna-bundle.js --log-level=warning
python3 - <<'PY'
import base64
s=open('shell.html').read()
b=open('/tmp/savanna-bundle.js').read()
assert '</script' not in b.lower()
s=s.replace('__FONT_DISPLAY__',base64.b64encode(open('InterDisplay-Black.woff2','rb').read()).decode())
s=s.replace('__FONT_TEXT__',base64.b64encode(open('Inter-SemiBold.woff2','rb').read()).decode())
s=s.replace('__BUNDLE__',b)
open('../../client/public/javeda/levels/stay-up-afro-soul.html','w').write(s)
print('stay-up-afro-soul.html', len(s)//1024, 'KB')
PY
