import { afterEach, describe, expect, it, vi } from 'vitest'
import { createStorage } from 'unstorage'
import { RELEASES_URL, REPOSITORY_URL, type DownloadId } from '../shared/github'
import { fetchGitHubMetadata } from '../server/utils/github'
import cloudflareCache from '../server/storage/cloudflare-cache'

const API_URL = 'https://api.github.com/repos/S7NC/ScreenEstate'

function asset(name: string, url = `${RELEASES_URL}/download/v1.2.3/${encodeURIComponent(name)}`) {
  return { name, browser_download_url: url }
}

function release(assets: unknown[] = []) {
  return {
    tag_name: 'v1.2.3',
    html_url: `${RELEASES_URL}/tag/v1.2.3`,
    draft: false,
    prerelease: false,
    published_at: '2026-12-01T12:00:00Z',
    assets,
  }
}

function mockFetch({
  repository = { stargazers_count: 42 } as unknown,
  latest = release() as unknown,
  repositoryStatus = 200,
  releaseStatus = 200,
}: {
  repository?: unknown
  latest?: unknown
  repositoryStatus?: number
  releaseStatus?: number
} = {}) {
  return vi.fn<typeof globalThis.fetch>().mockImplementation(async (input) => {
    if (input === API_URL) return Response.json(repository, { status: repositoryStatus })
    if (input === `${API_URL}/releases/latest`) return Response.json(latest, { status: releaseStatus })
    throw new Error(`Unexpected request: ${String(input)}`)
  })
}

afterEach(() => {
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
  vi.useRealTimers()
})

