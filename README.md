<div align="center">

<img src="docs/assets/logo.svg" width="96" alt="Girlfriend Automate logo">

# Girlfriend Automate

**Busy? Keep the chat warm and stay honest. An open-source AI reply assistant for Android, iPhone, Windows, macOS, Linux and the web, always labelled as AI.**

[![License: MIT](https://img.shields.io/badge/License-MIT-green.svg)](LICENSE)
[![Android 9+](https://img.shields.io/badge/Android-9%2B-3DDC84.svg)](#download)
[![Web app](https://img.shields.io/badge/Web%20app-live-4f46e5.svg)](https://musman550.github.io/girlfriend-automate/app/)
[![Latest release](https://img.shields.io/github/v/release/musman550/girlfriend-automate)](../../releases/latest)

[**Open the web app**](https://musman550.github.io/girlfriend-automate/app/) · [Website](https://musman550.github.io/girlfriend-automate/) · [Download](../../releases/latest) · [Report a bug](../../issues)

</div>

<!-- AUTO-SEO:START -->
> **Summary:** Girlfriend Automate generates AI-labeled replies in your chat style. It includes Android SMS auto-reply and Reply Studio for the web and desktop.

**Keywords:** ai-assistant · android · auto-reply · autoresponder · chatbot · gemini · gpt-oss · groq · kotlin · material-design · open-source · relationship · roman-urdu · sms · texting

### FAQ

**Which AI providers does Girlfriend Automate support?**  
It uses an AI model (Groq or Gemini).

**Does the Android app support WhatsApp or RCS?**  
Android only handles normal SMS. WhatsApp, Instagram and RCS "chat features" are not supported.

**How can I use Reply Studio?**  
Open Reply Studio, paste a free key from Groq or Google AI Studio in Settings, add your name and intro, paste a message in Studio and press Generate replies.

### Related projects
- [json-formatter](https://github.com/musman550/json-formatter): Format, minify and validate JSON in your browser, with exact large numbers, sorted keys and the line and column of the f
- [number-extractor](https://github.com/musman550/number-extractor): Find every number in your text and list them one per line, with options to remove repeats and sort from low to high.
- [password-generator](https://github.com/musman550/password-generator): Create strong random passwords in your browser, with adjustable length, character sets and an honest strength estimate.
- [Website](https://musfiraai.com)

<sub>Generated automatically from this repository's own content. [How this works](https://musman550.github.io/github-traffic-analytics-dashboard/optimizer/)</sub>
<!-- AUTO-SEO:END -->

## What is Girlfriend Automate?

Girlfriend Automate writes short, natural replies in **your** chat style using an AI model (Groq or Gemini) and labels every reply as AI. Use it for a partner, friends, family or clients.

- **Android app:** reads SMS from contacts you choose and can reply automatically.
- **Web app (Reply Studio):** paste a message, get drafts, copy or send. Works in every modern browser and installs on iPhone, iPad and desktop as an app.
- **Desktop apps:** Windows, macOS and Linux builds of the same Reply Studio.

> The rule: **the other person is never tricked.** Every reply starts with an intro you write (for example, "Main Asad ka AI assistant hun, Asad abhi busy hain."). If your intro has no "AI" in it, the app adds "(AI)".

## Download

| Device | Get it | What you get |
|---|---|---|
| Any browser | [Open the web app](https://musman550.github.io/girlfriend-automate/app/) | Drafts, copy, SMS and WhatsApp share links, installable |
| Android 9+ | [GirlfriendAutomate.apk](https://github.com/musman550/girlfriend-automate/releases/latest/download/GirlfriendAutomate.apk) | Everything, including background SMS auto-reply |
| iPhone / iPad | [Web app, Add to Home Screen](https://musman550.github.io/girlfriend-automate/app/#install) | Drafts (Apple does not allow background SMS apps) |
| Windows 10/11 | [GirlfriendAutomate-Windows.exe](https://github.com/musman550/girlfriend-automate/releases/latest/download/GirlfriendAutomate-Windows.exe) | Reply Studio |
| macOS | [GirlfriendAutomate-macOS.dmg](https://github.com/musman550/girlfriend-automate/releases/latest/download/GirlfriendAutomate-macOS.dmg) | Reply Studio (first launch: right-click, Open) |
| Linux | [GirlfriendAutomate-Linux.AppImage](https://github.com/musman550/girlfriend-automate/releases/latest/download/GirlfriendAutomate-Linux.AppImage) | Reply Studio |

Installers are built publicly by GitHub Actions with checksums. They are not yet signed by Apple or Microsoft, so your system may warn you once. See [SIGNING.md](SIGNING.md) for how that is switched off.

## Features

- Choose who gets replies (Android): type a name or number, or pick from contacts.
- Your style: reads recent chat and matches your tone in Roman Urdu, Hinglish, English or Urdu script.
- **Learn your real style:** import a WhatsApp chat export (.txt) in the web or desktop app; a few of your own short messages become style examples (processed on your device).
- Custom intro and persona, with `{NAME}` for your name.
- Approve mode, urgent words, stop words, reply delay, cooldown, hourly cap and active hours (Android).
- Three AI routes with automatic fallback: Groq, Gemini, and any OpenAI-compatible endpoint (OpenRouter, Together, or a private local model with Ollama or LM Studio), plus a live model picker and connection test.
- History, export, dark and light mode, English and Roman Urdu interface.
- Private by design: no accounts, no servers, no analytics. Keys stay on your device.

Guides: [free API key](https://musman550.github.io/girlfriend-automate/guides/groq-api-key.html), [Android auto-reply setup](https://musman550.github.io/girlfriend-automate/guides/android-sms-auto-reply.html), [teach the AI your style](https://musman550.github.io/girlfriend-automate/guides/whatsapp-chat-export-style.html).

## Using the web app

1. Open [Reply Studio](https://musman550.github.io/girlfriend-automate/app/).
2. In Settings paste a free key from [Groq](https://console.groq.com/keys) or [Google AI Studio](https://aistudio.google.com/apikey).
3. Add your name and intro. Paste a message in Studio and press **Generate replies**.

## Using the Android app

1. Download the APK, allow "Install unknown apps" once, open the app and allow SMS, Contacts and Notification permissions.
2. Paste your API key, add a contact, write your name and intro, tap **Save**, then switch **Auto-reply ON**.
3. In battery settings set the app to **Unrestricted** so it can reply in the background.

Android only handles normal SMS. WhatsApp, Instagram and RCS "chat features" are not supported, and carrier SMS charges apply.

## Build from source

```bash
git clone https://github.com/musman550/girlfriend-automate.git
cd girlfriend-automate
node --test tests/core.test.js          # unit tests
gradle :app:assembleDebug               # Android
cd desktop && npm install && npm start  # desktop (copy docs/app and docs/assets into desktop/ first)
```

The web app is plain HTML, CSS and JavaScript in `docs/` (no build step) and is served by GitHub Pages.

## Which AI models does it use?

Defaults are `openai/gpt-oss-20b` on Groq (an open-weight model, very fast) and `gemini-3.5-flash` on Gemini. Providers retire models often, so every client can list live models, pick a working one automatically and fall back to the other provider.

## Updates

- **Web app:** updates itself (and shows a Reload banner when a new version is ready).
- **Windows and Linux desktop apps:** download and install updates by themselves.
- **macOS desktop app and Android:** tell you when a new version exists. On Android tap **Update check** for a one-tap, checksum-verified update.

## Security

Encrypted API keys on Android, strict Content-Security-Policy on the web, sandboxed desktop shell, checksums and build attestations for every release. Details in [SECURITY.md](SECURITY.md). About install warnings (SmartScreen, Gatekeeper, Play Protect) and how to remove them: [SIGNING.md](SIGNING.md).

## Privacy and honesty

- Keys and settings stay on your device. There is no server of ours.
- Recent chat text goes only to the AI provider you choose, to write the reply. See [PRIVACY.md](PRIVACY.md).
- **Please do not use this project to impersonate or deceive anyone.** The AI label is built in on purpose and will not be made optional.

## Self-maintaining project

- **Tests on every change:** unit tests, a real Electron smoke test, Chromium, Firefox and WebKit browser tests with accessibility checks, and an Android lint report that must stay at zero findings.
- **Always current:** after every release a workflow refreshes `docs/version.json` (shown on the website), sitemap dates and the brand footers; a weekly job checks that default AI models still exist and opens a pull request if not.
- **Dependencies:** Dependabot opens grouped pull requests; safe ones are merged after CI passes.
- **Brand links:** edit `brand.json`; the daily sync updates every public repository README.

Nothing risky is merged without passing CI. See [AGENTS.md](AGENTS.md) and [CHANGELOG.md](CHANGELOG.md).

## FAQ

**Is it free?** Yes. MIT licensed. You pay only carrier SMS charges and any AI usage beyond free limits.

**Does it tell the other person it is an AI?** Yes, every time. The AI label cannot be removed.

**Does it work on iPhone?** Yes, as a web app on your Home Screen. iOS does not allow background SMS apps, so you copy or send drafts yourself.

**Can it auto-reply to SMS?** Yes, on Android 9 and newer with the native app.

**Does it work with WhatsApp?** The web app can open WhatsApp with a draft. Automatic WhatsApp replies are not supported.

**Where are my keys stored?** Only on your device (browser storage or app-private storage).

**An AI model stopped working. What now?** Open Settings, press **Live models** and pick one, or **Test connection**. The apps also try to switch models by themselves.

**How can I contribute?** See [CONTRIBUTING.md](CONTRIBUTING.md).

## Keywords

AI SMS auto reply Android, AI reply assistant, automatic text message reply app, AI texting assistant for iPhone and desktop, open source SMS bot, Groq Gemini app, Roman Urdu AI replies, relationship communication assistant, GPT-OSS.

## License

[MIT](LICENSE). Use it, fork it, improve it.

<!-- BRANDING:START -->

---

🌐 Website: [musfiraai.com](https://musfiraai.com/)

* ▶️ YouTube: [Automate With Musfira AI](https://www.youtube.com/@automatewithmusfiraai)
* 💼 LinkedIn: [Musfira AI](https://www.linkedin.com/in/musfira-ai-b3218b39b)
* 📸 Instagram: [@musma_n55](https://instagram.com/musma_n55)

<!-- BRANDING:END -->
