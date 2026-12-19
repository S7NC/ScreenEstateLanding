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

## Social Previews

The production origin is `https://screenestate.com`, defined in `shared/site.ts` and used as Nuxt I18n's base URL. Each localized page emits an absolute canonical and `og:url`, all 24 language alternates plus `x-default`, Open Graph locale tags, and localized Open Graph/X titles, descriptions, and image alt text. Canonical URLs omit tracking queries and fragments. All tags are in the initial prerendered HTML, without requiring JavaScript or a GitHub API response.

Two language-neutral, versioned assets are included:

| Asset | Purpose |
| --- | --- |
| `/social/screen-estate-v1.png` | Primary Open Graph image and X `summary_large_image` poster; 1200 x 630, about 316 KB. |
| `/social/screen-estate-v1.gif` | Directly shareable animation for compatible clients; 1200 x 630, 60 frames, six-second infinite loop, about 804 KB. |

The card uses the original logo, wordmark, domain, architectural property illustration, approval seal, and open-network constellation. It contains no language-specific marketing text, changing version numbers, or star counts. The PNG is the animation's complete first frame before GIF palette reduction. Quiet holds make the loop seamless.

**Animation cannot be forced in link previews.** X cards are static; WhatsApp/Signal and Nostr clients control their own rendering. The PNG is intentionally the default so unsupported GIF playback does not break the thumbnail. Share the GIF asset URL directly where animated image sharing is supported. Adding a GIF as `og:video` or inventing a social account handle would not improve compatibility.

To regenerate the checked-in assets offline:

```sh
npm run generate:social
```

The generator uses the bundled, licensed Manrope fonts, `@resvg/resvg-js`, and `gifenc`; no system fonts, ffmpeg, image service, or network access is required. Font sources and the OFL license are in `scripts/social/`. Asset generation is a development step, not part of Cloudflare's build or request handling. Tests independently decode the GIF to check motion and the loop seam.

When changing artwork, increment the asset filename version and update `shared/site.ts`, the generator outputs, and the documentation. Redeploy after changing metadata or assets. Platforms cache their own previews separately from Cloudflare; existing shared messages may keep the old card, and a Cloudflare cache purge does not invalidate those third-party caches. Verify the deployed HTML and image URLs before checking a newly shared link in the target app.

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
