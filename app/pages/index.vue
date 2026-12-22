<script setup lang="ts">
import { RELEASES_URL, REPOSITORY_URL, type DownloadId, type GitHubMetadata } from '../../shared/github'
import { siteLocales } from '../../shared/locales'
import { SITE_URL, SOCIAL_POSTER_PATH } from '../../shared/site'

const { t, locale, setLocale } = useI18n()
const canonicalUrl = computed(() => `${SITE_URL}${locale.value === 'en' ? '/' : `/${locale.value}`}`)
const posterUrl = `${SITE_URL}${SOCIAL_POSTER_PATH}`
useHead(() => ({
  htmlAttrs: { lang: locale.value, dir: 'ltr' },
  link: [
    { key: 'canonical', rel: 'canonical' as const, href: canonicalUrl.value },
    ...siteLocales.map(entry => ({ key: `alternate-${entry.code}`, rel: 'alternate' as const, type: 'text/html', hreflang: entry.code, href: `${SITE_URL}${entry.code === 'en' ? '/' : `/${entry.code}`}` })),
    { key: 'alternate-default', rel: 'alternate' as const, type: 'text/html', hreflang: 'x-default', href: `${SITE_URL}/` },
  ],
  meta: siteLocales.filter(entry => entry.code !== locale.value).map(entry => ({
    key: `og-locale-${entry.code}`, property: 'og:locale:alternate', content: entry.ogLocale,
  })),
}))
useSeoMeta({
  title: () => t('metaTitle'),
  description: () => t('metaDescription'),
  ogTitle: () => t('metaTitle'),
  ogDescription: () => t('metaDescription'),
  ogType: 'website',
  ogSiteName: 'Screen Estate',
  ogUrl: () => canonicalUrl.value,
  ogLocale: () => siteLocales.find(entry => entry.code === locale.value)!.ogLocale,
  ogImage: posterUrl,
  ogImageSecureUrl: posterUrl,
  ogImageType: 'image/png',
  ogImageWidth: 1200,
  ogImageHeight: 630,
  ogImageAlt: () => t('socialImageAlt'),
  twitterCard: 'summary_large_image',
  twitterTitle: () => t('metaTitle'),
  twitterDescription: () => t('metaDescription'),
  twitterImage: posterUrl,
  twitterImageAlt: () => t('socialImageAlt'),
})

async function changeLanguage(event: Event) {
  const next = siteLocales.find(entry => entry.code === (event.target as HTMLSelectElement).value)
  if (next) await setLocale(next.code)
}

const { data, status, error } = await useFetch<GitHubMetadata>('/api/github', {
  server: false,
  retry: 0,
})

const loading = computed(() => status.value === 'idle' || status.value === 'pending')
const unavailable = computed(() => !!error.value || data.value?.releaseStatus === 'unavailable')
const release = computed(() => data.value?.release)
const stars = computed(() => data.value?.stars == null ? null : new Intl.NumberFormat(locale.value).format(data.value.stars))
const starLinkLabel = computed(() => stars.value === null
  ? t('starLink')
  : t('starLinkCount', { count: stars.value }, data.value?.stars ?? 0))
const releaseLabel = computed(() => {
  if (loading.value) return t('releaseChecking')
  if (unavailable.value) return t('releaseUnavailable')
  return release.value ? t('releaseLatest', { version: release.value.version }) : t('releaseSoon')
})
const buildLabel = computed(() => t(loading.value ? 'buildChecking' : unavailable.value ? 'buildUnknown' : release.value ? 'buildMissing' : 'buildSoon'))
const availabilityLabel = computed(() => t(loading.value ? 'availabilityChecking' : unavailable.value ? 'availabilityUnknown' : release.value ? 'availabilityMissing' : 'availabilitySoon'))

type DesktopPlatform = 'apple' | 'windows' | 'linux'
const controlsReady = ref(false)
const detectedPlatform = ref<DesktopPlatform | 'mobile' | null>(null)
const selectedPlatform = ref<DesktopPlatform | null>(null)

onMounted(() => {
  controlsReady.value = true
  const hints = (navigator as Navigator & { userAgentData?: { platform?: string, mobile?: boolean } }).userAgentData
  const agent = navigator.userAgent
  const platform = hints?.platform || navigator.platform

  // iPadOS can identify itself as a Mac; never recommend a desktop installer for it.
  if (hints?.mobile || /android|iphone|ipad|ipod/i.test(agent) || (/mac/i.test(platform) && navigator.maxTouchPoints > 1)) {
    detectedPlatform.value = 'mobile'
    return
  }
  if (/cros|chrome os/i.test(`${platform} ${agent}`)) return
  const desktop = /win/i.test(platform) || /windows/i.test(agent) ? 'windows'
    : /mac/i.test(platform) || /macintosh/i.test(agent) ? 'apple'
      : /linux/i.test(`${platform} ${agent}`) ? 'linux' : null
  detectedPlatform.value = desktop
  selectedPlatform.value = desktop
})

