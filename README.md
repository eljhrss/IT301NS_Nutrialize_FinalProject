# Nutrialize

Healthy meals for busy students. Search an ingredient or a dish and see its nutrition facts and recipes side by side.

- **Live app (PWA):** https://nutrialize.vercel.app
- **Repository:** https://github.com/eljhrss/IT301NS_Nutrialize_FinalProject

## Features
- Search by ingredient or dish name, with nutrition (Open Food Facts) and recipes (TheMealDB) shown together
- Diet filters (vegetarian, vegan, high-protein, low calorie, diabetic-friendly) and health goals
- Allergens and ingredient lists
- Favorites, weekly meal planner, recent searches and recommendations (log in required)
- Voice input (Chrome or Edge)
- Installable PWA with offline access

## APIs and access
| API | Access |
|---|---|
| TheMealDB | Public test key `1` in the URL |
| Open Food Facts | No key. Called through our serverless proxy `/api/nutrition`, which sends a custom User-Agent |

## Install the app
- **Desktop (Chrome/Edge):** open the live URL and click the install icon in the address bar or the "Install app" button, then Install.
- **Android (Chrome):** open the live URL, tap the menu (three dots), then "Install app" or "Add to Home screen".

## Test offline mode
1. Open the live URL and search for an ingredient (e.g. "chicken").
2. In DevTools > Network, set throttling to **Offline** (or turn on airplane mode).
3. Reload the page. The app still loads and shows an offline banner.
4. Search "chicken" again to see the saved results. An ingredient you never searched shows an offline message.
5. Go back online. The banner clears and live searches resume.

## Test voice input
1. Use Chrome or Edge with an internet connection.
2. Click the microphone in the search box and allow microphone access.
3. Say an ingredient, e.g. "chicken". The search runs automatically.
4. Blocking the microphone, or using an unsupported browser, shows a clear message.

## Tech stack
HTML, CSS, JavaScript, Vercel (hosting and serverless function), Service Worker, Web Speech API, localStorage.

## Privacy and limitations
- Data (favorites, plans, accounts, saved results) is stored only in the user's browser. Login is a browser-only demo.
- The microphone is requested only when the mic button is tapped.
- Voice input needs Chrome or Edge plus an internet connection.
- Open Food Facts rate limits are shared across the proxy, and some local Philippine products may be missing.
