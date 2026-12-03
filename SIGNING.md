# Why you may see an install warning, and how to remove it

Operating systems only stay silent for apps signed with a certificate they trust. Those certificates cost money or need an approved application, so they cannot be created by code alone. This project is already wired up: **add the secrets below and the next release is signed automatically.**

| Platform | Today | To remove the warning |
|---|---|---|
| Web app / iPhone / iPad (PWA) | No warning at all | Nothing to do |
| Android APK | Signed release APK. Android asks once to allow installs from your browser, and Play Protect may say "unrecognised developer" | Distribute through F-Droid (metadata is in `fastlane/`) or install and auto-update with [Obtainium](https://obtainium.imranr.dev). Google Play does not accept this kind of SMS app |
| Windows | Unsigned, SmartScreen shows "unrecognised app" once | Free for open source: apply to [SignPath Foundation](https://signpath.org/foundation). Or buy a code-signing certificate and add `WIN_CSC_LINK` (base64 .pfx) and `WIN_CSC_KEY_PASSWORD` as repository secrets |
| macOS | Unsigned, right-click, Open on first launch | Join the Apple Developer Program, then add `MAC_CSC_LINK` (base64 Developer ID .p12), `MAC_CSC_KEY_PASSWORD`, `APPLE_ID`, `APPLE_APP_SPECIFIC_PASSWORD`, `APPLE_TEAM_ID`. The workflow signs and notarizes by itself |
| Linux | No warning | Nothing to do |

Every file in a release is built publicly by GitHub Actions. You can verify a download with `SHA256SUMS.txt` or `gh attestation verify <file> --repo musman550/girlfriend-automate`.
