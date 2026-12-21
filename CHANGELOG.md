# Changelog

Format based on [Keep a Changelog](https://keepachangelog.com). Releases are published automatically with every merged change; see the [Releases page](https://github.com/musman550/girlfriend-automate/releases) for downloads.

## [1.6.0] - Unreleased
### Added
- Custom or local LLM provider for the web and desktop apps (any OpenAI-compatible endpoint: OpenRouter, Together, Ollama, LM Studio) with automatic model pick.
- `brand.json` as the single source for brand links, a daily brand sync that falls back to pull requests on protected repositories, and website footers generated from it.
- Live release info on the website (`docs/version.json`), refreshed by a workflow after every release, plus automatic sitemap dates.
- Project files: CODE_OF_CONDUCT, CHANGELOG, CITATION.cff, CODEOWNERS, pull request template, AGENTS.md, llms-full.txt, security.txt, humans.txt.
### Changed
- Releases are now numbered 1.6.x. Dependabot and fork pull requests build a debug APK (they get no signing secrets).
- Kotlin 2.4 for the Android app (OkHttp 5 and the newest androidx need compileSdk 37 and stay pending).
- Repository security: secret scanning, push protection, Dependabot alerts and private vulnerability reporting enabled.

## [1.5.x]
### Added
- Import a WhatsApp chat export to learn your real writing style; per-person profiles; Regenerate, Share, Ctrl+Enter.
- Three SEO/AEO guide pages, real screenshots on the landing page.
- Real-browser QA (Chromium, Firefox, WebKit) with accessibility checks, desktop smoke test, Android lint report (zero findings).
- Encrypted API keys on Android, HTTPS-only network config, in-app update with checksum check, auto-update for Windows and Linux desktop apps, build attestations and SHA-256 checksums.
### Fixed
- Bottom tab bar position, hidden buttons showing, 320 px overflow, accessibility labels.

## [1.4.0]
- Reply Studio web app (PWA), Windows, macOS and Linux apps, new landing page, release pipeline.

## [1.0.0 - 1.3.0]
- Android SMS auto-reply app with Groq and Gemini, contact picker, approve mode, urgent and stop words, history, open-source release under MIT.
