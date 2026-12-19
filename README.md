# Screen Estate Landing

A small Nuxt 4 landing page for [Screen Estate](https://github.com/S7NC/ScreenEstate), built for Cloudflare Workers. No database or component library.

## Development

Use Node **22.22.3** (pinned in `.nvmrc`), or another version supported by `package.json`.

```sh
npm ci
npm run dev
```

The development server is available at `http://localhost:3000`.

## Languages

All 24 official EU languages are supported: Bulgarian, Croatian, Czech, Danish, Dutch, English, Estonian, Finnish, French, German, Greek, Hungarian, Irish, Italian, Latvian, Lithuanian, Maltese, Polish, Portuguese, Romanian, Slovak, Slovenian, Spanish, and Swedish.

The header language picker uses native language names. The root URL detects the browser's preferred supported language (including regional variants such as `fr-BE`) and remembers explicit selections in the `screen_estate_language` preference cookie. English is the fallback. Direct localized URLs, such as `/fr`, `/de`, and `/nl`, keep their requested language regardless of browser preference. English lives at `/`.

Nuxt I18n lazily loads the selected locale and its English fallback. All locale pages and their message payloads are prerendered for Cloudflare. Translations cover presentation copy, download/release states, accessible labels, number formatting, HTML language, and SEO/social metadata. OS names, installer formats, brand names, and upstream GitHub documentation remain in their original form.

Messages live in `i18n/locales/*.json`; supported language codes and native names are in `shared/locales.ts`. Keep the same keys and interpolation placeholders in every locale. `npm test` checks coverage. Translations are initial localized copy; native-speaker review is recommended before a broad EU launch.

## Automatic Downloads

`/api/github` fetches the repository's star count and its latest published stable GitHub Release. It matches the existing Tauri workflow's installers:

| Platform | Architecture | Installer |
| --- | --- | --- |
| macOS | Apple Silicon (`aarch64` / `arm64`) | `.dmg` |
| macOS | Intel (`x64` / `x86_64` / `amd64`) | `.dmg` |
| Windows | x64 | `*-setup.exe` |
| Linux | x64 | `.AppImage`, `.deb` |

Links point straight to release assets. Archives, checksum files, unsupported architectures, and ambiguous builds are not offered as installers. If a platform is missing, only its buttons remain unavailable.

The hero detects the browser's desktop OS locally and presents its direct downloads first. Visitors can switch between macOS, Windows, and Linux without leaving the hero. Mac downloads explicitly offer Apple Silicon and Intel, since browser OS detection cannot reliably identify the processor. Windows and Linux builds are labeled x64. Mobile devices (including desktop-mode iPads), ChromeOS, and unknown platforms show all desktop choices rather than assuming a compatible build. Detection runs entirely in the browser, without additional tracking or device-data requests.

**No manual build links or landing-page redeployment are needed.** The app's current release workflow creates a draft. Review and publish that draft on GitHub to make it eligible. Drafts, prereleases, and GitHub Actions artifacts are not displayed.

Metadata is cached for 15 minutes using Cloudflare's Cache API, independently in each edge location. Cache entries can be evicted early. The next request after expiry fetches fresh metadata; an already-open page updates on reload. Development uses an in-memory cache. No KV namespace is required.

The interface distinguishes an unreleased app, a missing platform build, and a GitHub/API failure. Repository/star failures do not hide otherwise available downloads.

GitHub's public API works without a token but has rate limits. For a public deployment, a dedicated read-only GitHub token is recommended if requests are being limited. Add it as the **server-only** Cloudflare secret `NUXT_GITHUB_TOKEN`; never add it to public runtime config or source control. Locally it can be set in an ignored `.env` file. Wrangler preview uses an ignored `.dev.vars` file, as described in Cloudflare's environment-variable documentation.

## Cloudflare

```sh
npm run build
npm run preview
```

All localized home pages are prerendered; the GitHub endpoint runs in the Worker. Nitro generates the production Wrangler configuration in `.output/server/wrangler.json` and the redirect configuration under `.wrangler/deploy/`. `wrangler.jsonc` contains the source deployment settings.

To deploy to your Cloudflare account:

```sh
npx wrangler login
npm run deploy
```

For Cloudflare Workers Builds connected to this repository, use `npm run build` as the build command and `npx wrangler deploy` as the deploy command. Set the build environment's Node version to match `.nvmrc`. A custom domain can be attached in Cloudflare after deployment.

## Verification

```sh
npm run typecheck
npm test
npx playwright install chromium
npm run test:e2e
```

Browser tests cover every locale on desktop/mobile, language detection and persistence, translated server-rendered metadata, OS detection, a real zero star count, releases and partial builds, API failure/loading states, keyboard navigation, and automated accessibility checks. To run them against the built Cloudflare Worker, including a live metadata/cache smoke test:

```sh
npm run build
PREVIEW=1 npm run test:e2e
```

The live smoke test requires network access. The remaining tests mock metadata and don't require a published release. Full-page screenshots are written to the ignored `test-results/` directory.

`tar` and `minimatch` overrides select patched transitive build dependencies; keep these under review when updating Nuxt.

## Branding And Copy

The logo in `public/logo.svg` is the original [`src-tauri/icons/source.svg`](https://github.com/S7NC/ScreenEstate/blob/main/src-tauri/icons/source.svg). Colors, typography, wordmark, and the architectural illustration follow the upstream desktop app. The short product explanation is based on its README. The page and platform definitions live in `app/pages/index.vue`; localized content is in `i18n/locales/*.json`; styling is in `app/assets/css/main.css`.

The download notice reflects the upstream project's currently unsigned development builds. Update it if the app's signing and distribution policy changes. No production-readiness or software-license claims are made by this landing page.
