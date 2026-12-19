import { describe, expect, it } from 'vitest'
import { siteLocales } from '../shared/locales'
import english from '../i18n/locales/en.json'

const messages = import.meta.glob<Record<string, string>>('../i18n/locales/*.json', { eager: true, import: 'default' })
const placeholders = (value: string) => [...new Set([...value.matchAll(/\{(\w+)\}/g)].map(match => match[1]))].sort()

describe('EU language coverage', () => {
  it('covers all 24 official EU languages with unique codes', () => {
    expect(siteLocales.map(locale => locale.code).sort()).toEqual('bg cs da de el en es et fi fr ga hr hu it lt lv mt nl pl pt ro sk sl sv'.split(' '))
    expect(Object.keys(messages)).toHaveLength(24)
    expect(new Set(siteLocales.map(locale => locale.ogLocale)).size).toBe(24)
    for (const locale of siteLocales) expect(locale.ogLocale).toMatch(/^[a-z]{2}_[A-Z]{2}$/)
  })

  it.each(siteLocales)('$code contains every translated message and preserves interpolation', ({ code }) => {
    const translated = messages[`../i18n/locales/${code}.json`]!
    expect(Object.keys(translated).sort()).toEqual(Object.keys(english).sort())
    expect(translated.metaTitle).not.toContain('|')
    for (const [key, source] of Object.entries(english)) {
      expect(typeof translated[key], `${code}.${key}`).toBe('string')
      expect(translated[key]!.trim(), `${code}.${key}`).not.toBe('')
      expect(placeholders(translated[key]!), `${code}.${key}`).toEqual(placeholders(source))
      expect(translated[key], `${code}.${key}`).not.toMatch(/<\/?[a-z][^>]*>/i)
    }
    if (code !== 'en') {
      expect(translated.heroFirst).not.toBe(english.heroFirst)
      expect(translated.metaDescription).not.toBe(english.metaDescription)
      expect(translated.availabilitySoon).not.toBe(english.availabilitySoon)
    }
  })
})
