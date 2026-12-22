import { readFileSync } from 'node:fs'
import { test, expect, type Page } from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'
import { RELEASES_URL, type GitHubMetadata } from '../../shared/github'
import { siteLocales } from '../../shared/locales'
import { SITE_URL, SOCIAL_POSTER_PATH } from '../../shared/site'

type Locale = typeof siteLocales[number]['code']
const messages = Object.fromEntries(siteLocales.map(({ code }) => [
  code,
  JSON.parse(readFileSync(new URL(`../../i18n/locales/${code}.json`, import.meta.url), 'utf8')),
])) as Record<Locale, Record<string, string>>
const downloads = {
  'mac-arm': `${RELEASES_URL}/download/v0.2.0/Screen.Estate_0.2.0_aarch64.dmg`,
  'mac-intel': `${RELEASES_URL}/download/v0.2.0/Screen.Estate_0.2.0_x64.dmg`,
  windows: `${RELEASES_URL}/download/v0.2.0/Screen.Estate_0.2.0_x64-setup.exe`,
  'linux-appimage': `${RELEASES_URL}/download/v0.2.0/Screen.Estate_0.2.0_amd64.AppImage`,
  'linux-deb': `${RELEASES_URL}/download/v0.2.0/Screen.Estate_0.2.0_amd64.deb`,
}
const published: GitHubMetadata = {
  stars: 1234,
  releaseStatus: 'available',
  release: { version: 'v0.2.0', url: `${RELEASES_URL}/tag/v0.2.0`, downloads },
}

async function expectLocale(page: Page, code: Locale) {
  const text = messages[code]
  await expect(page).toHaveURL(url => url.pathname === (code === 'en' ? '/' : `/${code}`))
  await expect(page.locator('html')).toHaveAttribute('lang', code)
  await expect(page.locator('h1')).toHaveText(`${text.heroFirst}${text.heroSecond}`)
  await expect(page.locator('.hero-description')).toHaveText(text.heroDescription!)
  const localizedVideos: Partial<Record<Locale, string>> = {
    de: '/Promo-De.mp4', fr: '/Promo-Fr.mp4', nl: '/Promo-Nl.mp4',
  }
  await expect(page.locator('.hero-video')).toHaveAttribute('src', localizedVideos[code] ?? '/Promo-Eng.mp4')
  await expect(page).toHaveTitle(text.metaTitle!)
  await expect(page.locator('meta[name="description"]')).toHaveAttribute('content', text.metaDescription!)
  await expect(page.locator('meta[property="og:title"]')).toHaveAttribute('content', text.metaTitle!)
  await expect(page.locator('meta[property="og:description"]')).toHaveAttribute('content', text.metaDescription!)
  await expect(page.getByRole('combobox', { name: text.language, exact: true })).toHaveValue(code)
  await expect(page.locator('link[rel="canonical"]')).toHaveCount(1)
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', `${SITE_URL}${code === 'en' ? '/' : `/${code}`}`)
  for (const [property, value] of Object.entries({
    'og:url': `${SITE_URL}${code === 'en' ? '/' : `/${code}`}`,
    'og:type': 'website',
    'og:site_name': 'Screen Estate',
    'og:locale': siteLocales.find(entry => entry.code === code)!.ogLocale,
    'og:image': `${SITE_URL}${SOCIAL_POSTER_PATH}`,
    'og:image:secure_url': `${SITE_URL}${SOCIAL_POSTER_PATH}`,
    'og:image:type': 'image/png',
    'og:image:width': '1200',
    'og:image:height': '630',
    'og:image:alt': text.socialImageAlt!,
  })) {
    const tag = page.locator(`meta[property="${property}"]`)
    await expect(tag).toHaveCount(1)
    await expect(tag).toHaveAttribute('content', value)
  }
  for (const [name, value] of Object.entries({
    'twitter:card': 'summary_large_image',
    'twitter:title': text.metaTitle!,
    'twitter:description': text.metaDescription!,
    'twitter:image': `${SITE_URL}${SOCIAL_POSTER_PATH}`,
    'twitter:image:alt': text.socialImageAlt!,
  })) {
    const tag = page.locator(`meta[name="${name}"]`)
    await expect(tag).toHaveCount(1)
    await expect(tag).toHaveAttribute('content', value)
  }
  expect(await page.locator('link[rel="alternate"][hreflang]').evaluateAll(links => links.map(link => ({
    language: link.getAttribute('hreflang'), url: link.getAttribute('href'),
  })))).toEqual([
    ...siteLocales.map(entry => ({ language: entry.code, url: `${SITE_URL}${entry.code === 'en' ? '/' : `/${entry.code}`}` })),
    { language: 'x-default', url: `${SITE_URL}/` },
  ])
  expect(await page.locator('meta[property="og:locale:alternate"]').evaluateAll(tags => tags.map(tag => tag.getAttribute('content'))))
    .toEqual(siteLocales.filter(entry => entry.code !== code).map(entry => entry.ogLocale))
}

