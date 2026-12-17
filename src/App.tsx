import { useEffect, useMemo, useRef, useState } from 'react'
import { createClient, type SupabaseClient } from '@supabase/supabase-js'
import {
  Activity, ArrowDownToLine, Check, ChevronDown, CircleHelp, Cloud, ImagePlus,
  MapPin, MoreHorizontal, Plus, Search, Settings2, ShieldCheck, Users, X
} from 'lucide-react'

type Staff = { id: string; name: string; color: string }
type Zone = { id: string; name: string; x: number; y: number; staffIds: string[]; required: number }
type BoardState = { staff: Staff[]; zones: Zone[]; image: string | null; shift: string }

const colors = ['#dbeafe', '#fce7d7', '#dcfce7', '#f3e8ff', '#fef3c7', '#ffe4e6']
const initial: BoardState = {
  shift: 'Förmiddagsrast',
  image: null,
  staff: [
    { id: 's1', name: 'Anna', color: colors[0] },
    { id: 's2', name: 'Johan', color: colors[1] },
    { id: 's3', name: 'Sara', color: colors[2] },
    { id: 's4', name: 'Erik', color: colors[3] },
    { id: 's5', name: 'Lisa', color: colors[4] },
    { id: 's6', name: 'Mikael', color: colors[5] },
  ],
  zones: [
    { id: 'z1', name: 'Fotbollsplanen', x: 23, y: 29, staffIds: ['s1'], required: 2 },
    { id: 'z2', name: 'Klätterställningen', x: 72, y: 27, staffIds: ['s2'], required: 1 },
    { id: 'z3', name: 'Sandlådan', x: 29, y: 70, staffIds: ['s3'], required: 1 },
    { id: 'z4', name: 'Skolgården', x: 72, y: 72, staffIds: [], required: 2 },
  ],
}

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL
const supabaseKey = import.meta.env.VITE_SUPABASE_ANON_KEY
const supabase: SupabaseClient | null = supabaseUrl && supabaseKey ? createClient(supabaseUrl, supabaseKey) : null

