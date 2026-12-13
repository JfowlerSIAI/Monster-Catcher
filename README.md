# Monster Catcher

Original monster-catching RPG (personal project). HTML5 canvas game wrapped in a minimal Android WebView app.

| Folder | Contents |
|---|---|
| `source/` | Main game: `web/` (game code), `data/` (master data: monsters, moves, abilities, items, trainers), `tools/` (data build, map/shop/UI tests, art pipeline), `art/`, `res/`, `src/` (Java WebView shell) |
| `battle-sim/` | Separate battle-only APK; pulls web code + data from `../source` at build time |
| `design/` | Design notes, region maps, sync notes |

## Build (Android APK)

Requirements (Debian/Ubuntu): `aapt`, `dalvik-exchange`, `android-sdk-platform-23`, `zipalign`, `apksigner`, JDK (`javac`, `keytool`), Python 3, Node + Playwright with Chromium (for map/shop tests).

```bash
bash source/build.sh          # -> source/build/MonsterCatcher.apk, copied to apk/game/MonsterCatcher-v<version>.apk
bash battle-sim/build.sh      # -> apk/battle-sim/MonsterCatcher-BattleSim-v<version>.apk (run source build first)
```

`build.sh` regenerates `web/data.js` from `data/`, runs `uicheck.py`, `maptest.js` and `shoptest.js`, and fails on any error. Set `NODE_PATH` to your Playwright `node_modules` if not at `/opt/node-tools/node_modules`.

After adding monster art: `python3 -I source/tools/build_atlas.py source` (regenerates `web/assets.js`; not run by build.sh).

### Signing key — not in this repo

`source/debug.keystore` is deliberately **not committed**. If missing, `build.sh` generates a fresh local debug keystore automatically. Consequence: an APK signed with your local key cannot install over one signed with a different key (uninstall first). Builds for Rob's phone are signed with his own key. Never commit keystores.

### Private dev data

Dev-only spoiler notes live in gitignored `private/` folders and are not in this repo. The build works without them.

### Play in a browser

Open `source/web/index.html` (or serve `source/web/` with any static server).

See [CONTRIBUTING.md](CONTRIBUTING.md) and [source/CREDITS.txt](source/CREDITS.txt).
