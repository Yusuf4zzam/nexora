import { afterEach, describe, expect, it, vi } from 'vitest'
import { compressImage } from './image-utils'

const drawImage = vi.fn()
const toDataURL = vi.fn(() => 'data:image/jpeg;base64,AAAA')
let canvas: { width: number; height: number; getContext: () => unknown; toDataURL: typeof toDataURL }

function stubBrowser(width: number, height: number, ctx: unknown = { drawImage }) {
  const close = vi.fn()
  vi.stubGlobal('createImageBitmap', vi.fn().mockResolvedValue({ width, height, close }))
  canvas = { width: 0, height: 0, getContext: () => ctx, toDataURL }
  vi.spyOn(document, 'createElement').mockReturnValue(canvas as unknown as HTMLElement)
  return { close }
}

afterEach(() => {
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
  drawImage.mockClear()
  toDataURL.mockClear()
})

describe('compressImage()', () => {
  it('scales large images down so the longest edge is 640px, keeping the aspect ratio', async () => {
    stubBrowser(3200, 1600)
    await compressImage(new File(['x'], 'big.png', { type: 'image/png' }))
    expect([canvas.width, canvas.height]).toEqual([640, 320])
    expect(drawImage).toHaveBeenCalledWith(expect.anything(), 0, 0, 640, 320)
  })

  it('never upscales small images', async () => {
    stubBrowser(200, 100)
    await compressImage(new File(['x'], 'small.png', { type: 'image/png' }))
    expect([canvas.width, canvas.height]).toEqual([200, 100])
  })

  it('re-encodes as JPEG, returns a data URL and releases the bitmap', async () => {
    const { close } = stubBrowser(800, 800)
    const url = await compressImage(new File(['x'], 'a.png', { type: 'image/png' }))
    expect(url).toBe('data:image/jpeg;base64,AAAA')
    expect(toDataURL).toHaveBeenCalledWith('image/jpeg', expect.any(Number))
    expect(close).toHaveBeenCalled()
  })

  it('fails loudly when the browser cannot provide a canvas context', async () => {
    stubBrowser(100, 100, null)
    await expect(compressImage(new File(['x'], 'a.png', { type: 'image/png' }))).rejects.toThrow(/canvas/i)
  })
})