const platforms = computed<{
  name: string
  icon: DesktopPlatform
  detail: string
  downloads: { id: DownloadId, label: string, format: string }[]
}[]>(() => [
  {
    name: 'macOS', icon: 'apple', detail: t('macDetail'),
    downloads: [
      { id: 'mac-arm', label: 'Apple Silicon', format: '.dmg' },
      { id: 'mac-intel', label: 'Intel', format: '.dmg' },
    ],
  },
  {
    name: 'Windows', icon: 'windows', detail: t('windowsDetail'),
    downloads: [{ id: 'windows', label: 'Windows x64', format: '.exe' }],
  },
  {
    name: 'Linux', icon: 'linux', detail: t('linuxDetail'),
    downloads: [
      { id: 'linux-appimage', label: 'AppImage', format: 'x64' },
      { id: 'linux-deb', label: 'Debian / Ubuntu', format: '.deb, x64' },
    ],
  },
])

const heroPlatforms = computed(() => selectedPlatform.value
  ? platforms.value.filter(platform => platform.icon === selectedPlatform.value)
  : platforms.value)
const heroPlatformLabel = computed(() => {
  if (detectedPlatform.value === 'mobile') return t('mobileNote')
  if (detectedPlatform.value && detectedPlatform.value === selectedPlatform.value) return t('detected', { platform: heroPlatforms.value[0]?.name })
  return t('chooseVersion')
})

const steps = computed(() => [1, 2, 3].map(step => ({ title: t(`step${step}Title`), body: t(`step${step}Body`) })))
const heroVideo = ref<HTMLVideoElement | null>(null)
const heroVideoStarted = ref(false)
const localizedHeroVideos: Partial<Record<typeof locale.value, string>> = {
  de: '/Promo-De.mp4',
  fr: '/Promo-Fr.mp4',
  nl: '/Promo-Nl.mp4',
}
const heroVideoSource = computed(() => localizedHeroVideos[locale.value] ?? '/Promo-Eng.mp4')

watch(locale, () => {
  heroVideo.value?.pause()
  heroVideoStarted.value = false
})

onBeforeUnmount(() => heroVideo.value?.pause())

async function playHeroVideo() {
  const video = heroVideo.value
  if (!video) return
  heroVideoStarted.value = true
  try {
    await video.play()
    if (heroVideo.value === video) video.focus()
  } catch {
    if (heroVideo.value === video) heroVideoStarted.value = false
  }
}
</script>

