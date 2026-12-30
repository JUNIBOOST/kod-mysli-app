# Kód mysli application source

This repository contains the static Czech-language PWA source and its tests. It does not contain the ebook or private project documents.

The application stores progress and notes in this browser's `localStorage`. It has no account requirement, analytics, external database, or application API. Its service worker caches same-origin application files for offline use.

Run the checks with Node.js:

```sh
node --check app.js
node --check sw.js
node test-state.cjs
node test-runtime.cjs
node test-purchase.cjs
```

The runtime tests cover a cached-version upgrade, immediate worker activation, navigation of existing app windows to the new shell, first-install behavior, and offline asset reads. The service worker only removes this app's old Cache Storage entries; progress and notes remain in `localStorage`.

The purchase link is rendered directly below the hero and opens the configured Gumroad product in a new tab. The purchase regression test checks its Czech label, location, destination, and mobile-width styling.

GitHub Pages deployment is deliberately manual. Before publishing, configure Pages to use GitHub Actions and enable HTTPS enforcement. The workflow requires an explicit `publish: true` dispatch; do not dispatch it until the commercial release gates have been completed.

The app is free, with no activation. The optional Czech PDF costs 179 Kč once.

If storage cannot be read, the app pauses writes. Download the original data before confirming recovery from a valid JSON backup. If another tab changes storage, export any unsaved edits in the stale tab before reloading. Backups contain private notes. Import replaces the entire state. Web Locks serialize writes where supported. Other browsers compare the stored snapshot before writing, which cannot exclude simultaneous writes.
