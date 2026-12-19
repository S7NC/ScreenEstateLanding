import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { decompressFrame, parseGIF } from 'gifuct-js'
import { DURATION_MS, FRAME_COUNT, HEIGHT, WIDTH, inspectGif, renderFrame, scene } from '../scripts/generate-social.mjs'
import { SITE_URL, SOCIAL_ANIMATION_PATH, SOCIAL_POSTER_PATH } from '../shared/site'

const png = readFileSync(new URL(`../public${SOCIAL_POSTER_PATH}`, import.meta.url))
const gif = readFileSync(new URL(`../public${SOCIAL_ANIMATION_PATH}`, import.meta.url))

describe('social preview artwork', () => {
  it('uses versioned public assets on the production HTTPS origin', () => {
    expect(SITE_URL).toBe('https://screenestate.com')
    expect(SOCIAL_POSTER_PATH).toMatch(/^\/social\/screen-estate-v\d+\.png$/)
    expect(SOCIAL_ANIMATION_PATH).toMatch(/^\/social\/screen-estate-v\d+\.gif$/)
  })

  it('provides a full-resolution PNG poster within a small file budget', () => {
    expect(png.subarray(0, 8).toString('hex')).toBe('89504e470d0a1a0a')
    expect([png.readUInt32BE(16), png.readUInt32BE(20)]).toEqual([1200, 630])
    expect(png.byteLength).toBeLessThan(350_000)
    expect(png.equals(Buffer.from(renderFrame(0).asPng()))).toBe(true)
  })

  it('provides a six-second, sixty-frame, infinitely looping GIF under 2 MB', () => {
    expect(inspectGif(gif)).toEqual({ width: WIDTH, height: HEIGHT, frames: FRAME_COUNT, durationMs: DURATION_MS, repeat: 0 })
    expect([WIDTH, HEIGHT, FRAME_COUNT, DURATION_MS]).toEqual([1200, 630, 60, 6000])
    expect(gif.byteLength).toBeLessThan(2_000_000)
  })

  it('keeps the first frame complete, includes motion, and holds cleanly across the loop', () => {
    expect(scene(0)).toBe(scene(7))
    expect(scene(0)).toBe(scene(59))
    expect(scene(30)).not.toBe(scene(0))
    expect(scene(0)).toContain('screenestate.com')
    expect(scene(0)).not.toMatch(/(?:href|src)="https?:|@import|<script/)
    expect(scene(0)).toContain('fill="#f0e9d8"')
    expect(() => scene(-1)).toThrow(RangeError)
    expect(() => scene(60)).toThrow(RangeError)
  })

  it('independently decodes visible motion without disposal artifacts at the loop seam', () => {
    const parsed = parseGIF(gif.buffer.slice(gif.byteOffset, gif.byteOffset + gif.byteLength))
    const canvas = new Uint8Array(WIDTH * HEIGHT * 4)
    let first: Uint8Array | undefined
    let sawMotion = false
    for (const encoded of parsed.frames) {
      if (!encoded.image) continue
      const frame = decompressFrame(encoded, parsed.gct, true)
      expect(frame.disposalType).toBe(1)
      expect(frame.dims).toEqual({ top: 0, left: 0, width: WIDTH, height: HEIGHT })
      const patch = frame.patch!
      for (let pixel = 0; pixel < patch.length; pixel += 4) {
        if (patch[pixel + 3] === 0) continue
        canvas[pixel] = patch[pixel]!
        canvas[pixel + 1] = patch[pixel + 1]!
        canvas[pixel + 2] = patch[pixel + 2]!
        canvas[pixel + 3] = 255
      }
      if (!first) first = canvas.slice()
      else if (!Buffer.from(canvas.buffer).equals(first)) sawMotion = true
    }
    expect(sawMotion).toBe(true)
    expect(Buffer.from(canvas).equals(first!)).toBe(true)
    expect(first!.filter((_, index) => index % 4 === 3).every(alpha => alpha === 255)).toBe(true)
  })
})
