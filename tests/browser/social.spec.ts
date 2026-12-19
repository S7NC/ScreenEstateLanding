import { test, expect } from '@playwright/test'
import { SOCIAL_ANIMATION_PATH, SOCIAL_POSTER_PATH } from '../../shared/site'

test('the Worker serves both social assets publicly with correct image content types', async ({ request, page }) => {
  for (const [path, contentType, magic] of [
    [SOCIAL_POSTER_PATH, 'image/png', '89504e470d0a1a0a'],
    [SOCIAL_ANIMATION_PATH, 'image/gif', '474946383961'],
  ]) {
    const response = await request.get(path!)
    expect(response.ok()).toBe(true)
    expect(response.headers()['content-type']).toContain(contentType)
    const body = await response.body()
    expect(body.subarray(0, magic!.length / 2).toString('hex')).toBe(magic)
    expect(body.length).toBeLessThan(2_000_000)
  }
  await page.goto(SOCIAL_POSTER_PATH)
  expect(await page.locator('img').evaluate((image: HTMLImageElement) => [image.naturalWidth, image.naturalHeight])).toEqual([1200, 630])
})