describe('GitHub metadata', () => {
  it('exports the shared repository and releases links', () => {
    expect(REPOSITORY_URL).toBe('https://github.com/S7NC/ScreenEstate')
    expect(RELEASES_URL).toBe(`${REPOSITORY_URL}/releases`)
  })

  it('returns all current workflow installers without Apple archives or checksums', async () => {
    const installers = [
      asset('Screen Estate_1.2.3_aarch64.dmg'),
      asset('Screen Estate_1.2.3_x64.dmg'),
      asset('Screen Estate_1.2.3_x64-setup.exe'),
      asset('Screen Estate_1.2.3_amd64.AppImage'),
      asset('Screen Estate_1.2.3_amd64.deb'),
    ]
    const fetch = mockFetch({ latest: release([
      asset('Screen Estate_aarch64.app.tar.gz'),
      asset('Screen Estate_x64.app.tar.gz'),
      asset('Screen Estate_x64.dmg.sha256'),
      asset('SHA256SUMS'),
      ...installers,
    ]) })

    expect(await fetchGitHubMetadata({ fetch })).toEqual({
      stars: 42,
      releaseStatus: 'available',
      release: {
        version: 'v1.2.3',
        url: `${RELEASES_URL}/tag/v1.2.3`,
        downloads: Object.fromEntries(
          ['mac-arm', 'mac-intel', 'windows', 'linux-appimage', 'linux-deb']
            .map((id, index) => [id, installers[index]!.browser_download_url]),
        ),
      },
    })
  })

  it('keeps partial installers and available releases with no installers', async () => {
    const installer = asset('Screen.Estate-1.2.3-arm64.dmg')
    const partial = await fetchGitHubMetadata({ fetch: mockFetch({ latest: release([installer]) }) })
    expect(partial.release?.downloads).toEqual({ 'mac-arm': installer.browser_download_url })
    expect(partial.releaseStatus).toBe('available')

    const empty = await fetchGitHubMetadata({ fetch: mockFetch() })
    expect(empty.release?.downloads).toEqual({})
    expect(empty.releaseStatus).toBe('available')
  })

  it.each<[string, DownloadId]>([
    ['Screen_Estate_1.2.3_arm64.dmg', 'mac-arm'],
    ['Screen.Estate-1.2.3-aarch64.DMG', 'mac-arm'],
    ['Screen Estate 1.2.3 x64.dmg', 'mac-intel'],
    ['Screen_Estate_1.2.3_x86_64.dmg', 'mac-intel'],
    ['Screen.Estate-1.2.3-amd64.dmg', 'mac-intel'],
    ['Screen Estate_1.2.3_x86_64-setup.exe', 'windows'],
    ['Screen.Estate-1.2.3-amd64-setup.EXE', 'windows'],
    ['Screen_Estate_1.2.3_x64.AppImage', 'linux-appimage'],
    ['Screen Estate-1.2.3-x86_64.appimage', 'linux-appimage'],
    ['Screen.Estate_1.2.3_amd64.deb', 'linux-deb'],
    ['Screen-Estate_1.2.3_x86-64.deb', 'linux-deb'],
  ])('recognizes installer aliases and separators: %s', async (name, id) => {
    const installer = asset(name)
    const result = await fetchGitHubMetadata({ fetch: mockFetch({ latest: release([installer]) }) })
    expect(result.release?.downloads).toEqual({ [id]: installer.browser_download_url })
  })

  it.each([
    'Screen_Estate_1.2.3_arm64-setup.exe',
    'Screen_Estate_1.2.3_aarch64.AppImage',
    'Screen_Estate_1.2.3_arm64.deb',
    'Screen_Estate_1.2.3_i686-setup.exe',
    'Screen_Estate_1.2.3_armv7l.deb',
    'Screen_Estate_1.2.3_riscv64.AppImage',
    'Screen_Estate_1.2.3_universal.dmg',
    'Screen_Estate_1.2.3.dmg',
    'Screen_Estate_1.2.3_arm64_x64.dmg',
    'Screen_Estate_1.2.3_aarch64_amd64-setup.exe',
    'Screen_Estate_1.2.3_arm64_x86_64.AppImage',
    'Screen_Estate_1.2.3_arm64_x64.deb',
    'Screen_Estate_1.2.3_x64_i686-setup.exe',
    'Screen_Estate_1.2.3_x64_universal2.dmg',
    'Screen_Estate_1.2.3_x64.msi',
    'Screen_Estate_1.2.3_x64.exe',
    'Screen_Estate_1.2.3_x64.zip',
    'Screen_Estate_1.2.3_x64.AppImage.sha256',
    'Screen_Estate_1.2.3_arm64.app.tar.gz',
    'Screen_Estate_1.2.3_notx64.dmg',
  ])('ignores unsupported or ambiguous installers: %s', async (name) => {
    const result = await fetchGitHubMetadata({ fetch: mockFetch({ latest: release([asset(name)]) }) })
    expect(result.release?.downloads).toEqual({})
  })

  it.each([
    'http://github.com/S7NC/ScreenEstate/releases/download/v1.2.3/app.dmg',
    'https://github.com.evil.example/S7NC/ScreenEstate/releases/download/v1.2.3/app.dmg',
    'https://evil.example/S7NC/ScreenEstate/releases/download/v1.2.3/app.dmg',
    'https://github.com/attacker/ScreenEstate/releases/download/v1.2.3/app.dmg',
    'https://github.com/S7NC/another-repo/releases/download/v1.2.3/app.dmg',
    'https://github.com/S7NC/ScreenEstate/archive/refs/tags/v1.2.3.zip',
    'https://github.com/S7NC/ScreenEstate/releases/tag/v1.2.3',
    'https://github.com/S7NC/ScreenEstate/releases/download/v1.2.3',
    'https://github.com/S7NC/ScreenEstate/releases/download/v1.2.3/',
    'https://user:password@github.com/S7NC/ScreenEstate/releases/download/v1.2.3/app.dmg',
    'https://github.com:8443/S7NC/ScreenEstate/releases/download/v1.2.3/app.dmg',
    'https://github.com/S7NC/ScreenEstate/releases/download/v1.2.3/app.dmg?redirect=https://evil.example',
    'https://github.com/S7NC/ScreenEstate/releases/download/v1.2.3/app.dmg#fragment',
    'https://github.com/S7NC/ScreenEstate/releases/download/%2e%2e%2f%2e%2e/app.dmg',
    'https://github.com/S7NC/ScreenEstate/releases/download/v1.2.3/%5capp.dmg',
    'https://github.com/S7NC/ScreenEstate/releases/download/v1.2.3/%00app.dmg',
    'https://github.com/S7NC/ScreenEstate/releases/download/v1.2.3/%invalid',
    'javascript:alert(1)',
    '/S7NC/ScreenEstate/releases/download/v1.2.3/app.dmg',
    'not a URL',
  ])('does not expose unsafe download URLs: %s', async (url) => {
    const result = await fetchGitHubMetadata({
      fetch: mockFetch({ latest: release([asset('Screen Estate_arm64.dmg', url)]) }),
    })
    expect(result.releaseStatus).toBe('available')
    expect(result.release?.downloads).toEqual({})
  })

  it('skips malformed assets and keeps the first valid installer for each platform', async () => {
    const installer = asset('Screen_Estate_arm64.dmg')
    const result = await fetchGitHubMetadata({ fetch: mockFetch({ latest: release([
      null, {}, [], 'asset', { name: 7 }, { name: 'Screen_Estate_arm64.dmg' },
      { name: 'Screen_Estate_arm64.dmg', browser_download_url: 7 },
      asset('Screen_Estate_arm64.dmg', 'https://evil.example/app.dmg'),
      installer,
      asset('Screen_Estate_aarch64.dmg'),
    ]) }) })
    expect(result.release?.downloads).toEqual({ 'mac-arm': installer.browser_download_url })
  })

  it('builds a trusted release-note link using the encoded tag, not html_url', async () => {
    const result = await fetchGitHubMetadata({ fetch: mockFetch({ latest: {
      ...release(), tag_name: 'release/v1.2.3+desktop', html_url: 'javascript:alert(1)',
    } }) })
    expect(result.release?.url).toBe(`${RELEASES_URL}/tag/release%2Fv1.2.3%2Bdesktop`)
    expect(result.release?.version).toBe('release/v1.2.3+desktop')
  })

  it('treats only a latest-release 404 as unreleased', async () => {
    const result = await fetchGitHubMetadata({ fetch: mockFetch({ releaseStatus: 404 }) })
    expect(result).toEqual({ stars: 42, release: null, releaseStatus: 'unreleased' })
  })

  it.each([401, 403, 429, 500, 503])('treats latest-release HTTP %s as unavailable, retaining stars', async (releaseStatus) => {
    expect(await fetchGitHubMetadata({ fetch: mockFetch({ releaseStatus }) })).toEqual({
      stars: 42, release: null, releaseStatus: 'unavailable',
    })
  })

  it.each<[string, Record<string, unknown>]>([
    ['draft', { draft: true }],
    ['prerelease', { prerelease: true }],
    ['unpublished', { published_at: null }],
    ['invalid publication date', { published_at: 'not a date' }],
    ['missing publication date', { published_at: undefined }],
    ['missing draft flag', { draft: undefined }],
    ['missing prerelease flag', { prerelease: undefined }],
    ['invalid draft flag', { draft: 'false' }],
    ['missing tag', { tag_name: undefined }],
    ['empty tag', { tag_name: '  ' }],
    ['invalid tag', { tag_name: 123 }],
    ['missing assets', { assets: undefined }],
    ['invalid assets', { assets: {} }],
  ])('treats a %s release as unavailable', async (_label, fields) => {
    const result = await fetchGitHubMetadata({ fetch: mockFetch({ latest: { ...release(), ...fields } }) })
    expect(result).toEqual({ stars: 42, release: null, releaseStatus: 'unavailable' })
  })

  it.each([null, [], {}, 'not a release', 42])('rejects malformed release payloads: %j', async (latest) => {
    expect(await fetchGitHubMetadata({ fetch: mockFetch({ latest }) })).toEqual({
      stars: 42, release: null, releaseStatus: 'unavailable',
    })
  })

  it('preserves a real zero star count', async () => {
    const result = await fetchGitHubMetadata({ fetch: mockFetch({ repository: { stargazers_count: 0 } }) })
    expect(result.stars).toBe(0)
    expect(result.releaseStatus).toBe('available')
  })

  it.each([
    null, [], {}, { stargazers_count: null }, { stargazers_count: '0' },
    { stargazers_count: -1 }, { stargazers_count: 1.5 }, { stargazers_count: Number.MAX_SAFE_INTEGER + 1 },
  ])('uses null for malformed stars, retaining the release: %j', async (repository) => {
    const result = await fetchGitHubMetadata({ fetch: mockFetch({ repository }) })
    expect(result.stars).toBeNull()
    expect(result.releaseStatus).toBe('available')
    expect(result.release?.version).toBe('v1.2.3')
  })

  it.each([404, 403, 429, 500])('retains the release when the repository returns HTTP %s', async (repositoryStatus) => {
    const result = await fetchGitHubMetadata({ fetch: mockFetch({ repositoryStatus }) })
    expect(result.stars).toBeNull()
    expect(result.releaseStatus).toBe('available')
  })

  it.each(['repository', 'release', 'both'])('isolates network failures: %s', async (failure) => {
    const fetch = mockFetch()
    const implementation = fetch.getMockImplementation()!
    fetch.mockImplementation(async (input, init) => {
      if (failure === 'both' || (failure === 'repository' ? input === API_URL : input !== API_URL)) {
        throw new TypeError('Network failure')
      }
      return implementation(input, init)
    })
    const result = await fetchGitHubMetadata({ fetch })
    expect(result.stars).toBe(failure === 'release' ? 42 : null)
    expect(result.releaseStatus).toBe(failure === 'repository' ? 'available' : 'unavailable')
  })

  it.each([API_URL, `${API_URL}/releases/latest`])('handles invalid JSON independently: %s', async (url) => {
    const fetch = mockFetch()
    const implementation = fetch.getMockImplementation()!
    fetch.mockImplementation(async (input, init) => input === url
      ? new Response('not JSON', { headers: { 'Content-Type': 'application/json' } })
      : implementation(input, init))
    const result = await fetchGitHubMetadata({ fetch })
    expect(result.stars).toBe(url === API_URL ? null : 42)
    expect(result.releaseStatus).toBe(url === API_URL ? 'available' : 'unavailable')
  })

  it('starts both requests in parallel with separate 8-second timeouts and GitHub headers', async () => {
    const timeout = vi.spyOn(AbortSignal, 'timeout')
    const pending: Array<(response: Response) => void> = []
    const fetch = vi.fn<typeof globalThis.fetch>().mockImplementation(() => new Promise(resolve => pending.push(resolve)))
    const result = fetchGitHubMetadata({ fetch })
    expect(fetch).toHaveBeenCalledTimes(2)
    expect(fetch.mock.calls.map(([url]) => url)).toEqual([API_URL, `${API_URL}/releases/latest`])
    expect(timeout.mock.calls).toEqual([[8_000], [8_000]])
    for (const [, init] of fetch.mock.calls) {
      expect(init?.headers).toEqual({
        Accept: 'application/vnd.github+json',
        'User-Agent': 'ScreenEstateLanding',
        'X-GitHub-Api-Version': '2022-11-28',
      })
      expect(init?.signal).toBeInstanceOf(AbortSignal)
    }
    expect(fetch.mock.calls[0]![1]?.signal).not.toBe(fetch.mock.calls[1]![1]?.signal)
    pending[0]!(Response.json({ stargazers_count: 0 }))
    pending[1]!(Response.json(release()))
    expect((await result).stars).toBe(0)
  })

  it('uses the optional server token without including it in metadata', async () => {
    const fetch = mockFetch()
    const result = await fetchGitHubMetadata({ fetch, token: 'server-only-token' })
    for (const [, init] of fetch.mock.calls) {
      expect(new Headers(init?.headers).get('Authorization')).toBe('Bearer server-only-token')
    }
    expect(JSON.stringify(result)).not.toContain('server-only-token')
  })

  it('returns explicit unavailable states when both requests time out', async () => {
    vi.useFakeTimers()
    vi.spyOn(AbortSignal, 'timeout').mockImplementation((milliseconds) => {
      const controller = new AbortController()
      setTimeout(() => controller.abort(new DOMException('Timed out', 'TimeoutError')), milliseconds)
      return controller.signal
    })
    const fetch = vi.fn<typeof globalThis.fetch>().mockImplementation((_input, init) => new Promise((_resolve, reject) => {
      init?.signal?.addEventListener('abort', () => reject(init.signal?.reason), { once: true })
    }))
    const result = fetchGitHubMetadata({ fetch })
    await vi.advanceTimersByTimeAsync(8_000)
    expect(await result).toEqual({ stars: null, release: null, releaseStatus: 'unavailable' })
  })

  it('wires the route to a fixed 15-minute non-SWR cache and server runtime token', async () => {
    const fetch = mockFetch()
    const cached = vi.fn((handler: (event: object) => Promise<unknown>, _options: { getKey: () => string }) => handler)
    const config = vi.fn(() => ({ githubToken: 'runtime-server-token' }))
    vi.stubGlobal('fetch', fetch)
    vi.stubGlobal('defineCachedEventHandler', cached)
    vi.stubGlobal('useRuntimeConfig', config)

    await import('../server/api/github.get')
    expect(cached).toHaveBeenCalledTimes(1)
    const [handler, options] = cached.mock.calls[0]!
    expect(options).toMatchObject({ name: 'github-metadata', maxAge: 900, swr: false })
    expect(options.getKey()).toBe('github-metadata')
    const event = {}
    expect(await handler(event)).toMatchObject({ stars: 42, releaseStatus: 'available' })
    expect(config).toHaveBeenCalledWith(event)
    for (const [, init] of fetch.mock.calls) {
      expect(new Headers(init?.headers).get('Authorization')).toBe('Bearer runtime-server-token')
    }
  })
})

