import { siteLocales } from './shared/locales'
import { SITE_URL } from './shared/site'

export default defineNuxtConfig({
  compatibilityDate: '2026-12-01',
  devtools: { enabled: false },
  css: ['~/assets/css/main.css'],
  modules: ['@nuxtjs/i18n'],
  i18n: {
    baseUrl: SITE_URL,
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
      title: 'Screen Estate',
      meta: [
        { name: 'theme-color', content: '#173b3b' },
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
