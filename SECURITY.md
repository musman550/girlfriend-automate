# Security policy

Found a vulnerability? Please open a private security advisory (Security tab, "Report a vulnerability") instead of a public issue. Never post API keys in issues.

## How the project is hardened

- **No secrets in the repository.** Users bring their own Groq or Gemini key. The Android signing key lives only in GitHub Secrets.
- **Android:** API keys are encrypted with an AES-256-GCM key in the Android Keystore; HTTPS only (cleartext blocked, system certificate authorities only); backups disabled; receivers not exported; updates are checked against `SHA256SUMS.txt` and Android only accepts an update signed with the same key.
- **Web app:** strict Content-Security-Policy (no inline scripts or styles, network limited to the two AI providers), no third-party scripts, no tracking, keys never sent anywhere except the provider you choose.
- **Desktop:** sandboxed renderer, context isolation, no Node access in the page, network calls only to the two AI hosts through the main process, permissions denied, external navigation blocked.
- **Supply chain:** public builds on GitHub Actions, build provenance attestations, SHA-256 checksums, Dependabot for libraries and Actions, weekly health check.
- **Tests on every change:** unit tests, a real Electron smoke test, and Chromium, Firefox and WebKit browser tests with accessibility checks.

Treat API keys like passwords and rotate them if a device is lost. See also [SIGNING.md](SIGNING.md).
