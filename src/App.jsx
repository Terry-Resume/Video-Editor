import { useState } from 'react'
import { useCollection } from '../studio/react.jsx'
import { shortDay, toolUrl, uid } from '../studio/index.js'
import { PLATFORMS, SAMPLE, clock, makePlan } from './plan.js'

const EMPTY = { title: '', about: '', transcript: '', platforms: ['youtube', 'tiktok'], contentId: null }
const VIEWS = { edit: 'Edit', chapters: 'Chapters', clips: 'Clips', publish: 'Publish', captions: 'Captions' }

function Copy({ text, label = 'Copy' }) {
  const [done, setDone] = useState(false)
  return <button type="button" onClick={() => navigator.clipboard.writeText(text).then(() => { setDone(true); setTimeout(() => setDone(false), 1800) })}>{done ? 'Copied' : label}</button>
}
function download(name, text) {
  const a = document.createElement('a')
  a.href = URL.createObjectURL(new Blob([text], { type: 'text/plain' }))
  a.download = name
  a.click()
  URL.revokeObjectURL(a.href)
}

function Setup({ onPlan, inEditing, first }) {
  // A first visit opens on the sample devlog, so the plan is one click away.
  const [form, setForm] = useState(() => (first ? { ...EMPTY, ...SAMPLE } : EMPTY))
  const set = patch => setForm(f => ({ ...f, ...patch }))
  const toggle = id => set({ platforms: form.platforms.includes(id) ? form.platforms.filter(p => p !== id) : [...form.platforms, id] })
  return (
    <form className="setup" onSubmit={e => { e.preventDefault(); onPlan(form) }}>
      <div className="row">
        {form.transcript === SAMPLE.transcript
          ? <><span className="hint">The sample devlog is filled in. Press Plan the edit, or paste your own.</span><button type="button" onClick={() => setForm({ ...EMPTY, platforms: form.platforms })}>Clear the form</button></>
          : <button type="button" onClick={() => set(SAMPLE)}>Use the sample devlog</button>}
        {inEditing.length > 0 && <label className="inline">Or pick from Social<select value={form.contentId ?? ''} onChange={e => { const c = inEditing.find(i => i.id === e.target.value); set(c ? { contentId: c.id, title: c.title, about: c.notes || c.title } : { contentId: null }) }}><option value="">In editing now</option>{inEditing.map(c => <option key={c.id} value={c.id}>{c.title}</option>)}</select></label>}
      </div>
      <label>Working title<input required value={form.title} onChange={e => set({ title: e.target.value })} /></label>
      <label>What the video is about<input required value={form.about} onChange={e => set({ about: e.target.value })} /></label>
      <label>Transcript<span>Put a time at the start of each line, such as [01:15]. Lines without one are spaced by reading speed.</span><textarea required rows={10} value={form.transcript} onChange={e => set({ transcript: e.target.value })} /></label>
      <fieldset><legend>Where it will be posted</legend>{Object.entries(PLATFORMS).map(([id, p]) => <label key={id} className="inline"><input type="checkbox" checked={form.platforms.includes(id)} onChange={() => toggle(id)} />{p.label}, {p.shape}</label>)}</fieldset>
      <div><button className="pri" disabled={!form.platforms.length}>Plan the edit</button></div>
    </form>
  )
}

function Timeline({ scenes, duration }) {
  return (
    <div className="timeline" role="img" aria-label={`${scenes.length} scenes: ${scenes.filter(s => s.action === 'Keep').length} to keep, ${scenes.filter(s => s.action === 'Trim').length} to trim, ${scenes.filter(s => s.action === 'Cut').length} to cut`}>
      {scenes.map(s => <i key={s.start} className={s.action.toLowerCase()} style={{ flexGrow: Math.max(0.02, (s.end - s.start) / duration) }}><span>{s.action}</span></i>)}
    </div>
  )
}

