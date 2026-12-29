#!/bin/bash
# Installe l'app sur le téléphone simulé, l'ouvre et prend des captures
mkdir -p captures
adb install -r android/app/build/outputs/apk/debug/app-debug.apk | tee captures/installation.txt
adb shell pm list packages | grep -i -E "hopdurab|chrome" >> captures/installation.txt
echo "chrome --disable-fre --no-default-browser-check --no-first-run" > /tmp/c && adb push /tmp/c /data/local/tmp/chrome-command-line && adb shell am set-debug-app --persistent com.android.chrome
adb shell am start -n fr.hopdurab.app/com.google.androidbrowserhelper.trusted.LauncherActivity
sleep 3; adb exec-out screencap -p > captures/1.png; sleep 25; adb exec-out screencap -p > captures/2.png
adb shell dumpsys activity activities | grep -i -E "topResumed|ResumedActivity" >> captures/installation.txt
adb logcat -d | grep -i -E "hopdurab|AndroidRuntime|TWA" | tail -60 > captures/journal.txt
exit 0
