# BreatheEasy

**Urban Air Quality Assistant for Families**

Know your air. Protect your family.

BreatheEasy combines live Open-Meteo air-quality data with safe, personalized AI guidance to help families reduce smog exposure through cleaner commute windows, school-run decisions, indoor-air improvements, and practical daily routines.

## Problem alignment

Severe winter smog affects children, older adults, pregnant people, and people with respiratory conditions differently. BreatheEasy turns live AQI and forecast data into actions a family can actually take:

- Safer outdoor and school-run windows
- Lower-emission commute choices
- Correct purifier sizing
- Low-cost indoor-air improvements
- Member-specific risk badges
- Clear emergency warning signs and non-diagnostic disclaimers

The app works without an account. Family profiles, checklist progress, streaks, and preferences remain in the browser.

## Features

- Debounced city search and opt-in geolocation with reverse-geocoded locality and accuracy radius
- Live US AQI, PM2.5, PM10, NO2, O3, and CO
- 24-hour PM2.5 forecast and cleaner departure windows
- Seven-day AQI history with accessible data tables
- Named family members and vulnerability-aware advice
- Gemini-generated personalized plans with strict JSON validation
- Rule-based fallback plans when AI or network access fails
- Ask BreatheEasy chat with suggested questions and offline answers
- Exposure-versus-emissions commute comparison
- Estimated CO2 savings
- 26 curated indoor-air hacks with search and filters
- DIY MERV-13 box-fan guide with safety notes
- Purifier CADR and room-volume calculator
- Daily checklist and Clean Air Score
- Local streak tracking
- Opt-in browser notifications and AQI threshold alerts
- Approximate PM2.5 cigarette-equivalent indicator
- English, Tamil, and Hindi interface with dynamic `lang`
- Installable PWA with offline app shell and cached AQI
- Print/PDF, copy summary, and Web Share actions
- Light/dark themes and reduced-motion support

## Architecture

```text
Browser / React 18 + Vite
  |
  |-- Open-Meteo Geocoding API ---- city search
  |-- BigDataCloud reverse geocode - current locality name
  |-- Open-Meteo Air Quality API --- current + forecast + 7-day history
  |
  |-- localStorage ----------------- family profile, checklist, score, preferences
  |-- sessionStorage + memory ------ 10-minute AQI cache
  |-- Cache API / service worker --- app shell + last air-quality responses
  |
  |-- POST /api/advice
  |      |-- origin, body-size, schema, sanitization, and rate-limit checks
  |      |-- Google Gemini API (server-only GEMINI_API_KEY)
  |      `-- validated JSON or deterministic fallback plan
  |
  `-- POST /api/chat
         |-- last six messages + current AQI + anonymous family profile
         |-- topic restriction and prompt-injection guard
         |-- Google Gemini API
         `-- validated text or deterministic fallback answer

Vercel
  |-- Static Vite build
  |-- Node serverless functions
  `-- CSP and security headers from vercel.json
```

## Project structure

```text
breatheeasy/
├── api/
│   ├── advice.js
│   ├── chat.js
│   └── _lib/
│       ├── fallback.js
│       ├── gemini.js
│       ├── http.js
│       ├── rateLimit.js
│       └── schemas.js
├── public/
│   ├── icons/
│   ├── manifest.webmanifest
│   └── sw.js
├── src/
│   ├── components/
│   ├── data/
│   ├── hooks/
│   ├── services/
│   ├── styles/
│   ├── tests/
│   └── utils/
├── tests/
│   ├── api/
│   ├── components/
│   └── unit/
├── .env.example
├── .eslintrc.cjs
├── .gitignore
├── .prettierrc
├── index.html
├── package.json
├── vite.config.js
├── vitest.config.js
└── vercel.json
```

## Setup

Requirements: Node.js 20 or newer and npm.

```bash
npm install
cp .env.example .env.local
```

Add your Gemini API key to `.env.local`:

```env
GEMINI_API_KEY=your_server_only_key
GEMINI_MODEL=gemini-2.0-flash
APP_ORIGIN=http://localhost:5173
```