export default function App() {
  const [board, setBoard] = useState<BoardState>(() => {
    try { return { ...initial, ...JSON.parse(localStorage.getItem('rastplacering-board') || '{}') } }
    catch { return initial }
  })
  const [query, setQuery] = useState('')
  const [selectedZone, setSelectedZone] = useState<string | null>(null)
  const [newName, setNewName] = useState('')
  const [showAdd, setShowAdd] = useState(false)
  const [isAdmin, setIsAdmin] = useState(true)
  const [connected, setConnected] = useState(false)
  const [notice, setNotice] = useState('')
  const fileRef = useRef<HTMLInputElement>(null)
  const channelRef = useRef<ReturnType<NonNullable<typeof supabase>['channel']> | null>(null)
  const selected = board.zones.find(z => z.id === selectedZone)

  useEffect(() => {
    localStorage.setItem('rastplacering-board', JSON.stringify(board))
  }, [board])

  useEffect(() => {
    if (!supabase) return
    const channel = supabase.channel('rastplacering-live', { config: { broadcast: { self: false } } })
      .on('broadcast', { event: 'board-update' }, ({ payload }) => {
        if (payload?.board) setBoard(payload.board as BoardState)
      })
      .subscribe(status => setConnected(status === 'SUBSCRIBED'))
    channelRef.current = channel
    return () => { void supabase.removeChannel(channel) }
  }, [])

  const publish = (next: BoardState) => {
    setBoard(next)
    if (channelRef.current) void channelRef.current.send({ type: 'broadcast', event: 'board-update', payload: { board: next } })
  }

  const assignedIds = useMemo(() => new Set(board.zones.flatMap(z => z.staffIds)), [board.zones])
  const availableStaff = board.staff.filter(s => !assignedIds.has(s.id) && s.name.toLowerCase().includes(query.toLowerCase()))
  const unstaffed = board.zones.filter(z => z.staffIds.length < z.required).length
  const assign = (zoneId: string, staffId: string) => {
    const next = { ...board, zones: board.zones.map(z => z.id === zoneId ? { ...z, staffIds: z.staffIds.includes(staffId) ? z.staffIds : [...z.staffIds, staffId] } : z) }
    publish(next)
  }
  const removeFromZone = (zoneId: string, staffId: string) => publish({ ...board, zones: board.zones.map(z => z.id === zoneId ? { ...z, staffIds: z.staffIds.filter(id => id !== staffId) } : z) })
  const addStaff = () => {
    const name = newName.trim()
    if (!name) return
    publish({ ...board, staff: [...board.staff, { id: crypto.randomUUID(), name, color: colors[board.staff.length % colors.length] }] })
    setNewName(''); setShowAdd(false)
  }
  const addZone = () => publish({ ...board, zones: [...board.zones, { id: crypto.randomUUID(), name: 'Nytt område', x: 50, y: 50, staffIds: [], required: 1 }] })
  const onDrop = (e: React.DragEvent, zoneId: string) => {
    e.preventDefault()
    const id = e.dataTransfer.getData('staff-id')
    if (id) assign(zoneId, id)
  }
  const uploadImage = (file?: File) => {
    if (!file) return
    if (!file.type.startsWith('image/')) { setNotice('Välj en bildfil.'); return }
    const reader = new FileReader()
    reader.onload = () => publish({ ...board, image: String(reader.result) })
    reader.readAsDataURL(file)
  }
  const updateZone = (id: string, patch: Partial<Zone>) => publish({ ...board, zones: board.zones.map(z => z.id === id ? { ...z, ...patch } : z) })

  return <div className="app-shell">
    <header className="topbar">
      <a className="brand" href="#"><span className="brand-mark"><MapPin size={19}/></span><span>rast<span className="brand-light">placering</span></span></a>
      <div className="topbar-right">
        <div className={supabase ? (connected ? 'sync-pill online' : 'sync-pill') : 'sync-pill local'}><span className="sync-dot"/>{supabase ? (connected ? 'Synkad live' : 'Ansluter…') : 'Lokal förhandsvisning'}</div>
        <button className="avatar" title="Profil">E</button>
      </div>
    </header>

    <main className="main">
      <section className="page-heading">
        <div><div className="eyebrow">PERSONAL & TRYGGHET</div><h1>Rastplacering</h1><p>En tydlig överblick över vem som ansvarar för vilken del av skolgården.</p></div>
        <div className="heading-actions"><button className="button secondary" onClick={() => setIsAdmin(v => !v)}><ShieldCheck size={16}/>{isAdmin ? 'Planeringsläge' : 'Visningsläge'}<ChevronDown size={14}/></button><button className="button primary" onClick={() => setNotice('Publiceringsflöde kopplas på när vi ansluter skolans databas.')}><Check size={16}/> Publicera ändringar</button></div>
      </section>

      <section className="toolbar">
        <div className="shift-tabs">{['Förmiddagsrast', 'Lunchrast', 'Eftermiddagsrast'].map(s => <button key={s} className={board.shift === s ? 'shift-tab active' : 'shift-tab'} onClick={() => publish({ ...board, shift: s })}>{s}</button>)}</div>
        <div className="toolbar-meta"><span className="date-label">Idag · Onsdag</span><button className="icon-button" title="Inställningar"><Settings2 size={17}/></button><button className="icon-button" title="Fler alternativ"><MoreHorizontal size={19}/></button></div>
      </section>

      <section className="stats-row">
        <div className="stat-card"><span className="stat-icon blue"><Users size={17}/></span><div><strong>{board.staff.length}</strong><span>Personal</span></div></div>
        <div className="stat-card"><span className="stat-icon green"><MapPin size={17}/></span><div><strong>{board.zones.length - unstaffed}/{board.zones.length}</strong><span>Områden bemannade</span></div></div>
        <div className="stat-card"><span className={unstaffed ? 'stat-icon amber' : 'stat-icon green'}><Activity size={17}/></span><div><strong>{unstaffed}</strong><span>Behöver bemanning</span></div></div>
        <div className="stats-spacer"/><span className="updated-label"><span className="tiny-live"/> Uppdateras automatiskt</span>
      </section>

      <div className="workspace">
        <aside className="staff-panel">
          <div className="panel-title"><div><h2>Personal</h2><p>Dra ett namn till ett område</p></div><button className="add-icon" onClick={() => setShowAdd(v => !v)} title="Lägg till personal"><Plus size={18}/></button></div>
          <div className="search-box"><Search size={16}/><input value={query} onChange={e => setQuery(e.target.value)} placeholder="Sök personal…"/></div>
          <div className="staff-section-label">EJ PLACERADE <span>{availableStaff.length}</span></div>
          <div className="staff-list">
            {availableStaff.map(person => <div key={person.id} className="staff-chip" draggable onDragStart={e => e.dataTransfer.setData('staff-id', person.id)} onClick={() => { if (selectedZone) assign(selectedZone, person.id); else setNotice('Välj först ett område på kartan.') }}>
              <span className="person-avatar" style={{ background: person.color }}>{person.name.slice(0,1).toUpperCase()}</span><span className="person-name">{person.name}</span><span className="drag-dots">⠿</span>
            </div>)}
            {availableStaff.length === 0 && <div className="empty-note">{query ? 'Ingen personal hittades.' : 'Alla är placerade 🎉'}</div>}
          </div>
          {showAdd && <form className="add-person" onSubmit={e => { e.preventDefault(); addStaff() }}><input autoFocus value={newName} onChange={e => setNewName(e.target.value)} placeholder="Namn på personal"/><button className="button primary small" type="submit">Lägg till</button></form>}
          <div className="staff-foot"><span className="mini-check"><Check size={12}/></span> Klicka på ett område för att välja personal</div>
        </aside>

        <section className="map-panel">
          <div className="map-heading"><div><h2>Skolgården</h2><p>Välj ett område eller dra personal hit</p></div><div className="map-actions"><button className="button secondary small" onClick={() => fileRef.current?.click()}><ImagePlus size={15}/> Byt bakgrund</button><input ref={fileRef} type="file" accept="image/*" hidden onChange={e => uploadImage(e.target.files?.[0])}/><button className="icon-button" onClick={addZone} title="Lägg till område"><Plus size={18}/></button></div></div>
          <div className={board.image ? 'yard-map has-image' : 'yard-map'} style={board.image ? { backgroundImage: `linear-gradient(rgba(247,249,246,.13),rgba(247,249,246,.13)), url("${board.image}")` } : undefined} onDragOver={e => e.preventDefault()}>
            {!board.image && <div className="map-placeholder"><div className="placeholder-top"><span className="school-building">SKOLBYGGNAD</span><span className="tree">🌳</span><span className="tree">🌳</span></div><div className="yard-court"><span>FOTBOLLSPLAN</span><div className="court-circle"/></div><div className="play-zone"><span className="play-icon">🛝</span><small>LEK & RÖRELSE</small></div><div className="sand-zone">SANDLÅDA <span>▧</span></div><div className="path path-one"/><div className="path path-two"/><div className="tree tree-bottom">🌳</div><div className="bench">▰</div><div className="map-hint"><ImagePlus size={15}/> Ladda upp ett foto av er skolgård för att börja</div></div>}
            {board.zones.map(zone => <div key={zone.id} className={selectedZone === zone.id ? 'zone-pin selected' : 'zone-pin'} style={{ left: `${zone.x}%`, top: `${zone.y}%` }} onDragOver={e => e.preventDefault()} onDrop={e => onDrop(e, zone.id)} onClick={() => setSelectedZone(zone.id)}>
              <div className="pin-card"><span className="pin-dot"/><strong>{zone.name}</strong><span className="pin-count">{zone.staffIds.length}/{zone.required}</span></div>
              <div className="pin-people">{zone.staffIds.map(id => { const p = board.staff.find(s => s.id === id); return p ? <span key={id} className="pin-person" style={{ background: p.color }} title={p.name}>{p.name}</span> : null })}</div>
            </div>)}
            <div className="map-compass">N ↑</div>
          </div>
          <div className="map-legend"><span><i className="legend-dot green-dot"/> Bemannat</span><span><i className="legend-dot orange-dot"/> Behöver personal</span><span><i className="legend-dot blue-dot"/> Markerat område</span><span className="map-scale">Skolgård · Översikt</span></div>
        </section>

        <aside className="detail-panel">
          {selected ? <><div className="detail-header"><div><span className="eyebrow">OMRÅDE</span><h2>{selected.name}</h2></div><button className="icon-button" onClick={() => setSelectedZone(null)}><X size={17}/></button></div>
            <label className="field-label">Områdets namn</label><input className="field-input" value={selected.name} onChange={e => updateZone(selected.id, { name: e.target.value })}/>
            <div className="detail-subhead"><span>Ansvarig personal</span><span>{selected.staffIds.length} av {selected.required}</span></div>
            <div className="assigned-list">{selected.staffIds.map(id => { const p = board.staff.find(s => s.id === id); return p ? <div className="assigned-person" key={id}><span className="person-avatar" style={{ background: p.color }}>{p.name[0]}</span><span>{p.name}</span><button onClick={() => removeFromZone(selected.id, id)} title="Ta bort"><X size={15}/></button></div> : null })}{selected.staffIds.length === 0 && <p className="empty-note">Ingen personal tilldelad ännu.</p>}</div>
            <label className="field-label">Lägg till personal</label><div className="select-staff">{board.staff.filter(p => !selected.staffIds.includes(p.id)).map(p => <button key={p.id} onClick={() => assign(selected.id, p.id)}><span className="person-avatar tiny" style={{ background: p.color }}>{p.name[0]}</span>{p.name}<Plus size={14}/></button>)}</div>
            <label className="field-label">Rekommenderad bemanning</label><div className="stepper"><button onClick={() => updateZone(selected.id, { required: Math.max(1, selected.required - 1) })}>−</button><strong>{selected.required} personer</strong><button onClick={() => updateZone(selected.id, { required: selected.required + 1 })}>+</button></div>
            <button className="text-button danger" onClick={() => { publish({ ...board, zones: board.zones.filter(z => z.id !== selected.id) }); setSelectedZone(null) }}>Ta bort området</button>
          </> : <div className="detail-empty"><div className="detail-empty-icon"><MapPin size={21}/></div><h3>Välj ett område</h3><p>Klicka på ett område på kartan för att se och ändra bemanningen.</p><button className="button secondary small" onClick={addZone}><Plus size={15}/> Lägg till område</button></div>}
        </aside>
      </div>
      <footer className="footer"><span>Rastplacering <span className="footer-muted">· En tryggare rast tillsammans</span></span><span><CircleHelp size={14}/> Hjälp & instruktioner</span></footer>
    </main>
    {notice && <div className="toast" role="status">{notice}<button onClick={() => setNotice('')}><X size={15}/></button></div>}
  </div>
}
