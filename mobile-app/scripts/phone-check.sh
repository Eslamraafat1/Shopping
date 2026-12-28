# Run by the phone check on GitHub: the store build in full, then only an opening of the trial APK.
out="$RUNNER_TEMP/shots"; mkdir -p "$out"
# A slow emulator complains about its own home screen and covers the app. A crash of our app is still caught by its missing process.
adb shell settings put global hide_error_dialogs 1; adb shell am broadcast -a android.intent.action.CLOSE_SYSTEM_DIALOGS > /dev/null 2>&1
adb install -r "$RUNNER_TEMP/universal.apk" || exit 1
sleep 45
node mobile-app/scripts/phone-check.mjs app.belmarra.mobile "$out"; code=$?
{ echo; echo "trial apk:"; adb install -r "$RUNNER_TEMP/belmarra-test.apk" 2>&1 | tail -1; } | tee -a "$out/log.txt"
adb shell monkey -p app.belmarra.mobile.dev -c android.intent.category.LAUNCHER 1 > /dev/null 2>&1; sleep 40
adb shell pidof app.belmarra.mobile.dev > /dev/null && echo "trial apk is open" | tee -a "$out/log.txt"
adb exec-out screencap -p > "$out/99-trial-apk.png"
exit $code