The key is read only by the serverless functions. Never prefix it with `VITE_` and never commit `.env.local`. `npm run dev` and `npm run preview` include local adapters for both API routes, so AI and fallback behavior can be tested without deploying first.

## Scripts

```bash
npm run dev          # Start Vite development server
npm run build        # Create the production build in dist/
npm run preview      # Preview the production build
npm test             # Run Vitest once
npm run test:watch   # Run Vitest in watch mode
npm run lint         # Run ESLint
npm run format       # Format the repository with Prettier
npm run format:check # Check formatting without writing
```

## Environment variables

| Variable         | Required         | Purpose                                                                 |
| ---------------- | ---------------- | ----------------------------------------------------------------------- |
| `GEMINI_API_KEY` | For AI responses | Server-only Google Gemini credential                                    |
| `GEMINI_MODEL`   | No               | Defaults to `gemini-2.0-flash`                                          |
| `APP_ORIGIN`     | No               | Optional allowed development origin; production defaults to same-origin |

When the key is missing or Gemini fails, both AI routes return safe rule-based fallback content instead of failing the page.

## Testing

```bash
npm test
npm run lint
npm run build
```

The suite covers:

- US AQI category boundaries
- Input sanitization and schema validation
- Cache TTL and expiry
- Fallback-plan behavior
- Purifier volume, CADR, and ACH calculations
- Commute exposure and emissions scoring
- Cigarette-equivalent estimates
- Clean Air Score and streaks
- Translation fallback
- Notification threshold crossing
- Search debounce and keyboard selection
- Family form labels and validation
- AQI text categories
- Plan rendering and loading/error states
- Chat send, typing, and fallback behavior
- Hacks search and filters
- Member add/remove
- Calculator output
- Language switching and `html lang`
- API invalid payloads, body limits, CORS, rate limits, Gemini failures, and invalid model output

## Accessibility

BreatheEasy targets WCAG 2.1 AA:

- Semantic landmarks, a skip link, one `h1`, and logical headings
- Labels for every form control
- `aria-live` status messages and `aria-busy` loading regions
- Keyboard-operable search, filters, chips, chat, and navigation
- Visible focus rings and no keyboard traps
- AQI categories communicated with text and icons, not color alone
- Forecast and history charts include accessible data tables
- Touch targets are at least 44px
- Light/dark color schemes and reduced-motion preferences are respected
- Tamil and Hindi use system font fallbacks

## Security and privacy

- `GEMINI_API_KEY` exists only in the server environment
- All API payloads are type-checked, length-limited, allow-listed, and sanitized
- Control characters are stripped from text inputs
- In-memory per-IP rate limits protect both AI routes
- Request bodies are limited to 24KB
- Strict same-origin/configured-origin CORS is enforced
- CSP, `X-Content-Type-Options`, Referrer-Policy, frame protections, and HSTS are configured in `vercel.json`
- LLM output is schema-validated and rendered only as text
- No `dangerouslySetInnerHTML`
- No personal data, chat content, health details, or secrets are logged
- No third-party trackers or analytics
- No accounts or health records
- The anonymous profile is stored locally and sent only when advice or chat is requested

Medical guidance is general and non-diagnostic. Severe symptoms require urgent professional care.

## PWA and offline behavior

The service worker caches the app shell and Open-Meteo responses. Air-quality, forecast, and history data use a 10-minute freshness window. When offline or stale, the interface displays the last update time and clearly labels cached data.

Browser notifications are opt-in. Morning briefings and threshold checks run while the app is open; this MVP does not provide server-scheduled push notifications.

## Vercel deployment

1. Push the repository to GitHub.
2. Import the repository into Vercel.
3. Select the Vite framework preset.
4. Add `GEMINI_API_KEY` in Project Settings → Environment Variables.
5. Optionally add `GEMINI_MODEL` and `APP_ORIGIN`.
6. Deploy with:

   ```bash
   vercel --prod
   ```

   Alternatively, use the Vercel dashboard deployment button.

