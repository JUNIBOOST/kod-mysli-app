# Release status

Status: BLOCKED — code checks and local browser QA passed; live Gumroad/API and production checks remain.

## Scope

Implement a minimal Gumroad license activation flow for the static PWA while keeping notes and progress local. The Gumroad product remains unpublished. No administrative credentials, customer notes or progress are sent.

## Verification evidence

- JavaScript syntax, existing state tests, mocked license tests and simulated service-worker tests: PASS.
- Local Chromium browser: mocked valid activation unlocks the app; mocked invalid activation does not. After successful activation, app and saved notes/status survive page reload and remain available after stopping the local server with the service worker cache in use.
- Local browser backup import: PASS with synthetic data. Export and invalid/cancelled restore behavior: PASS in the existing simulated runtime tests.
- Network privacy: the activation request body contains only product ID, submitted key and `increment_uses_count=false`; local notes/progress are not included. Page startup after a saved activation makes no Gumroad request.
- Mobile viewport at 390 × 844: no horizontal overflow; single-column layout. Install-prompt UI was exercised with a mocked `beforeinstallprompt` event.
- Service worker and standalone manifest: verified in Chromium on localhost. Native OS/PWA installation: NOT TESTED.

- Gumroad API documentation and live browser CORS are NOT TESTED: the official documentation request failed with `net::ERR_NAME_NOT_RESOLVED`; `gumroad.com` also could not resolve through curl.
- No real valid purchase/license key was available. Valid and invalid responses are covered with mocks only; no real Gumroad verification is claimed. Product remains unpublished.
- GitHub Pages settings and HTTPS are NOT TESTED; the repository currently has no Pages site.
- Production URL: NOT VERIFIED.
- Customer ZIP: NOT READY; do not distribute before the URL, live CORS and deployment are verified.

See the pull request checks for automated code-level tests. The customer guide remains a draft pending deployment.
