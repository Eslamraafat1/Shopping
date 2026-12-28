# Run by the phone check on GitHub. First: does each build open, again and again, as on a new phone? Then the walk through the tabs.
out="$RUNNER_TEMP/shots"; mkdir -p "$out"; bad=0
say() { echo "$1" | tee -a "$out/log.txt"; }
# A slow emulator complains about its own home screen and covers the app. A crash of our app is still caught by its missing process.
adb shell settings put global hide_error_dialogs 1; adb shell am broadcast -a android.intent.action.CLOSE_SYSTEM_DIALOGS > /dev/null 2>&1
adb install -r "$RUNNER_TEMP/universal.apk" || exit 1
adb install -r "$RUNNER_TEMP/belmarra-test.apk" || bad=1
sleep 45
# Opens a build with no data, as after installing it, and waits for the first screen.
fresh() { # package, name, times
  for i in $(seq "$3"); do
    adb shell am force-stop "$1"; adb shell pm clear "$1" > /dev/null; adb logcat -c; adb shell monkey -p "$1" -c android.intent.category.LAUNCHER 1 > /dev/null 2>&1; ok=no
    for s in $(seq 12); do sleep 2; adb shell uiautomator dump /sdcard/f.xml > /dev/null 2>&1; if adb shell cat /sdcard/f.xml | grep -q "package=\"$1\"" && adb shell cat /sdcard/f.xml | grep -q "عدّي"; then ok=yes; break; fi; done
    if [ $ok = yes ]; then say "ok    $2 first open $i"; else
      bad=1; say "FAIL  $2 first open $i (process: $(adb shell pidof "$1" || echo none))"; adb exec-out screencap -p > "$out/open-$2-$i.png"; adb logcat -d -b main,system,crash -v time > "$out/open-$2-$i.log"
    fi
  done
}
fresh app.belmarra.mobile.dev trial 6
fresh app.belmarra.mobile store 3
adb shell am force-stop app.belmarra.mobile
node mobile-app/scripts/phone-check.mjs app.belmarra.mobile.dev "$out" || bad=1
exit $bad
