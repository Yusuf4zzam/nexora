import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Link } from 'react-router-dom'
import { describe, expect, it, vi } from 'vitest'
import '@/i18n'
import { DataTable, type Column } from './DataTable'

interface Row { id: string; name: string }
const rows: Row[] = [{ id: '1', name: 'Alpha' }, { id: '2', name: 'Beta' }]

function setup() {
  const onRowClick = vi.fn<(row: Row) => void>()
  const onArchive = vi.fn<(id: string) => void>()
  const columns: Column<Row>[] = [
    { id: 'name', header: 'Name', sortKey: 'name', cell: (r) => <Link to={`/r/${r.id}`}>{r.name}</Link> },
    { id: 'note', header: 'Note', cell: (r) => <span>{`Note for ${r.name}`}</span> },
    { id: 'actions', header: 'Actions', cell: (r) => <button type="button" onClick={() => onArchive(r.id)}>{`Archive ${r.name}`}</button> },
  ]
  render(
    <MemoryRouter>
      <DataTable caption="Things" columns={columns} rows={rows} rowKey={(r) => r.id} onRowClick={onRowClick} empty={null} />
    </MemoryRouter>,
  )
  return { onRowClick, onArchive, user: userEvent.setup() }
}

describe('DataTable row activation', () => {
  it('clicking plain row content opens the row', async () => {
    const { user, onRowClick } = setup()
    await user.click(screen.getByText('Note for Beta'))
    expect(onRowClick).toHaveBeenCalledExactlyOnceWith(rows[1])
  })

  it('controls inside a row keep their own behaviour and do not also open the row', async () => {
    const { user, onRowClick, onArchive } = setup()
    await user.click(screen.getByRole('button', { name: 'Archive Alpha' }))
    expect(onArchive).toHaveBeenCalledWith('1')
    await user.click(screen.getByRole('link', { name: 'Alpha' }))
    expect(onRowClick).not.toHaveBeenCalled()
  })

  it('is operable without a pointer: Tab reaches the link then the button, Enter/Space activate them', async () => {
    const { user, onRowClick, onArchive } = setup()
    await user.tab() // Name sort button
    await user.tab() // first row link
    expect(screen.getByRole('link', { name: 'Alpha' })).toHaveFocus()
    await user.tab()
    expect(screen.getByRole('button', { name: 'Archive Alpha' })).toHaveFocus()
    await user.keyboard(' ')
    expect(onArchive).toHaveBeenCalledWith('1')
    await user.keyboard('{Enter}')
    expect(onArchive).toHaveBeenCalledTimes(2)
    expect(onRowClick).not.toHaveBeenCalled()
  })

  it('exposes the sort control as a labelled button and rows only as native table rows', () => {
    setup()
    expect(screen.getByRole('button', { name: /Sort by Name/ })).toBeInTheDocument()
    const bodyRows = screen.getAllByRole('row').slice(1)
    for (const row of bodyRows) {
      expect(row).not.toHaveAttribute('role')
      expect(row).not.toHaveAttribute('tabindex')
    }
  })
})
