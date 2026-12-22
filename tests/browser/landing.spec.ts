import { test, expect, type Page } from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'
import { RELEASES_URL, REPOSITORY_URL, type GitHubMetadata } from '../../shared/github'

const unreleased: GitHubMetadata = { stars: 0, release: null, releaseStatus: 'unreleased' }
const published: GitHubMetadata = {
  stars: 1234,
  releaseStatus: 'available',
  release: {
    version: 'v0.2.0',
    url: `${RELEASES_URL}/tag/v0.2.0`,
    downloads: {
      'mac-arm': `${RELEASES_URL}/download/v0.2.0/Screen.Estate_0.2.0_aarch64.dmg`,
      'mac-intel': `${RELEASES_URL}/download/v0.2.0/Screen.Estate_0.2.0_x64.dmg`,
      windows: `${RELEASES_URL}/download/v0.2.0/Screen.Estate_0.2.0_x64-setup.exe`,
      'linux-appimage': `${RELEASES_URL}/download/v0.2.0/Screen.Estate_0.2.0_amd64.AppImage`,
      'linux-deb': `${RELEASES_URL}/download/v0.2.0/Screen.Estate_0.2.0_amd64.deb`,
    },
  },
}

async function emulateOS(page: Page, device: { platform: string, agent: string, touch?: number, hints?: { platform: string, mobile?: boolean } }) {
  await page.addInitScript((device) => {
    Object.defineProperties(navigator, {
      platform: { get: () => device.platform },
      userAgent: { get: () => device.agent },
      maxTouchPoints: { get: () => device.touch ?? 0 },
      userAgentData: { get: () => device.hints },
    })
  }, device)
}

test('presents the real brand, coming-soon downloads, and zero stars accessibly', async ({ page }, testInfo) => {
  const errors: string[] = []
  page.on('pageerror', error => errors.push(error.message))
  page.on('console', message => {
    if (message.type() === 'warning' && /hydration/i.test(message.text())) errors.push(message.text())
  })
  await page.route('**/api/github', route => route.fulfill({ json: unreleased }))
  await page.goto('/')
  await expect(page.getByRole('heading', { name: 'More reach. Less busywork.' })).toBeVisible()
  await expect(page.getByRole('status')).toHaveText('First release on its way')
  await expect(page.getByRole('link', { name: /Star Screen Estate on GitHub, 0 stars/ })).toHaveAttribute('href', REPOSITORY_URL)
  await expect(page.locator('#downloads').getByRole('button', { name: /coming soon/ })).toHaveCount(5)
  for (const button of await page.getByRole('button', { name: /coming soon/ }).all()) await expect(button).toBeDisabled()
  await expect(page.locator('.hero-downloads .hero-download').first()).toBeInViewport()
  await expect(page.getByRole('link', { name: /Explore the source/ })).toHaveAttribute('href', REPOSITORY_URL)
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true)
  expect((await new AxeBuilder({ page }).analyze()).violations.map(v => ({ id: v.id, elements: v.nodes.map(n => n.target) }))).toEqual([])
  expect(errors).toEqual([])
  await page.screenshot({ path: testInfo.outputPath('landing.png'), fullPage: true })
})

test('shows a playable hero video beside the copy on desktop and below it on mobile', async ({ page }, testInfo) => {
  await page.route('**/api/github', route => route.fulfill({ json: published }))
  await page.goto('/')
  const video = page.locator('.hero-video')
  await expect(video).toBeVisible()
  await expect(video).toHaveAttribute('src', '/Promo-Eng.mp4')
  const play = page.getByRole('button', { name: 'Watch the walkthrough' })
  await expect(play).toBeVisible()
  await expect(video).toHaveAttribute('poster', '/hero-video-poster.jpg')
  await expect(video).toHaveJSProperty('controls', false)
  await expect(video).toHaveJSProperty('playsInline', true)
  await expect(video).toHaveJSProperty('autoplay', false)
  await expect(video).toHaveJSProperty('preload', 'none')
  await page.screenshot({ path: testInfo.outputPath('video-preview.png'), fullPage: true })
  await play.focus()
  await page.keyboard.press('Enter')
  await expect(play).toHaveCount(0)
  await expect(video).toHaveJSProperty('controls', true)
  await expect(video).toBeFocused()
  await expect.poll(() => video.evaluate((element: HTMLVideoElement) => element.currentTime)).toBeGreaterThan(0)
  await video.evaluate((element: HTMLVideoElement) => element.pause())
  const copy = await page.locator('.hero-copy').boundingBox()
  const player = await video.boundingBox()
  expect(copy).not.toBeNull()
  expect(player).not.toBeNull()
  if (page.viewportSize()!.width > 780) expect(player!.x).toBeGreaterThan(copy!.x + copy!.width)
  else expect(player!.y).toBeGreaterThan(copy!.y + copy!.height)
})

