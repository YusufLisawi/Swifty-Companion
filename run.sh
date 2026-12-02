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

# 2. Node + npm: always use the version pinned in .nvmrc (via nvm), never the old system node
step "Checking Node.js"
export NVM_DIR="${NVM_DIR:-$HOME/.nvm}"
if [ ! -s "$NVM_DIR/nvm.sh" ]; then
  echo "nvm not found, installing it into $NVM_DIR"
  curl -fsSL https://raw.githubusercontent.com/nvm-sh/nvm/v0.41.0/install.sh | PROFILE=/dev/null bash
fi
set +u
. "$NVM_DIR/nvm.sh"
nvm install >/dev/null   # reads .nvmrc, does nothing if already installed
nvm use >/dev/null
nvm alias default "$(cat .nvmrc)" >/dev/null
set -u
npm install -g npm@latest --no-fund --no-audit >/dev/null 2>&1 || echo "(could not update npm, continuing)"
echo "node $(node -v), npm $(npm -v)"

# 3. Packages (reinstalled if they were installed with another Node major version)
step "Checking node_modules"
NODE_MAJOR="$(node -p 'process.versions.node.split(".")[0]')"
if [ ! -d node_modules ] || [ "$(cat node_modules/.node-major 2>/dev/null)" != "$NODE_MAJOR" ]; then
  rm -rf node_modules
  npm install --no-fund
  echo "$NODE_MAJOR" > node_modules/.node-major
else
  echo "Already installed"
fi

# 4. Android tools
step "Checking the Android SDK ($ANDROID_HOME)"
command -v adb >/dev/null || fail "adb not found. Is the SDK in $ANDROID_HOME? (goinfre may have been wiped)"
command -v emulator >/dev/null || fail "emulator not found in $ANDROID_HOME/emulator"
echo "OK"

# 5. Emulator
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

# 6. Metro port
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

# 7. App (-c clears the cache so the .env values are always read again)
step "Starting Expo"
exec npx expo start --android -c