test.beforeEach(async ({ page }) => {
  await page.route('**/api/github', route => route.fulfill({ json: published }))
})

for (const { code } of siteLocales) {
  test(`${code}: direct URL renders translated UI, SEO, and unchanged download targets`, async ({ page }, testInfo) => {
    const diagnostics: string[] = []
    page.on('pageerror', error => diagnostics.push(error.message))
    page.on('console', message => {
      if (['warning', 'error'].includes(message.type())
        && /intlify|i18n|not found.*(?:key|locale)|missing.*(?:key|translation)|hydration/i.test(message.text())) {
        diagnostics.push(message.text())
      }
    })

    await page.goto(code === 'en' ? '/' : `/${code}`)
    await expectLocale(page, code)
    const text = messages[code]
    await expect(page.getByRole('status')).toContainText(text.releaseLatest!.replace('{version}', 'v0.2.0'))
    await expect(page.getByRole('status').getByRole('link', { name: text.releaseNotes, exact: true }))
      .toHaveAttribute('href', published.release!.url)
    await expect(page.locator('.download-note')).toContainText(text.notePublished!)
    await expect(page.getByRole('link', { name: text.skipContent, exact: true })).toHaveAttribute('href', '#main')
    expect(await page.locator('label.language-picker select option').evaluateAll(options =>
      options.map(option => (option as HTMLOptionElement).value))).toEqual(siteLocales.map(locale => locale.code))

    const links = page.locator('#downloads .download-options a')
    await expect(links).toHaveCount(5)
    expect(await links.evaluateAll(elements => elements.map(element => element.getAttribute('href')).sort()))
      .toEqual(Object.values(downloads).sort())
    for (const [id, platform, variant, format] of [
      ['mac-arm', 'macOS', 'Apple Silicon', '.dmg'],
      ['mac-intel', 'macOS', 'Intel', '.dmg'],
      ['windows', 'Windows', 'Windows x64', '.exe'],
      ['linux-appimage', 'Linux', 'AppImage', 'x64'],
      ['linux-deb', 'Linux', 'Debian / Ubuntu', '.deb, x64'],
    ] as const) {
      await expect(page.locator(`#downloads .download-options a[href="${downloads[id]}"]`))
        .toHaveAccessibleName(text.downloadLabel!.replace('{platform}', platform).replace('{variant}', variant).replace('{format}', format))
    }

    // Include accessible names and metadata, not just visible copy; exclude Nuxt's scripts.
    const rendered = await page.evaluate(() => [
      document.body.innerText,
      document.title,
      ...Array.from(document.querySelectorAll('[aria-label], [title], [alt], meta[content]'), element =>
        ['aria-label', 'title', 'alt', 'content'].map(attribute => element.getAttribute(attribute) ?? '').join('\n')),
    ].join('\n'))
    expect(rendered).not.toMatch(/\{\{[^}]+\}\}|\{\s*\w+\s*\}/)
    const untranslatedKeys = Object.keys(text).filter(key => rendered.split('\n').some(line => line.trim() === key))
    expect(untranslatedKeys).toEqual([])

    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true)
    if (code === 'fr' || code === 'el') {
      expect((await new AxeBuilder({ page }).analyze()).violations.map(violation => ({
        id: violation.id, elements: violation.nodes.map(node => node.target),
      }))).toEqual([])
      await page.screenshot({ path: testInfo.outputPath(`${code}.png`), fullPage: true })
    }
    await page.setViewportSize({ width: 320, height: page.viewportSize()!.height })
    await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true)
    expect(diagnostics).toEqual([])
  })
}

