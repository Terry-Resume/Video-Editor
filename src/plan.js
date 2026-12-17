// Builds an edit plan from a description and a timestamped transcript.
//
// The published site has no server to hold a model key, so the plan follows
// written editing rules. It works from text only and never sees the footage.

export const PLATFORMS = {
  youtube: { label: 'YouTube', shape: '16:9', length: '8 to 12 minutes', cut: 'Let sections breathe, and overlap sound across cuts.', captions: 'Upload the caption file below.', cta: 'Subscribe for the next devlog.' },
  tiktok: { label: 'TikTok', shape: '9:16', length: '20 to 45 seconds', cut: 'One idea per shot. Cut on movement.', captions: 'Burned in, two lines at most, above the bottom fifth.', cta: 'Follow to see it finished.' },
  instagram: { label: 'Instagram', shape: '9:16', length: '15 to 30 seconds', cut: 'Open on the finished result, then show how.', captions: 'Burned in, and check the 4:5 crop for the grid.', cta: 'Save this for your own project.' },
}

const toSeconds = t => t.split(':').map(Number).reduce((total, n) => total * 60 + n, 0)
export const clock = s => { const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), x = Math.floor(s % 60); return `${h ? `${h}:${String(m).padStart(2, '0')}` : m}:${String(x).padStart(2, '0')}` }

/** Reads lines such as "[01:15] Here is the trick". Text without times is spaced by reading speed. */
export function parseTranscript(text) {
  const lines = text.split('\n').map(l => l.trim()).filter(Boolean)
  let at = 0
  const rows = lines.map(line => {
    const m = /^\[?(\d{1,2}(?::\d{2}){1,2})\]?\s*[-–]?\s*(.*)$/.exec(line)
    if (m) at = toSeconds(m[1])
    const row = { start: at, text: m ? m[2] : line, timed: !!m }
    at += Math.max(2, Math.round(row.text.split(/\s+/).length / 2.6))
    return row
  }).filter(r => r.text)
  return rows.map((r, i) => ({ ...r, end: rows[i + 1] ? Math.max(r.start + 1, rows[i + 1].start) : r.start + Math.max(3, Math.round(r.text.split(/\s+/).length / 2.6)) }))
}

const FILLER = /\b(um+|uh+|you know|sort of|kind of|anyway|as i said|sorry|hang on|let me just)\b/i
const ASIDE = /\b(by the way|side note|off topic|unrelated|sponsor|housekeeping)\b/i
const STRONG = /\b(never|secret|mistake|broke|fixed|finally|because|trick|changed|why|how|worst|best|first time|one thing)\b|[?!]/i
const score = r => (STRONG.test(r.text) ? 3 : 0) + (/\d/.test(r.text) ? 1 : 0) + (r.text.length < 90 ? 1 : 0) - (FILLER.test(r.text) ? 2 : 0) - (ASIDE.test(r.text) ? 3 : 0)
const sentence = t => { const s = t.replace(/\s+/g, ' ').trim().replace(/[.,;]$/, ''); return s[0].toUpperCase() + s.slice(1) }
const short = (t, n) => { const s = sentence(t); return s.length <= n ? s : `${s.slice(0, n).replace(/\s+\S*$/, '')}…` }
const tagWords = t => [...new Set(t.toLowerCase().match(/[a-z]{4,}/g) ?? [])].filter(w => !/^(this|that|with|from|have|they|what|when|then|there|here|your|about|into|were|been|just|like|will|would|could|every|their|them|some|more|only|over|after|before|until)$/.test(w))

