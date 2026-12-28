# Run by the phone check on GitHub, one part per emulator:
#   trial-opens | trial-commuter | trial-company | trial-point | store
# "opens" means: opened again and again with no data, as on a new phone.
part="$1"; out="$RUNNER_TEMP/shots/$part"; mkdir -p "$out"; bad=0
say() { echo "$1" | tee -a "$out/log.txt"; }
case "$part" in store) pkg=app.belmarra.mobile; file=universal.apk;; *) pkg=app.belmarra.mobile.dev; file=belmarra-test.apk;; esac
# A slow emulator complains about its own home screen and covers the app. A crash of our app is still caught by its missing process.
adb shell settings put global hide_error_dialogs 1; adb shell am broadcast -a android.intent.action.CLOSE_SYSTEM_DIALOGS > /dev/null 2>&1
adb logcat -G 16M
adb install -r "$RUNNER_TEMP/$file" || exit 1
sleep 45
fresh() { # times
  for i in $(seq "$1"); do
    adb shell am force-stop $pkg; adb shell pm clear $pkg > /dev/null; adb logcat -c; adb shell monkey -p $pkg -c android.intent.category.LAUNCHER 1 > /dev/null 2>&1; ok=no
    for s in $(seq 12); do sleep 2; adb shell uiautomator dump /sdcard/f.xml > /dev/null 2>&1; if adb shell cat /sdcard/f.xml | grep -q "package=\"$pkg\"" && adb shell cat /sdcard/f.xml | grep -q "عدّي"; then ok=yes; break; fi; done
    if [ $ok = yes ]; then say "ok    first open $i"; else
      bad=1; say "FAIL  first open $i (process: $(adb shell pidof $pkg || echo none))"; adb exec-out screencap -p > "$out/open-$i.png"; adb logcat -d -b main,system,crash -v time > "$out/open-$i.log"
    fi
  done
}
walk() { node mobile-app/scripts/phone-check.mjs $pkg "$out" "$1" || bad=1; }
case "$part" in
  trial-opens) fresh 10;;
  trial-*) walk "${part#trial-}";;
  store) fresh 3; walk commuter;;
  *) say "unknown part: $part"; bad=1;;
esac
exit $bad
