# Kód mysli application source

This repository contains the static Czech-language PWA source and its tests. It does not contain the ebook or private project documents.

The application stores progress and notes in this browser's `localStorage`. It has no account requirement, analytics, external database, or application API. Its service worker caches same-origin application files for offline use.

The app sends a license key only after the user submits the activation form. It calls Gumroad's public license verification endpoint directly, without admin credentials; it does not increment Gumroad's use counter. Successful activation is remembered locally so later launches work offline without contacting Gumroad. Notes and progress remain in localStorage and are never included in the verification request. This is a lightweight access check, not tamper-proof DRM.

The endpoint follows [Gumroad's license-key documentation](https://gumroad.com/help/article/76-license-keys). The live documentation and browser CORS behavior still need verification before deployment.

Run the checks with Node.js:

```sh
node --check app.js
node --check license.js
node --check sw.js
node test-state.cjs
node test-license.cjs
node test-runtime.cjs
```

GitHub Pages deployment is deliberately manual. Configure Pages to use GitHub Actions and enforce HTTPS. The workflow requires an explicit `publish: true` dispatch and runs the checks first.

The Gumroad product must remain unpublished until the owner separately approves commercial release. Browser CORS and live Gumroad responses must be verified before deployment; mocked tests are not proof of live API behavior.

See [release status](RELEASE-STATUS.md) and the [draft Czech customer guide](CUSTOMER-GUIDE-CS.md); the guide is not ready to distribute until a live URL is verified.