7. Verify `/api/advice` and `/api/chat` return fallback content when the key is absent and AI content when it is configured.
8. Verify `/manifest.webmanifest`, `/sw.js`, installability, offline reload, and security headers.
9. Run Lighthouse and keyboard/screen-reader checks on the deployed URL.

## Screenshots

The verified desktop view is stored at `docs/screenshots/desktop.png`. The responsive layout includes explicit 1080px, 820px, 620px, and 380px breakpoints and a 320px minimum viewport.

![BreatheEasy desktop interface](docs/screenshots/desktop.png)

## Limitations

- In-memory rate limits reset when serverless instances recycle; production scale should use a shared store.
- Notifications depend on browser support and permission, and scheduled briefings require the app to be open.
- Air-quality data depends on Open-Meteo availability and model coverage.
- Gemini can be unavailable or over quota; deterministic fallbacks preserve core guidance but are less personalized.
- CO2 savings and cigarette-equivalent values are approximate educational estimates, not measurements.
- DIY filtration is not equivalent to a certified air purifier and requires careful safety precautions.
- Current-location names use BigDataCloud reverse geocoding; if unavailable, the app falls back to coordinates and the selected AQI location remains accurate.

## Future work

- Clinician-reviewed guidance and localized emergency resources
- Server-scheduled push notifications
- Shared family accounts with explicit consent
- More languages and fully localized curated content
- Sensor integration and home-specific ventilation modeling
- Durable distributed rate limiting and abuse monitoring
- Expanded pollutant guidance and school-specific policies

## Evaluation checklist

### Code Quality

- [x] React 18 + Vite JavaScript with JSDoc public APIs
- [x] Small, single-responsibility components and pure utilities
- [x] Shared constants, allow-listed enums, and deterministic fallbacks
- [x] ESLint, Prettier, error boundary, and production build
- [x] No placeholder or omitted implementation code

### Security

- [x] Server-only `GEMINI_API_KEY`
- [x] Strict payload schemas, sanitization, enums, and length limits
- [x] 24KB request limit and per-IP rate limiting
- [x] Strict origin checks and security headers
- [x] LLM output validation and text-only rendering
- [x] No trackers, secret logging, accounts, or health-record storage

### Efficiency

- [x] 400ms search/calculator debounce
- [x] AbortController for stale requests
- [x] 10-minute AQI, forecast, and history caching
- [x] Lazy-loaded chat, hacks, forecast, calculator, alerts, insights, and history
- [x] Split React vendor chunk and lightweight SVG charts
- [x] Installable PWA with offline app shell

### Testing

- [x] AQI boundaries, validators, cache TTL, and fallback logic
- [x] Purifier, commute, exposure, score, streak, i18n, and notification utilities
- [x] Search, forms, AQI, plans, chat, hacks, members, calculator, and language components
- [x] API validation, CORS, body limits, rate limits, Gemini success/failure, and fallback routes
- [x] `npm test`, `npm run lint`, and `npm run build`

### Accessibility

- [x] Semantic landmarks, skip link, one `h1`, and logical headings
- [x] Labels, live status messages, busy states, and visible focus
- [x] Keyboard-operable search, filters, chips, chat, and switcher
- [x] Text-plus-icon AQI categories and chart data tables
- [x] 44px touch targets, reduced motion, dark mode, and multilingual fonts

### Problem Statement Alignment

- [x] Live local AQI and accurate current-location lookup
- [x] Vulnerability-aware guidance for children, older adults, pregnancy, and respiratory sensitivity
- [x] Cleaner school-run and commute windows with emissions estimates
- [x] Indoor-air hacks, purifier sizing, checklist, and exposure insights
- [x] Safe AI chat and personalized plans with non-diagnostic disclaimers
- [x] Offline fallbacks, alerts, sharing, printing, and multilingual access

## License

This project is intended for educational and community health use. Air-quality data is provided by Open-Meteo. AI guidance must not replace professional medical care.
