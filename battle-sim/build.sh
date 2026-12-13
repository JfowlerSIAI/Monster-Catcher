#!/bin/bash
# MC Battle Sim APK. Pulls the main game's web code + data from ../source at build time (never edits it),
# adds web/sim.js + sim.css, and packages com.monstercatcher.battlesim with the same debug keystore.
set -e
cd "$(dirname "$0")"
MAIN=../source
AJ=/usr/lib/android-sdk/platforms/android-23/android.jar
rm -rf build && mkdir -p build/gen build/obj build/www build/datasrc/web build/res
# 1) regenerate data.js from the main master data (in a scratch copy, so ../source is untouched)
cp -r $MAIN/data build/datasrc/ && python3 -I $MAIN/tools/build_data.py build/datasrc
cp build/datasrc/web/data.js $MAIN/web/assets.js $MAIN/web/game.js $MAIN/web/monsters.js $MAIN/web/CREDITS.txt build/www/
cp web/odds.js web/sim.js web/sim.css build/www/
# 3) index.html = main page + sim overlay
python3 -I - "$MAIN/web/index.html" build/www/index.html <<'PY'
import sys, re
s = open(sys.argv[1]).read()
s = re.sub(r'<title>.*?</title>', '<title>MC Battle Sim</title>', s)
s = re.sub(r'<meta name="claude:search"[^>]*>', '<meta name="claude:search" content="Battle simulator for the original monster-catching game Monster Catcher: build teams from the full roster with level, nature, ability, moves, IVs and EVs, save presets, and fight a smart AI opponent team with quick rematches.">', s)
s = s.replace('</head>', '<link rel="stylesheet" href="sim.css">\n</head>')
s = s.replace('<script src="data.js">', '<div id="sim" hidden></div>\n<script src="data.js">')
s = s.replace("</body>", "<script src=\"odds.js\"></script>\n<script src=\"sim.js\"></script>\n</body>")
assert s.count('sim.js') == 1 and 'id="sim"' in s
open(sys.argv[2], 'w').write(s)
PY
# 4) icons + APK
python3 -I tools/make_icon.py $MAIN/res build/res && cp -r res/values build/res/
aapt package -f -m -0 arsc -M AndroidManifest.xml -S build/res -A build/www -I $AJ -J build/gen -F build/unsigned.apk
javac -nowarn -source 8 -target 8 -bootclasspath $AJ -classpath $AJ -d build/obj $(find src build/gen -name '*.java') 2>&1 | grep -v -E 'warning|^Note' || true
dalvik-exchange --dex --output=build/classes.dex build/obj
(cd build && aapt add unsigned.apk classes.dex >/dev/null)
zipalign -f 4 build/unsigned.apk build/aligned.apk
apksigner sign --ks $MAIN/debug.keystore --ks-pass pass:android --key-pass pass:android --out build/BattleSim.apk build/aligned.apk
apksigner verify build/BattleSim.apk && echo OK build/BattleSim.apk
# Ship: copy to apk/battle-sim/
VER=$(grep -o 'versionName="[^"]*"' AndroidManifest.xml | cut -d'"' -f2)
mkdir -p ../apk/battle-sim && cp build/BattleSim.apk ../apk/battle-sim/MonsterCatcher-BattleSim-v$VER.apk && echo "-> apk/battle-sim/MonsterCatcher-BattleSim-v$VER.apk"
