#!/bin/bash
set -u
PKG=app.deckstudio.quran
vc(){ adb shell dumpsys package $PKG | grep -m1 versionCode | sed 's/^ *//' ; }
adb install out/A.apk || exit 1
echo "[1] installed A: $(vc)"
adb shell run-as $PKG sh -c 'mkdir -p files && echo user-data-marker > files/marker.txt'
echo "[2] marker written: $(adb shell run-as $PKG cat files/marker.txt)"
adb install -r out/B.apk && echo "[3] in-place update A->B: OK" || { echo "[3] in-place update A->B: FAILED"; exit 1; }
echo "[4] now: $(vc)"
M=$(adb shell run-as $PKG cat files/marker.txt)
echo "[5] marker after update: $M"
[ "$M" = "user-data-marker" ] || { echo "DATA LOST"; exit 1; }
if adb install -r out/C.apk 2>&1 | tee /tmp/c.log | grep -q INSTALL_FAILED_UPDATE_INCOMPATIBLE; then echo "[6] wrong-key update correctly rejected: INSTALL_FAILED_UPDATE_INCOMPATIBLE"; else echo "[6] unexpected result:"; cat /tmp/c.log; exit 1; fi
echo "[7] marker after rejected update: $(adb shell run-as $PKG cat files/marker.txt)"
echo "UPDATE TEST PASSED"
