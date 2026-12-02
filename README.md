# Swifty Companion (React Native + Expo)

One app with the mandatory part and the bonus.
- **Mandatory:** one token is created on the first search and reused for every query (no new token per request).
- **Bonus:** the app remembers when the token expires, creates a new one before that, and retries once if 42 refuses the token (401).

Type a 42 login and see the student's profile: picture, details, level, skills (level and
percentage), and finished projects, including failed ones.
It uses the 42 API v2 with OAuth2 (client credentials).

## Setup

1. On the intra: **Settings > API > REGISTER A NEW APP**. Copy the **UID** and the **SECRET**.
2. Create a `.env` file in this folder (it is git-ignored, never push it) with these 2 lines:

   ```sh
   EXPO_PUBLIC_API_UID=your_uid
   EXPO_PUBLIC_API_SECRET=your_secret
   ```

3. Run:

   ```sh
   npm install
   npx expo start          # then press i (iOS simulator) or a (Android emulator)
   # or a full native build:
   npx expo run:ios
   npx expo run:android
   ```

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
