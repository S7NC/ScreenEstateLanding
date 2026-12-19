import { fetchGitHubMetadata } from '../utils/github'

export default defineCachedEventHandler(async (event) => {
  const { githubToken } = useRuntimeConfig(event)
  return fetchGitHubMetadata({ token: typeof githubToken === 'string' ? githubToken : undefined })
}, {
  name: 'github-metadata',
  getKey: () => 'github-metadata',
  maxAge: 900,
  swr: false,
})
