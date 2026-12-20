# Second Plate

Second Plate is a hostel-mess companion that checks the student's menu, pantry, time and budget before suggesting a food top-up.

## Run locally

Requires Node.js 22+ and npm.

```sh
npm ci
npm run build
npm start
```

Open http://127.0.0.1:3000. Both start and dev bind to the local loopback interface. For development use `npm run dev`. Stop with Ctrl+C.

## Recording a private walkthrough

Use a fresh browser profile with the local server above. The walkthrough works without Swiggy credentials.

1. Open Today → Scan my menu → Try generated test image → Read this menu. Show the review screen and identify the sample as synthetic. You can also use a clear MUJ daily screenshot and select the correct counter.
2. Return to Today → Missed breakfast. Leave the pantry empty, allow 30 minutes and set a budget of at least ₹45 with the default preferences.
3. Review the rescue, show the basket and swap options, then Review & confirm. Explain that checkout, payment and delivery are simulated. Approve the demo payment, simulate success and advance tracking.
4. Optionally add a serving in Pantry and repeat the rescue to show how existing food changes the suggestion.

Keep the recording private. Leave phone numbers, OTPs and real delivery addresses out of the video.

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

Local OCR, rule-based planning, editable menus, pantry tracking, preferences and budget validation are implemented. OCR has been verified against a generated weekly image and two MUJ daily screenshots. All extracted meals require review. Hindi OCR, handwriting and direct PDF input are not supported; upload a screenshot for PDF menus.

Basket prices, products, nutrition values, availability, delivery fees and ordering are illustrative. No real payments or orders are placed. Nutrition is not inferred from OCR: imported menus require separate estimates before automatic nutrition-based planning. The score measures illustrative protein coverage, not overall dietary adequacy. A 60 g default is not a personal recommendation.

The weekly allowance constrains a proposed plan, not a recurring subscription or reservation. Weekly planning does not consume pantry stock; pantry-first use is in Mess Rescue. Current demo catalog items are ready to eat; equipment requirements are supported in the filtering engine. Meal feedback stays on the device and is not sent to mess staff.

Rewards, Dineout incentives, parent funding, institutional analytics and floor pooling are deferred and are not part of the current student interface. There are no live menu-change alerts or institutional integrations.

## Free local OCR

`npm ci` runs scripts/prepare-ocr.mjs, copying the installed open-source OCR worker, WASM files and English model to public/ocr. These generated files are gitignored and recreated during installation/build. Images are processed in the browser and are not uploaded to a cloud service. The app still needs its local server; it is not an offline PWA.

The OCR engine is Tesseract.js, not a newly trained model. Custom layout parsing lives in lib/menu-parser.ts. The generated sample image in public/sample-menu-ocr.png is synthetic test data. Upstream: https://github.com/naptha/tesseract.js . Retain dependency license notices when redistributing packaged assets.

## Swiggy Instamart

For local use, click Connect Swiggy. With no environment settings, the server registers its local callback automatically on first sign-in. Each person signs in with their own mobile number. Restarting the server clears sessions. For a hosted deployment set APP_ORIGIN and SWIGGY_CLIENT_ID in .env.local. Register the exact origin plus /api/swiggy as the callback for a public PKCE client. Today → Check Instamart prices connects your account and uses get_addresses and search_products. Checkout is simulated. Sessions expire within one hour and are held in a single server process. Use shared session storage before scaling across instances.

OAuth and read-only Instamart address lookup and search are implemented. Live address retrieval and price results still need verification with a signed-in account. The demo basket uses a separate illustrative catalog. Real checkout, payment polling and delivery tracking are unavailable.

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

### MUJ daily menu tables
The scanner now detects printed table rules and reads dish-name, portion, calories and allergen cells separately using the local Tesseract English LSTM model. Regular and Jain counters are separated. Review the extracted date, meal, counter and editable fields before saving one meal. Other weekday slots are retained; imported source dates and raw dish fields are stored locally. This is a weekday planner, not a date-indexed meal calendar. Calories are not converted to protein, and printed allergen claims are not safety guarantees.

Tested on the supplied 528×587 MUJ lunch screenshot: 17 dish names (12 regular, 5 Jain), lunch and 2026-12-06 extracted. Tiny portions, time and allergen text still have OCR errors or blanks. Straight six-column tables are supported; cropped, tilted, changed-layout or unreadable images require manual correction. This is not a benchmark across MUJ menus. The real screenshot is not included in the repository.

For a local regression on that specific screenshot: `npx tsx scripts/check-daily-ocr.ts <image-path>` (uses the sharp package bundled with Next.js). Browser OCR uses Canvas instead of sharp. Unit tests: `npm test`.

Two-column MUJ category/dish menus are also supported. Verified the supplied 9 December 2026 lunch image: all 13 names, date and serving time; footer guidelines excluded. Run the screenshot regression with: npx tsx scripts/check-daily-ocr.ts <image-path> simple. Fields absent from the image remain blank.

### Forwarded menu images
Use the downloaded WhatsApp photo or crop the screenshot to the table with its header. The scanner retries faded rules and small text. Review names, dates, counter and allergens before saving. The detailed menu may require manual date entry when OCR produces an implausible year. JPEG tests use recompressed samples, not a guarantee for all phones.

After installing dependencies, npm run dev, npm run build and npm start each prepare the OCR files automatically, even when npm install hooks were skipped. No separate model download or API key is needed.