describe('Cloudflare cache storage', () => {
  function setup() {
    const entries = new Map<string, { response: Response, expiresAt: number }>()
    const cache = {
      match: vi.fn(async (key: string) => {
        const entry = entries.get(key)
        return entry && Date.now() < entry.expiresAt ? entry.response.clone() : undefined
      }),
      put: vi.fn(async (key: string, response: Response) => {
        const ttl = Number(response.headers.get('Cache-Control')?.match(/max-age=(\d+)/)?.[1])
        entries.set(key, { response: response.clone(), expiresAt: Date.now() + ttl * 1_000 })
      }),
      delete: vi.fn(async (key: string) => entries.delete(key)),
      keys: vi.fn(() => { throw new Error('Cloudflare Cache does not support listing keys') }),
    }
    const open = vi.fn(async (_name: string) => cache)
    vi.stubGlobal('caches', { open })
    return { storage: createStorage({ driver: cloudflareCache({}) }), cache, open }
  }

  it('returns null/false on misses and safely deletes missing keys', async () => {
    const { storage, cache } = setup()
    expect(await storage.getItem('missing')).toBeNull()
    expect(await storage.hasItem('missing')).toBe(false)
    await expect(storage.removeItem('missing')).resolves.toBeUndefined()
    expect(cache.delete).toHaveBeenCalledWith('https://screen-estate.cache/missing')
  })

  it('round-trips serialized Nitro entries, reuses encoded keys, and deletes only the requested item', async () => {
    const { storage, cache, open } = setup()
    const key = 'nitro:handlers:github-metadata:githubmetadata.json'
    const url = `https://screen-estate.cache/${encodeURIComponent(key)}`
    const value = { value: { stars: 0, release: null, releaseStatus: 'unreleased' }, mtime: Date.now() }
    await storage.setItem(key, value, { ttl: 900 })
    await storage.setItem('other', '')
    expect(await storage.getItem(key)).toEqual(value)
    expect(await storage.getItem(key)).toEqual(value)
    expect(await storage.hasItem(key)).toBe(true)
    expect(await storage.hasItem('other')).toBe(true)
    expect(cache.put).toHaveBeenCalledWith(url, expect.any(Response))
    expect(cache.match).toHaveBeenCalledWith(url)
    expect(cache.put.mock.calls[0]![1].headers.get('Content-Type')).toBe('application/json')
    expect(open.mock.calls.every(args => args[0] === 'screen-estate')).toBe(true)
    await storage.removeItem(key)
    expect(cache.delete).toHaveBeenCalledWith(url)
    expect(await storage.getItem(key)).toBeNull()
    expect(await storage.hasItem(key)).toBe(false)
    expect(await storage.getItem('other')).toBe('')
  })

  it.each([undefined, 900, 30])('uses a default 900-second TTL or supplied TTL: %s', async (ttl) => {
    vi.useFakeTimers()
    const { storage, cache } = setup()
    await storage.setItem('metadata', { stars: 42 }, ttl === undefined ? undefined : { ttl })
    expect(cache.put.mock.calls[0]![1].headers.get('Cache-Control')).toBe(`public, max-age=${ttl ?? 900}`)
    await vi.advanceTimersByTimeAsync((ttl ?? 900) * 1_000 - 1)
    expect(await storage.getItem('metadata')).toEqual({ stars: 42 })
    await vi.advanceTimersByTimeAsync(1)
    expect(await storage.getItem('metadata')).toBeNull()
    expect(await storage.hasItem('metadata')).toBe(false)
  })

  it.each([0, -1, Number.NaN, Number.POSITIVE_INFINITY])('removes old values rather than caching a nonpositive or invalid TTL: %s', async (ttl) => {
    const { storage, cache } = setup()
    await storage.setItem('metadata', 'old')
    await storage.setItem('metadata', 'new', { ttl })
    expect(cache.put).toHaveBeenCalledTimes(1)
    expect(await storage.getItem('metadata')).toBeNull()
  })

  it('does not open or enumerate the cache to list keys, even when entries exist', async () => {
    const { storage, cache, open } = setup()
    await storage.setItem('metadata', 'cached')
    open.mockClear()
    expect(await storage.getKeys()).toEqual([])
    expect(await storage.getKeys('metadata')).toEqual([])
    expect(open).not.toHaveBeenCalled()
    expect(cache.keys).not.toHaveBeenCalled()
  })
})
