import { defineDriver } from 'unstorage'

interface EdgeCache {
  match(key: string): Promise<Response | undefined>
  put(key: string, value: Response): Promise<void>
  delete(key: string): Promise<boolean>
}

export default defineDriver(() => {
  const cache = () => (globalThis as typeof globalThis & {
    caches: { open(name: string): Promise<EdgeCache> }
  }).caches.open('screen-estate')
  // The Cache API requires URL keys; this address is never fetched.
  const cacheKey = (key: string) => `https://screen-estate.cache/${encodeURIComponent(key)}`

  return {
    name: 'cloudflare-cache',
    async hasItem(key) {
      return Boolean(await (await cache()).match(cacheKey(key)))
    },
    async getItem(key) {
      const response = await (await cache()).match(cacheKey(key))
      return response ? response.text() : null
    },
    async setItem(key, value, options) {
      const ttl = Math.floor(options?.ttl ?? 900)
      const store = await cache()
      const url = cacheKey(key)
      if (!Number.isFinite(ttl) || ttl <= 0) {
        await store.delete(url)
        return
      }
      await store.put(url, new Response(value, {
        headers: { 'Content-Type': 'application/json', 'Cache-Control': `public, max-age=${ttl}` },
      }))
    },
    async removeItem(key) {
      await (await cache()).delete(cacheKey(key))
    },
    getKeys: () => [],
  }
})
