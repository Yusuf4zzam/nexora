import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useState } from 'react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import '@/i18n'
import { MAX_UPLOAD_BYTES } from '../image-utils'
import { ImageManager } from './ImageManager'

const toast = vi.hoisted(() => ({ error: vi.fn(), success: vi.fn() }))
vi.mock('sonner', () => ({ toast }))

const compressImage = vi.hoisted(() => vi.fn())
vi.mock('../image-utils', async (importOriginal) => ({ ...(await importOriginal<typeof import('../image-utils')>()), compressImage }))

function Harness({ initial = [], max, onChange }: { initial?: string[]; max?: number; onChange?: (v: string[]) => void }) {
  const [value, setValue] = useState(initial)
  return <ImageManager value={value} max={max} onChange={(v) => { setValue(v); onChange?.(v) }} />
}

const file = (name: string, type: string, size = 1024) => {
  const f = new File(['x'], name, { type })
  Object.defineProperty(f, 'size', { value: size })
  return f
}
const upload = (...files: File[]) => userEvent.setup({ applyAccept: false }).upload(screen.getByLabelText('Upload product images'), files)

beforeEach(() => {
  toast.error.mockReset()
  compressImage.mockReset()
  compressImage.mockImplementation((f: File) => Promise.resolve(`data:image/jpeg;base64,${f.name}`))
})

describe('ImageManager', () => {
  it('adds compressed images and reports the new list to the form', async () => {
    const onChange = vi.fn()
    render(<Harness onChange={onChange} />)
    await upload(file('a.png', 'image/png'), file('b.jpg', 'image/jpeg'))
    await waitFor(() => expect(onChange).toHaveBeenCalledTimes(1))
    expect(onChange).toHaveBeenCalledWith(['data:image/jpeg;base64,a.png', 'data:image/jpeg;base64,b.jpg'])
    expect(toast.error).not.toHaveBeenCalled()
  })

  it('rejects unsupported types and oversized files with a message naming the file, but keeps the valid ones', async () => {
    const onChange = vi.fn()
    render(<Harness onChange={onChange} />)
    await upload(file('notes.pdf', 'application/pdf'), file('huge.png', 'image/png', MAX_UPLOAD_BYTES + 1), file('ok.webp', 'image/webp'))
    await waitFor(() => expect(onChange).toHaveBeenCalledWith(['data:image/jpeg;base64,ok.webp']))
    expect(toast.error).toHaveBeenCalledWith('“notes.pdf” isn\'t a supported image type.')
    expect(toast.error).toHaveBeenCalledWith('“huge.png” is larger than 8 MB.')
    expect(compressImage).toHaveBeenCalledTimes(1)
  })

  it('does not lose the other images in a batch when one fails to decode', async () => {
    compressImage.mockImplementation((f: File) => (f.name === 'broken.png' ? Promise.reject(new Error('bad')) : Promise.resolve(`data:${f.name}`)))
    const onChange = vi.fn()
    render(<Harness onChange={onChange} />)
    await upload(file('one.png', 'image/png'), file('broken.png', 'image/png'), file('two.png', 'image/png'))
    await waitFor(() => expect(onChange).toHaveBeenCalledWith(['data:one.png', 'data:two.png']))
    expect(toast.error).toHaveBeenCalledWith("Couldn't process that image.")
  })

  it('stops at the maximum and says so', async () => {
    const onChange = vi.fn()
    render(<Harness initial={['data:1', 'data:2']} max={3} onChange={onChange} />)
    await upload(file('a.png', 'image/png'), file('b.png', 'image/png'))
    await waitFor(() => expect(onChange).toHaveBeenCalledWith(['data:1', 'data:2', 'data:image/jpeg;base64,a.png']))
    expect(toast.error).toHaveBeenCalledTimes(1)
    expect(compressImage).toHaveBeenCalledTimes(1)
    // At the limit the add tile disappears.
    await waitFor(() => expect(screen.queryByRole('button', { name: 'Add image' })).not.toBeInTheDocument())
  })

  it('shows a busy state while images are processed and blocks a second pick', async () => {
    let finish!: (v: string) => void
    compressImage.mockReturnValue(new Promise<string>((r) => { finish = r }))
    render(<Harness />)
    await upload(file('slow.png', 'image/png'))
    const add = await screen.findByRole('button', { name: /Processing/ })
    expect(add).toBeDisabled()
    finish('data:done')
    await waitFor(() => expect(screen.getByRole('button', { name: 'Add image' })).toBeEnabled())
  })

  it('makes an image primary and removes images', async () => {
    const user = userEvent.setup()
    const onChange = vi.fn()
    render(<Harness initial={['data:a', 'data:b', 'data:c']} onChange={onChange} />)
    expect(screen.getByText('Primary')).toBeInTheDocument()

    await user.click(screen.getAllByRole('button', { name: 'Make primary image' })[1]!) // image 3
    expect(onChange).toHaveBeenLastCalledWith(['data:c', 'data:a', 'data:b'])

    await user.click(screen.getByRole('button', { name: 'Remove image 2' }))
    expect(onChange).toHaveBeenLastCalledWith(['data:c', 'data:b'])
  })
})
