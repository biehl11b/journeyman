#!/usr/bin/env bash
# Opens the Android test app on a virtual phone and saves screenshots and the app's console messages.
set -x
mkdir -p emu
adb install -r out/TradeStart-test.apk
adb logcat -c
adb shell am start -n com.coastlinecode.tradestart/.MainActivity
sleep 25
adb exec-out screencap -p > emu/1-first-open.png
adb shell input tap 540 1650; sleep 4
adb exec-out screencap -p > emu/2-tapped.png
adb logcat -d > emu/logcat-full.txt
grep -E "Capacitor|chromium|Console|AndroidRuntime|FATAL" emu/logcat-full.txt > emu/app-log.txt || true
grep -iE "Uncaught|TypeError|ReferenceError|FATAL EXCEPTION|Content Security Policy|Refused to" emu/app-log.txt | wc -l > emu/error-count.txt || true
adb shell pidof com.coastlinecode.tradestart > emu/running.txt || echo "NOT RUNNING" > emu/running.txt
ls -la emu
