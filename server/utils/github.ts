import { RELEASES_URL, type DownloadId, type GitHubMetadata, type Release } from '../../shared/github'

const API_URL = 'https://api.github.com/repos/S7NC/ScreenEstate'

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function downloadId(name: string): DownloadId | null {
  const tokens = name.toLowerCase().replace(/x86[_-]64/g, 'x64').split(/[\s._-]+/)
  const arm = tokens.includes('arm64') || tokens.includes('aarch64')
  const x64 = tokens.includes('x64') || tokens.includes('amd64')
  const unsupported = tokens.some(token => /^(?:arm(?:v\d+l?|32|hf)?|aarch32|x86|i[3-6]86|ia32|universal2?|riscv\d+|ppc\w*|s390x|loongarch\d+)$/.test(token))

  // Require exactly one supported architecture, never an ambiguous or universal build.
  if (arm === x64 || unsupported) return null
  if (/\.dmg$/i.test(name)) return arm ? 'mac-arm' : 'mac-intel'
  if (!x64) return null
  if (/-setup\.exe$/i.test(name)) return 'windows'
  if (/\.appimage$/i.test(name)) return 'linux-appimage'
  if (/\.deb$/i.test(name)) return 'linux-deb'
  return null
}

function downloadUrl(value: unknown): string | null {
  if (typeof value !== 'string') return null

  try {
    const url = new URL(value)
    // Check decoded traversal too, not just the raw repository path prefix.
    if (
      url.origin !== 'https://github.com'
      || url.username || url.password || url.search || url.hash
      || !/^\/S7NC\/ScreenEstate\/releases\/download\/[^/]+\/[^/]+$/.test(url.pathname)
      || /(?:^|\/)\.{1,2}(?:\/|$)|[\\\u0000-\u001f\u007f]/.test(decodeURIComponent(url.pathname))
    ) return null

    return url.href
  } catch {
    return null
  }
}

export async function fetchGitHubMetadata({
  fetch: fetcher = globalThis.fetch,
  token,
}: {
  fetch?: typeof globalThis.fetch
  token?: string
} = {}): Promise<GitHubMetadata> {
  const headers: Record<string, string> = {
    Accept: 'application/vnd.github+json',
    'User-Agent': 'ScreenEstateLanding',
    'X-GitHub-Api-Version': '2022-11-28',
  }
  if (token) headers.Authorization = `Bearer ${token}`

  async function request(path: string): Promise<Response> {
    return fetcher(`${API_URL}${path}`, { headers, signal: AbortSignal.timeout(8_000) })
  }

  const [stars, release] = await Promise.allSettled([
    request('').then(async (response) => {
      if (!response.ok) throw new Error('GitHub repository request failed')
      const data: unknown = await response.json()
      if (!isRecord(data) || typeof data.stargazers_count !== 'number' || !Number.isSafeInteger(data.stargazers_count) || data.stargazers_count < 0) {
        throw new Error('Invalid GitHub repository response')
      }
      return data.stargazers_count
    }),
    request('/releases/latest').then(async (response): Promise<Pick<GitHubMetadata, 'release' | 'releaseStatus'>> => {
      if (response.status === 404) return { release: null, releaseStatus: 'unreleased' }
      if (!response.ok) throw new Error('GitHub release request failed')
      const data: unknown = await response.json()
      if (
        !isRecord(data)
        || typeof data.tag_name !== 'string' || !data.tag_name.trim()
        || data.draft !== false || data.prerelease !== false
        || typeof data.published_at !== 'string' || !Number.isFinite(Date.parse(data.published_at))
        || !Array.isArray(data.assets)
      ) throw new Error('Invalid GitHub release response')

      const result: Release = {
        version: data.tag_name,
        url: `${RELEASES_URL}/tag/${encodeURIComponent(data.tag_name)}`,
        downloads: {},
      }
      for (const asset of data.assets) {
        if (!isRecord(asset) || typeof asset.name !== 'string') continue
        const id = downloadId(asset.name)
        const url = downloadUrl(asset.browser_download_url)
        if (id && url) result.downloads[id] ??= url
      }
      return { release: result, releaseStatus: 'available' }
    }),
  ])

  return {
    stars: stars.status === 'fulfilled' ? stars.value : null,
    ...(release.status === 'fulfilled'
      ? release.value
      : { release: null, releaseStatus: 'unavailable' as const }),
  }
}