export function makePlan({ title, about, transcript, platforms }) {
  const rows = parseTranscript(transcript)
  const total = rows.at(-1)?.end ?? 0

  // Group lines into scenes of roughly equal weight, then judge each one.
  const size = Math.max(1, Math.ceil(rows.length / 7))
  const scenes = []
  const groups = []
  for (const r of rows) {
    const aside = ASIDE.test(r.text), last = groups.at(-1)
    if (!last || aside || last.aside || last.rows.length >= size) groups.push({ aside, rows: [r] })
    else last.rows.push(r)
  }
  for (const { aside, rows: part } of groups) {
    const words = part.map(r => r.text).join(' ')
    const value = part.reduce((n, r) => n + score(r), 0) / part.length
    const action = aside ? 'Cut' : value < 1 ? 'Trim' : 'Keep'
    const best = [...part].sort((a, b) => score(b) - score(a))[0]
    scenes.push({ start: part[0].start, end: part.at(-1).end, action, title: short(best.text, 60), note: action === 'Cut' ? 'An aside. Save it for a separate short.' : action === 'Trim' ? (FILLER.test(words) ? 'Remove the filler and tighten the pauses.' : 'Get to the point sooner, or cover it with gameplay.') : 'Carries the story. Leave it alone.' })
  }
  const kept = scenes.reduce((n, s) => n + (s.end - s.start) * (s.action === 'Cut' ? 0 : s.action === 'Trim' ? 0.6 : 1), 0)
  const strongest = [...rows].sort((a, b) => score(b) - score(a))
  const opener = strongest[0]
  const notes = []
  if (opener && opener.start > 15) notes.push(`Open with the line at ${clock(opener.start)}: “${short(opener.text, 90)}”. It is stronger than the current start.`)
  if (scenes.some(s => s.action === 'Cut')) notes.push('Take the asides out completely. Trimmed asides still feel like asides.')
  const longest = [...scenes].sort((a, b) => b.end - b.start - (a.end - a.start))[0]
  if (longest && longest.end - longest.start > 120) notes.push(`The stretch from ${clock(longest.start)} runs ${clock(longest.end - longest.start)} on one idea. Change the shot halfway through.`)
  if (!notes.length) notes.push('The order works. Spend the time on sound and captions.')

  const chapters = scenes.filter(s => s.action !== 'Cut').map((s, i) => ({ at: i ? clock(s.start) : '0:00', title: short(s.title, 48) }))
  const clips = strongest.filter(r => score(r) > 1).slice(0, 4).sort((a, b) => a.start - b.start).map(r => ({ start: r.start, end: r.start + 30, hook: short(r.text, 90), why: /[?]/.test(r.text) ? 'A question gives people a reason to wait.' : /\d/.test(r.text) ? 'A number makes the promise specific.' : 'It makes sense without the rest of the video.' }))
  const words = tagWords(`${title} ${about}`).slice(0, 10)

  return {
    duration: total, target: Math.round(kept), notes, scenes, chapters, clips,
    platforms: platforms.map(id => ({ id, ...PLATFORMS[id], hook: opener ? short(opener.text, 80) : sentence(about) })),
    titles: [title, opener && short(opener.text, 60), `${title}: what we got wrong first`].filter(Boolean),
    description: `${sentence(about)}.\n\n${chapters.map(c => `${c.at} ${c.title}`).join('\n')}`,
    tags: words,
    thumbnails: [
      { name: 'The line', text: opener ? short(opener.text, 26) : title, note: 'The strongest words, large, over one clear image.' },
      { name: 'Before and after', text: 'Before / after', note: 'Split the frame. Keep the same camera angle on both sides.' },
      { name: 'One object', text: words[0] ? sentence(words[0]) : title, note: 'A single object, lit well, with almost no text.' },
    ],
    srt: toSrt(rows),
  }
}

const srtTime = s => `${String(Math.floor(s / 3600)).padStart(2, '0')}:${String(Math.floor((s % 3600) / 60)).padStart(2, '0')}:${String(Math.floor(s % 60)).padStart(2, '0')},${String(Math.round((s % 1) * 1000)).padStart(3, '0')}`

/** SubRip captions: lines up to 42 characters, two per caption, time shared out by length. */
export function toSrt(rows) {
  const out = []
  for (const r of rows) {
    const lines = []
    for (const word of r.text.split(/\s+/)) {
      const last = lines.at(-1)
      if (last !== undefined && `${last} ${word}`.length <= 42) lines[lines.length - 1] = `${last} ${word}`
      else lines.push(word)
    }
    const groups = []
    for (let i = 0; i < lines.length; i += 2) groups.push(lines.slice(i, i + 2))
    const span = (r.end - r.start) / groups.length
    groups.forEach((g, i) => out.push(`${out.length + 1}\n${srtTime(r.start + i * span)} --> ${srtTime(r.start + (i + 1) * span)}\n${g.join('\n')}`))
  }
  return out.join('\n\n')
}

export const SAMPLE = {
  title: 'How one lantern fixed our darkest level',
  about: 'An Ember Coast devlog about making a dark level readable with a single light the player carries',
  transcript: `[00:00] Hi, um, welcome back to the Ember Coast devlog.
[00:08] Today is about the drowned chapel, which nobody could finish.
[00:20] We watched nine people play it. Seven of them walked into the sea.
[00:41] The level was too dark, so we kept adding lights.
[01:02] Every light we added made it worse. Why?
[01:15] Because if everything is lit, nothing tells you where to go.
[01:40] By the way, our merch store is opening in spring.
[01:58] So we removed every light except one, and gave it to the player.
[02:24] The lantern burns fuel, you know, so light becomes a choice.
[02:50] Now the dark has a job. It hides the route you have not earned yet.
[03:18] Here is the same room before and after.
[03:46] We ran the test again and eight of nine people finished.
[04:10] The trick was never more light. It was one light you care about.
[04:32] Next time: the boss who blows it out.`,
}