<template>
  <div class="site" :data-locale="locale">
    <a class="skip-link" href="#main">{{ t('skipContent') }}</a>

    <header class="header wrap">
      <a class="wordmark" href="#" :aria-label="t('homeLabel')">
        <img src="/logo.svg" alt="" width="42" height="42">
        <span>screen<span class="wordmark-light">estate<span class="wordmark-dot">.</span></span></span>
      </a>
      <nav class="navigation" :aria-label="t('navLabel')">
        <a class="nav-link how-link" href="#how-it-works">{{ t('howItWorks') }}</a>
        <a class="nav-link downloads-link" href="#downloads">{{ t('downloads') }}</a>
        <label class="language-picker" :title="t('language')">
          <AppIcon name="globe" :size="15" /><span aria-hidden="true">{{ locale.toUpperCase() }}</span>
          <span class="sr-only">{{ t('language') }}</span>
          <select :value="locale" :disabled="!controlsReady" :aria-label="t('language')" @change="changeLanguage">
            <option v-for="entry in siteLocales" :key="entry.code" :value="entry.code" :selected="entry.code === locale" :lang="entry.code">{{ entry.name }}</option>
          </select>
        </label>
        <a
          class="github-star"
          :href="REPOSITORY_URL"
          target="_blank"
          rel="noopener noreferrer"
          :aria-label="starLinkLabel"
        >
          <AppIcon name="github" :size="17" />
          <span class="star-label">{{ t('starAction') }}</span>
          <span class="star-count" :title="stars === null ? t('starUnavailable') : t('starCount', { count: stars })">
            <AppIcon name="star" :size="12" />
            <span>{{ stars ?? '-' }}</span>
          </span>
        </a>
      </nav>
    </header>

    <main id="main">
      <section class="hero wrap" aria-labelledby="hero-title">
        <div class="hero-copy">
          <p class="eyebrow"><span class="tiny-line" /> {{ t('heroEyebrow') }}</p>
          <h1 id="hero-title">{{ t('heroFirst') }}<br><em>{{ t('heroSecond') }}</em></h1>
          <p class="hero-description">{{ t('heroDescription') }}</p>
          <p class="hero-assurance"><AppIcon name="check" :size="15" /> {{ t('heroAssurance') }}</p>

          <div class="hero-downloads" :aria-label="t('downloadApp')">
            <div class="hero-download-heading"><span>{{ t('downloadApp') }}</span><span>{{ heroPlatformLabel }}</span></div>
            <div class="hero-platforms" role="group" :aria-label="t('chooseOS')">
              <button
                v-for="platform in platforms"
                :key="platform.icon"
                type="button"
                :disabled="!controlsReady"
                :aria-pressed="selectedPlatform === platform.icon"
                @click="selectedPlatform = platform.icon"
              ><AppIcon :name="platform.icon" :size="16" />{{ platform.name }}</button>
            </div>
            <div class="hero-download-actions" :class="{ 'is-single': selectedPlatform === 'windows' }">
              <template v-for="platform in heroPlatforms" :key="platform.icon">
                <template v-for="option in platform.downloads" :key="option.id">
                  <a
                    v-if="release?.downloads[option.id]"
                    class="button primary hero-download"
                    :href="release.downloads[option.id]"
                    :aria-label="t('downloadLabel', { platform: platform.name, variant: option.label, format: option.format })"
                  >
                    <span><strong>{{ selectedPlatform ? t('downloadFor', { platform: platform.name }) : platform.name }}</strong><small>{{ option.label }} <span aria-hidden="true">&middot;</span> {{ option.format }}</small></span><AppIcon name="download" :size="18" />
                  </a>
                  <button
                    v-else
                    class="button primary hero-download"
                    type="button"
                    disabled
                    :aria-label="t('disabledLabel', { platform: platform.name, variant: option.label, state: availabilityLabel })"
                  >
                    <span><strong>{{ selectedPlatform ? t('downloadFor', { platform: platform.name }) : platform.name }}</strong><small>{{ option.label }} <span aria-hidden="true">&middot;</span> {{ buildLabel }}</small></span><AppIcon name="download" :size="18" />
                  </button>
                </template>
              </template>
            </div>
            <p class="hero-install-note" aria-live="polite">
              <template v-if="loading">{{ t('heroChecking') }}</template>
              <template v-else-if="unavailable">{{ t('heroUnavailable') }} <a :href="RELEASES_URL" target="_blank" rel="noopener noreferrer">{{ t('viewReleases') }}</a></template>
              <template v-else-if="!release">{{ t('heroSoon') }} <a :href="RELEASES_URL" target="_blank" rel="noopener noreferrer">{{ t('followReleases') }}</a></template>
              <template v-else>{{ release.version }} <span aria-hidden="true">&middot;</span> {{ t('heroUnsigned') }} <a :href="`${REPOSITORY_URL}#checks-and-builds`" target="_blank" rel="noopener noreferrer">{{ t('installationNotes') }}</a></template>
            </p>
          </div>
          <div class="hero-secondary-links">
            <a class="source-link" href="#downloads">{{ t('allDownloads') }} <AppIcon name="arrow" :size="14" /></a>
            <a class="source-link" :href="REPOSITORY_URL" target="_blank" rel="noopener noreferrer">{{ t('exploreSource') }} <AppIcon name="external" :size="14" /></a>
          </div>
        </div>

        <div class="hero-visual">
          <p class="hero-video-eyebrow"><span class="tiny-line" />{{ t('artTag') }}</p>
          <div class="hero-video-frame">
            <div class="hero-video-bar" aria-hidden="true">
              <img src="/logo.svg" alt="" width="19" height="19">
              <span>screenestate<span class="wordmark-dot">.</span></span>
              <span class="hero-window-dots"><span /><span /><span /></span>
            </div>
            <div class="hero-video-stage">
              <video
                :key="locale"
                ref="heroVideo"
                class="hero-video"
                :src="heroVideoSource"
                poster="/hero-video-poster.jpg"
                aria-label="Screen Estate"
                :controls="heroVideoStarted || !controlsReady"
                :tabindex="controlsReady && !heroVideoStarted ? -1 : 0"
                playsinline
                preload="none"
                @play="heroVideoStarted = true"
              />
              <button
                v-if="controlsReady && !heroVideoStarted"
                class="hero-video-play"
                type="button"
                :aria-label="t('watchDemo')"
                @click="playHeroVideo"
              >
                <span class="hero-play-icon" aria-hidden="true"><svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor"><path d="m9 5 11 7-11 7V5Z" /></svg></span>
                <span class="hero-play-caption"><span>{{ t('watchDemo') }}</span><span class="hero-video-duration" aria-hidden="true">2:19</span></span>
              </button>
            </div>
          </div>
          <p class="hero-video-caption">{{ t('artCaption') }}</p>
        </div>
      </section>

      <section id="how-it-works" class="process wrap" aria-labelledby="process-title">
        <div class="process-heading">
          <h2 id="process-title">{{ t('processFirst') }}<br><span>{{ t('processSecond') }}</span></h2>
          <p>{{ t('processTagline') }}</p>
        </div>
        <ol class="steps">
          <li v-for="(step, index) in steps" :key="step.title">
            <span class="step-number">0{{ index + 1 }}</span>
            <div><h3>{{ step.title }}</h3><p>{{ step.body }}</p></div>
          </li>
        </ol>
      </section>

      <section id="downloads" class="downloads" aria-labelledby="downloads-title">
        <div class="wrap">
          <div class="downloads-heading">
            <div><p class="eyebrow">{{ t('downloadEyebrow') }}</p><h2 id="downloads-title">{{ t('downloadTitle') }}</h2></div>
            <a class="releases-link" :href="RELEASES_URL" target="_blank" rel="noopener noreferrer">{{ t('allReleases') }} <AppIcon name="arrow" :size="17" /></a>
          </div>

          <div class="release-status" role="status" :class="{ 'is-unavailable': unavailable }">
            <span class="status-dot" :class="{ 'is-loading': loading, 'is-ready': release && !unavailable }" />
            <span>{{ releaseLabel }}</span>
            <a v-if="release" :href="release.url" target="_blank" rel="noopener noreferrer">{{ t('releaseNotes') }} <AppIcon name="external" :size="12" /></a>
          </div>

          <div class="download-grid">
            <article v-for="platform in platforms" :key="platform.name" class="download-card" :aria-labelledby="`platform-${platform.icon}`">
              <div class="platform-heading"><AppIcon :name="platform.icon" :size="28" /><h3 :id="`platform-${platform.icon}`">{{ platform.name }}</h3></div>
              <p class="platform-description">{{ platform.detail }}</p>
              <div class="download-options">
                <template v-for="option in platform.downloads" :key="option.id">
                  <a
                    v-if="release?.downloads[option.id]"
                    class="download-button is-available"
                    :href="release.downloads[option.id]"
                    :aria-label="t('downloadLabel', { platform: platform.name, variant: option.label, format: option.format })"
                  >
                    <span>{{ option.label }}<small>{{ option.format }}</small></span><AppIcon name="download" :size="17" />
                  </a>
                  <button
                    v-else
                    class="download-button"
                    type="button"
                    disabled
                    :aria-label="t('disabledLabel', { platform: platform.name, variant: option.label, state: availabilityLabel })"
                  >
                    <span>{{ option.label }}<small>{{ buildLabel }}</small></span><AppIcon name="clock" :size="17" />
                  </button>
                </template>
              </div>
              <span class="card-footnote">{{ platform.icon === 'apple' ? 'Apple Silicon & Intel' : t('desktop64') }}</span>
            </article>
          </div>

          <div class="download-note">
            <p v-if="loading">{{ t('noteChecking') }}</p>
            <p v-else-if="unavailable">{{ t('noteUnavailable') }} <a :href="RELEASES_URL" target="_blank" rel="noopener noreferrer">{{ t('checkReleases') }} <AppIcon name="external" :size="12" /></a></p>
            <p v-else-if="!release">{{ t('noteSoon') }} <a :href="REPOSITORY_URL" target="_blank" rel="noopener noreferrer">{{ t('followGithub') }} <AppIcon name="external" :size="12" /></a></p>
            <p v-else>{{ t('notePublished') }}</p>
            <p class="unsigned-note">{{ t('noteUnsigned') }} <a :href="`${REPOSITORY_URL}#checks-and-builds`" target="_blank" rel="noopener noreferrer">{{ t('readBuildNotes') }}</a> {{ t('beforeInstalling') }}</p>
          </div>
        </div>
      </section>
    </main>

    <footer class="footer wrap">
      <a class="footer-brand" href="#" :aria-label="t('footerBackTop')"><img src="/logo.svg" alt="" width="25" height="25">screen estate.</a>
      <p>{{ t('signature') }}</p>
      <a :href="REPOSITORY_URL" target="_blank" rel="noopener noreferrer">{{ t('footerBuilt') }} <AppIcon name="github" :size="15" /></a>
    </footer>
  </div>
</template>