function Plan({ video, onSend, onBack, onDelete }) {
  const [view, setView] = useState('edit')
  const { plan } = video
  return (
    <>
      <button type="button" className="back" onClick={onBack}>All videos</button>
      <header>
        <h1>{video.title}</h1>
        <p>{plan.duration ? `${clock(plan.duration)} of footage, about ${clock(plan.target)} after the edit. ` : ''}Planned from the transcript. It has not seen the footage.</p>
        <div className="row">
          {video.sentAt ? <a className="button" href={toolUrl('social')}>Open in Social</a> : <button type="button" className="pri" onClick={onSend}>Send to Social</button>}
          <button type="button" onClick={onDelete}>Delete plan</button>
        </div>
      </header>
      {plan.scenes.length > 0 && <Timeline scenes={plan.scenes} duration={plan.duration} />}
      <nav aria-label="Plan">{Object.entries(VIEWS).map(([k, l]) => <button key={k} aria-current={view === k ? 'page' : undefined} onClick={() => setView(k)}>{l}</button>)}</nav>
      {view === 'edit' && (
        <div className="split">
          <ol className="scenes">{plan.scenes.map(s => <li key={s.start}><time>{clock(s.start)}</time><div><b>{s.title}</b><p>{s.note}</p></div><span className={`tag ${s.action.toLowerCase()}`}>{s.action}</span></li>)}</ol>
          <aside><h2>Editor’s notes</h2>{plan.notes.map(n => <p key={n}>{n}</p>)}</aside>
        </div>
      )}
      {view === 'chapters' && <section><ol className="scenes">{plan.chapters.map(c => <li key={c.at}><time>{c.at}</time><b>{c.title}</b></li>)}</ol><Copy label="Copy chapters" text={plan.chapters.map(c => `${c.at} ${c.title}`).join('\n')} /></section>}
      {view === 'clips' && (plan.clips.length ? <ol className="scenes">{plan.clips.map(c => <li key={c.start}><time>{clock(c.start)}</time><div><b>“{c.hook}”</b><p>{c.why} Cut from {clock(c.start)} to {clock(c.end)}.</p></div><Copy label="Copy hook" text={c.hook} /></li>)}</ol> : <p>No line stands alone well enough for a short. Try a transcript with more specific moments.</p>)}
      {view === 'publish' && (
        <div className="publish">
          <section><h2>Titles</h2>{plan.titles.map(t => <div key={t} className="line"><span>{t}</span><Copy text={t} /></div>)}</section>
          <section><h2>Description</h2><pre>{plan.description}</pre><Copy label="Copy description" text={plan.description} /></section>
          <section><h2>Thumbnails</h2><div className="thumbs">{plan.thumbnails.map((t, i) => <figure key={t.name} className={`t${i}`}><div>{t.text}</div><figcaption><b>{t.name}</b>{t.note}</figcaption></figure>)}</div></section>
          <section><h2>Each platform</h2>{plan.platforms.map(p => <div key={p.id} className="platform"><h3>{p.label}, {p.shape}, {p.length}</h3><p>Open with “{p.hook}”</p><p>{p.cut} {p.captions}</p><p>End on: {p.cta}</p></div>)}</section>
        </div>
      )}
      {view === 'captions' && (plan.srt ? <section><div className="row"><button type="button" className="pri" onClick={() => download('captions.srt', plan.srt)}>Download captions</button><Copy text={plan.srt} /></div><pre className="srt">{plan.srt}</pre></section> : <p>Add a transcript to get captions.</p>)}
    </>
  )
}

export default function App() {
  const [videos, setVideos] = useCollection('videos')
  const [content, setContent] = useCollection('content')
  const [open, setOpen] = useState(null)
  const video = videos.find(v => v.id === open)

  const plan = form => {
    const next = { id: uid('vid'), title: form.title.trim(), contentId: form.contentId, createdAt: new Date().toISOString(), sentAt: null, plan: makePlan(form) }
    setVideos(all => [next, ...all], `Planned the edit for “${next.title}”`)
    setOpen(next.id)
  }
  const send = () => {
    const platforms = video.plan.platforms.map(p => p.id)
    const hook = video.plan.platforms[0]?.hook
    const known = content.some(c => c.id === video.contentId)
    setContent(
      all => known ? all.map(c => (c.id === video.contentId ? { ...c, status: 'needs_post', platforms, notes: `Open with: ${hook}` } : c))
        : [{ id: uid('cms'), title: video.title, type: 'Video', status: 'needs_post', platforms, assignee: 'Priya Venkataraman', due: shortDay(3), notes: `Open with: ${hook}`, tags: video.plan.tags.slice(0, 2) }, ...all],
      `“${video.title}” is ready to post`,
    )
    setVideos(all => all.map(v => (v.id === video.id ? { ...v, sentAt: new Date().toISOString() } : v)))
  }
  const remove = () => { if (window.confirm(`Delete the plan for “${video.title}”?`)) { setVideos(all => all.filter(v => v.id !== video.id), `Deleted the plan for “${video.title}”`); setOpen(null) } }

  return (
    <div className="page">
      {video ? <Plan key={video.id} video={video} onSend={send} onBack={() => setOpen(null)} onDelete={remove} /> : (
        <>
          <header><h1>Plan a video edit</h1><p>Paste a transcript and get cuts, chapters, clips, titles and captions. The plan follows editing rules and reads text only.</p></header>
          {videos.length > 0 && <section className="library"><h2>Your videos</h2>{videos.map(v => <button key={v.id} onClick={() => setOpen(v.id)}><b>{v.title}</b><span>{v.sentAt ? 'In Social, ready to post' : 'Not sent yet'}</span></button>)}</section>}
          <Setup onPlan={plan} first={videos.length === 0} inEditing={content.filter(c => c.status === 'editing')} />
        </>
      )}
    </div>
  )
}
