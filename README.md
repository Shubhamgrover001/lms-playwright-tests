# LMS Portal: Playwright test suite

[![Playwright tests](https://github.com/Shubhamgrover001/lms-playwright-tests/actions/workflows/tests.yml/badge.svg)](https://github.com/Shubhamgrover001/lms-playwright-tests/actions/workflows/tests.yml)

55 UI and API tests for my [Library Management System](https://github.com/Shubhamgrover001/Library-Management-System), a web app where staff issue books and collect fines, and readers place holds and buy plans.

Built with [Playwright Test](https://playwright.dev) and JavaScript.

## Run it

Needs Node.js 20 or newer and Git.

```bash
npm install
npx playwright install chromium
npm test
```

The first run downloads the app into `app/`. Nothing else needs to be running.

| Command | What it does |
|---|---|
| `npm test` | Runs every test |
| `npm run test:smoke` | Runs only the main flows, tagged `@smoke` |
| `npm run test:ui` | Opens Playwright's UI mode |
| `npm run report` | Opens the HTML report from the last run |

## What is tested

| Area | Examples |
|---|---|
| Login and roles | Admin and librarian menus, wrong password, 30-second lock after five failures |
| Issue and return | Stock count, no copies left, fines on day 14, 15 and 17, waived fines |
| Books | Add, delete and search, five invalid inputs, HTML in a title, CSV export |
| Readers | Registration with a code, hold queue, buying a plan |
| Sync API | Save and read, out-of-date saves (409), invalid data (400), private files |

## How it is built

```
fixtures/   starts the app for each test and logs in
pages/      page objects: LoginPage, StaffPortal, ReaderPortal
tests/      the tests, one file per area
scripts/    downloads the app at a fixed commit
```

- **Each test gets its own server and empty data file.** Tests run in parallel and in any order without affecting each other.
- **No fixed waits.** Tests wait for what the user would see. Late returns and the login lock use Playwright's fake clock.
- **The app version is pinned** in `scripts/get-app.js`, so a change in the app cannot break the tests by surprise.
- **Failures leave evidence.** A trace and a screenshot are saved, and CI uploads the HTML report.

## Do the tests catch bugs?

I changed the app on purpose, one bug at a time, and ran the matching test file:

| Bug added to the app | Tests that failed |
|---|---|
| Fine is ₹5 a day, not ₹10 | Late return, waived fine, day-15 fine |
| Loan period is 15 days, not 14 | Day-15 and day-17 fines |
| Hold queue is ignored | Held copy is kept for the first reader |
| Book titles are not escaped | HTML in a title is shown as text |
| Librarian menu shows members | Librarian cannot see members |
| Server accepts out-of-date saves | Out-of-date save is refused |

## Bug found in the app

The intro video file is missing from the app, so the intro screen usually covers the login form for about 5 seconds before it closes. The other tests hide the intro to save time, and `intro.spec.js` checks that it still closes by itself.

## Not covered

Camera barcode scanning, PDF previews, offline mode and real AI replies. Tests run in Chromium only.