for (const [locale, source] of [
  ['en', '/Promo-Eng.mp4'],
  ['de', '/Promo-De.mp4'],
  ['fr', '/Promo-Fr.mp4'],
  ['nl', '/Promo-Nl.mp4'],
] as const) {
  test(`${locale}: the hero video plays and stays below the asset size limit`, async ({ page, request }) => {
    const asset = await request.get(source)
    expect(asset.ok()).toBe(true)
    const size = (await asset.body()).length
    expect(size).toBeGreaterThan(0)
    expect(size).toBeLessThan(25_000_000)
    await page.route('**/api/github', route => route.fulfill({ json: published }))
    await page.goto(locale === 'en' ? '/' : `/${locale}`)
    const video = page.locator('.hero-video')
    await expect(video).toHaveAttribute('src', source)
    await page.locator('.hero-video-play').click()
    await expect(video).toHaveJSProperty('controls', true)
    await expect.poll(() => video.evaluate((element: HTMLVideoElement) => element.currentTime)).toBeGreaterThan(0)
    await expect(video).toHaveJSProperty('videoWidth', 1920)
    await expect(video).toHaveJSProperty('videoHeight', 1080)
    await video.evaluate((element: HTMLVideoElement) => element.pause())
  })
}

test('switching languages stops playback and restores the correct video preview', async ({ page }) => {
  await page.route('**/api/github', route => route.fulfill({ json: published }))
  await page.goto('/')
  for (const [locale, source] of [
    ['de', '/Promo-De.mp4'],
    ['fr', '/Promo-Fr.mp4'],
    ['nl', '/Promo-Nl.mp4'],
    ['es', '/Promo-Eng.mp4'],
    ['it', '/Promo-Eng.mp4'],
    ['en', '/Promo-Eng.mp4'],
  ] as const) {
    const video = page.locator('.hero-video')
    await page.locator('.hero-video-play').click()
    await expect.poll(() => video.evaluate((element: HTMLVideoElement) => element.currentTime)).toBeGreaterThan(0)
    const previousVideo = await video.elementHandle()
    await page.locator('.language-picker select').selectOption(locale)
    await expect(page.locator('html')).toHaveAttribute('lang', locale)
    await expect(video).toHaveAttribute('src', source)
    expect(await previousVideo!.evaluate((element: HTMLVideoElement) => element.paused)).toBe(true)
    await previousVideo!.dispose()
    await expect(page.locator('.hero-video-play')).toBeVisible()
    await expect(video).toHaveJSProperty('controls', false)
    await expect(video).toHaveJSProperty('paused', true)
    await expect(video).toHaveJSProperty('currentTime', 0)
  }
})

test('keeps the preview usable if video playback fails', async ({ page }) => {
  await page.route('**/api/github', route => route.fulfill({ json: published }))
  await page.goto('/')
  await page.locator('.hero-video').evaluate((element: HTMLVideoElement) => {
    element.play = () => Promise.reject(new Error('Playback unavailable'))
  })
  const play = page.getByRole('button', { name: 'Watch the walkthrough' })
  await play.click()
  await expect(play).toBeVisible()
  await expect(page.locator('.hero-video')).toHaveJSProperty('controls', false)
})

test('automatically displays the current version and all five direct downloads', async ({ page }, testInfo) => {
  await page.route('**/api/github', route => route.fulfill({ json: published }))
  await page.goto('/')
  await expect(page.getByRole('status')).toContainText('Latest release v0.2.0')
  await expect(page.getByRole('link', { name: /Star Screen Estate on GitHub, 1,234 stars/ })).toBeVisible()
  const downloads = page.locator('#downloads')
  await expect(downloads.getByRole('link', { name: /Download Screen Estate for/ })).toHaveCount(5)
  for (const [id, label] of [
    ['mac-arm', 'macOS, Apple Silicon'],
    ['mac-intel', 'macOS, Intel'],
    ['windows', 'Windows, Windows x64'],
    ['linux-appimage', 'Linux, AppImage'],
    ['linux-deb', 'Linux, Debian / Ubuntu'],
  ] as const) {
    await expect(downloads.getByRole('link', { name: new RegExp(`Download Screen Estate for ${label}`) })).toHaveAttribute('href', published.release!.downloads[id]!)
  }
  await expect(page.getByRole('link', { name: /Release notes/ })).toHaveAttribute('href', published.release!.url)
  expect((await new AxeBuilder({ page }).analyze()).violations.map(v => ({ id: v.id, elements: v.nodes.map(n => n.target) }))).toEqual([])
  await page.screenshot({ path: testInfo.outputPath('published.png'), fullPage: true })
})

