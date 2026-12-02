# Swifty Companion (React Native + Expo)

One app with the mandatory part and the bonus.
- **Mandatory:** one token is created on the first search and reused for every query (no new token per request).
- **Bonus:** the app remembers when the token expires, creates a new one before that, and retries once if 42 refuses the token (401).

Type a 42 login and see the student's profile: picture, details, level, skills (level and
percentage), and finished projects, including failed ones.
It uses the 42 API v2 with OAuth2 (client credentials).

## Run it locally

### Quick start (one command)

After creating `.env` (step 2 below):

```sh
./run.sh        # or: npm run dev
```

It checks `.env`, switches to the Node.js version in `.nvmrc` (through nvm, installed if missing) with the latest npm, runs `npm install` if needed, starts the emulator and waits for it to boot,
frees port 8081 if another Metro is running (it asks first), then runs `npx expo start --android -c`.
Other SDK or emulator: `ANDROID_HOME=/path/to/Sdk AVD=My_Avd ./run.sh`.

The steps below do the same thing by hand.

### What you need

- **Node.js 26+** and **npm 12+** (`nvm use` picks the version from `.nvmrc`; `run.sh` does it for you)
- **Android:** the Android SDK with an emulator (AVD), for example from Android Studio.
  On 42 machines the SDK is in `~/goinfre/Android/Sdk`. `goinfre` can be wiped, so check that it is still there.
- **iOS (macOS only):** Xcode with an iOS simulator.

### 1. Get the code

```sh
git clone <repo-url> swifty-companion
cd swifty-companion
npm install
```

### 2. Add the API keys

On the intra: **Settings > API > REGISTER A NEW APP**. Copy the **UID** and the **SECRET**.
Create a `.env` file in this folder with these 2 lines. It is git-ignored and is not in the repo,
so after a fresh clone you must create it again.

```sh
EXPO_PUBLIC_API_UID=your_uid
EXPO_PUBLIC_API_SECRET=your_secret
```

### 3. Start the Android emulator

```sh
export ANDROID_HOME=~/goinfre/Android/Sdk      # where your SDK is
export PATH=$ANDROID_HOME/emulator:$ANDROID_HOME/platform-tools:$PATH

emulator -list-avds                  # names of your emulators, e.g. Pixel_API_36
emulator -avd Pixel_API_36 &         # start one
adb devices                          # wait until it shows: emulator-5554  device
```

### 4. Run the app

```sh
npx expo start --android      # starts Metro and opens the app on the emulator
```

You can also run `npx expo start` and then press `a` (Android) or `i` (iOS simulator).
In the Metro terminal: `r` reloads the app, `j` opens the debugger.

Full native build (slower: it creates the `android/` or `ios/` folder and needs a JDK/Gradle or Xcode):

```sh
npx expo run:android
npx expo run:ios
```

### Problems

| Problem | Fix |
|---|---|
| Keys missing, or you changed `.env` | Stop Metro and run `npx expo start -c` (clears the cache so the new values are read). |
| `Port 8081 is being used` | Another Metro is already running. Stop it, or accept another port. |
| `No Android connected device found` | The emulator is not started yet: check `adb devices`. |
| `adb` or `emulator` not found | Set `ANDROID_HOME` and `PATH` like in step 3. |
| The app stays on an old version | Press `r` in Metro, or close the app on the emulator and press `a` again. |

## Files

| File | Role |
|---|---|
| `App.tsx` | Reads the keys, creates the single `ApiService`, sets up the 2 screens (stack) |
| `src/api.ts` | Token (saved and reused, refreshed when expired) + `GET /v2/users/:login` + every error |
| `src/user.ts` | Turns the JSON into a `User` without ever crashing |
| `src/SearchScreen.tsx` | View 1: search a login |
| `src/ProfileScreen.tsx` | View 2: the profile (1 column on phones, 2 columns on tablets/landscape) |
| `src/navigation.ts` | The list of screens and their parameters |
| `src/ui/` | Our own small UI kit: `theme.ts` (colors, spacing, sizes) + the components every screen is built from |

## Is there a backend?

No. The app talks **directly** to the 42 API (`https://api.intra.42.fr`).
It gets its token itself with OAuth2 "client credentials" (UID + SECRET from `.env`).
Nothing to deploy: run it on a simulator or a phone.

## Evaluation sheet: where each point is

| Point | Where | What to say |
|---|---|---|
| Keys only in `.env` | `.gitignore`, `App.tsx` | `.env` is git-ignored. Expo reads `EXPO_PUBLIC_*` variables at build time. |
| 2 views | `SearchScreen.tsx`, `ProfileScreen.tsx` | A stack navigator: Search -> Profile (`App.tsx`). |
| Latest 42 API | `api.ts` | `GET /v2/users/:login`. v2 is the current version of the 42 API. |
| Unknown login | `api.ts` (`fetchUser`) | 404 -> "Login not found". Bad characters are refused before the request (`isValidLogin`). |
| Details + picture | `ProfileScreen.tsx` | Picture, name, level, wallet, evaluation points, email, mobile, location. |
| Skills | `ProfileScreen.tsx`, `user.ts` | Level + percentage (level / 20, because skills max out at 20). |
| Projects (with failed) | `user.ts` (`parseUser`) | Every `finished` project. Green = validated, red = failed. |
| Autolayout | `ProfileScreen.tsx` | Flexbox everywhere. Under 700px wide: 1 column, else 2 columns. Long text ends with "...". |
| No new token per request | `api.ts` (`getToken`) | The token is saved in the shared `ApiService` and reused. |
| Bonus: token refresh | `api.ts` (`tokenIsValid`, `fetchUser`) | We save `expires_in`, ask for a new token 30s before it ends, and on a 401 we get a new one and retry once. |

The Metro logs show it: `Asking 42 for a new token` only appears on the first search, not on every search.

## Checks

```sh
npx tsc --noEmit            # types
npx expo lint               # lint
```
