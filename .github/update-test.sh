#!/bin/bash
set -u
PKG=app.deckstudio.quran
vc(){ adb shell dumpsys package $PKG | grep -m1 versionCode | sed 's/^ *//' | tr -d '\r'; }
ra(){ adb shell "run-as $PKG $1" | tr -d '\r'; }
adb install out/A.apk || exit 1
echo "[1] installed A: $(vc)"
adb shell monkey -p $PKG -c android.intent.category.LAUNCHER 1 >/dev/null 2>&1
sleep 15
echo "[1b] app launched, WebView data dir present: $(ra 'ls' | tr '\n' ' ')"
ra "mkdir -p files"
ra "sh -c 'echo user-data-marker > files/marker.txt'"
echo "[2] marker written: $(ra 'cat files/marker.txt')"
adb shell am force-stop $PKG
adb install -r out/B.apk && echo "[3] in-place update A->B: OK" || { echo "[3] in-place update A->B: FAILED"; exit 1; }
echo "[4] now: $(vc)"
M=$(ra 'cat files/marker.txt')
echo "[5] marker after update: $M"
[ "$M" = "user-data-marker" ] || { echo "DATA LOST"; exit 1; }
adb shell monkey -p $PKG -c android.intent.category.LAUNCHER 1 >/dev/null 2>&1; sleep 8
echo "[5b] app launches after update, process: $(adb shell pidof $PKG)"
if adb install -r out/C.apk 2>&1 | tee /tmp/c.log | grep -q INSTALL_FAILED_UPDATE_INCOMPATIBLE; then echo "[6] wrong-key update correctly rejected: INSTALL_FAILED_UPDATE_INCOMPATIBLE"; else echo "[6] unexpected result:"; cat /tmp/c.log; exit 1; fi
echo "[7] marker after rejected update: $(ra 'cat files/marker.txt')"
echo "UPDATE TEST PASSED"
