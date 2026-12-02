#!/usr/bin/env bash
# Starts everything needed to see the app on the Android emulator:
# checks .env, installs packages, starts the emulator, waits for it, then runs Expo.
#
# Usage: ./run.sh            (or: npm run dev)
# Other SDK or emulator:  ANDROID_HOME=/path/to/Sdk AVD=My_Avd ./run.sh

set -euo pipefail
cd "$(dirname "$0")"

export ANDROID_HOME="${ANDROID_HOME:-$HOME/goinfre/Android/Sdk}"
export PATH="$ANDROID_HOME/emulator:$ANDROID_HOME/platform-tools:$PATH"
AVD="${AVD:-Pixel_API_36}"

step() { printf '\n\033[1;34m==> %s\033[0m\n' "$1"; }
fail() { printf '\033[1;31mError: %s\033[0m\n' "$1" >&2; exit 1; }

# 1. API keys
step "Checking .env"
[ -f .env ] || fail ".env is missing. Create it with EXPO_PUBLIC_API_UID=... and EXPO_PUBLIC_API_SECRET=..."
grep -q '^EXPO_PUBLIC_API_UID=.\+' .env || fail "EXPO_PUBLIC_API_UID is empty in .env"
grep -q '^EXPO_PUBLIC_API_SECRET=.\+' .env || fail "EXPO_PUBLIC_API_SECRET is empty in .env"
echo "OK"

# 2. Packages
step "Checking node_modules"
if [ ! -d node_modules ]; then
  npm install
else
  echo "Already installed"
fi

# 3. Android tools
step "Checking the Android SDK ($ANDROID_HOME)"
command -v adb >/dev/null || fail "adb not found. Is the SDK in $ANDROID_HOME? (goinfre may have been wiped)"
command -v emulator >/dev/null || fail "emulator not found in $ANDROID_HOME/emulator"
echo "OK"

# 4. Emulator
step "Starting the emulator"
adb start-server >/dev/null 2>&1
if adb devices | grep -q 'emulator-.*device$'; then
  echo "An emulator is already running"
else
  emulator -list-avds | grep -qx "$AVD" || fail "No emulator named $AVD. Available: $(emulator -list-avds | tr '\n' ' ')"
  nohup emulator -avd "$AVD" >/tmp/swifty-emulator.log 2>&1 &
  echo "Started $AVD (log: /tmp/swifty-emulator.log)"
fi

printf 'Waiting for Android to boot'
adb wait-for-device
until [ "$(adb shell getprop sys.boot_completed </dev/null 2>/dev/null | tr -d '\r')" = "1" ]; do
  printf '.'
  sleep 2
done
echo " ready"

# 5. Metro port
step "Checking port 8081"
PID="$(lsof -ti tcp:8081 -sTCP:LISTEN 2>/dev/null || true)"
if [ -n "$PID" ]; then
  echo "Port 8081 is used by: $(ps -o pid=,args= -p "$PID")"
  read -r -p "Stop it? [Y/n] " answer
  if [ "${answer:-y}" != "n" ] && [ "${answer:-y}" != "N" ]; then
    kill "$PID"
    sleep 1
  fi
else
  echo "Free"
fi

# 6. App (-c clears the cache so the .env values are always read again)
step "Starting Expo"
exec npx expo start --android -c