test.describe('regional French browser preference', () => {
  test.use({ locale: 'fr-BE' })

  test('detects French on the root URL without a cookie', async ({ page, context }) => {
    expect((await context.cookies()).find(cookie => cookie.name === 'screen_estate_language')).toBeUndefined()
    await page.goto('/')
    await expectLocale(page, 'fr')
  })

  test('remembers explicit choices on reload and root, including switching back to English', async ({ page, context }) => {
    await page.goto('/')
    await expectLocale(page, 'fr')
    const picker = page.locator('label.language-picker select')
    for (const code of ['de', 'en'] as const) {
      await picker.selectOption(code)
      await expectLocale(page, code)
      await expect.poll(async () => (await context.cookies()).find(cookie => cookie.name === 'screen_estate_language')?.value)
        .toBe(code)
      await page.reload()
      await expectLocale(page, code)
      await page.goto('/')
      await expectLocale(page, code)
    }
  })

  test('a shared Greek URL overrides both the French browser and a German cookie', async ({ page, context, baseURL }) => {
    await context.addCookies([{ name: 'screen_estate_language', value: 'de', url: baseURL! }])
    await page.goto('/el')
    await expectLocale(page, 'el')
    await page.reload()
    await expectLocale(page, 'el')
  })
})

test.describe('unsupported browser preference', () => {
  test.use({ locale: 'ja-JP' })

  test('falls back to English at the unprefixed root', async ({ page }) => {
    await page.goto('/')
    await expectLocale(page, 'en')
  })
})

test('switching language preserves a manually chosen desktop platform', async ({ page }) => {
  await page.goto('/')
  await page.locator('.hero-platforms').getByRole('button', { name: 'macOS', exact: true }).click()
  await page.locator('label.language-picker select').selectOption('fr')
  await expectLocale(page, 'fr')
  await expect(page.locator('.hero-platforms').getByRole('button', { name: 'macOS', exact: true })).toHaveAttribute('aria-pressed', 'true')
  await expect(page.locator('.hero-download-actions a')).toHaveCount(2)
  await expect(page.locator('.hero-download-actions')).toContainText('Apple Silicon')
  await page.locator('label.language-picker select').selectOption('en')
  await expectLocale(page, 'en')
  await expect(page.locator('.hero-platforms').getByRole('button', { name: 'macOS', exact: true })).toHaveAttribute('aria-pressed', 'true')
})

test('social and canonical URLs exclude tracking queries and page fragments', async ({ page }) => {
  await page.goto('/nl?utm_source=share#how-it-works')
  await expectLocale(page, 'nl')
})

test.describe('localized server-rendered HTML', () => {
  test.use({ javaScriptEnabled: false, extraHTTPHeaders: { 'Accept-Language': 'en-US,en;q=0.9' } })

  for (const code of ['fr', 'el'] as const) {
    test(`${code}: includes translated content and SEO before JavaScript runs`, async ({ page }) => {
      const response = await page.goto(`/${code}`)
      expect(response?.ok()).toBe(true)
      await expectLocale(page, code)
      await expect(page.getByRole('status')).toHaveText(messages[code].releaseChecking!)
    })
  }
})
