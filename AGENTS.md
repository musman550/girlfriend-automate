# Guide for AI coding agents

Project: Girlfriend Automate, an open-source assistant that writes short AI replies, always labelled as AI. Android app (Kotlin) in `app/`, web app (plain HTML/CSS/JS, no build step) in `docs/app/`, desktop shell (Electron) in `desktop/`, website in `docs/`.

## Commands
- Unit tests: `node --test tests/core.test.js`
- UI smoke test: `npm i --no-save jsdom && JSDOM_DIR=$PWD node tests/ui.smoke.js`
- Real-browser QA (CI): `node tests/e2e.mjs` after `npm i --no-save playwright axe-core`
- HTML validation: `npx html-validate -c tests/htmlvalidate.json docs/index.html docs/app/index.html docs/guides/*.html`
- Android: `gradle :app:assembleRelease` (needs a keystore) or `:app:assembleDebug`

## Rules
- Never remove or weaken the AI label (`effectiveIntro` in `docs/app/core.js`, `SmsManagerHelper.effectiveIntro` in Kotlin).
- Never commit API keys, keystores or personal data. Users bring their own keys.
- Keep the Content-Security-Policy strict: no inline scripts or styles, no third-party scripts.
- `main` is protected: open a pull request. CI must pass (tests, QA, lint report with zero findings).
- Brand links live in `brand.json`; run `python3 tools/apply_brand.py` after editing it.
- Prefer small, tested changes. Update CHANGELOG.md.
