import { siteLocales } from './shared/locales'

export default defineNuxtConfig({
  compatibilityDate: '2026-12-01',
  devtools: { enabled: false },
  css: ['~/assets/css/main.css'],
  modules: ['@nuxtjs/i18n'],
  i18n: {
    defaultLocale: 'en',
    strategy: 'prefix_except_default',
    locales: siteLocales.map(locale => ({ ...locale, language: locale.code, file: `${locale.code}.json` })),
    detectBrowserLanguage: { useCookie: true, cookieKey: 'screen_estate_language', redirectOn: 'root', fallbackLocale: 'en' },
  },
  runtimeConfig: {
    githubToken: '',
  },
  app: {
    head: {
      htmlAttrs: { lang: 'en' },
      title: 'Screen Estate | More reach. Less busywork.',
      meta: [
        { name: 'theme-color', content: '#173b3b' },
        { name: 'description', content: 'From your property website to Nostr. Connect, review, and publish your listings with Screen Estate, a desktop property client.' },
        { property: 'og:title', content: 'Screen Estate | More reach. Less busywork.' },
        { property: 'og:description', content: 'Your website is the source. You decide what goes public. A desktop property client for Nostr.' },
        { property: 'og:type', content: 'website' },
        { name: 'twitter:card', content: 'summary' },
      ],
      link: [{ rel: 'icon', type: 'image/svg+xml', href: '/logo.svg' }],
    },
  },
  nitro: {
    preset: 'cloudflare_module',
    cloudflare: {
      deployConfig: true,
      nodeCompat: true,
    },
    prerender: { routes: siteLocales.map(locale => locale.code === 'en' ? '/' : `/${locale.code}`), autoSubfolderIndex: false, failOnError: true },
    storage: {
      cache: { driver: './server/storage/cloudflare-cache.ts' },
    },
    devStorage: {
      cache: { driver: 'memory' },
    },
  },
})
