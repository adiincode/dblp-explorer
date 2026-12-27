import { useEffect, useState } from 'react'
import { TypeMark } from '../components/Lists'
import { Choice, Empty, Name, PageHeader, Section } from '../components/Page'
import { BOARD_EVENT, clearBoard, readBoard, removeBoardItem, type BoardItem, type BoardItemType } from '../lib/researchBoard'

const GROUPS: { type: BoardItemType; label: string }[] = [
  { type: 'paper', label: 'Papers' }, { type: 'researcher', label: 'Researchers' }, { type: 'venue', label: 'Venues' }, { type: 'topic', label: 'Topics' },
]

export default function ResearchBoard() {
  const [items, setItems] = useState<BoardItem[]>(readBoard)
  const [filter, setFilter] = useState<'all' | BoardItemType>('all')

  useEffect(() => {
    const refresh = () => setItems(readBoard())
    window.addEventListener(BOARD_EVENT, refresh)
    return () => window.removeEventListener(BOARD_EVENT, refresh)
  }, [])

  const groups = GROUPS.map(g => ({ ...g, items: items.filter(i => i.type === g.type) })).filter(g => g.items.length)
  const shown = filter !== 'all' && groups.some(g => g.type === filter) ? groups.filter(g => g.type === filter) : groups

  return (
    <>
      <PageHeader title="Research board" note="Records you saved. They are kept until you close this browser tab.">
        {items.length > 0 && <button type="button" onClick={() => downloadCsv(items)}>Download CSV</button>}{items.length > 0 && <button type="button" onClick={clearBoard}>Clear board</button>}
      </PageHeader>
      {!items.length && (
        <Empty>
          <p>Nothing saved yet. Open a paper, researcher, venue or topic and choose “Save to board”.</p>
          <a className="button" href="/papers">Browse papers</a>
        </Empty>
      )}
      {groups.length > 1 && <div className="view-choice"><Choice label="Show" value={filter} onChange={setFilter} options={[{ value: 'all', label: 'All' }, ...groups.map(g => ({ value: g.type, label: g.label }))]} /></div>}
      {shown.map(g => (
        <Section key={g.type} title={g.label}>
          <ul className="board">
            {g.items.map(item => (
              <li key={item.key}>
                {item.type === 'paper' && <TypeMark type={item.recordType} />}
                <div><a className={item.type === 'paper' ? 'record-title' : undefined} href={item.href}><Name>{item.title}</Name></a>{item.subtitle && <p className="note">{item.subtitle}</p>}</div>
                <button type="button" className="plain" aria-label={`Remove ${item.title}`} onClick={() => { removeBoardItem(item.key); document.getElementById('page-content')?.focus({ preventScroll: true }) }}>Remove</button>
              </li>
            ))}
          </ul>
        </Section>
      ))}
    </>
  )
}
function csvCell(value: string | undefined) {
  const text = value ?? ''
  return /[",\n]/.test(text) ? `"${text.replaceAll('"', '""')}"` : text
}

function downloadCsv(items: BoardItem[]) {
  const rows: (string | undefined)[][] = [
    ['type', 'title', 'subtitle', 'record_type', 'href', 'added_at'],
    ...items.map((item) => [
      item.type,
      item.title,
      item.subtitle,
      item.recordType,
      item.href,
      new Date(item.addedAt).toISOString(),
    ]),
  ]
  const csv = rows.map((row) => row.map(csvCell).join(',')).join('\n')
  const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv' }))
  const link = document.createElement('a')
  link.href = url
  link.download = 'research-board.csv'
  link.click()
  URL.revokeObjectURL(url)
}