test('missing builds do not disable the available platform', async ({ page }) => {
  await page.route('**/api/github', route => route.fulfill({ json: {
    ...published,
    release: { ...published.release, downloads: { 'mac-arm': published.release!.downloads['mac-arm'] } },
  } }))
  await page.goto('/')
  await expect(page.locator('#downloads').getByRole('link', { name: /Download Screen Estate for macOS, Apple Silicon/ })).toBeVisible()
  await expect(page.locator('#downloads').getByRole('button', { name: /build not available/ })).toHaveCount(4)
  await expect(page.getByText('First release on its way')).toHaveCount(0)
})

test('GitHub errors are distinct from an unreleased app and preserve working links', async ({ page }) => {
  await page.route('**/api/github', route => route.fulfill({ json: { stars: null, release: null, releaseStatus: 'unavailable' } }))
  await page.goto('/')
  await expect(page.getByRole('status')).toHaveText('Release information unavailable')
  await expect(page.getByRole('link', { name: /Check GitHub releases/ })).toHaveAttribute('href', RELEASES_URL)
  await expect(page.locator('#downloads').getByRole('button', { name: /availability unknown/ })).toHaveCount(5)
  await expect(page.getByText('First release on its way')).toHaveCount(0)
  await expect(page.locator('.star-count')).toHaveText('-')
})

