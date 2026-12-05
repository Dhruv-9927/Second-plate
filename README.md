# Second Plate

Private student competition prototype: a hostel-mess companion that checks the student's menu, pantry, time and budget before suggesting a food top-up.

## Run locally

Requires Node.js 22+ and npm.

```sh
npm ci
npm run build
npm start
```

Open http://127.0.0.1:3000. Both start and dev bind to the local loopback interface. For development use `npm run dev`. Stop with Ctrl+C.

## Features

- Student navigation: Today, Mess Menu, Pantry, Orders and Settings; a contextual basket.
- Free local menu OCR with Tesseract.js and a custom TypeScript parser. English JPG/PNG/WebP and pasted text; rows/columns recognized into editable day/meal slots.
- Day-by-day OCR review, saved-menu editing, optional protein estimates.
- Mess Rescue for missed breakfast or unsuitable dinner, constrained by a chosen budget and simulated delivery window.
- Pantry-first recommendations using quantities, opened-pack dates, entered use-by dates and storage confirmation; no-purchase recommendations when appropriate.
- Meal check-ins, optional portions, skipped-meal reasons and feedback.
- Monthly spending cap, weekly planning allowance, weekly suggestions and a combined shopping list.
- Diet/allergen checks, equipment preferences, swaps and checkout revalidation.
- Simulated payment pending/failure/success and delivery tracking.
- Browser-local persistence and reset. No student data is included in this repository.

## What is real versus simulated

Local OCR, rule-based planning, editable menus, pantry tracking, preferences and budget validation are implemented. OCR has been verified against a generated image, not real MUJ photographs. All extracted meals require review. Hindi OCR, handwriting and direct PDF input are not supported; upload a screenshot for PDF menus.

Shopping prices, products, nutrition values, availability, delivery fees and ordering are illustrative. No real payments or orders are placed. Nutrition is not inferred from OCR: imported menus require separate estimates before automatic nutrition-based planning. The score measures illustrative protein coverage, not overall dietary adequacy. A 60 g default is not a personal recommendation.

The weekly allowance constrains a proposed plan, not a recurring subscription or reservation. Weekly planning does not consume pantry stock; pantry-first use is in Mess Rescue. Current demo catalog items are ready to eat; equipment requirements are supported in the filtering engine. Meal feedback stays on the device and is not sent to mess staff.

Rewards, Dineout incentives, parent funding, institutional analytics and floor pooling are deferred and are not part of the current student interface. There are no live menu-change alerts or institutional integrations.

## Free local OCR

`npm ci` runs scripts/prepare-ocr.mjs, copying the installed open-source OCR worker, WASM files and English model to public/ocr. These generated files are gitignored and recreated during installation/build. Images are processed in the browser and are not uploaded to a cloud service. The app still needs its local server; it is not an offline PWA.

The OCR engine is Tesseract.js, not a newly trained model. Custom layout parsing lives in lib/menu-parser.ts. The generated sample image in public/sample-menu-ocr.png is synthetic test data. Upstream: https://github.com/naptha/tesseract.js . Retain dependency license notices when redistributing packaged assets.

## Optional Swiggy MCP discovery

Copy .env.example to .env.local and configure a valid Swiggy OAuth access token locally. Keep credentials out of Git. The server endpoint /api/swiggy uses the official TypeScript MCP SDK for Instamart tool discovery only. The UI exposes the connection check under developer tools in Settings.

OAuth login, live catalog mapping, real checkout, payment polling and tracking are not implemented. Setting a token does not enable real ordering. Live integration has not been tested without credentials.

References:
- https://mcp.swiggy.com/builders/docs/reference/protocol/
- https://mcp.swiggy.com/builders/docs/reference/instamart/
- https://mcp.swiggy.com/builders/docs/reference/dineout/

## Validation

```sh
npm test
npm run build
npx tsx scripts/check-ocr.ts
```

18 tests cover dietary restrictions, budget bounds, pantry use, expiry, parser layouts, portions and equipment requirements. The separate OCR smoke test checks all 21 meal slots in the generated image. Browser checks cover core ordering, pantry use, OCR, simplified navigation, weekly planning and settings.

## Privacy and competition use

Keep the repository, app and walkthrough private unless Swiggy approves public showcasing. Do not put real student profiles, tokens, campus research responses or private menu photographs in the repository. Local browser storage is not encrypted; this prototype is not production-ready.
