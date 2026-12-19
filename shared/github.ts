export const REPOSITORY_URL = 'https://github.com/S7NC/ScreenEstate'
export const RELEASES_URL = `${REPOSITORY_URL}/releases`

export type DownloadId = 'mac-arm' | 'mac-intel' | 'windows' | 'linux-appimage' | 'linux-deb'

export interface Release {
  version: string
  url: string
  downloads: Partial<Record<DownloadId, string>>
}

export interface GitHubMetadata {
  stars: number | null
  release: Release | null
  releaseStatus: 'available' | 'unreleased' | 'unavailable'
}