test('a failed endpoint keeps the presentation usable', async ({ page }) => {
  await page.route('**/api/github', route => route.fulfill({ status: 503, json: { message: 'Unavailable' } }))
  await page.goto('/')
  await expect(page.getByRole('status')).toHaveText('Release information unavailable')
  await page.getByRole('link', { name: 'All downloads', exact: true }).click()
  await expect(page).toHaveURL(/#downloads$/)
  await expect(page.getByRole('heading', { name: 'Ready for your next move.' })).toBeInViewport()
})

test('keyboard navigation starts with a working skip link', async ({ page }) => {
  await page.route('**/api/github', route => route.fulfill({ json: unreleased }))
  await page.goto('/')
  await page.keyboard.press('Tab')
  await expect(page.getByRole('link', { name: 'Skip to content' })).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(page).toHaveURL(/#main$/)
})

test('a slow request shows checking rather than pretending no releases exist', async ({ page }) => {
  let releaseRequest: () => void = () => {}
  const ready = new Promise<void>(resolve => { releaseRequest = resolve })
  await page.route('**/api/github', async (route) => {
    await ready
    await route.fulfill({ json: unreleased })
  })
  await page.goto('/')
  await expect(page.getByRole('status')).toHaveText('Checking for the latest release')
  await expect(page.locator('#downloads').getByRole('button', { name: /checking builds/ })).toHaveCount(5)
  releaseRequest()
  await expect(page.getByRole('status')).toHaveText('First release on its way')
})

test('the layout stays within narrow, tablet, and laptop viewports', async ({ page }) => {
  await page.route('**/api/github', route => route.fulfill({ json: published }))
  await page.goto('/')
  await expect(page.getByRole('status')).toContainText('Latest release v0.2.0')
  for (const width of [320, 768, 1024]) {
    await page.setViewportSize({ width, height: 900 })
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true)
    await expect(page.locator('.hero-downloads .hero-download').first()).toBeVisible()
  }
})

for (const device of [
  { name: 'Windows', platform: 'Win32', agent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)', icon: 'windows', downloads: ['windows'] },
  { name: 'macOS', platform: 'MacIntel', agent: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)', icon: 'apple', downloads: ['mac-arm', 'mac-intel'] },
  { name: 'Linux', platform: 'Linux x86_64', agent: 'Mozilla/5.0 (X11; Linux x86_64)', icon: 'linux', downloads: ['linux-appimage', 'linux-deb'] },
] as const) {
  test(`detects ${device.name} and puts its direct installers in the hero`, async ({ page }) => {
    await emulateOS(page, device)
    await page.route('**/api/github', route => route.fulfill({ json: published }))
    await page.goto('/')
    const hero = page.locator('.hero-downloads')
    await expect(hero.getByText(`${device.name} detected`, { exact: true })).toBeVisible()
    await expect(hero.getByRole('button', { name: device.name, exact: true })).toHaveAttribute('aria-pressed', 'true')
    await expect(hero.getByRole('link', { name: /Download Screen Estate for/ })).toHaveCount(device.downloads.length)
    for (const id of device.downloads) {
      const link = hero.locator(`a[href="${published.release!.downloads[id]}"]`)
      await expect(link).toBeInViewport({ ratio: 1 })
    }
    await expect(hero).toContainText('Unsigned early builds')
  })
}

test('uses browser OS hints when the legacy platform is absent', async ({ page }) => {
  await emulateOS(page, { platform: '', agent: 'Mozilla/5.0', hints: { platform: 'Windows', mobile: false } })
  await page.route('**/api/github', route => route.fulfill({ json: published }))
  await page.goto('/')
  await expect(page.locator('.hero-downloads').getByText('Windows detected', { exact: true })).toBeVisible()
  await expect(page.locator('.hero-downloads').getByRole('link', { name: /Windows, Windows x64/ })).toHaveAttribute('href', published.release!.downloads.windows!)
})

for (const device of [
  { name: 'Android', platform: 'Linux armv8l', agent: 'Mozilla/5.0 (Linux; Android 15)', touch: 5, hints: { platform: 'Android', mobile: true } },
  { name: 'iPhone', platform: 'iPhone', agent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X)', touch: 5 },
  { name: 'desktop-mode iPad', platform: 'MacIntel', agent: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)', touch: 5 },
  { name: 'ChromeOS', platform: 'Linux x86_64', agent: 'Mozilla/5.0 (X11; CrOS x86_64 16093.0.0)' },
  { name: 'unknown desktop', platform: '', agent: 'Unknown browser' },
]) {
  test(`keeps all desktop downloads available on ${device.name} without a false recommendation`, async ({ page }) => {
    await emulateOS(page, device)
    await page.route('**/api/github', route => route.fulfill({ json: published }))
    await page.goto('/')
    const hero = page.locator('.hero-downloads')
    await expect(hero.getByRole('link', { name: /Download Screen Estate for/ })).toHaveCount(5)
    await expect(hero.locator('[aria-pressed="true"]')).toHaveCount(0)
    await expect(hero).not.toContainText('detected')
    await expect(hero.getByRole('link').first()).toBeInViewport()
  })
}

test('platform selection changes downloads in place without losing the release or following a link', async ({ page }) => {
  await emulateOS(page, { platform: 'Win32', agent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)' })
  await page.route('**/api/github', route => route.fulfill({ json: published }))
  await page.goto('/')
  const hero = page.locator('.hero-downloads')
  await expect(hero.getByRole('link', { name: /Windows, Windows x64/ })).toBeVisible()
  await hero.getByRole('button', { name: 'macOS', exact: true }).click()
  await expect(hero.getByRole('link', { name: /macOS,/ })).toHaveCount(2)
  await expect(hero.getByRole('button', { name: 'macOS', exact: true })).toHaveAttribute('aria-pressed', 'true')
  await expect(hero).not.toContainText('Windows detected')
  await hero.getByRole('button', { name: 'Linux', exact: true }).click()
  await expect(hero.getByRole('link', { name: /Linux,/ })).toHaveCount(2)
  await expect(hero).toContainText('v0.2.0')
  await expect(page).not.toHaveURL(/#downloads/)
})

test('an unpublished detected platform stays visible in the hero and never downloads another OS', async ({ page }) => {
  await emulateOS(page, { platform: 'Win32', agent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)' })
  await page.route('**/api/github', route => route.fulfill({ json: {
    ...published,
    release: { ...published.release, downloads: { 'mac-arm': published.release!.downloads['mac-arm'] } },
  } }))
  await page.goto('/')
  const hero = page.locator('.hero-downloads')
  await expect(hero.getByRole('button', { name: /Windows, Windows x64: build not available/ })).toBeInViewport({ ratio: 1 })
  await expect(hero.getByRole('link', { name: /Download Screen Estate/ })).toHaveCount(0)
  await hero.getByRole('button', { name: 'macOS', exact: true }).click()
  await expect(hero.getByRole('link', { name: /macOS, Apple Silicon/ })).toHaveAttribute('href', published.release!.downloads['mac-arm']!)
  await expect(hero.getByRole('button', { name: /macOS, Intel: build not available/ })).toBeDisabled()
})

test('the production Worker serves real metadata and its cached response', async ({ request }) => {
  test.skip(!process.env.PREVIEW, 'Runs against the production Cloudflare Worker preview only')
  const first = await request.get('/api/github')
  expect(first.ok()).toBe(true)
  const metadata = await first.json() as GitHubMetadata
  expect(['available', 'unreleased']).toContain(metadata.releaseStatus)
  expect(metadata.stars).not.toBeNull()
  expect(Number.isSafeInteger(metadata.stars)).toBe(true)
  const second = await request.get('/api/github')
  expect(second.ok()).toBe(true)
  expect(await second.json()).toEqual(metadata)
})
